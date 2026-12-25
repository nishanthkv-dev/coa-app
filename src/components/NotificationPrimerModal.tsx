import React from 'react';
import { Bell, CalendarCheck2, Sparkles, Target } from 'lucide-react';

interface NotificationPrimerModalProps {
  onAllow: () => void;
  onDismiss: () => void;
}

export const NotificationPrimerModal: React.FC<NotificationPrimerModalProps> = ({
  onAllow,
  onDismiss,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-primer-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center"
    >
      <div className="safe-pb shell-scroll max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-md">
          <Bell className="h-7 w-7 text-amber-300" />
        </div>
        <h2
          id="notif-primer-title"
          className="mt-4 text-center text-lg font-extrabold text-slate-900"
        >
          Stay on track calmly
        </h2>
        <p className="mt-1.5 text-center text-xs leading-relaxed text-slate-600">
          Get at most <strong>1 gentle study reminder a day</strong> at your chosen time — never spam, and quiet hours (9 PM–7 AM) are always respected.
        </p>

        <ul className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-3.5 text-xs font-semibold text-slate-800">
          <li className="flex items-start gap-2.5">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-[#05166E]" />
            <span>Daily goal reminders (skipped automatically once done)</span>
          </li>
          <li className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>Personalized revision tips for weak topics</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>Weekly progress summaries &amp; milestones</span>
          </li>
        </ul>

        <button
          type="button"
          onClick={onAllow}
          className="tap-press mt-5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#05166E] text-sm font-extrabold text-white shadow-md"
        >
          Enable Study Reminders
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl text-xs font-bold text-slate-500 active:text-slate-800"
        >
          Not now — I&apos;ll study without reminders
        </button>
      </div>
    </div>
  );
};
