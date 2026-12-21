import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Keyboard,
  Lightbulb,
  Lock,
} from 'lucide-react';
import {
  UNIT_NAMES,
  type BankManifest,
  type CoaModuleKey,
  type QuizEntry,
  type StoredProgress,
} from '../types/coa';
import { THEORY_NOTES, THEORY_NOTES_BY_ID } from '../data/theoryNotes';
import { FREE_THEORY_IDS, isTheoryUnlocked } from '../lib/phonepeService';
import { PaywallCard } from './PaywallCard';

interface TheoryNotesTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  selectedSubtopicId: string | null;
  onSelectSubtopic: (id: string | null) => void;
  onToggleComplete: (id: string) => void;
  onOpenQuiz: (entry: QuizEntry) => void;
  onOpenFullPdf: () => void;
  paymentBusyKey: CoaModuleKey | null;
  paymentError: string | null;
  onBuyModule: (moduleKey: CoaModuleKey) => void;
}

export const TheoryNotesTab: React.FC<TheoryNotesTabProps> = ({
  manifest,
  progress,
  selectedSubtopicId,
  onSelectSubtopic,
  onToggleComplete,
  onOpenQuiz,
  onOpenFullPdf,
  paymentBusyKey,
  paymentError,
  onBuyModule,
}) => {
  const [expandedUnit, setExpandedUnit] = useState<number>(1);
  const completedSet = new Set(progress.completedTheorySubtopics || []);
  const revisedCount = THEORY_NOTES.filter((n) => completedSet.has(n.id)).length;
  const revisedPct = Math.round((revisedCount / THEORY_NOTES.length) * 100);
  const hasFullTheory = Boolean(
    progress.unlockedModules.theory || progress.unlockedModules.theory_quiz_combo,
  );

  // Reading a specific Subtopic Theory Note
  if (selectedSubtopicId) {
    const note = THEORY_NOTES_BY_ID[selectedSubtopicId];
    if (!note) {
      onSelectSubtopic(null);
      return null;
    }
    const unlocked = isTheoryUnlocked(note.id, progress.unlockedModules);
    if (!unlocked) {
      return (
        <div className="space-y-3 px-4 pb-6 pt-3">
          <button
            type="button"
            onClick={() => onSelectSubtopic(null)}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 px-3 py-1.5 text-xs font-bold text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Theory
          </button>
          <PaywallCard
            moduleKey="theory_quiz_combo"
            unlockedModules={progress.unlockedModules}
            busyKey={paymentBusyKey}
            error={paymentError}
            onBuy={onBuyModule}
            onTryFreePreview={() => onSelectSubtopic('U1-ST1')}
          />
        </div>
      );
    }

    const isDone = completedSet.has(note.id);
    const matchingQuiz = manifest.modules.units.find((q) => q.quiz_id === note.id);

    return (
      <div className="flex min-h-full flex-col px-4 pb-6 pt-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectSubtopic(null)}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 px-3 py-1.5 text-xs font-bold text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> All Topics
          </button>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
            <Clock className="h-3.5 w-3.5" /> {note.readMinutes} min read
          </span>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-[#05166E]">
              {note.id}
            </span>
            {FREE_THEORY_IDS.has(note.id) && (
              <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                FREE
              </span>
            )}
          </div>
          <h1 className="mt-2 text-lg font-extrabold leading-snug text-slate-900">
            {note.title}
          </h1>

          <ul className="mt-4 space-y-2.5">
            {note.keyPoints.map((pt, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-slate-800"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#05166E]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {note.shortcuts && note.shortcuts.length > 0 && (
            <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-900">
                <Keyboard className="h-3.5 w-3.5" /> Must-Know Shortcuts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {note.shortcuts.map((sc) => (
                  <span
                    key={sc}
                    className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-800 ring-1 ring-blue-200"
                  >
                    {sc}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
              <Lightbulb className="h-3.5 w-3.5" /> Exam Tip
            </div>
            <p className="mt-1 text-xs leading-relaxed font-medium text-amber-950">
              {note.examTip}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => onToggleComplete(note.id)}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold transition-all ${
              isDone
                ? 'border-2 border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'bg-emerald-600 text-white shadow-sm active:bg-emerald-700'
            }`}
          >
            {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            {isDone ? 'Revised & Completed ✓' : 'Mark as Complete'}
          </button>

          {matchingQuiz && (
            <button
              type="button"
              onClick={() => onOpenQuiz(matchingQuiz)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#05166E] py-3.5 text-sm font-extrabold text-white shadow-sm active:opacity-90"
            >
              Attend Subtopic Quiz <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Main Theory & Revision Notes Index
  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Revision Progress Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#05166E] to-indigo-800 p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-base font-extrabold">Theory &amp; Revision Notes</h1>
            <p className="text-[11px] text-blue-100">
              Read → Mark Complete → Take Subtopic Quiz
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-extrabold text-amber-300">
            {revisedCount} / {THEORY_NOTES.length} Revised
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all"
            style={{ width: `${revisedPct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={onOpenFullPdf}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/15 py-2.5 text-xs font-extrabold text-white ring-1 ring-white/25 active:bg-white/25"
        >
          {hasFullTheory ? <FileText className="h-4 w-4 text-amber-300" /> : <Lock className="h-4 w-4 text-amber-300" />}
          {hasFullTheory ? 'Open Full Theory Book PDF' : 'Unlock Full Theory Book PDF'}
        </button>
      </div>

      {/* Unit-Wise Subtopic Notes */}
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
          const unitNotes = THEORY_NOTES.filter((n) => n.unit === unitNum);
          const doneInUnit = unitNotes.filter((n) => completedSet.has(n.id)).length;
          const isOpen = expandedUnit === unitNum;

          return (
            <div
              key={unitNum}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <button
                type="button"
                onClick={() => setExpandedUnit(isOpen ? 0 : unitNum)}
                className="flex w-full items-center justify-between gap-2 p-3.5 text-left active:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <BookMarked className="h-4 w-4 shrink-0 text-[#05166E]" />
                    <span className="truncate text-sm font-extrabold text-slate-900">
                      Unit {unitNum}: {UNIT_NAMES[unitNum]}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {doneInUnit} / {unitNotes.length} revised
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  {isOpen ? 'Hide' : 'View'}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 p-3">
                  {unitNotes.map((note) => {
                    const isFree = FREE_THEORY_IDS.has(note.id);
                    const unlocked = isTheoryUnlocked(note.id, progress.unlockedModules);
                    const isDone = completedSet.has(note.id);

                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => onSelectSubtopic(note.id)}
                        className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left active:bg-slate-50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          ) : unlocked ? (
                            <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                          ) : (
                            <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-extrabold text-indigo-700">
                                {note.id}
                              </span>
                              {isFree && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                                  FREE
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs font-bold text-slate-900">
                              {note.title}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-extrabold text-[#05166E]">
                          {unlocked ? 'Read' : 'Unlock'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
