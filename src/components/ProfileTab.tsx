import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import type { BankManifest, StoredProgress, StudentProfile } from '../types/coa';
import {
  pullCoaCloudData,
  signInWithGoogleCoa,
  signOutCoa,
  syncCoaProfileToCloud,
} from '../lib/firebaseService';
import { COA_PAYMENTS_ENABLED } from '../lib/phonepeService';

interface ProfileTabProps {
  manifest: BankManifest;
  progress: StoredProgress;
  onSaveProfile: (profile: StudentProfile | null) => void;
  onMergeCloudScores: (scores: StoredProgress['bestScores']) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  manifest,
  progress,
  onSaveProfile,
  onMergeCloudScores,
}) => {
  const existing = progress.profile;
  const [name, setName] = useState(existing?.name ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [areaName, setAreaName] = useState(existing?.areaName ?? '');
  const [mobileNumber, setMobileNumber] = useState(existing?.mobileNumber ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allQuizzes = [
    ...manifest.modules.units,
    ...manifest.modules.pyq,
    ...manifest.modules.govt_model,
    ...manifest.modules.model_tests,
  ];
  const completedCount = allQuizzes.filter((q) => progress.bestScores[q.quiz_id]).length;
  const earnedMarks = allQuizzes.reduce(
    (s, q) => s + (progress.bestScores[q.quiz_id]?.score ?? 0),
    0,
  );

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const signed = await signInWithGoogleCoa();
      const cloud = signed.uid ? await pullCoaCloudData(signed.uid) : null;
      const merged: StudentProfile = {
        ...signed,
        name: cloud?.profile?.name || signed.name || name,
        areaName: cloud?.profile?.areaName || areaName,
        mobileNumber: cloud?.profile?.mobileNumber || mobileNumber,
      };
      setName(merged.name);
      setEmail(merged.email);
      setAreaName(merged.areaName);
      setMobileNumber(merged.mobileNumber);
      onSaveProfile(merged);
      // Merge cloud + local progress cleanly on first login and sync back up
      const mergedScores = { ...progress.bestScores };
      if (cloud?.bestScores) {
        for (const [qid, cRec] of Object.entries(cloud.bestScores)) {
          const lRec = mergedScores[qid];
          if (!lRec || cRec.score > lRec.score || cRec.attempts > lRec.attempts) {
            mergedScores[qid] = {
              ...lRec,
              ...cRec,
              score: Math.max(cRec.score, lRec?.score ?? 0),
              lastAnswers: lRec?.lastAnswers ?? cRec.lastAnswers,
            };
          }
        }
        onMergeCloudScores(cloud.bestScores);
      }
      const synced = await syncCoaProfileToCloud(merged, mergedScores);
      setMessage(
        synced
          ? 'Signed in with Google and synced your progress to cloud!'
          : 'Signed in with Google! Please complete your basic details below.',
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in is unavailable right now. You can save your details locally below.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!name.trim() || !email.trim()) {
      setError('Please enter your Name and Email ID.');
      return;
    }
    setBusy(true);
    const updated: StudentProfile = {
      uid: existing?.uid,
      email: email.trim(),
      name: name.trim(),
      areaName: areaName.trim(),
      mobileNumber: mobileNumber.trim(),
      photoUrl: existing?.photoUrl,
      provider: existing?.provider ?? 'local',
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(updated);

    const synced = await syncCoaProfileToCloud(updated, progress.bestScores);
    setBusy(false);
    setMessage(
      synced
        ? 'Profile & progress synced to cloud successfully!'
        : 'Profile saved on this device (cloud sync will run when signed in online).',
    );
  };

  const handleSignOut = async () => {
    await signOutCoa();
    onSaveProfile(null);
    setMessage('Signed out.');
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Profile Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-900 to-indigo-800 p-5 text-white shadow-lg shadow-blue-950/15">
        <div className="flex items-center gap-3.5">
          {existing?.photoUrl ? (
            <img
              src={existing.photoUrl}
              alt={existing.name}
              className="h-14 w-14 rounded-2xl border-2 border-white/30 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <User className="h-7 w-7 text-blue-100" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold">
              {existing?.name || 'Guest Student'}
            </h1>
            <p className="truncate text-xs text-blue-100">
              {existing?.email || 'Sign in to sync your quiz progress'}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
          <div className="rounded-2xl bg-white/10 py-2">
            <div className="text-base font-extrabold">{completedCount}/{allQuizzes.length}</div>
            <div className="text-[10px] text-blue-100">Quizzes Completed</div>
          </div>
          <div className="rounded-2xl bg-white/10 py-2">
            <div className="text-base font-extrabold">{earnedMarks}</div>
            <div className="text-[10px] text-blue-100">Total Best Marks</div>
          </div>
        </div>
      </div>

      {/* Free Access Status (PhonePe wired behind feature flag) */}
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs font-extrabold text-emerald-950">
            {COA_PAYMENTS_ENABLED ? 'Course Membership' : 'All Modules Free & Unlocked'}
          </div>
          <div className="text-[11px] text-emerald-800">
            Enjoy full access to all units, model tests, and study books.
          </div>
        </div>
      </div>

      {/* Google Sign-In Button */}
      {!existing?.uid && (
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-300 bg-white py-3.5 text-sm font-bold text-slate-900 shadow-xs active:bg-slate-50 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
          ) : (
            <ShieldCheck className="h-5 w-5 text-blue-700" />
          )}
          Continue with Google
        </button>
      )}

      {/* Basic Details Form */}
      <form
        onSubmit={handleSaveDetails}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Student Details
          </h2>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700">
            <Cloud className="h-3.5 w-3.5" /> Auto Sync
          </span>
        </div>

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Mail className="h-3.5 w-3.5 text-slate-400" /> Email ID
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@example.com"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <User className="h-3.5 w-3.5 text-slate-400" /> Full Name
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-slate-400" /> Area / City Name
          </span>
          <input
            type="text"
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
            placeholder="e.g., Chennai, Gummidipoondi"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Phone className="h-3.5 w-3.5 text-slate-400" /> Mobile Number
          </span>
          <input
            type="tel"
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </label>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}
        {message && (
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-blue-800 py-3 text-sm font-bold text-white shadow-sm active:bg-blue-900 disabled:opacity-60"
        >
          {busy ? 'Saving...' : 'Save Details & Sync'}
        </button>
      </form>

      {existing && (
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-rose-600 active:bg-rose-50"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      )}

      <footer className="flex flex-col items-center gap-1 pt-2 text-center text-[11px] text-slate-400">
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
    </div>
  );
};
