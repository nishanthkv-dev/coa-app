import React, { useEffect } from 'react';
import { CheckCircle2, Crown, ExternalLink, Loader2, Lock, ShieldCheck, XCircle } from 'lucide-react';
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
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
  const isQuizOrCombo =
    moduleKey === 'quiz' || moduleKey === 'theory_quiz_combo' || moduleKey === 'complete_pass';
  const comboInfo = getEffectiveComboPrice(unlockedModules);
  const completeInfo = getEffectiveCompletePassPrice(unlockedModules);
  const spec = COA_MODULE_CATALOG[moduleKey];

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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-sm">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-slate-900">{label}</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            This content is included with your <strong>Typing Thalaiva COA</strong> student account. Sign in with your registered Google email to access all enrolled materials automatically.
          </p>

          <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 text-left text-xs font-semibold text-slate-800">
            {spec.highlights.slice(0, 3).map((h) => (
              <li key={h} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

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
    const showQuizOnlyOption = !unlockedModules?.quiz;

    return (
      <div className="mx-auto w-full max-w-md space-y-2.5">
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11.5px] font-black uppercase tracking-wider text-slate-950">
              <Crown className="h-3 w-3" />
              {completeInfo.isUpgrade ? 'Smart Upgrade' : 'Best Choice • Complete Pass'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-200 ring-1 ring-amber-300/40">
              {completeInfo.isUpgrade ? `Only ₹${completeInfo.price} more` : COA_MODULE_CATALOG.complete_pass.valuePill}
            </span>
          </div>

          <h2 className="tabular-nums mt-2.5 text-lg font-extrabold leading-snug tracking-tight">
            All-in-One COA Mastery Pass — ₹{completeInfo.price}
          </h2>
          <p className="mt-1 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-semibold leading-snug text-amber-100">
            {completeInfo.isUpgrade
              ? completeInfo.label
              : COA_MODULE_CATALOG.complete_pass.valueLine}
          </p>

          <ul className="mt-3 space-y-1.5 text-[11.5px] font-semibold text-blue-50">
            {COA_MODULE_CATALOG.complete_pass.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          {error && (
            <div className="mt-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50/15 px-3 py-2.5 text-xs font-semibold text-amber-100">
              <p className="break-words">{sanitizePaymentErrorMessage(error)}</p>
              <button
                type="button"
                onClick={() => void openCoaWebCheckoutWithAutoLogin('complete_pass')}
                className="tap-press inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11.5px] font-extrabold text-amber-200 ring-1 ring-amber-300/40"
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
            className="tap-press mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3.5 text-sm font-black text-[#05166E] shadow-md disabled:opacity-60"
          >
            {passBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {passBusy
              ? 'Opening PhonePe...'
              : completeInfo.isUpgrade
                ? `Upgrade to Complete Pass — ₹${completeInfo.price}`
                : 'Unlock Complete Pass — ₹149'}
          </button>

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => onBuy('theory_quiz_combo')}
            className="tap-press mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300/50 bg-emerald-500/20 py-2.5 text-xs font-extrabold text-emerald-100 disabled:opacity-60"
          >
            {comboBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {comboBusy
              ? 'Opening PhonePe...'
              : comboInfo.isUpgrade
                ? 'Or Add 31 Theory Notes — ₹50'
                : '🎁 Theory Notes + Quiz Combo — ₹99'}
          </button>

          {showQuizOnlyOption && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => onBuy('quiz')}
              className="tap-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 py-2 text-[11.5px] font-bold text-blue-100 disabled:opacity-60"
            >
              {quizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {quizBusy ? 'Opening PhonePe...' : '🫖 Quizzes Only (2 Teas) — ₹49'}
            </button>
          )}

          {showQuizOnlyOption && (
            <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11.5px] text-blue-200/85">
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> ₹49 excludes Theory Notes
              </span>
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> ₹49 excludes Practical PDF
              </span>
            </div>
          )}

          {onTryFreePreview && (
            <button
              type="button"
              onClick={onTryFreePreview}
              className="tap-press mt-2.5 w-full rounded-xl border border-white/25 bg-white/5 py-2 text-[11px] font-extrabold text-white"
            >
              Try Unit 1 Subtopic 1 (FREE Theory + Quiz)
            </button>
          )}
        </div>

        <p className="text-center text-[11.5px] font-semibold text-slate-500">
          {COA_TRUST_LINE}
        </p>
      </div>
    );
  }

  const pracBusy = busyKey === 'practical';
  const passBusy = busyKey === 'complete_pass';
  return (
    <div className="mx-auto w-full max-w-md space-y-3">
      <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] to-indigo-950 p-4 text-white shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11.5px] font-black uppercase text-slate-950">
            <Crown className="h-3 w-3" /> {completeInfo.isUpgrade ? 'Smart Upgrade' : 'Best Value'}
          </span>
          <span className="tabular-nums text-base font-black text-amber-300">₹{completeInfo.price}</span>
        </div>
        <h3 className="mt-2 text-sm font-extrabold">
          All-in-One Pass: Practical + 31 Theory Notes + Quizzes
        </h3>
        <p className="mt-0.5 text-[11px] font-medium text-blue-100">
          Theory Book PDF — Coming Soon
        </p>
        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => onBuy('complete_pass')}
          className="tap-press mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-black text-[#05166E] disabled:opacity-60"
        >
          {passBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
          {passBusy ? 'Opening PhonePe...' : `Unlock Complete COA Pass — ₹${completeInfo.price}`}
        </button>
      </div>

      <div className="card-bento p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-sm">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11.5px] font-extrabold text-amber-900">
              {spec.valuePill}
            </span>
            <h2 className="mt-0.5 text-base font-extrabold leading-snug text-slate-900">{spec.title}</h2>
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
        </ul>

        {error && (
          <div className="mt-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-950">
            <p className="break-words">{sanitizePaymentErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => void openCoaWebCheckoutWithAutoLogin(moduleKey)}
              className="tap-press inline-flex items-center gap-1.5 rounded-lg bg-[#05166E] px-2.5 py-1.5 text-[11.5px] font-extrabold text-amber-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Pay on Secure Web Checkout
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => onBuy('practical')}
          className="tap-press mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm disabled:opacity-60"
        >
          {pracBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-amber-300" />
          )}
          {pracBusy ? 'Opening PhonePe...' : `Or Unlock Practical Book Only — ₹${spec.priceInr}`}
        </button>

        <p className="mt-2.5 text-center text-[11.5px] font-medium text-slate-400">
          {COA_TRUST_LINE}
        </p>
      </div>
    </div>
  );
};
