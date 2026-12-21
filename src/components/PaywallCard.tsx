import React from 'react';
import { CheckCircle2, Loader2, Lock, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import { COA_MODULE_CATALOG, getEffectiveComboPrice } from '../lib/phonepeService';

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
  const isQuizOrCombo = moduleKey === 'quiz' || moduleKey === 'theory_quiz_combo';
  const comboInfo = getEffectiveComboPrice(unlockedModules);
  const spec = COA_MODULE_CATALOG[moduleKey];

  // High-converting Dual-Choice Paywall for Theory & Quiz
  if (isQuizOrCombo) {
    const comboBusy = busyKey === 'theory_quiz_combo';
    const quizBusy = busyKey === 'quiz';
    const showQuizOnlyOption = !unlockedModules?.quiz;

    return (
      <div className="mx-auto w-full max-w-md space-y-3">
        {/* HERO: ₹99 Theory + Quiz Combo (or ₹50 Smart Upgrade) */}
        <div className="rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-900 p-5 text-white shadow-xl shadow-blue-950/25">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
              <Sparkles className="h-3 w-3" />
              {comboInfo.isUpgrade ? 'Smart Upgrade' : 'Recommended • Most Popular'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-200 ring-1 ring-emerald-300/40">
              + FREE Full Theory Book PDF Included!
            </span>
          </div>

          <h2 className="mt-2.5 text-lg font-extrabold leading-snug">
            Don&apos;t Just Guess Answers — Master Every Concept Before You Test
          </h2>
          <p className="mt-1.5 rounded-xl bg-white/10 px-3 py-2 text-[11.5px] font-semibold leading-snug text-amber-200">
            {comboInfo.isUpgrade
              ? 'You already own Quizzes! Pay only ₹50 more to unlock all 31 Study Notes + FREE Full Theory Book PDF immediately.'
              : 'For just ₹50 extra, get all 31 June 2025 revision notes + the FREE Full Theory Book PDF — clear COA Paper I with confidence.'}
          </p>

          <ul className="mt-3.5 space-y-1.5 text-xs font-semibold text-blue-50">
            {COA_MODULE_CATALOG.theory_quiz_combo.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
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
            onClick={() => onBuy('theory_quiz_combo')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-3.5 text-sm font-black text-[#05166E] shadow-md active:opacity-90 disabled:opacity-60"
          >
            {comboBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {comboBusy
              ? 'Opening PhonePe...'
              : comboInfo.isUpgrade
                ? 'Upgrade: Add Notes + Free PDF — ₹50'
                : 'Unlock Theory + Quizzes + Free PDF — ₹99'}
          </button>

          {showQuizOnlyOption && (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => onBuy('quiz')}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 py-2.5 text-xs font-bold text-blue-100 active:bg-white/20 disabled:opacity-60"
            >
              {quizBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {quizBusy ? 'Opening PhonePe...' : 'Or unlock Quizzes Only — ₹49'}
            </button>
          )}

          {showQuizOnlyOption && (
            <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] text-blue-200/85">
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> No Theory Study Notes
              </span>
              <span className="inline-flex items-center gap-1">
                <XCircle className="h-3 w-3" /> No Free Theory Book PDF
              </span>
            </div>
          )}

          {onTryFreePreview && (
            <button
              type="button"
              onClick={onTryFreePreview}
              className="mt-3 w-full rounded-xl border border-emerald-300/60 bg-emerald-500/20 py-2 text-xs font-extrabold text-emerald-100 active:bg-emerald-500/30"
            >
              Try Unit 1 Subtopic 1 (FREE Theory + Quiz)
            </button>
          )}
        </div>

        <p className="text-center text-[10px] font-medium text-slate-500">
          Secured by PhonePe • One-time payment • Receipt emailed automatically
        </p>
      </div>
    );
  }

  // Practical Book (₹99) Paywall
  const pracBusy = busyKey === 'practical';
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-indigo-200 bg-white p-5 shadow-lg">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-sm">
          <Lock className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
            Course Unlock
          </div>
          <h2 className="truncate text-lg font-extrabold text-slate-900">{spec.title}</h2>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600">{spec.subtitle}</p>

      <ul className="mt-3.5 space-y-2">
        {spec.highlights.map((h) => (
          <li key={h} className="flex items-start gap-2 text-xs font-semibold text-slate-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{h}</span>
          </li>
        ))}
      </ul>

      {error && (
        <div className="mt-3.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={busyKey !== null}
        onClick={() => onBuy('practical')}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#05166E] to-indigo-700 py-3.5 text-sm font-extrabold text-white shadow-md active:opacity-90 disabled:opacity-60"
      >
        {pracBusy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ShieldCheck className="h-4 w-4 text-amber-300" />
        )}
        {pracBusy ? 'Opening PhonePe...' : `Unlock Practical Book — ₹${spec.priceInr}`}
      </button>

      <p className="mt-3 text-center text-[10px] font-medium text-slate-400">
        Secured by PhonePe • One-time payment • Receipt emailed automatically
      </p>
    </div>
  );
};
