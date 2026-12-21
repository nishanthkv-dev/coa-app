import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { BankManifest, QuizEntry, StoredProgress } from '../types/coa';
import { UNIT_NAMES } from '../types/coa';

export type QuizSection = 'units' | 'pyq' | 'govt_model' | 'model_tests';

interface QuizzesTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  section: QuizSection;
  onSectionChange: (s: QuizSection) => void;
  onStartQuiz: (entry: QuizEntry) => void;
}

const SECTION_TABS: { id: QuizSection; label: string }[] = [
  { id: 'units', label: 'Units 1–7' },
  { id: 'pyq', label: 'PYQs' },
  { id: 'govt_model', label: 'Govt Model' },
  { id: 'model_tests', label: 'Mock Tests' },
];

export const QuizzesTab: React.FC<QuizzesTabProps> = ({
  manifest,
  progress,
  section,
  onSectionChange,
  onStartQuiz,
}) => {
  const [expandedUnit, setExpandedUnit] = useState<number | null>(1);

  const renderQuizRow = (entry: QuizEntry, badgeLabel?: string, accent = 'blue') => {
    const best = progress.bestScores[entry.quiz_id];
    const isExam = entry.quiz_type === 'unit_exam' || entry.quiz_type === 'pyq' || entry.quiz_type === 'model_test';
    const passed = best ? best.score >= Math.ceil(entry.max_marks * 0.4) : false;

    const accentBox =
      accent === 'emerald'
        ? 'bg-emerald-50 border-emerald-200'
        : accent === 'indigo'
          ? 'bg-indigo-50 border-indigo-200'
          : accent === 'amber'
            ? 'bg-amber-50 border-amber-200'
            : accent === 'exam'
              ? 'bg-blue-50 border-blue-200'
              : 'bg-white border-slate-200';

    return (
      <button
        key={entry.quiz_id}
        type="button"
        onClick={() => onStartQuiz(entry)}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors active:opacity-90 ${accentBox}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {badgeLabel && (
              <span className="rounded-md bg-slate-900/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                {badgeLabel}
              </span>
            )}
            <span className="truncate text-sm font-semibold text-slate-900">
              {entry.title.replace(/^U\d\s+—\s+/, '')}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600">
            <span>{entry.question_count} Qs</span>
            <span>• {entry.max_marks} Marks</span>
            <span className="inline-flex items-center gap-0.5">
              • <Clock className="h-3 w-3" /> {entry.duration_minutes}m
            </span>
            {isExam && <span className="font-semibold text-blue-700">• Exam Mode</span>}
          </div>
          {best && (
            <div
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                passed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              Best: {best.score}/{best.maxMarks} ({best.attempts}×)
            </div>
          )}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>
    );
  };

  return (
    <div className="flex h-full flex-col">
      {/* Sub-navigation pills */}
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-sm">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
          {SECTION_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSectionChange(t.id)}
              className={`rounded-lg px-1 py-1.5 text-[11px] font-bold transition-all ${
                section === t.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 active:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 px-4 pb-6 pt-3">
        {section === 'units' && (
          <>
            <p className="text-xs text-slate-500">
              Start with bite-sized 1-mark subtopic quizzes, then take the full 50-mark Unit Exam.
            </p>
            {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
              const unitList = manifest.modules.units.filter((q) => q.unit === unitNum);
              const subtopics = unitList.filter((q) => q.quiz_type === 'subtopic');
              const exam = unitList.find((q) => q.quiz_type === 'unit_exam');
              const done = unitList.filter((q) => progress.bestScores[q.quiz_id]).length;
              const isOpen = expandedUnit === unitNum;

              return (
                <div
                  key={unitNum}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedUnit(isOpen ? null : unitNum)}
                    className="flex w-full items-center justify-between gap-3 p-3.5 text-left active:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                          unitNum === 6
                            ? 'bg-teal-600 text-white'
                            : 'bg-blue-700 text-white'
                        }`}
                      >
                        U{unitNum}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-slate-900">
                            {UNIT_NAMES[unitNum]}
                          </span>
                          {unitNum === 6 && (
                            <span className="shrink-0 rounded bg-teal-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-teal-800">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {subtopics.length} Subtopics + 1 Unit Exam • {done}/{unitList.length} done
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 p-3">
                      {subtopics.map((st, idx) =>
                        renderQuizRow(st, `ST${idx + 1}`, 'default'),
                      )}
                      {exam && (
                        <div className="pt-1">
                          {renderQuizRow(exam, '50M Exam', 'exam')}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {section === 'pyq' && (
          <>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5 font-bold">
                <Target className="h-4 w-4" />
                Feb 2026 Government Exam Papers (Cleaned & Verified)
              </div>
              <p className="mt-0.5 text-emerald-800/90">
                All 5 batches (40 Qs / 50 Marks each). Answer keys independently verified—including all 25 corrected Batch IV keys.
              </p>
            </div>
            <div className="space-y-2.5">
              {manifest.modules.pyq.map((q) => renderQuizRow(q, 'PYQ', 'emerald'))}
            </div>
          </>
        )}

        {section === 'govt_model' && (
          <>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="h-4 w-4" />
                Standalone Government Model Questions (U1–U7)
              </div>
              <p className="mt-0.5 text-indigo-800/90">
                7 unit-wise practice sets (20 Qs / 25 Marks each) with official terminology and instant explanations.
              </p>
            </div>
            <div className="space-y-2.5">
              {manifest.modules.govt_model.map((q) => renderQuizRow(q, `U${q.unit}`, 'indigo'))}
            </div>
          </>
        )}

        {section === 'model_tests' && (
          <>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold">
                <Award className="h-4 w-4" />
                5 Full-Syllabus Model Test Papers (MT-01 to MT-05)
              </div>
              <p className="mt-0.5 text-amber-900/90">
                Exact 60-minute / 50-mark Paper I exam simulation mixing verified Govt Model items with fresh June 2025 questions across all 7 units.
              </p>
            </div>
            <div className="space-y-2.5">
              {manifest.modules.model_tests.map((q, idx) =>
                renderQuizRow(q, `MT-0${idx + 1}`, 'amber'),
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
