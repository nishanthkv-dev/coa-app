import type {
  AchievementId,
  DailyActivityEntry,
  MistakeRecord,
  NotificationCategories,
  NotificationPreference,
  PendingPaymentRef,
  QuizAttempt,
  QuizScoreRecord,
  StoredProgress,
  StreakState,
  StudentProfile,
  UnitAccuracyRecord,
  UnlockedModules,
} from '../types/coa';

const STORAGE_KEY = 'coa_prep_progress_v2';
const QUIZ_DRAFT_PREFIX = 'coa_quiz_draft_v1_';
const SHORTCUT_PROGRESS_KEY = 'coa_shortcut_flashcards_v1';

export type ShortcutFlashcardProgressMap = Record<string, 'got_it' | 'practice'>;

export function sanitizeShortcutFlashcardMap(raw: unknown): ShortcutFlashcardProgressMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: ShortcutFlashcardProgressMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim();
    if (!key) continue;
    if (v === 'got_it' || v === 'practice') clean[key] = v;
  }
  return clean;
}

export function mergeShortcutFlashcardMaps(
  localMap: ShortcutFlashcardProgressMap,
  cloudMap: ShortcutFlashcardProgressMap,
): ShortcutFlashcardProgressMap {
  const merged: ShortcutFlashcardProgressMap = { ...sanitizeShortcutFlashcardMap(localMap) };
  for (const [id, status] of Object.entries(sanitizeShortcutFlashcardMap(cloudMap))) {
    // Conflict-safe: 'got_it' always wins over 'practice'
    if (merged[id] === 'got_it') continue;
    merged[id] = status;
  }
  return merged;
}

export function readStoredShortcutProgress(): ShortcutFlashcardProgressMap {
  try {
    const raw = localStorage.getItem(SHORTCUT_PROGRESS_KEY);
    if (!raw) return {};
    return sanitizeShortcutFlashcardMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function mergeShortcutFlashcards(
  cloudMap: ShortcutFlashcardProgressMap,
): ShortcutFlashcardProgressMap {
  const merged = mergeShortcutFlashcardMaps(readStoredShortcutProgress(), cloudMap);
  try {
    localStorage.setItem(SHORTCUT_PROGRESS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
  return merged;
}

function normalizeTheoryIdList(ids?: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0).map((id) => id.trim()))].sort();
}

export const DEFAULT_STREAK: StreakState = { current: 0, best: 0, lastStudyDate: null };
export const DEFAULT_UNLOCKED: UnlockedModules = {
  practical: false,
  theory: false,
  quiz: false,
  theory_quiz_combo: false,
  complete_pass: false,
};
export const DEFAULT_NOTIFICATION_CATEGORIES: NotificationCategories = {
  dailyGoal: true,
  weakTopics: true,
  streakMilestones: true,
  weeklySummary: true,
};
export const DEFAULT_NOTIFICATION_PREF: NotificationPreference = {
  enabled: true,
  slot: 'evening',
  reminderHour: 19,
  reminderMinute: 0,
  quietStartHour: 21,
  quietEndHour: 7,
  maxPerDay: 1,
  pausedUntil: null,
  categories: { ...DEFAULT_NOTIFICATION_CATEGORIES },
};

const DEFAULT_PROGRESS: StoredProgress = {
  profileUid: null,
  bestScores: {},
  unitStats: {},
  mistakes: {},
  streak: DEFAULT_STREAK,
  recentAttempt: null,
  bookmarks: [],
  pdfPages: { practical: 1, theory: 1 },
  lastPdfTab: null,
  lastTheorySubtopicId: null,
  profile: null,
  unlockedModules: DEFAULT_UNLOCKED,
  accessExpiresAt: null,
  isExpired: false,
  pendingPayment: null,
  studySeconds: 0,
  totalCorrectCount: 0,
  totalWrongCount: 0,
  completedTheorySubtopics: [],
  rewardedTheorySubtopics: [],
  notificationPref: DEFAULT_NOTIFICATION_PREF,
  dailyGoalTarget: 1,
  dailyActivity: {},
  xp: 0,
  unlockedBadges: [],
  masteredMistakesCount: 0,
  personalBestCount: 0,
};

export function localDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dateKeyDaysAgo(daysAgo: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() - daysAgo);
  return localDateKey(d);
}

