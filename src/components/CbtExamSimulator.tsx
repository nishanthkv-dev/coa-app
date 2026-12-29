import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Grid2x2,
  Loader2,
  Lock,
  MonitorCheck,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trophy,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type {
  BankManifest,
  QuestionItem,
  QuestionType,
  QuizAttempt,
  StoredProgress,
} from '../types/coa';
import {
  CBT_DURATION_MINUTES,
  CBT_DURATION_SECONDS,
  CBT_MOCK_PRESETS,
  CBT_PASS_MARKS,
  CBT_SECTION_META,
  CBT_SECTION_ORDER,
  CBT_TOTAL_ITEMS,
  CBT_TOTAL_MARKS,
  buildCbtPaper,
  computeCbtAttempt,
  getCbtVerdict,
  getUnitDisplayLabel,
  isCbtMockUnlocked,
  type CbtMockPreset,
  type CbtPaper,
} from '../lib/cbtPaperBuilder';
import {
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveCompletePassPrice,
  isPdfUnlocked,
  subscribeCoaPricing,
} from '../lib/phonepeService';
import { clearQuizDraft, readQuizDraft, saveQuizDraft } from '../lib/storage';
import {
  getTheoryBookVisuals,
  resolveSubtopicIdFromQuestion,
  type TheoryBookVisual,
} from '../lib/theoryBookVisuals';
import { MatchBlockCard } from './MatchBlockCard';
import { ShareScorecardBar } from './ShareScorecardBar';
import { VisualLightboxModal } from './VisualLightboxModal';

export interface CbtExamSimulatorProps {
  manifest: BankManifest;
  progress: StoredProgress;
  /** Optional direct mock launch when entering from Home/Quizzes */
  initialMockNumber?: number | null;
  onComplete: (attempt: QuizAttempt) => void;
  onRequestUnlock: () => void;
  onOpenTheoryBookPage?: (page: number) => void;
  onExit: () => void;
  registerBackHandler?: (fn: () => boolean) => void | (() => void);
}

type SimulatorPhase = 'lobby' | 'loading' | 'exam' | 'scorecard' | 'review';

