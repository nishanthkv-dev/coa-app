import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Crown,
  FileText,
  Flame,
  History,
  Keyboard,
  Landmark,
  MonitorCheck,
  Play,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { AppTab, BankManifest, PdfViewerKind, QuizEntry, StoredProgress } from '../types/coa';
import { COA_DISTINCTION_PCT, UNIT_SHORT_NAMES } from '../types/coa';
import { getUnitInsights } from '../lib/storage';
import {
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveCompletePassPrice,
  subscribeCoaPricing,
} from '../lib/phonepeService';
import {
  computeDailyGoalStatus,
  computeExplainableRecommendation,
  getXpLevel,
} from '../lib/engagementEngine';
import { TOTAL_SHORTCUT_COUNT } from '../lib/shortcutFlashcards';

interface HomeDashboardProps {
  manifest: BankManifest;
  progress: StoredProgress;
  onStartQuiz: (entry: QuizEntry) => void;
  onOpenTheorySubtopic: (subtopicId: string) => void;
  onStartWeakestUnit: (unitNum: number) => void;
  onRetryMistakes: () => void;
  onOpenQuizzesSection: (section: 'units' | 'pyq' | 'govt_model' | 'model_tests') => void;
  onNavigateTab: (tab: AppTab) => void;
  onOpenPdf: (kind: PdfViewerKind) => void;
  onOpenSearch?: () => void;
  onOpenShortcuts?: () => void;
  onOpenCbtSimulator?: (initialMockNumber?: number | null) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  manifest,
  progress,
  onStartQuiz,
  onOpenTheorySubtopic,
  onStartWeakestUnit,
  onRetryMistakes,
  onOpenQuizzesSection,
  onNavigateTab,
  onOpenPdf,
  onOpenSearch,
  onOpenShortcuts,
  onOpenCbtSimulator,
}) => {
  const allQuizzes = [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ];
  const completedQuizzes = allQuizzes.filter((q) => progress.bestScores[q.quiz_id]);
  const completedCount = completedQuizzes.length;
  const readinessPct = allQuizzes.length ? Math.round((completedCount / allQuizzes.length) * 100) : 0;

  const totalEarned = completedQuizzes.reduce(
    (sum, q) => sum + (progress.bestScores[q.quiz_id]?.score ?? 0),
    0,
  );
  const totalAttemptedMax = completedQuizzes.reduce(
    (sum, q) => sum + (progress.bestScores[q.quiz_id]?.maxMarks ?? q.max_marks),
    0,
  );
  const avgPct = totalAttemptedMax > 0 ? Math.round((totalEarned / totalAttemptedMax) * 100) : 0;
  const projectedOutOf50 = Math.round((avgPct / 100) * 50);

  const insights = getUnitInsights(progress);
  const mistakeCount = Object.keys(progress.mistakes).length;
  const recentQuiz = progress.recentAttempt
    ? allQuizzes.find((q) => q.quiz_id === progress.recentAttempt?.quiz_id)
    : undefined;

  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const revisedCount = revisedSet.size;
  const dailyGoal = computeDailyGoalStatus(progress);
  const xpInfo = getXpLevel(progress.xp || 0);
  const recommendation = computeExplainableRecommendation(manifest, progress);
  const mods = progress.unlockedModules;
  const hasAllUnlocked = Boolean(
    mods.complete_pass || (mods.practical && mods.theory && mods.quiz),
  );
  const hasAnyPaid = Boolean(
    mods.complete_pass || mods.quiz || mods.theory || mods.practical,
  );
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());
  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);
  const catalog = getDynamicModuleCatalog(pricing);
  const completeInfo = getEffectiveCompletePassPrice(mods, pricing);

  const greetingName = progress.profile?.name?.trim()
    ? progress.profile.name.trim().split(' ')[0]
    : 'Student';

  const hasStudyHistory =
    completedCount > 0 || revisedCount > 0 || Boolean(recentQuiz) || Boolean(progress.lastPdfTab);
  const distinctionMarks50 = Math.ceil(50 * (COA_DISTINCTION_PCT / 100));
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = totalAttemptedMax >= 50 ? avgPct : readinessPct;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, ringProgress)) / 100);

  const handleHeroPrimaryCta = () => {
    if (!hasStudyHistory) {
      onOpenCbtSimulator?.(1);
      return;
    }
    if (recommendation?.kind === 'resume_quiz' && recommendation.quizEntry) {
      onStartQuiz(recommendation.quizEntry);
      return;
    }
    if (recommendation?.kind === 'read_theory' && recommendation.subtopicId) {
      onOpenTheorySubtopic(recommendation.subtopicId);
      return;
    }
    if (recommendation?.kind === 'weak_topic' && recommendation.unitNum) {
      onStartWeakestUnit(recommendation.unitNum);
      return;
    }
    if (recommendation?.quizEntry) {
      onStartQuiz(recommendation.quizEntry);
      return;
    }
    if (recentQuiz) {
      onStartQuiz(recentQuiz);
      return;
    }
    if (progress.lastPdfTab) {
      onOpenPdf(progress.lastPdfTab);
      return;
    }
    onOpenCbtSimulator?.(1);
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Course Expired Notice — reassures students 100% of learning history is preserved */}
      {progress.isExpired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 shadow-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold">Course access expired</div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-amber-900">
              Your quiz history, scores, streaks, and completed lessons are safely preserved.
              {PLAY_STORE_READER_MODE ? ' Renew your account to continue.' : ' Tap Courses anytime to renew.'}
            </p>
          </div>
        </div>
      )}
      {/* Flagship Hero Readiness & Streak Card — ONE unmistakable primary CTA */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#05166E] via-[#132C8A] to-indigo-800 p-4 text-white shadow-xl shadow-blue-950/25 ring-1 ring-white/10 min-[360px]:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-400/20 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Welcome back, {greetingName}
            </p>
            <h1 className="mt-0.5 truncate text-[19px] font-extrabold leading-tight tracking-tight min-[360px]:text-[21px]">
              TN DoTE Readiness
            </h1>
          </div>
          {/* Daily Study Streak Pill */}
          <span
            aria-label={`Study streak ${progress.streak.current} days`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold text-amber-200 ring-1 ring-amber-300/45"
          >
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" strokeWidth={1.9} />
            <span className="tabular-nums">{progress.streak.current}d</span>
          </span>
        </div>

        {/* Circular Readiness Ring + Pass 20/50 & Distinction 40+/50 Meter */}
        <div className="relative mt-4 flex items-center gap-3.5">
          <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center">
            <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="coaHeroRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FCD34D" />
                  <stop offset="100%" stopColor="#6EE7B7" />
                </linearGradient>
              </defs>
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="url(#coaHeroRingGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="tabular-nums text-[14px] font-black text-white">
                {totalAttemptedMax >= 50 ? projectedOutOf50 : `${readinessPct}%`}
              </span>
              <span className="mt-0.5 text-[11px] font-semibold text-blue-200">
                {totalAttemptedMax >= 50 ? '/50' : 'done'}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 text-[11.5px] font-semibold text-blue-100">
              <span>{readinessPct}% Syllabus Done</span>
              <span className="tabular-nums font-bold text-amber-200">
                {totalAttemptedMax >= 50
                  ? `${avgPct}% accuracy`
                  : totalAttemptedMax > 0
                    ? `Est. ${projectedOutOf50}/50`
                    : 'Measure score'}
              </span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-teal-300 transition-all duration-500"
                style={{ width: `${Math.max(avgPct, completedCount > 0 ? 5 : 0)}%` }}
              />
              {/* 40% Pass marker (20/50) */}
              <span className="absolute top-0 bottom-0 left-[40%] w-0.5 bg-white/80" title="Pass: 20/50" />
              {/* Distinction marker (75% = 38/50) */}
              <span
                className="absolute top-0 bottom-0 w-0.5 bg-amber-300/95"
                style={{ left: `${COA_DISTINCTION_PCT}%` }}
                title={`Distinction: ${distinctionMarks50}/50`}
              />
            </div>
            <div className="relative mt-1 h-4 text-[11px] font-bold uppercase tracking-wide text-blue-200">
              <span className="absolute left-0 hidden min-[380px]:inline">0</span>
              <span className="absolute left-[40%] -translate-x-1/2 whitespace-nowrap">
                Pass 20
              </span>
              <span
                className="absolute -translate-x-1/2 whitespace-nowrap text-amber-200"
                style={{ left: `${COA_DISTINCTION_PCT}%` }}
              >
                Dist {distinctionMarks50}+
              </span>
              <span className="absolute right-0 hidden min-[380px]:inline">50</span>
            </div>
          </div>
        </div>

        {/* 4 Compact Stat Pills */}
        <div className="relative mt-4 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-2xl bg-white/12 px-1 py-2 ring-1 ring-white/12">
            <div className="tabular-nums text-[13px] font-extrabold min-[360px]:text-sm">
              {completedCount}/{allQuizzes.length}
            </div>
            <div className="text-[11px] font-medium text-blue-100">Quizzes</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-1 py-2 ring-1 ring-white/12">
            <div className="tabular-nums text-[13px] font-extrabold min-[360px]:text-sm">
              {totalAttemptedMax > 0 ? `${totalEarned}` : '—'}
            </div>
            <div className="text-[11px] font-medium text-blue-100">Marks</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-1 py-2 ring-1 ring-white/12">
            <div className="tabular-nums text-[13px] font-extrabold min-[360px]:text-sm">
              {revisedCount}/31
            </div>
            <div className="text-[11px] font-medium text-blue-100">Revised</div>
          </div>
          <div className="rounded-2xl bg-amber-400/22 px-1 py-2 ring-1 ring-amber-300/35">
            <div className="tabular-nums text-[13px] font-extrabold text-amber-200 min-[360px]:text-sm">
              {progress.xp || 0}
            </div>
            <div className="text-[11px] font-medium text-amber-100">XP · L{xpInfo.level}</div>
          </div>
        </div>

        {/* Daily Learning Goal Strip */}
        <div className="relative mt-3 flex items-center justify-between gap-2.5 rounded-2xl bg-white/12 px-3 py-2 ring-1 ring-white/15">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11.5px] font-extrabold text-white">
              {dailyGoal.met
                ? 'Daily goal complete!'
                : `Today's Goal: ${dailyGoal.completed}/${dailyGoal.target} lesson or quiz`}
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-emerald-300 transition-all duration-300"
                style={{ width: `${Math.max(dailyGoal.pct, dailyGoal.completed > 0 ? 12 : 0)}%` }}
              />
            </div>
          </div>
          <span className="tabular-nums shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-200">
            {dailyGoal.pct}%
          </span>
        </div>

        {/* ONE Unmistakable Primary Action CTA */}
        <button
          type="button"
          onClick={handleHeroPrimaryCta}
          className="tap-press relative mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 text-sm font-black text-[#05166E] shadow-lg shadow-blue-950/30"
        >
          <Play className="h-4 w-4 shrink-0 fill-current" strokeWidth={2} />
          <span>{hasStudyHistory ? 'Continue Studying' : 'Start Free CBT Mock'}</span>
          <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2.5} />
        </button>
      </div>

      {/* Quick-Launch Utility Row: Instant Offline Search & Shortcut Flashcards */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenSearch?.()}
          className="card-bento tap-press flex min-h-[48px] items-center gap-2 border-indigo-200/80 bg-white px-2.5 py-2.5 text-left min-[360px]:gap-2.5 min-[360px]:px-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80 min-[360px]:h-9 min-[360px]:w-9">
            <Search className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold leading-tight text-slate-900">Search</div>
            <div className="truncate text-[11px] font-medium text-slate-500">
              <span className="min-[360px]:hidden">Notes &amp; Qs</span>
              <span className="hidden min-[360px]:inline">Notes, Tamil &amp; Qs</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenShortcuts?.()}
          className="card-bento tap-press flex min-h-[48px] items-center gap-2 border-amber-200/90 bg-white px-2.5 py-2.5 text-left min-[360px]:gap-2.5 min-[360px]:px-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80 min-[360px]:h-9 min-[360px]:w-9">
            <Keyboard className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold leading-tight text-slate-900">
              <span className="min-[360px]:hidden">Shortcuts</span>
              <span className="hidden min-[360px]:inline">Shortcuts {TOTAL_SHORTCUT_COUNT}</span>
            </div>
            <div className="truncate text-[11px] font-medium text-slate-500">
              <span className="min-[360px]:hidden">{TOTAL_SHORTCUT_COUNT} MS↔LO</span>
              <span className="hidden min-[360px]:inline">MS ↔ LibreOffice</span>
            </div>
          </div>
        </button>
      </div>

      {/* Quick-Access 2x2 Study Library Grid (Duotone Squircles, 48px+ tactile cards) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('theory')}
          className="card-bento tap-press flex min-h-[48px] flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
              <BookMarked className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span className="tabular-nums shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-[#05166E]">
              {revisedCount}/31
            </span>
          </div>
          <div className="mt-2.5 text-[14.5px] font-bold leading-snug text-slate-900">Study Notes</div>
          <div className="text-[11.5px] font-medium text-slate-500">31 Notes &amp; Diagrams</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('quizzes')}
          className="card-bento tap-press flex min-h-[48px] flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80">
              <Play className="h-5 w-5 fill-current" strokeWidth={1.8} />
            </div>
            <span className="tabular-nums shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-extrabold text-blue-800">
              {completedCount}/{allQuizzes.length}
            </span>
          </div>
          <div className="mt-2.5 text-[14.5px] font-bold leading-snug text-slate-900">Quizzes ({allQuizzes.length})</div>
          <div className="text-[11.5px] font-medium text-slate-500">PYQs &amp; 2,030 Qs</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPdf('practical')}
          className="card-bento tap-press flex min-h-[48px] flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <FileText className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
              112p
            </span>
          </div>
          <div className="mt-2.5 text-[14.5px] font-bold leading-snug text-slate-900">Practical PDF</div>
          <div className="text-[11.5px] font-medium text-slate-500">38 Labs &amp; e-Office</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPdf('theory')}
          className="card-bento tap-press flex min-h-[48px] flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-200/80">
              <BookMarked className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span className="shrink-0 rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-extrabold text-cyan-800">
              304p
            </span>
          </div>
          <div className="mt-2.5 text-[14.5px] font-bold leading-snug text-slate-900">Theory PDF</div>
          <div className="text-[11.5px] font-medium text-slate-500">Complete Book</div>
        </button>
      </div>

      {/* Full Timed DoTE Paper-I CBT Simulator Launch Card (calm Bento contrast under Hero) */}
      {(() => {
        const mock1Best = progress.bestScores['CBT-MOCK-1'];
        return (
          <div className="card-bento border-indigo-200/90 bg-gradient-to-br from-white via-indigo-50/45 to-blue-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-[#05166E] ring-1 ring-inset ring-indigo-200/90">
                  <MonitorCheck className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-extrabold leading-snug text-slate-900">
                    DoTE Paper-I CBT Simulator
                  </h2>
                  <p className="text-[11.5px] font-semibold text-indigo-700">
                    60 Min · 50 Marks · 40 Exam Items
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 ring-1 ring-emerald-200/80">
                Mock #1 Free
              </span>
            </div>

            {mock1Best && (
              <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200/80">
                <Trophy className="h-3.5 w-3.5 text-amber-600" />
                <span className="tabular-nums">Mock #1 Best: {mock1Best.score}/{mock1Best.maxMarks}</span>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onOpenCbtSimulator?.(1)}
                className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] px-3 text-xs font-extrabold text-white shadow-xs"
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-current text-amber-300" />
                <span>Start 60-Min CBT</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCbtSimulator?.(null)}
                className="tap-press inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-white px-3.5 text-xs font-extrabold text-[#05166E]"
              >
                All Mocks
              </button>
            </div>
          </div>
        );
      })()}

      {/* Explainable Personalized Next-Step Recommendation */}
      {recommendation && (
        <div className="card-bento border-indigo-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#05166E] ring-1 ring-indigo-200/70">
              <Sparkles className="h-3 w-3 text-amber-500" /> Your Next Step
            </span>
            <span className="text-[11px] font-bold text-indigo-700">
              {recommendation.badge}
            </span>
          </div>

          <div className="mt-2 text-[15px] font-bold leading-snug text-slate-900">
            {recommendation.title}
          </div>
          <div className="mt-0.5 text-[12.5px] font-medium leading-relaxed text-slate-600">
            {recommendation.subtitle}
          </div>
          <div className="mt-1.5 text-[11.5px] font-semibold text-indigo-700">
            Why: {recommendation.reason}
          </div>

          <div className="mt-3 flex gap-2">
            {recommendation.kind === 'read_theory' && recommendation.subtopicId ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenTheorySubtopic(recommendation.subtopicId!)}
                  className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 text-xs font-extrabold text-[#05166E] ring-1 ring-inset ring-indigo-200"
                >
                  <BookMarked className="h-4 w-4 text-[#05166E]" strokeWidth={1.9} /> {recommendation.ctaLabel}
                </button>
                {recommendation.quizEntry && (
                  <button
                    type="button"
                    onClick={() => onStartQuiz(recommendation.quizEntry!)}
                    className="tap-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700"
                  >
                    Quiz
                  </button>
                )}
              </>
            ) : recommendation.kind === 'weak_topic' && recommendation.unitNum ? (
              <>
                <button
                  type="button"
                  onClick={onRetryMistakes}
                  className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-extrabold text-white shadow-xs"
                >
                  <Sparkles className="h-4 w-4 text-amber-200" strokeWidth={1.9} /> Revision Drill
                </button>
                <button
                  type="button"
                  onClick={() => onStartWeakestUnit(recommendation.unitNum!)}
                  className="tap-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700"
                >
                  Unit {recommendation.unitNum}
                </button>
              </>
            ) : recommendation.quizEntry ? (
              <button
                type="button"
                onClick={() => onStartQuiz(recommendation.quizEntry!)}
                className={`tap-press inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold text-white shadow-xs ${
                  recommendation.kind === 'resume_quiz' ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
              >
                <Play className="h-4 w-4 fill-current" strokeWidth={1.9} /> {recommendation.ctaLabel}
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* Hero Offer Banner for Unpaid Students (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && !hasAnyPaid && (
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="tap-press block w-full rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-4 text-left text-white shadow-xl shadow-blue-950/25 ring-2 ring-amber-400/20"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-slate-950">
                <Crown className="h-3 w-3 shrink-0" /> BEST VALUE • ALL-IN-ONE
              </span>
              {catalog.complete_pass.savingsBadge && (
                <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                  {catalog.complete_pass.savingsBadge}
                </span>
              )}
            </div>
            <div className="ml-auto shrink-0 text-right">
              {completeInfo.mrp > completeInfo.price && (
                <div className="tabular-nums text-[11px] font-bold text-blue-200/85 line-through">₹{completeInfo.mrp}</div>
              )}
              <div className="tabular-nums text-lg font-black leading-tight text-amber-300">₹{completeInfo.price}</div>
            </div>
          </div>
          <div className="mt-2 inline-flex flex-wrap items-center rounded-full bg-amber-300/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
            {catalog.complete_pass.valuePill}
          </div>
          <div className="mt-2 text-sm font-extrabold leading-snug text-white">
            {catalog.complete_pass.title}
          </div>
          <div className="mt-0.5 text-[11.5px] font-medium leading-snug text-blue-100">
            {completeInfo.label}
          </div>
          <div className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-3 py-2 text-xs font-black text-[#05166E]">
            Unlock All-in-One Complete Pass — ₹{completeInfo.price}
            <ChevronRight className="h-4 w-4 shrink-0" />
          </div>
          <div className="mt-1.5 text-center text-[11px] font-medium text-blue-200/90">
            One-Time Payment • No Auto-Renewal • Instant UPI / PhonePe Unlock
          </div>
        </button>
      )}

      {/* Smart Upgrade Hero Spotlight for Partial Owners (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && hasAnyPaid && !hasAllUnlocked && (
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="tap-press flex min-h-[48px] w-full items-center justify-between gap-3 rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-4 text-left text-white shadow-lg shadow-blue-950/20"
        >
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                <Crown className="h-3 w-3 shrink-0" /> {completeInfo.creditLabel}
              </span>
            </div>
            <div className="text-sm font-extrabold leading-snug text-white">
              Complete Your All-in-One Pass
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 text-xs font-extrabold">
              <span className="tabular-nums text-blue-200/80 line-through">₹{completeInfo.mrp}</span>
              <span className="tabular-nums text-amber-300">Pay only ₹{completeInfo.price}</span>
            </div>
            <div className="mt-1 text-[11px] font-medium leading-snug text-blue-100">
              {completeInfo.label}
            </div>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#05166E] shadow-sm">
            <ChevronRight className="h-5 w-5" />
          </span>
        </button>
      )}

      {/* Smart Revision Bank Card (Gentle Rose/Coral — Zero Alarm Red) */}
      {mistakeCount > 0 && (
        <button
          type="button"
          onClick={onRetryMistakes}
          className="tap-press flex w-full items-center justify-between gap-3 rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50/90 via-white to-orange-50/40 p-3.5 text-left shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 ring-1 ring-inset ring-rose-200/80">
              <Sparkles className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div>
              <div className="text-[15px] font-semibold leading-snug text-slate-900">
                Smart Revision ({mistakeCount} to master)
              </div>
              <div className="text-[12.5px] font-medium text-slate-600">
                Practice missed questions as active-recall cards
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-rose-400" strokeWidth={2} />
        </button>
      )}

      {/* Performance Insights (Strongest & Weakest Units) */}
      {insights.strongest && insights.weakest && (
        <div className="card-bento p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-slate-500">
              Performance Insights
            </h2>
            <Trophy className="h-4 w-4 text-amber-500" strokeWidth={1.9} />
          </div>

          {insights.list.length >= 2 ? (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/80 p-3">
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase text-emerald-700">
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={2} /> Strongest
                </div>
                <div className="mt-1 text-[13px] font-bold leading-snug text-emerald-950">
                  {insights.strongest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.strongest.unit.slice(1), 10)]}
                </div>
                <div className="tabular-nums text-sm font-extrabold text-emerald-700">
                  {insights.strongest.pct}%
                </div>
              </div>

              <div className="rounded-xl border border-rose-200/90 bg-rose-50/75 p-3">
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase text-rose-700">
                  <TrendingDown className="h-3.5 w-3.5" strokeWidth={2} /> Focus Area
                </div>
                <div className="mt-1 text-[13px] font-bold leading-snug text-rose-950">
                  {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                </div>
                <div className="tabular-nums text-sm font-extrabold text-rose-700">
                  {insights.weakest.pct}%
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 p-3">
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase text-[#05166E]">
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={2} /> Current Progress
                </div>
                <div className="mt-1 text-[13px] font-bold leading-snug text-slate-900">
                  {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                </div>
                <div className="tabular-nums text-sm font-extrabold text-[#05166E]">
                  {insights.weakest.pct}%
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-amber-200 bg-amber-50/75 p-3">
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase text-amber-800">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.9} /> Next Milestone
                </div>
                <div className="mt-1 text-[13px] font-bold leading-snug text-slate-900">
                  {insights.weakest.pct < 70
                    ? 'Reach 70%+ accuracy'
                    : `Start Unit ${Math.min(7, (parseInt(insights.weakest.unit.slice(1), 10) || 1) + 1)}`}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-amber-800">
                  Try another unit next
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onStartWeakestUnit(parseInt(insights.weakest!.unit.slice(1), 10) || 1)}
            className="tap-press mt-3 min-h-[48px] w-full rounded-xl bg-[#05166E] py-2.5 text-xs font-extrabold text-white shadow-xs"
          >
            Practice Weakest Unit ({insights.weakest.unit})
          </button>
        </div>
      )}

      {/* Quick Resume */}
      {(recentQuiz || progress.lastPdfTab) && (
        <div className="space-y-2">
          <h2 className="text-[12px] font-bold uppercase tracking-wider text-slate-500">
            Recently Opened
          </h2>
          {recentQuiz && progress.recentAttempt && (
            <button
              type="button"
              onClick={() => onStartQuiz(recentQuiz)}
              className="card-bento tap-press flex w-full items-center justify-between gap-3 p-3.5 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
                  <Play className="h-4.5 w-4.5 fill-current" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold leading-snug text-slate-900">
                    {recentQuiz.title}
                  </div>
                  <div className="text-[12.5px] font-medium text-slate-500">
                    Latest Score:{' '}
                    <span className="font-bold text-emerald-700">
                      {progress.recentAttempt.score}/{progress.recentAttempt.max_marks}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
            </button>
          )}

          {progress.lastPdfTab && (
            <button
              type="button"
              onClick={() => onOpenPdf(progress.lastPdfTab!)}
              className="card-bento tap-press flex w-full items-center justify-between gap-3 p-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset ${
                    progress.lastPdfTab === 'practical'
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                      : 'bg-indigo-50 text-[#05166E] ring-indigo-200/80'
                  }`}
                >
                  {progress.lastPdfTab === 'practical' ? (
                    <FileText className="h-4.5 w-4.5" strokeWidth={1.9} />
                  ) : (
                    <BookMarked className="h-4.5 w-4.5" strokeWidth={1.9} />
                  )}
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-slate-900">
                    Continue {progress.lastPdfTab === 'practical' ? 'Practical' : 'Theory'} Book
                  </div>
                  <div className="text-[12.5px] text-slate-500">
                    Saved at Page {progress.pdfPages[progress.lastPdfTab]}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
            </button>
          )}
        </div>
      )}

      {/* Quick Study Cards */}
      <div className="space-y-2">
        <h2 className="text-[12px] font-bold uppercase tracking-wider text-slate-500">
          Practice Categories
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('pyq')}
            className="card-bento tap-press flex flex-col items-start border-emerald-200/90 p-3.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <History className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div className="mt-2.5 text-[15px] font-semibold text-slate-900">Feb 2026 PYQs</div>
            <div className="text-[11.5px] font-medium text-emerald-700">5 Official Batches</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('govt_model')}
            className="card-bento tap-press flex flex-col items-start border-indigo-200/90 p-3.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
              <Landmark className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div className="mt-2.5 text-[15px] font-semibold text-slate-900">Govt Model</div>
            <div className="text-[11.5px] font-medium text-indigo-700">7 Unit Model Sets</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('model_tests')}
            className="card-bento tap-press col-span-2 flex items-center justify-between border-amber-200 bg-gradient-to-r from-amber-50/90 via-white to-amber-50/40 p-4 text-left"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-300/70">
                <Crown className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">
                  Full Model Tests
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.9} />
                </div>
                <div className="tabular-nums text-[12.5px] font-medium text-slate-600">
                  5 Timed • 1-Hour / 50 Marks Simulations
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-amber-600" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Unit Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[12px] font-bold uppercase tracking-wider text-slate-500">
            Unit Progress
          </h2>
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('units')}
            className="tap-press min-h-[44px] px-2 text-xs font-bold text-[#05166E]"
          >
            Open Units
          </button>
        </div>

        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
            const unitQuizzes = manifest.modules.units.filter((q) => q.unit === unitNum);
            const doneList = unitQuizzes.filter((q) => progress.bestScores[q.quiz_id]);
            const pct = unitQuizzes.length
              ? Math.round((doneList.length / unitQuizzes.length) * 100)
              : 0;
            const uStat = progress.unitStats[`U${unitNum}`];
            const acc = uStat && uStat.total > 0 ? Math.round((uStat.earned / uStat.total) * 100) : null;

            return (
              <button
                key={unitNum}
                type="button"
                onClick={() => onStartWeakestUnit(unitNum)}
                className="card-bento tap-press flex w-full items-center gap-3 p-3.5 text-left"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold ring-1 ring-inset ${
                    pct === 100
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                      : unitNum === 6
                        ? 'bg-teal-50 text-teal-800 ring-teal-200/80'
                        : 'bg-indigo-50 text-[#05166E] ring-indigo-200/80'
                  }`}
                >
                  U{unitNum}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14.5px] font-semibold leading-snug text-slate-900">
                      {UNIT_SHORT_NAMES[unitNum]}
                    </span>
                    <span className="tabular-nums flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-slate-600">
                      {pct === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} />}
                      {doneList.length}/{unitQuizzes.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct === 100
                          ? 'bg-emerald-500'
                          : unitNum === 6
                            ? 'bg-teal-500'
                            : 'bg-[#05166E]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {acc !== null && (
                    <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                      Accuracy: {acc}% ({uStat.earned}/{uStat.total} marks)
                    </div>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" strokeWidth={2} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <footer className="flex flex-col items-center gap-1 pt-2 text-center text-[11px] text-slate-500">
        <img
          src="./brand/typing-thalaiva-watermark.png"
          alt="Typing Thalaiva"
          className="h-6 w-auto object-contain opacity-60"
        />
        <span>
          By <strong className="text-slate-600">Typing Thalaiva</strong>
        </span>
      </footer>
    </div>
  );
};
