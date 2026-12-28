import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, MapPin, User } from 'lucide-react';
import type { StudentProfile } from '../types/coa';
import { UserAvatar } from './UserAvatar';
import { MobileDigitInput, isValidIndianMobile, normalizeIndianMobile } from './MobileDigitInput';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';

interface CompleteProfileModalProps {
  profile: StudentProfile;
  busy?: boolean;
  onSave: (updated: StudentProfile) => Promise<void> | void;
  onSkip: () => void;
}

export const CompleteProfileModal: React.FC<CompleteProfileModalProps> = ({
  profile,
  busy = false,
  onSave,
  onSkip,
}) => {
  const [name, setName] = useState(profile.name || '');
  const [city, setCity] = useState(profile.areaName || '');
  const [mobile, setMobile] = useState(normalizeIndianMobile(profile.mobileNumber || ''));
  const [error, setError] = useState<string | null>(null);

  const firstName = (name.trim() || profile.name.trim() || 'Student').split(/\s+/)[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onSkip]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Please enter your Full Name.');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your City or Town.');
      return;
    }
    if (!isValidIndianMobile(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    await onSave({
      ...profile,
      name: name.trim(),
      areaName: city.trim(),
      mobileNumber: mobile,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-profile-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center"
    >
      <div className="shell-scroll modal-max-h w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex flex-col items-center bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 px-5 pb-5 pt-6 text-center text-white">
          <UserAvatar
            photoUrl={profile.photoUrl}
            name={name || profile.name}
            signedIn
            size="lg"
            showVerifiedDot
          />
          <h2 id="complete-profile-title" className="mt-3 text-[20px] font-black tracking-tight">
            Welcome, {firstName}! 👋
          </h2>
          <p className="mt-1 max-w-xs text-[13px] font-medium leading-snug text-blue-100">
            {PLAY_STORE_READER_MODE
              ? 'Quick 10-second setup to personalize your DoTE COA prep & student profile.'
              : 'Quick 10-second setup to personalize your DoTE COA prep & payment receipts.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="safe-pb space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-600">
              <User className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.9} /> Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#05166E] focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.9} /> City / Town
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Chennai, Madurai, Gummidipoondi"
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#05166E] focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <MobileDigitInput value={mobile} onChange={setMobile} disabled={busy} />

          <button
            type="submit"
            disabled={busy}
            className="tap-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#05166E] text-sm font-black text-white shadow-md disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
            ) : (
              <>
                Save &amp; Continue <ArrowRight className="h-4 w-4 text-amber-300" />
              </>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onSkip}
            className="tap-press min-h-[44px] w-full rounded-xl py-2 text-center text-xs font-bold text-slate-500 active:text-slate-700"
          >
            Skip for now
          </button>
        </form>
      </div>
    </div>
  );
};
