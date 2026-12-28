import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Undo2, XCircle } from 'lucide-react';
import type { QuestionItem } from '../types/coa';

interface MatchBlockCardProps {
  items: QuestionItem[];
  answers: Record<string, string>; // question.id -> selected right_key
  locked: boolean;
  showFeedback: boolean;
  onAssignPair: (questionId: string, rightKey: string | null) => void;
  onClearAll: () => void;
}

const PAIR_BADGE_COLORS = [
  'bg-blue-600 text-white',
  'bg-emerald-700 text-white',
  'bg-violet-600 text-white',
  'bg-amber-500 text-slate-950',
  'bg-rose-600 text-white',
  'bg-cyan-700 text-white',
  'bg-indigo-600 text-white',
  'bg-teal-700 text-white',
  'bg-fuchsia-600 text-white',
  'bg-orange-700 text-white',
];

export const MatchBlockCard: React.FC<MatchBlockCardProps> = ({
  items,
  answers,
  locked,
  showFeedback,
  onAssignPair,
  onClearAll,
}) => {
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);

  // Order right column alphabetically by right_key so options stay stable & deterministic
  const rightColumn = useMemo(
    () =>
      items
        .map((q) => ({
          key: q.match_pair!.right_key,
          text: q.match_pair!.right_text,
        }))
        .sort((a, b) => a.key.localeCompare(b.key)),
    [items],
  );

  // Map right_key -> assigned left index (for colored badge)
  const rightToLeftIndex = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((q, idx) => {
      const assigned = answers[q.id];
      if (assigned) map.set(assigned, idx);
    });
    return map;
  }, [items, answers]);

  const handleLeftTap = (q: QuestionItem) => {
    if (locked) return;
    if (selectedLeftId === q.id) {
      setSelectedLeftId(null);
    } else {
      setSelectedLeftId(q.id);
    }
  };

  const handleRightTap = (rk: string) => {
    if (locked || !selectedLeftId) return;
    // Unassign rk from any other left item first (1-to-1 matching)
    items.forEach((q) => {
      if (q.id !== selectedLeftId && answers[q.id] === rk) {
        onAssignPair(q.id, null);
      }
    });
    onAssignPair(selectedLeftId, rk);
    setSelectedLeftId(null);
  };

  const pairedCount = items.filter((q) => Boolean(answers[q.id])).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs">
        <span className="font-semibold text-slate-700">
          {locked
            ? `Matched ${pairedCount}/${items.length} pairs`
            : selectedLeftId
              ? 'Now tap a matching item on the Right'
              : `Tap a Left item, then its Right match (${pairedCount}/${items.length})`}
        </span>
        {!locked && pairedCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onClearAll();
              setSelectedLeftId(null);
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-xs"
          >
            <RotateCcw className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      {/* Column A */}
      <div>
        <div className="mb-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
          Column A — Prompts ({items.length} × 1 Mark)
        </div>
        <div className="space-y-1.5">
          {items.map((q, idx) => {
            const assigned = answers[q.id];
            const isSelected = selectedLeftId === q.id;
            const isCorrect = assigned === q.correct_answer;
            const badgeClass = PAIR_BADGE_COLORS[idx % PAIR_BADGE_COLORS.length];

            let borderClass = 'border-slate-200 bg-white';
            if (isSelected) borderClass = 'border-blue-600 bg-blue-50 ring-2 ring-blue-200';
            else if (showFeedback && assigned) {
              borderClass = isCorrect
                ? 'border-emerald-400 bg-emerald-50'
                : 'border-rose-400 bg-rose-50';
            } else if (assigned) {
              borderClass = 'border-slate-300 bg-slate-50';
            }

            return (
              <div
                key={q.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-all ${borderClass}`}
              >
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => handleLeftTap(q)}
                  className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${badgeClass}`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      {q.match_pair!.left}
                    </div>
                    {assigned && (
                      <div className="text-[11.5px] font-medium text-slate-600">
                        Paired → <strong className="uppercase">{assigned}</strong>
                      </div>
                    )}
                    {showFeedback && !isCorrect && (
                      <div className="text-[11.5px] font-semibold text-emerald-700">
                        Correct: <strong className="uppercase">{q.correct_answer}</strong> ({q.match_pair!.right_text})
                      </div>
                    )}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {showFeedback && assigned && (
                    isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600" />
                    )
                  )}
                  {!locked && assigned && (
                    <button
                      type="button"
                      aria-label="Undo pair"
                      onClick={() => onAssignPair(q.id, null)}
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 active:bg-slate-100"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Column B */}
      <div>
        <div className="mb-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
          Column B — Choices
        </div>
        <div className="space-y-1.5">
          {rightColumn.map((rc) => {
            const ownerIdx = rightToLeftIndex.get(rc.key);
            const isAssigned = ownerIdx !== undefined;
            const badgeClass = isAssigned
              ? PAIR_BADGE_COLORS[ownerIdx % PAIR_BADGE_COLORS.length]
              : 'bg-slate-200 text-slate-700';

            return (
              <button
                key={rc.key}
                type="button"
                disabled={locked || !selectedLeftId}
                onClick={() => handleRightTap(rc.key)}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                  selectedLeftId && !locked
                    ? 'border-blue-300 bg-blue-50/40 active:bg-blue-100'
                    : isAssigned
                      ? 'border-slate-300 bg-slate-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[11px] font-bold uppercase text-white">
                  {rc.key}
                </span>
                <span className="flex-1 text-xs font-medium text-slate-800">{rc.text}</span>
                {isAssigned && (
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold ${badgeClass}`}
                  >
                    {ownerIdx + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
