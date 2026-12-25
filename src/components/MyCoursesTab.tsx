import React, { useEffect } from 'react';
import {
  BookMarked,
  BookOpenCheck,
  CheckCircle2,
  Crown,
  ExternalLink,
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
  COA_TRUST_LINE,
  PLAY_STORE_READER_MODE,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
  openCoaWebCheckoutWithAutoLogin,
  preWarmCoaBackend,
  sanitizePaymentErrorMessage,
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

  useEffect(() => {
    if (!PLAY_STORE_READER_MODE && !hasAll) {
      preWarmCoaBackend();
    }
  }, [hasAll]);

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <h1 className="text-lg font-extrabold tracking-tight text-slate-900">My Courses</h1>
        <p className="mt-0.5 text-xs font-medium text-slate-600">
          {PLAY_STORE_READER_MODE
            ? 'Your enrolled Typing Thalaiva COA study materials'
            : 'June 2025 DoTE Syllabus • Instant Unlock • Lifetime Exam Access'}
        </p>
      </div>

      {/* Verified Trust Strip */}
      {!PLAY_STORE_READER_MODE && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/85 px-3 py-2 text-[11.5px] font-bold text-emerald-900">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Verified PhonePe UPI / GPay / Paytm • Official Typing Thalaiva</span>
        </div>
      )}

      {!PLAY_STORE_READER_MODE && progress.pendingPayment && (
        <button
          type="button"
          onClick={onVerifyPendingPayment}
          className="tap-press flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 py-2.5 text-xs font-extrabold text-amber-900"
        >
          <ShieldCheck className="h-4 w-4" />
          Verify Pending Payment (
          {COA_MODULE_CATALOG[progress.pendingPayment.moduleKey]?.shortTitle ?? 'Course'})
        </button>
      )}

      {!PLAY_STORE_READER_MODE && !hasAll && paymentError && (
        <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950">
          <p className="break-words">{sanitizePaymentErrorMessage(paymentError)}</p>
          <button
            type="button"
            onClick={() => void openCoaWebCheckoutWithAutoLogin('complete_pass')}
            className="tap-press inline-flex items-center gap-1.5 rounded-xl bg-[#05166E] px-3 py-2 text-[11.5px] font-extrabold text-amber-300"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Pay on Secure Web Checkout
          </button>
        </div>
      )}

      {/* Unlocked / Owned Courses */}
      {(hasAll || hasCombo || mods.quiz || mods.theory || mods.practical) && (
        <div className="card-bento space-y-2.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Unlocked on Your Account
            </h2>
            {hasAll && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-900">
                <Crown className="h-3 w-3 text-amber-600" /> Complete Pass
              </span>
            )}
          </div>

          {mods.quiz && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                  <BookOpenCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-snug text-emerald-950">
                    Complete Quiz Pack
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">✓ All Quizzes, PYQs &amp; Mocks</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenQuizzes}
                className="tap-press shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                Open Quizzes
              </button>
            </div>
          )}

          {mods.theory && (
            <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                  <BookMarked className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold leading-snug text-emerald-950">
                    31 Visual Theory Notes &amp; Diagrams
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">
                    ✓ All 31 Study Notes Unlocked (Theory Book PDF — Coming Soon)
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenTheoryNotes}
                  className="tap-press rounded-xl bg-emerald-600 py-1.5 text-[11px] font-extrabold text-white"
                >
                  Study Notes (31)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPdf('theory')}
                  className="tap-press rounded-xl border border-emerald-300 bg-white py-1.5 text-[11px] font-extrabold text-emerald-800"
                >
                  Open Book PDF
                </button>
              </div>
            </div>
          )}

          {mods.practical && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-snug text-emerald-950">
                    COA Practical Book PDF
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">✓ 38 Practical Exercises</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPdf('practical')}
                className="tap-press shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                Open Book
              </button>
            </div>
          )}
        </div>
      )}

      {/* Play Store Reader Mode: Companion Account Access Card (No Prices / No Buy Links) */}
      {PLAY_STORE_READER_MODE && !hasAll && (
        <div className="card-bento space-y-3 border-indigo-200 p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            Access Your Enrolled Courses
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Sign in with your registered Google email in <strong>Profile</strong> to automatically unlock your Theory Notes, Practice Quizzes, Mock Tests, and Practical Record Workbook.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenTheoryNotes}
              className="tap-press min-h-[44px] rounded-xl bg-indigo-50 text-xs font-extrabold text-[#05166E]"
            >
              Free Preview Notes
            </button>
            <button
              type="button"
              onClick={onOpenQuizzes}
              className="tap-press min-h-[44px] rounded-xl bg-[#05166E] text-xs font-extrabold text-white"
            >
              Free Preview Quiz
            </button>
          </div>
        </div>
      )}

      {/* Available Offers (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && !hasAll && (
        <div className="space-y-3">
          {/* #1 HERO OFFER: ₹149 All-in-One COA Mastery Pass */}
          <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/20">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11.5px] font-black uppercase tracking-wider text-slate-950">
                  <Crown className="h-3 w-3" />
                  {completeInfo.isUpgrade
                    ? 'Smart Upgrade • Unlock All'
                    : 'Best Choice • Complete Pass'}
                </span>
              </div>
              <span className="tabular-nums shrink-0 rounded-xl border border-amber-300/50 bg-amber-400/20 px-3 py-1 text-xl font-black text-amber-300">
                ₹{completeInfo.price}
              </span>
            </div>

            {/* Chicken Biryani Everyday-Value Pill */}
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber-300/20 px-3 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/40">
              {completeInfo.isUpgrade
                ? '✨ Smart upgrade discount already applied!'
                : COA_MODULE_CATALOG.complete_pass.valuePill}
            </div>

            <h3 className="mt-2.5 text-lg font-extrabold leading-snug tracking-tight">
              All-in-One COA Mastery Pass
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-blue-100">
              {completeInfo.isUpgrade
                ? completeInfo.label
                : COA_MODULE_CATALOG.complete_pass.valueLine}
            </p>

            <ul className="mt-3.5 space-y-2 text-xs font-semibold text-blue-50">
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
              className="tap-press mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3.5 text-sm font-black text-[#05166E] shadow-lg disabled:opacity-60"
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
                  : 'Unlock Complete Pass — ₹149'}
            </button>

            <p className="mt-2.5 text-center text-[11.5px] font-semibold text-blue-200/90">
              {COA_TRUST_LINE}
            </p>
          </div>

          <div className="flex items-center gap-1.5 px-1 pt-1">
            <ShoppingBag className="h-3.5 w-3.5 text-slate-500" />
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Or Pick an Individual Pack
            </h2>
          </div>

          {/* 2. ₹99 Theory + Quiz Combo (31 Visual Theory Notes + Quizzes) */}
          {!hasCombo && (
            <div className="card-bento border-indigo-200 p-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-900">
                      {COA_MODULE_CATALOG.theory_quiz_combo.valuePill}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11.5px] font-extrabold text-indigo-800">
                      <Sparkles className="h-2.5 w-2.5" /> Theory Book PDF — Coming Soon
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    COA Theory + Quiz Combo
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                    {comboInfo.isUpgrade
                      ? 'Pay only ₹50 more to add 31 Visual Theory Notes (Theory Book PDF — Coming Soon).'
                      : COA_MODULE_CATALOG.theory_quiz_combo.valueLine}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 rounded-xl bg-indigo-100 px-2.5 py-1 text-base font-black text-[#05166E]">
                  ₹{comboInfo.price}
                </span>
              </div>

              <ul className="mt-3 space-y-1.5 text-xs font-medium text-slate-700">
                {COA_MODULE_CATALOG.theory_quiz_combo.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('theory_quiz_combo')}
                className="tap-press mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-3 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {paymentBusyKey === 'theory_quiz_combo' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                )}
                {paymentBusyKey === 'theory_quiz_combo'
                  ? 'Opening PhonePe...'
                  : comboInfo.isUpgrade
                    ? 'Upgrade: Add 31 Theory Notes — ₹50'
                    : 'Buy Theory + Quiz Combo — ₹99'}
              </button>
              <p className="mt-2 text-center text-[11.5px] font-medium text-slate-400">
                {COA_TRUST_LINE}
              </p>
            </div>
          )}

          {/* 3. ₹99 COA Practical Workbook */}
          {!mods.practical && (
            <div className="card-bento p-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-900">
                    {COA_MODULE_CATALOG.practical.valuePill}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">COA Practical Workbook</h3>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                    {COA_MODULE_CATALOG.practical.valueLine}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 rounded-xl bg-indigo-100 px-2.5 py-1 text-base font-black text-[#05166E]">
                  ₹99
                </span>
              </div>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('practical')}
                className="tap-press mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-3 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {paymentBusyKey === 'practical' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                )}
                {paymentBusyKey === 'practical'
                  ? 'Opening PhonePe...'
                  : 'Buy Practical Workbook — ₹99'}
              </button>
              <p className="mt-2 text-center text-[11.5px] font-medium text-slate-400">
                {COA_TRUST_LINE}
              </p>
            </div>
          )}

          {/* 4. ₹49 Quiz Pack Only */}
          {!mods.quiz && (
            <div className="card-bento p-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-900">
                    {COA_MODULE_CATALOG.quiz.valuePill}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    COA Complete Quiz Pack Only
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {COA_MODULE_CATALOG.quiz.valueLine}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 rounded-xl bg-slate-100 px-2.5 py-1 text-base font-black text-slate-800">
                  ₹49
                </span>
              </div>

              <ul className="mt-2.5 space-y-1 text-xs">
                <li className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  All 2,000+ Quizzes, PYQs &amp; Full Mocks
                </li>
                <li className="flex items-center gap-1.5 text-slate-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  No Theory Study Notes
                </li>
                <li className="flex items-center gap-1.5 text-slate-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  No Theory Study Notes or PDFs
                </li>
              </ul>

              <button
                type="button"
                disabled={paymentBusyKey !== null}
                onClick={() => onBuyModule('quiz')}
                className="tap-press mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {paymentBusyKey === 'quiz' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {paymentBusyKey === 'quiz' ? 'Opening PhonePe...' : 'Buy Quizzes Only — ₹49'}
              </button>
              <p className="mt-2 text-center text-[11.5px] font-medium text-slate-400">
                {COA_TRUST_LINE}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
