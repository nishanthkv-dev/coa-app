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
import { UNIT_SHORT_NAMES } from '../types/coa';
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
            <h1 className="mt-0.5 text-[20px] font-extrabold leading-tight tracking-tight min-[360px]:text-[21px]">
              COA Exam — TN DoTE Prep
            </h1>
          </div>
          {/* Daily Study Streak Pill */}
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold text-amber-300 ring-1 ring-amber-300/35">
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" strokeWidth={1.9} />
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

          <div className="mt-2 text-[15px] font-bold leading-snug text-slate-900">
            {recommendation.title}
          </div>
          <div className="mt-0.5 text-[13px] font-medium leading-relaxed text-slate-600">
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
                  className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] text-xs font-extrabold text-white shadow-xs"
                >
                  <BookMarked className="h-4 w-4 text-amber-300" strokeWidth={1.9} /> {recommendation.ctaLabel}
                </button>
                {recommendation.quizEntry && (
                  <button
                    type="button"
                    onClick={() => onStartQuiz(recommendation.quizEntry!)}
                    className="tap-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-indigo-200 bg-white px-4 text-xs font-bold text-[#05166E]"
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
                  className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] text-xs font-extrabold text-white shadow-xs"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" strokeWidth={1.9} /> Revision Drill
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

      {/* Quick-Access 2x2 Action Grid (Fitts's Law — 1-tap access with consistent semantic accents) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('theory')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
              <BookMarked className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span className="tabular-nums rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-[#05166E]">
              {revisedCount}/31
            </span>
          </div>
          <div className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900">Read Theory</div>
          <div className="text-[12px] font-medium text-slate-500">Notes &amp; Diagrams</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('quizzes')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80">
              <Play className="h-5 w-5 fill-current" strokeWidth={1.8} />
            </div>
            <span className="tabular-nums rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-extrabold text-blue-800">
              {completedCount}/{allQuizzes.length}
            </span>
          </div>
          <div className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900">Take Quiz</div>
          <div className="text-[12px] font-medium text-slate-500">PYQs &amp; Mocks</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPdf('practical')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <FileText className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
              38 Labs
            </span>
          </div>
          <div className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900">Practical Book</div>
          <div className="text-[12px] font-medium text-slate-500">Office &amp; e-Office</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('performance')}
          className="card-bento tap-press flex flex-col items-start p-3.5 text-left"
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/80">
              <Sparkles className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <span
              className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                mistakeCount > 0
                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {mistakeCount > 0 ? `${mistakeCount} to fix` : 'Clear'}
            </span>
          </div>
          <div className="mt-2.5 text-[15px] font-semibold leading-snug text-slate-900">Revision Bank</div>
          <div className="text-[12px] font-medium text-slate-500">Smart flashcards</div>
        </button>
      </div>

      {/* Compact Quick-Launch Row: Offline Search & Shortcut Flashcards */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenSearch?.()}
          className="card-bento tap-press flex min-h-[48px] items-center gap-2.5 border-indigo-200/80 bg-white px-3 py-2.5 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
            <Search className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold leading-tight text-slate-900">Search</div>
            <div className="truncate text-[11px] font-medium text-slate-500">Notes, Tamil &amp; Qs</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenShortcuts?.()}
          className="card-bento tap-press flex min-h-[48px] items-center gap-2.5 border-amber-200/90 bg-white px-3 py-2.5 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80">
            <Keyboard className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold leading-tight text-slate-900">
              Shortcuts ({TOTAL_SHORTCUT_COUNT})
            </div>
            <div className="truncate text-[11px] font-medium text-slate-500">MS ↔ LibreOffice</div>
          </div>
        </button>
      </div>

      {/* Full Timed DoTE Paper-I CBT Simulator Hero Launch Card */}
      {(() => {
        const mock1Best = progress.bestScores['CBT-MOCK-1'];
        return (
          <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-4 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-200 ring-1 ring-amber-300/35">
                <MonitorCheck className="h-3.5 w-3.5" /> Full CBT Exam Simulator
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-emerald-200 ring-1 ring-emerald-300/35">
                Mock #1 FREE
              </span>
            </div>

            <div className="mt-2.5 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-[16.5px] font-extrabold leading-snug">
                  DoTE Paper-I Mock Exam
                </h2>
                <p className="mt-0.5 text-[12px] font-medium leading-snug text-blue-100">
                  60 Minutes · 50 Marks · 40 balanced items (MCQ, 2-Stmt, Match &amp; T/F) with live timer &amp; palette.
                </p>
                {mock1Best && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                    <Trophy className="h-3 w-3 text-amber-300" />
                    Mock #1 Best: {mock1Best.score}/{mock1Best.maxMarks}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onOpenCbtSimulator?.(1)}
                className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-black text-[#05166E] shadow-xs"
              >
                <Play className="h-4 w-4 fill-current" /> Start Free 60-Min CBT
              </button>
              <button
                type="button"
                onClick={() => onOpenCbtSimulator?.(null)}
                className="tap-press inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl bg-white/15 px-3.5 text-xs font-extrabold text-white ring-1 ring-white/25"
              >
                All Mocks
              </button>
            </div>
          </div>
        );
      })()}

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
            Continue Studying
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
