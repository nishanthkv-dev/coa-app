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

export async function loadQuizQuestions(entry: QuizEntry): Promise<QuestionItem[]> {
  const path = `./coa_question_bank/${entry.json_path}`;
  let list = fileCache.get(path);
  if (!list) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${entry.json_path} (${res.status})`);
    const json = (await res.json()) as { questions: QuestionItem[] };
    list = json.questions;
    fileCache.set(path, list);
  }
  return list
    .filter((q) => q.quiz_id === entry.quiz_id)
    .sort((a, b) => (a.question_number ?? 0) - (b.question_number ?? 0));
}

export function findQuizEntry(manifest: BankManifest, quizId: string): QuizEntry | undefined {
  return [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ].find((q) => q.quiz_id === quizId);
}
