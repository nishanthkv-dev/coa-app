import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  UNIT_SHORT_NAMES,
  type BankManifest,
  type QuestionItem,
  type StoredProgress,
} from '../types/coa';
import { formatStudyTime, getUnitInsights } from '../lib/storage';
import { resolveQuestionsMap } from '../lib/bankLoader';
import { THEORY_NOTES } from '../data/theoryNotes';

interface PerformanceTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  onStartWeakestUnit: (unitNum: number) => void;
  onRetryMistakes: () => void;
  onOpenTheoryTab?: () => void;
}

export const PerformanceTab: React.FC<PerformanceTabProps> = ({
  manifest,
  progress,
  onStartWeakestUnit,
  onRetryMistakes,
  onOpenTheoryTab,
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
  const mistakeList = useMemo(
    () => Object.values(progress.mistakes).sort((a, b) => b.wrongCount - a.wrongCount),
    [progress.mistakes],
  );
  const [mistakeMap, setMistakeMap] = useState<Record<string, QuestionItem>>({});
  const [expandedMistakeId, setExpandedMistakeId] = useState<string | null>(null);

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
      return `Match: ${q.match_pair.left} → ${q.match_pair.right_text}`;
    }
    if (q.question_type === 'two_statement' && q.statements) {
      return `${q.question_text} (I: ${q.statements.I})`;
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
          <h1 className="text-lg font-extrabold text-slate-900">Performance Insights</h1>
          <p className="text-xs text-slate-500">
            Track study time, accuracy, and weak areas across all 7 units.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">
          <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
          {progress.streak.current}d
        </span>
      </div>

      {/* Modern 2x2 Bento KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card-bento border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Correct
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-black text-emerald-950">
            {progress.totalCorrectCount || 0}
          </div>
        </div>

        <div className="card-bento border-rose-200/80 bg-gradient-to-br from-rose-50/90 to-white p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
            <XCircle className="h-4 w-4 text-rose-500" /> Wrong
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-black text-rose-950">
            {progress.totalWrongCount || 0}
          </div>
        </div>

        <div className="card-bento border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
            <Clock className="h-4 w-4 text-amber-500" /> Study Time
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-black text-amber-950">
            {formatStudyTime(progress.studySeconds || 0)}
          </div>
          <div className="tabular-nums text-[10px] font-semibold text-amber-800">
            Best streak: {progress.streak.best}d
          </div>
        </div>

        <div className="card-bento border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 to-white p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-700">
            <Trophy className="h-4 w-4 text-[#05166E]" /> Accuracy
          </div>
          <div className="tabular-nums mt-1.5 text-2xl font-black text-[#05166E]">
            {overallAccuracy}%
          </div>
          <div className="tabular-nums text-[10px] font-semibold text-indigo-700">
            {completedCount}/{allQuizzes.length} done • {totalBestMarks} marks
          </div>
        </div>
      </div>

      {/* Theory Revision Progress */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#05166E]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Theory Revision Progress
            </h2>
          </div>
          <span className="text-xs font-extrabold text-[#05166E]">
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
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-indigo-50 py-2 text-xs font-extrabold text-[#05166E] active:bg-indigo-100"
          >
            Continue Theory Notes <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Strongest & Weakest Units */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Unit Mastery (Units 1–7)
        </h2>

        {insights.strongest && insights.weakest ? (
          <>
            {insights.list.length >= 2 ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700">
                    <TrendingUp className="h-3.5 w-3.5" /> Strongest
                  </div>
                  <div className="mt-1 truncate text-xs font-extrabold text-emerald-950">
                    {insights.strongest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.strongest.unit.slice(1), 10)]}
                  </div>
                  <div className="tabular-nums text-sm font-extrabold text-emerald-700">
                    {insights.strongest.pct}%
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-700">
                    <TrendingDown className="h-3.5 w-3.5" /> Weakest
                  </div>
                  <div className="mt-1 truncate text-xs font-extrabold text-amber-950">
                    {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                  </div>
                  <div className="tabular-nums text-sm font-extrabold text-amber-700">
                    {insights.weakest.pct}%
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#05166E]">
                    <Target className="h-3.5 w-3.5" /> Current Focus
                  </div>
                  <div className="mt-1 truncate text-xs font-extrabold text-slate-900">
                    {insights.weakest.unit}: {UNIT_SHORT_NAMES[parseInt(insights.weakest.unit.slice(1), 10)]}
                  </div>
                  <div className="tabular-nums text-sm font-extrabold text-[#05166E]">
                    {insights.weakest.pct}%
                  </div>
                </div>

                <div className="flex flex-col justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Compare Units
                  </div>
                  <div className="mt-1 text-[11px] font-semibold leading-snug text-slate-600">
                    Attempt another unit to compare
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const row = insights.list.find((x) => x.num === num);
                const pct = row?.pct ?? 0;
                return (
                  <div key={num} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        U{num} · {UNIT_SHORT_NAMES[num]}
                      </span>
                      <span className="font-extrabold text-slate-700">
                        {row ? `${pct}% (${row.earned}/${row.total})` : 'Not started'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          !row
                            ? 'bg-slate-200'
                            : pct >= 80
                              ? 'bg-emerald-500'
                              : pct >= 40
                                ? 'bg-blue-600'
                                : 'bg-rose-500'
                        }`}
                        style={{ width: `${row ? Math.max(4, Math.min(100, pct)) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                onStartWeakestUnit(parseInt(insights.weakest!.unit.slice(1), 10) || 1)
              }
              className="mt-4 w-full rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm active:opacity-90"
            >
              Practice Weakest Unit ({insights.weakest.unit})
            </button>
          </>
        ) : (
          <p className="mt-2 rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-600">
            Complete a quiz to unlock your unit-by-unit accuracy bars and strongest/weakest insights.
          </p>
        )}
      </div>

      {/* Mistake Bank */}
      <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
            <AlertTriangle className="h-4 w-4" /> Mistake Bank ({mistakeList.length})
          </h2>
        </div>

        {mistakeList.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No missed questions tracked yet. Keep practicing to build your mastery!
          </p>
        ) : (
          <>
            <div className="mt-3 space-y-2.5">
              {mistakeList.slice(0, 8).map((m) => {
                const q = mistakeMap[m.questionId];
                const isExpanded = expandedMistakeId === m.questionId;
                return (
                  <button
                    key={m.questionId}
                    type="button"
                    onClick={() =>
                      setExpandedMistakeId(isExpanded ? null : m.questionId)
                    }
                    className="w-full rounded-xl border border-rose-100 bg-rose-50/40 p-3 text-left transition-colors active:bg-rose-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#05166E] ring-1 ring-slate-200">
                        {getFriendlyUnitLabel(q?.unit || m.unit)}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                          Missed {m.wrongCount}×
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </div>
                    </div>

                    <p
                      className={`mt-2 text-xs font-semibold leading-relaxed text-slate-800 ${
                        isExpanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {getReadableQuestionText(q)}
                    </p>

                    {isExpanded && q && (
                      <div className="mt-2.5 space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-2.5">
                        <div className="text-[11px] font-extrabold text-emerald-900">
                          Correct Answer: {getReadableAnswer(q)}
                        </div>
                        {q.explanation && (
                          <p className="text-[11px] leading-relaxed text-slate-700">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            {mistakeList.length > 8 && (
              <p className="mt-2 text-center text-[11px] font-medium text-slate-500">
                Showing top 8 of {mistakeList.length} missed questions
              </p>
            )}
            <button
              type="button"
              onClick={onRetryMistakes}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-rose-600 py-3 text-xs font-extrabold text-white shadow-sm active:bg-rose-700"
            >
              Retry Wrong Questions ({mistakeList.length})
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
