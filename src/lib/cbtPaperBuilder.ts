import type {
  BankManifest,
  QuestionItem,
  QuestionType,
  QuizAttempt,
  UnlockedModules,
} from '../types/coa';
import { COA_DISTINCTION_PCT, UNIT_SHORT_NAMES } from '../types/coa';

export const CBT_DURATION_MINUTES = 60;
export const CBT_DURATION_SECONDS = CBT_DURATION_MINUTES * 60;
export const CBT_TOTAL_MARKS = 50;
export const CBT_TOTAL_ITEMS = 40;
export const CBT_PASS_MARKS = 20;

export const CBT_SECTION_ORDER: QuestionType[] = [
  'mcq',
  'two_statement',
  'match',
  'true_false',
];

export interface CbtSectionMeta {
  key: QuestionType;
  roman: string;
  shortLabel: string;
  title: string;
  itemCount: number;
  marksEach: 1 | 2;
  totalMarks: number;
}

export const CBT_SECTION_META: Record<QuestionType, CbtSectionMeta> = {
  mcq: {
    key: 'mcq',
    roman: 'I',
    shortLabel: 'MCQ',
    title: 'Section I — Simple MCQs',
    itemCount: 10,
    marksEach: 1,
    totalMarks: 10,
  },
  two_statement: {
    key: 'two_statement',
    roman: 'II',
    shortLabel: '2-Stmt',
    title: 'Section II — Two-Statement MCQs',
    itemCount: 10,
    marksEach: 2,
    totalMarks: 20,
  },
  match: {
    key: 'match',
    roman: 'III',
    shortLabel: 'Match',
    title: 'Section III — Match the Following',
    itemCount: 10,
    marksEach: 1,
    totalMarks: 10,
  },
  true_false: {
    key: 'true_false',
    roman: 'IV',
    shortLabel: 'T / F',
    title: 'Section IV — True / False',
    itemCount: 10,
    marksEach: 1,
    totalMarks: 10,
  },
};

export interface CbtMockPreset {
  mockNumber: number;
  quizId: string;
  title: string;
  subtitle: string;
  badge: string;
  isFree: boolean;
  isRandomized: boolean;
  seed?: number;
}

export const CBT_MOCK_PRESETS: CbtMockPreset[] = [
  {
    mockNumber: 1,
    quizId: 'CBT-MOCK-1',
    title: 'Mock Test #1 — Official Benchmark',
    subtitle: 'Fixed fair Paper-I across Units 1–7 (40 Qs · 50 Marks · 60 Min)',
    badge: 'FREE BENCHMARK',
    isFree: true,
    isRandomized: false,
    seed: 20250601,
  },
  {
    mockNumber: 2,
    quizId: 'CBT-MOCK-2',
    title: 'Mock Test #2 — Full Paper-I Set B',
    subtitle: 'Balanced draw covering all 7 units with cross-unit Match block',
    badge: 'SET B',
    isFree: false,
    isRandomized: false,
    seed: 20250602,
  },
  {
    mockNumber: 3,
    quizId: 'CBT-MOCK-3',
    title: 'Mock Test #3 — Full Paper-I Set C',
    subtitle: 'Balanced exam simulation with fresh Two-Statement & MCQ mix',
    badge: 'SET C',
    isFree: false,
    isRandomized: false,
    seed: 20250603,
  },
  {
    mockNumber: 4,
    quizId: 'CBT-MOCK-RANDOM',
    title: 'Randomized Full Paper-I CBT',
    subtitle: 'Freshly shuffled balanced 50-mark paper generated on every launch',
    badge: 'RANDOMIZED',
    isFree: false,
    isRandomized: true,
  },
];

export interface CbtPaper {
  mockNumber: number;
  quizId: string;
  title: string;
  isRandomized: boolean;
  seed: number;
  durationSeconds: number;
  maxMarks: number;
  questions: QuestionItem[];
  matchBlockId: string;
  unitCounts: Record<string, number>;
}

export type CbtVerdictTier = 'distinction' | 'first_class' | 'pass' | 'needs_revision';

export interface CbtVerdict {
  tier: CbtVerdictTier;
  badgeLabel: string;
  message: string;
  badgeClass: string;
  barClass: string;
  cardBorderClass: string;
}

/**
 * Mock Test #1 is 100% FREE for all students.
 * Mocks #2+ (including Randomized CBT) unlock for Quiz, Theory+Quiz Combo, or Complete Pass owners.
 */
export function isCbtMockUnlocked(mockNumber: number, unlocked?: UnlockedModules): boolean {
  if (mockNumber === 1) return true;
  return Boolean(unlocked?.complete_pass || unlocked?.quiz || unlocked?.theory_quiz_combo);
}

/**
 * Computes exam-day verdict badge & encouraging message.
 */
