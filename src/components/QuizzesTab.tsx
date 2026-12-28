import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Crown,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  History,
  Landmark,
  Layers,
  Lock,
  Monitor,
  MonitorCheck,
  Presentation,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import type { BankManifest, QuizEntry, StoredProgress } from '../types/coa';
import { UNIT_NAMES } from '../types/coa';
import {
  FREE_QUIZ_IDS,
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
  isQuizUnlocked,
  subscribeCoaPricing,
} from '../lib/phonepeService';

const UNIT_STYLE: Record<
  number,
  { Icon: LucideIcon; bg: string }
> = {
  1: { Icon: Cpu, bg: 'bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80' },
  2: { Icon: Monitor, bg: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200/80' },
  3: { Icon: FileText, bg: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80' },
  4: { Icon: FileSpreadsheet, bg: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80' },
  5: { Icon: Presentation, bg: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80' },
  6: { Icon: Building2, bg: 'bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/80' },
  7: { Icon: Globe, bg: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80' },
};

export type QuizSection = 'units' | 'pyq' | 'govt_model' | 'model_tests';

interface QuizzesTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  initialSection: QuizSection | null;
  onClearInitialSection: () => void;
  onStartQuiz: (entry: QuizEntry, openReview?: boolean) => void;
  onRequestUnlockQuiz: () => void;
  onOpenTheorySubtopic?: (subtopicId: string) => void;
  onOpenCbtSimulator?: (initialMockNumber?: number | null) => void;
  registerBackHandler?: (fn: () => boolean) => void;
}

export const QuizzesTab: React.FC<QuizzesTabProps> = ({
  manifest,
  progress,
  initialSection,
  onClearInitialSection,
  onStartQuiz,
  onRequestUnlockQuiz,
  onOpenTheorySubtopic,
  onOpenCbtSimulator,
  registerBackHandler,
}) => {
  const [selectedSection, setSelectedSection] = useState<QuizSection | null>(initialSection);
  const [expandedUnit, setExpandedUnit] = useState<number | null>(1);
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());

  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);

  const catalog = getDynamicModuleCatalog(pricing);
  const completeInfo = getEffectiveCompletePassPrice(progress.unlockedModules, pricing);
  const comboInfo = getEffectiveComboPrice(progress.unlockedModules, pricing);

  useEffect(() => {
    if (initialSection) setSelectedSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (selectedSection) {
        setSelectedSection(null);
        onClearInitialSection();
        return true;
      }
      return false;
    });
  }, [registerBackHandler, selectedSection, onClearInitialSection]);

  const openSection = (sec: QuizSection) => {
    setSelectedSection(sec);
  };

  const goBack = () => {
    setSelectedSection(null);
    onClearInitialSection();
  };

  const countDone = (list: QuizEntry[]) =>
    list.filter((q) => progress.bestScores[q.quiz_id]).length;

  const renderQuizCard = (entry: QuizEntry, badgeLabel?: string, isExamStyle = false) => {
    const rec = progress.bestScores[entry.quiz_id];
    const passMark = Math.ceil(entry.max_marks * 0.4);
    const passed = rec ? rec.score >= passMark : false;
    const isFree = FREE_QUIZ_IDS.has(entry.quiz_id);
    const unlocked = isQuizUnlocked(entry.quiz_id, progress.unlockedModules);
    const isSubtopic = entry.quiz_type === 'subtopic';
    const isTheoryDone = (progress.completedTheorySubtopics || []).includes(entry.quiz_id);

    return (
      <div
        key={entry.quiz_id}
        className={`rounded-2xl border p-3.5 shadow-2xs transition-colors ${
          !unlocked
            ? 'border-slate-200 bg-slate-50/90'
            : isExamStyle
              ? 'border-blue-200 border-l-4 border-l-[#05166E] bg-gradient-to-br from-blue-50/80 via-white to-white'
              : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {badgeLabel && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                    isExamStyle
                      ? 'bg-[#05166E] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {badgeLabel}
                </span>
              )}
              {isFree ? (
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold uppercase text-emerald-800">
                  FREE
                </span>
              ) : !unlocked ? (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold uppercase text-amber-900">
                  <Lock className="h-3 w-3" strokeWidth={2} /> Locked
                </span>
              ) : null}
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <span className="tabular-nums">{entry.max_marks}M</span>
                <span>•</span>
                <Clock className="h-3 w-3" />
                <span className="tabular-nums">{entry.duration_minutes}m</span>
              </span>
            </div>
            <div className="mt-1.5 text-[15px] font-bold leading-snug text-slate-900">
              {entry.title.replace(/^U\d\s+—\s+/, '')}
            </div>
            {/* Unified Subtopic Progress: Theory Read + Best Quiz Score side-by-side */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {isSubtopic && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                    isTheoryDone
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  <BookMarked className="h-3 w-3" />
                  {isTheoryDone ? 'Theory Read ✓' : 'Theory Unread'}
                </span>
              )}
              {rec ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                    passed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Best: {rec.score}/{rec.maxMarks}
                </span>
              ) : isSubtopic ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-slate-600">
                  Quiz Pending
                </span>
              ) : null}
            </div>
            {rec && rec.attempts > 1 && (
              <div className="mt-1 text-[11.5px] text-slate-500">
                Latest: {rec.latestScore ?? rec.score}/{rec.maxMarks} • {rec.attempts} attempts
              </div>
            )}
          </div>
        </div>

        {/* Action buttons: Read Theory (subtopics) + Unlock OR Start OR View Answers + Retake */}
        <div className="mt-3 flex gap-2">
          {isSubtopic && onOpenTheorySubtopic && (
            <button
              type="button"
              onClick={() => onOpenTheorySubtopic(entry.quiz_id)}
              className={`tap-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold ${
                isTheoryDone
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-indigo-200 bg-indigo-50 text-[#05166E]'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" strokeWidth={1.9} />
              {isTheoryDone ? 'Revise' : 'Read Theory'}
            </button>
          )}
          {!unlocked ? (
            <button
              type="button"
              onClick={onRequestUnlockQuiz}
              className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#05166E] to-indigo-700 py-2.5 text-xs font-extrabold text-white shadow-xs"
            >
              <Lock className="h-3.5 w-3.5 text-amber-300" strokeWidth={2} />
              {PLAY_STORE_READER_MODE
                ? 'Account Access'
                : progress.unlockedModules.practical
                  ? `Complete Pass — Pay only ₹${completeInfo.price}`
                  : `Unlock from ₹${catalog.quiz.priceInr}`}
            </button>
          ) : rec ? (
            <>
              {Boolean(rec.lastAnswers && Object.keys(rec.lastAnswers).length > 0) && (
                <button
                  type="button"
                  onClick={() => onStartQuiz(entry, true)}
                  className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white py-2 text-xs font-bold text-blue-800 active:bg-blue-50"
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.9} /> Answers
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartQuiz(entry, false)}
                className="tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} /> Retake
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onStartQuiz(entry, false)}
              className={`tap-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white ${
                isExamStyle
                  ? 'bg-[#05166E]'
                  : 'bg-slate-900 active:bg-slate-800'
              }`}
            >
              {isExamStyle ? 'Start 50M Exam' : isFree ? 'Free Quiz' : 'Take Quiz'}
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Top-level 4 Primary Category Cards
  if (!selectedSection) {
    const cards: {
      id: QuizSection;
      title: string;
      subtitle: string;
      done: number;
      total: number;
      icon: LucideIcon;
      tone: string;
      iconBg: string;
    }[] = [
      {
        id: 'units',
        title: 'Unit-Wise Quizzes (Units 1–7)',
        subtitle: 'Subtopic practice + 50-mark unit exams',
        done: countDone(manifest.modules.units),
        total: manifest.modules.units.length,
        icon: Layers,
        tone: 'border-indigo-200/90 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/40',
        iconBg: 'bg-indigo-100/90 text-[#05166E] ring-1 ring-inset ring-indigo-200/80',
      },
      {
        id: 'pyq',
        title: 'Previous Year Questions (PYQ)',
        subtitle: 'Feb 2026 official exam batches (50M each)',
        done: countDone(manifest.modules.pyq),
        total: manifest.modules.pyq.length,
        icon: History,
        tone: 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40',
        iconBg: 'bg-emerald-100/90 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
      },
      {
        id: 'govt_model',
        title: 'Govt Model Questions',
        subtitle: 'Official unit-wise model sets (U1–U7)',
        done: countDone(manifest.modules.govt_model),
        total: manifest.modules.govt_model.length,
        icon: Landmark,
        tone: 'border-blue-200/90 bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/40',
        iconBg: 'bg-blue-100/90 text-blue-700 ring-1 ring-inset ring-blue-200/80',
      },
      {
        id: 'model_tests',
        title: 'Full Model Tests',
        subtitle: '5 timed 1-hour / 50-mark mock exams',
        done: countDone(manifest.modules.model_tests),
        total: manifest.modules.model_tests.length,
        icon: Crown,
        tone: 'border-amber-200/90 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/40',
        iconBg: 'bg-amber-100/90 text-amber-700 ring-1 ring-inset ring-amber-300/70',
      },
    ];

    return (
      <div className="space-y-3 px-4 pb-6 pt-4">
        <div>
          <h1 className="text-[20px] font-extrabold tracking-tight text-slate-900 min-[360px]:text-[21px]">
            Choose Practice Mode
          </h1>
          <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">
            {progress.unlockedModules.complete_pass
              ? PLAY_STORE_READER_MODE
                ? 'Complete COA access active — full Theory, Quizzes & Practicals unlocked.'
                : 'All-in-One Complete Pass active — full Theory, Quizzes & Practicals unlocked.'
              : progress.unlockedModules.quiz && progress.unlockedModules.theory
                ? '31 Visual Theory Notes + 304-Page Theory Book PDF + Quizzes unlocked.'
                : PLAY_STORE_READER_MODE
                  ? 'Unit 1 Subtopic 1 is available as a Free Preview. Sign in with your enrolled account for full access.'
                  : progress.unlockedModules.practical
                    ? `Practical unlocked! Upgrade Credit Applied (-₹${catalog.practical.priceInr}): Complete Pass is only ₹${completeInfo.price}.`
                    : progress.unlockedModules.quiz
                      ? `Quiz Pack unlocked. Upgrade Credit (-₹${catalog.quiz.priceInr}): pay ₹${comboInfo.price} (Combo) or ₹${completeInfo.price} (Complete Pass)!`
                      : `U1-ST1 is FREE. All-in-One Complete Pass ₹${catalog.complete_pass.priceInr}${catalog.complete_pass.mrpInr > catalog.complete_pass.priceInr ? ` (MRP ₹${catalog.complete_pass.mrpInr}${catalog.complete_pass.savingsBadge ? ` • ${catalog.complete_pass.savingsBadge}` : ''})` : ''}, Combo ₹${catalog.theory_quiz_combo.priceInr}, Practical ₹${catalog.practical.priceInr}, Quiz ₹${catalog.quiz.priceInr}.`}
          </p>
        </div>

        {/* Full Timed DoTE Paper-I CBT Simulator Launch Card */}
        {onOpenCbtSimulator && (
          <button
            type="button"
            onClick={() => onOpenCbtSimulator(null)}
            className="tap-press block w-full rounded-3xl border border-indigo-200 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-4 text-left text-white shadow-md ring-1 ring-white/10"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40">
                <MonitorCheck className="h-6 w-6" strokeWidth={1.9} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-extrabold leading-snug text-white">
                    60-Min Full CBT Simulator
                  </span>
                  <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black uppercase text-slate-950">
                    Mock #1 FREE
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-medium leading-snug text-blue-100">
                  Authentic 50-mark Paper-I: 10 MCQ + 10 Two-Stmt + 10 Match + 10 T/F with live timer, palette &amp; verdict scorecard.
                </p>
              </div>
              <ChevronRight className="mt-2 h-5 w-5 shrink-0 text-amber-300" />
            </div>
          </button>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          {cards.map((c) => {
            const Icon = c.icon;
            const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
            const shortTitle =
              c.id === 'units'
                ? 'Units 1–7'
                : c.id === 'pyq'
                  ? 'Feb 2026 PYQs'
                  : c.id === 'govt_model'
                    ? 'Govt Model'
                    : 'Model Tests';
            const shortSub =
              c.id === 'units'
                ? 'Subtopics & Exams'
                : c.id === 'pyq'
                  ? '5 Official Batches'
                  : c.id === 'govt_model'
                    ? '7 Model Sets'
                    : '5 Timed 50M Mocks';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openSection(c.id)}
                className={`tap-press flex flex-col justify-between rounded-3xl border p-4 text-left shadow-xs ${c.tone}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${c.iconBg}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <span className="tabular-nums rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-extrabold text-slate-700 ring-1 ring-slate-200/80">
                    {c.done}/{c.total}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="text-[15px] font-semibold leading-tight text-slate-900">{shortTitle}</div>
                  <div className="mt-0.5 text-[12px] font-medium text-slate-600">{shortSub}</div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-[#05166E] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Inside a Selected Section
  const sectionTitles: Record<QuizSection, string> = {
    units: 'Unit-Wise Quizzes (U1–U7)',
    pyq: 'Previous Year Questions',
    govt_model: 'Govt Model Questions',
    model_tests: 'Full Model Tests',
  };

  return (
    <div className="flex h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-sm">
        <button
          type="button"
          onClick={goBack}
          className="tap-press inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 active:bg-slate-200"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} /> All
        </button>
        <h2 className="text-[15.5px] font-bold leading-snug text-[#0F172A]">
          {sectionTitles[selectedSection]}
        </h2>
      </div>

      <div className="space-y-3 px-4 pb-6 pt-3">
        {selectedSection === 'units' &&
          [1, 2, 3, 4, 5, 6, 7].map((unitNum) => {
            const unitList = manifest.modules.units.filter((q) => q.unit === unitNum);
            const subtopics = unitList.filter((q) => q.quiz_type === 'subtopic');
            const exams = unitList.filter((q) => q.quiz_type === 'unit_exam');
            const done = countDone(unitList);
            const isOpen = expandedUnit === unitNum;

            return (
              <div
                key={unitNum}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedUnit(isOpen ? null : unitNum)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 p-3.5 text-left active:bg-slate-50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {(() => {
                      const style = UNIT_STYLE[unitNum] ?? UNIT_STYLE[1];
                      const UIcon = style.Icon;
                      return (
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${style.bg}`}
                        >
                          <UIcon className="h-5 w-5" strokeWidth={1.9} />
                        </span>
                      );
                    })()}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="shrink-0 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          U{unitNum}
                        </span>
                        <span className="text-[15px] font-bold leading-snug text-[#0F172A]">
                          {UNIT_NAMES[unitNum]}
                        </span>
                        {unitNum === 6 && (
                          <span className="shrink-0 rounded-full bg-teal-100 px-1.5 py-0.5 text-[11px] font-extrabold uppercase text-teal-800">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#05166E] transition-all duration-300"
                            style={{ width: `${unitList.length ? Math.round((done / unitList.length) * 100) : 0}%` }}
                          />
                        </div>
                        <span className="tabular-nums shrink-0 text-[11px] font-bold text-slate-500">
                          {done}/{unitList.length}
                        </span>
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
                  <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/70 p-3">
                    {subtopics.map((st, idx) => renderQuizCard(st, `Part ${idx + 1}`, false))}
                    {exams.map((ex, idx) =>
                      renderQuizCard(ex, `50M Exam ${idx + 1}`, true),
                    )}
                  </div>
                )}
              </div>
            );
          })}

        {selectedSection === 'pyq' &&
          manifest.modules.pyq.map((q) => renderQuizCard(q, 'PYQ', true))}

        {selectedSection === 'govt_model' &&
          manifest.modules.govt_model.map((q) => renderQuizCard(q, `Unit ${q.unit}`, false))}

        {selectedSection === 'model_tests' &&
          manifest.modules.model_tests.map((q, idx) =>
            renderQuizCard(q, `Model ${idx + 1}`, true),
          )}
      </div>
    </div>
  );
};
