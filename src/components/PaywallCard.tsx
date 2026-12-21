import React from 'react';
import { CheckCircle2, Lock, Loader2, ShieldCheck } from 'lucide-react';
import type { CoaModuleKey } from '../types/coa';
import { COA_MODULE_CATALOG } from '../lib/phonepeService';

interface PaywallCardProps {
  moduleKey: CoaModuleKey;
  busy?: boolean;
  error?: string | null;
  onBuy: (moduleKey: CoaModuleKey) => void;
  onTryFreeQuiz?: () => void;
}

export const PaywallCard: React.FC<PaywallCardProps> = ({
  moduleKey,
  busy = false,
  error = null,
  onBuy,
  onTryFreeQuiz,
}) => {
  const spec = COA_MODULE_CATALOG[moduleKey];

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
        disabled={busy}
        onClick={() => onBuy(moduleKey)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#05166E] to-indigo-700 py-3.5 text-sm font-extrabold text-white shadow-md active:opacity-90 disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ShieldCheck className="h-4 w-4 text-amber-300" />
        )}
        {busy ? 'Opening PhonePe...' : `Unlock ${spec.shortTitle} — ₹${spec.priceInr}`}
      </button>

      {moduleKey === 'quiz' && onTryFreeQuiz && (
        <button
          type="button"
          onClick={onTryFreeQuiz}
          className="mt-2.5 w-full rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-800 active:bg-emerald-100"
        >
          Try Unit 1 Subtopic 1 (FREE Preview)
        </button>
      )}

      <p className="mt-3 text-center text-[10px] font-medium text-slate-400">
        Secured by PhonePe • One-time payment • Receipt emailed automatically
      </p>
    </div>
  );
};