type CbtStep =
  | {
      kind: 'single';
      section: QuestionType;
      question: QuestionItem;
      label: string;
      shortNum: string;
    }
  | {
      kind: 'match_block';
      section: 'match';
      blockId: string;
      items: QuestionItem[];
      label: string;
      shortNum: string;
    };

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CbtExamSimulator: React.FC<CbtExamSimulatorProps> = ({
  manifest,
  progress,
  initialMockNumber = null,
  onComplete,
  onRequestUnlock,
  onOpenTheoryBookPage,
  onExit,
  registerBackHandler,
}) => {
  const [phase, setPhase] = useState<SimulatorPhase>('lobby');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paper, setPaper] = useState<CbtPaper | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedSteps, setMarkedSteps] = useState<Record<number, boolean>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(CBT_DURATION_SECONDS);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [resumeBanner, setResumeBanner] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [expandedVisualQ, setExpandedVisualQ] = useState<Record<string, boolean>>({});
  const [failedVisualIds, setFailedVisualIds] = useState<Record<string, boolean>>({});
  const [lightboxVisual, setLightboxVisual] = useState<TheoryBookVisual | null>(null);
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());

  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef<boolean>(false);
  const answersRef = useRef<Record<string, string>>({});
  const markedStepsRef = useRef<Record<number, boolean>>({});
  const stepIndexRef = useRef<number>(0);
  const secondsLeftRef = useRef<number>(CBT_DURATION_SECONDS);
  const hasSavedDraftRef = useRef<boolean>(false);
  const lastDraftSaveAtRef = useRef<number>(0);
  const initialLaunchedRef = useRef<boolean>(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  useEffect(() => {
    markedStepsRef.current = markedSteps;
  }, [markedSteps]);
  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  // Build ordered navigation steps (Sections I, II, III as 10-pair Match block, IV)
  const steps = useMemo<CbtStep[]>(() => {
    if (!paper) return [];
    const out: CbtStep[] = [];
    const matchItems = paper.questions.filter((q) => q.question_type === 'match');

    for (const q of paper.questions) {
      if (q.question_type === 'mcq') {
        const num = q.question_number ?? out.length + 1;
        out.push({
          kind: 'single',
          section: 'mcq',
          question: q,
          label: `Q${num}`,
          shortNum: `${num}`,
        });
      }
    }

    for (const q of paper.questions) {
      if (q.question_type === 'two_statement') {
        const num = q.question_number ?? out.length + 1;
        out.push({
          kind: 'single',
          section: 'two_statement',
          question: q,
          label: `Q${num}`,
          shortNum: `${num}`,
        });
      }
    }

    if (matchItems.length > 0) {
      out.push({
        kind: 'match_block',
        section: 'match',
        blockId: paper.matchBlockId,
        items: matchItems,
        label: 'Match (Q21–30)',
        shortNum: '21–30',
      });
    }

    for (const q of paper.questions) {
      if (q.question_type === 'true_false') {
        const num = q.question_number ?? out.length + 1;
        out.push({
          kind: 'single',
          section: 'true_false',
          question: q,
          label: `Q${num}`,
          shortNum: `${num}`,
        });
      }
    }

    return out;
  }, [paper]);

  const safeStepIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIndex];

  const answeredQuestionCount = useMemo(() => {
    if (!paper) return 0;
    return paper.questions.filter((q) => Boolean(answers[q.id])).length;
  }, [paper, answers]);

  const markedStepCount = useMemo(
    () => Object.values(markedSteps).filter(Boolean).length,
    [markedSteps],
  );

  const isStepAnswered = useCallback(
    (step: CbtStep): boolean => {
      if (step.kind === 'single') return Boolean(answers[step.question.id]);
      return step.items.every((item) => Boolean(answers[item.id]));
    },
    [answers],
  );

  const sectionProgress = useMemo(() => {
    const out: Record<QuestionType, { answered: number; total: number; firstStepIdx: number }> = {
      mcq: { answered: 0, total: 0, firstStepIdx: 0 },
      two_statement: { answered: 0, total: 0, firstStepIdx: 0 },
      match: { answered: 0, total: 0, firstStepIdx: 0 },
      true_false: { answered: 0, total: 0, firstStepIdx: 0 },
    };
    const seenFirst = new Set<QuestionType>();
    steps.forEach((st, idx) => {
      if (!seenFirst.has(st.section)) {
        seenFirst.add(st.section);
        out[st.section].firstStepIdx = idx;
      }
    });
    if (paper) {
      for (const q of paper.questions) {
        out[q.question_type].total += 1;
        if (answers[q.id]) out[q.question_type].answered += 1;
      }
    }
    return out;
  }, [paper, steps, answers]);

  const launchMock = useCallback(
    async (preset: CbtMockPreset, forceFresh = false) => {
      if (!isCbtMockUnlocked(preset.mockNumber, progress.unlockedModules)) {
        onRequestUnlock();
        return;
      }
      setLoadError(null);
      setPhase('loading');
      setResumeBanner(null);

      try {
        const built = await buildCbtPaper(manifest, preset.mockNumber, {
          isRandomized: preset.isRandomized,
          seed: preset.isRandomized ? undefined : preset.seed,
          title: preset.title,
          quizId: preset.quizId,
        });

        const draft =
          !forceFresh && !built.isRandomized ? readQuizDraft(built.quizId) : null;

        submittedRef.current = false;
        setPaper(built);
        setAttempt(null);
        setPaletteOpen(false);
        setLeaveModalOpen(false);
        setSubmitModalOpen(false);
        setReviewFilter('all');
        setExpandedVisualQ({});
        setLightboxVisual(null);

        if (draft && draft.secondsLeft > 10 && Object.keys(draft.answers).length > 0) {
          setAnswers(draft.answers);
          answersRef.current = draft.answers;
          setMarkedSteps(draft.flagged ?? {});
          setStepIndex(draft.stepIndex ?? 0);
          setSecondsLeft(Math.min(CBT_DURATION_SECONDS, draft.secondsLeft));
          hasSavedDraftRef.current = true;
          lastDraftSaveAtRef.current = Date.now();
          startedAtRef.current = Date.now() - (CBT_DURATION_SECONDS - draft.secondsLeft) * 1000;
          setResumeBanner(
            `Resumed your saved draft (${Object.keys(draft.answers).length}/${built.questions.length} answered).`,
          );
        } else {
          if (draft) clearQuizDraft(built.quizId);
          hasSavedDraftRef.current = false;
          setAnswers({});
          answersRef.current = {};
          setMarkedSteps({});
          setStepIndex(0);
          setSecondsLeft(CBT_DURATION_SECONDS);
          startedAtRef.current = Date.now();
        }

        setPhase('exam');
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to build CBT exam paper.');
        setPhase('lobby');
      }
    },
    [manifest, progress.unlockedModules, onRequestUnlock],
  );

  // Optional direct launch when opened straight from Home/Quizzes CTA
  useEffect(() => {
    if (initialLaunchedRef.current || !initialMockNumber) return;
    const preset = CBT_MOCK_PRESETS.find((p) => p.mockNumber === initialMockNumber);
    if (preset && isCbtMockUnlocked(preset.mockNumber, progress.unlockedModules)) {
      initialLaunchedRef.current = true;
      void launchMock(preset);
    }
  }, [initialMockNumber, progress.unlockedModules, launchMock]);

  // Immediate draft save on answer/flag/step changes (and clear when last answer is cleared)
  useEffect(() => {
    if (phase !== 'exam' || !paper || paper.isRandomized) return;
    if (Object.keys(answers).length === 0) {
      if (hasSavedDraftRef.current) {
        clearQuizDraft(paper.quizId);
        hasSavedDraftRef.current = false;
      }
      return;
    }
    saveQuizDraft({
      quizId: paper.quizId,
      answers,
      flagged: markedSteps,
      stepIndex: safeStepIndex,
      secondsLeft: secondsLeftRef.current,
      savedAt: new Date().toISOString(),
    });
    hasSavedDraftRef.current = true;
    lastDraftSaveAtRef.current = Date.now();
  }, [phase, paper, answers, markedSteps, safeStepIndex]);

  // Throttle timer-only draft writes to every 15s + visibilitychange (hidden)
  useEffect(() => {
    if (phase !== 'exam' || !paper || paper.isRandomized) return;
    if (Object.keys(answersRef.current).length === 0) return;
    if (Date.now() - lastDraftSaveAtRef.current < 15000) return;
    saveQuizDraft({
      quizId: paper.quizId,
      answers: answersRef.current,
      flagged: markedStepsRef.current,
      stepIndex: stepIndexRef.current,
      secondsLeft,
      savedAt: new Date().toISOString(),
    });
    hasSavedDraftRef.current = true;
    lastDraftSaveAtRef.current = Date.now();
  }, [phase, paper, secondsLeft]);

  useEffect(() => {
    if (phase !== 'exam' || !paper || paper.isRandomized) return;
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      if (submittedRef.current || Object.keys(answersRef.current).length === 0) return;
      saveQuizDraft({
        quizId: paper.quizId,
        answers: answersRef.current,
        flagged: markedStepsRef.current,
        stepIndex: stepIndexRef.current,
        secondsLeft: secondsLeftRef.current,
        savedAt: new Date().toISOString(),
      });
      hasSavedDraftRef.current = true;
      lastDraftSaveAtRef.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [phase, paper]);

  const finalizeSubmit = useCallback(() => {
    if (!paper || submittedRef.current) return;
    submittedRef.current = true;
    if (!paper.isRandomized) clearQuizDraft(paper.quizId);
    hasSavedDraftRef.current = false;
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    const result = computeCbtAttempt(paper, answersRef.current, elapsedSeconds);
    setAttempt(result);
    setPaletteOpen(false);
    setLeaveModalOpen(false);
    setSubmitModalOpen(false);
    setPhase('scorecard');
    onComplete(result);
  }, [paper, onComplete]);

  // Live countdown timer — auto-submits cleanly at 00:00
  useEffect(() => {
    if (phase !== 'exam' || !paper) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, paper]);

  useEffect(() => {
    if (phase === 'exam' && secondsLeft === 0 && !submittedRef.current) {
      finalizeSubmit();
    }
  }, [phase, secondsLeft, finalizeSubmit]);

  // Android Back Button handler (peels back one modal / view cleanly)
  useEffect(() => {
    if (!registerBackHandler) return;
    const unregister = registerBackHandler(() => {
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
      if (phase === 'exam') {
        setLeaveModalOpen(true);
        return true;
      }
      if (phase === 'review') {
        setPhase('scorecard');
        return true;
      }
      if (phase === 'scorecard') {
        setPhase('lobby');
        return true;
      }
      onExit();
      return true;
    });
    return () => {
      if (typeof unregister === 'function') unregister();
    };
  }, [
    registerBackHandler,
    lightboxVisual,
    submitModalOpen,
    paletteOpen,
    leaveModalOpen,
    phase,
    onExit,
  ]);

  const setSingleAnswer = (questionId: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  };

  const setMatchPair = (questionId: string, rightKey: string | null) => {
    setAnswers((prev) => {
      const next = { ...prev };
      if (rightKey === null) delete next[questionId];
      else next[questionId] = rightKey;
      return next;
    });
  };

  const clearMatchBlock = (items: QuestionItem[]) => {
    setAnswers((prev) => {
      const next = { ...prev };
      for (const item of items) delete next[item.id];
      return next;
    });
  };

  const timerToneClass =
    secondsLeft < 120
      ? 'bg-rose-600 text-white ring-2 ring-rose-200 shadow-sm animate-pulse'
      : secondsLeft < 600
        ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200 shadow-xs'
        : 'bg-white/18 text-white ring-1 ring-white/30';

  const completePriceInfo = getEffectiveCompletePassPrice(progress.unlockedModules, pricing);
  const catalog = getDynamicModuleCatalog(pricing);
  const theoryBookUnlocked = isPdfUnlocked('theory', progress.unlockedModules);

  // ---------------- PHASE 1: LOADING ----------------
  if (phase === 'loading') {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-3 bg-[#f6f8fc] p-6 text-center">
        <Loader2 className="h-9 w-9 animate-spin text-[#05166E]" />
        <div className="text-sm font-extrabold text-[#05166E]">
          Preparing Your 50-Mark Paper-I CBT…
        </div>
        <p className="max-w-xs text-xs font-medium text-slate-600">
          Balancing 40 questions across Units 1–7 from the verified 2,030-question bank.
        </p>
      </div>
    );
  }

  // ---------------- PHASE 2: LOBBY ----------------
  if (phase === 'lobby') {
    const lockedLabel = PLAY_STORE_READER_MODE
      ? 'Included with Account Access'
      : completePriceInfo.isUpgrade
        ? `Upgrade Complete Pass — ₹${completePriceInfo.price}`
        : `Unlock All Mocks — from ₹${catalog.quiz.priceInr}`;

    return (
      <div className="flex h-full min-h-0 flex-col bg-[#f6f8fc]">
        <header className="safe-pt shrink-0 bg-[#05166E] text-white shadow-sm">
          <div className="flex items-center gap-2.5 px-4 py-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Back from CBT Simulator"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="text-[15.5px] font-extrabold leading-tight">
                DoTE Paper-I CBT Simulator
              </div>
              <div className="text-[11.5px] font-medium text-blue-200">
                {CBT_DURATION_MINUTES} Minutes · {CBT_TOTAL_MARKS} Marks · {CBT_TOTAL_ITEMS} Items
              </div>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/35">
              <MonitorCheck className="h-5 w-5" />
            </span>
          </div>
        </header>

        <div className="shell-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom,0px))] pt-4">
          {/* Exam Blueprint Hero Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-4 text-white shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-200 ring-1 ring-amber-300/35">
                <ShieldCheck className="h-3.5 w-3.5" /> Authentic Exam Pattern
              </span>
              <span className="tabular-nums text-[11.5px] font-bold text-blue-100">
                Pass: {CBT_PASS_MARKS}/{CBT_TOTAL_MARKS}
              </span>
            </div>

            <h2 className="mt-2.5 text-[18px] font-extrabold leading-snug">
              Full Timed Mock Exam Console
            </h2>
            <p className="mt-1 text-[12px] font-medium leading-relaxed text-blue-100">
              Practice under real 60-minute exam pressure with a live countdown timer, Mark for Review flags, and a color-coded Question Palette.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {CBT_SECTION_ORDER.map((secKey) => {
                const meta = CBT_SECTION_META[secKey];
                return (
                  <div
                    key={secKey}
                    className="rounded-2xl bg-white/12 px-3 py-2 ring-1 ring-white/10"
                  >
                    <div className="text-[11px] font-extrabold uppercase tracking-wide text-amber-200">
                      Sec {meta.roman} · {meta.shortLabel}
                    </div>
                    <div className="tabular-nums mt-0.5 text-[12.5px] font-bold text-white">
                      {meta.itemCount} Qs × {meta.marksEach}M = {meta.totalMarks}M
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[11.5px] font-semibold text-blue-50">
              Strict Exam Mode: Answers, explanations &amp; visual flowcharts stay hidden until final submission.
            </div>
          </div>

          {loadError && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Mock Exam Cards */}
          <div className="space-y-3">
            {CBT_MOCK_PRESETS.map((preset) => {
              const unlocked = isCbtMockUnlocked(preset.mockNumber, progress.unlockedModules);
              const best = progress.bestScores[preset.quizId];
              const savedDraft = !preset.isRandomized ? readQuizDraft(preset.quizId) : null;
              const hasDraft = Boolean(
                unlocked && savedDraft && savedDraft.secondsLeft > 10 && Object.keys(savedDraft.answers).length > 0,
              );
              const bestVerdict = best ? getCbtVerdict(best.score, best.maxMarks) : null;

              return (
                <div
                  key={preset.quizId}
                  className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                    preset.isFree
                      ? 'border-emerald-300 bg-white ring-1 ring-emerald-100'
                      : unlocked
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-200 bg-slate-50/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                            preset.isFree
                              ? 'bg-emerald-100 text-emerald-800'
                              : preset.isRandomized
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {preset.badge}
                        </span>
                        {!unlocked && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold uppercase text-amber-900">
                            <Lock className="h-3 w-3" /> Locked
                          </span>
                        )}
                        {hasDraft && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                            Draft Saved
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-[15px] font-extrabold leading-snug text-slate-900">
                        {preset.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] font-medium leading-snug text-slate-600">
                        {preset.subtitle}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] font-semibold text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> 60 Min
                        </span>
                        <span>• {CBT_TOTAL_ITEMS} Items</span>
                        <span>• {CBT_TOTAL_MARKS} Marks</span>
                      </div>

                      {best && bestVerdict && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 ring-1 ring-emerald-200">
                            <Trophy className="h-3 w-3 text-amber-500" />
                            Best: {best.score}/{best.maxMarks}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {bestVerdict.badgeLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    {unlocked ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void launchMock(preset, false)}
                          className={`tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white shadow-xs ${
                            preset.isFree
                              ? 'bg-emerald-700 active:bg-emerald-800'
                              : 'bg-[#05166E] active:opacity-90'
                          }`}
                        >
                          {preset.isRandomized ? (
                            <Shuffle className="h-4 w-4" />
                          ) : (
                            <MonitorCheck className="h-4 w-4" />
                          )}
                          {hasDraft
                            ? 'Resume Saved CBT'
                            : preset.isFree
                              ? 'Start Free 60-Min CBT'
                              : preset.isRandomized
                                ? 'Generate Random CBT'
                                : 'Start 60-Min CBT'}
                        </button>
                        {hasDraft && (
                          <button
                            type="button"
                            onClick={() => void launchMock(preset, true)}
                            aria-label="Restart mock fresh"
                            className="tap-press inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                      </>
                    ) : PLAY_STORE_READER_MODE ? (
                      <div className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-4 text-xs font-bold text-slate-700">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        Included with Account Access
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onRequestUnlock}
                        className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#05166E] to-indigo-700 px-4 text-xs font-extrabold text-white shadow-xs"
                      >
                        <Lock className="h-3.5 w-3.5 text-amber-300" />
                        {lockedLabel}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-[11.5px] font-medium leading-relaxed text-indigo-950">
            <strong className="font-extrabold text-[#05166E]">Smart Revision Integration:</strong>{' '}
            Every missed question from your completed CBT is saved automatically into your Smart Revision Bank so you can master weak concepts before exam day.
          </div>
        </div>
      </div>
    );
  }

  // ---------------- PHASE 3: POST-SUBMIT READINESS SCORECARD ----------------
  if (phase === 'scorecard' && attempt && paper) {
    const pct = attempt.max_marks > 0 ? Math.round((attempt.score / attempt.max_marks) * 100) : 0;
    const verdict = getCbtVerdict(attempt.score, attempt.max_marks);
    const correctCount = attempt.correct_question_ids?.length ?? 0;
    const wrongCount = attempt.wrong_question_ids?.length ?? 0;
    const skippedCount = Math.max(0, paper.questions.length - correctCount - wrongCount);
    const unitEntries = Object.entries(attempt.unit_breakdown ?? {}).sort(([a], [b]) =>
      a.localeCompare(b),
    );

    return (
      <div className="flex h-full min-h-0 flex-col bg-[#f6f8fc]">
        <header className="safe-pt shrink-0 bg-[#05166E] text-white shadow-sm">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              aria-label="Back to CBT Lobby"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <div className="text-[15px] font-extrabold leading-tight">
                Readiness Scorecard
              </div>
              <div className="truncate text-[11.5px] font-medium text-blue-200">
                {paper.title}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPhase('review')}
              className="tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 text-[11.5px] font-extrabold text-slate-950"
            >
              <Eye className="h-3.5 w-3.5" /> Review
            </button>
          </div>
        </header>

        <div className="shell-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom,0px))] pt-4">
          {/* Verdict Hero */}
          <div className={`rounded-3xl border-2 bg-white p-5 text-center shadow-sm ${verdict.cardBorderClass}`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E]">
              {verdict.tier === 'distinction' ? (
                <Trophy className="h-8 w-8 text-amber-500" />
              ) : (
                <Award className="h-8 w-8 text-[#05166E]" />
              )}
            </div>

            <div className="mt-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold ${verdict.badgeClass}`}
              >
                {verdict.badgeLabel}
              </span>
            </div>

            <div className="tabular-nums mt-3 text-[36px] font-black leading-none text-slate-900">
              {attempt.score}
              <span className="text-[20px] font-bold text-slate-500"> / {attempt.max_marks}</span>
            </div>
            <div className="mt-1 text-xs font-bold text-slate-600">
              {pct}% Overall · Time Taken: {formatClock(attempt.duration_seconds)} / {CBT_DURATION_MINUTES}:00
            </div>

            <p className="mt-3 text-[12.5px] font-medium leading-relaxed text-slate-700">
              {verdict.message}
            </p>

            {/* 4-Tier Verdict Readiness Scale */}
            <div className="mt-3.5 grid grid-cols-2 gap-1.5 text-left min-[360px]:grid-cols-4">
              {(
                [
                  { tier: 'distinction', label: 'Distinction', range: '75%+', active: 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500' },
                  { tier: 'first_class', label: 'First Class', range: '60%+', active: 'bg-indigo-100 text-[#05166E] ring-2 ring-[#05166E]' },
                  { tier: 'pass', label: 'Pass', range: '40%+', active: 'bg-blue-100 text-blue-900 ring-2 ring-blue-500' },
                  { tier: 'needs_revision', label: 'Needs Revision', range: '<40%', active: 'bg-amber-100 text-amber-950 ring-2 ring-amber-500' },
                ] as const
              ).map((item) => {
                const isCurrent = verdict.tier === item.tier;
                return (
                  <div
                    key={item.tier}
                    className={`rounded-xl px-2 py-1.5 text-center transition-colors ${
                      isCurrent
                        ? item.active
                        : 'bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200/80'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold leading-tight">{item.label}</div>
                    <div className="tabular-nums text-[11px] font-semibold opacity-90">{item.range}</div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 py-2 ring-1 ring-emerald-200/70">
                <div className="tabular-nums text-base font-extrabold text-emerald-700">
                  {correctCount}
                </div>
                <div className="text-[11px] font-bold text-emerald-800">Correct</div>
              </div>
              <div className="rounded-xl bg-rose-50 py-2 ring-1 ring-rose-200/70">
                <div className="tabular-nums text-base font-extrabold text-rose-700">
                  {wrongCount}
                </div>
                <div className="text-[11px] font-bold text-rose-800">Wrong</div>
              </div>
              <div className="rounded-xl bg-slate-100 py-2 ring-1 ring-slate-200">
                <div className="tabular-nums text-base font-extrabold text-slate-700">
                  {skippedCount}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Skipped</div>
              </div>
            </div>
          </div>

          <ShareScorecardBar
            payload={{
              kind: 'cbt',
              title: paper.title,
              studentName: progress.profile?.name,
              score: attempt.score,
              maxMarks: attempt.max_marks,
              correctCount,
              totalQuestions: paper.questions.length,
              durationSeconds: attempt.duration_seconds,
              streakDays: progress.streak?.current ?? 0,
              dateIso: attempt.attempted_at,
              unitBreakdown: attempt.unit_breakdown,
            }}
          />

          {wrongCount > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 text-[12px] font-semibold text-indigo-950">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#05166E]" />
              <span>
                {wrongCount} missed {wrongCount === 1 ? 'question has' : 'questions have'} been automatically saved to your{' '}
                <strong>Smart Revision Bank</strong> for targeted revision.
              </span>
            </div>
          )}

          {/* Section-Wise Accuracy */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
              Section-Wise Accuracy
            </h3>
            <div className="mt-3 space-y-3">
              {CBT_SECTION_ORDER.map((secKey) => {
                const sc = attempt.section_scores[secKey] ?? { earned: 0, total: 0 };
                const spct = sc.total > 0 ? Math.round((sc.earned / sc.total) * 100) : 0;
                const barTone =
                  spct >= 75
                    ? 'bg-emerald-500'
                    : spct >= 60
                      ? 'bg-indigo-600'
                      : spct >= 40
                        ? 'bg-blue-600'
                        : 'bg-amber-500';
                return (
                  <div key={secKey}>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>{CBT_SECTION_META[secKey].title}</span>
                      <span className="tabular-nums">
                        {sc.earned}/{sc.total} ({spct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                        style={{ width: `${spct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unit-Wise Accuracy */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
              Unit-Wise Accuracy (Units 1–7)
            </h3>
            <div className="mt-3 space-y-2.5">
              {unitEntries.map(([unitCode, val]) => {
                const upct = val.total > 0 ? Math.round((val.earned / val.total) * 100) : 0;
                const barTone =
                  upct >= 75
                    ? 'bg-emerald-500'
                    : upct >= 60
                      ? 'bg-indigo-600'
                      : upct >= 40
                        ? 'bg-blue-600'
                        : 'bg-rose-400';
                const pillTone =
                  upct >= 75
                    ? 'bg-emerald-50 text-emerald-800'
                    : upct >= 60
                      ? 'bg-indigo-50 text-[#05166E]'
                      : upct >= 40
                        ? 'bg-blue-50 text-blue-800'
                        : 'bg-rose-50 text-rose-700';
                return (
                  <div key={unitCode}>
                    <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-slate-800">
                      <span className="truncate">{getUnitDisplayLabel(unitCode)}</span>
                      <span className={`tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${pillTone}`}>
                        {val.earned}/{val.total}M ({upct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                        style={{ width: `${upct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setPhase('review')}
              className="tap-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#05166E] px-4 text-xs font-extrabold text-white shadow-sm"
            >
              <Eye className="h-4 w-4 text-amber-300" />
              {wrongCount > 0 && skippedCount > 0
                ? `Review All (${wrongCount} Wrong · ${skippedCount} Skipped)`
                : wrongCount > 0
                  ? `Review All (${wrongCount} Wrong)`
                  : skippedCount > 0
                    ? `Review All (${skippedCount} Skipped)`
                    : 'Review Answers & Explanations'}
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const preset =
                    CBT_MOCK_PRESETS.find((p) => p.mockNumber === paper.mockNumber) ??
                    CBT_MOCK_PRESETS[0];
                  void launchMock(preset, true);
                }}
                className="tap-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-[#05166E]"
              >
                <RotateCcw className="h-4 w-4" /> Retake Mock
              </button>
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="tap-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700"
              >
                All CBT Mocks
              </button>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="tap-press inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600"
            >
              Exit CBT Simulator
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- PHASE 4: POST-SUBMIT REVIEW & VISUAL CONCEPT REFRESH ----------------
  if (phase === 'review' && paper && attempt) {
    const missedCount = paper.questions.filter(
      (q) =>
        String(answers[q.id] ?? '').toLowerCase() !==
        String(q.correct_answer).toLowerCase(),
    ).length;

    const displayedItems =
      reviewFilter === 'wrong'
        ? paper.questions
            .map((q, idx) => ({ q, idx }))
            .filter(
              ({ q }) =>
                String(answers[q.id] ?? '').toLowerCase() !==
                String(q.correct_answer).toLowerCase(),
            )
        : paper.questions.map((q, idx) => ({ q, idx }));

    return (
      <div className="flex h-full min-h-0 flex-col bg-[#f6f8fc]">
        <header className="safe-pt shrink-0 bg-[#05166E] text-white shadow-sm">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setPhase('scorecard')}
              className="tap-press inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-white/15 px-3 text-xs font-bold text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Score
            </button>
            <div className="min-w-0 flex-1 text-center text-[13.5px] font-extrabold">
              Answers &amp; Explanations
            </div>
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="tap-press inline-flex min-h-[44px] items-center rounded-xl bg-amber-400 px-3 text-xs font-extrabold text-slate-950"
            >
              Mocks
            </button>
          </div>
        </header>

        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
          <button
            type="button"
            onClick={() => setReviewFilter('all')}
            className={`min-h-[44px] rounded-full px-4 text-[12px] font-extrabold ${
              reviewFilter === 'all'
                ? 'bg-[#05166E] text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            All ({paper.questions.length})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('wrong')}
            className={`min-h-[44px] rounded-full px-4 text-[12px] font-extrabold ${
              reviewFilter === 'wrong'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80'
            }`}
          >
            Missed / Wrong ({missedCount})
          </button>
        </div>

        <div className="shell-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom,0px))] pt-3">
          {displayedItems.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm font-extrabold text-emerald-800">
              Perfect 50/50! Zero missed questions in this mock exam.
            </div>
          ) : (
            displayedItems.map(({ q, idx }) => {
              const userAns = answers[q.id];
              const isCorrect =
                Boolean(userAns) &&
                String(userAns).toLowerCase() === String(q.correct_answer).toLowerCase();
              const correctLabel =
                q.question_type === 'match'
                  ? `${q.correct_answer.toUpperCase()} — ${q.match_pair?.right_text ?? ''}`
                  : q.question_type === 'true_false'
                    ? q.correct_answer.toUpperCase()
                    : `${q.correct_answer.toUpperCase()}) ${q.options?.[q.correct_answer] ?? ''}`;

              const stId = resolveSubtopicIdFromQuestion(q.subtopic, q.quiz_id);
              const visual = getTheoryBookVisuals(stId).find((v) => !failedVisualIds[v.id]);
              const isVisOpen =
                expandedVisualQ[q.id] !== undefined ? expandedVisualQ[q.id] : !isCorrect;

              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border bg-white p-3.5 shadow-xs ${
                    isCorrect
                      ? 'border-emerald-200'
                      : !userAns
                        ? 'border-amber-200'
                        : 'border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      Q{q.question_number ?? idx + 1} · {CBT_SECTION_META[q.question_type].shortLabel} · {q.unit} · {q.marks}M
                    </span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" /> +{q.marks}M
                      </span>
                    ) : !userAns ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                        Skipped
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-800">
                        <XCircle className="h-3.5 w-3.5" /> Wrong
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-[13px] font-bold leading-snug text-slate-900">
                    {q.question_type === 'match' && q.match_pair
                      ? `Match: ${q.match_pair.left}`
                      : q.question_text}
                  </p>

                  {q.statements && (
                    <div className="mt-2 space-y-1.5 rounded-xl bg-slate-50 p-2.5 text-[12px] leading-snug text-slate-700">
                      <div>
                        <strong className="text-slate-900">Statement I:</strong> {q.statements.I}
                      </div>
                      <div>
                        <strong className="text-slate-900">Statement II:</strong> {q.statements.II}
                      </div>
                    </div>
                  )}

                  <div className="mt-2.5 space-y-0.5 text-[12px]">
                    <div
                      className={
                        isCorrect
                          ? 'text-emerald-700'
                          : !userAns
                            ? 'text-amber-800'
                            : 'text-rose-700'
                      }
                    >
                      Your answer:{' '}
                      <strong>{userAns ? userAns.toUpperCase() : 'Unanswered'}</strong>
                    </div>
                    <div className="text-emerald-800">
                      Correct: <strong>{correctLabel}</strong>
                    </div>
                  </div>

                  <p className="mt-2 rounded-xl bg-blue-50 p-2.5 text-[12px] leading-relaxed text-blue-950">
                    {q.explanation}
                  </p>

                  {/* POST-SUBMIT ONLY: Collapsible Visual Concept Refresh */}
                  {visual && (
                    <div className="mt-2.5 overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/40">
                      <button
                        type="button"
                        aria-expanded={isVisOpen}
                        onClick={() =>
                          setExpandedVisualQ((prev) => ({ ...prev, [q.id]: !isVisOpen }))
                        }
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#05166E]">
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          Visual Concept Refresh · {visual.title}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-indigo-700 transition-transform ${
                            isVisOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isVisOpen && (
                        <div className="border-t border-indigo-100 bg-white p-2.5">
                          <button
                            type="button"
                            onClick={() => setLightboxVisual(visual)}
                            aria-label={`Zoom ${visual.title}`}
                            className="relative block min-h-[44px] w-full overflow-hidden rounded-lg border border-indigo-100 bg-slate-50/70"
                          >
                            <img
                              src={visual.src}
                              alt={visual.title}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedVisualIds((prev) => ({ ...prev, [visual.id]: true }))
                              }
                              className="mx-auto block max-h-48 w-full rounded-lg object-contain"
                            />
                            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#05166E]/90 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
                              <ZoomIn className="h-3.5 w-3.5 text-amber-300" /> Tap to zoom
                            </span>
                          </button>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-[#05166E]">
                            <span className="truncate">{visual.title}</span>
                            <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-800">
                              p. {visual.bookPage}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] font-medium leading-snug text-slate-600">
                            {visual.caption}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <VisualLightboxModal
          visual={lightboxVisual}
          onClose={() => setLightboxVisual(null)}
          onOpenBookPage={onOpenTheoryBookPage}
          bookUnlocked={theoryBookUnlocked}
        />
      </div>
    );
  }

  // ---------------- PHASE 5: ACTIVE TIMED CBT EXAM (STRICT SUBMIT-ONLY!) ----------------
  if (!paper || !currentStep) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f6f8fc] p-6 text-center">
        <p className="text-sm font-bold text-slate-800">Unable to load CBT exam items.</p>
        <button
          type="button"
          onClick={() => setPhase('lobby')}
          className="min-h-[48px] rounded-xl bg-[#05166E] px-5 text-xs font-extrabold text-white"
        >
          Back to Lobby
        </button>
      </div>
    );
  }

  const singleQ = currentStep.kind === 'single' ? currentStep.question : null;
  const unansweredTotal = paper.questions.length - answeredQuestionCount;
  const progressPct = Math.round((answeredQuestionCount / paper.questions.length) * 100);

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[#f6f8fc]">
      {/* Exam Console Header (safe-pt outer wrapper clears Android status bar/notch) */}
      <header className="safe-pt shrink-0 bg-[#05166E] text-white shadow-sm">
        <div className="px-3 pb-2.5 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            aria-label="Leave CBT exam"
            className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-[13.5px] font-extrabold leading-tight">
              {paper.isRandomized ? 'Randomized Paper-I CBT' : `Mock Test #${paper.mockNumber}`}
            </div>
            <div className="tabular-nums mt-0.5 text-[11px] font-semibold text-blue-200">
              {answeredQuestionCount}/{paper.questions.length} answered
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              role="timer"
              aria-live="off"
              className={`tabular-nums inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-[13px] font-black transition-colors ${timerToneClass}`}
            >
              <Clock className={`h-3.5 w-3.5 shrink-0 ${secondsLeft >= 600 ? 'text-amber-300' : ''}`} />
              {formatClock(secondsLeft)}
            </div>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open question palette"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 active:bg-white/25"
            >
              <Grid2x2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Section Jump Strip */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {CBT_SECTION_ORDER.map((secKey) => {
            const meta = CBT_SECTION_META[secKey];
            const prog = sectionProgress[secKey];
            const isCurrentSec = currentStep.section === secKey;
            const isSecDone = prog.total > 0 && prog.answered === prog.total;
            return (
              <button
                key={secKey}
                type="button"
                onClick={() => setStepIndex(prog.firstStepIdx)}
                className={`min-h-[44px] rounded-xl px-1.5 py-1 text-center transition-all ${
                  isCurrentSec
                    ? 'bg-amber-400 text-slate-950 shadow-xs ring-2 ring-white/75'
                    : 'bg-white/14 text-white ring-1 ring-white/15 active:bg-white/25'
                }`}
              >
                <div className="flex items-center justify-center gap-0.5 text-[11px] font-extrabold leading-tight">
                  <span>{meta.roman} · {meta.shortLabel}</span>
                </div>
                <div
                  className={`tabular-nums text-[11px] font-bold leading-tight ${
                    isCurrentSec
                      ? 'text-slate-900'
                      : isSecDone
                        ? 'text-emerald-300'
                        : 'text-blue-100'
                  }`}
                >
                  {prog.answered}/{prog.total}{isSecDone ? ' ✓' : ''}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        </div>
      </header>

      {/* Active Question Body */}
      <div className="shell-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 pt-3.5">
        {resumeBanner && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11.5px] font-semibold text-amber-950">
            <span>{resumeBanner}</span>
            <button
              type="button"
              onClick={() => setResumeBanner(null)}
              aria-label="Dismiss resume notice"
              className="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-amber-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Question Meta + Mark for Review */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold text-[#05166E]">
              {currentStep.label}
            </span>
            <span className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              {currentStep.kind === 'match_block'
                ? `${currentStep.items.length} Marks`
                : `${singleQ!.marks} ${singleQ!.marks === 2 ? 'Marks' : 'Mark'}`}
            </span>
            {singleQ && (
              <span className="rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-800">
                {singleQ.unit}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setMarkedSteps((prev) => ({
                ...prev,
                [safeStepIndex]: !prev[safeStepIndex],
              }))
            }
            aria-pressed={Boolean(markedSteps[safeStepIndex])}
            className={`tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-extrabold transition-colors ${
              markedSteps[safeStepIndex]
                ? 'border-amber-400 bg-amber-100 text-amber-950'
                : 'border-slate-300 bg-white text-slate-700 active:bg-slate-50'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {markedSteps[safeStepIndex] ? 'Marked' : 'Mark'}
          </button>
        </div>

        {/* Single Item (MCQ, Two-Statement, True/False) */}
        {singleQ && (
          <div className="space-y-4 pb-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_12px_rgba(5,22,110,0.05)] sm:p-5">
              <p className="text-[16px] font-bold leading-relaxed text-[#0F172A]">
                {singleQ.question_text}
              </p>

              {singleQ.question_type === 'two_statement' && singleQ.statements && (
                <div className="mt-3.5 space-y-2.5">
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3 text-[14px] leading-relaxed text-slate-900">
                    <span className="mb-0.5 block text-[11px] font-extrabold uppercase tracking-wider text-blue-900">
                      Statement I
                    </span>
                    {singleQ.statements.I}
                  </div>
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-[14px] leading-relaxed text-slate-900">
                    <span className="mb-0.5 block text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
                      Statement II
                    </span>
                    {singleQ.statements.II}
                  </div>
                </div>
              )}
            </div>

            {singleQ.question_type === 'true_false' && (
              <div className="grid grid-cols-2 gap-3">
                {(['true', 'false'] as const).map((val) => {
                  const selected = answers[singleQ.id] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSingleAnswer(singleQ.id, val)}
                      className={`tap-press flex min-h-[64px] items-center justify-center gap-2 rounded-2xl border-2 text-base font-extrabold uppercase tracking-wide shadow-xs transition-all ${
                        selected
                          ? 'border-[#05166E] bg-indigo-50/90 text-[#05166E] ring-2 ring-[#05166E]/25'
                          : 'border-slate-200 bg-white text-slate-800 active:bg-slate-50'
                      }`}
                    >
                      <span>{val}</span>
                      {selected && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#05166E]" />}
                    </button>
                  );
                })}
              </div>
            )}

            {(singleQ.question_type === 'mcq' || singleQ.question_type === 'two_statement') &&
              singleQ.options && (
                <div className="space-y-2.5">
                  {Object.entries(singleQ.options).map(([key, label]) => {
                    const selected = answers[singleQ.id] === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSingleAnswer(singleQ.id, key)}
                        className={`tap-press flex min-h-[52px] w-full items-start gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-[14.5px] font-semibold leading-snug shadow-xs transition-all ${
                          selected
                            ? 'border-[#05166E] bg-indigo-50/90 text-[#05166E] ring-2 ring-[#05166E]/25'
                            : 'border-slate-200 bg-white text-slate-900 active:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold uppercase ${
                            selected ? 'bg-[#05166E] text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {key}
                        </span>
                        <span className="flex-1">{label}</span>
                        {selected && (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#05166E]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
          </div>
        )}

        {/* Section III: Match-the-Following (strictly zero feedback before Submit!) */}
        {currentStep.kind === 'match_block' && (
          <div className="pb-2">
            <div className="mb-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-[12px] font-semibold text-indigo-950">
              Section III — Match all 10 pairs across Column A and Column B (1 Mark each = 10 Marks).
            </div>
            <MatchBlockCard
              items={currentStep.items}
              answers={answers}
              locked={false}
              showFeedback={false}
              onAssignPair={setMatchPair}
              onClearAll={() => clearMatchBlock(currentStep.items)}
            />
          </div>
        )}
      </div>

      {/* Bottom Exam Navigation Bar */}
      <footer className="safe-pb shrink-0 border-t border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        <button
          type="button"
          disabled={safeStepIndex === 0}
          onClick={() => setStepIndex(Math.max(0, safeStepIndex - 1))}
          className="tap-press inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>

        {safeStepIndex < steps.length - 1 ? (
          <>
            <button
              type="button"
              onClick={() => setStepIndex(Math.min(steps.length - 1, safeStepIndex + 1))}
              className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#05166E] px-4 text-xs font-extrabold text-white shadow-xs"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="tap-press inline-flex min-h-[48px] items-center rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-800"
            >
              Submit
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setSubmitModalOpen(true)}
            className="tap-press inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-emerald-700 px-4 text-xs font-extrabold text-white shadow-xs active:bg-emerald-800"
          >
            Submit Exam ({answeredQuestionCount}/{paper.questions.length})
          </button>
        )}
        </div>
      </footer>

      {/* Accidental-Exit Leave Guard Modal */}
      {leaveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLeaveModalOpen(false);
          }}
        >
          <div className="modal-max-h w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-extrabold text-slate-900">
              Exit active CBT exam?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              You have answered <strong>{answeredQuestionCount}</strong> of{' '}
              <strong>{paper.questions.length}</strong> items with{' '}
              <strong>{formatClock(secondsLeft)}</strong> remaining.
              {!paper.isRandomized
                ? ' Your progress is saved locally if you return to this mock, or you can discard it.'
                : ' Randomized exam progress will be discarded if you exit.'}
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="tap-press min-h-[48px] w-full rounded-xl bg-[#05166E] text-xs font-extrabold text-white"
              >
                Continue Writing Exam
              </button>
              <div className="grid grid-cols-2 gap-2">
                {!paper.isRandomized && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaveModalOpen(false);
                      setPhase('lobby');
                    }}
                    className="tap-press min-h-[44px] rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                  >
                    Save &amp; Lobby
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!paper.isRandomized) clearQuizDraft(paper.quizId);
                    hasSavedDraftRef.current = false;
                    setLeaveModalOpen(false);
                    setPhase('lobby');
                  }}
                  className={`tap-press min-h-[44px] rounded-xl bg-rose-600 text-xs font-extrabold text-white ${
                    paper.isRandomized ? 'col-span-2' : ''
                  }`}
                >
                  Exit &amp; Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit Summary Confirmation Modal */}
      {submitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSubmitModalOpen(false);
          }}
        >
          <div className="modal-max-h w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Submit Paper-I CBT?
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-600">
              Once submitted, your answers are locked and full solutions will be revealed.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-200/80">
                <div className="tabular-nums text-base font-black text-emerald-700">
                  {answeredQuestionCount}
                </div>
                <div className="text-[11px] font-bold text-emerald-800">Answered</div>
              </div>
              <div className="rounded-xl bg-amber-50 p-2.5 ring-1 ring-amber-200/80">
                <div className="tabular-nums text-base font-black text-amber-800">
                  {markedStepCount}
                </div>
                <div className="text-[11px] font-bold text-amber-900">Marked</div>
              </div>
              <div className="rounded-xl bg-slate-100 p-2.5 ring-1 ring-slate-200">
                <div className="tabular-nums text-base font-black text-slate-700">
                  {unansweredTotal}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Unanswered</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(false)}
                className="tap-press min-h-[48px] rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={finalizeSubmit}
                className="tap-press min-h-[48px] rounded-xl bg-emerald-700 text-xs font-extrabold text-white active:bg-emerald-800"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Color-Coded Question Palette Drawer */}
      {paletteOpen && (
        <div className="fixed inset-0 z-40 flex items-end">
          <button
            type="button"
            aria-label="Close question palette backdrop"
            className="absolute inset-0 bg-slate-950/45"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="modal-max-h relative z-10 flex w-full flex-col rounded-t-3xl bg-white p-4 shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Question Palette
                </h3>
                <div className="tabular-nums text-[11px] font-medium text-slate-500">
                  {answeredQuestionCount}/{paper.questions.length} answered · {markedStepCount} marked · {formatClock(secondsLeft)} left
                </div>
              </div>
              <button
                type="button"
                aria-label="Close question palette"
                onClick={() => setPaletteOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-2.5 flex shrink-0 flex-wrap gap-3 text-[11.5px] font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-emerald-700" /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-amber-400 ring-1 ring-amber-500/40" /> Marked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm border border-slate-300 bg-slate-100" /> Unanswered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-white ring-2 ring-[#05166E]" /> Current
              </span>
            </div>

            <div className="shell-scroll mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pb-3">
              {CBT_SECTION_ORDER.map((secKey) => {
                const secSteps = steps
                  .map((s, idx) => ({ s, idx }))
                  .filter(({ s }) => s.section === secKey);
                if (secSteps.length === 0) return null;
                const meta = CBT_SECTION_META[secKey];
                const sp = sectionProgress[secKey];
                return (
                  <div key={secKey}>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                      <span>{meta.title}</span>
                      <span className="tabular-nums text-[#05166E]">
                        {sp.answered}/{sp.total}
                      </span>
                    </div>
                    <div
                      className={`grid gap-2 ${
                        secKey === 'match' ? 'grid-cols-1' : 'grid-cols-5'
                      }`}
                    >
                      {secSteps.map(({ s, idx }) => {
                        const done = isStepAnswered(s);
                        const isMarked = Boolean(markedSteps[idx]);
                        const isCurrent = idx === safeStepIndex;
                        return (
                          <button
                            key={`${secKey}-${idx}`}
                            type="button"
                            onClick={() => {
                              setStepIndex(idx);
                              setPaletteOpen(false);
                            }}
                            className={`tabular-nums min-h-[44px] rounded-xl text-[12px] font-extrabold transition-all ${
                              isCurrent ? 'ring-2 ring-[#05166E] ring-offset-2' : ''
                            } ${
                              isMarked
                                ? 'bg-amber-400 text-slate-950 ring-1 ring-amber-500/40'
                                : done
                                  ? 'bg-emerald-700 text-white'
                                  : 'border border-slate-300 bg-slate-100 text-slate-800'
                            }`}
                          >
                            {s.kind === 'match_block'
                              ? `Match Block (Q21–30) · ${sectionProgress.match.answered}/10 Paired`
                              : `Q${s.shortNum}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="safe-pb shrink-0 border-t border-slate-200">
              <div className="pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPaletteOpen(false);
                    setSubmitModalOpen(true);
                  }}
                  className="tap-press min-h-[48px] w-full rounded-xl bg-emerald-700 text-xs font-extrabold text-white shadow-xs active:bg-emerald-800"
                >
                  Submit Exam ({answeredQuestionCount}/{paper.questions.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
