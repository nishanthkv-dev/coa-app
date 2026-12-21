import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid2x2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import type { QuestionItem, QuizAttempt, QuizEntry, QuizMode } from '../types/coa';
import { MatchBlockCard } from './MatchBlockCard';

interface QuizEngineProps {
  entry: QuizEntry;
  questions: QuestionItem[];
  bookmarks: string[];
  initialReview?: boolean;
  savedAnswers?: Record<string, string>;
  onToggleBookmark: (questionId: string) => void;
  onComplete: (attempt: QuizAttempt) => void;
  onExit: () => void;
}

type QuizStep =
  | { kind: 'single'; question: QuestionItem; label: string }
  | { kind: 'match_block'; blockId: string; items: QuestionItem[]; label: string };

const SECTION_LABELS: Record<string, string> = {
  mcq: 'Simple MCQ',
  two_statement: 'Two-Statement (2M)',
  match: 'Match the Following',
  true_false: 'True / False',
};

function formatTime(secs: number): string {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.max(0, secs) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuizEngine: React.FC<QuizEngineProps> = ({
  entry,
  questions,
  bookmarks,
  initialReview = false,
  savedAnswers,
  onToggleBookmark,
  onComplete,
  onExit,
}) => {
  const defaultMode: QuizMode =
    entry.quiz_type === 'unit_exam' ||
    entry.quiz_type === 'pyq' ||
    entry.quiz_type === 'model_test'
      ? 'exam'
      : 'practice';

  const [mode] = useState<QuizMode>(defaultMode);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(
    initialReview && savedAnswers ? savedAnswers : {},
  );
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitted, setSubmitted] = useState(initialReview);
  const [showReview, setShowReview] = useState(initialReview);
  const [secondsLeft, setSecondsLeft] = useState(entry.duration_minutes * 60);
  const startedAtRef = useRef<number>(Date.now());

  const handleRetake = () => {
    setAnswers({});
    setRevealed({});
    setFlagged({});
    setStepIndex(0);
    setSubmitted(false);
    setShowReview(false);
    setSecondsLeft(entry.duration_minutes * 60);
    startedAtRef.current = Date.now();
  };

  // Build steps: group match items sharing a match_block_id into one interactive Match step
  const steps = useMemo<QuizStep[]>(() => {
    const out: QuizStep[] = [];
    const seenBlocks = new Set<string>();
    let qCounter = 0;

    for (const q of questions) {
      if (q.question_type === 'match' && q.match_block_id) {
        if (seenBlocks.has(q.match_block_id)) continue;
        seenBlocks.add(q.match_block_id);
        const group = questions.filter((x) => x.match_block_id === q.match_block_id);
        const start = qCounter + 1;
        qCounter += group.length;
        out.push({
          kind: 'match_block',
          blockId: q.match_block_id,
          items: group,
          label: `Match (${start}–${qCounter})`,
        });
      } else {
        qCounter += 1;
        out.push({
          kind: 'single',
          question: q,
          label: `Q${qCounter}`,
        });
      }
    }
    return out;
  }, [questions]);

  const computeResult = (): QuizAttempt => {
    let score = 0;
    const sectionScores: Record<string, { earned: number; total: number }> = {};

    for (const q of questions) {
      const sec = q.question_type;
      if (!sectionScores[sec]) sectionScores[sec] = { earned: 0, total: 0 };
      sectionScores[sec].total += q.marks;
      if (answers[q.id] === q.correct_answer) {
        score += q.marks;
        sectionScores[sec].earned += q.marks;
      }
    }

    const passMark = entry.max_marks === 50 ? 20 : Math.ceil(entry.max_marks * 0.4);
    return {
      quiz_id: entry.quiz_id,
      title: entry.title,
      mode,
      score,
      max_marks: entry.max_marks,
      passed: score >= passMark,
      attempted_at: new Date().toISOString(),
      duration_seconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      section_scores: sectionScores,
      answers: { ...answers },
    };
  };

  const handleSubmit = () => {
    if (submitted) return;
    setSubmitted(true);
    setPaletteOpen(false);
    const attempt = computeResult();
    onComplete(attempt);
  };

  // Exam Mode 60-minute countdown timer
  useEffect(() => {
    if (mode !== 'exam' || submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, submitted]);

  useEffect(() => {
    if (mode === 'exam' && secondsLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [secondsLeft, mode, submitted]);

  const currentStep = steps[stepIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  const isStepAnswered = (s: QuizStep): boolean =>
    s.kind === 'single'
      ? Boolean(answers[s.question.id])
      : s.items.every((q) => Boolean(answers[q.id]));

  const selectSingleAnswer = (q: QuestionItem, val: string) => {
    if (submitted) return;
    if (mode === 'practice' && revealed[q.id]) return;
    setAnswers((prev) => ({ ...prev, [q.id]: val }));
    if (mode === 'practice') {
      setRevealed((prev) => ({ ...prev, [q.id]: true }));
    }
  };

  const setMatchPair = (qid: string, rk: string | null) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (rk === null) delete next[qid];
      else next[qid] = rk;
      return next;
    });
  };

  const clearMatchBlock = (items: QuestionItem[]) => {
    setAnswers((prev) => {
      const next = { ...prev };
      items.forEach((q) => delete next[q.id]);
      return next;
    });
  };

  // Results Screen
  if (submitted && !showReview) {
    const attempt = computeResult();
    const passThreshold = entry.max_marks === 50 ? 20 : Math.ceil(entry.max_marks * 0.4);
    const pct = Math.round((attempt.score / attempt.max_marks) * 100);

    return (
      <div className="flex h-full flex-col bg-slate-50">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <h2 className="text-sm font-bold text-slate-900">Quiz Summary</h2>
          <button
            type="button"
            onClick={onExit}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            Done
          </button>
        </div>

        <div className="shell-scroll flex-1 space-y-4 overflow-auto p-4">
          <div
            className={`rounded-2xl p-5 text-center text-white shadow-md ${
              attempt.passed
                ? 'bg-gradient-to-br from-emerald-700 to-teal-600'
                : 'bg-gradient-to-br from-rose-700 to-orange-600'
            }`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
              <Trophy className="h-6 w-6 text-amber-200" />
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">
              {attempt.passed ? `PASS (≥ ${passThreshold}/${attempt.max_marks})` : `NEEDS PRACTICE (< ${passThreshold}/${attempt.max_marks})`}
            </div>
            <div className="mt-3 text-4xl font-extrabold">
              {attempt.score}
              <span className="text-xl font-semibold text-white/80"> / {attempt.max_marks}</span>
            </div>
            <p className="mt-1 text-xs text-white/90">
              {pct}% • {answeredCount}/{questions.length} answered • {formatTime(attempt.duration_seconds)} taken
            </p>
          </div>

          {/* Section Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Section-Wise Score Breakdown
            </h3>
            <div className="mt-3 space-y-2.5">
              {Object.entries(attempt.section_scores).map(([sec, sc]) => {
                const spct = sc.total ? Math.round((sc.earned / sc.total) * 100) : 0;
                return (
                  <div key={sec}>
                    <div className="flex justify-between text-xs font-semibold text-slate-800">
                      <span>{SECTION_LABELS[sec] ?? sec}</span>
                      <span>
                        {sc.earned} / {sc.total} ({spct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${spct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowReview(true)}
              className="rounded-xl bg-blue-700 py-3 text-xs font-bold text-white shadow-sm active:bg-blue-800"
            >
              View Answers
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="rounded-xl border border-blue-300 bg-blue-50 py-3 text-xs font-bold text-blue-900 active:bg-blue-100"
            >
              Retake Quiz
            </button>
            <button
              type="button"
              onClick={onExit}
              className="col-span-2 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 active:bg-slate-50"
            >
              Back to Quizzes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Full Answer Review Screen
  if (submitted && showReview) {
    return (
      <div className="flex h-full flex-col bg-slate-50">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5">
          <button
            type="button"
            onClick={() => setShowReview(false)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" /> Score
          </button>
          <span className="text-xs font-bold text-slate-900">Answers & Explanations</span>
          <button
            type="button"
            onClick={handleRetake}
            className="rounded-lg bg-blue-800 px-2.5 py-1 text-xs font-bold text-white"
          >
            Retake
          </button>
        </div>

        <div className="shell-scroll flex-1 space-y-3 overflow-auto p-3">
          {questions.map((q, idx) => {
            const userAns = answers[q.id];
            const isCorrect = userAns === q.correct_answer;
            const correctLabel =
              q.question_type === 'match'
                ? `${q.correct_answer.toUpperCase()} — ${q.match_pair?.right_text}`
                : q.question_type === 'true_false'
                  ? q.correct_answer.toUpperCase()
                  : `${q.correct_answer.toUpperCase()}) ${q.options?.[q.correct_answer] ?? ''}`;

            return (
              <div
                key={q.id}
                className={`rounded-xl border bg-white p-3 ${
                  isCorrect ? 'border-emerald-200' : 'border-rose-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-slate-500">
                    Q{idx + 1} • {SECTION_LABELS[q.question_type]} • {q.marks}M
                  </span>
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> +{q.marks}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-700">
                      <XCircle className="h-3.5 w-3.5" /> 0
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs font-semibold text-slate-900">{q.question_text}</p>
                {q.statements && (
                  <div className="mt-1.5 space-y-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700">
                    <div><strong>I:</strong> {q.statements.I}</div>
                    <div><strong>II:</strong> {q.statements.II}</div>
                  </div>
                )}

                <div className="mt-2 space-y-0.5 text-[11px]">
                  <div className={isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                    Your answer: <strong>{userAns ? userAns.toUpperCase() : 'Unanswered'}</strong>
                  </div>
                  <div className="text-emerald-800">
                    Correct: <strong>{correctLabel}</strong>
                  </div>
                </div>
                <p className="mt-1.5 rounded-lg bg-blue-50 p-2 text-[11px] text-blue-950">
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Active Quiz View
  const singleQ = currentStep.kind === 'single' ? currentStep.question : null;
  const isRevealedSingle = singleQ ? mode === 'practice' && Boolean(revealed[singleQ.id]) : false;
  const isMatchRevealed =
    currentStep.kind === 'match_block' &&
    mode === 'practice' &&
    Boolean(revealed[currentStep.blockId]);

  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);

  return (
    <div className="relative flex h-full flex-col bg-slate-50">
      {/* Top Quiz Bar */}
      <header className="border-b border-slate-200 bg-white px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit quiz"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-xs font-bold text-slate-900">{entry.title}</div>
            <div className="text-[10px] font-medium text-slate-500">
              {mode === 'exam' ? 'Exam Mode' : 'Practice Mode'} • {answeredCount}/{questions.length} answered
            </div>
          </div>

          {mode === 'exam' ? (
            <div
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${
                secondsLeft < 300
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {formatTime(secondsLeft)}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Question palette"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
            >
              <Grid2x2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Question Body */}
      <div className="shell-scroll flex-1 overflow-auto p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
              {currentStep.label}
            </span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              {currentStep.kind === 'match_block'
                ? `${currentStep.items.length} Marks`
                : `${singleQ!.marks} ${singleQ!.marks === 2 ? 'Marks' : 'Mark'}`}
            </span>
            {singleQ && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                {singleQ.difficulty}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setFlagged((p) => ({ ...p, [stepIndex]: !p[stepIndex] }))
              }
              aria-label="Flag question"
              className={`rounded-lg border p-1.5 ${
                flagged[stepIndex]
                  ? 'border-amber-400 bg-amber-100 text-amber-700'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
            {singleQ && (
              <button
                type="button"
                onClick={() => onToggleBookmark(singleQ.id)}
                aria-label="Bookmark question"
                className={`rounded-lg border p-1.5 ${
                  bookmarks.includes(singleQ.id)
                    ? 'border-blue-400 bg-blue-100 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
              </button>
            )}
            {mode === 'exam' && (
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open palette"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600"
              >
                <Grid2x2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Single Question (MCQ / Two-Statement / True-False) */}
        {singleQ && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-sm font-bold leading-snug text-slate-900">
                {singleQ.question_text}
              </p>

              {/* Two-Statement boxed cards */}
              {singleQ.question_type === 'two_statement' && singleQ.statements && (
                <div className="mt-3 space-y-2">
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs leading-relaxed text-slate-900">
                    <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                      Statement I
                    </span>
                    {singleQ.statements.I}
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs leading-relaxed text-slate-900">
                    <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider text-indigo-800">
                      Statement II
                    </span>
                    {singleQ.statements.II}
                  </div>
                </div>
              )}
            </div>

            {/* True / False big buttons */}
            {singleQ.question_type === 'true_false' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                {(['true', 'false'] as const).map((val) => {
                  const selected = answers[singleQ.id] === val;
                  const isCorrect = singleQ.correct_answer === val;
                  let cls = 'border-slate-200 bg-white text-slate-800';
                  if (isRevealedSingle) {
                    if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
                    else if (selected) cls = 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-200';
                  } else if (selected) {
                    cls = 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-200';
                  }
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => selectSingleAnswer(singleQ, val)}
                      className={`rounded-2xl border-2 py-5 text-sm font-extrabold uppercase tracking-wide shadow-xs transition-all active:scale-[0.98] ${cls}`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            )}

            {/* MCQ / Two-Statement option cards */}
            {(singleQ.question_type === 'mcq' || singleQ.question_type === 'two_statement') &&
              singleQ.options && (
                <div className="space-y-2">
                  {Object.entries(singleQ.options).map(([key, label]) => {
                    const selected = answers[singleQ.id] === key;
                    const isCorrect = singleQ.correct_answer === key;
                    let cls = 'border-slate-200 bg-white text-slate-900 active:bg-slate-50';
                    if (isRevealedSingle) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200';
                      else if (selected) cls = 'border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-200';
                    } else if (selected) {
                      cls = 'border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-200';
                    }
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectSingleAnswer(singleQ, key)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-xs font-medium leading-snug shadow-xs transition-all ${cls}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold uppercase ${
                            selected ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {key}
                        </span>
                        <span className="flex-1 pt-0.5">{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

            {/* Instant Feedback in Practice Mode */}
            {isRevealedSingle && (
              <div
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  answers[singleQ.id] === singleQ.correct_answer
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-rose-200 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="mb-1 flex items-center gap-1 font-bold">
                  {answers[singleQ.id] === singleQ.correct_answer ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Correct! (+{singleQ.marks}M)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-600" /> Correct answer:{' '}
                      <span className="uppercase">{singleQ.correct_answer}</span>
                    </>
                  )}
                </div>
                <p>{singleQ.explanation}</p>
              </div>
            )}
          </div>
        )}

        {/* Match the Following Block (5 or 10 pairs) */}
        {currentStep.kind === 'match_block' && (
          <div className="space-y-3">
            <MatchBlockCard
              items={currentStep.items}
              answers={answers}
              locked={isMatchRevealed}
              showFeedback={isMatchRevealed}
              onAssignPair={setMatchPair}
              onClearAll={() => clearMatchBlock(currentStep.items)}
            />
            {mode === 'practice' && !isMatchRevealed && (
              <button
                type="button"
                disabled={!isStepAnswered(currentStep)}
                onClick={() =>
                  setRevealed((p) => ({ ...p, [currentStep.blockId]: true }))
                }
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              >
                Check Matches
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation Controls */}
      <div className="safe-pb flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>

        {stepIndex < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white active:bg-blue-800"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm active:bg-emerald-700"
          >
            Submit Quiz ({answeredCount}/{questions.length})
          </button>
        )}

        {stepIndex < steps.length - 1 && (
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex h-10 items-center rounded-xl bg-emerald-50 px-3 text-xs font-bold text-emerald-700 border border-emerald-200"
          >
            Finish
          </button>
        )}
      </div>

      {/* Question Palette Drawer */}
      {paletteOpen && (
        <div className="absolute inset-0 z-40 flex items-end">
          <button
            type="button"
            aria-label="Close palette backdrop"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative z-10 w-full rounded-t-3xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-lg p-1 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 flex gap-3 text-[10px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Answered
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Flagged
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" /> Unanswered
              </span>
            </div>
            <div className="mt-3 grid max-h-60 grid-cols-5 gap-2 overflow-auto pb-2">
              {steps.map((s, idx) => {
                const done = isStepAnswered(s);
                const isFlag = Boolean(flagged[idx]);
                const cur = idx === stepIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setStepIndex(idx);
                      setPaletteOpen(false);
                    }}
                    className={`rounded-lg py-2 text-[11px] font-bold transition-all ${
                      cur ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                    } ${
                      isFlag
                        ? 'bg-amber-400 text-amber-950'
                        : done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
