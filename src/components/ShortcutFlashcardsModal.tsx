import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Lock,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { UnlockedModules } from '../types/coa';
import {
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveCompletePassPrice,
  subscribeCoaPricing,
} from '../lib/phonepeService';
import {
  FREE_SHORTCUT_COUNT,
  SHORTCUT_FILTERS,
  SHORTCUT_FLASHCARDS,
  TOTAL_SHORTCUT_COUNT,
  isShortcutUnlocked,
  readShortcutProgress,
  saveShortcutProgress,
  type ShortcutCategory,
  type ShortcutFilter,
  type ShortcutFlashcard,
  type ShortcutReviewStatus,
} from '../lib/shortcutFlashcards';

interface ShortcutFlashcardsModalProps {
  open: boolean;
  unlockedModules: UnlockedModules;
  initialCardId?: string | null;
  initialFilter?: ShortcutFilter;
  onClose: () => void;
  onOpenCourses: () => void;
}

const CATEGORY_BADGE_CLASSES: Record<ShortcutCategory, string> = {
  'Windows/Linux': 'bg-sky-50 text-sky-800 ring-sky-200',
  'Word/Writer': 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  'Excel/Calc': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'PPT/Impress': 'bg-amber-50 text-amber-800 ring-amber-200',
  'e-Office/Web': 'bg-violet-50 text-violet-800 ring-violet-200',
};

