import React from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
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

  const recentQuiz = progress.recentAttempt
    ? allQuizzes.find((q) => q.quiz_id === progress.recentAttempt?.quiz_id)
    : undefined;

  const greetingName = progress.profile?.name?.trim()
    ? progress.profile.name.trim().split(' ')[0]
    : 'Student';

  return (
    <div className="space-y-4 px-4 pb-6 pt-3">
      {/* Hero Readiness Card */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-800 p-5 text-white shadow-lg shadow-blue-950/20">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              Welcome back, {greetingName}
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold leading-tight">
              Your COA Preparation
            </h1>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            {readinessPct}%
          </span>
        </div>

        <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 transition-all duration-500"
            style={{ width: `${Math.max(readinessPct, completedCount > 0 ? 5 : 0)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="text-base font-extrabold">{completedCount}/{allQuizzes.length}</div>
            <div className="text-[10px] text-blue-100">Completed</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="text-base font-extrabold">
              {totalAttemptedMax > 0 ? `${totalEarned}/${totalAttemptedMax}` : '—'}
            </div>
            <div className="text-[10px] text-blue-100">Scored Marks</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="text-base font-extrabold">{totalAttemptedMax > 0 ? `${avgPct}%` : '—'}</div>
            <div className="text-[10px] text-blue-100">Accuracy</div>
          </div>
        </div>
      </div>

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
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-800">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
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
              onClick={() => onNavigateTab(progress.lastPdfTab!)}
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
            className="flex flex-col items-start rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-left active:bg-emerald-100"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Clock className="h-4 w-4" />
            </div>
            <div className="mt-2.5 text-sm font-bold text-slate-900">Previous Year</div>
            <div className="text-[11px] font-medium text-emerald-800">Feb 2026 Exam Papers</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('govt_model')}
            className="flex flex-col items-start rounded-2xl border border-indigo-200 bg-indigo-50/80 p-3.5 text-left active:bg-indigo-100"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="mt-2.5 text-sm font-bold text-slate-900">Govt Model</div>
            <div className="text-[11px] font-medium text-indigo-800">Official Question Sets</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuizzesSection('model_tests')}
            className="col-span-2 flex items-center justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 text-left active:from-amber-100"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  Full Model Tests
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                </div>
                <div className="text-xs font-medium text-slate-600">
                  1-Hour • 50 Marks Exam Simulation
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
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
            className="text-xs font-bold text-blue-700"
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
            const unitEarned = doneList.reduce(
              (s, q) => s + (progress.bestScores[q.quiz_id]?.score ?? 0),
              0,
            );
            const unitMax = doneList.reduce(
              (s, q) => s + (progress.bestScores[q.quiz_id]?.maxMarks ?? q.max_marks),
              0,
            );

            return (
              <button
                key={unitNum}
                type="button"
                onClick={() => onOpenQuizzesSection('units')}
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xs active:bg-slate-50"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                    unitNum === 6
                      ? 'bg-teal-100 text-teal-800'
                      : 'bg-blue-50 text-blue-800'
                  }`}
                >
                  U{unitNum}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-slate-900">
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
                        unitNum === 6 ? 'bg-teal-500' : 'bg-blue-700'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {unitMax > 0 && (
                    <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                      Scored: {unitEarned}/{unitMax} Marks
                    </div>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Institute Footer */}
      <footer className="flex flex-col items-center gap-1 pt-2 text-center text-[11px] text-slate-400">
        <img
          src="./brand/typing-thalaiva-watermark.png"
          alt="Typing Thalaiva"
          className="h-6 w-auto object-contain opacity-60"
        />
        <span>
          By <strong className="text-slate-600">Typing Thalaiva</strong> • Powered by{' '}
          <strong className="text-slate-600">KVN Techno Labs</strong>
        </span>
      </footer>
    </div>
  );
};
