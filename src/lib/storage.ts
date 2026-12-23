import type {
  MistakeRecord,
  NotificationPreference,
  PendingPaymentRef,
  QuizAttempt,
  StoredProgress,
  StreakState,
  StudentProfile,
  UnitAccuracyRecord,
  UnlockedModules,
} from '../types/coa';

const STORAGE_KEY = 'coa_prep_progress_v2';

const DEFAULT_STREAK: StreakState = { current: 0, best: 0, lastStudyDate: null };
const DEFAULT_UNLOCKED: UnlockedModules = {
  practical: false,
  theory: false,
  quiz: false,
  theory_quiz_combo: false,
  complete_pass: false,
};
const DEFAULT_NOTIFICATION_PREF: NotificationPreference = {
  enabled: true,
  slot: 'evening',
};

const DEFAULT_PROGRESS: StoredProgress = {
  bestScores: {},
  unitStats: {},
  mistakes: {},
  streak: DEFAULT_STREAK,
  recentAttempt: null,
  bookmarks: [],
  pdfPages: { practical: 1, theory: 1 },
  lastPdfTab: null,
  profile: null,
  unlockedModules: DEFAULT_UNLOCKED,
  pendingPayment: null,
  studySeconds: 0,
  totalCorrectCount: 0,
  totalWrongCount: 0,
  completedTheorySubtopics: [],
  notificationPref: DEFAULT_NOTIFICATION_PREF,
};

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayKey(): string {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function readProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('coa_prep_progress_v1');
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      bestScores: parsed.bestScores ?? {},
      unitStats: parsed.unitStats ?? {},
      mistakes: parsed.mistakes ?? {},
      streak: parsed.streak ?? DEFAULT_STREAK,
      recentAttempt: parsed.recentAttempt ?? null,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      pdfPages: {
        practical: parsed.pdfPages?.practical ?? 1,
        theory: parsed.pdfPages?.theory ?? 1,
      },
      lastPdfTab: parsed.lastPdfTab ?? null,
      profile: parsed.profile ?? null,
      unlockedModules: (() => {
        const um = parsed.unlockedModules;
        const isAll = Boolean(um?.complete_pass);
        const prac = Boolean(um?.practical || isAll);
        const theo = Boolean(um?.theory || um?.theory_quiz_combo || isAll);
        const qz = Boolean(um?.quiz || um?.theory_quiz_combo || isAll);
        return {
          practical: prac,
          theory: theo,
          quiz: qz,
          theory_quiz_combo: Boolean(um?.theory_quiz_combo || (theo && qz)),
          complete_pass: Boolean(isAll || (prac && theo && qz)),
        };
      })(),
      pendingPayment: parsed.pendingPayment ?? null,
      studySeconds: Number(parsed.studySeconds ?? 0) || 0,
      totalCorrectCount: Number(parsed.totalCorrectCount ?? 0) || 0,
      totalWrongCount: Number(parsed.totalWrongCount ?? 0) || 0,
      completedTheorySubtopics: Array.isArray(parsed.completedTheorySubtopics)
        ? parsed.completedTheorySubtopics
        : [],
      notificationPref: {
        enabled: parsed.notificationPref?.enabled ?? true,
        slot: parsed.notificationPref?.slot === 'morning' ? 'morning' : 'evening',
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function writeProgress(next: StoredProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

function advanceStreak(prev: StreakState): StreakState {
  const today = todayKey();
  if (prev.lastStudyDate === today) return prev;
  const current = prev.lastStudyDate === yesterdayKey() ? prev.current + 1 : 1;
  return {
    current,
    best: Math.max(prev.best, current),
    lastStudyDate: today,
  };
}

export function recordAttempt(attempt: QuizAttempt): StoredProgress {
  const cur = readProgress();
  const prev = cur.bestScores[attempt.quiz_id];
  const bestScore = prev ? Math.max(prev.score, attempt.score) : attempt.score;

  // Update per-unit accuracy stats
  const nextUnitStats: Record<string, UnitAccuracyRecord> = { ...cur.unitStats };
  if (attempt.unit_breakdown) {
    for (const [uc, val] of Object.entries(attempt.unit_breakdown)) {
      const existing = nextUnitStats[uc] ?? { earned: 0, total: 0, attempts: 0 };
      nextUnitStats[uc] = {
        earned: existing.earned + val.earned,
        total: existing.total + val.total,
        attempts: existing.attempts + 1,
      };
    }
  }

  // Update Mistake Bank (increment wrong counts; decrement/clear when answered correctly on retry!)
  const nextMistakes: Record<string, MistakeRecord> = { ...cur.mistakes };
  const nowIso = attempt.attempted_at;
  for (const wid of attempt.wrong_question_ids ?? []) {
    const unitMatch = wid.match(/U([1-7])/);
    const unitCode = unitMatch ? `U${unitMatch[1]}` : 'U1';
    const existing = nextMistakes[wid];
    nextMistakes[wid] = {
      questionId: wid,
      unit: existing?.unit ?? unitCode,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastWrongAt: nowIso,
    };
  }
  // Clear any previously missed question answered correctly (on regular retake OR Mistake Drill)
  for (const cid of attempt.correct_question_ids ?? []) {
    if (nextMistakes[cid]) {
      delete nextMistakes[cid];
    }
  }

  const nextBestScores =
    attempt.quiz_id === 'MISTAKE-DRILL'
      ? cur.bestScores
      : {
          ...cur.bestScores,
          [attempt.quiz_id]: {
            score: bestScore,
            latestScore: attempt.score,
            maxMarks: attempt.max_marks,
            attempts: (prev?.attempts ?? 0) + 1,
            lastMode: attempt.mode,
            lastAt: attempt.attempted_at,
            lastAnswers: attempt.answers ?? prev?.lastAnswers,
          },
        };

  const next: StoredProgress = {
    ...cur,
    bestScores: nextBestScores,
    unitStats: nextUnitStats,
    mistakes: nextMistakes,
    streak: advanceStreak(cur.streak),
    recentAttempt: attempt.quiz_id === 'MISTAKE-DRILL' ? cur.recentAttempt : attempt,
    studySeconds: (cur.studySeconds || 0) + Math.max(0, attempt.duration_seconds || 0),
    totalCorrectCount: (cur.totalCorrectCount || 0) + (attempt.correct_question_ids?.length ?? 0),
    totalWrongCount: (cur.totalWrongCount || 0) + (attempt.wrong_question_ids?.length ?? 0),
  };
  writeProgress(next);
  return next;
}

export function toggleBookmark(questionId: string): StoredProgress {
  const cur = readProgress();
  const exists = cur.bookmarks.includes(questionId);
  const next: StoredProgress = {
    ...cur,
    bookmarks: exists
      ? cur.bookmarks.filter((id) => id !== questionId)
      : [...cur.bookmarks, questionId],
  };
  writeProgress(next);
  return next;
}

export function savePdfPage(kind: 'practical' | 'theory', page: number): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = {
    ...cur,
    pdfPages: { ...cur.pdfPages, [kind]: Math.max(1, page) },
    lastPdfTab: kind,
  };
  writeProgress(next);
  return next;
}

export function saveProfile(profile: StudentProfile | null): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = { ...cur, profile };
  writeProgress(next);
  return next;
}

export function saveUnlockedModules(
  mods: Partial<UnlockedModules>,
  authoritative = false,
): StoredProgress {
  const cur = readProgress();
  const isAll = authoritative
    ? Boolean(mods.complete_pass)
    : Boolean(mods.complete_pass ?? cur.unlockedModules.complete_pass);
  const rawPractical = authoritative
    ? Boolean(mods.practical || isAll)
    : Boolean((mods.practical ?? cur.unlockedModules.practical) || isAll);
  const rawTheory = authoritative
    ? Boolean(mods.theory || mods.theory_quiz_combo || isAll)
    : Boolean((mods.theory ?? cur.unlockedModules.theory) || mods.theory_quiz_combo || isAll);
  const rawQuiz = authoritative
    ? Boolean(mods.quiz || mods.theory_quiz_combo || isAll)
    : Boolean((mods.quiz ?? cur.unlockedModules.quiz) || mods.theory_quiz_combo || isAll);
  const next: StoredProgress = {
    ...cur,
    unlockedModules: {
      practical: rawPractical,
      theory: rawTheory,
      quiz: rawQuiz,
      theory_quiz_combo: Boolean(mods.theory_quiz_combo || (rawTheory && rawQuiz)),
      complete_pass: Boolean(isAll || (rawPractical && rawTheory && rawQuiz)),
    },
  };
  writeProgress(next);
  return next;
}

export function toggleTheoryCompleted(subtopicId: string): StoredProgress {
  const cur = readProgress();
  const set = new Set(cur.completedTheorySubtopics || []);
  if (set.has(subtopicId)) set.delete(subtopicId);
  else set.add(subtopicId);
  const next: StoredProgress = {
    ...cur,
    completedTheorySubtopics: [...set].sort(),
    streak: advanceStreak(cur.streak),
  };
  writeProgress(next);
  return next;
}

export function mergeCompletedTheory(cloudIds: string[]): StoredProgress {
  const cur = readProgress();
  const merged = [...new Set([...(cur.completedTheorySubtopics || []), ...cloudIds])].sort();
  const next: StoredProgress = { ...cur, completedTheorySubtopics: merged };
  writeProgress(next);
  return next;
}

export function saveNotificationPref(pref: NotificationPreference): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = { ...cur, notificationPref: pref };
  writeProgress(next);
  return next;
}

