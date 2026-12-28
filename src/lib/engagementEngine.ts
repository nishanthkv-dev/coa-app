/**
 * Pure, deterministic Student Engagement Engine for COA Exam DoTE Prep.
 * Powers Daily Study Goals, Weekly Summaries, Academic Achievement Badges,
 * and Explainable Next-Step Recommendations (zero invented progress).
 */
import type { AchievementId, BankManifest, QuizEntry, StoredProgress } from '../types/coa';
import { UNIT_SHORT_NAMES } from '../types/coa';
import { THEORY_NOTES } from '../data/theoryNotes';
import { dateKeyDaysAgo, findLatestQuizDraft, getUnitInsights, localDateKey } from './storage';
import { getSubtopicShortTitle } from './theoryVisuals';

export interface DailyGoalStatus {
  target: 1 | 2 | 3;
  completed: number;
  lessonsToday: number;
  quizzesToday: number;
  xpToday: number;
  pct: number;
  met: boolean;
}

export function computeDailyGoalStatus(
  progress: StoredProgress,
  now: Date = new Date(),
): DailyGoalStatus {
  const key = localDateKey(now);
  const entry = progress.dailyActivity?.[key];
  const lessonsToday = entry?.lessons ?? 0;
  const quizzesToday = entry?.quizzes ?? 0;
  const xpToday = entry?.xp ?? 0;
  const completed = lessonsToday + quizzesToday;
  const target = progress.dailyGoalTarget || 1;
  return {
    target,
    completed,
    lessonsToday,
    quizzesToday,
    xpToday,
    pct: Math.min(100, Math.round((completed / target) * 100)),
    met: completed >= target,
  };
}

export interface WeeklyDayPoint {
  dateKey: string;
  label: string;
  tasks: number;
  xp: number;
  isToday: boolean;
}

