import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  UNIT_SHORT_NAMES,
  type BankManifest,
  type QuestionItem,
  type StoredProgress,
} from '../types/coa';
import { formatStudyTime, getUnitInsights } from '../lib/storage';
import { computeWeeklySummary, evaluateAchievements, getXpLevel } from '../lib/engagementEngine';
import { resolveQuestionsMap } from '../lib/bankLoader';
import { THEORY_NOTES } from '../data/theoryNotes';
import {
  getTheoryBookVisuals,
  resolveSubtopicIdFromQuestion,
  type TheoryBookVisual,
} from '../lib/theoryBookVisuals';
import { VisualLightboxModal } from './VisualLightboxModal';

interface PerformanceTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  onStartWeakestUnit: (unitNum: number) => void;
  onRetryMistakes: () => void;
  onOpenTheoryTab?: () => void;
  registerBackHandler?: (fn: () => boolean) => void;
}

export const PerformanceTab: React.FC<PerformanceTabProps> = ({
  manifest,
  progress,
  onStartWeakestUnit,
  onRetryMistakes,
  onOpenTheoryTab,
  registerBackHandler,
}) => {
  const allQuizzes = [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ];
  const completedQuizzes = allQuizzes.filter((q) => progress.bestScores[q.quiz_id]);
  const completedCount = completedQuizzes.length;
  const totalBestMarks = completedQuizzes.reduce(
    (s, q) => s + (progress.bestScores[q.quiz_id]?.score ?? 0),
    0,
  );
  const totalMaxAttempted = completedQuizzes.reduce(
    (s, q) => s + (progress.bestScores[q.quiz_id]?.maxMarks ?? q.max_marks),
    0,
  );
  const overallAccuracy =
    totalMaxAttempted > 0 ? Math.round((totalBestMarks / totalMaxAttempted) * 100) : 0;

  const insights = getUnitInsights(progress);
  const weekly = useMemo(() => computeWeeklySummary(progress), [progress]);
  const achievements = useMemo(
    () => evaluateAchievements(manifest, progress),
    [manifest, progress],
  );
  const xpInfo = getXpLevel(progress.xp || 0);
  const maxDayTasks = Math.max(1, ...weekly.days.map((d) => d.tasks));
  const unlockedBadgeCount = achievements.filter((a) => a.unlocked).length;
  const mistakeList = useMemo(
    () => Object.values(progress.mistakes).sort((a, b) => b.wrongCount - a.wrongCount),
    [progress.mistakes],
  );
  const [mistakeMap, setMistakeMap] = useState<Record<string, QuestionItem>>({});
  const [expandedMistakeId, setExpandedMistakeId] = useState<string | null>(null);
  const [lightboxVisual, setLightboxVisual] = useState<TheoryBookVisual | null>(null);
  const [failedVisualIds, setFailedVisualIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (lightboxVisual) {
        setLightboxVisual(null);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, lightboxVisual]);

  useEffect(() => {
    let active = true;
    const ids = mistakeList.slice(0, 20).map((m) => m.questionId);
    if (!ids.length) {
      setMistakeMap({});
      return;
    }
    resolveQuestionsMap(manifest, ids)
      .then((res) => {
        if (active) setMistakeMap(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [manifest, mistakeList]);

  const revisedCount = THEORY_NOTES.filter((n) =>
    (progress.completedTheorySubtopics || []).includes(n.id),
  ).length;
  const revisedPct = Math.round((revisedCount / THEORY_NOTES.length) * 100);

  const getFriendlyUnitLabel = (unitKey: string) => {
    const num = parseInt(unitKey.replace(/\D/g, ''), 10);
    if (num >= 1 && num <= 7) {
      return `Unit ${num}: ${UNIT_SHORT_NAMES[num]}`;
    }
    return 'General COA';
  };

  const getReadableQuestionText = (q?: QuestionItem) => {
    if (!q) return 'Tap Retry Wrong Questions below to review this item.';
    if (q.question_type === 'match' && q.match_pair) {
      return `Match: ${q.match_pair.left} — what does it pair with?`;
    }
    return q.question_text;
  };

  const getReadableAnswer = (q?: QuestionItem) => {
    if (!q) return '';
    if (q.question_type === 'match' && q.match_pair) {
      return q.match_pair.right_text;
    }
    if (q.question_type === 'true_false') {
      return String(q.correct_answer).toUpperCase() === 'TRUE' ? 'True' : 'False';
    }
    if (q.options && q.options[q.correct_answer]) {
      return `${q.correct_answer}. ${q.options[q.correct_answer]}`;
    }
    return String(q.correct_answer);
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-tight text-slate-900 min-[360px]:text-[21px]">
            Performance Insights
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Track study time, accuracy, and weak areas across all 7 units.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-inset ring-amber-200/80">
          <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" strokeWidth={1.9} />
          {progress.streak.current}d
        </span>
      </div>

      {/* Modern 2x2 Bento KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card-bento border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-emerald-700">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100/90 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
            </span>
            Correct
          </div>
          <div className="tabular-nums mt-2 text-2xl font-black text-emerald-950">
            {progress.totalCorrectCount || 0}
          </div>
        </div>

        <div className="card-bento border-rose-200/80 bg-gradient-to-br from-rose-50/85 to-white p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-rose-700">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-100/90 text-rose-600 ring-1 ring-inset ring-rose-200/80">
              <XCircle className="h-4 w-4" strokeWidth={2} />
            </span>
            Wrong
          </div>
          <div className="tabular-nums mt-2 text-2xl font-black text-rose-950">
            {progress.totalWrongCount || 0}
          </div>
        </div>

        <div className="card-bento border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-amber-800">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100/90 text-amber-700 ring-1 ring-inset ring-amber-200/80">
              <Clock className="h-4 w-4" strokeWidth={2} />
            </span>
            Study Time
          </div>
          <div className="tabular-nums mt-2 text-2xl font-black text-amber-950">
            {formatStudyTime(progress.studySeconds || 0)}
          </div>
          <div className="tabular-nums text-[11.5px] font-semibold text-amber-800">
            Best streak: {progress.streak.best}d
          </div>
        </div>

        <div className="card-bento border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 to-white p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-bold text-indigo-700">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-100/90 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
              <Trophy className="h-4 w-4" strokeWidth={2} />
            </span>
            Accuracy
          </div>
          <div className="tabular-nums mt-2 text-2xl font-black text-[#05166E]">
            {overallAccuracy}%
          </div>
          <div className="tabular-nums text-[11.5px] font-semibold text-indigo-700">
            {completedCount}/{allQuizzes.length} done • {totalBestMarks} marks
          </div>
        </div>
      </div>

      {/* Theory Revision Progress */}
      <div className="card-bento border-indigo-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
              <BookMarked className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Theory Revision Progress
            </h2>
          </div>
          <span className="tabular-nums text-xs font-extrabold text-[#05166E]">
            {revisedCount} / {THEORY_NOTES.length} ({revisedPct}%)
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#05166E] to-emerald-500 transition-all"
            style={{ width: `${revisedPct}%` }}
          />
        </div>
        {onOpenTheoryTab && (
          <button
            type="button"
            onClick={onOpenTheoryTab}
            className="tap-press mt-3 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl bg-indigo-50 py-2 text-xs font-extrabold text-[#05166E] active:bg-indigo-100"
          >
            Continue Theory Notes <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Weekly Learning Summary (Last 7 Days — Real Activity Only) */}
      <div className="card-bento p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Weekly Summary (7 Days)
          </h2>
          <span className="tabular-nums rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#05166E]">
            L{xpInfo.level} · {progress.xp || 0} XP
          </span>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
          {weekly.days.map((d) => {
            const barH = d.tasks > 0 ? Math.max(20, Math.round((d.tasks / maxDayTasks) * 56)) : 6;
            return (
              <div key={d.dateKey} className="flex flex-col items-center gap-1">
                <div className="flex h-16 w-full items-end justify-center rounded-lg bg-slate-50 p-1">
                  <div
                    className={`w-full rounded-md transition-all ${
                      d.tasks === 0
                        ? 'bg-slate-200'
                        : d.isToday
                          ? 'bg-amber-400'
                          : 'bg-[#05166E]'
                    }`}
                    style={{ height: `${barH}px` }}
                    title={`${d.label}: ${d.tasks} completed`}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    d.isToday ? 'text-[#05166E]' : 'text-slate-500'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11.5px] font-semibold text-slate-600">
          <span className="tabular-nums">{weekly.activeDays}/7 active days</span>
          <span className="tabular-nums">{weekly.totalLessons} lessons · {weekly.totalQuizzes} quizzes</span>
          <span className="tabular-nums text-emerald-700">
            {weekly.weeklyAccuracyPct !== null ? `${weekly.weeklyAccuracyPct}% acc` : `${weekly.totalXp} XP`}
          </span>
        </div>
      </div>

      {/* Academic Achievement Milestones */}
      <div className="card-bento p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Milestones
          </h2>
          <span className="tabular-nums text-xs font-extrabold text-[#05166E]">
            {unlockedBadgeCount} / {achievements.length} Earned
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={`flex items-start gap-2 rounded-2xl border p-2.5 ${
                a.unlocked
                  ? 'border-amber-200 bg-amber-50/75'
                  : 'border-slate-100 bg-slate-50/60 opacity-65'
              }`}
            >
              <span className="text-lg leading-none" aria-hidden="true">
                {a.unlocked ? a.icon : '🔒'}
              </span>
              <div className="min-w-0">
                <div className="text-[11.5px] font-extrabold leading-tight text-slate-900">
                  {a.title}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                  {a.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strongest & Weakest Units */}
      <div className="card-bento p-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Unit Mastery (Units 1–7)
        </h2>

        {insights.strongest && insights.weakest ? (
          <>
            {insights.list.length >= 2 ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/85 p-3">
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
                    <TrendingDown className="h-3.5 w-3.5" strokeWidth={2} /> Weakest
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
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                  <div className="flex items-center gap-1 text-[11.5px] font-bold uppercase text-[#05166E]">
                    <Target className="h-3.5 w-3.5" /> Current Progress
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
                  <div className="mt-0.5 text-[11.5px] font-semibold text-amber-800">
                    Tap any unit below
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const row = insights.list.find((x) => x.num === num);
                const pct = row?.pct ?? 0;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => onStartWeakestUnit(num)}
                    className="tap-press w-full space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-left transition-colors active:bg-indigo-50"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold leading-snug text-slate-800">
                        Unit {num} · {UNIT_SHORT_NAMES[num]}
                      </span>
                      <span className="tabular-nums flex shrink-0 items-center gap-1 font-extrabold text-slate-700">
                        {row ? `${pct}% (${row.earned}/${row.total})` : 'Start'}
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className={`h-full rounded-full transition-all ${
                          !row
                            ? 'bg-transparent'
                            : pct >= 80
                              ? 'bg-emerald-500'
                              : pct >= 40
                                ? 'bg-blue-600'
                                : 'bg-rose-400'
                        }`}
                        style={{ width: `${row ? Math.max(4, Math.min(100, pct)) : 0}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                onStartWeakestUnit(parseInt(insights.weakest!.unit.slice(1), 10) || 1)
              }
              className="tap-press mt-4 min-h-[48px] w-full rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm"
            >
              Practice Weakest Unit ({insights.weakest.unit})
            </button>
          </>
        ) : (
          <p className="mt-2 rounded-xl bg-slate-50 px-3 py-3 text-[13px] text-slate-600">
            Complete a quiz to unlock your unit-by-unit accuracy bars and strongest/weakest insights.
          </p>
        )}
      </div>

      {/* Smart Revision Bank (Gentle Rose/Coral Active-Recall Flashcards — Zero Alarm Red) */}
      <div className="card-bento border-rose-200/90 bg-gradient-to-b from-rose-50/55 via-white to-white p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100/90 text-rose-600 ring-1 ring-inset ring-rose-200/80">
              <Sparkles className="h-4.5 w-4.5" strokeWidth={1.9} />
            </span>
            <div>
              <h2 className="text-[15.5px] font-bold leading-snug text-slate-900">
                Smart Revision Bank
              </h2>
              <p className="mt-0.5 text-[12px] font-medium text-slate-600">
                {mistakeList.length === 0
                  ? 'Zero questions waiting right now — awesome work!'
                  : `${mistakeList.length} ${mistakeList.length === 1 ? 'question' : 'questions'} to master with active recall`}
              </p>
            </div>
          </div>
          {mistakeList.length > 0 && (
            <span className="tabular-nums shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800 ring-1 ring-inset ring-rose-200/80">
              {mistakeList.length} left
            </span>
          )}
        </div>

        {mistakeList.length === 0 ? (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
              <CheckCircle2 className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div>
              <div className="text-[13px] font-bold text-emerald-950">
                All Clear — Zero Mistakes Left!
              </div>
              <p className="mt-0.5 text-[12px] font-medium leading-snug text-emerald-800">
                You&apos;re DoTE Exam-Ready. Keep practicing quizzes to lock in your streak!
              </p>
            </div>
          </div>
        ) : (
          <>
            {mistakeList.length > 3 && (
              <button
                type="button"
                onClick={onRetryMistakes}
                className="tap-press mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm"
              >
                Practice All {mistakeList.length} Missed Questions
                <ChevronRight className="h-4 w-4 text-amber-300" strokeWidth={2} />
              </button>
            )}

            <div className="mt-3.5 space-y-4">
              {(() => {
                const grouped = new Map<string, typeof mistakeList>();
                for (const m of mistakeList.slice(0, 12)) {
                  const q = mistakeMap[m.questionId];
                  const label = getFriendlyUnitLabel(q?.unit || m.unit);
                  const arr = grouped.get(label) ?? [];
                  arr.push(m);
                  grouped.set(label, arr);
                }
                return Array.from(grouped.entries()).map(([unitLabel, items]) => (
                  <div key={unitLabel} className="space-y-2.5">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                        {unitLabel}
                      </span>
                      <span className="tabular-nums text-[11.5px] font-bold text-slate-500">
                        {items.length} {items.length === 1 ? 'card' : 'cards'}
                      </span>
                    </div>

                    {items.map((m) => {
                      const q = mistakeMap[m.questionId];
                      const isExpanded = expandedMistakeId === m.questionId;
                      return (
                        <div
                          key={m.questionId}
                          className={`rounded-2xl border bg-white p-3.5 shadow-2xs transition-colors ${
                            isExpanded
                              ? 'border-emerald-300 ring-1 ring-emerald-200/70'
                              : 'border-rose-200/80'
                          }`}
                        >
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-[#05166E] ring-1 ring-inset ring-indigo-100">
                              Active Recall
                            </span>
                            {m.wrongCount > 1 && (
                              <span className="tabular-nums shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-extrabold text-rose-700 ring-1 ring-inset ring-rose-200/80">
                                Missed {m.wrongCount}×
                              </span>
                            )}
                          </div>

                          <p className="text-[14.5px] font-semibold leading-snug text-slate-900">
                            {getReadableQuestionText(q)}
                          </p>

                          {q?.question_type === 'two_statement' && q.statements && (
                            <div className="mt-2 space-y-1.5 rounded-xl border border-indigo-100 bg-indigo-50/55 p-2.5 text-[12.5px] leading-snug text-slate-800">
                              <div>
                                <strong className="font-extrabold text-[#05166E]">Statement I:</strong>{' '}
                                {q.statements.I}
                              </div>
                              <div>
                                <strong className="font-extrabold text-[#05166E]">Statement II:</strong>{' '}
                                {q.statements.II}
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedMistakeId(isExpanded ? null : m.questionId)
                            }
                            className={`tap-press mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-colors active:scale-[0.98] ${
                              isExpanded
                                ? 'border border-slate-200 bg-slate-100 text-slate-700'
                                : 'border border-indigo-200 bg-indigo-50 text-[#05166E] shadow-2xs'
                            }`}
                          >
                            {isExpanded ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" strokeWidth={1.9} /> Hide Answer
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" strokeWidth={1.9} /> Show Correct Answer &amp; Tip
                              </>
                            )}
                          </button>

                          {isExpanded && q && (
                            <div className="mt-2.5 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 transition-opacity">
                              {q.question_type === 'two_statement' && q.statements && (
                                <div className="space-y-1 rounded-lg bg-white/80 px-2.5 py-2 text-[12px] leading-snug text-slate-800 ring-1 ring-inset ring-emerald-200/60">
                                  <div>
                                    <strong className="font-extrabold text-emerald-900">I:</strong> {q.statements.I}
                                  </div>
                                  <div>
                                    <strong className="font-extrabold text-emerald-900">II:</strong> {q.statements.II}
                                  </div>
                                </div>
                              )}
                              <div className="flex items-start gap-1.5 text-[12.5px] font-extrabold leading-snug text-emerald-950">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                <span>Correct Answer: {getReadableAnswer(q)}</span>
                              </div>
                              {q.explanation && (
                                <p className="rounded-lg bg-white/75 px-2.5 py-2 text-[13px] leading-relaxed text-slate-800 ring-1 ring-inset ring-emerald-200/60">
                                  {q.explanation}
                                </p>
                              )}
                              {(() => {
                                const stId = resolveSubtopicIdFromQuestion(q.subtopic, q.quiz_id);
                                const vis = getTheoryBookVisuals(stId).find(
                                  (v) => !failedVisualIds[v.id],
                                );
                                if (!vis) return null;
                                return (
                                  <div className="overflow-hidden rounded-xl border border-indigo-200/90 bg-white p-2 shadow-2xs">
                                    <button
                                      type="button"
                                      onClick={() => setLightboxVisual(vis)}
                                      aria-label={`Zoom ${vis.title}`}
                                      className="relative block min-h-[44px] w-full overflow-hidden rounded-lg bg-slate-50/70"
                                    >
                                      <img
                                        src={vis.src}
                                        alt={vis.title}
                                        loading="lazy"
                                        decoding="async"
                                        onError={() =>
                                          setFailedVisualIds((prev) => ({
                                            ...prev,
                                            [vis.id]: true,
                                          }))
                                        }
                                        className="mx-auto block max-h-44 w-full rounded-lg object-contain"
                                      />
                                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#05166E]/90 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
                                        <ZoomIn className="h-3 w-3 text-amber-300" /> Zoom
                                      </span>
                                    </button>
                                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] font-bold text-[#05166E]">
                                      <span className="truncate">{vis.title}</span>
                                      <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-bold text-indigo-800">
                                        p. {vis.bookPage}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                                      {vis.caption}
                                    </p>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ));
              })()}
            </div>

            {mistakeList.length > 12 && (
              <p className="mt-2.5 text-center text-[11.5px] font-medium text-slate-500">
                Showing top 12 of {mistakeList.length} questions — tap Practice All below to cover every item.
              </p>
            )}

            <button
              type="button"
              onClick={onRetryMistakes}
              className="tap-press mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] py-3.5 text-xs font-extrabold text-white shadow-sm"
            >
              Practice All {mistakeList.length} Missed Questions
              <ChevronRight className="h-4 w-4 text-amber-300" strokeWidth={2} />
            </button>
          </>
        )}
      </div>

      <VisualLightboxModal
        visual={lightboxVisual}
        onClose={() => setLightboxVisual(null)}
      />
    </div>
  );
};
