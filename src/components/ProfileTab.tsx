import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Phone,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  NotificationPreference,
  StoredProgress,
  StudentProfile,
  UnlockedModules,
} from '../types/coa';
import {
  pullCoaCloudData,
  signInWithGoogleCoa,
  signOutCoa,
  syncCoaProfileToCloud,
} from '../lib/firebaseService';

interface ProfileTabProps {
  progress: StoredProgress;
  onSaveProfile: (profile: StudentProfile | null) => void;
  onMergeCloudScores: (scores: StoredProgress['bestScores']) => void;
  onUpdateUnlockedModules: (mods: Partial<UnlockedModules>) => void;
  onUpdateNotificationPref: (pref: NotificationPreference) => void;
  onSignedIn?: () => void;
  registerBackHandler?: (fn: () => boolean) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  progress,
  onSaveProfile,
  onMergeCloudScores,
  onUpdateUnlockedModules,
  onUpdateNotificationPref,
  onSignedIn,
  registerBackHandler,
}) => {
  const existing = progress.profile;
  const isSignedIn = Boolean(existing?.email);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Popup modal state for onboarding / editing profile / account deletion (Email ID is ALWAYS read-only!)
  const [modalMode, setModalMode] = useState<'complete' | 'edit' | 'delete' | null>(null);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (modalMode === 'edit' || modalMode === 'delete') {
        setModalMode(null);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, modalMode]);
  const [draftName, setDraftName] = useState('');
  const [draftArea, setDraftArea] = useState('');
  const [draftMobile, setDraftMobile] = useState('');
  const [draftEmail, setDraftEmail] = useState('');
  const [pendingProfileBase, setPendingProfileBase] = useState<StudentProfile | null>(null);

  const cloudExtra = {
    unitStats: progress.unitStats,
    mistakes: progress.mistakes,
    streak: progress.streak,
    completedTheorySubtopics: progress.completedTheorySubtopics,
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const signed = await signInWithGoogleCoa();
      const cloud = signed.uid ? await pullCoaCloudData(signed.uid) : null;

      const merged: StudentProfile = {
        ...signed,
        name: cloud?.profile?.name || signed.name || '',
        areaName: cloud?.profile?.areaName || '',
        mobileNumber: cloud?.profile?.mobileNumber || '',
      };

      if (cloud?.bestScores) {
        onMergeCloudScores(cloud.bestScores);
      }
      if (cloud?.unlockedModules) {
        onUpdateUnlockedModules(cloud.unlockedModules);
      }

      onSaveProfile(merged);
      if (onSignedIn) onSignedIn();

      // Show Complete Your Profile popup if any required detail is missing
      const needsDetails =
        !merged.name.trim() ||
        !merged.areaName.trim() ||
        merged.mobileNumber.replace(/\D/g, '').length < 10;

      if (needsDetails) {
        setPendingProfileBase(merged);
        setDraftEmail(merged.email);
        setDraftName(merged.name);
        setDraftArea(merged.areaName);
        setDraftMobile(merged.mobileNumber);
        setModalMode('complete');
      } else {
        const synced = await syncCoaProfileToCloud(merged, progress.bestScores, cloudExtra);
        setMessage(
          synced
            ? 'Signed in with Google and synced to cloud!'
            : 'Signed in with Google!',
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In could not be completed. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const openEditModal = () => {
    if (!existing) return;
    setError(null);
    setMessage(null);
    setPendingProfileBase(existing);
    setDraftEmail(existing.email);
    setDraftName(existing.name);
    setDraftArea(existing.areaName);
    setDraftMobile(existing.mobileNumber);
    setModalMode('edit');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = pendingProfileBase ?? existing;
    if (!base) return;
    if (!draftName.trim()) {
      setError('Please enter your Full Name.');
      return;
    }
    if (!draftArea.trim()) {
      setError('Please enter your City / Area.');
      return;
    }
    const mobileDigits = draftMobile.replace(/\D/g, '');
    if (mobileDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    setError(null);
    const updated: StudentProfile = {
      ...base,
      email: base.email, // Permanently locked to Google account email
      name: draftName.trim(),
      areaName: draftArea.trim(),
      mobileNumber: mobileDigits,
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(updated);
    const synced = await syncCoaProfileToCloud(updated, progress.bestScores, cloudExtra);
    setBusy(false);
    setModalMode(null);
    setPendingProfileBase(null);
    setMessage(
      synced
        ? 'Profile saved and synced to cloud!'
        : 'Profile saved on this device.',
    );
  };

  const handleSignOut = async () => {
    await signOutCoa();
    onSaveProfile(null);
    setModalMode(null);
    setMessage(null);
    setError(null);
  };

  return (
    <div className="flex min-h-full flex-col justify-between px-4 pb-6 pt-5">
      <div className="space-y-4">
        {!isSignedIn ? (
          /* Signed Out: Clean, ONLY ONE primary Sign in with Google button */
          <div className="mt-8 flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#05166E] to-indigo-700 text-white shadow-lg shadow-blue-950/20">
              <User className="h-10 w-10" />
            </div>
            <h1 className="mt-5 text-xl font-extrabold text-slate-900">Student Profile</h1>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
              Sign in with Google to sync your progress, unlock courses, and access your account on any device.
            </p>

            {error && (
              <div className="mt-4 w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#05166E] py-3.5 text-sm font-extrabold text-white shadow-md active:opacity-90 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-amber-300" />
              )}
              {busy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        ) : (
          /* Signed In: Clean Read-Only Student Card (NO Google Sign-In button, NO courses, NO stats) */
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-5 text-white shadow-lg shadow-blue-950/15">
              <div className="flex items-center gap-3.5">
                {existing?.photoUrl ? (
                  <img
                    src={existing.photoUrl}
                    alt={existing.name}
                    className="h-16 w-16 rounded-2xl border-2 border-white/30 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
                    <User className="h-8 w-8 text-blue-100" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h1 className="truncate text-lg font-extrabold">
                    {existing?.name || 'COA Student'}
                  </h1>
                  <p className="mt-0.5 truncate text-xs text-blue-100">{existing?.email}</p>
                </div>
              </div>
            </div>

            {message && (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
              </div>
            )}

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Email ID <Lock className="h-2.5 w-2.5" />
                  </div>
                  <div className="truncate text-sm font-semibold text-slate-800">
                    {existing?.email}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <User className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Full Name
                  </div>
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {existing?.name || '—'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    City / Area
                  </div>
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {existing?.areaName || '—'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Mobile Number
                  </div>
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {existing?.mobileNumber || '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={openEditModal}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm active:opacity-90"
              >
                <Edit3 className="h-4 w-4" /> Edit Profile
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-700 active:bg-rose-100"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Daily Study Reminder Controls (strict once-a-day, user controlled) */}
        {(() => {
          const pref: NotificationPreference = progress.notificationPref ?? {
            enabled: true,
            slot: 'evening',
          };
          return (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      pref.enabled
                        ? 'bg-indigo-100 text-[#05166E]'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {pref.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900">
                      Daily Study Reminder
                    </div>
                    <div className="text-[10.5px] font-medium text-slate-500">
                      {pref.enabled
                        ? `Once a day at ${pref.slot === 'morning' ? '8:00 AM' : '7:00 PM'}`
                        : 'Reminders paused'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pref.enabled}
                  aria-label="Toggle daily study reminder"
                  onClick={() =>
                    onUpdateNotificationPref({ ...pref, enabled: !pref.enabled })
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    pref.enabled ? 'bg-[#05166E]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-all ${
                      pref.enabled ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {pref.enabled && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateNotificationPref({ ...pref, slot: 'morning' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-all ${
                      pref.slot === 'morning'
                        ? 'border-[#05166E] bg-indigo-50 text-[#05166E]'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5 text-amber-500" /> Morning 8 AM
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateNotificationPref({ ...pref, slot: 'evening' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-all ${
                      pref.slot === 'evening'
                        ? 'border-[#05166E] bg-indigo-50 text-[#05166E]'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5 text-indigo-600" /> Evening 7 PM
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* Play Store Legal, Support & Account Deletion Card */}
        <div className="card-bento space-y-1 p-3.5">
          <div className="px-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Legal &amp; Support
          </div>
          {[
            {
              label: 'Privacy Policy',
              href: 'https://typing-app-docs.vercel.app/coa-privacy-policy.html',
              Icon: Shield,
            },
            {
              label: 'Terms of Service',
              href: 'https://typing-app-docs.vercel.app/coa-terms.html',
              Icon: FileText,
            },
            {
              label: 'Refund & Cancellation Policy',
              href: 'https://typing-app-docs.vercel.app/coa-refund-policy.html',
              Icon: ShieldCheck,
            },
          ].map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="tap-press flex items-center justify-between rounded-xl px-2.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-slate-400" />
                {label}
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </a>
          ))}
          <button
            type="button"
            onClick={() => setModalMode('delete')}
            className="tap-press flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 active:bg-rose-100"
          >
            <span className="flex items-center gap-2.5">
              <Trash2 className="h-4 w-4" />
              Request Account Deletion
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
          </button>
        </div>
      </div>

      <footer className="flex flex-col items-center gap-1 pt-8 text-center text-[11px] text-slate-400">
        <img
          src="./brand/typing-thalaiva-watermark.png"
          alt="Typing Thalaiva"
          className="h-6 w-auto object-contain opacity-60"
        />
        <span>
          By <strong className="text-slate-600">Typing Thalaiva</strong> • Powered by{' '}
          <strong className="text-slate-600">KVN Techno Labs</strong>
        </span>
      </footer>

      {/* Complete Your Profile / Edit Profile Popup Modal */}
      {(modalMode === 'complete' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-sm space-y-3.5 rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {modalMode === 'complete' ? 'Complete Your Profile' : 'Edit Profile'}
              </h2>
              {modalMode === 'edit' && (
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg p-1 text-slate-400 active:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-500">
                <Mail className="h-3.5 w-3.5" /> Email ID <Lock className="h-3 w-3 text-slate-400" />
                <span className="text-[10px] font-medium">(Locked)</span>
              </span>
              <input
                type="email"
                value={draftEmail}
                readOnly
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-medium text-slate-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                <User className="h-3.5 w-3.5 text-slate-400" /> Full Name
              </span>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#05166E] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-slate-400" /> City / Area
              </span>
              <input
                type="text"
                required
                value={draftArea}
                onChange={(e) => setDraftArea(e.target.value)}
                placeholder="e.g., Chennai, Madurai"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#05166E] focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                <Phone className="h-3.5 w-3.5 text-slate-400" /> Mobile Number
              </span>
              <input
                type="tel"
                required
                maxLength={10}
                value={draftMobile}
                onChange={(e) => setDraftMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#05166E] focus:outline-none"
              />
            </label>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-[#05166E] py-3 text-sm font-extrabold text-white shadow-sm active:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Saving...' : modalMode === 'complete' ? 'Save & Continue' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* Request Account Deletion Modal (Google Play Account Deletion Policy) */}
      {modalMode === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Request Account Deletion
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-slate-400 active:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              We permanently delete your profile, Google email link, quiz scores, accuracy stats, and revision tracker within <strong>7 business days</strong> upon verification.
            </p>
            <div className="space-y-2 pt-1">
              <a
                href={`mailto:support.kvntech@gmail.com?subject=${encodeURIComponent(
                  `COA Account Deletion Request${existing?.email ? ` — ${existing.email}` : ''}`,
                )}&body=${encodeURIComponent(
                  `Please permanently delete my COA Exam DoTE Prep account and personal data.\n\nRegistered Email: ${existing?.email || '(enter your Google email)'}\nUID: ${existing?.uid || 'N/A'}\n`,
                )}`}
                className="tap-press flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-xs font-extrabold text-white"
              >
                <Mail className="h-4 w-4" /> Email Deletion Request
              </a>
              <a
                href="https://typing-app-docs.vercel.app/coa-account-deletion.html"
                target="_blank"
                rel="noopener noreferrer"
                className="tap-press flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Web Deletion Form
              </a>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-full rounded-xl py-2 text-xs font-bold text-slate-500"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