export function getCbtVerdict(score: number, maxMarks: number = CBT_TOTAL_MARKS): CbtVerdict {
  const pct = maxMarks > 0 ? Math.round((score / maxMarks) * 100) : 0;
  if (pct >= COA_DISTINCTION_PCT) {
    return {
      tier: 'distinction',
      badgeLabel: `Distinction (${COA_DISTINCTION_PCT}%+)`,
      message:
        'Outstanding exam readiness! You are comfortably above the Distinction mark for TN DoTE COA Paper-I.',
      badgeClass:
        'bg-gradient-to-r from-emerald-500 to-amber-500 text-white shadow-sm',
      barClass: 'bg-emerald-500',
      cardBorderClass: 'border-emerald-300',
    };
  }
  if (pct >= 60) {
    return {
      tier: 'first_class',
      badgeLabel: 'First Class (60%+)',
      message:
        `Strong performance! Review the missed explanations & visual flowcharts once to push into Distinction (${COA_DISTINCTION_PCT}%+).`,
      badgeClass: 'bg-indigo-600 text-white shadow-sm',
      barClass: 'bg-indigo-600',
      cardBorderClass: 'border-indigo-300',
    };
  }
  if (pct >= 40) {
    return {
      tier: 'pass',
      badgeLabel: 'Pass (40%+)',
      message:
        'Good pass result! Focus on the weaker units below and clear your Smart Revision Bank to climb toward First Class.',
      badgeClass: 'bg-blue-600 text-white shadow-sm',
      barClass: 'bg-blue-600',
      cardBorderClass: 'border-blue-300',
    };
  }
  return {
    tier: 'needs_revision',
    badgeLabel: 'Needs Revision (<40%)',
    message:
      'Solid warmup — every exam champion starts with a baseline test! Your missed items are now saved in your Smart Revision Bank. Revise the weaker units and try again.',
    badgeClass: 'bg-amber-500 text-amber-950 shadow-sm',
    barClass: 'bg-amber-500',
    cardBorderClass: 'border-amber-300',
  };
}

/** Deterministic integer PRNG (Mulberry32). */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ALL_UNITS = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'] as const;

/**
 * Draws `count` items balanced across Units U1–U7 (at least 1 per unit when available),
 * avoiding any question IDs already present in `usedIds`.
 */
function pickBalancedByUnit(
  pool: QuestionItem[],
  count: number,
  rng: () => number,
  usedIds: Set<string>,
): QuestionItem[] {
  const byUnit = new Map<string, QuestionItem[]>();
  for (const u of ALL_UNITS) byUnit.set(u, []);

  const filtered = pool.filter((q) => !usedIds.has(q.id));
  for (const q of filtered) {
    const unitKey = ALL_UNITS.includes(q.unit as (typeof ALL_UNITS)[number]) ? q.unit : 'U1';
    byUnit.get(unitKey)!.push(q);
  }

  for (const [u, list] of byUnit.entries()) {
    // Sort by id first for cross-environment determinism before seeded shuffle
    list.sort((a, b) => a.id.localeCompare(b.id));
    byUnit.set(u, shuffleWithRng(list, rng));
  }

  const picked: QuestionItem[] = [];
  const shuffledUnits = shuffleWithRng([...ALL_UNITS], rng);

  // Round-robin pass across all 7 units so every unit is represented fairly
  let pass = 0;
  while (picked.length < count && pass < count) {
    let addedInPass = false;
    for (const u of shuffledUnits) {
      if (picked.length >= count) break;
      const bucket = byUnit.get(u)!;
      if (pass < bucket.length) {
        const candidate = bucket[pass];
        if (!usedIds.has(candidate.id)) {
          usedIds.add(candidate.id);
          picked.push(candidate);
          addedInPass = true;
        }
      }
    }
    if (!addedInPass) break;
    pass += 1;
  }

  return picked;
}

/**
 * Builds an authentic DoTE COA Paper-I CBT paper (40 items / 50 marks / 60 min)
 * from a pool of verified questions. Pure & synchronous for easy automated testing.
 */
