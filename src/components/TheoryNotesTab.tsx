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
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'revised'>('all');
  const completedSet = new Set(progress.completedTheorySubtopics || []);
  const revisedCount = THEORY_NOTES.filter((n) => completedSet.has(n.id)).length;
  const unreadCount = THEORY_NOTES.length - revisedCount;
  const revisedPct = Math.round((revisedCount / THEORY_NOTES.length) * 100);
  const hasFullTheory = Boolean(
    progress.unlockedModules.theory || progress.unlockedModules.theory_quiz_combo,
  );
  const isQuizOnlyOwner = Boolean(
    progress.unlockedModules.quiz && !hasFullTheory,
  );

  // Auto-bold lead-in term before first ":" for effortless mobile scanning
  const renderKeyPoint = (pt: string) => {
    const colonIdx = pt.indexOf(':');
    if (colonIdx > 2 && colonIdx <= 42) {
      return (
        <>
          <strong className="font-extrabold text-slate-950">
            {pt.slice(0, colonIdx + 1)}
          </strong>
          {pt.slice(colonIdx + 1)}
        </>
      );
    }
    return pt;
  };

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
    const noteIdx = THEORY_NOTES.findIndex((n) => n.id === note.id);
    const prevNote = noteIdx > 0 ? THEORY_NOTES[noteIdx - 1] : null;
    const nextNote = noteIdx >= 0 && noteIdx < THEORY_NOTES.length - 1 ? THEORY_NOTES[noteIdx + 1] : null;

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
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
            <Clock className="h-3.5 w-3.5 text-indigo-700" /> {note.readMinutes} min read • {noteIdx + 1}/{THEORY_NOTES.length}
          </span>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-[#05166E]">
              {note.id}
            </span>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
              Unit {note.unit}
            </span>
            {FREE_THEORY_IDS.has(note.id) && (
              <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                FREE Preview
              </span>
            )}
            {isDone && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                <CheckCircle2 className="h-3 w-3" /> Revised
              </span>
            )}
          </div>
          <h1 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900">
            {note.title}
          </h1>

          <ul className="mt-4 space-y-3">
            {note.keyPoints.map((pt, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 px-3 py-2.5 text-[13.5px] leading-relaxed text-slate-800"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#05166E]" />
                <span>{renderKeyPoint(pt)}</span>
              </li>
            ))}
          </ul>

          {note.shortcuts && note.shortcuts.length > 0 && (
            <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/75 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-900">
                <Keyboard className="h-3.5 w-3.5" /> Must-Know Shortcuts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {note.shortcuts.map((sc) => (
                  <span
                    key={sc}
                    className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#05166E] shadow-2xs ring-1 ring-blue-200"
                  >
                    {sc}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" /> Exam Trap / High-Yield Tip
            </div>
            <p className="mt-1 text-xs leading-relaxed font-semibold text-amber-950">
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

          <div className="grid grid-cols-2 gap-2 pt-1">
            {prevNote ? (
              <button
                type="button"
                onClick={() => onSelectSubtopic(prevNote.id)}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 active:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {prevNote.id}
              </button>
            ) : (
              <span />
            )}
            {nextNote ? (
              <button
                type="button"
                onClick={() => onSelectSubtopic(nextNote.id)}
                className="flex items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 text-xs font-extrabold text-[#05166E] active:bg-indigo-100"
              >
                Next: {nextNote.id} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span />
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main Theory & Revision Notes Index
  const matchesFilter = (id: string) => {
    const done = completedSet.has(id);
    if (filterMode === 'unread') return !done;
    if (filterMode === 'revised') return done;
    return true;
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Revision Progress Header + Seamless 2-Mode Toggle */}
      <div className="rounded-3xl bg-gradient-to-br from-[#05166E] to-indigo-800 p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-base font-extrabold">Theory &amp; Revision Notes</h1>
            <p className="text-[11px] text-blue-100">
              Read → Mark Complete → Take Quiz → Next Topic
            </p>
          </div>
          <span className="tabular-nums shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 ring-1 ring-white/20">
            {revisedCount} / {THEORY_NOTES.length} Revised
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all"
            style={{ width: `${revisedPct}%` }}
          />
        </div>

        {/* Seamless Mode Switch: Subtopic Notes vs FREE Full Theory Book PDF */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/10 p-1">
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-[11px] font-extrabold text-[#05166E] shadow-xs">
            <BookMarked className="h-3.5 w-3.5" /> Study Notes (31)
          </div>
          <button
            type="button"
            onClick={onOpenFullPdf}
            className="flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold text-white transition-colors hover:bg-white/10 active:bg-white/20"
          >
            {hasFullTheory ? (
              <FileText className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span>Theory PDF</span>
            <span className="rounded bg-emerald-400/25 px-1 py-0.5 text-[8.5px] font-black text-emerald-200">
              FREE
            </span>
          </button>
        </div>
      </div>

      {/* Smart Upgrade Banner for Quiz-Only Owners */}
      {isQuizOnlyOwner && (
        <button
          type="button"
          onClick={() => onBuyModule('theory_quiz_combo')}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-emerald-50 p-3.5 text-left shadow-xs active:opacity-90"
        >
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900">
              Upgrade for ₹50 — Unlock All 31 Notes + FREE Theory PDF
            </div>
            <div className="text-[10.5px] font-semibold text-emerald-800">
              You already own Quizzes! Only ₹50 difference applies.
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-[#05166E] px-3 py-1.5 text-[11px] font-extrabold text-amber-300">
            ₹50
          </span>
        </button>
      )}

      {/* Quick Filter Chips: All / Unread / Revised */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { id: 'all', label: `All (${THEORY_NOTES.length})` },
            { id: 'unread', label: `Unread (${unreadCount})` },
            { id: 'revised', label: `Revised ✓ (${revisedCount})` },
          ] as const
        ).map((chip) => {
          const active = filterMode === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterMode(chip.id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-all ${
                active
                  ? 'bg-[#05166E] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 active:bg-slate-50'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Unit-Wise Subtopic Notes */}
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
          const unitNotesAll = THEORY_NOTES.filter((n) => n.unit === unitNum);
          const unitNotes = unitNotesAll.filter((n) => matchesFilter(n.id));
          if (filterMode !== 'all' && unitNotes.length === 0) return null;
          const doneInUnit = unitNotesAll.filter((n) => completedSet.has(n.id)).length;
          const isOpen = filterMode !== 'all' || expandedUnit === unitNum;

          return (
            <div
              key={unitNum}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <button
                type="button"
                onClick={() => setExpandedUnit(isOpen && filterMode === 'all' ? 0 : unitNum)}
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
                    {doneInUnit} / {unitNotesAll.length} revised
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  {filterMode !== 'all' ? `${unitNotes.length}` : isOpen ? 'Hide' : 'View'}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 p-3">
                  {unitNotes.map((note) => {
                    const isFree = FREE_THEORY_IDS.has(note.id);
                    const unlocked = isTheoryUnlocked(note.id, progress.unlockedModules);
                    const isDone = completedSet.has(note.id);
                    const quizRec = progress.bestScores[note.id];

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
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-extrabold text-indigo-700">
                                {note.id}
                              </span>
                              {isFree && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                                  FREE
                                </span>
                              )}
                              {quizRec && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-800">
                                  Quiz: {quizRec.score}/{quizRec.maxMarks}
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs font-bold text-slate-900">
                              {note.title}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-extrabold text-[#05166E]">
                          {unlocked ? (isDone ? 'Revise' : 'Read') : 'Unlock'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filterMode !== 'all' && THEORY_NOTES.filter((n) => matchesFilter(n.id)).length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-semibold text-slate-500">
            {filterMode === 'unread'
              ? 'Amazing! You have revised all 31 subtopics.'
              : 'No topics marked as revised yet. Tap "Read" on any subtopic to begin.'}
          </div>
        )}
      </div>
    </div>
  );
};
