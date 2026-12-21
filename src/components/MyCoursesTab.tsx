import React from 'react';
import {
  BookMarked,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import type { CoaModuleKey, PdfViewerKind, StoredProgress } from '../types/coa';
import { COA_MODULE_CATALOG, COA_MODULE_ORDER } from '../lib/phonepeService';

interface MyCoursesTabProps {
  progress: StoredProgress;
  paymentBusyKey: CoaModuleKey | null;
  paymentError: string | null;
  paymentMessage: string | null;
  onBuyModule: (moduleKey: CoaModuleKey) => void;
  onVerifyPendingPayment: () => void;
  onOpenPdf: (kind: PdfViewerKind) => void;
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
  onOpenQuizzes,
}) => {
  // Requested exact order: Quiz Pack -> Theory Book -> Practical Book
  const owned = COA_MODULE_ORDER.filter((k) => progress.unlockedModules[k]);
  const unowned = COA_MODULE_ORDER.filter((k) => !progress.unlockedModules[k]);

  const iconFor = (k: CoaModuleKey) =>
    k === 'quiz' ? BookOpenCheck : k === 'theory' ? BookMarked : FileText;

  const openModule = (k: CoaModuleKey) => {
    if (k === 'quiz') onOpenQuizzes();
    else onOpenPdf(k);
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">My Courses</h1>
        <p className="text-xs text-slate-500">
          Access unlocked books &amp; quizzes or buy individual COA packs.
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
          Verify Pending Payment ({COA_MODULE_CATALOG[progress.pendingPayment.moduleKey].shortTitle})
        </button>
      )}

      {/* Unlocked / Owned Courses */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Unlocked Courses
          </h2>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
            {owned.length} / {COA_MODULE_ORDER.length}
          </span>
        </div>

        {owned.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-600">
            No paid courses unlocked yet. Try <strong>Unit 1 Subtopic 1</strong> for free or choose a course below.
          </p>
        ) : (
          <div className="space-y-2.5">
            {owned.map((k) => {
              const spec = COA_MODULE_CATALOG[k];
              const Icon = iconFor(k);
              return (
                <div
                  key={k}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-emerald-950">
                        {spec.title}
                      </div>
                      <div className="text-[11px] font-bold text-emerald-700">✓ Unlocked</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModule(k)}
                    className="shrink-0 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white active:bg-emerald-800"
                  >
                    {k === 'quiz' ? 'Open Quizzes' : 'Open Book'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Available to Buy (Ordered: Quiz Pack -> Theory Book -> Practical Book) */}
      {unowned.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 px-1">
            <ShoppingBag className="h-4 w-4 text-[#05166E]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Available to Buy
            </h2>
          </div>

          {unowned.map((k) => {
            const spec = COA_MODULE_CATALOG[k];
            const Icon = iconFor(k);
            const isBusy = paymentBusyKey === k;
            return (
              <div
                key={k}
                className="rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-xs">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900">{spec.title}</div>
                      <p className="mt-0.5 text-xs leading-snug text-slate-600">{spec.subtitle}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-indigo-100 px-2.5 py-1 text-sm font-extrabold text-[#05166E]">
                    ₹{spec.priceInr}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {spec.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={paymentBusyKey !== null}
                  onClick={() => onBuyModule(k)}
                  className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#05166E] to-indigo-700 py-3 text-xs font-extrabold text-white shadow-sm active:opacity-90 disabled:opacity-60"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-amber-300" />
                  )}
                  {isBusy ? 'Opening PhonePe...' : `Buy Now with PhonePe — ₹${spec.priceInr}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