export interface WeeklySummary {
  days: WeeklyDayPoint[];
  totalQuizzes: number;
  totalLessons: number;
  totalXp: number;
  activeDays: number;
  weeklyAccuracyPct: number | null;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeWeeklySummary(
  progress: StoredProgress,
  now: Date = new Date(),
): WeeklySummary {
  const days: WeeklyDayPoint[] = [];
  let totalQuizzes = 0;
  let totalLessons = 0;
  let totalXp = 0;
  let activeDays = 0;
  let totalCorrect = 0;
  let totalWrong = 0;

  for (let i = 6; i >= 0; i -= 1) {
    const key = dateKeyDaysAgo(i, now);
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const entry = progress.dailyActivity?.[key];
    const tasks = (entry?.lessons ?? 0) + (entry?.quizzes ?? 0);
    const xp = entry?.xp ?? 0;
    if (tasks > 0) activeDays += 1;
    totalLessons += entry?.lessons ?? 0;
    totalQuizzes += entry?.quizzes ?? 0;
    totalXp += xp;
    totalCorrect += entry?.correct ?? 0;
    totalWrong += entry?.wrong ?? 0;
    days.push({
      dateKey: key,
      label: WEEKDAY_LABELS[dt.getDay()],
      tasks,
      xp,
      isToday: i === 0,
    });
  }

  const attempts = totalCorrect + totalWrong;
  return {
    days,
    totalQuizzes,
    totalLessons,
    totalXp,
    activeDays,
    weeklyAccuracyPct: attempts > 0 ? Math.round((totalCorrect / attempts) * 100) : null,
  };
}

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export function evaluateAchievements(
  manifest: BankManifest,
  progress: StoredProgress,
): AchievementDef[] {
  const completedLessons = (progress.completedTheorySubtopics || []).length;
  const completedQuizzes = Object.keys(progress.bestScores || {}).length;
  const bestStreak = Math.max(progress.streak?.best || 0, progress.streak?.current || 0);
  const hasHighScoreUnit = Object.values(progress.unitStats || {}).some(
    (u) => u.total >= 20 && u.earned / u.total >= 0.8,
  );
  const hasMockCompleted = manifest.modules.model_tests.some((m) =>
    Boolean(progress.bestScores[m.quiz_id]),
  );
  const insights = getUnitInsights(progress);
  const hasImprovedAccuracy =
    progress.personalBestCount > 0 || (insights.strongest?.pct ?? 0) >= 75;

  const list: AchievementDef[] = [
    {
      id: 'first_lesson',
      title: 'First Lesson',
      description: 'Read & mark 1 theory topic complete',
      icon: '📘',
      unlocked: completedLessons >= 1 || progress.unlockedBadges.includes('first_lesson'),
    },
    {
      id: 'first_quiz',
      title: 'First Quiz',
      description: 'Finish your first practice quiz',
      icon: '🎯',
      unlocked: completedQuizzes >= 1 || progress.unlockedBadges.includes('first_quiz'),
    },
    {
      id: 'streak_7',
      title: '7-Day Habit',
      description: 'Study on 7 consecutive days',
      icon: '🔥',
      unlocked: bestStreak >= 7 || progress.unlockedBadges.includes('streak_7'),
    },
    {
      id: 'accuracy_climber',
      title: 'Accuracy Climber',
      description: 'Reach 75%+ in any unit or beat a score',
      icon: '📈',
      unlocked: hasImprovedAccuracy || progress.unlockedBadges.includes('accuracy_climber'),
    },
    {
      id: 'unit_master',
      title: 'Unit Distinction',
      description: 'Score 80%+ accuracy on a unit (20+ marks)',
      icon: '🏅',
      unlocked: hasHighScoreUnit || progress.unlockedBadges.includes('unit_master'),
    },
    {
      id: 'smart_reviser',
      title: 'Smart Reviser',
      description: 'Clear 3+ missed questions on retry',
      icon: '✨',
      unlocked:
        (progress.masteredMistakesCount || 0) >= 3 ||
        progress.unlockedBadges.includes('smart_reviser'),
    },
    {
      id: 'personal_best',
      title: 'Personal Best',
      description: 'Beat your previous best score on a retake',
      icon: '🏆',
      unlocked:
        (progress.personalBestCount || 0) >= 1 ||
        progress.unlockedBadges.includes('personal_best'),
    },
    {
      id: 'mock_ready',
      title: 'Exam Simulator',
      description: 'Complete 1 Full 50-Mark Model Test',
      icon: '👑',
      unlocked: hasMockCompleted || progress.unlockedBadges.includes('mock_ready'),
    },
  ];
  return list;
}

export interface StudyRecommendation {
  kind: 'resume_quiz' | 'weak_topic' | 'read_theory' | 'take_quiz' | 'take_exam';
  badge: string;
  title: string;
  subtitle: string;
  reason: string;
  ctaLabel: string;
  subtopicId?: string;
  quizEntry?: QuizEntry;
  unitNum?: number;
}

export function computeExplainableRecommendation(
  manifest: BankManifest,
  progress: StoredProgress,
): StudyRecommendation | null {
  const allQuizzes = [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ];

  // 1. Resume in-progress quiz draft first
  const draft = findLatestQuizDraft(new Set(allQuizzes.map((q) => q.quiz_id)));
  if (draft) {
    const entry = allQuizzes.find((q) => q.quiz_id === draft.quizId);
    if (entry) {
      const answered = Object.keys(draft.answers).length;
      return {
        kind: 'resume_quiz',
        badge: 'Resume Draft',
        title: getSubtopicShortTitle(entry.quiz_id, entry.title),
        subtitle: `${answered} of ${entry.question_count} questions saved automatically`,
        reason: 'You started this quiz earlier — pick up right where you left off.',
        ctaLabel: 'Resume Quiz',
        quizEntry: entry,
      };
    }
  }

  // 2. Weakest unit revision when student has accumulated real mistakes or < 55% accuracy
  const insights = getUnitInsights(progress);
  const mistakeCount = Object.keys(progress.mistakes || {}).length;
  if (insights.weakest && insights.weakest.pct < 55 && mistakeCount >= 3) {
    const unitNum = parseInt(insights.weakest.unit.slice(1), 10) || 1;
    return {
      kind: 'weak_topic',
      badge: 'Recommended Revision',
      title: `Strengthen Unit ${unitNum}: ${UNIT_SHORT_NAMES[unitNum]}`,
      subtitle: `${mistakeCount} missed ${mistakeCount === 1 ? 'question' : 'questions'} in your Revision Bank`,
      reason: `Based on your recent accuracy (${insights.weakest.pct}% in ${insights.weakest.unit}).`,
      ctaLabel: 'Review & Practice',
      unitNum,
    };
  }

  // 3. Sequential guided path: Theory → Quiz across U1-ST1..U7-ST4
  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const nextNote = THEORY_NOTES.find(
    (n) => !revisedSet.has(n.id) || !progress.bestScores[n.id],
  );
  if (nextNote) {
    const matchingQuiz = manifest.modules.units.find((q) => q.quiz_id === nextNote.id);
    const shortTitle = getSubtopicShortTitle(nextNote.id, nextNote.title);
    if (!revisedSet.has(nextNote.id)) {
      return {
        kind: 'read_theory',
        badge: `Unit ${nextNote.unit} • ${nextNote.readMinutes}m read`,
        title: `${nextNote.id}: ${shortTitle}`,
        subtitle: nextNote.title,
        reason: 'Next unrevised topic in your June 2025 DoTE syllabus path.',
        ctaLabel: 'Read Theory',
        subtopicId: nextNote.id,
        quizEntry: matchingQuiz,
      };
    }
    if (matchingQuiz) {
      return {
        kind: 'take_quiz',
        badge: `Unit ${nextNote.unit} • Theory ✓`,
        title: `Quiz: ${shortTitle}`,
        subtitle: `${matchingQuiz.question_count} exam-style questions (${matchingQuiz.max_marks} marks)`,
        reason: 'You finished reading this note — test recall now to lock it into memory.',
        ctaLabel: `Take ${nextNote.id} Quiz`,
        subtopicId: nextNote.id,
        quizEntry: matchingQuiz,
      };
    }
  }

  // 4. Next unattempted 50-Mark Exam or Full Model Test
  const nextExam = [
    ...manifest.modules.units.filter((q) => q.quiz_type === 'unit_exam'),
    ...manifest.modules.model_tests,
  ].find((q) => !progress.bestScores[q.quiz_id]);
  if (nextExam) {
    return {
      kind: 'take_exam',
      badge: '50-Mark Exam',
      title: nextExam.title,
      subtitle: `${nextExam.duration_minutes} mins timed simulation`,
      reason: 'All 31 subtopics completed — build exam-hall speed with full mocks.',
      ctaLabel: 'Start 50-Mark Exam',
      quizEntry: nextExam,
    };
  }

  return null;
}

export function getXpLevel(xp: number): { level: number; title: string; nextLevelXp: number; pct: number } {
  const safeXp = Math.max(0, Math.round(xp || 0));
  const level = Math.floor(safeXp / 150) + 1;
  const start = (level - 1) * 150;
  const nextLevelXp = level * 150;
  const title =
    level >= 10
      ? 'Distinction Scholar'
      : level >= 6
        ? 'Exam Contender'
        : level >= 3
          ? 'Focused Learner'
          : 'COA Starter';
  return {
    level,
    title,
    nextLevelXp,
    pct: Math.min(100, Math.round(((safeXp - start) / 150) * 100)),
  };
}
