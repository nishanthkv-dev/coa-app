import type { QuizAttempt, StoredProgress, StudentProfile } from '../types/coa';

const STORAGE_KEY = 'coa_prep_progress_v2';

const DEFAULT_PROGRESS: StoredProgress = {
  bestScores: {},
  recentAttempt: null,
  bookmarks: [],
  pdfPages: { practical: 1, theory: 1 },
  lastPdfTab: null,
  profile: null,
};

export function readProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('coa_prep_progress_v1');
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      bestScores: parsed.bestScores ?? {},
      recentAttempt: parsed.recentAttempt ?? null,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      pdfPages: {
        practical: parsed.pdfPages?.practical ?? 1,
        theory: parsed.pdfPages?.theory ?? 1,
      },
      lastPdfTab: parsed.lastPdfTab ?? null,
      profile: parsed.profile ?? null,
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

export function recordAttempt(attempt: QuizAttempt): StoredProgress {
  const cur = readProgress();
  const prev = cur.bestScores[attempt.quiz_id];
  const bestScore = prev ? Math.max(prev.score, attempt.score) : attempt.score;
  const next: StoredProgress = {
    ...cur,
    bestScores: {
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
    },
    recentAttempt: attempt,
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

export function mergeCloudScores(cloudScores: Record<string, StoredProgress['bestScores'][string]>): StoredProgress {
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
