import React from 'react';
import {
  BookMarked,
  BookOpenCheck,
  CheckCircle2,
  Crown,
  FileText,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { CoaModuleKey, PdfViewerKind, StoredProgress } from '../types/coa';
import {
  COA_MODULE_CATALOG,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
} from '../lib/phonepeService';

interface MyCoursesTabProps {
  progress: StoredProgress;
  paymentBusyKey: CoaModuleKey | null;
  paymentError: string | null;
  paymentMessage: string | null;
  onBuyModule: (moduleKey: CoaModuleKey) => void;
  onVerifyPendingPayment: () => void;
  onOpenPdf: (kind: PdfViewerKind) => void;
  onOpenTheoryNotes: () => void;
  onOpenQuizzes: () => void;
}

export const MyCoursesTab: React.FC<MyCoursesTabProps> = ({
  progress,
  paymentBusyKey,
  paymentError,
  paymentMessage,
  onBuyModule,
  onVerifyPendingPayment,
  onOpenPdf,
  onOpenTheoryNotes,
  onOpenQuizzes,
}) => {
  const mods = progress.unlockedModules;
  const hasAll = Boolean(mods.complete_pass || (mods.practical && mods.theory && mods.quiz));
  const hasCombo = Boolean(mods.theory && mods.quiz);
  const comboInfo = getEffectiveComboPrice(mods);
  const completeInfo = getEffectiveCompletePassPrice(mods);

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">My Courses</h1>
        <p className="text-xs text-slate-500">
          One-time payment • Instant unlock • Verified PhonePe UPI
        </p>
      </div>

      {paymentError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {paymentError}
        </div>
      )}
      {paymentMessage && (
        <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {paymentMessage}
        </div>
      )}

      {progress.pendingPayment && (
        <button
          type="button"
          onClick={onVerifyPendingPayment}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 py-2.5 text-xs font-extrabold text-amber-900 active:bg-amber-100"
        >
          <ShieldCheck className="h-4 w-4" />
          Verify Pending Payment (
          {COA_MODULE_CATALOG[progress.pendingPayment.moduleKey]?.shortTitle ?? 'Course'})
        </button>
      )}

      {/* Unlocked / Owned Courses */}
      {(hasAll || hasCombo || mods.quiz || mods.theory || mods.practical) && (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Unlocked on Your Account
            </h2>
            {hasAll && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                <Crown className="h-3 w-3 text-amber-600" /> Complete Pass
              </span>
            )}
          </div>

          {mods.quiz && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <BookOpenCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-emerald-950">
                    Complete Quiz Pack
                  </div>
                  <div className="text-[10px] font-bold text-emerald-700">✓ All Quizzes, PYQs &amp; Mocks</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenQuizzes}
                className="shrink-0 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                Open Quizzes
              </button>
            </div>
          )}

          {mods.theory && (
            <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <BookMarked className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-emerald-950">
                    Theory Notes + FREE Theory Book PDF
                  </div>
                  <div className="text-[10px] font-bold text-emerald-700">
                    ✓ All 31 Subtopic Notes &amp; Full PDF Unlocked
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenTheoryNotes}
                  className="rounded-xl bg-emerald-700 py-1.5 text-[11px] font-extrabold text-white active:bg-emerald-800"
                >
                  Study Notes (31)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPdf('theory')}
                  className="rounded-xl border border-emerald-300 bg-white py-1.5 text-[11px] font-extrabold text-emerald-800 active:bg-emerald-50"
                >
                  Open Book PDF
                </button>
              </div>
            </div>
          )}

          {mods.practical && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-emerald-950">
                    COA Practical Book PDF
                  </div>
                  <div className="text-[10px] font-bold text-emerald-700">✓ 38 Practical Exercises</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPdf('practical')}
                className="shrink-0 rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                Open Book
              </button>
            </div>
          )}
        </div>
      )}

      {/* Available Offers */}
      {!hasAll && (
        <div className="space-y-3">
          {/* #1 HERO OFFER: ₹199 All-in-One COA Mastery Pass (or Smart Upgrade ₹100 / ₹150) */}
          <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
                <Crown className="h-3 w-3" />
                {completeInfo.isUpgrade
                  ? 'Smart Upgrade • Unlock All'
                  : 'Complete Exam Pack • Best Choice'}
              </span>
              <span className="rounded-xl border border-amber-300/50 bg-amber-400/20 px-3 py-1 text-lg font-black text-amber-300">
                ₹{completeInfo.price}
              </span>
            </div>

            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-200 ring-1 ring-emerald-300/40">
              <Sparkles className="h-3 w-3" /> Less than ₹3/day • Lifetime Exam Access
            </div>

            <h3 className="mt-2.5 text-lg font-extrabold leading-snug">
              All-in-One COA Mastery Pass
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-blue-100">
              Complete Paper I Theory + Paper II Practical + All 2,000+ Quizzes &amp; PYQs in One Place.
            </p>

            <div className="mt-2.5 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
              {completeInfo.label}
            </div>

            <ul className="mt-3 space-y-1.5 text-xs font-semibold text-blue-50">
              {COA_MODULE_CATALOG.complete_pass.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              disabled={paymentBusyKey !== null}
              onClick={() => onBuyModule('complete_pass')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3.5 text-sm font-black text-[#05166E] shadow-lg active:opacity-90 disabled:opacity-60"
            >
              {paymentBusyKey === 'complete_pass' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {paymentBusyKey === 'complete_pass'
                ? 'Opening PhonePe...'
                : completeInfo.isUpgrade
                  ? `Upgrade to Complete Pass — ₹${completeInfo.price}`
                  : 'Unlock Complete COA Pass — ₹199'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-1 pt-1">
            <ShoppingBag className="h-3.5 w-3.5 text-slate-500" />
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Or Choose Individual Packs
            </h2>
          </div>

          {/* 2. ₹99 Theory + Quiz Combo (or ₹50 Smart Upgrade) */}
          {!hasCombo && (
            <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-800">
                    + FREE Full Theory Book PDF Included!
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    COA Theory + Quiz Combo
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {comboInfo.isUpgrade
                      ? 'Pay only ₹50 more to add 31 Study Notes + FREE Theory Book PDF.'
                      : 'Paper I Theory Notes + Complete Quiz Pack + FREE Theory Book PDF.'}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-indigo-100 px-2.5 py-1 text-sm font-extrabold text-[#05166E]">
                  ₹{comboInfo.price}
                </span>
              </div>

              <ul className="mt-2.5 space-y-1 text-xs font-medium text-slate-700">
                {COA_MODULE_CATALOG.theory_quiz_combo.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('theory_quiz_combo')}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-2.5 text-xs font-extrabold text-white active:opacity-90 disabled:opacity-60"
              >
                {paymentBusyKey === 'theory_quiz_combo' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                )}
                {paymentBusyKey === 'theory_quiz_combo'
                  ? 'Opening PhonePe...'
                  : comboInfo.isUpgrade
                    ? 'Upgrade: Add Notes + Free PDF — ₹50'
                    : 'Buy Combo + Free Theory PDF — ₹99'}
              </button>
            </div>
          )}

          {/* 3. ₹99 COA Practical Book */}
          {!mods.practical && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">COA Practical Book</h3>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      All 38 Practical Exercises &amp; DoTE Model Forms PDF.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-indigo-100 px-2.5 py-1 text-sm font-extrabold text-[#05166E]">
                  ₹99
                </span>
              </div>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('practical')}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-2.5 text-xs font-extrabold text-white active:opacity-90 disabled:opacity-60"
              >
                {paymentBusyKey === 'practical' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                )}
                {paymentBusyKey === 'practical'
                  ? 'Opening PhonePe...'
                  : 'Buy Practical Book — ₹99'}
              </button>
            </div>
          )}

          {/* 4. ₹49 Quiz Pack Only */}
          {!mods.quiz && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    COA Complete Quiz Pack Only
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Quizzes, Unit Exams, PYQs &amp; Full Mocks (U1-ST1 is free).
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-extrabold text-slate-800">
                  ₹49
                </span>
              </div>

              <ul className="mt-2.5 space-y-1 text-xs">
                <li className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  All 2,000+ Quizzes, PYQs &amp; Full Mocks
                </li>
                <li className="flex items-center gap-1.5 text-slate-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  No Theory Study Notes
                </li>
                <li className="flex items-center gap-1.5 text-slate-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  No Free Theory Book PDF
                </li>
              </ul>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('quiz')}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white active:bg-slate-800 disabled:opacity-60"
              >
                {paymentBusyKey === 'quiz' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {paymentBusyKey === 'quiz' ? 'Opening PhonePe...' : 'Buy Quizzes Only — ₹49'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