export function buildCbtPaperFromPool(
  rawPool: QuestionItem[],
  options: { mockNumber: number; seed?: number; isRandomized?: boolean; title?: string; quizId?: string },
): CbtPaper {
  const mockNumber = options.mockNumber;
  const isRandomized = Boolean(options.isRandomized);
  const seed =
    typeof options.seed === 'number' && Number.isFinite(options.seed)
      ? Math.floor(options.seed)
      : mockNumber === 1
        ? 20250601
        : mockNumber === 2
          ? 20250602
          : mockNumber === 3
            ? 20250603
            : Math.floor(Date.now() % 1_000_000_000);

  const rng = createRng(seed);

  // Deduplicate by question id with deterministic ordering
  const dedupMap = new Map<string, QuestionItem>();
  for (const q of rawPool) {
    if (!dedupMap.has(q.id)) dedupMap.set(q.id, q);
  }
  const uniquePool = [...dedupMap.values()].sort((a, b) => a.id.localeCompare(b.id));

  const usedIds = new Set<string>();

  // 1. Section I: 10 Simple MCQs (1M each = 10M)
  const mcqPool = uniquePool.filter(
    (q) =>
      q.question_type === 'mcq' &&
      q.marks === 1 &&
      Boolean(q.options && q.correct_answer && q.options[q.correct_answer]),
  );
  const mcqs = pickBalancedByUnit(mcqPool, 10, rng, usedIds).map((q, i) => ({
    ...q,
    question_number: i + 1,
  }));

  // 2. Section II: 10 Two-Statement MCQs (2M each = 20M)
  const twoStmtPool = uniquePool.filter(
    (q) =>
      q.question_type === 'two_statement' &&
      q.marks === 2 &&
      Boolean(q.statements && q.options && q.correct_answer && q.options[q.correct_answer]),
  );
  const twoStmts = pickBalancedByUnit(twoStmtPool, 10, rng, usedIds).map((q, i) => ({
    ...q,
    question_number: 11 + i,
  }));

  // 3. Section III: 10 Match-the-Following pairs (1M each = 10M)
  const blockMap = new Map<string, QuestionItem[]>();
  for (const q of uniquePool) {
    if (
      q.question_type === 'match' &&
      q.marks === 1 &&
      q.match_block_id &&
      q.match_pair?.left &&
      q.match_pair?.right_key &&
      q.match_pair?.right_text
    ) {
      if (!blockMap.has(q.match_block_id)) blockMap.set(q.match_block_id, []);
      blockMap.get(q.match_block_id)!.push(q);
    }
  }

  const valid10Blocks = [...blockMap.entries()]
    .filter(([, items]) => {
      if (items.length !== 10) return false;
      const rightKeys = new Set(items.map((x) => x.match_pair!.right_key));
      return rightKeys.size === 10 && items.every((x) => !usedIds.has(x.id));
    })
    .sort(([idA], [idB]) => idA.localeCompare(idB));

  // Prefer cross-unit blocks (>= 5 distinct units) so Section III spans the full syllabus
  const crossUnitBlocks = valid10Blocks.filter(
    ([, items]) => new Set(items.map((x) => x.unit)).size >= 5,
  );
  const candidateBlocks = crossUnitBlocks.length > 0 ? crossUnitBlocks : valid10Blocks;

  if (candidateBlocks.length === 0) {
    throw new Error('No intact 10-pair Match-the-Following block found in question bank.');
  }

  let selectedBlockEntry: [string, QuestionItem[]];
  if (!isRandomized && mockNumber === 1) {
    selectedBlockEntry =
      candidateBlocks.find(([id]) => id === 'MOCK-01-MATCH10') ?? candidateBlocks[0];
  } else if (!isRandomized && mockNumber === 2) {
    selectedBlockEntry =
      candidateBlocks.find(([id]) => id === 'MOCK-02-MATCH10') ??
      candidateBlocks[Math.floor(rng() * candidateBlocks.length)];
  } else if (!isRandomized && mockNumber === 3) {
    selectedBlockEntry =
      candidateBlocks.find(([id]) => id === 'MOCK-03-MATCH10') ??
      candidateBlocks[Math.floor(rng() * candidateBlocks.length)];
  } else {
    selectedBlockEntry = candidateBlocks[Math.floor(rng() * candidateBlocks.length)];
  }

  const [matchBlockId, rawMatchItems] = selectedBlockEntry;
  const matchItems = [...rawMatchItems]
    .sort((a, b) => (a.question_number ?? 0) - (b.question_number ?? 0) || a.id.localeCompare(b.id))
    .map((q, i) => {
      usedIds.add(q.id);
      return { ...q, question_number: 21 + i };
    });

  // 4. Section IV: 10 True / False (1M each = 10M)
  const tfPool = uniquePool.filter(
    (q) =>
      q.question_type === 'true_false' &&
      q.marks === 1 &&
      ['true', 'false'].includes(String(q.correct_answer).toLowerCase()),
  );
  const trueFalses = pickBalancedByUnit(tfPool, 10, rng, usedIds).map((q, i) => ({
    ...q,
    correct_answer: String(q.correct_answer).toLowerCase(),
    question_number: 31 + i,
  }));

  const questions = [...mcqs, ...twoStmts, ...matchItems, ...trueFalses];
  const maxMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  const unitCounts: Record<string, number> = {};
  for (const u of ALL_UNITS) unitCounts[u] = 0;
  for (const q of questions) {
    if (unitCounts[q.unit] !== undefined) unitCounts[q.unit] += 1;
    else unitCounts[q.unit] = 1;
  }

  const preset = CBT_MOCK_PRESETS.find((p) => p.mockNumber === mockNumber);
  const quizId =
    options.quizId ?? preset?.quizId ?? (isRandomized ? 'CBT-MOCK-RANDOM' : `CBT-MOCK-${mockNumber}`);
  const title =
    options.title ??
    preset?.title ??
    (isRandomized ? 'Randomized Full Paper-I CBT' : `Mock Test #${mockNumber} — Paper-I CBT`);

  return {
    mockNumber,
    quizId,
    title,
    isRandomized,
    seed,
    durationSeconds: CBT_DURATION_SECONDS,
    maxMarks,
    questions,
    matchBlockId,
    unitCounts,
  };
}

