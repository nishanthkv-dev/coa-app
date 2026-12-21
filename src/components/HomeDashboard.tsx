import React from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { AppTab, BankManifest, QuizEntry, StoredProgress } from '../types/coa';
import { UNIT_SHORT_NAMES } from '../types/coa';

interface HomeDashboardProps {
  manifest: BankManifest;
  progress: StoredProgress;
  onStartQuiz: (entry: QuizEntry) => void;
  onOpenQuizzesSection: (section: 'units' | 'pyq' | 'govt_model' | 'model_tests') => void;
  onNavigateTab: (tab: AppTab) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  manifest,
  progress,
  onStartQuiz,
  onOpenQuizzesSection,
  onNavigateTab,
}) => {
  const allQuizzes = [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ];
  const completedCount = allQuizzes.filter((q) => progress.bestScores[q.quiz_id]).length;
  const readinessPct = allQuizzes.length ? Math.round((completedCount / allQuizzes.length) * 100) : 0;

  const totalEarned = allQuizzes.reduce(
    (sum, q) => sum + (progress.bestScores[q.quiz_id]?.score ?? 0),
    0,
  );
  const recentQuiz = progress.recentAttempt
    ? allQuizzes.find((q) => q.quiz_id === progress.recentAttempt?.quiz_id)
    : undefined;

  return (
    <div className="space-y-4 px-4 pb-6 pt-3">
      {/* Hero Readiness Card */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-700 p-4 text-white shadow-lg shadow-blue-900/20">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              TN DoTE • June 2025 Pattern
            </p>
            <h1 className="mt-0.5 text-lg font-bold leading-tight">COA Exam Readiness</h1>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            {readinessPct}%
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 transition-all duration-500"
            style={{ width: `${Math.max(readinessPct, completedCount > 0 ? 4 : 0)}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 py-2">
            <div className="text-sm font-bold">{completedCount}/{allQuizzes.length}</div>
            <div className="text-[10px] text-blue-100">Quizzes Done</div>
          </div>
          <div className="rounded-xl bg-white/10 py-2">
            <div className="text-sm font-bold">{manifest.totals.total_questions}</div>
            <div className="text-[10px] text-blue-100">Total Qs</div>
          </div>
          <div className="rounded-xl bg-white/10 py-2">
            <div className="text-sm font-bold">{totalEarned}</div>
            <div className="text-[10px] text-blue-100">Best Marks</div>
          </div>
        </div>
      </div>

      {/* Quick Resume */}
      {(recentQuiz || progress.lastPdfTab) && (
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Quick Resume</h2>
          {recentQuiz && progress.recentAttempt && (
            <button
              type="button"
              onClick={() => onStartQuiz(recentQuiz)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xs active:bg-slate-50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {recentQuiz.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    Last score: {progress.recentAttempt.score}/{progress.recentAttempt.max_marks} •{' '}
                    {progress.recentAttempt.mode === 'exam' ? 'Exam' : 'Practice'}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}

          {progress.lastPdfTab && (
            <button
              type="button"
              onClick={() => onNavigateTab(progress.lastPdfTab!)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xs active:bg-slate-50"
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
                  <div className="text-sm font-semibold text-slate-900">
                    Resume {progress.lastPdfTab === 'practical' ? 'Practical' : 'Theory'} PDF
                  </div>
                  <div className="text-xs text-slate-500">
                    Page {progress.pdfPages[progress.lastPdfTab]}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}
        </div>
      )}

      {/* Quick Exam Prep Cards */}
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Exam Prep Sets</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('pyq')}
            className="flex flex-col items-start rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-left active:bg-emerald-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Clock className="h-4 w-4" />
            </div>
            <div className="mt-2 text-sm font-bold text-slate-900">Feb 2026 PYQs</div>
            <div className="text-[11px] text-slate-600">
              {manifest.totals.by_module.pyq.quizzes} Batches • 200 Qs
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('govt_model')}
            className="flex flex-col items-start rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-left active:bg-indigo-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="mt-2 text-sm font-bold text-slate-900">Govt Model</div>
            <div className="text-[11px] text-slate-600">
              {manifest.totals.by_module.govt_model.quizzes} Sets • 140 Qs
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('model_tests')}
            className="col-span-2 flex items-center justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-3.5 text-left active:from-amber-100"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  5 Full-Syllabus Model Tests
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                </div>
                <div className="text-xs text-slate-600">
                  MT-01 to MT-05 • 60 min • 50 Marks (Pass ≥ 20)
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Unit Mastery (Units 1–7) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Unit Mastery (U1–U7)
          </h2>
          <button
            type="button"
            onClick={() => onOpenQuizzesSection('units')}
            className="text-xs font-semibold text-blue-700"
          >
            View all
          </button>
        </div>

        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
            const unitQuizzes = manifest.modules.units.filter((q) => q.unit === unitNum);
            const done = unitQuizzes.filter((q) => progress.bestScores[q.quiz_id]).length;
            const pct = unitQuizzes.length ? Math.round((done / unitQuizzes.length) * 100) : 0;
            const examQuiz = unitQuizzes.find((q) => q.quiz_type === 'unit_exam');
            const examBest = examQuiz ? progress.bestScores[examQuiz.quiz_id] : undefined;

            return (
              <button
                key={unitNum}
                type="button"
                onClick={() => onOpenQuizzesSection('units')}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xs active:bg-slate-50"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    unitNum === 6
                      ? 'bg-teal-100 text-teal-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  U{unitNum}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {UNIT_SHORT_NAMES[unitNum]}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-500">
                      {pct === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      {done}/{unitQuizzes.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        unitNum === 6 ? 'bg-teal-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {examBest && (
                    <div className="mt-1 text-[10px] font-medium text-emerald-700">
                      Unit Exam Best: {examBest.score}/{examBest.maxMarks}
                    </div>
                  )}
                </div>
                <Layers className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline note */}
      <p className="pt-1 text-center text-[11px] text-slate-400">
        {manifest.totals.total_quizzes} quizzes • {manifest.totals.total_questions} questions • 100% offline JSON bank
      </p>
    </div>
  );
};