export function savePendingPayment(pending: PendingPaymentRef | null): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = { ...cur, pendingPayment: pending };
  writeProgress(next);
  return next;
}

export function addStudySeconds(seconds: number): StoredProgress {
  const cur = readProgress();
  const delta = Math.max(0, Math.round(seconds));
  if (!delta) return cur;
  const next: StoredProgress = { ...cur, studySeconds: (cur.studySeconds || 0) + delta };
  writeProgress(next);
  return next;
}

export function formatStudyTime(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds || 0));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${secs}s`;
}

export function mergeCloudScores(
  cloudScores: Record<string, StoredProgress['bestScores'][string]>,
): StoredProgress {
  const cur = readProgress();
  const merged = { ...cur.bestScores };
  for (const [qid, cRec] of Object.entries(cloudScores)) {
    const lRec = merged[qid];
    if (!lRec || cRec.score > lRec.score || cRec.attempts > lRec.attempts) {
      merged[qid] = {
        ...lRec,
        ...cRec,
        score: Math.max(cRec.score, lRec?.score ?? 0),
        lastAnswers: lRec?.lastAnswers ?? cRec.lastAnswers,
      };
    }
  }
  const next: StoredProgress = { ...cur, bestScores: merged };
  writeProgress(next);
  return next;
}

export function getUnitInsights(progress: StoredProgress): {
  strongest: { unit: string; pct: number } | null;
  weakest: { unit: string; pct: number } | null;
  list: { unit: string; num: number; earned: number; total: number; pct: number }[];
} {
  const list = Object.entries(progress.unitStats)
    .filter(([, v]) => v.total > 0)
    .map(([unit, v]) => ({
      unit,
      num: parseInt(unit.replace('U', ''), 10) || 1,
      earned: v.earned,
      total: v.total,
      pct: Math.round((v.earned / v.total) * 100),
    }))
    .sort((a, b) => b.pct - a.pct);

  return {
    strongest: list.length ? { unit: list[0].unit, pct: list[0].pct } : null,
    weakest: list.length > 1 ? { unit: list[list.length - 1].unit, pct: list[list.length - 1].pct } : list.length ? { unit: list[0].unit, pct: list[0].pct } : null,
    list,
  };
}
