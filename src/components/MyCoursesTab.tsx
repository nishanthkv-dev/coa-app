import React, { useEffect, useState } from 'react';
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
  COA_LAUNCH_TAG,
  COA_TRUST_LINE,
  PLAY_STORE_READER_MODE,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getDynamicModuleCatalog,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
  getUpgradeReassuranceText,
  openCoaWebCheckoutWithAutoLogin,
  preWarmCoaBackend,
  sanitizePaymentErrorMessage,
  subscribeCoaPricing,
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
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());
  const [lastFailedModuleKey, setLastFailedModuleKey] = useState<CoaModuleKey>('complete_pass');
  const handleBuy = (moduleKey: CoaModuleKey) => {
    setLastFailedModuleKey(moduleKey);
    onBuyModule(moduleKey);
  };
  const mods = progress.unlockedModules;
  const hasAll = Boolean(mods.complete_pass || (mods.practical && mods.theory && mods.quiz));
  const hasCombo = Boolean(mods.theory && mods.quiz);
  const catalog = getDynamicModuleCatalog(pricing);
  const comboInfo = getEffectiveComboPrice(mods, pricing);
  const completeInfo = getEffectiveCompletePassPrice(mods, pricing);
  const showIndividualPacks = !hasAll && !(mods.practical || hasCombo);
  const completePillarOwned = [
    Boolean(mods.practical),
    Boolean(mods.theory),
    Boolean(mods.quiz),
    Boolean(mods.theory || mods.complete_pass),
  ];

  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);

  useEffect(() => {
    if (!PLAY_STORE_READER_MODE && !hasAll) {
      preWarmCoaBackend();
    }
  }, [hasAll]);

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <h1 className="text-[20px] font-extrabold tracking-tight text-slate-900 min-[360px]:text-[21px]">
          {PLAY_STORE_READER_MODE ? 'My Library' : 'My Courses'}
        </h1>
        <p className="mt-0.5 text-[13px] font-medium leading-relaxed text-slate-600">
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
          className="tap-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-extrabold text-amber-900"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Verify Pending Payment (
          {catalog[progress.pendingPayment.moduleKey]?.shortTitle ?? 'Course'})
        </button>
      )}

      {!PLAY_STORE_READER_MODE && !hasAll && paymentError && (
        <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950">
          <p className="break-words">{sanitizePaymentErrorMessage(paymentError)}</p>
          <button
            type="button"
            onClick={() => void openCoaWebCheckoutWithAutoLogin(lastFailedModuleKey)}
            className="tap-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#05166E] px-3.5 py-2 text-[11.5px] font-extrabold text-amber-300"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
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
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 ring-1 ring-amber-200/80">
                <Crown className="h-3 w-3 shrink-0 text-amber-600" />
                {PLAY_STORE_READER_MODE ? 'Full Access' : 'Complete Pass'}
              </span>
            )}
          </div>

          {mods.quiz && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                  <BookOpenCheck className="h-5 w-5" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold leading-snug text-emerald-950">
                    Complete Quiz Pack
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">✓ All 62 Quizzes, PYQs &amp; Mocks</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenQuizzes}
                className="tap-press min-h-[44px] shrink-0 rounded-xl bg-emerald-600 px-3.5 text-[11.5px] font-extrabold text-white shadow-xs"
              >
                Open Quizzes
              </button>
            </div>
          )}

          {mods.theory && (
            <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                  <BookMarked className="h-5 w-5" strokeWidth={1.9} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold leading-snug text-emerald-950">
                    31 Visual Theory Notes &amp; Diagrams
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">
                    ✓ All 31 Study Notes + 304-Page Theory Book PDF Unlocked
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenTheoryNotes}
                  className="tap-press min-h-[44px] rounded-xl bg-emerald-600 text-[11.5px] font-extrabold text-white shadow-xs"
                >
                  Study Notes (31)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPdf('theory')}
                  className="tap-press min-h-[44px] rounded-xl border border-emerald-300 bg-white text-[11.5px] font-extrabold text-emerald-800"
                >
                  Open Book PDF
                </button>
              </div>
            </div>
          )}

          {mods.practical && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                  <FileText className="h-5 w-5" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold leading-snug text-emerald-950">
                    COA Practical Book PDF
                  </div>
                  <div className="text-[11.5px] font-bold text-emerald-700">✓ 112-Page PDF • 38 Exercises</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPdf('practical')}
                className="tap-press min-h-[44px] shrink-0 rounded-xl bg-emerald-600 px-3.5 text-[11.5px] font-extrabold text-white shadow-xs"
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
            <ShieldCheck className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <h2 className="text-[16px] font-bold text-slate-900">
            Access Your Enrolled Courses
          </h2>
          <p className="text-[13px] leading-relaxed text-slate-600">
            Sign in with your registered Google email in <strong>Profile</strong> to automatically unlock your Theory Notes, Practice Quizzes, Mock Tests, and Practical Record Workbook.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenTheoryNotes}
              className="tap-press min-h-[48px] rounded-xl bg-indigo-50 text-xs font-extrabold text-[#05166E]"
            >
              Free Preview Notes
            </button>
            <button
              type="button"
              onClick={onOpenQuizzes}
              className="tap-press min-h-[48px] rounded-xl bg-[#05166E] text-xs font-extrabold text-white"
            >
              Free Preview Quiz
            </button>
          </div>
        </div>
      )}

      {/* Available Offers (Hidden in Play Store Reader Mode) */}
      {!PLAY_STORE_READER_MODE && !hasAll && (
        <div className="space-y-3">
          {/* #1 HERO OFFER: Complete Pass (dynamic live pricing) or Smart Upgrade Hero */}
          <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25 ring-2 ring-amber-400/20">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black tracking-wide text-slate-950">
                  <Crown className="h-3 w-3 shrink-0" />
                  <span className={completeInfo.isUpgrade ? '' : 'uppercase'}>
                    {completeInfo.isUpgrade
                      ? completeInfo.creditLabel
                      : catalog.complete_pass.categoryLabel}
                  </span>
                </span>
                {!completeInfo.isUpgrade && catalog.complete_pass.savingsBadge && (
                  <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                    {catalog.complete_pass.savingsBadge}
                  </span>
                )}
              </div>
              <div className="ml-auto flex shrink-0 flex-col items-end text-right">
                {completeInfo.mrp > completeInfo.price && (
                  <div className="tabular-nums text-xs font-bold text-blue-200/85 line-through">
                    ₹{completeInfo.mrp}
                  </div>
                )}
                <div className="tabular-nums whitespace-nowrap rounded-xl border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-xl font-black leading-tight text-amber-300">
                  {completeInfo.isUpgrade ? `Pay only ₹${completeInfo.price}` : `₹${completeInfo.price}`}
                </div>
              </div>
            </div>

            {!completeInfo.isUpgrade && (
              <div className="mt-2.5 inline-flex flex-wrap items-center gap-1.5 rounded-full bg-amber-300/15 px-3 py-1 text-[11.5px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
                {catalog.complete_pass.valuePill}
              </div>
            )}

            <h3 className="mt-2.5 text-lg font-extrabold leading-snug tracking-tight">
              {completeInfo.isUpgrade
                ? 'Complete Your All-in-One Pass'
                : catalog.complete_pass.title}
            </h3>
            <p className="mt-1 text-xs font-semibold leading-relaxed text-amber-100">
              {completeInfo.label}
            </p>

            {catalog.complete_pass.highlights.length > 0 && (
              <ul className="mt-3.5 space-y-2 text-xs font-semibold text-blue-50">
                {catalog.complete_pass.highlights.map((h, idx) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <span>
                      {h}
                      {completeInfo.isUpgrade && completePillarOwned[idx] && (
                        <span className="ml-1.5 inline-block rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[11px] font-bold text-emerald-200">
                          Unlocked
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              disabled={paymentBusyKey !== null}
              onClick={() => handleBuy('complete_pass')}
              className="tap-press mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-3 text-sm font-black text-[#05166E] shadow-lg disabled:opacity-60"
            >
              {paymentBusyKey === 'complete_pass' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4 shrink-0" />
              )}
              {paymentBusyKey === 'complete_pass'
                ? 'Opening PhonePe...'
                : completeInfo.isUpgrade
                  ? `Complete Your All-in-One Pass — ₹${completeInfo.price}`
                  : `Unlock All-in-One Complete Pass — ₹${completeInfo.price}`}
            </button>

            <p className="mt-2.5 text-center text-[11px] font-semibold leading-snug text-blue-100/95">
              {COA_TRUST_LINE}
            </p>
            <p className="mt-1 text-center text-[11px] font-bold text-amber-200/90">
              {COA_LAUNCH_TAG}
            </p>
          </div>

          {/* Individual Packs (hidden when Complete Pass upgrade is ₹50 so zero duplicate/overpay confusion) */}
          {showIndividualPacks && (
            <>
              <div className="flex items-center gap-2 px-1 pt-1.5">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Or pick an individual pack
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* 2. Theory + Quiz Combo (₹99 / MRP ₹199 / SAVE 50%, or ₹50 upgrade for Quiz-only owner) */}
              {!hasCombo && (
                <div className="card-bento border-indigo-200 p-4">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-black tracking-wide text-[#05166E]">
                          {comboInfo.isUpgrade
                            ? comboInfo.creditLabel
                            : catalog.theory_quiz_combo.categoryLabel}
                        </span>
                        {!comboInfo.isUpgrade && catalog.theory_quiz_combo.savingsBadge && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                            {catalog.theory_quiz_combo.savingsBadge}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                          <Sparkles className="h-2.5 w-2.5" /> {catalog.theory_quiz_combo.valuePill}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {catalog.theory_quiz_combo.title}
                      </h3>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                        {comboInfo.isUpgrade
                          ? `Pay only ₹${comboInfo.price} more to add 31 Visual Theory Notes + 304-Page Theory Book PDF (Instant Offline Access).`
                          : catalog.theory_quiz_combo.valueLine}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {comboInfo.mrp > comboInfo.price && (
                        <div className="tabular-nums text-[11px] font-bold text-slate-400 line-through">
                          ₹{comboInfo.mrp}
                        </div>
                      )}
                      <div className="tabular-nums rounded-xl bg-indigo-100 px-2.5 py-0.5 text-base font-black text-[#05166E]">
                        ₹{comboInfo.price}
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs font-medium text-slate-700">
                    {catalog.theory_quiz_combo.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                    {(catalog.theory_quiz_combo.missing ?? []).map((m) => (
                      <li key={m} className="flex items-start gap-1.5 text-slate-400">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-2.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900">
                    {catalog.theory_quiz_combo.upgradeNudge}
                  </p>

                  <button
                    type="button"
                    disabled={paymentBusyKey !== null}
                    onClick={() => handleBuy('theory_quiz_combo')}
                    className="tap-press mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-3 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    {paymentBusyKey === 'theory_quiz_combo' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    {paymentBusyKey === 'theory_quiz_combo'
                      ? 'Opening PhonePe...'
                      : comboInfo.isUpgrade
                        ? `Pay Only ₹${comboInfo.price} — Add Theory Notes`
                        : `Unlock Theory + Quiz — ₹${catalog.theory_quiz_combo.priceInr}`}
                  </button>
                </div>
              )}

              {/* 3. Practical Workbook (₹99 / MRP ₹199 / SAVE 50%) */}
              {!mods.practical && (
                <div className="card-bento border-emerald-200/90 p-4">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-black tracking-wide text-emerald-800 ring-1 ring-emerald-200/70">
                          {catalog.practical.categoryLabel}
                        </span>
                        {catalog.practical.savingsBadge && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                            {catalog.practical.savingsBadge}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                          {catalog.practical.valuePill}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {catalog.practical.title}
                      </h3>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                        {catalog.practical.valueLine}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {catalog.practical.mrpInr > catalog.practical.priceInr && (
                        <div className="tabular-nums text-[11px] font-bold text-slate-400 line-through">
                          ₹{catalog.practical.mrpInr}
                        </div>
                      )}
                      <div className="tabular-nums rounded-xl bg-indigo-100 px-2.5 py-0.5 text-base font-black text-[#05166E]">
                        ₹{catalog.practical.priceInr}
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs font-medium text-slate-700">
                    {catalog.practical.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                    {(mods.quiz
                      ? ['31 Visual Theory Notes & Theory Book PDF']
                      : (catalog.practical.missing ?? [])
                    ).map((m) => (
                      <li key={m} className="flex items-start gap-1.5 text-slate-400">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-2.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900">
                    {(() => {
                      const diff = Math.max(1, completeInfo.price - catalog.practical.priceInr);
                      if (mods.quiz) {
                        return diff <= 1
                          ? `Just +₹${diff} more unlocks 31 Visual Theory Notes + 304-Page Theory PDF in Complete Pass`
                          : `+₹${diff} gets you 31 Visual Theory Notes + 304-Page Theory Book PDF too in Complete Pass`;
                      }
                      return catalog.practical.upgradeNudge;
                    })()}
                  </p>

                  <button
                    type="button"
                    disabled={paymentBusyKey !== null}
                    onClick={() => handleBuy('practical')}
                    className="tap-press mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#05166E] py-3 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    {paymentBusyKey === 'practical' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    {paymentBusyKey === 'practical'
                      ? 'Opening PhonePe...'
                      : `Unlock Practical Workbook — ₹${catalog.practical.priceInr}`}
                  </button>
                </div>
              )}

              {/* 4. Quiz Only (₹49 / MRP ₹99 / SAVE 50%) */}
              {!mods.quiz && (
                <div className="card-bento p-4">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black tracking-wide text-slate-700">
                          {catalog.quiz.categoryLabel}
                        </span>
                        {catalog.quiz.savingsBadge && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                            {catalog.quiz.savingsBadge}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                          {catalog.quiz.valuePill}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {catalog.quiz.title}
                      </h3>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                        {catalog.quiz.valueLine}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {catalog.quiz.mrpInr > catalog.quiz.priceInr && (
                        <div className="tabular-nums text-[11px] font-bold text-slate-400 line-through">
                          ₹{catalog.quiz.mrpInr}
                        </div>
                      )}
                      <div className="tabular-nums rounded-xl bg-slate-100 px-2.5 py-0.5 text-base font-black text-slate-900">
                        ₹{catalog.quiz.priceInr}
                      </div>
                    </div>
                  </div>

                  <ul className="mt-2.5 space-y-1.5 text-xs">
                    {catalog.quiz.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5 font-semibold text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                    {(catalog.quiz.missing ?? []).map((m) => (
                      <li key={m} className="flex items-start gap-1.5 text-slate-400">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-2.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900">
                    {catalog.quiz.upgradeNudge}
                  </p>

                  <button
                    type="button"
                    disabled={paymentBusyKey !== null}
                    onClick={() => handleBuy('quiz')}
                    className="tap-press mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    {paymentBusyKey === 'quiz' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    {paymentBusyKey === 'quiz' ? 'Opening PhonePe...' : `Start with Quiz Only — ₹${catalog.quiz.priceInr}`}
                  </button>
                </div>
              )}

              {/* Zero-Risk Smart Upgrade Reassurance Strip */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                {!mods.quiz && (
                  <p className="text-xs font-bold leading-snug text-emerald-950">
                    {getUpgradeReassuranceText(pricing)}
                  </p>
                )}
                <p className={`${!mods.quiz ? 'mt-1 ' : ''}text-[11px] font-medium leading-snug text-emerald-800`}>
                  {COA_TRUST_LINE}
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
