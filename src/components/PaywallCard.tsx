import React, { useEffect, useState } from 'react';
import { CheckCircle2, Crown, ExternalLink, Loader2, Lock, ShieldCheck, XCircle } from 'lucide-react';
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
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

interface PaywallCardProps {
  moduleKey: CoaModuleKey;
  unlockedModules?: UnlockedModules;
  busyKey?: CoaModuleKey | null;
  error?: string | null;
  onBuy: (moduleKey: CoaModuleKey) => void;
  onTryFreePreview?: () => void;
}

export const PaywallCard: React.FC<PaywallCardProps> = ({
  moduleKey,
  unlockedModules,
  busyKey = null,
  error = null,
  onBuy,
  onTryFreePreview,
}) => {
  const [pricing, setPricing] = useState(() => getCachedCoaPricing());
  const isQuizOrCombo =
    moduleKey === 'quiz' || moduleKey === 'theory_quiz_combo' || moduleKey === 'complete_pass';
  const catalog = getDynamicModuleCatalog(pricing);
  const comboInfo = getEffectiveComboPrice(unlockedModules, pricing);
  const completeInfo = getEffectiveCompletePassPrice(unlockedModules, pricing);
  const spec = catalog[moduleKey];
  const hasCombo = Boolean(unlockedModules?.theory && unlockedModules?.quiz);
  const showIndividualOptions = !(unlockedModules?.practical || hasCombo);
  const showQuizOnlyOption = !unlockedModules?.quiz && showIndividualOptions;
  const completePillarOwned = [
    Boolean(unlockedModules?.practical),
    Boolean(unlockedModules?.theory),
    Boolean(unlockedModules?.quiz),
    Boolean(unlockedModules?.theory || unlockedModules?.complete_pass),
  ];

  useEffect(() => {
    if (PLAY_STORE_READER_MODE) return;
    const unsub = subscribeCoaPricing(setPricing);
    void fetchLiveCoaPricing().then(setPricing);
    return unsub;
  }, []);

  useEffect(() => {
    if (!PLAY_STORE_READER_MODE) {
      preWarmCoaBackend();
    }
  }, []);

  // Google Play Store Option A — Clean Reader / Companion App Access Card
  // (No in-app prices, no Buy buttons, no external payment links.)
  if (PLAY_STORE_READER_MODE) {
    const label =
      moduleKey === 'practical'
        ? 'Practical Record Workbook'
        : moduleKey === 'quiz'
          ? 'Full Quiz & Mock Test Library'
          : 'Full Study Notes & Quiz Access';

    return (
      <div className="mx-auto w-full max-w-md space-y-3">
        <div className="card-bento border-indigo-200 p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80">
            <Lock className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <h2 className="mt-3 text-[16px] font-bold text-slate-900">{label}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
            This content is included with your <strong>Typing Thalaiva COA</strong> student account. Sign in with your registered Google email to access all enrolled materials automatically.
          </p>

          {spec.highlights.length > 0 && (
            <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 text-left text-xs font-semibold text-slate-800">
              {spec.highlights.slice(0, 3).map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {onTryFreePreview && (
            <button
              type="button"
              onClick={onTryFreePreview}
              className="tap-press mt-4 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#05166E] text-sm font-extrabold text-white shadow-sm"
            >
              Open Free Preview (Unit 1 · Topic 1)
            </button>
          )}

          <p className="mt-3 text-[11.5px] font-medium text-slate-500">
            Already enrolled? Open <strong>Profile</strong> and tap <strong>Sign in with Google</strong>.
          </p>
        </div>
      </div>
    );
  }

  // Standard direct-checkout Paywall (used when PLAY_STORE_READER_MODE = false)
  if (isQuizOrCombo) {
    const passBusy = busyKey === 'complete_pass';
    const comboBusy = busyKey === 'theory_quiz_combo';
    const quizBusy = busyKey === 'quiz';

    return (
      <div className="mx-auto w-full max-w-md space-y-3">
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25 ring-2 ring-amber-400/20">
          <div className="flex flex-wrap items-start justify-between gap-2">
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
            <div className="ml-auto shrink-0 text-right">
              {completeInfo.mrp > completeInfo.price && (
                <div className="tabular-nums text-[11px] font-bold text-blue-200/85 line-through">
                  ₹{completeInfo.mrp}
                </div>
              )}
              <div className="tabular-nums whitespace-nowrap text-xl font-black leading-tight text-amber-300">
                {completeInfo.isUpgrade ? `Pay only ₹${completeInfo.price}` : `₹${completeInfo.price}`}
              </div>
            </div>
          </div>

          {!completeInfo.isUpgrade && (
            <div className="mt-2.5 inline-flex flex-wrap items-center gap-1 rounded-full bg-amber-300/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
              {catalog.complete_pass.valuePill}
            </div>
          )}

          <h2 className="mt-2 text-lg font-extrabold leading-snug tracking-tight">
            {completeInfo.isUpgrade
              ? 'Complete Your All-in-One Pass'
              : catalog.complete_pass.title}
          </h2>
          <p className="mt-1 rounded-xl bg-white/10 px-3 py-2 text-[11.5px] font-semibold leading-snug text-amber-100">
            {completeInfo.label}
          </p>

          {catalog.complete_pass.highlights.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-[11.5px] font-semibold text-blue-50">
              {catalog.complete_pass.highlights.map((h, idx) => (
                <li key={h} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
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

          {error && (
            <div className="mt-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50/15 px-3 py-2.5 text-xs font-semibold text-amber-100">
              <p className="break-words">{sanitizePaymentErrorMessage(error)}</p>
              <button
                type="button"
                onClick={() => void openCoaWebCheckoutWithAutoLogin('complete_pass')}
                className="tap-press inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-[11.5px] font-extrabold text-amber-200 ring-1 ring-amber-300/40"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Pay on Secure Web Checkout
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => onBuy('complete_pass')}
            className="tap-press mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-3 py-3 text-sm font-black text-[#05166E] shadow-md disabled:opacity-60"
          >
            {passBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
            {passBusy
              ? 'Opening PhonePe...'
              : completeInfo.isUpgrade
                ? `Complete Your All-in-One Pass — ₹${completeInfo.price}`
                : `Unlock All-in-One Complete Pass — ₹${completeInfo.price}`}
          </button>

          <p className="mt-2.5 text-center text-[11px] font-semibold leading-snug text-blue-100/95">
            {COA_TRUST_LINE}
          </p>

          {showIndividualOptions && (
            <>
              <div className="my-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-white/15" />
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-blue-200/80">
                  Or pick an individual pack
                </span>
                <div className="h-px flex-1 bg-white/15" />
              </div>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => onBuy('theory_quiz_combo')}
                className="tap-press flex min-h-[48px] w-full flex-col items-center justify-center rounded-xl border border-emerald-300/45 bg-emerald-500/20 px-3 py-2 text-center text-xs font-extrabold text-emerald-100 disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-1.5">
                  {comboBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {comboBusy
                    ? 'Opening PhonePe...'
                    : comboInfo.isUpgrade
                      ? `Pay Only ₹${comboInfo.price} — Add Theory Notes (-₹${comboInfo.creditAmount} Credit)`
                      : `Theory + Quiz Combo — ₹${comboInfo.price}${comboInfo.mrp > comboInfo.price ? ` (MRP ₹${comboInfo.mrp}${catalog.theory_quiz_combo.savingsBadge ? ` • ${catalog.theory_quiz_combo.savingsBadge}` : ''})` : ''}`}
                </span>
                {!comboInfo.isUpgrade && (
                  <span className="mt-0.5 text-[11px] font-semibold text-emerald-200/90">
                    ✕ Practical PDF • {catalog.theory_quiz_combo.upgradeNudge}
                  </span>
                )}
              </button>

              {showQuizOnlyOption && (
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => onBuy('quiz')}
                  className="tap-press mt-2 flex min-h-[48px] w-full flex-col items-center justify-center rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-center text-[11.5px] font-bold text-blue-100 disabled:opacity-60"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {quizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    {quizBusy
                      ? 'Opening PhonePe...'
                      : `Quiz Only Starter Pack — ₹${catalog.quiz.priceInr}${catalog.quiz.mrpInr > catalog.quiz.priceInr ? ` (MRP ₹${catalog.quiz.mrpInr}${catalog.quiz.savingsBadge ? ` • ${catalog.quiz.savingsBadge}` : ''})` : ''}`}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-blue-200/85">
                    Upgrade anytime for just +₹{pricing.upgrades.quiz_to_complete} difference!
                  </span>
                </button>
              )}
            </>
          )}

          {onTryFreePreview && (
            <button
              type="button"
              onClick={onTryFreePreview}
              className="tap-press mt-2.5 min-h-[44px] w-full rounded-xl border border-white/25 bg-white/5 py-2 text-[11.5px] font-extrabold text-white"
            >
              Try Unit 1 Subtopic 1 (FREE Preview)
            </button>
          )}
        </div>

        {showIndividualOptions && !unlockedModules?.quiz && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-[11.5px] font-bold text-emerald-950">
            {getUpgradeReassuranceText(pricing)}
          </p>
        )}
        <p className="text-center text-[11px] font-semibold text-slate-500">
          {COA_LAUNCH_TAG}
        </p>
      </div>
    );
  }

  const pracBusy = busyKey === 'practical';
  const passBusy = busyKey === 'complete_pass';
  return (
    <div className="mx-auto w-full max-w-md space-y-3">
      <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25 ring-2 ring-amber-400/20">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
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
          <div className="ml-auto shrink-0 text-right">
            {completeInfo.mrp > completeInfo.price && (
              <div className="tabular-nums text-[11px] font-bold text-blue-200/85 line-through">₹{completeInfo.mrp}</div>
            )}
            <div className="tabular-nums whitespace-nowrap text-xl font-black leading-tight text-amber-300">
              {completeInfo.isUpgrade ? `Pay only ₹${completeInfo.price}` : `₹${completeInfo.price}`}
            </div>
          </div>
        </div>
        {!completeInfo.isUpgrade && (
          <div className="mt-2 inline-flex flex-wrap items-center rounded-full bg-amber-300/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
            {catalog.complete_pass.valuePill}
          </div>
        )}
        <h3 className="mt-2 text-lg font-extrabold leading-snug">
          {completeInfo.isUpgrade ? 'Complete Your All-in-One Pass' : catalog.complete_pass.title}
        </h3>
        <p className="mt-1 text-xs font-semibold text-amber-100">{completeInfo.label}</p>
        {catalog.complete_pass.highlights.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-[11.5px] font-semibold text-blue-50">
            {catalog.complete_pass.highlights.map((h, idx) => (
              <li key={h} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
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
        {error && (
          <div className="mt-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50/15 px-3 py-2.5 text-xs font-semibold text-amber-100">
            <p className="break-words">{sanitizePaymentErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() =>
                void openCoaWebCheckoutWithAutoLogin(
                  showIndividualOptions ? moduleKey : 'complete_pass',
                )
              }
              className="tap-press inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-[11.5px] font-extrabold text-amber-200 ring-1 ring-amber-300/40"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              Pay on Secure Web Checkout
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => onBuy('complete_pass')}
          className="tap-press mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-3 py-3 text-sm font-black text-[#05166E] shadow-md disabled:opacity-60"
        >
          {passBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
          {passBusy
            ? 'Opening PhonePe...'
            : completeInfo.isUpgrade
              ? `Complete Your All-in-One Pass — ₹${completeInfo.price}`
              : `Unlock All-in-One Complete Pass — ₹${completeInfo.price}`}
        </button>
        <p className="mt-2 text-center text-[11px] font-semibold leading-snug text-blue-100/95">
          {COA_TRUST_LINE}
        </p>
      </div>

      {showIndividualOptions && (
        <>
          <div className="flex items-center gap-2 px-1">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Or pick an individual pack
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="card-bento p-5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-sm">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1">
                    {spec.savingsBadge && (
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                        {spec.savingsBadge}
                      </span>
                    )}
                    <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                      {spec.valuePill}
                    </span>
                  </div>
                  <h2 className="mt-1 text-base font-extrabold leading-snug text-slate-900">{spec.title}</h2>
                </div>
              </div>
              <div className="shrink-0 text-right">
                {spec.mrpInr > spec.priceInr && (
                  <div className="tabular-nums text-[11px] font-bold text-slate-400 line-through">₹{spec.mrpInr}</div>
                )}
                <div className="tabular-nums text-base font-black text-[#05166E]">₹{spec.priceInr}</div>
              </div>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{spec.valueLine}</p>

            <ul className="mt-3 space-y-1.5">
              {spec.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 text-xs font-semibold text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{h}</span>
                </li>
              ))}
              {(unlockedModules?.quiz
                ? ['31 Visual Theory Notes & Theory Book PDF']
                : (spec.missing ?? [])
              ).map((m) => (
                <li key={m} className="flex items-start gap-2 text-xs font-medium text-slate-400">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>

            {spec.upgradeNudge && (
              <p className="mt-2.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900">
                {(() => {
                  const diff = Math.max(1, completeInfo.price - spec.priceInr);
                  if (unlockedModules?.quiz) {
                    return diff <= 1
                      ? `Just +₹${diff} more unlocks 31 Visual Theory Notes + 304-Page Theory PDF in Complete Pass`
                      : `+₹${diff} gets you 31 Visual Theory Notes + 304-Page Theory Book PDF too in Complete Pass`;
                  }
                  return spec.upgradeNudge;
                })()}
              </p>
            )}

            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => onBuy('practical')}
              className="tap-press mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm disabled:opacity-60"
            >
              {pracBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-amber-300" />
              )}
              {pracBusy ? 'Opening PhonePe...' : `Unlock Practical Workbook — ₹${spec.priceInr}`}
            </button>

            <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
              {COA_TRUST_LINE}
            </p>
          </div>
        </>
      )}
    </div>
  );
};