/** DST-safe calendar day difference (a - b in whole local days). */
export function diffLocalCalendarDays(aKey: string, bKey: string): number {
  const [ay, am, ad] = aKey.split('-').map(Number);
  const [by, bm, bd] = bKey.split('-').map(Number);
  if (!ay || !am || !ad || !by || !bm || !bd) return 999;
  const aUtc = Date.UTC(ay, am - 1, ad);
  const bUtc = Date.UTC(by, bm - 1, bd);
  return Math.round((aUtc - bUtc) / 86_400_000);
}

function normalizeNotificationPref(raw?: Partial<NotificationPreference>): NotificationPreference {
  const slot = raw?.slot === 'morning' ? 'morning' : 'evening';
  const defaultHour = slot === 'morning' ? 8 : 19;
  const reminderHour =
    typeof raw?.reminderHour === 'number' && raw.reminderHour >= 0 && raw.reminderHour <= 23
      ? Math.floor(raw.reminderHour)
      : defaultHour;
  const reminderMinute =
    typeof raw?.reminderMinute === 'number' && raw.reminderMinute >= 0 && raw.reminderMinute <= 59
      ? Math.floor(raw.reminderMinute)
      : 0;
  const quietStartHour =
    typeof raw?.quietStartHour === 'number' && raw.quietStartHour >= 0 && raw.quietStartHour <= 23
      ? Math.floor(raw.quietStartHour)
      : 21;
  const quietEndHour =
    typeof raw?.quietEndHour === 'number' && raw.quietEndHour >= 0 && raw.quietEndHour <= 23
      ? Math.floor(raw.quietEndHour)
      : 7;
  return {
    enabled: raw?.enabled ?? true,
    slot,
    reminderHour,
    reminderMinute,
    quietStartHour,
    quietEndHour,
    maxPerDay: raw?.maxPerDay === 2 ? 2 : 1,
    pausedUntil: raw?.pausedUntil ?? null,
    categories: {
      dailyGoal: raw?.categories?.dailyGoal ?? true,
      weakTopics: raw?.categories?.weakTopics ?? true,
      streakMilestones: raw?.categories?.streakMilestones ?? true,
      weeklySummary: raw?.categories?.weeklySummary ?? true,
    },
  };
}

function normalizeUnlocked(um?: Partial<UnlockedModules>): UnlockedModules {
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
}

function normalizeDailyActivity(raw: unknown): Record<string, DailyActivityEntry> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, DailyActivityEntry> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
    const e = v as Partial<DailyActivityEntry>;
    out[k] = {
      lessons: Math.max(0, Math.round(Number(e.lessons) || 0)),
      quizzes: Math.max(0, Math.round(Number(e.quizzes) || 0)),
      correct: Math.max(0, Math.round(Number(e.correct) || 0)),
      wrong: Math.max(0, Math.round(Number(e.wrong) || 0)),
      xp: Math.max(0, Math.round(Number(e.xp) || 0)),
      seconds: Math.max(0, Math.round(Number(e.seconds) || 0)),
    };
  }
  // Retain up to 180 recent days so localStorage stays compact forever
  const keys = Object.keys(out).sort().slice(-180);
  const trimmed: Record<string, DailyActivityEntry> = {};
  for (const k of keys) trimmed[k] = out[k];
  return trimmed;
}

export function getEffectiveStreak(prev: StreakState, now: Date = new Date()): StreakState {
  if (!prev.lastStudyDate) return prev;
  const gap = diffLocalCalendarDays(localDateKey(now), prev.lastStudyDate);
  // If user travelled backwards in time (negative gap) or studied today/yesterday, streak stays intact!
  if (gap <= 1) return prev;
  return {
    current: 0,
    best: Math.max(prev.best, prev.current),
    lastStudyDate: prev.lastStudyDate,
  };
}

