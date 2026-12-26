import React from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Crown,
  FileText,
  Flame,
  History,
  Landmark,
  Play,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { AppTab, BankManifest, PdfViewerKind, QuizEntry, StoredProgress } from '../types/coa';
import { UNIT_SHORT_NAMES } from '../types/coa';
import { getUnitInsights } from '../lib/storage';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';
import {
  computeDailyGoalStatus,
  computeExplainableRecommendation,
  getXpLevel,
} from '../lib/engagementEngine';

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
  const hasAnyPaid = Boolean(
    progress.unlockedModules.complete_pass ||
      progress.unlockedModules.quiz ||
      progress.unlockedModules.theory ||
      progress.unlockedModules.practical,
  );
  const isQuizOnlyOwner = Boolean(
    progress.unlockedModules.quiz && !progress.unlockedModules.theory,
  );

  const greetingName = progress.profile?.name?.trim()
    ? progress.profile.name.trim().split(' ')[0]
    : 'Student';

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
      {/* Hero Readiness Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-5 text-white shadow-lg shadow-blue-950/20">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              Welcome back, {greetingName}
            </p>
            <h1 className="mt-0.5 text-lg font-extrabold leading-tight">
              COA Exam — TN DoTE Prep
            </h1>
          </div>
          {/* Daily Study Streak Pill */}
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold text-amber-300 ring-1 ring-amber-300/30">
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {progress.streak.current}d
          </span>
        </div>

        {/* Pass 20/50 & Distinction 40+/50 Readiness Meter */}
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-[11.5px] font-semibold text-blue-100">
            <span>Projected Score • {readinessPct}% Done</span>
            <span className="tabular-nums">
              {totalAttemptedMax > 0 ? `${projectedOutOf50} / 50` : 'Start a quiz to measure'}
            </span>
          </div>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-teal-300 transition-all duration-500"
              style={{ width: `${Math.max(avgPct, completedCount > 0 ? 5 : 0)}%` }}
            />
            {/* 40% Pass marker (20/50) */}
            <span className="absolute top-0 bottom-0 left-[40%] w-0.5 bg-white/70" title="Pass: 20/50" />
            {/* 80% Distinction marker (40/50) */}
            <span className="absolute top-0 bottom-0 left-[80%] w-0.5 bg-amber-300/90" title="Distinction: 40/50" />
          </div>
          <div className="mt-1 flex justify-between text-[11.5px] font-bold uppercase tracking-wider text-blue-200">
            <span>0</span>
            <span>Pass 20/50</span>
            <span className="text-amber-300">Distinction 40+</span>
            <span>50</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-2xl bg-white/12 px-1.5 py-2.5 ring-1 ring-white/10">
            <div className="tabular-nums text-sm font-extrabold">{completedCount}/{allQuizzes.length}</div>
            <div className="text-[11.5px] font-medium text-blue-100">Quizzes</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-1.5 py-2.5 ring-1 ring-white/10">
            <div className="tabular-nums text-sm font-extrabold">
              {totalAttemptedMax > 0 ? `${totalEarned}` : '—'}
            </div>
            <div className="text-[11.5px] font-medium text-blue-100">Marks</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-1.5 py-2.5 ring-1 ring-white/10">
            <div className="tabular-nums text-sm font-extrabold">{revisedCount}/31</div>
            <div className="text-[11.5px] font-medium text-blue-100">Revised</div>
          </div>
          <div className="rounded-2xl bg-amber-400/20 px-1.5 py-2.5 ring-1 ring-amber-300/30">
            <div className="tabular-nums text-sm font-extrabold text-amber-200">{progress.xp || 0}</div>
            <div className="text-[11.5px] font-medium text-amber-100">XP · L{xpInfo.level}</div>
          </div>
        </div>

        {/* Daily Learning Goal Strip */}
        <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-white/12 px-3 py-2 ring-1 ring-white/15">
          <div className="min-w-0">
            <div className="text-[11.5px] font-extrabold text-white">
              {dailyGoal.met
                ? `Daily goal complete! 🎉`
                : `Today's Goal: ${dailyGoal.completed}/${dailyGoal.target} lesson or quiz`}
            </div>
            <div className="mt-1 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-emerald-300 transition-all duration-300"
                style={{ width: `${Math.max(dailyGoal.pct, dailyGoal.completed > 0 ? 12 : 0)}%` }}
              />
            </div>
          </div>
          <span className="tabular-nums shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-200">
            {dailyGoal.pct}%
          </span>
        </div>
      </div>

      {/* Explainable Personalized Next-Step Recommendation */}
      {recommendation && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#05166E] px-2.5 py-0.5 text-[11.5px] font-extrabold uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3 text-amber-300" /> Your Next Step
            </span>
            <span className="text-[11.5px] font-bold text-indigo-700">
              {recommendation.badge}
            </span>
          </div>

          <div className="mt-2 text-sm font-extrabold leading-snug text-slate-900">
            {recommendation.title}
          </div>
          <div className="mt-0.5 text-[13px] font-medium leading-snug text-slate-600">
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
                  className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] text-xs font-extrabold text-white shadow-xs"
                >
                  <BookMarked className="h-3.5 w-3.5 text-amber-300" /> {recommendation.ctaLabel}
                </button>
                {recommendation.quizEntry && (
                  <button
                    type="button"
                    onClick={() => onStartQuiz(recommendation.quizEntry!)}
                    className="tap-press inline-flex min-h-[44px] items-center justify-center rounded-xl border border-indigo-200 bg-white px-4 text-xs font-bold text-[#05166E]"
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
                  className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] text-xs font-extrabold text-white shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Revision Drill
                </button>
                <button
                  type="button"
                  onClick={() => onStartWeakestUnit(recommendation.unitNum!)}
                  className="tap-press inline-flex min-h-[44px] items-center justify-center rounded-xl border border-indigo-200 bg-white px-3.5 text-xs font-bold text-[#05166E]"
                >
                  Unit {recommendation.unitNum}
                </button>
              </>
            ) : recommendation.quizEntry ? (
              <button
                type="button"
                onClick={() => onStartQuiz(recommendation.quizEntry!)}
                className={`tap-press inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold text-white shadow-xs ${
                  recommendation.kind === 'resume_quiz' ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" /> {recommendation.ctaLabel}
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* Quick-Access 2x2 Action Grid (Fitts's Law — 1-tap access to core study tools) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('theory')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-[#05166E]">
              <BookMarked className="h-4.5 w-4.5" />
            </div>
            <span className="tabular-nums rounded-full bg-indigo-50 px-2 py-0.5 text-[11.5px] font-extrabold text-[#05166E]">
              {revisedCount}/31
            </span>
          </div>
          <div className="mt-2.5 text-xs font-extrabold text-slate-900">Read Theory</div>
          <div className="text-[11.5px] font-medium text-slate-500">Notes &amp; PDF</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('quizzes')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Play className="h-4.5 w-4.5 fill-current" />
            </div>
            <span className="tabular-nums rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-extrabold text-emerald-800">
              {completedCount}/{allQuizzes.length}
            </span>
          </div>
          <div className="mt-2.5 text-xs font-extrabold text-slate-900">Take Quiz</div>
          <div className="text-[11.5px] font-medium text-slate-500">PYQs &amp; Mocks</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPdf('practical')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11.5px] font-extrabold text-amber-800">
              38 Labs
            </span>
          </div>
          <div className="mt-2.5 text-xs font-extrabold text-slate-900">Practical Book</div>
          <div className="text-[11.5px] font-medium text-slate-500">Office &amp; e-Office</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('performance')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <span
              className={`tabular-nums rounded-full px-2 py-0.5 text-[11.5px] font-extrabold ${
                mistakeCount > 0
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {mistakeCount > 0 ? `${mistakeCount} to fix` : 'Clear'}
            </span>
          </div>
          <div className="mt-2.5 text-xs font-extrabold text-slate-900">Revision Bank</div>
          <div className="text-[11.5px] font-medium text-slate-500">Smart flashcards</div>
        </button>
      </div>

      {/* Hero Offer Banner for Unpaid Students (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && !hasAnyPaid && (
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="tap-press flex w-full items-center justify-between gap-3 rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-4 text-left text-white shadow-lg shadow-blue-950/20"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black uppercase text-slate-950">
                <Crown className="h-3 w-3" /> BEST VALUE
              </span>
              <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                SAVE 50%
              </span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-extrabold text-amber-200">
                🍗 Less than 1 Chicken Biryani
              </span>
            </div>
            <div className="mt-1.5 text-sm font-extrabold leading-snug">
              Complete Pass — <span className="tabular-nums mr-1 text-xs font-semibold text-blue-200/80 line-through">₹299</span>
              <span className="tabular-nums text-amber-300">₹149</span>
            </div>
            <div className="mt-0.5 text-[11.5px] text-blue-100">
              Save ₹49 vs buying separately (₹198) • Theory Book PDF — Coming Soon (Included free).
            </div>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#05166E] shadow-sm">
            <ChevronRight className="h-5 w-5" />
          </span>
        </button>
      )}

      {!PLAY_STORE_READER_MODE && isQuizOnlyOwner && (
        <button
          type="button"
          onClick={() => onNavigateTab('courses')}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-emerald-50 p-3.5 text-left shadow-xs active:opacity-90"
        >
          <div className="min-w-0">
            <div className="mb-1 inline-flex rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-black text-[#05166E]">
              Upgrade Credit Applied (-₹49)
            </div>
            <div className="text-xs font-extrabold text-slate-900">
              Pay only ₹50 — Add 31 Visual Theory Notes
            </div>
            <div className="text-[11.5px] font-medium text-slate-600">
              Or pay only ₹100 for Complete Pass (incl. Practical Workbook)
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-amber-700" />
        </button>
      )}

      {/* Smart Revision Bank Card (Calm Amber/Indigo — Zero Alarm Red) */}
      {mistakeCount > 0 && (
        <button
          type="button"
          onClick={onRetryMistakes}
          className="tap-press flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-indigo-50/50 p-3.5 text-left shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900">
                Smart Revision ({mistakeCount} to master)
              </div>
              <div className="text-[11.5px] font-medium text-slate-600">
                Practice missed questions as active-recall cards
              </div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-rose-400" />
        </button>
      )}

      {/* Performance Insights (Strongest & Weakest Units) */}
      {insights.strongest && insights.weakest && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Performance Insights
            </h2>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>

          {insights.list.length >= 2 ? (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="flex items-center gap-1 text-[11.5px] font-bold uppercase text-emerald-700">
                  <TrendingUp className="h-3.5 w-3.5" /> Strongest
                </div>
                <div className="mt-1 text-xs font-extrabold leading-snug text-emerald-950">
                  {insights.strongest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.strongest.unit.slice(1), 10)]}
                </div>
                <div className="text-sm font-extrabold text-emerald-700">
                  {insights.strongest.pct}%
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="flex items-center gap-1 text-[11.5px] font-bold uppercase text-amber-700">
                  <TrendingDown className="h-3.5 w-3.5" /> Focus Area
                </div>
                <div className="mt-1 text-xs font-extrabold leading-snug text-amber-950">
                  {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                </div>
                <div className="text-sm font-extrabold text-amber-700">
                  {insights.weakest.pct}%
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                <div className="flex items-center gap-1 text-[11.5px] font-bold uppercase text-[#05166E]">
                  <TrendingUp className="h-3.5 w-3.5" /> Current Progress
                </div>
                <div className="mt-1 text-xs font-extrabold leading-snug text-slate-900">
                  {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                </div>
                <div className="tabular-nums text-sm font-extrabold text-[#05166E]">
                  {insights.weakest.pct}%
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-amber-200 bg-amber-50/75 p-3">
                <div className="flex items-center gap-1 text-[11.5px] font-bold uppercase text-amber-800">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" /> Next Milestone
                </div>
                <div className="mt-1 text-xs font-extrabold leading-snug text-slate-900">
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
            className="mt-3 w-full rounded-xl bg-[#05166E] py-2.5 text-xs font-bold text-white shadow-xs active:opacity-90"
          >
            Practice Weakest Unit ({insights.weakest.unit})
          </button>
        </div>
      )}

      {/* Quick Resume */}
      {(recentQuiz || progress.lastPdfTab) && (
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Continue Studying
          </h2>
          {recentQuiz && progress.recentAttempt && (
            <button
              type="button"
              onClick={() => onStartQuiz(recentQuiz)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs active:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-900">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-snug text-slate-900">
                    {recentQuiz.title}
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    Latest Score:{' '}
                    <span className="font-bold text-emerald-700">
                      {progress.recentAttempt.score}/{progress.recentAttempt.max_marks}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}

          {progress.lastPdfTab && (
            <button
              type="button"
              onClick={() => onOpenPdf(progress.lastPdfTab!)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs active:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  {progress.lastPdfTab === 'practical' ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <BookMarked className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Continue {progress.lastPdfTab === 'practical' ? 'Practical' : 'Theory'} Book
                  </div>
                  <div className="text-xs text-slate-500">
                    Saved at Page {progress.pdfPages[progress.lastPdfTab]}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}
        </div>
      )}

      {/* Quick Study Cards */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Practice Categories
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('pyq')}
            className="tap-press flex flex-col items-start rounded-2xl border border-emerald-200 bg-white p-3.5 text-left shadow-xs"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
              <History className="h-5 w-5" />
            </div>
            <div className="mt-2.5 text-sm font-extrabold text-slate-900">Feb 2026 PYQs</div>
            <div className="text-[11px] font-medium text-emerald-700">5 Official Batches</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('govt_model')}
            className="tap-press flex flex-col items-start rounded-2xl border border-indigo-200 bg-white p-3.5 text-left shadow-xs"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-indigo-200">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="mt-2.5 text-sm font-extrabold text-slate-900">Govt Model</div>
            <div className="text-[11px] font-medium text-indigo-700">7 Unit Model Sets</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('model_tests')}
            className="tap-press col-span-2 flex items-center justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50/40 p-4 text-left shadow-xs"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-[#05166E] shadow-xs">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  Full Model Tests
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="tabular-nums text-xs font-medium text-slate-600">
                  5 Timed • 1-Hour / 50 Marks Simulations
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-amber-600" />
          </button>
        </div>
      </div>

      {/* Unit Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Unit Progress
          </h2>
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('units')}
            className="text-xs font-bold text-blue-800"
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
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xs active:bg-slate-50"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                    unitNum === 6
                      ? 'bg-teal-100 text-teal-800'
                      : 'bg-blue-50 text-blue-900'
                  }`}
                >
                  U{unitNum}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold leading-snug text-slate-900">
                      {UNIT_SHORT_NAMES[unitNum]}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-600">
                      {pct === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      {doneList.length}/{unitQuizzes.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        unitNum === 6 ? 'bg-teal-500' : 'bg-[#05166E]'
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
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <footer className="flex flex-col items-center gap-1 pt-2 text-center text-[11px] text-slate-400">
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
