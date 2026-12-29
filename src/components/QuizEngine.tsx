import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid2x2,
  Sparkles,
  Trophy,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  COA_DISTINCTION_PCT,
  type QuestionItem,
  type QuizAttempt,
  type QuizEntry,
} from '../types/coa';
import { getSubtopicShortTitle } from '../lib/theoryVisuals';
import {
  getTheoryBookVisuals,
  resolveSubtopicIdFromQuestion,
  type TheoryBookVisual,
} from '../lib/theoryBookVisuals';
import { clearQuizDraft, readQuizDraft, saveQuizDraft } from '../lib/storage';
import { MatchBlockCard } from './MatchBlockCard';
import { ShareScorecardBar } from './ShareScorecardBar';
import { VisualLightboxModal } from './VisualLightboxModal';

interface QuizEngineProps {
  entry: QuizEntry;
  questions: QuestionItem[];
  bookmarks: string[];
  initialReview?: boolean;
  savedAnswers?: Record<string, string>;
  studentName?: string | null;
  streakDays?: number;
  nextAction?: { label: string; onClick: () => void };
  onToggleBookmark: (questionId: string) => void;
  onComplete: (attempt: QuizAttempt) => void;
  onExit: () => void;
  registerBackHandler?: (fn: () => boolean) => void;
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
  studentName,
  streakDays = 0,
  nextAction,
  onToggleBookmark,
  onComplete,
  onExit,
  registerBackHandler,
}) => {
  const isTimedExam =
    entry.quiz_type === 'unit_exam' ||
    entry.quiz_type === 'pyq' ||
    entry.quiz_type === 'model_test';

  const initialDraft = useMemo(
    () => (initialReview || entry.quiz_id === 'MISTAKE-DRILL' ? null : readQuizDraft(entry.quiz_id)),
    [entry.quiz_id, initialReview],
  );
  const [stepIndex, setStepIndex] = useState(initialDraft?.stepIndex ?? 0);
  const [answers, setAnswers] = useState<Record<string, string>>(
    initialReview && savedAnswers ? savedAnswers : initialDraft?.answers ?? {},
  );
  const [flagged, setFlagged] = useState<Record<number, boolean>>(initialDraft?.flagged ?? {});
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(initialReview);
  const [showReview, setShowReview] = useState(initialReview);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [expandedVisualQ, setExpandedVisualQ] = useState<Record<string, boolean>>({});
  const [lightboxVisual, setLightboxVisual] = useState<TheoryBookVisual | null>(null);
  const [failedVisualIds, setFailedVisualIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(
    initialDraft && initialDraft.secondsLeft > 5 ? initialDraft.secondsLeft : entry.duration_minutes * 60,
  );
  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef<boolean>(initialReview);
  const answersRef = useRef<Record<string, string>>(answers);
  const flaggedRef = useRef<Record<number, boolean>>(flagged);
  const stepIndexRef = useRef<number>(stepIndex);
  const secondsLeftRef = useRef<number>(secondsLeft);
  const hasSavedDraftRef = useRef<boolean>(Boolean(initialDraft));
  const lastDraftSaveAtRef = useRef<number>(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  useEffect(() => {
    flaggedRef.current = flagged;
  }, [flagged]);
  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  // Immediate draft save on answer/flag/step changes (and clear when last answer is cleared)
  useEffect(() => {
    if (submitted || entry.quiz_id === 'MISTAKE-DRILL') return;
    if (Object.keys(answers).length === 0) {
      if (hasSavedDraftRef.current) {
        clearQuizDraft(entry.quiz_id);
        hasSavedDraftRef.current = false;
      }
      return;
    }
    saveQuizDraft({
      quizId: entry.quiz_id,
      answers,
      flagged,
      stepIndex,
      secondsLeft: secondsLeftRef.current,
      savedAt: new Date().toISOString(),
    });
    hasSavedDraftRef.current = true;
    lastDraftSaveAtRef.current = Date.now();
  }, [answers, flagged, stepIndex, submitted, entry.quiz_id]);

  // Throttle timer-only draft writes to every 15s + visibilitychange (hidden)
  useEffect(() => {
    if (submitted || entry.quiz_id === 'MISTAKE-DRILL') return;
    if (Object.keys(answersRef.current).length === 0) return;
    if (Date.now() - lastDraftSaveAtRef.current < 15000) return;
    saveQuizDraft({
      quizId: entry.quiz_id,
      answers: answersRef.current,
      flagged: flaggedRef.current,
      stepIndex: stepIndexRef.current,
      secondsLeft,
      savedAt: new Date().toISOString(),
    });
    hasSavedDraftRef.current = true;
    lastDraftSaveAtRef.current = Date.now();
  }, [secondsLeft, submitted, entry.quiz_id]);

  useEffect(() => {
    if (submitted || entry.quiz_id === 'MISTAKE-DRILL') return;
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      if (submittedRef.current || Object.keys(answersRef.current).length === 0) return;
      saveQuizDraft({
        quizId: entry.quiz_id,
        answers: answersRef.current,
        flagged: flaggedRef.current,
        stepIndex: stepIndexRef.current,
        secondsLeft: secondsLeftRef.current,
        savedAt: new Date().toISOString(),
      });
      hasSavedDraftRef.current = true;
      lastDraftSaveAtRef.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [submitted, entry.quiz_id]);

  const handleRetake = () => {
    clearQuizDraft(entry.quiz_id);
    hasSavedDraftRef.current = false;
    submittedRef.current = false;
    setAnswers({});
    setFlagged({});
    setStepIndex(0);
    setReviewFilter('all');
    setSubmitted(false);
    setShowReview(false);
    setLeaveModalOpen(false);
    setSubmitModalOpen(false);
    setSecondsLeft(entry.duration_minutes * 60);
    startedAtRef.current = Date.now();
  };

  // Wire Android hardware back button cleanly
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (lightboxVisual) {
        setLightboxVisual(null);
        return true;
      }
      if (submitModalOpen) {
        setSubmitModalOpen(false);
        return true;
      }
      if (paletteOpen) {
        setPaletteOpen(false);
        return true;
      }
      if (leaveModalOpen) {
        setLeaveModalOpen(false);
        return true;
      }
      if (submitted) {
        onExit();
        return true;
      }
      setLeaveModalOpen(true);
      return true;
    });
  }, [registerBackHandler, paletteOpen, leaveModalOpen, submitModalOpen, submitted, onExit, lightboxVisual]);

  // Group match items sharing a match_block_id into one Match step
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
        out.push({ kind: 'single', question: q, label: `Q${qCounter}` });
      }
    }
    return out;
  }, [questions]);

  const computeResult = (ansMap: Record<string, string> = answersRef.current): QuizAttempt => {
    let score = 0;
    const sectionScores: Record<string, { earned: number; total: number }> = {};
    const unitBreakdown: Record<string, { earned: number; total: number }> = {};
    const wrongIds: string[] = [];
    const wrongQuestionUnits: Record<string, string> = {};
    const correctIds: string[] = [];

    for (const q of questions) {
      const sec = q.question_type;
      if (!sectionScores[sec]) sectionScores[sec] = { earned: 0, total: 0 };
      sectionScores[sec].total += q.marks;

      if (!unitBreakdown[q.unit]) unitBreakdown[q.unit] = { earned: 0, total: 0 };
      unitBreakdown[q.unit].total += q.marks;

      const chosen = ansMap[q.id];
      if (chosen === q.correct_answer) {
        score += q.marks;
        sectionScores[sec].earned += q.marks;
        unitBreakdown[q.unit].earned += q.marks;
        correctIds.push(q.id);
      } else if (chosen) {
        // Only genuinely answered-wrong questions enter the Smart Revision Bank (not skipped items)
        wrongIds.push(q.id);
        wrongQuestionUnits[q.id] = q.unit;
      }
    }

    const passMark = entry.max_marks === 50 ? 20 : Math.ceil(entry.max_marks * 0.4);
    return {
      quiz_id: entry.quiz_id,
      title: entry.title,
      mode: isTimedExam ? 'exam' : 'practice',
      score,
      max_marks: entry.max_marks,
      passed: score >= passMark,
      attempted_at: new Date().toISOString(),
      duration_seconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      section_scores: sectionScores,
      answers: { ...ansMap },
      unit_breakdown: unitBreakdown,
      wrong_question_ids: wrongIds,
      wrong_question_units: wrongQuestionUnits,
      correct_question_ids: correctIds,
    };
  };

  const handleSubmit = () => {
    if (submittedRef.current || submitted) return;
    submittedRef.current = true;
    clearQuizDraft(entry.quiz_id);
    hasSavedDraftRef.current = false;
    setSubmitted(true);
    setPaletteOpen(false);
    setLeaveModalOpen(false);
    setSubmitModalOpen(false);
    onComplete(computeResult(answersRef.current));
  };

  // Countdown timer for timed exams
  useEffect(() => {
    if (!isTimedExam || submitted) return;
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
  }, [isTimedExam, submitted]);

  useEffect(() => {
    if (isTimedExam && secondsLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [secondsLeft, isTimedExam, submitted]);

  const safeStepIndex = Math.min(Math.max(0, stepIndex), Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  const isStepAnswered = (s: QuizStep): boolean =>
    s.kind === 'single'
      ? Boolean(answers[s.question.id])
      : s.items.every((q) => Boolean(answers[q.id]));

  // IMPORTANT: Never reveal correct answers or explanations while taking ANY quiz!
  const selectSingleAnswer = (q: QuestionItem, val: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [q.id]: val }));
  };

  const setMatchPair = (qid: string, rk: string | null) => {
    if (submitted) return;
    setAnswers((prev) => {
      const next = { ...prev };
      if (rk === null) delete next[qid];
      else next[qid] = rk;
      return next;
    });
  };

  const clearMatchBlock = (items: QuestionItem[]) => {
    if (submitted) return;
    setAnswers((prev) => {
      const next = { ...prev };
      items.forEach((q) => delete next[q.id]);
      return next;
    });
  };

  // 1. Score Summary (ONLY after Submit Quiz!)
  const summaryAttempt = useMemo(
    () => (submitted ? computeResult(answers) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [submitted, answers],
  );
  if (submitted && !showReview && summaryAttempt) {
    const attempt = summaryAttempt;
    const skippedCount = Math.max(0, questions.length - answeredCount);
    const passThreshold = entry.max_marks === 50 ? 20 : Math.ceil(entry.max_marks * 0.4);
    const distinctionThreshold = Math.ceil(entry.max_marks * (COA_DISTINCTION_PCT / 100));
    const isDistinction = attempt.score >= distinctionThreshold;
    const pct = attempt.max_marks ? Math.round((attempt.score / attempt.max_marks) * 100) : 0;

    return (
      <div className="flex h-full min-h-0 flex-col bg-slate-50">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-[#05166E] px-4 py-3 text-white">
          <h2 className="text-sm font-extrabold">Quiz Result</h2>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[44px] rounded-lg bg-white/15 px-3.5 text-xs font-bold text-white"
          >
            Done
          </button>
        </div>

        <div className="shell-scroll safe-pb min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-6">
          <div
            className={`rounded-3xl p-5 text-center text-white shadow-lg ${
              isDistinction
                ? 'bg-gradient-to-br from-emerald-700 via-teal-600 to-cyan-600'
                : attempt.passed
                  ? 'bg-gradient-to-br from-blue-800 to-indigo-700'
                  : 'bg-gradient-to-br from-amber-700 to-orange-700'
            }`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
              <Trophy className="h-6 w-6 text-amber-300" />
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">
              {isDistinction
                ? `DISTINCTION (≥ ${distinctionThreshold}/${attempt.max_marks})`
                : attempt.passed
                  ? `PASS (≥ ${passThreshold}/${attempt.max_marks})`
                  : `NEEDS REVISION (< ${passThreshold}/${attempt.max_marks})`}
            </div>
            <div className="mt-3 text-4xl font-extrabold">
              {attempt.score}
              <span className="text-xl font-semibold text-white/80"> / {attempt.max_marks}</span>
            </div>
            <p className="mt-1 text-xs text-white/90">
              {pct}% accuracy • {answeredCount}/{questions.length} answered
              {skippedCount > 0 ? ` • ${skippedCount} skipped` : ''} • {formatTime(attempt.duration_seconds)}
            </p>
            <p className="mt-2 rounded-xl bg-white/15 px-3 py-1.5 text-[11.5px] font-semibold text-white">
              {isDistinction
                ? 'Outstanding! You are Distinction-ready for TN DoTE Paper I.'
                : attempt.passed
                  ? `Great progress! Review wrong answers once to push into Distinction (${COA_DISTINCTION_PCT}%+).`
                  : 'Good warmup! Read the topic notes once, review mistakes & retake — your best score counts.'}
            </p>
          </div>

          <ShareScorecardBar
            payload={{
              kind: 'quiz',
              title: getSubtopicShortTitle(entry.quiz_id, entry.title),
              studentName,
              score: attempt.score,
              maxMarks: attempt.max_marks,
              correctCount: attempt.correct_question_ids?.length ?? 0,
              totalQuestions: questions.length,
              durationSeconds: attempt.duration_seconds,
              streakDays,
              dateIso: attempt.attempted_at,
              unitBreakdown: attempt.unit_breakdown,
            }}
          />

          {/* Section Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Section-Wise Breakdown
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
                        className="h-full rounded-full bg-blue-700"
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
              className="min-h-[44px] rounded-xl bg-[#05166E] py-3 text-xs font-bold text-white shadow-sm active:opacity-90"
            >
              View Answers
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="min-h-[44px] rounded-xl border border-blue-300 bg-blue-50 py-3 text-xs font-bold text-blue-900 active:bg-blue-100"
            >
              Retake Quiz
            </button>
            {nextAction && (
              <button
                type="button"
                onClick={nextAction.onClick}
                className="col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-3 text-xs font-extrabold text-white shadow-sm active:bg-emerald-800"
              >
                {nextAction.label} <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="col-span-2 min-h-[44px] rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 active:bg-slate-50"
            >
              Back to Quizzes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Full Answer Review Screen
  if (submitted && showReview) {
    const wrongCount = questions.filter((q) => answers[q.id] !== q.correct_answer).length;
    const displayedQuestions =
      reviewFilter === 'wrong'
        ? questions.map((q, idx) => ({ q, idx })).filter(({ q }) => answers[q.id] !== q.correct_answer)
        : questions.map((q, idx) => ({ q, idx }));

    return (
      <div className="flex h-full min-h-0 flex-col bg-slate-50">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-[#05166E] px-3 py-2.5 text-white">
          <button
            type="button"
            onClick={() => setShowReview(false)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-white/15 px-3 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Score
          </button>
          <span className="text-xs font-extrabold">Answers & Explanations</span>
          <button
            type="button"
            onClick={handleRetake}
            className="min-h-[44px] rounded-lg bg-amber-400 px-3 text-xs font-extrabold text-slate-950"
          >
            Retake
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <button
            type="button"
            onClick={() => setReviewFilter('all')}
            className={`min-h-[44px] rounded-full px-3.5 text-[11px] font-extrabold ${
              reviewFilter === 'all'
                ? 'bg-[#05166E] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            All ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('wrong')}
            className={`min-h-[44px] rounded-full px-3.5 text-[11px] font-extrabold ${
              reviewFilter === 'wrong'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            Missed / Wrong ({wrongCount})
          </button>
        </div>

        <div className="shell-scroll safe-pb min-h-0 flex-1 space-y-3 overflow-y-auto p-3 pb-6">
          {displayedQuestions.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs font-extrabold text-emerald-800">
              Perfect score! Zero wrong answers in this quiz.
            </div>
          ) : displayedQuestions.map(({ q, idx }) => {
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
                className={`rounded-2xl border bg-white p-3.5 shadow-xs ${
                  isCorrect ? 'border-emerald-200' : !userAns ? 'border-amber-200' : 'border-rose-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11.5px] font-bold uppercase text-slate-500">
                    Q{idx + 1} • {SECTION_LABELS[q.question_type]} • {q.marks}M
                  </span>
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[11.5px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" /> +{q.marks}
                    </span>
                  ) : !userAns ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11.5px] font-bold text-amber-900">
                      Skipped
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-[11.5px] font-bold text-rose-800">
                      <XCircle className="h-3.5 w-3.5" /> Wrong
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs font-bold text-slate-900">{q.question_text}</p>
                {q.statements && (
                  <div className="mt-1.5 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700">
                    <div><strong>I:</strong> {q.statements.I}</div>
                    <div><strong>II:</strong> {q.statements.II}</div>
                  </div>
                )}

                <div className="mt-2 space-y-0.5 text-xs leading-relaxed">
                  <div
                    className={
                      isCorrect
                        ? 'text-emerald-700'
                        : !userAns
                          ? 'text-amber-800'
                          : 'text-rose-700'
                    }
                  >
                    Your answer: <strong>{userAns ? userAns.toUpperCase() : 'Unanswered'}</strong>
                  </div>
                  <div className="text-emerald-800">
                    Correct: <strong>{correctLabel}</strong>
                  </div>
                </div>
                <p className="mt-2 rounded-xl bg-blue-50 p-2.5 text-[11.5px] leading-relaxed text-blue-950">
                  {q.explanation}
                </p>

                {/* POST-SUBMIT ONLY: Visual Concept Refresh (never shown during active quiz!) */}
                {(() => {
                  const stId = resolveSubtopicIdFromQuestion(q.subtopic, q.quiz_id);
                  const vis = getTheoryBookVisuals(stId).find((v) => !failedVisualIds[v.id]);
                  if (!vis) return null;
                  const isOpen =
                    expandedVisualQ[q.id] !== undefined ? expandedVisualQ[q.id] : !isCorrect;
                  return (
                    <div className="mt-2 overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/40">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setExpandedVisualQ((prev) => ({ ...prev, [q.id]: !isOpen }))
                        }
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#05166E]">
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                          Visual Concept Refresh · {vis.title}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-indigo-700 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-indigo-100 bg-white p-2">
                          <button
                            type="button"
                            onClick={() => setLightboxVisual(vis)}
                            aria-label={`Zoom ${vis.title}`}
                            className="relative block w-full overflow-hidden rounded-lg"
                          >
                            <img
                              src={vis.src}
                              alt={vis.title}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedVisualIds((prev) => ({ ...prev, [vis.id]: true }))
                              }
                              className="mx-auto block max-h-44 w-full rounded-lg object-contain"
                            />
                            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-[#05166E]/88 px-2 py-0.5 text-[11px] font-extrabold text-white">
                              <ZoomIn className="h-3 w-3 text-amber-300" /> Zoom
                            </span>
                          </button>
                          <p className="mt-1.5 text-[11.5px] font-medium leading-snug text-slate-600">
                            {vis.caption}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>

        <VisualLightboxModal
          visual={lightboxVisual}
          onClose={() => setLightboxVisual(null)}
        />
      </div>
    );
  }

  // 3. Active Quiz View (NO answer reveals mid-quiz!)
  if (!currentStep) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
        <p className="text-sm font-bold text-slate-800">No questions available for this quiz.</p>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] rounded-xl bg-[#05166E] px-5 text-xs font-extrabold text-white"
        >
          Back to Quizzes
        </button>
      </div>
    );
  }
  const singleQ = currentStep.kind === 'single' ? currentStep.question : null;
  const progressPct = Math.round(((safeStepIndex + 1) / steps.length) * 100);

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-slate-50">
      <header className="shrink-0 border-b border-blue-950/20 bg-[#05166E] px-4 py-3 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            aria-label="Leave quiz"
            className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="text-[15.5px] font-bold leading-snug tracking-tight">
              {getSubtopicShortTitle(entry.quiz_id, entry.title)}
            </div>
            <div className="tabular-nums mt-0.5 text-[12px] font-semibold text-blue-100">
              {answeredCount} of {questions.length} answered • Submit to view answers
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isTimedExam && (
              <div
                className={`tabular-nums inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                  secondsLeft < 300
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/15 text-white ring-1 ring-white/20'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTime(secondsLeft)}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Question palette"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
            >
              <Grid2x2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-amber-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <div className="shell-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 pt-4">
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold text-[#05166E]">
              {currentStep.label}
            </span>
            <span className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              {currentStep.kind === 'match_block'
                ? `${currentStep.items.length} Marks`
                : `${singleQ!.marks} ${singleQ!.marks === 2 ? 'Marks' : 'Mark'}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Flag question"
                onClick={() => setFlagged((p) => ({ ...p, [safeStepIndex]: !p[safeStepIndex] }))}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                  flagged[safeStepIndex]
                    ? 'border-amber-400 bg-amber-100 text-amber-700'
                    : 'border-slate-200 bg-white text-slate-500 active:bg-slate-50'
                }`}
              >
                <Flag className="h-4 w-4" />
              </button>
              {singleQ && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(singleQ.id)}
                  aria-label="Bookmark question"
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                    bookmarks.includes(singleQ.id)
                      ? 'border-blue-400 bg-blue-100 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-500 active:bg-slate-50'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              )}
          </div>
        </div>

        {singleQ && (
          <div className="space-y-5 pb-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(5,22,110,0.06)] sm:p-6">
              <p className="text-[clamp(1.0625rem,4.4vw,1.25rem)] font-bold leading-relaxed text-[#0F172A]">
                {singleQ.question_text}
              </p>

              {singleQ.question_type === 'two_statement' && singleQ.statements && (
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-[15px] leading-relaxed text-slate-900">
                    <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-blue-900">
                      Statement I
                    </span>
                    {singleQ.statements.I}
                  </div>
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-[15px] leading-relaxed text-slate-900">
                    <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
                      Statement II
                    </span>
                    {singleQ.statements.II}
                  </div>
                </div>
              )}
            </div>

            {singleQ.question_type === 'true_false' && (
              <div className="grid grid-cols-2 gap-3.5">
                {(['true', 'false'] as const).map((val) => {
                  const selected = answers[singleQ.id] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => selectSingleAnswer(singleQ, val)}
                      className={`rounded-2xl border-2 py-7 text-lg font-extrabold uppercase tracking-wide shadow-xs transition-all active:scale-[0.98] ${
                        selected
                          ? 'border-[#05166E] bg-indigo-50 text-[#05166E] ring-2 ring-indigo-200'
                          : 'border-slate-200 bg-white text-slate-800 active:bg-slate-50'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            )}

            {(singleQ.question_type === 'mcq' || singleQ.question_type === 'two_statement') &&
              singleQ.options && (
                <div className="space-y-3">
                  {Object.entries(singleQ.options).map(([key, label]) => {
                    const selected = answers[singleQ.id] === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectSingleAnswer(singleQ, key)}
                        className={`tap-press flex min-h-[54px] w-full items-start gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left text-[15.5px] font-semibold leading-snug shadow-xs ${
                          selected
                            ? 'border-[#05166E] bg-indigo-50 text-blue-950 ring-2 ring-indigo-200'
                            : 'border-slate-200 bg-white text-slate-900 active:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold uppercase transition-colors ${
                            selected ? 'bg-[#05166E] text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {key}
                        </span>
                        <span className="flex-1">{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
          </div>
        )}

        {currentStep.kind === 'match_block' && (
          <MatchBlockCard
            items={currentStep.items}
            answers={answers}
            locked={false}
            showFeedback={false}
            onAssignPair={setMatchPair}
            onClearAll={() => clearMatchBlock(currentStep.items)}
          />
        )}
      </div>

      {/* Bottom Controls */}
      <div className="safe-pb flex shrink-0 items-center justify-between gap-2.5 border-t border-slate-200 bg-white px-4 py-3">
        <button
          type="button"
          disabled={safeStepIndex === 0}
          onClick={() => setStepIndex(Math.max(0, safeStepIndex - 1))}
          className="inline-flex h-12 items-center gap-1 rounded-2xl border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-700 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>

        {safeStepIndex < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setStepIndex(Math.min(steps.length - 1, safeStepIndex + 1))}
            className="inline-flex h-12 flex-1 items-center justify-center gap-1 rounded-2xl bg-[#05166E] px-4 text-sm font-bold text-white shadow-sm active:opacity-90"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-emerald-700 px-4 text-sm font-bold text-white shadow-sm active:bg-emerald-800"
          >
            Submit Quiz ({answeredCount}/{questions.length})
          </button>
        )}

        {safeStepIndex < steps.length - 1 && (
          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="inline-flex h-12 items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-800"
          >
            Submit
          </button>
        )}
      </div>

      {/* Submit Confirmation Modal */}
      {submitModalOpen && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSubmitModalOpen(false);
          }}
        >
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">Submit quiz?</h3>
            <p className="mt-1 text-xs text-slate-600">
              Once submitted, your score is saved and explanations will be revealed.
            </p>
            <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 p-2 ring-1 ring-emerald-200/80">
                <div className="tabular-nums text-sm font-black text-emerald-800">{answeredCount}</div>
                <div className="text-[11px] font-bold text-emerald-900">Answered</div>
              </div>
              <div className="rounded-xl bg-amber-50 p-2 ring-1 ring-amber-200/80">
                <div className="tabular-nums text-sm font-black text-amber-800">
                  {Object.values(flagged).filter(Boolean).length}
                </div>
                <div className="text-[11px] font-bold text-amber-900">Flagged</div>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 ring-1 ring-slate-200">
                <div className="tabular-nums text-sm font-black text-slate-700">
                  {Math.max(0, questions.length - answeredCount)}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Skipped</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-[44px] rounded-xl bg-emerald-700 py-2.5 text-xs font-extrabold text-white active:bg-emerald-800"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Quiz Confirmation Modal */}
      {leaveModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-5">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">Leave quiz?</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Your current attempt ({answeredCount}/{questions.length} answered) won&apos;t be saved until you tap Submit.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => {
                  clearQuizDraft(entry.quiz_id);
                  hasSavedDraftRef.current = false;
                  onExit();
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Palette Drawer */}
      {paletteOpen && (
        <div className="absolute inset-0 z-40 flex items-end">
          <button
            type="button"
            aria-label="Close palette backdrop"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="safe-pb relative z-10 w-full rounded-t-3xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
              <button
                type="button"
                aria-label="Close question palette"
                onClick={() => setPaletteOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 flex gap-3 text-[11.5px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Answered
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
                const cur = idx === safeStepIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setStepIndex(idx);
                      setPaletteOpen(false);
                    }}
                    className={`min-h-[44px] rounded-lg py-2 text-[11px] font-bold transition-all ${
                      cur ? 'ring-2 ring-blue-700 ring-offset-1' : ''
                    } ${
                      isFlag
                        ? 'bg-amber-400 text-amber-950'
                        : done
                          ? 'bg-emerald-700 text-white'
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
