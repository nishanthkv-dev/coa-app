import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Crown,
  FileText,
  Keyboard,
  Languages,
  Lightbulb,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  SunMedium,
  Terminal,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  UNIT_NAMES,
  type BankManifest,
  type CoaModuleKey,
  type QuizEntry,
  type StoredProgress,
} from '../types/coa';
import { THEORY_NOTES, THEORY_NOTES_BY_ID } from '../data/theoryNotes';
import {
  COA_TRUST_LINE,
  FREE_THEORY_IDS,
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
  isTheoryUnlocked,
  subscribeCoaPricing,
} from '../lib/phonepeService';
import { buildVisualTheoryData, getSubtopicShortTitle } from '../lib/theoryVisuals';
import { getTheoryBookVisuals, type TheoryBookVisual } from '../lib/theoryBookVisuals';
import {
  BILINGUAL_GLOSSARY,
  FREE_GLOSSARY_COUNT,
  TOTAL_GLOSSARY_COUNT,
  isGlossaryTermUnlocked,
} from '../lib/bilingualGlossary';
import { TheoryVisualDiagrams } from './TheoryVisualDiagrams';
import { VisualLightboxModal } from './VisualLightboxModal';
import { PaywallCard } from './PaywallCard';

interface TheoryNotesTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  selectedSubtopicId: string | null;
  onSelectSubtopic: (id: string | null) => void;
  onToggleComplete: (id: string) => void;
  onOpenQuiz: (entry: QuizEntry) => void;
  onOpenFullPdf: (page?: number) => void;
  paymentBusyKey: CoaModuleKey | null;
  paymentError: string | null;
  onBuyModule: (moduleKey: CoaModuleKey) => void;
  registerBackHandler?: (fn: () => boolean) => void;
  initialGlossaryTermId?: string | null;
  onClearInitialGlossaryTerm?: () => void;
}

const FONT_SCALE_KEY = 'coa_theory_font_scale_v1';
const COMFORT_MODE_KEY = 'coa_theory_comfort_v1';
type FontScale = 'sm' | 'md' | 'lg';

function readInitialFontScale(): FontScale {
  try {
    const v = localStorage.getItem(FONT_SCALE_KEY);
    if (v === 'sm' || v === 'md' || v === 'lg') return v;
  } catch {
    // Ignore storage errors
  }
  return 'md';
}

