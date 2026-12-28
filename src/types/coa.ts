export type QuizType = 'subtopic' | 'unit_exam' | 'pyq' | 'govt_model' | 'model_test';
export type QuestionType = 'mcq' | 'two_statement' | 'match' | 'true_false';
export type PlatformTag = 'ms_office' | 'open_source' | 'e_office' | 'general';
export type Difficulty = 'easy' | 'moderate' | 'difficult';
export type QuizMode = 'practice' | 'exam';
export type AppTab = 'home' | 'quizzes' | 'practical' | 'theory' | 'courses' | 'performance' | 'profile';
export type PdfViewerKind = 'practical' | 'theory';
export type CoaModuleKey = 'complete_pass' | 'theory_quiz_combo' | 'quiz' | 'practical';

export const COA_DISTINCTION_PCT = 75;

export interface UnlockedModules {
  practical: boolean;
  theory: boolean;
  quiz: boolean;
  theory_quiz_combo: boolean;
  complete_pass: boolean;
}

export interface PendingPaymentRef {
  txnId: string;
  moduleKey: CoaModuleKey;
  createdAt: string;
}

export interface QuizEntry {
  quiz_id: string;
  title: string;
  unit: number | null;
  quiz_type: QuizType;
  question_count: number;
  max_marks: number;
  duration_minutes: number;
  question_types: Partial<Record<QuestionType, number>>;
  difficulty: Partial<Record<Difficulty, number>>;
  json_path: string;
}

export interface ModuleStats {
  quizzes: number;
  questions: number;
  marks: number;
  difficulty: Partial<Record<Difficulty, number>>;
  platforms: Partial<Record<PlatformTag, number>>;
}

export interface BankManifest {
  bank_id: string;
  title: string;
  syllabus_effective: string;
  totals: {
    total_modules: number;
    total_quizzes: number;
    total_questions: number;
    total_marks: number;
    difficulty: Partial<Record<Difficulty, number>>;
    platforms: Partial<Record<PlatformTag, number>>;
    units: Record<string, number>;
    by_module: {
      units: ModuleStats;
      pyq: ModuleStats;
      govt_model: ModuleStats;
      model_tests: ModuleStats;
    };
  };
  modules: {
    units: QuizEntry[];
    pyq: QuizEntry[];
    govt_model: QuizEntry[];
    model_tests: QuizEntry[];
  };
}

export interface QuestionItem {
  id: string;
  unit: string;
  subtopic: string;
  quiz_type: QuizType;
  quiz_id: string;
  question_number?: number;
  question_type: QuestionType;
  marks: 1 | 2;
  platform_tag: PlatformTag;
  difficulty: Difficulty;
  source_tag: string;
  question_text: string;
  statements?: { I: string; II: string };
  options?: Record<string, string>;
  match_block_id?: string;
  match_pair?: { left: string; right_key: string; right_text: string };
  correct_answer: string;
  explanation: string;
  key_status?: string;
  source_pdf_answer?: string;
}

export interface QuizAttempt {
  quiz_id: string;
  title: string;
  mode: QuizMode;
  score: number;
  max_marks: number;
  passed: boolean;
  attempted_at: string;
  duration_seconds: number;
  section_scores: Record<string, { earned: number; total: number }>;
  answers?: Record<string, string>;
  unit_breakdown?: Record<string, { earned: number; total: number }>;
  wrong_question_ids?: string[];
  wrong_question_units?: Record<string, string>;
  correct_question_ids?: string[];
}

export interface QuizScoreRecord {
  score: number;
  latestScore: number;
  maxMarks: number;
  attempts: number;
  lastMode: QuizMode;
  lastAt: string;
  lastAnswers?: Record<string, string>;
}

export interface UnitAccuracyRecord {
  earned: number;
  total: number;
  attempts: number;
}

export interface MistakeRecord {
  questionId: string;
  unit: string;
  wrongCount: number;
  lastWrongAt: string;
}

export interface StreakState {
  current: number;
  best: number;
  lastStudyDate: string | null; // YYYY-MM-DD
}

export interface StudentProfile {
  uid?: string;
  email: string;
  name: string;
  areaName: string;
  mobileNumber: string;
  photoUrl?: string;
  provider?: 'google' | 'local';
  updatedAt: string;
}

export type NotificationSlot = 'morning' | 'evening';

export interface NotificationCategories {
  dailyGoal: boolean;
  weakTopics: boolean;
  streakMilestones: boolean;
  weeklySummary: boolean;
}

export interface NotificationPreference {
  enabled: boolean;
  slot: NotificationSlot; // legacy quick slot ('morning' = 8:00 AM, 'evening' = 7:00 PM)
  reminderHour?: number; // 0-23 local hour (default 19)
  reminderMinute?: number; // 0-59 local minute (default 0)
  quietStartHour?: number; // 0-23 local hour (default 21 = 9 PM)
  quietEndHour?: number; // 0-23 local hour (default 7 = 7 AM)
  maxPerDay?: 1 | 2; // default 1 (Play-friendly, anti-spam)
  pausedUntil?: string | null; // ISO date YYYY-MM-DD
  categories?: NotificationCategories;
}