export const ShortcutFlashcardsModal: React.FC<ShortcutFlashcardsModalProps> = ({
  open,
  unlockedModules,
  initialCardId = null,
  initialFilter = 'All',
  onClose,
  onOpenCourses,
}) => {
  const [filter, setFilter] = useState<ShortcutFilter>(initialFilter);
  const [practiceOnly, setPracticeOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, ShortcutReviewStatus>>(() =>
    readShortcutProgress(),
  );
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [swipeFeedback, setSwipeFeedback] = useState<'got_it' | 'practice' | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchAxisRef = useRef<'x' | 'y' | null>(null);
  const touchMovedRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open || PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, [open]);

  // Sync initial jump card when modal opens
  useEffect(() => {
    if (!open) return;
    setFlipped(false);
    setDragOffsetX(0);
    setSwipeFeedback(null);
    setPracticeOnly(false);
    if (initialCardId) {
      const target = SHORTCUT_FLASHCARDS.find((c) => c.id === initialCardId);
      if (target) {
        const nextFilter: ShortcutFilter =
          initialFilter !== 'All' && initialFilter === target.category ? initialFilter : 'All';
        setFilter(nextFilter);
        const list =
          nextFilter === 'All'
            ? SHORTCUT_FLASHCARDS
            : SHORTCUT_FLASHCARDS.filter((c) => c.category === nextFilter);
        const idx = list.findIndex((c) => c.id === target.id);
        setIndex(idx >= 0 ? idx : 0);
        return;
      }
    }
    setFilter(initialFilter);
    setIndex(0);
  }, [open, initialCardId, initialFilter]);

  // Web Escape key dismiss + arrow/space navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        setFlipped(false);
        setDragOffsetX(0);
        setIndex((prev) => (prev >= filteredCardsLenRef.current - 1 ? 0 : prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setDragOffsetX(0);
        setIndex((prev) => (prev <= 0 ? Math.max(0, filteredCardsLenRef.current - 1) : prev - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredCardsLenRef = useRef(0);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const categoryCards = useMemo(
    () =>
      filter === 'All'
        ? SHORTCUT_FLASHCARDS
        : SHORTCUT_FLASHCARDS.filter((c) => c.category === filter),
    [filter],
  );

  const filteredCards = useMemo(() => {
    if (practiceOnly) {
      return categoryCards.filter((c) => statusMap[c.id] === 'practice');
    }
    return categoryCards;
  }, [categoryCards, practiceOnly, statusMap]);

  const safeIndex = filteredCards.length > 0 ? Math.min(index, filteredCards.length - 1) : 0;
  filteredCardsLenRef.current = filteredCards.length;
  const activeCard: ShortcutFlashcard | null = filteredCards[safeIndex] ?? null;
  const activeUnlocked = activeCard ? isShortcutUnlocked(activeCard, unlockedModules) : true;

  const totalMastered = useMemo(
    () => SHORTCUT_FLASHCARDS.filter((c) => statusMap[c.id] === 'got_it').length,
    [statusMap],
  );
  const totalPracticeCount = useMemo(
    () => SHORTCUT_FLASHCARDS.filter((c) => statusMap[c.id] === 'practice').length,
    [statusMap],
  );
  const practiceCount = useMemo(
    () => categoryCards.filter((c) => statusMap[c.id] === 'practice').length,
    [categoryCards, statusMap],
  );
  const filterMastered = useMemo(
    () => filteredCards.filter((c) => statusMap[c.id] === 'got_it').length,
    [filteredCards, statusMap],
  );
  const progressPct = filteredCards.length
    ? Math.round((filterMastered / filteredCards.length) * 100)
    : 0;

  if (!open) return null;

  const goPrev = () => {
    if (filteredCards.length === 0) return;
    setFlipped(false);
    setDragOffsetX(0);
    setIndex((prev) => (prev <= 0 ? filteredCards.length - 1 : prev - 1));
  };

  const goNext = () => {
    if (filteredCards.length === 0) return;
    setFlipped(false);
    setDragOffsetX(0);
    setIndex((prev) => (prev >= filteredCards.length - 1 ? 0 : prev + 1));
  };

  const markCard = (card: ShortcutFlashcard, status: ShortcutReviewStatus) => {
    if (!isShortcutUnlocked(card, unlockedModules)) return;
    const next = { ...statusMap, [card.id]: status };
    setStatusMap(next);
    saveShortcutProgress(next);
    setSwipeFeedback(status);
    setFlipped(false);
    setDragOffsetX(0);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setSwipeFeedback(null);
      feedbackTimerRef.current = null;
    }, 520);
    // Advance smoothly to next card (unless filtering out the last practice item)
    if (practiceOnly && status === 'got_it') {
      setIndex(0);
    } else if (filteredCards.length > 1) {
      setIndex((prev) => (prev >= filteredCards.length - 1 ? 0 : prev + 1));
    }
  };

  const resetProgress = () => {
    setStatusMap({});
    saveShortcutProgress({});
    setPracticeOnly(false);
    setIndex(0);
    setFlipped(false);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (!activeCard || !activeUnlocked) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    touchAxisRef.current = null;
    touchMovedRef.current = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null || !activeUnlocked) return;
    const currentX = e.touches[0]?.clientX ?? touchStartXRef.current;
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
    const deltaX = currentX - touchStartXRef.current;
    const deltaY = currentY - touchStartYRef.current;
    if (touchAxisRef.current === null && (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8)) {
      touchAxisRef.current = Math.abs(deltaY) > Math.abs(deltaX) ? 'y' : 'x';
    }
    if (touchAxisRef.current === 'y') {
      return;
    }
    if (Math.abs(deltaX) > 10) {
      touchMovedRef.current = true;
    }
    setDragOffsetX(Math.max(-110, Math.min(110, deltaX)));
  };

  const onTouchEnd = () => {
    const delta = dragOffsetX;
    const axis = touchAxisRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    touchAxisRef.current = null;
    setDragOffsetX(0);
    if (axis === 'y' || !activeCard || !activeUnlocked) return;
    if (delta >= 72) {
      markCard(activeCard, 'got_it');
    } else if (delta <= -72) {
      markCard(activeCard, 'practice');
    }
  };

  const onTouchCancel = () => {
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    touchAxisRef.current = null;
    touchMovedRef.current = false;
    setDragOffsetX(0);
  };

  const hasAllShortcuts = isShortcutUnlocked({ isFree: false }, unlockedModules);
  const catalog = getDynamicModuleCatalog(pricing);
  const completeInfo = getEffectiveCompletePassPrice(unlockedModules, pricing);
  const isPracticalOnly = Boolean(unlockedModules.practical && !unlockedModules.theory);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shortcut Swipe Flashcards"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-max-h flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F6F8FC] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#05166E] px-4 py-3 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Keyboard className="h-5 w-5 text-amber-300" strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-extrabold leading-tight">
                Shortcut Flashcards ({TOTAL_SHORTCUT_COUNT})
              </h2>
              <p className="truncate text-[11px] font-medium text-blue-100">
                MS Office / Win ↔ LibreOffice / Linux
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shortcut Flashcards"
            className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="shell-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-3 pt-3">
          {/* Progress Strip */}
          <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold text-slate-700">
              <span className="tabular-nums">
                Mastered: <strong className="text-emerald-700">{totalMastered}/{TOTAL_SHORTCUT_COUNT}</strong>
                {!hasAllShortcuts && (
                  <span className="ml-1.5 text-slate-500">({FREE_SHORTCUT_COUNT} free)</span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {practiceCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeOnly((p) => !p);
                      setIndex(0);
                      setFlipped(false);
                    }}
                    className={`tap-press inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-[11px] font-extrabold ${
                      practiceOnly
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                    }`}
                  >
                    ↻ Practice ({practiceCount})
                  </button>
                )}
                {(totalMastered > 0 || totalPracticeCount > 0) && (
                  <button
                    type="button"
                    onClick={resetProgress}
                    aria-label="Reset flashcard progress"
                    className="tap-press inline-flex min-h-[44px] items-center gap-1 rounded-full bg-slate-100 px-3 text-[11px] font-bold text-slate-600"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#05166E] via-indigo-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="shell-scroll mt-3 flex shrink-0 gap-1.5 overflow-x-auto pb-1">
            {SHORTCUT_FILTERS.map((cat) => {
              const selected = filter === cat;
              const count =
                cat === 'All'
                  ? SHORTCUT_FLASHCARDS.length
                  : SHORTCUT_FLASHCARDS.filter((c) => c.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFilter(cat);
                    setPracticeOnly(false);
                    setIndex(0);
                    setFlipped(false);
                  }}
                  className={`tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[11.5px] font-extrabold transition-colors ${
                    selected
                      ? 'bg-[#05166E] text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      selected ? 'bg-white/20 text-amber-200' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Card Stage */}
          {!activeCard ? (
            <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                No cards left in Practice Again!
              </h3>
              <p className="mt-1 text-[12px] text-slate-600">
                Awesome work! Switch back to all shortcuts to keep revising.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPracticeOnly(false);
                  setIndex(0);
                }}
                className="tap-press mt-4 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#05166E] px-5 text-xs font-extrabold text-white"
              >
                Show All Cards
              </button>
            </div>
          ) : (
            <div className="mt-3 shrink-0">
              {/* Card Counter + Status */}
              <div className="mb-2 flex items-center justify-between text-[11.5px] font-bold text-slate-600">
                <span className="tabular-nums">
                  Card {safeIndex + 1} of {filteredCards.length} · Unit {activeCard.unit}
                </span>
                {activeUnlocked && statusMap[activeCard.id] === 'got_it' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    ✓ Mastered
                  </span>
                )}
                {activeUnlocked && statusMap[activeCard.id] === 'practice' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 ring-1 ring-inset ring-amber-200">
                    ↻ Practice Again
                  </span>
                )}
                {!activeUnlocked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700 ring-1 ring-inset ring-slate-200">
                    <Lock className="h-3 w-3" /> Locked
                  </span>
                )}
              </div>

              {/* Swipeable Flip Card */}
              <div
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                onTouchCancel={onTouchCancel}
                style={{
                  transform: `translateX(${dragOffsetX}px) rotate(${dragOffsetX * 0.04}deg)`,
                  transition: dragOffsetX === 0 ? 'transform 180ms ease' : 'none',
                }}
                className="relative"
              >
                {swipeFeedback && (
                  <div
                    className={`pointer-events-none absolute inset-x-4 top-3 z-10 rounded-full px-3 py-1 text-center text-[11.5px] font-extrabold shadow-sm ${
                      swipeFeedback === 'got_it'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {swipeFeedback === 'got_it' ? 'Got It! ✓' : 'Marked for Practice ↻'}
                  </div>
                )}

                {!swipeFeedback && activeUnlocked && Math.abs(dragOffsetX) > 22 && (
                  <div
                    className={`pointer-events-none absolute top-3 z-10 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-sm ${
                      dragOffsetX > 0
                        ? 'left-3 bg-emerald-700 text-white'
                        : 'right-3 bg-amber-500 text-slate-950'
                    }`}
                  >
                    {dragOffsetX > 0 ? 'Got It ✓' : 'Practice ↻'}
                  </div>
                )}

                {activeUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (touchMovedRef.current) {
                        touchMovedRef.current = false;
                        return;
                      }
                      setFlipped((f) => !f);
                    }}
                    aria-label={flipped ? 'Show shortcut prompt' : 'Flip card to reveal keys'}
                    className={`tap-press flex min-h-[220px] w-full flex-col justify-between rounded-3xl border-2 p-4 text-left shadow-md transition-colors active:scale-[0.98] ${
                      flipped
                        ? 'border-indigo-300 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/80'
                        : 'border-slate-200/95 bg-white ring-1 ring-slate-100'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-extrabold ring-1 ring-inset ${
                          CATEGORY_BADGE_CLASSES[activeCard.category]
                        }`}
                      >
                        {activeCard.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-slate-700">
                        {activeCard.isFree ? 'FREE' : activeCard.id}
                      </span>
                    </div>

                    {!flipped ? (
                      <div className="my-5 text-center">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#05166E]">
                          What is the shortcut to…
                        </div>
                        <h3 className="mt-2.5 text-[19px] font-black leading-snug text-slate-900 sm:text-[20px]">
                          {activeCard.action}
                        </h3>
                        <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1.5 text-[11.5px] font-extrabold text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Tap card to flip &amp; reveal both OS keys
                        </p>
                      </div>
                    ) : (
                      <div className="my-2 w-full space-y-2">
                        <div className="text-[12.5px] font-extrabold leading-snug text-slate-800">
                          {activeCard.action}
                        </div>
                        <div className="rounded-2xl border border-blue-300/80 bg-blue-50/90 p-2.5">
                          <div className="text-[11px] font-extrabold uppercase tracking-wide text-blue-900">
                            MS Office / Windows
                          </div>
                          <div className="mt-1 inline-block rounded-lg bg-white px-2.5 py-1 font-mono text-[14px] font-black text-[#05166E] shadow-2xs ring-1 ring-blue-200">
                            {activeCard.msKeys}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-emerald-300/80 bg-emerald-50/90 p-2.5">
                          <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
                            LibreOffice / Ubuntu Linux
                          </div>
                          <div className="mt-1 inline-block rounded-lg bg-white px-2.5 py-1 font-mono text-[14px] font-black text-emerald-950 shadow-2xs ring-1 ring-emerald-200">
                            {activeCard.loKeys}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-amber-300/80 bg-amber-50 px-3 py-1.5 text-[11.5px] font-semibold leading-snug text-amber-950">
                          <strong className="font-extrabold">Exam Tip:</strong> {activeCard.examTip}
                        </div>
                      </div>
                    )}

                    <div className="flex w-full items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px] font-bold text-slate-600">
                      <span>← Practice</span>
                      <span className="text-[#05166E]">{flipped ? 'Tap to hide' : 'Tap to flip'}</span>
                      <span>Got It →</span>
                    </div>
                  </button>
                ) : (
                  <div className="flex min-h-[250px] w-full flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-md">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200">
                      <Lock className="h-7 w-7" strokeWidth={1.9} />
                    </div>
                    <h3 className="mt-3 text-[16px] font-black text-slate-900">
                      {activeCard.action}
                    </h3>
                    <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-slate-600">
                      {PLAY_STORE_READER_MODE
                        ? 'Included with Account Access. Sign in with your enrolled student account to view all 68 shortcut flashcards.'
                        : totalMastered >= FREE_SHORTCUT_COUNT
                          ? `You have mastered the ${FREE_SHORTCUT_COUNT} free starter shortcuts. Unlock all ${TOTAL_SHORTCUT_COUNT} MS Office ↔ LibreOffice exam cards.`
                          : `Free preview includes ${FREE_SHORTCUT_COUNT} starter shortcuts. Unlock all ${TOTAL_SHORTCUT_COUNT} MS Office ↔ LibreOffice exam cards.`}
                    </p>
                    {!PLAY_STORE_READER_MODE ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCourses();
                        }}
                        className="tap-press mt-4 inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] px-6 text-xs font-extrabold text-white shadow-sm"
                      >
                        <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                        <span>
                          {isPracticalOnly
                            ? `Complete Pass — ₹${completeInfo.price}`
                            : `Unlock All ${TOTAL_SHORTCUT_COUNT} Shortcuts — from ₹${catalog.quiz.priceInr}`}
                        </span>
                      </button>
                    ) : (
                      <span className="mt-4 inline-flex min-h-[44px] items-center rounded-2xl bg-slate-100 px-4 text-[12px] font-extrabold text-slate-700">
                        Included with Account Access
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Action Controls (48px tactile buttons) */}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!activeUnlocked}
                  onClick={() => markCard(activeCard, 'practice')}
                  className="tap-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-3 text-[12.5px] font-extrabold text-amber-900 active:scale-[0.98] disabled:opacity-45"
                >
                  Practice Again ↻
                </button>
                <button
                  type="button"
                  disabled={!activeUnlocked}
                  onClick={() => markCard(activeCard, 'got_it')}
                  className="tap-press inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-emerald-700 px-3 text-[12.5px] font-extrabold text-white shadow-xs active:scale-[0.98] disabled:opacity-45"
                >
                  Got It ✓
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Prev / Flip / Next Footer (always visible at 360x800) */}
        {activeCard && (
          <div className="safe-pb shrink-0 border-t border-slate-200 bg-white px-4 pt-2.5">
            <div className="flex items-center justify-between gap-2 pb-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous shortcut card"
                className="tap-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <button
                type="button"
                disabled={!activeUnlocked}
                onClick={() => setFlipped((f) => !f)}
                className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-[#05166E] disabled:opacity-45"
              >
                {flipped ? 'Show Question' : 'Flip Answer'}
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next shortcut card"
                className="tap-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