function readInitialComfortMode(): boolean {
  try {
    return localStorage.getItem(COMFORT_MODE_KEY) === '1';
  } catch {
    return false;
  }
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
  registerBackHandler,
  initialGlossaryTermId = null,
  onClearInitialGlossaryTerm,
}) => {
  const [expandedUnit, setExpandedUnit] = useState<number>(1);
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'revised'>('all');
  const [fontScale, setFontScale] = useState<FontScale>(() => readInitialFontScale());
  const [comfortMode, setComfortMode] = useState<boolean>(() => readInitialComfortMode());
  const [diagramZoomOpen, setDiagramZoomOpen] = useState(false);
  const [lightboxVisual, setLightboxVisual] = useState<TheoryBookVisual | null>(null);
  const [failedVisualIds, setFailedVisualIds] = useState<Record<string, boolean>>({});
  const [exampleExpanded, setExampleExpanded] = useState(true);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryUnitFilter, setGlossaryUnitFilter] = useState<number | 'all'>('all');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [highlightedGlossaryId, setHighlightedGlossaryId] = useState<string | null>(null);
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());
  const glossaryCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!initialGlossaryTermId) return;
    const found = BILINGUAL_GLOSSARY.find((t) => t.id === initialGlossaryTermId);
    if (found) {
      setGlossaryUnitFilter(found.unit);
      setGlossaryQuery('');
      setHighlightedGlossaryId(found.id);
      setGlossaryOpen(true);
    }
    onClearInitialGlossaryTerm?.();
  }, [initialGlossaryTermId, onClearInitialGlossaryTerm]);

  useEffect(() => {
    if (!glossaryOpen || !highlightedGlossaryId) return;
    const timer = window.setTimeout(() => {
      glossaryCardRefs.current[highlightedGlossaryId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [glossaryOpen, highlightedGlossaryId, glossaryUnitFilter]);

  const openGlossary = (unit: number | 'all' = 'all') => {
    setGlossaryUnitFilter(unit);
    setGlossaryQuery('');
    setHighlightedGlossaryId(null);
    setGlossaryOpen(true);
  };

  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);

  useEffect(() => {
    setDiagramZoomOpen(false);
    setLightboxVisual(null);
    setExampleExpanded(true);
  }, [selectedSubtopicId]);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (glossaryOpen) {
        setGlossaryOpen(false);
        return true;
      }
      if (lightboxVisual) {
        setLightboxVisual(null);
        return true;
      }
      if (diagramZoomOpen) {
        setDiagramZoomOpen(false);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, diagramZoomOpen, lightboxVisual, glossaryOpen]);

  useEffect(() => {
    if (!glossaryOpen && !diagramZoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (glossaryOpen) setGlossaryOpen(false);
      else if (diagramZoomOpen) setDiagramZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [glossaryOpen, diagramZoomOpen]);

  const filteredGlossaryTerms = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return BILINGUAL_GLOSSARY.filter((t) => {
      if (glossaryUnitFilter !== 'all' && t.unit !== glossaryUnitFilter) return false;
      if (!q) return true;
      const hay = `${t.term} ${t.acronymExpansion ?? ''} ${t.english} ${t.tamil} ${t.tanglish} ${t.examTrap ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [glossaryUnitFilter, glossaryQuery]);

  const renderGlossaryDrawer = () => {
    if (!glossaryOpen) return null;
    const comboPricing = getEffectiveComboPrice(progress.unlockedModules, pricing);
    const completeInfo = getEffectiveCompletePassPrice(progress.unlockedModules, pricing);
    const isPracticalOnly = Boolean(
      progress.unlockedModules.practical && !progress.unlockedModules.theory,
    );
    const hasAllGlossary = isGlossaryTermUnlocked({ unit: 2 }, progress.unlockedModules);
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="EN / Tamil Bilingual Glossary"
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) setGlossaryOpen(false);
        }}
      >
        <div className="modal-max-h flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F6F8FC] shadow-2xl sm:rounded-3xl">
          <div className="flex shrink-0 items-center justify-between gap-2 bg-[#05166E] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <Languages className="h-5 w-5 text-amber-300" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-extrabold leading-tight">
                  EN / தமிழ் Glossary ({TOTAL_GLOSSARY_COUNT})
                </h2>
                <p className="truncate text-[11px] font-medium text-blue-100">
                  Tamil + TN Tanglish intuition · Unit 1 ({FREE_GLOSSARY_COUNT}) free
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGlossaryOpen(false)}
              aria-label="Close EN Tamil Glossary"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="shrink-0 space-y-2 border-b border-slate-200 bg-white px-3.5 py-2.5">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search English, தமிழ், or Tanglish..."
                aria-label="Search glossary terms"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-11 text-[13px] font-semibold text-slate-900 placeholder:text-slate-500 focus:border-[#05166E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              {glossaryQuery && (
                <button
                  type="button"
                  onClick={() => setGlossaryQuery('')}
                  aria-label="Clear glossary search"
                  className="tap-press absolute right-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="shell-scroll flex gap-1.5 overflow-x-auto pb-0.5">
              {(['all', 1, 2, 3, 4, 5, 6, 7] as const).map((u) => {
                const active = glossaryUnitFilter === u;
                return (
                  <button
                    key={String(u)}
                    type="button"
                    onClick={() => setGlossaryUnitFilter(u)}
                    className={`tap-press min-h-[44px] shrink-0 rounded-full px-3 text-[11.5px] font-extrabold ${
                      active
                        ? 'bg-[#05166E] text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {u === 'all' ? 'All' : u === 1 ? 'U1 FREE' : `U${u}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="shell-scroll safe-pb min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 pb-6 pt-3">
            {filteredGlossaryTerms.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-[12.5px] font-semibold text-slate-500">
                No glossary terms match “{glossaryQuery}”.
              </div>
            ) : (
              filteredGlossaryTerms.map((term) => {
                const unlocked = isGlossaryTermUnlocked(term, progress.unlockedModules);
                const highlighted = highlightedGlossaryId === term.id;
                return (
                  <div
                    key={term.id}
                    ref={(el) => {
                      glossaryCardRefs.current[term.id] = el;
                    }}
                    className={`rounded-2xl border bg-white p-3.5 shadow-xs ${
                      highlighted ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-extrabold text-[#05166E]">
                          Unit {term.unit}
                        </span>
                        {term.unit === 1 && (
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                            FREE
                          </span>
                        )}
                      </div>
                      {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                    </div>
                    <h3 className="mt-1.5 text-[14.5px] font-black text-slate-900">
                      {term.term}
                      {term.acronymExpansion && (
                        <span className="ml-1.5 text-[12px] font-semibold text-slate-500">
                          ({term.acronymExpansion})
                        </span>
                      )}
                    </h3>
                    {unlocked ? (
                      <div className="mt-2 space-y-2">
                        <p className="text-[12.5px] leading-relaxed text-slate-700">
                          <strong className="font-extrabold text-slate-900">EN:</strong> {term.english}
                        </p>
                        <p className="rounded-xl bg-rose-50/70 px-3 py-2 text-[12.5px] leading-relaxed text-slate-900 ring-1 ring-inset ring-rose-100">
                          <strong className="font-extrabold text-rose-800">தமிழ்:</strong> {term.tamil}
                        </p>
                        <p className="rounded-xl bg-indigo-50/70 px-3 py-2 text-[12.5px] font-medium leading-relaxed text-indigo-950 ring-1 ring-inset ring-indigo-100">
                          <strong className="font-extrabold text-[#05166E]">Tanglish:</strong> {term.tanglish}
                        </p>
                        {term.examTrap && (
                          <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11.5px] font-semibold text-amber-950 ring-1 ring-inset ring-amber-200">
                            <strong className="font-extrabold">Exam Trap:</strong> {term.examTrap}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-2 rounded-xl bg-slate-50 p-3 text-center">
                        <p className="text-[12px] font-semibold text-slate-600">
                          {PLAY_STORE_READER_MODE
                            ? 'Included with Account Access'
                            : isPracticalOnly
                              ? 'Upgrade to Complete Pass to unlock Units 2–7 bilingual Tamil & Tanglish glossary.'
                              : 'Unlock Units 2–7 bilingual Tamil & Tanglish glossary with Theory + Quiz Combo.'}
                        </p>
                        {!PLAY_STORE_READER_MODE && (
                          <button
                            type="button"
                            disabled={paymentBusyKey !== null}
                            onClick={() => {
                              setGlossaryOpen(false);
                              onBuyModule(isPracticalOnly ? 'complete_pass' : 'theory_quiz_combo');
                            }}
                            className="tap-press mt-2.5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#05166E] px-4 text-[11.5px] font-extrabold text-white disabled:opacity-60"
                          >
                            {isPracticalOnly
                              ? `Complete Pass — Pay only ₹${completeInfo.price}`
                              : `Unlock Combo — ₹${comboPricing.price}`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {!hasAllGlossary && !PLAY_STORE_READER_MODE && glossaryUnitFilter === 1 && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 text-center">
                <p className="text-[12px] font-bold text-slate-800">
                  Unlock all {TOTAL_GLOSSARY_COUNT} Tamil &amp; Tanglish terms (Units 1–7)
                </p>
                <button
                  type="button"
                  disabled={paymentBusyKey !== null}
                  onClick={() => {
                    setGlossaryOpen(false);
                    onBuyModule(isPracticalOnly ? 'complete_pass' : 'theory_quiz_combo');
                  }}
                  className="tap-press mt-2 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#05166E] px-5 text-xs font-extrabold text-white disabled:opacity-60"
                >
                  {isPracticalOnly
                    ? `Complete Pass — Pay only ₹${completeInfo.price}`
                    : `Theory + Quiz Combo — ₹${comboPricing.price}`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const updateFontScale = (next: FontScale) => {
    setFontScale(next);
    try {
      localStorage.setItem(FONT_SCALE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleComfortMode = () => {
    setComfortMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COMFORT_MODE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const bodySizeClass =
    fontScale === 'sm'
      ? 'text-[0.875rem] leading-[1.62]'
      : fontScale === 'lg'
        ? 'text-[1.125rem] leading-[1.68]'
        : 'text-[1rem] leading-[1.65]';
  const headingScaleClass =
    fontScale === 'sm'
      ? 'text-[1.125rem]'
      : fontScale === 'lg'
        ? 'text-[1.375rem]'
        : 'text-[1.25rem]';
  const readingBodyClass = comfortMode
    ? `${bodySizeClass} font-['Georgia','Noto_Sans_Tamil','Nirmala_UI','Latha',serif] text-[#292524]`
    : `${bodySizeClass} text-slate-700`;

  const completedSet = useMemo(
    () => new Set(progress.completedTheorySubtopics || []),
    [progress.completedTheorySubtopics],
  );
  const revisedCount = THEORY_NOTES.filter((n) => completedSet.has(n.id)).length;
  const unreadCount = THEORY_NOTES.length - revisedCount;
  const revisedPct = Math.round((revisedCount / THEORY_NOTES.length) * 100);
  const hasFullTheory = Boolean(
    progress.unlockedModules.complete_pass ||
      progress.unlockedModules.theory ||
      progress.unlockedModules.theory_quiz_combo,
  );
  const catalog = getDynamicModuleCatalog(pricing);
  const completeUpgradeInfo = getEffectiveCompletePassPrice(progress.unlockedModules, pricing);
  const comboUpgradeInfo = getEffectiveComboPrice(progress.unlockedModules, pricing);
  const hasAnyPaid = Boolean(
    progress.unlockedModules.complete_pass ||
      progress.unlockedModules.quiz ||
      progress.unlockedModules.theory ||
      progress.unlockedModules.practical,
  );

  // ================= VISUAL MICRO-LEARNING READER =================
  if (selectedSubtopicId) {
    const note = THEORY_NOTES_BY_ID[selectedSubtopicId];
    if (!note) {
      return (
        <div className="space-y-3 px-4 pb-6 pt-3">
          <button
            type="button"
            onClick={() => onSelectSubtopic(null)}
            className="tap-press inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-200/80 px-3 py-1.5 text-xs font-bold text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Theory
          </button>
          <div className="card-bento p-5 text-center text-xs font-semibold text-slate-600">
            Selected topic could not be found. Return to the topics list to continue.
          </div>
        </div>
      );
    }

    const unlocked = isTheoryUnlocked(note.id, progress.unlockedModules);
    if (!unlocked) {
      return (
        <div className="space-y-3 px-4 pb-6 pt-3">
          <button
            type="button"
            onClick={() => onSelectSubtopic(null)}
            className="tap-press inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-200/80 px-3.5 text-xs font-bold text-slate-800"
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
    const isFree = FREE_THEORY_IDS.has(note.id);
    const matchingQuiz = manifest.modules.units.find((q) => q.quiz_id === note.id);
    const noteIdx = THEORY_NOTES.findIndex((n) => n.id === note.id);
    const prevNote = noteIdx > 0 ? THEORY_NOTES[noteIdx - 1] : null;
    const nextNote =
      noteIdx >= 0 && noteIdx < THEORY_NOTES.length - 1 ? THEORY_NOTES[noteIdx + 1] : null;
    const visual = buildVisualTheoryData(note);
    const positionPct = Math.round(((noteIdx + 1) / THEORY_NOTES.length) * 100);

    return (
      <div className={`flex min-h-full flex-col transition-colors ${comfortMode ? 'reading-comfort' : 'bg-[#F8FAFC]'}`}>
        {/* Sticky Compact Top Reading Bar with >=44/48dp Controls + Prominent EN / தமிழ் Pill */}
        <div
          className={`sticky top-0 z-10 border-b px-3 pb-1.5 pt-2 backdrop-blur-md ${
            comfortMode
              ? 'border-[#e7dfd0] bg-[#fbf8f1]/95'
              : 'border-slate-200/90 bg-white/95'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => onSelectSubtopic(null)}
              className={`tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-extrabold ${
                comfortMode
                  ? 'bg-[#efe8d8] text-[#292524]'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Topics
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              <div
                className={`inline-flex items-center rounded-xl ring-1 ${
                  comfortMode
                    ? 'bg-[#f4eee0] ring-[#dfd5c0]'
                    : 'bg-slate-100/90 ring-slate-200'
                }`}
                role="group"
                aria-label="Text size controls"
              >
                <button
                  type="button"
                  aria-label="Decrease text size"
                  disabled={fontScale === 'sm'}
                  onClick={() => updateFontScale(fontScale === 'lg' ? 'md' : 'sm')}
                  className="flex min-h-[48px] min-w-[44px] items-center justify-center rounded-l-xl text-xs font-black text-slate-800 disabled:opacity-35"
                >
                  A-
                </button>
                <button
                  type="button"
                  aria-label="Reset text size to default"
                  disabled={fontScale === 'md'}
                  onClick={() => updateFontScale('md')}
                  className="flex min-h-[48px] min-w-[44px] items-center justify-center text-[11px] font-bold text-slate-600 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Increase text size"
                  disabled={fontScale === 'lg'}
                  onClick={() => updateFontScale(fontScale === 'sm' ? 'md' : 'lg')}
                  className="flex min-h-[48px] min-w-[44px] items-center justify-center rounded-r-xl text-xs font-black text-[#05166E] disabled:opacity-35"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                aria-pressed={comfortMode}
                aria-label="Toggle warm reading comfort mode"
                onClick={toggleComfortMode}
                className={`tap-press flex min-h-[48px] min-w-[44px] items-center justify-center rounded-xl ring-1 transition-colors ${
                  comfortMode
                    ? 'bg-amber-200 text-amber-950 ring-amber-400'
                    : 'bg-slate-100 text-slate-700 ring-slate-200'
                }`}
              >
                <SunMedium className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openGlossary(note.unit)}
              className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-50 px-3 text-[12px] font-extrabold text-rose-800 ring-1 ring-inset ring-rose-300/90 shadow-2xs"
            >
              <Languages className="h-4 w-4 shrink-0 text-rose-700" />
              <span>EN / தமிழ்</span>
              <span className="rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-rose-700 ring-1 ring-rose-200/80">
                Glossary
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenFullPdf()}
              className="tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 px-3 text-[12px] font-extrabold text-[#05166E] ring-1 ring-inset ring-indigo-200"
            >
              <FileText className="h-3.5 w-3.5 text-[#05166E]" />
              <span>PDF</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-black leading-none text-emerald-800">
                304p
              </span>
            </button>
          </div>

          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#05166E] to-emerald-500 transition-all duration-300"
              style={{ width: `${positionPct}%` }}
            />
          </div>
        </div>

        {/* Scrollable Micro-Learning Feed */}
        <div className="flex-1 space-y-3.5 px-4 pb-24 pt-3">
          {/* 1. Topic Hero Header */}
          <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-4 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-lg bg-white/15 px-2 py-0.5 text-[11.5px] font-black tracking-wide text-amber-300 ring-1 ring-white/20">
                  {note.id}
                </span>
                <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[11.5px] font-bold text-blue-100">
                  Unit {note.unit}
                </span>
                {isFree && (
                  <span className="rounded-lg bg-emerald-400 px-2 py-0.5 text-[11.5px] font-black uppercase text-slate-950">
                    FREE
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-blue-100">
                <Clock className="h-3 w-3 text-amber-300" /> ~{note.readMinutes} min read
              </span>
            </div>

            <h1 className={`mt-2.5 font-black leading-snug tracking-tight ${headingScaleClass}`}>
              {note.title}
            </h1>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] font-bold text-blue-200">
              <span>
                Topic {noteIdx + 1} of {THEORY_NOTES.length}
              </span>
              {isDone ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2 py-0.5 text-emerald-200 ring-1 ring-emerald-300/40">
                  <CheckCircle2 className="h-3 w-3" /> Revised ✓
                </span>
              ) : (
                <span className="tabular-nums">{positionPct}% through syllabus</span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-300"
                style={{ width: `${positionPct}%` }}
              />
            </div>
          </div>

          {/* 1b. Plain-English "Big Idea" Card */}
          <div
            className={`rounded-2xl border p-4 ${
              comfortMode
                ? 'border-[#e0d3b8] bg-[#fffdf8]'
                : 'border-indigo-200 bg-indigo-50/75'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11.5px] font-black uppercase tracking-wider text-[#05166E]">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> The Big Idea
              </div>
              {comfortMode && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                  Warm Serif Mode
                </span>
              )}
            </div>
            <p className={`mt-1.5 font-semibold ${readingBodyClass}`}>
              {visual.concepts[0]?.body ||
                visual.concepts[0]?.subItems?.[0] ||
                note.title}
            </p>
          </div>

          {/* 1c. Illustrated Visual Diagram / Concept Map (100% Offline, Tap to Enlarge) */}
          <TheoryVisualDiagrams
            subtopicId={note.id}
            caption={visual.visualCaption}
            onZoom={() => setDiagramZoomOpen(true)}
          />

          {/* 1c-bis. Official COA Theory Book Concept Diagrams & Flowcharts (WebP + Lightbox) */}
          {(() => {
            const bookVisuals = getTheoryBookVisuals(note.id).filter(
              (v) => !failedVisualIds[v.id],
            );
            if (!bookVisuals.length) return null;
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Concept Diagrams &amp; Flowcharts ({bookVisuals.length})
                  </span>
                  <span className="text-[11px] font-bold text-indigo-600">Tap to zoom</span>
                </div>
                {bookVisuals.map((v) => (
                  <div key={v.id} className="card-bento overflow-hidden border-indigo-200/80 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3 py-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black uppercase ${
                            v.type === 'flowchart'
                              ? 'bg-emerald-100 text-emerald-800'
                              : v.type === 'plate'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {v.type}
                        </span>
                        <span className="truncate text-[12.5px] font-extrabold text-slate-900">
                          {v.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenFullPdf(v.bookPage)}
                        className="tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 px-3 text-[11.5px] font-extrabold text-[#05166E] ring-1 ring-indigo-200/90"
                      >
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        From Theory Book · p. {v.bookPage}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLightboxVisual(v)}
                      aria-label={`Zoom into ${v.title}`}
                      className="group relative block w-full bg-white p-2 text-left"
                    >
                      <img
                        src={v.src}
                        alt={v.title}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedVisualIds((prev) => ({ ...prev, [v.id]: true }))
                        }
                        className="mx-auto block h-auto w-full rounded-xl object-contain"
                      />
                      <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-[#05166E]/88 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md backdrop-blur-xs">
                        <ZoomIn className="h-3 w-3 text-amber-300" /> Zoom
                      </span>
                    </button>
                    <p className="border-t border-slate-100 bg-indigo-50/45 px-3 py-2 text-[12px] font-medium leading-snug text-slate-700">
                      {v.caption}
                    </p>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* 1d. Expandable Worked Exam Example (when present for this subtopic) */}
          {visual.example && (
            <div className="card-bento overflow-hidden border-emerald-200">
              <button
                type="button"
                aria-expanded={exampleExpanded}
                onClick={() => setExampleExpanded((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between gap-2 bg-emerald-50/75 px-3.5 py-2.5 text-left"
              >
                <span className="text-xs font-black uppercase tracking-wider text-emerald-900">
                  Worked Example • {visual.example.title}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-emerald-700 transition-transform ${
                    exampleExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {exampleExpanded && (
                <div className="space-y-2 p-3.5">
                  <ol className={`list-decimal space-y-1.5 pl-5 font-medium ${readingBodyClass}`}>
                    {visual.example.steps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                  <div className={`rounded-xl bg-emerald-50 px-3 py-2 font-bold text-emerald-950 ring-1 ring-emerald-200 ${bodySizeClass}`}>
                    {visual.example.answer}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Key Concept Cards (One-by-One Stacked Flashcards — Zero "•" Paragraphs) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Key Concepts ({visual.concepts.length})
              </h2>
              <span className="text-[11.5px] font-bold text-indigo-600">Swipe &amp; scan</span>
            </div>

            {visual.concepts.map((card, i) => (
              <div
                key={i}
                className="card-bento p-3.5 transition-transform"
              >
                <div className="flex items-start gap-2.5">
                  <span className="tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-black text-[#05166E] ring-1 ring-indigo-100">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-black leading-snug text-slate-900">
                      {card.term}
                    </h3>
                    {card.subItems && card.subItems.length > 0 ? (
                      <div className="mt-2 space-y-1.5">
                        {card.subItems.map((sub, sIdx) => (
                          <div
                            key={sIdx}
                            className={`flex items-start gap-2 rounded-xl px-2.5 py-2 ring-1 ${
                              comfortMode
                                ? 'bg-[#f6f1e6] ring-[#e4dac5]'
                                : 'bg-slate-50 ring-slate-200/70'
                            } ${readingBodyClass}`}
                          >
                            <span className="tabular-nums mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-indigo-100 font-sans text-[11.5px] font-black text-[#05166E]">
                              {sIdx + 1}
                            </span>
                            <span className="font-medium leading-snug">{sub}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className={`mt-1.5 ${readingBodyClass}`}>
                        {card.body}
                      </p>
                    )}
                  </div>
                </div>

                {card.hook && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-50/90 px-3 py-2 ring-1 ring-amber-200/80">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p className={`font-semibold text-amber-950 ${bodySizeClass}`}>
                      <span className="font-black text-amber-800">Memory Hook: </span>
                      {card.hook}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 3. Linux Command Chips (U2-ST5 special tactile terminal grid) */}
          {visual.commands.length > 0 && (
            <div className="card-bento border-slate-300 bg-slate-900 p-4 text-white">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <Terminal className="h-3.5 w-3.5" /> Quick Linux Command Cheat Grid
              </div>
              <div className="grid grid-cols-2 gap-2">
                {visual.commands.map((item) => (
                  <div
                    key={item.cmd}
                    className="rounded-xl bg-white/8 px-2.5 py-2 ring-1 ring-white/10"
                  >
                    <code className="font-mono text-[11.5px] font-extrabold text-amber-300">
                      {item.cmd}
                    </code>
                    <div className="mt-0.5 text-[11.5px] leading-snug text-slate-300">
                      {item.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Keyboard Shortcut Keycap Pills */}
          {visual.shortcuts.length > 0 && (
            <div className="card-bento border-blue-200 bg-gradient-to-br from-blue-50/80 to-white p-4">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#05166E]">
                <Keyboard className="h-3.5 w-3.5 text-blue-600" /> Must-Know Shortcuts
              </div>
              <div className="space-y-2">
                {visual.shortcuts.map((sc, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-2xs ring-1 ring-blue-100"
                  >
                    <div className="flex flex-wrap items-center gap-1">
                      {sc.keys.map((k, kIdx) => (
                        <React.Fragment key={kIdx}>
                          <kbd className="rounded-md border-b-2 border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-[11.5px] font-black text-[#05166E] shadow-2xs">
                            {k}
                          </kbd>
                          {kIdx < sc.keys.length - 1 && (
                            <span className="text-[11.5px] font-bold text-slate-500">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                    {sc.label && (
                      <span className="text-[11px] font-bold text-slate-700">{sc.label}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Quick 2-Column Comparison Card */}
          {visual.comparison && (
            <div className="card-bento overflow-hidden border-indigo-200">
              <div className="border-b border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#05166E]">
                  ⚡ {visual.comparison.title}
                </h3>
              </div>
              <div className="grid grid-cols-2 divide-x divide-slate-200 bg-slate-50 px-1 py-1.5 text-center text-[11.5px] font-black uppercase tracking-wide text-slate-700">
                <div>{visual.comparison.leftHeader}</div>
                <div>{visual.comparison.rightHeader}</div>
              </div>
              <div className="divide-y divide-slate-100">
                {visual.comparison.rows.map((r, rIdx) => (
                  <div
                    key={rIdx}
                    className={`grid grid-cols-2 divide-x divide-slate-100 ${bodySizeClass}`}
                  >
                    <div className="px-3 py-2 font-medium text-slate-800">{r.left}</div>
                    <div className="px-3 py-2 font-medium text-slate-800">{r.right}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. Constructive Amber DoTE Exam Trap Callout */}
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-xs">
            <div className="flex items-center gap-1.5 text-[11.5px] font-black uppercase tracking-wider text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
              DoTE Exam Trap (Watch Out!)
            </div>
            <p className={`mt-1.5 font-semibold text-slate-900 ${bodySizeClass}`}>
              {note.examTip}
            </p>
            <p className="mt-1.5 text-[11.5px] font-bold text-amber-800">
              Tip: 40% of Paper I marks come from Two-Statement MCQs testing these exact details.
            </p>
          </div>

          {/* 7. Quick 1-Line "Remember This" Cheat-Sheet Strip */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-black uppercase tracking-wider text-emerald-800">
              <Zap className="h-3.5 w-3.5 text-emerald-600" /> 30-Second Last-Day Revision
            </div>
            <ul className="space-y-1.5">
              {visual.cheatSheet.map((line, i) => (
                <li
                  key={i}
                  className={`flex items-start gap-2 font-semibold text-emerald-950 ${bodySizeClass}`}
                >
                  <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 8. Playful Curiosity Quiz Teaser Card */}
          {matchingQuiz && (
            <div className="rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-[11.5px] font-black uppercase tracking-wider text-[#05166E]">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Ready for the Challenge?
              </div>
              <p className={`mt-1.5 font-bold text-slate-900 ${bodySizeClass}`}>
                {visual.quizTeaser}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px] font-bold text-indigo-700">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5">
                  Target: {visual.targetScore}+ / 30
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                  Instant Score &amp; Review
                </span>
              </div>
            </div>
          )}

          {/* 9. Free Preview Celebration + Complete Pass Hero Conversion Card (Hidden in Play Store Reader Mode) */}
          {!PLAY_STORE_READER_MODE && isFree && isDone && !hasAnyPaid && (
            <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25 ring-2 ring-amber-400/20">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black uppercase text-slate-950">
                    <Crown className="h-3 w-3 shrink-0" /> BEST VALUE • ALL-IN-ONE
                  </span>
                  {catalog.complete_pass.savingsBadge && (
                    <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                      {catalog.complete_pass.savingsBadge}
                    </span>
                  )}
                </div>
                <div className="ml-auto shrink-0 text-right">
                  {completeUpgradeInfo.mrp > completeUpgradeInfo.price && (
                    <div className="tabular-nums text-[11px] font-bold text-blue-200/85 line-through">₹{completeUpgradeInfo.mrp}</div>
                  )}
                  <div className="tabular-nums text-xl font-black leading-tight text-amber-300">₹{completeUpgradeInfo.price}</div>
                </div>
              </div>
              <div className="mt-2 inline-flex flex-wrap items-center rounded-full bg-amber-300/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
                {catalog.complete_pass.valuePill}
              </div>
              <h3 className="mt-2 text-base font-black leading-snug">
                First Topic Mastered! Unlock All 31 Topics &amp; More
              </h3>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-amber-100">
                {completeUpgradeInfo.label}
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-blue-100">
                112-Page Practical PDF + 304-Page Theory Book PDF + 31 Visual Theory Notes + 62 Quizzes (2,030 Exam Qs).
              </p>
              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('complete_pass')}
                className="tap-press mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3 text-xs font-black text-[#05166E] shadow-md disabled:opacity-60"
              >
                <Crown className="h-4 w-4 shrink-0" />
                Unlock All-in-One Complete Pass — ₹{completeUpgradeInfo.price}
              </button>
              <p className="mt-2 text-center text-[11px] font-semibold text-blue-100/95">
                {COA_TRUST_LINE}
              </p>
            </div>
          )}

          {/* Subtle Prev / Next Navigation */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {prevNote ? (
              <button
                type="button"
                onClick={() => onSelectSubtopic(prevNote.id)}
                className="tap-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-2xs"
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
                className="tap-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-[#05166E] shadow-2xs"
              >
                Next: {nextNote.id} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span />
            )}
          </div>
        </div>

        {/* 10. Sticky Thumb-Zone Bottom Action Bar */}
        <div
          className={`safe-pb sticky bottom-0 z-10 border-t px-4 pt-2.5 backdrop-blur-md ${
            comfortMode
              ? 'border-[#e7dfd0] bg-[#fbf8f1]/95'
              : 'border-slate-200/90 bg-white/95'
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleComplete(note.id)}
              className={`tap-press flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-3 text-xs font-extrabold transition-all ${
                isDone
                  ? 'border-2 border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border border-emerald-200 bg-emerald-700 text-white shadow-xs'
              }`}
            >
              {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
              {isDone ? 'Read ✓' : 'Mark Read'}
            </button>

            {matchingQuiz && (
              <button
                type="button"
                onClick={() => onOpenQuiz(matchingQuiz)}
                className="tap-press flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] py-3 text-xs font-black text-white shadow-md shadow-blue-950/20"
              >
                Take Quiz ({matchingQuiz.question_count} Qs)
                <ArrowRight className="h-4 w-4 text-amber-300" />
              </button>
            )}
          </div>
        </div>

        {/* Official Theory Book Visual Lightbox Modal */}
        <VisualLightboxModal
          visual={lightboxVisual}
          onClose={() => setLightboxVisual(null)}
          onOpenBookPage={(pg) => onOpenFullPdf(pg)}
          bookUnlocked={hasFullTheory}
        />

        {/* Bilingual EN / தமிழ் Glossary Drawer */}
        {renderGlossaryDrawer()}

        {/* Diagram Enlarge / Zoom Modal (dismisses cleanly with Android Back!) */}
        {diagramZoomOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged visual diagram"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDiagramZoomOpen(false);
            }}
          >
            <div className="shell-scroll modal-max-h w-full max-w-lg overflow-auto rounded-3xl bg-white p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <span className="text-sm font-extrabold text-[#05166E]">
                  {note.id} Visual Guide
                </span>
                <button
                  type="button"
                  aria-label="Close enlarged visual"
                  onClick={() => setDiagramZoomOpen(false)}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="origin-top scale-[1.03] pb-2">
                <TheoryVisualDiagrams
                  subtopicId={note.id}
                  caption={visual.visualCaption}
                  zoomed
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= MAIN THEORY INDEX VIEW =================
  const matchesFilter = (id: string) => {
    const done = completedSet.has(id);
    if (filterMode === 'unread') return !done;
    if (filterMode === 'revised') return done;
    return true;
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Progress Hero + Seamless Mode Toggle */}
      <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-4 text-white shadow-lg shadow-blue-950/15">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-[20px] font-black tracking-tight min-[360px]:text-[21px]">Study Theory &amp; Notes</h1>
            <p className="mt-0.5 text-[12.5px] font-medium text-blue-100">
              Visual flashcards → Shortcuts → Quiz traps
            </p>
          </div>
          <span className="tabular-nums shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-extrabold text-amber-300 ring-1 ring-white/20">
            {revisedCount}/{THEORY_NOTES.length} Mastered
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-300"
            style={{ width: `${revisedPct}%` }}
          />
        </div>

        {/* Seamless Mode Switch: Subtopic Notes vs Live 304-Page Theory PDF */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/10 p-1">
          <div className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white text-[11px] font-extrabold text-[#05166E] shadow-xs">
            <BookMarked className="h-3.5 w-3.5" /> Study Notes (31)
          </div>
          <button
            type="button"
            onClick={() => onOpenFullPdf()}
            className="tap-press flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-[11px] font-extrabold text-white transition-colors hover:bg-white/10"
          >
            {hasFullTheory ? (
              <FileText className="h-3.5 w-3.5 text-amber-200" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span>Theory PDF</span>
            <span className="rounded bg-emerald-400/25 px-1.5 py-0.5 text-[11px] font-black text-emerald-100">
              304p
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openGlossary('all')}
          className="tap-press mt-2.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-amber-300/22 via-white/16 to-rose-300/22 px-3.5 text-[12px] font-extrabold text-white ring-1 ring-amber-300/45 transition-colors hover:bg-white/25"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Languages className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="truncate">EN / தமிழ் Glossary ({TOTAL_GLOSSARY_COUNT})</span>
          </span>
          <span className="shrink-0 rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black uppercase text-slate-950">
            U1 Free
          </span>
        </button>
      </div>

      {/* Smart Upgrade Banner for Partial Owners Missing Theory (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && !hasFullTheory && (progress.unlockedModules.quiz || progress.unlockedModules.practical) && (
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-4 text-white shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
              <Crown className="h-3 w-3 shrink-0" /> {completeUpgradeInfo.creditLabel}
            </span>
            <div className="ml-auto shrink-0 text-right">
              <span className="tabular-nums mr-1.5 text-[11px] font-bold text-blue-200/80 line-through">
                ₹{completeUpgradeInfo.mrp}
              </span>
              <span className="tabular-nums text-base font-black text-amber-300">
                Pay only ₹{completeUpgradeInfo.price}
              </span>
            </div>
          </div>
          <div className="mt-2 text-sm font-extrabold leading-snug">
            Complete Your All-in-One Pass
          </div>
          <div className="mt-0.5 text-[11.5px] font-medium text-blue-100">
            {completeUpgradeInfo.label}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={paymentBusyKey !== null}
              onClick={() => onBuyModule('complete_pass')}
              className="tap-press min-h-[44px] flex-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-[#05166E] disabled:opacity-60"
            >
              Complete Pass — ₹{completeUpgradeInfo.price}
            </button>
            {progress.unlockedModules.quiz && !progress.unlockedModules.practical && (
              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('theory_quiz_combo')}
                className="tap-press min-h-[44px] rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-60"
              >
                Theory Only — ₹{comboUpgradeInfo.price}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Resume Reading Card (Persists last opened topic across restarts) */}
      {progress.lastTheorySubtopicId &&
        THEORY_NOTES_BY_ID[progress.lastTheorySubtopicId] &&
        isTheoryUnlocked(progress.lastTheorySubtopicId, progress.unlockedModules) && (
          <button
            type="button"
            onClick={() => onSelectSubtopic(progress.lastTheorySubtopicId!)}
            className="card-bento tap-press flex w-full items-center justify-between gap-3 border-indigo-200 bg-indigo-50/70 p-3.5 text-left"
          >
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                Resume Reading
              </div>
              <div className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900">
                {progress.lastTheorySubtopicId}:{' '}
                {getSubtopicShortTitle(
                  progress.lastTheorySubtopicId,
                  THEORY_NOTES_BY_ID[progress.lastTheorySubtopicId].title,
                )}
              </div>
            </div>
            <span className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-[#05166E] px-3.5 text-xs font-extrabold text-white shadow-2xs">
              Open <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
            </span>
          </button>
        )}

      {/* Filter Pills: All | To Read | Revised ✓ */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `All (${THEORY_NOTES.length})` },
            { id: 'unread', label: `To Read (${unreadCount})` },
            { id: 'revised', label: `Revised ✓ (${revisedCount})` },
          ] as const
        ).map((chip) => {
          const active = filterMode === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterMode(chip.id)}
              className={`tap-press min-h-[44px] rounded-full px-3.5 py-1.5 text-[11.5px] font-extrabold transition-all ${
                active
                  ? 'bg-[#05166E] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Unit-Wise Cards with Thin Progress Bars */}
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
          const unitNotesAll = THEORY_NOTES.filter((n) => n.unit === unitNum);
          const unitNotes = unitNotesAll.filter((n) => matchesFilter(n.id));
          if (filterMode !== 'all' && unitNotes.length === 0) return null;
          const doneInUnit = unitNotesAll.filter((n) => completedSet.has(n.id)).length;
          const unitPct = Math.round((doneInUnit / unitNotesAll.length) * 100);
          const isOpen = filterMode !== 'all' || expandedUnit === unitNum;

          return (
            <div
              key={unitNum}
              className="card-bento overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedUnit(isOpen && filterMode === 'all' ? 0 : unitNum)}
                className="flex w-full items-center justify-between gap-2.5 p-3.5 text-left active:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[11.5px] font-black text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
                      U{unitNum}
                    </span>
                    <span className="text-[15.5px] font-semibold leading-snug text-[#0F172A]">
                      {UNIT_NAMES[unitNum]}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${unitPct}%` }}
                      />
                    </div>
                    <span className="tabular-nums shrink-0 text-[11.5px] font-bold text-slate-500">
                      {doneInUnit}/{unitNotesAll.length}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-extrabold text-slate-700">
                  {filterMode !== 'all' ? `${unitNotes.length}` : isOpen ? 'Hide' : 'Open'}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-2 border-t border-slate-100 bg-slate-50/75 p-3">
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
                        className={`tap-press flex w-full items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                          isFree
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : unlocked
                              ? 'border-slate-200 bg-white'
                              : 'border-amber-200/80 bg-white/90'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isDone ? (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/80">
                              <CheckCircle2 className="h-4.5 w-4.5" strokeWidth={2} />
                            </span>
                          ) : unlocked ? (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-400 ring-1 ring-inset ring-indigo-100">
                              <Circle className="h-4 w-4" strokeWidth={1.9} />
                            </span>
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80">
                              <Lock className="h-4 w-4" strokeWidth={1.9} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11.5px] font-black text-indigo-700">
                                {note.id}
                              </span>
                              <span className="text-[11.5px] font-semibold text-slate-500">
                                ~{note.readMinutes}m
                              </span>
                              {isFree && (
                                <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[11.5px] font-black uppercase text-white">
                                  FREE Preview
                                </span>
                              )}
                              {isDone && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11.5px] font-extrabold text-emerald-800">
                                  Read ✓
                                </span>
                              )}
                              {quizRec && (
                                <span className="tabular-nums rounded bg-blue-50 px-1.5 py-0.5 text-[11.5px] font-bold text-blue-800">
                                  {quizRec.score >= Math.ceil(quizRec.maxMarks * 0.4)
                                    ? `Quiz Passed ✓ (${quizRec.score}/${quizRec.maxMarks})`
                                    : `Best: ${quizRec.score}/${quizRec.maxMarks}`}
                                </span>
                              )}
                              {unlocked && !isDone && !quizRec && !isFree && (
                                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11.5px] font-bold text-indigo-700">
                                  Up Next →
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[13px] font-bold leading-snug text-slate-900">
                              {getSubtopicShortTitle(note.id, note.title)}
                            </div>
                            {!unlocked && (
                              <div className="mt-0.5 text-[11.5px] font-semibold text-amber-700">
                                {PLAY_STORE_READER_MODE
                                  ? 'Included with your enrolled student account'
                                  : 'Includes flashcards + exam traps + quiz'}
                              </div>
                            )}
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-extrabold ${
                            unlocked
                              ? 'bg-indigo-50 text-[#05166E]'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {unlocked ? (isDone ? 'Revise' : 'Read') : PLAY_STORE_READER_MODE ? 'Locked' : 'Unlock'}
                          <ChevronRight className="h-3 w-3" />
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
          <div className="card-bento p-6 text-center text-xs font-semibold text-slate-500">
            {filterMode === 'unread'
              ? 'Amazing! You have mastered all 31 subtopics.'
              : 'No topics marked as revised yet. Tap "Read" on any subtopic to begin.'}
          </div>
        )}
      </div>

      {/* Bilingual EN / தமிழ் Glossary Drawer */}
      {renderGlossaryDrawer()}
    </div>
  );
};