export interface DailyActivityEntry {
  lessons: number;
  quizzes: number;
  correct: number;
  wrong: number;
  xp: number;
  seconds: number;
}

export type AchievementId =
  | 'first_lesson'
  | 'first_quiz'
  | 'streak_7'
  | 'accuracy_climber'
  | 'unit_master'
  | 'smart_reviser'
  | 'personal_best'
  | 'mock_ready';

export interface StoredProgress {
  profileUid?: string | null;
  bestScores: Record<string, QuizScoreRecord>;
  unitStats: Record<string, UnitAccuracyRecord>; // keyed by U1..U7
  mistakes: Record<string, MistakeRecord>; // keyed by question.id
  streak: StreakState;
  recentAttempt: QuizAttempt | null;
  bookmarks: string[];
  pdfPages: {
    practical: number;
    theory: number;
  };
  lastPdfTab: 'practical' | 'theory' | null;
  lastTheorySubtopicId?: string | null;
  profile: StudentProfile | null;
  unlockedModules: UnlockedModules;
  accessExpiresAt?: string | null;
  isExpired?: boolean;
  pendingPayment: PendingPaymentRef | null;
  studySeconds: number;
  totalCorrectCount: number;
  totalWrongCount: number;
  completedTheorySubtopics: string[];
  rewardedTheorySubtopics?: string[];
  notificationPref: NotificationPreference;
  dailyGoalTarget: 1 | 2 | 3;
  dailyActivity: Record<string, DailyActivityEntry>; // YYYY-MM-DD -> activity
  xp: number;
  unlockedBadges: AchievementId[];
  masteredMistakesCount: number;
  personalBestCount: number;
}

export const UNIT_NAMES: Record<number, string> = {
  1: 'Basics of Computer',
  2: 'Operating Systems (Windows & Linux)',
  3: 'Word Processing (Word & Writer)',
  4: 'Spreadsheets (Excel & Calc)',
  5: 'Presentations (PowerPoint & Impress)',
  6: 'e-Office Applications',
  7: 'Digital Communication & Apps',
};

export const UNIT_SHORT_NAMES: Record<number, string> = {
  1: 'Computer Basics',
  2: 'OS: Win & Linux',
  3: 'Word & Writer',
  4: 'Excel & Calc',
  5: 'PPT & Impress',
  6: 'e-Office (NEW)',
  7: 'Digital Comm',
};

export interface PdfQuickJump {
  key: string;
  label: string;
  page: number;
}

export const PRACTICAL_QUICK_JUMPS: PdfQuickJump[] = [
  { key: 'toc', label: 'Contents — All 38 Exercises', page: 3 },
  { key: 'scheme', label: 'Exam Scheme & How to Study', page: 4 },
  { key: 'u2', label: 'Unit 2 — Operating Systems (Ex. 01–07)', page: 5 },
  { key: 'u3', label: 'Unit 3 — Word Processing (Ex. 08–15)', page: 22 },
  { key: 'u3-go', label: 'Ex. 8a–8k — G.O., Letters & Circular', page: 28 },
  { key: 'u4', label: 'Unit 4 — Spreadsheets (Ex. 16–20)', page: 57 },
  { key: 'u5', label: 'Unit 5 — Presentations (Ex. 21–24)', page: 70 },
  { key: 'u6', label: 'Unit 6 — NIC e-Office v7.0 (Ex. 25–31)', page: 79 },
  { key: 'u7', label: 'Unit 7 — Internet, Google & Scan (Ex. 32–38)', page: 94 },
  { key: 'appa', label: 'Appendix A — Master Keyboard Shortcuts', page: 110 },
  { key: 'appb', label: 'Appendix B — 1-Hr Exam-Day Checklist', page: 111 },
  { key: 'appc', label: 'Appendix C — PYQ Final Exam Questions', page: 112 },
];

export const THEORY_UNIT_DEFAULT_PAGES: PdfQuickJump[] = [
  { key: 'toc', label: 'Contents / Index', page: 8 },
  { key: 'u1', label: 'Unit 1 — Basics of Computer', page: 10 },
  { key: 'u2', label: 'Unit 2 — Operating Systems (Windows & Linux)', page: 64 },
  { key: 'u3', label: 'Unit 3 — Word Processing (Word & Writer)', page: 103 },
  { key: 'u4', label: 'Unit 4 — Calculations & Sheets (Excel & Calc)', page: 144 },
  { key: 'u5', label: 'Unit 5 — Presentations (PPT & Impress)', page: 180 },
  { key: 'u6', label: 'Unit 6 — NIC e-Office Applications', page: 203 },
  { key: 'u7', label: 'Unit 7 — Digital Communication', page: 234 },
  { key: 'bm1', label: 'BM.1 — Master Keyboard Shortcuts', page: 268 },
  { key: 'bm2', label: 'BM.2 — Master A–Z Acronym Index', page: 270 },
  { key: 'bm8', label: 'BM.8 — 240 Verified PYQs Appendix', page: 282 },
];