export function readProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('coa_prep_progress_v1');
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const rawStreak = parsed.streak ?? DEFAULT_STREAK;
    const isExpired = Boolean(parsed.isExpired);
    const safeGoal =
      parsed.dailyGoalTarget === 2 || parsed.dailyGoalTarget === 3 ? parsed.dailyGoalTarget : 1;
    return {
      profileUid: parsed.profileUid ?? parsed.profile?.uid ?? null,
      bestScores: parsed.bestScores ?? {},
      unitStats: parsed.unitStats ?? {},
      mistakes: parsed.mistakes ?? {},
      streak: getEffectiveStreak({
        current: Math.max(0, Number(rawStreak.current) || 0),
        best: Math.max(0, Number(rawStreak.best) || 0),
        lastStudyDate: rawStreak.lastStudyDate ?? null,
      }),
      recentAttempt: parsed.recentAttempt ?? null,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      pdfPages: {
        practical: Math.max(1, Number(parsed.pdfPages?.practical) || 1),
        theory: Math.max(1, Number(parsed.pdfPages?.theory) || 1),
      },
      lastPdfTab: parsed.lastPdfTab ?? null,
      lastTheorySubtopicId:
        typeof parsed.lastTheorySubtopicId === 'string' ? parsed.lastTheorySubtopicId : null,
      profile: parsed.profile ?? null,
      unlockedModules: isExpired
        ? { ...DEFAULT_UNLOCKED }
        : normalizeUnlocked(parsed.unlockedModules),
      accessExpiresAt: parsed.accessExpiresAt ?? null,
      isExpired,
      pendingPayment: parsed.pendingPayment ?? null,
      studySeconds: Math.max(0, Number(parsed.studySeconds ?? 0) || 0),
      totalCorrectCount: Math.max(0, Number(parsed.totalCorrectCount ?? 0) || 0),
      totalWrongCount: Math.max(0, Number(parsed.totalWrongCount ?? 0) || 0),
      completedTheorySubtopics: Array.isArray(parsed.completedTheorySubtopics)
        ? [...new Set(parsed.completedTheorySubtopics)]
        : [],
      rewardedTheorySubtopics: Array.isArray(parsed.rewardedTheorySubtopics)
        ? [...new Set(parsed.rewardedTheorySubtopics)]
        : Array.isArray(parsed.completedTheorySubtopics)
          ? [...new Set(parsed.completedTheorySubtopics)]
          : [],
      notificationPref: normalizeNotificationPref(parsed.notificationPref),
      dailyGoalTarget: safeGoal,
      dailyActivity: normalizeDailyActivity(parsed.dailyActivity),
      xp: Math.max(0, Math.round(Number(parsed.xp) || 0)),
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? ([...new Set(parsed.unlockedBadges)] as AchievementId[])
        : [],
      masteredMistakesCount: Math.max(0, Math.round(Number(parsed.masteredMistakesCount) || 0)),
      personalBestCount: Math.max(0, Math.round(Number(parsed.personalBestCount) || 0)),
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

export function advanceStreak(prev: StreakState, activityDate: Date = new Date()): StreakState {
  const today = localDateKey(activityDate);
  if (!prev.lastStudyDate) {
    return { current: 1, best: Math.max(prev.best, 1), lastStudyDate: today };
  }
  const gap = diffLocalCalendarDays(today, prev.lastStudyDate);
  // Same day or clock skew backwards — never double-increment or wipe streak
  if (gap <= 0) return prev;
  const current = gap === 1 ? prev.current + 1 : 1;
  return {
    current,
    best: Math.max(prev.best, current),
    lastStudyDate: today,
  };
}

function addDailyEntry(
  log: Record<string, DailyActivityEntry>,
  delta: Partial<DailyActivityEntry>,
  dateKey: string = localDateKey(),
): Record<string, DailyActivityEntry> {
  const prev = log[dateKey] ?? { lessons: 0, quizzes: 0, correct: 0, wrong: 0, xp: 0, seconds: 0 };
  const next = {
    ...log,
    [dateKey]: {
      lessons: prev.lessons + (delta.lessons ?? 0),
      quizzes: prev.quizzes + (delta.quizzes ?? 0),
      correct: prev.correct + (delta.correct ?? 0),
      wrong: prev.wrong + (delta.wrong ?? 0),
      xp: prev.xp + (delta.xp ?? 0),
      seconds: prev.seconds + (delta.seconds ?? 0),
    },
  };
  return normalizeDailyActivity(next);
}

export function recordAttempt(attempt: QuizAttempt): StoredProgress {
  const cur = readProgress();
  const prev = cur.bestScores[attempt.quiz_id];
  const isPersonalBest =
    attempt.quiz_id !== 'MISTAKE-DRILL' && Boolean(prev && attempt.score > prev.score);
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

  // Update Smart Revision Bank (only genuine wrong answers; clear when answered correctly on retry!)
  const nextMistakes: Record<string, MistakeRecord> = { ...cur.mistakes };
  const nowIso = attempt.attempted_at;
  for (const wid of attempt.wrong_question_ids ?? []) {
    const mappedUnit = attempt.wrong_question_units?.[wid];
    const normalizedMapped =
      typeof mappedUnit === 'string' && /^U[1-7]$/.test(mappedUnit) ? mappedUnit : undefined;
    const unitMatch = wid.match(/U([1-7])/);
    const unitCode = normalizedMapped ?? (unitMatch ? `U${unitMatch[1]}` : 'U1');
    const existing = nextMistakes[wid];
    nextMistakes[wid] = {
      questionId: wid,
      unit: normalizedMapped ?? existing?.unit ?? unitCode,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastWrongAt: nowIso,
    };
  }
  let clearedThisAttempt = 0;
  for (const cid of attempt.correct_question_ids ?? []) {
    if (nextMistakes[cid]) {
      delete nextMistakes[cid];
      clearedThisAttempt += 1;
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

  const correctLen = attempt.correct_question_ids?.length ?? 0;
  const wrongLen = attempt.wrong_question_ids?.length ?? 0;
  const xpEarned = Math.max(
    10,
    correctLen * 2 + (attempt.passed ? 20 : 5) + (isPersonalBest ? 10 : 0) + clearedThisAttempt * 3,
  );
  const secs = Math.max(0, attempt.duration_seconds || 0);
  const attemptDate = new Date(attempt.attempted_at);
  const dateKey = Number.isNaN(attemptDate.getTime()) ? localDateKey() : localDateKey(attemptDate);

  const next: StoredProgress = {
    ...cur,
    bestScores: nextBestScores,
    unitStats: nextUnitStats,
    mistakes: nextMistakes,
    streak: advanceStreak(cur.streak, Number.isNaN(attemptDate.getTime()) ? new Date() : attemptDate),
    recentAttempt: attempt.quiz_id === 'MISTAKE-DRILL' ? cur.recentAttempt : attempt,
    studySeconds: (cur.studySeconds || 0) + secs,
    totalCorrectCount: (cur.totalCorrectCount || 0) + correctLen,
    totalWrongCount: (cur.totalWrongCount || 0) + wrongLen,
    xp: (cur.xp || 0) + xpEarned,
    masteredMistakesCount: (cur.masteredMistakesCount || 0) + clearedThisAttempt,
    personalBestCount: (cur.personalBestCount || 0) + (isPersonalBest ? 1 : 0),
    dailyActivity: addDailyEntry(
      cur.dailyActivity,
      { quizzes: 1, correct: correctLen, wrong: wrongLen, xp: xpEarned, seconds: secs },
      dateKey,
    ),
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
  const safePage = Math.max(1, page);
  if (cur.pdfPages[kind] === safePage && cur.lastPdfTab === kind) return cur;
  const next: StoredProgress = {
    ...cur,
    pdfPages: { ...cur.pdfPages, [kind]: safePage },
    lastPdfTab: kind,
  };
  writeProgress(next);
  return next;
}

export function saveLastTheorySubtopic(subtopicId: string | null): StoredProgress {
  const cur = readProgress();
  if (cur.lastTheorySubtopicId === subtopicId) return cur;
  const next: StoredProgress = {
    ...cur,
    lastTheorySubtopicId: subtopicId,
  };
  writeProgress(next);
  return next;
}

export function saveProfile(profile: StudentProfile | null): StoredProgress {
  const cur = readProgress();
  if (profile === null) {
    clearAllQuizDrafts();
    try {
      localStorage.removeItem(SHORTCUT_PROGRESS_KEY);
      localStorage.removeItem('coa_prep_progress_v1');
    } catch {
      // Ignore storage restriction
    }
    const clean: StoredProgress = {
      ...DEFAULT_PROGRESS,
      profileUid: null,
      profile: null,
      notificationPref: cur.notificationPref,
      dailyGoalTarget: cur.dailyGoalTarget,
    };
    writeProgress(clean);
    return clean;
  }
  // Cross-account isolation: if a DIFFERENT Google account signs in on the same device,
  // reset local learning state so Student A's scores/mistakes never pollute Student B's cloud record.
  if (profile?.uid && cur.profileUid && cur.profileUid !== profile.uid) {
    clearAllQuizDrafts();
    try {
      localStorage.removeItem(SHORTCUT_PROGRESS_KEY);
    } catch {
      // Ignore storage restriction
    }
    const clean: StoredProgress = {
      ...DEFAULT_PROGRESS,
      profileUid: profile.uid,
      profile,
      notificationPref: cur.notificationPref,
      dailyGoalTarget: cur.dailyGoalTarget,
    };
    writeProgress(clean);
    return clean;
  }
  const next: StoredProgress = {
    ...cur,
    profile,
    profileUid: profile?.uid ?? cur.profileUid,
  };
  writeProgress(next);
  return next;
}

export function saveUnlockedModules(
  mods: Partial<UnlockedModules>,
  authoritative = false,
  expiryMeta?: { accessExpiresAt?: string | null; isExpired?: boolean },
): StoredProgress {
  const cur = readProgress();
  const mergedRaw: Partial<UnlockedModules> = authoritative
    ? mods
    : { ...cur.unlockedModules, ...mods };
  const nextIsExpired =
    expiryMeta?.isExpired !== undefined ? Boolean(expiryMeta.isExpired) : Boolean(cur.isExpired);
  const next: StoredProgress = {
    ...cur,
    unlockedModules: nextIsExpired ? { ...DEFAULT_UNLOCKED } : normalizeUnlocked(mergedRaw),
    ...(expiryMeta?.accessExpiresAt !== undefined
      ? { accessExpiresAt: expiryMeta.accessExpiresAt }
      : {}),
    ...(expiryMeta?.isExpired !== undefined ? { isExpired: Boolean(expiryMeta.isExpired) } : {}),
  };
  writeProgress(next);
  return next;
}

export function toggleTheoryCompleted(subtopicId: string): StoredProgress {
  const cur = readProgress();
  const set = new Set(cur.completedTheorySubtopics || []);
  const rewardedSet = new Set(cur.rewardedTheorySubtopics || []);
  const markingComplete = !set.has(subtopicId);
  if (markingComplete) set.add(subtopicId);
  else set.delete(subtopicId);

  // Prevent double-counting streaks/XP when toggling the same lesson off and on!
  const firstTimeCompletion = markingComplete && !rewardedSet.has(subtopicId);
  if (firstTimeCompletion) rewardedSet.add(subtopicId);

  const next: StoredProgress = {
    ...cur,
    completedTheorySubtopics: [...set].sort(),
    rewardedTheorySubtopics: [...rewardedSet].sort(),
    streak: firstTimeCompletion ? advanceStreak(cur.streak) : cur.streak,
    xp: firstTimeCompletion ? (cur.xp || 0) + 15 : cur.xp || 0,
    dailyActivity: firstTimeCompletion
      ? addDailyEntry(cur.dailyActivity, { lessons: 1, xp: 15, seconds: 120 })
      : cur.dailyActivity,
  };
  writeProgress(next);
  return next;
}

export function mergeCompletedTheory(cloudIds: string[]): StoredProgress {
  const cur = readProgress();
  const cleanCloud = normalizeTheoryIdList(cloudIds);
  const merged = normalizeTheoryIdList([...(cur.completedTheorySubtopics || []), ...cleanCloud]);
  const rewarded = normalizeTheoryIdList([...(cur.rewardedTheorySubtopics || []), ...cleanCloud]);
  const next: StoredProgress = {
    ...cur,
    completedTheorySubtopics: merged,
    rewardedTheorySubtopics: rewarded,
  };
  writeProgress(next);
  return next;
}

export function saveNotificationPref(pref: NotificationPreference): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = { ...cur, notificationPref: normalizeNotificationPref(pref) };
  writeProgress(next);
  return next;
}

export function saveDailyGoalTarget(target: 1 | 2 | 3): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = { ...cur, dailyGoalTarget: target };
  writeProgress(next);
  return next;
}

export function saveUnlockedBadges(badges: AchievementId[]): StoredProgress {
  const cur = readProgress();
  const merged = [...new Set([...cur.unlockedBadges, ...badges])];
  if (merged.length === cur.unlockedBadges.length) return cur;
  const next: StoredProgress = { ...cur, unlockedBadges: merged };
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
  const next: StoredProgress = {
    ...cur,
    studySeconds: (cur.studySeconds || 0) + delta,
    dailyActivity: addDailyEntry(cur.dailyActivity, { seconds: delta }),
  };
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

function mergeScoreRecordMap(
  localScores: Record<string, QuizScoreRecord>,
  cloudScores: Record<string, QuizScoreRecord>,
): Record<string, QuizScoreRecord> {
  const merged: Record<string, QuizScoreRecord> = { ...localScores };
  for (const [qid, cRec] of Object.entries(cloudScores)) {
    const lRec = merged[qid];
    if (!lRec) {
      merged[qid] = { ...cRec };
      continue;
    }
    const bestScore = Math.max(cRec.score || 0, lRec.score || 0);
    const maxMarks = Math.max(cRec.maxMarks || 0, lRec.maxMarks || 0);
    const attempts = Math.max(cRec.attempts || 0, lRec.attempts || 0);
    const cloudIsNewer = Boolean(cRec.lastAt && (!lRec.lastAt || cRec.lastAt > lRec.lastAt));
    const latestRec = cloudIsNewer ? cRec : lRec;
    merged[qid] = {
      ...lRec,
      ...(cloudIsNewer ? cRec : {}),
      score: bestScore,
      latestScore: latestRec.latestScore ?? latestRec.score ?? bestScore,
      maxMarks,
      attempts,
      lastMode: latestRec.lastMode ?? lRec.lastMode ?? cRec.lastMode,
      lastAt: latestRec.lastAt || lRec.lastAt || cRec.lastAt,
      lastAnswers: lRec.lastAnswers ?? cRec.lastAnswers,
    };
  }
  return merged;
}

export function mergeCloudScores(
  cloudScores: Record<string, QuizScoreRecord>,
): StoredProgress {
  const cur = readProgress();
  const next: StoredProgress = {
    ...cur,
    bestScores: mergeScoreRecordMap(cur.bestScores, cloudScores),
  };
  writeProgress(next);
  return next;
}

export function mergeCloudProgress(cloud: {
  bestScores?: Record<string, QuizScoreRecord>;
  unitStats?: Record<string, UnitAccuracyRecord>;
  topMistakes?: MistakeRecord[];
  completedTheorySubtopics?: string[];
  shortcutFlashcards?: ShortcutFlashcardProgressMap;
  currentStreak?: number;
  bestStreak?: number;
  lastStudyDate?: string | null;
  unlockedModules?: UnlockedModules;
  accessExpiresAt?: string | null;
  isExpired?: boolean;
}): StoredProgress {
  const cur = readProgress();
  const mergedScores = mergeScoreRecordMap(cur.bestScores, cloud.bestScores ?? {});

  // Non-regressing unit stats merge
  const mergedUnits: Record<string, UnitAccuracyRecord> = { ...cur.unitStats };
  for (const [uk, cu] of Object.entries(cloud.unitStats ?? {})) {
    const lu = mergedUnits[uk];
    if (!lu || cu.total > lu.total || cu.attempts > lu.attempts) {
      mergedUnits[uk] = {
        earned: Math.max(cu.earned || 0, lu?.earned || 0),
        total: Math.max(cu.total || 0, lu?.total || 0),
        attempts: Math.max(cu.attempts || 0, lu?.attempts || 0),
      };
    }
  }

  // Merge mistakes (restore on reinstall without dropping local items)
  const mergedMistakes: Record<string, MistakeRecord> = { ...cur.mistakes };
  for (const m of cloud.topMistakes ?? []) {
    if (!m?.questionId) continue;
    const prev = mergedMistakes[m.questionId];
    if (!prev || m.wrongCount > prev.wrongCount) {
      mergedMistakes[m.questionId] = {
        questionId: m.questionId,
        unit: m.unit || prev?.unit || 'U1',
        wrongCount: Math.max(m.wrongCount || 1, prev?.wrongCount || 1),
        lastWrongAt: m.lastWrongAt || prev?.lastWrongAt || new Date().toISOString(),
      };
    }
  }

  const cleanCloudTheory = normalizeTheoryIdList(cloud.completedTheorySubtopics);
  const mergedTheory = normalizeTheoryIdList([
    ...(cur.completedTheorySubtopics || []),
    ...cleanCloudTheory,
  ]);
  const rewardedTheory = normalizeTheoryIdList([
    ...(cur.rewardedTheorySubtopics || []),
    ...cleanCloudTheory,
  ]);

  if (cloud.shortcutFlashcards && Object.keys(cloud.shortcutFlashcards).length > 0) {
    mergeShortcutFlashcards(cloud.shortcutFlashcards);
  }

  const mergedLastDate =
    cloud.lastStudyDate && (!cur.streak.lastStudyDate || cloud.lastStudyDate > cur.streak.lastStudyDate)
      ? cloud.lastStudyDate
      : cur.streak.lastStudyDate;
  const mergedStreak: StreakState = getEffectiveStreak({
    current: Math.max(cur.streak.current, cloud.currentStreak ?? 0),
    best: Math.max(cur.streak.best, cloud.bestStreak ?? 0),
    lastStudyDate: mergedLastDate,
  });

  const nextIsExpired =
    cloud.isExpired !== undefined ? Boolean(cloud.isExpired) : Boolean(cur.isExpired);
  const nextUnlocked = nextIsExpired
    ? { ...DEFAULT_UNLOCKED }
    : cloud.unlockedModules
      ? normalizeUnlocked(cloud.unlockedModules)
      : cur.unlockedModules;
  const next: StoredProgress = {
    ...cur,
    bestScores: mergedScores,
    unitStats: mergedUnits,
    mistakes: mergedMistakes,
    completedTheorySubtopics: mergedTheory,
    rewardedTheorySubtopics: rewardedTheory,
    streak: mergedStreak,
    unlockedModules: nextUnlocked,
    ...(cloud.accessExpiresAt !== undefined ? { accessExpiresAt: cloud.accessExpiresAt } : {}),
    ...(cloud.isExpired !== undefined ? { isExpired: Boolean(cloud.isExpired) } : {}),
  };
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
    weakest:
      list.length > 1
        ? { unit: list[list.length - 1].unit, pct: list[list.length - 1].pct }
        : list.length
          ? { unit: list[0].unit, pct: list[0].pct }
          : null,
    list,
  };
}

// ---------- In-Progress Quiz Draft Persistence (survives background kills) ----------
export interface QuizDraftState {
  quizId: string;
  answers: Record<string, string>;
  flagged: Record<number, boolean>;
  stepIndex: number;
  secondsLeft: number;
  savedAt: string;
}

export function saveQuizDraft(draft: QuizDraftState): void {
  try {
    localStorage.setItem(`${QUIZ_DRAFT_PREFIX}${draft.quizId}`, JSON.stringify(draft));
  } catch {
    // Non-fatal
  }
}

export function readQuizDraft(quizId: string): QuizDraftState | null {
  try {
    const raw = localStorage.getItem(`${QUIZ_DRAFT_PREFIX}${quizId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuizDraftState;
    if (!parsed || parsed.quizId !== quizId || typeof parsed.answers !== 'object') return null;
    // Expire drafts older than 24h
    const ageMs = Date.now() - (Date.parse(parsed.savedAt || '') || 0);
    if (ageMs > 86_400_000) {
      clearQuizDraft(quizId);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearQuizDraft(quizId: string): void {
  try {
    localStorage.removeItem(`${QUIZ_DRAFT_PREFIX}${quizId}`);
  } catch {
    // Non-fatal
  }
}

export function clearAllQuizDrafts(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(QUIZ_DRAFT_PREFIX)) toRemove.push(k);
    }
    for (const k of toRemove) localStorage.removeItem(k);
  } catch {
    // Non-fatal
  }
}

export function findLatestQuizDraft(allowedQuizIds?: Set<string>): QuizDraftState | null {
  try {
    let best: QuizDraftState | null = null;
    let bestTs = 0;
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(QUIZ_DRAFT_PREFIX)) continue;
      const quizId = k.slice(QUIZ_DRAFT_PREFIX.length);
      if (allowedQuizIds && !allowedQuizIds.has(quizId)) continue;
      const draft = readQuizDraft(quizId);
      if (!draft || Object.keys(draft.answers).length === 0) continue;
      const ts = Date.parse(draft.savedAt || '') || 0;
      if (ts > bestTs) {
        bestTs = ts;
        best = draft;
      }
    }
    return best;
  } catch {
    return null;
  }
}
