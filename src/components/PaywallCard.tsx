import React from 'react';
import { CheckCircle2, Crown, Loader2, Lock, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import {
  COA_MODULE_CATALOG,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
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

  // High-converting Paywall showcasing ₹199 All-in-One Pass first, then ₹99 Combo & ₹49 Quiz Only
  if (isQuizOrCombo) {
    const passBusy = busyKey === 'complete_pass';
    const comboBusy = busyKey === 'theory_quiz_combo';
    const quizBusy = busyKey === 'quiz';
    const showQuizOnlyOption = !unlockedModules?.quiz;

    return (
      <div className="mx-auto w-full max-w-md space-y-3">
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/25">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
              <Crown className="h-3 w-3" />
              {completeInfo.isUpgrade ? 'Smart Upgrade' : 'Complete Exam Pack • Best Choice'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-200 ring-1 ring-emerald-300/40">
              <Sparkles className="h-3 w-3" /> Less than ₹3/day
            </span>
          </div>

          <h2 className="mt-2.5 text-lg font-extrabold leading-snug">
            All-in-One COA Mastery Pass — ₹{completeInfo.price}
          </h2>
          <p className="mt-1 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-semibold leading-snug text-amber-200">
            {completeInfo.isUpgrade
              ? completeInfo.label
              : 'Paper I Theory + Paper II Practical + FREE Theory PDF + All 2,000+ Quizzes & PYQs in one tap.'}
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
            <div className="mt-3 rounded-xl border border-rose-300 bg-rose-950/60 px-3 py-2 text-xs font-semibold text-rose-100">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => onBuy('complete_pass')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3.5 text-sm font-black text-[#05166E] shadow-md active:opacity-90 disabled:opacity-60"
          >
            {passBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {passBusy
              ? 'Opening PhonePe...'
              : completeInfo.isUpgrade
                ? `Upgrade to Complete Pass — ₹${completeInfo.price}`
                : 'Unlock Complete COA Pass — ₹199'}
          </button>

          {/* Secondary: ₹99 Theory + Quiz Combo (+ FREE Theory PDF) */}
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => onBuy('theory_quiz_combo')}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300/50 bg-emerald-500/20 py-2.5 text-xs font-extrabold text-emerald-100 active:bg-emerald-500/30 disabled:opacity-60"
          >
            {comboBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {comboBusy
              ? 'Opening PhonePe...'
              : comboInfo.isUpgrade
                ? 'Or Add Theory Notes + Free PDF — ₹50'
                : 'Or Theory + Quiz + FREE PDF — ₹99'}
          </button>

          {showQuizOnlyOption && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => onBuy('quiz')}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 py-2 text-[11.5px] font-bold text-blue-100 active:bg-white/20 disabled:opacity-60"
            >
              {quizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {quizBusy ? 'Opening PhonePe...' : 'Or unlock Quizzes Only — ₹49'}
            </button>
          )}

          {showQuizOnlyOption && (
            <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] text-blue-200/85">
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> ₹49 excludes Theory Notes
              </span>
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> ₹49 excludes Free PDFs
              </span>
            </div>
          )}

          {onTryFreePreview && (
            <button
              type="button"
              onClick={onTryFreePreview}
              className="mt-2.5 w-full rounded-xl border border-white/25 bg-white/5 py-2 text-[11px] font-extrabold text-white active:bg-white/15"
            >
              Try Unit 1 Subtopic 1 (FREE Theory + Quiz)
            </button>
          )}
        </div>

        <p className="text-center text-[10px] font-medium text-slate-500">
          Instant Activation • Verified PhonePe UPI • Receipt emailed automatically
        </p>
      </div>
    );
  }

  // Practical Book (₹99) Paywall — with All-in-One ₹199 Hero Upgrade Option!
  const pracBusy = busyKey === 'practical';
  const passBusy = busyKey === 'complete_pass';
  return (
    <div className="mx-auto w-full max-w-md space-y-3">
      <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] to-indigo-950 p-4 text-white shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[9.5px] font-black uppercase text-slate-950">
            <Crown className="h-3 w-3" /> Best Value • Save on Both
          </span>
          <span className="text-base font-black text-amber-300">₹{completeInfo.price}</span>
        </div>
        <h3 className="mt-2 text-sm font-extrabold">
          All-in-One COA Pass: Practical + Theory + Quizzes + FREE PDF
        </h3>
        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => onBuy('complete_pass')}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-black text-[#05166E] active:opacity-90 disabled:opacity-60"
        >
          {passBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
          {passBusy ? 'Opening PhonePe...' : `Unlock Complete COA Pass — ₹${completeInfo.price}`}
        </button>
      </div>

      <div className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-sm">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              Individual Book
            </div>
            <h2 className="truncate text-base font-extrabold text-slate-900">{spec.title}</h2>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{spec.subtitle}</p>

        <ul className="mt-3 space-y-1.5">
          {spec.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 text-xs font-semibold text-slate-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => onBuy('practical')}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm active:opacity-90 disabled:opacity-60"
        >
          {pracBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-amber-300" />
          )}
          {pracBusy ? 'Opening PhonePe...' : `Or Unlock Practical Book Only — ₹${spec.priceInr}`}
        </button>

        <p className="mt-2.5 text-center text-[10px] font-medium text-slate-400">
          Instant Activation • Verified PhonePe UPI • Lifetime Exam Access
        </p>
      </div>
    </div>
  );
};
