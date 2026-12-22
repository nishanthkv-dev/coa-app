import type { BankManifest, QuestionItem, QuizEntry } from '../types/coa';

let manifestCache: BankManifest | null = null;
const fileCache = new Map<string, QuestionItem[]>();

export async function loadManifest(): Promise<BankManifest> {
  if (manifestCache) return manifestCache;
  const res = await fetch('./coa_question_bank/bank_manifest.json');
  if (!res.ok) throw new Error(`Failed to load bank_manifest.json (${res.status})`);
  manifestCache = (await res.json()) as BankManifest;
  return manifestCache;
}

async function loadFile(relPath: string): Promise<QuestionItem[]> {
  const path = `./coa_question_bank/${relPath}`;
  let list = fileCache.get(path);
  if (!list) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${relPath} (${res.status})`);
    const json = (await res.json()) as { questions: QuestionItem[] };
    list = json.questions;
    fileCache.set(path, list);
  }
  return list;
}

export async function loadQuizQuestions(entry: QuizEntry): Promise<QuestionItem[]> {
  const list = await loadFile(entry.json_path);
  return list
    .filter((q) => q.quiz_id === entry.quiz_id)
    .sort((a, b) => (a.question_number ?? 0) - (b.question_number ?? 0));
}

export async function loadQuestionsByIds(
  manifest: BankManifest,
  ids: string[],
): Promise<QuestionItem[]> {
  if (!ids.length) return [];
  const wanted = new Set(ids);
  const paths = new Set<string>();
  for (const mod of [
    manifest.modules.units,
    manifest.modules.pyq,
    manifest.modules.govt_model,
    manifest.modules.model_tests,
  ]) {
    mod.forEach((e) => paths.add(e.json_path));
  }
  const found: QuestionItem[] = [];
  for (const p of paths) {
    const list = await loadFile(p);
    for (const q of list) {
      if (wanted.has(q.id)) found.push(q);
    }
  }
  // Keep only standalone single questions (exclude partial match pairs to keep drill UX crisp)
  return found.filter((q) => q.question_type !== 'match').slice(0, 25);
}

export async function resolveQuestionsMap(
  manifest: BankManifest,
  ids: string[],
): Promise<Record<string, QuestionItem>> {
  const map: Record<string, QuestionItem> = {};
  if (!ids.length) return map;
  const wanted = new Set(ids);
  const paths = new Set<string>();
  for (const mod of [
    manifest.modules.units,
    manifest.modules.pyq,
    manifest.modules.govt_model,
    manifest.modules.model_tests,
  ]) {
    mod.forEach((e) => paths.add(e.json_path));
  }
  for (const p of paths) {
    const list = await loadFile(p);
    for (const q of list) {
      if (wanted.has(q.id) && !map[q.id]) {
        map[q.id] = q;
      }
    }
  }
  return map;
}

export function findQuizEntry(manifest: BankManifest, quizId: string): QuizEntry | undefined {
  return [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ].find((q) => q.quiz_id === quizId);
}