/**
 * Pure scoring engine for a CBT attempt.
 * Only genuinely answered-wrong questions enter `wrong_question_ids` (skipped stay neutral in Revision Bank).
 */
export function computeCbtAttempt(
  paper: CbtPaper,
  answers: Record<string, string>,
  durationSeconds: number,
): QuizAttempt {
  let score = 0;
  const sectionScores: Record<string, { earned: number; total: number }> = {
    mcq: { earned: 0, total: 0 },
    two_statement: { earned: 0, total: 0 },
    match: { earned: 0, total: 0 },
    true_false: { earned: 0, total: 0 },
  };
  const unitBreakdown: Record<string, { earned: number; total: number }> = {};
  const wrongIds: string[] = [];
  const wrongUnits: Record<string, string> = {};
  const correctIds: string[] = [];

  for (const q of paper.questions) {
    const sec = sectionScores[q.question_type];
    if (sec) sec.total += q.marks;
    else sectionScores[q.question_type] = { earned: 0, total: q.marks };

    if (!unitBreakdown[q.unit]) unitBreakdown[q.unit] = { earned: 0, total: 0 };
    unitBreakdown[q.unit].total += q.marks;

    const chosen = answers[q.id];
    const isCorrect =
      Boolean(chosen) &&
      String(chosen).toLowerCase() === String(q.correct_answer).toLowerCase();

    if (isCorrect) {
      score += q.marks;
      sectionScores[q.question_type].earned += q.marks;
      unitBreakdown[q.unit].earned += q.marks;
      correctIds.push(q.id);
    } else if (chosen) {
      wrongIds.push(q.id);
      if (q.unit) wrongUnits[q.id] = q.unit;
    }
  }

  return {
    quiz_id: paper.quizId,
    title: paper.title,
    mode: 'exam',
    score,
    max_marks: paper.maxMarks,
    passed: score >= CBT_PASS_MARKS,
    attempted_at: new Date().toISOString(),
    duration_seconds: Math.max(1, Math.min(CBT_DURATION_SECONDS, Math.round(durationSeconds))),
    section_scores: sectionScores,
    answers: { ...answers },
    unit_breakdown: unitBreakdown,
    wrong_question_ids: wrongIds,
    wrong_question_units: wrongUnits,
    correct_question_ids: correctIds,
  };
}

export function getUnitDisplayLabel(unitCode: string): string {
  const num = parseInt(unitCode.replace('U', ''), 10);
  const short = UNIT_SHORT_NAMES[num];
  return short ? `${unitCode} · ${short}` : unitCode;
}

// ---------- Cached Browser Pool Loader ----------
let fullPoolCache: QuestionItem[] | null = null;

export async function loadAllBankQuestions(manifest: BankManifest): Promise<QuestionItem[]> {
  if (fullPoolCache) return fullPoolCache;
  const paths = new Set<string>();
  for (const mod of [
    manifest.modules.units,
    manifest.modules.pyq,
    manifest.modules.govt_model,
    manifest.modules.model_tests,
  ]) {
    for (const e of mod) paths.add(e.json_path);
  }

  const results = await Promise.all(
    [...paths].map(async (relPath) => {
      const res = await fetch(`./coa_question_bank/${relPath}`);
      if (!res.ok) throw new Error(`Failed to load ${relPath} (${res.status})`);
      const json = (await res.json()) as { questions: QuestionItem[] };
      return json.questions;
    }),
  );

  const dedup = new Map<string, QuestionItem>();
  for (const list of results) {
    for (const q of list) {
      if (!dedup.has(q.id)) dedup.set(q.id, q);
    }
  }
  fullPoolCache = [...dedup.values()];
  return fullPoolCache;
}

export async function buildCbtPaper(
  manifest: BankManifest,
  mockNumber: number,
  options?: { isRandomized?: boolean; seed?: number; title?: string; quizId?: string },
): Promise<CbtPaper> {
  const pool = await loadAllBankQuestions(manifest);
  return buildCbtPaperFromPool(pool, {
    mockNumber,
    isRandomized: options?.isRandomized,
    seed: options?.seed,
    title: options?.title,
    quizId: options?.quizId,
  });
}
