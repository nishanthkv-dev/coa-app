import React, { useEffect, useRef, useState } from 'react';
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
  Phone,
  Shield,
  ShieldCheck,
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
  AuthCancelledError,
  deleteCoaAccountSelf,
  pullCoaCloudData,
  signInWithGoogleCoa,
  signOutCoa,
  syncCoaProfileToCloud,
} from '../lib/firebaseService';
import { UserAvatar } from './UserAvatar';
import { CompleteProfileModal } from './CompleteProfileModal';
import { MobileDigitInput, isValidIndianMobile, normalizeIndianMobile } from './MobileDigitInput';
import { getNotificationPermissionState } from '../lib/notificationService';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';
import { mergeCloudProgress, readProgress, readStoredShortcutProgress } from '../lib/storage';

interface ProfileTabProps {
  progress: StoredProgress;
  onSaveProfile: (profile: StudentProfile | null) => void;
  onMergeCloudScores: (scores: StoredProgress['bestScores']) => void;
  onUpdateUnlockedModules: (
    mods: Partial<UnlockedModules>,
    authoritative?: boolean,
    expiryMeta?: { accessExpiresAt?: string | null; isExpired?: boolean },
  ) => void;
  onUpdateNotificationPref: (pref: NotificationPreference) => void;
  onUpdateDailyGoal?: (target: 1 | 2 | 3) => void;
  onSignedIn?: () => void;
  registerBackHandler?: (fn: () => boolean) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  progress,
  onSaveProfile,
  onMergeCloudScores,
  onUpdateUnlockedModules,
  onUpdateNotificationPref,
  onUpdateDailyGoal,
  onSignedIn,
  registerBackHandler,
}) => {
  const existing = progress.profile;
  const isSignedIn = Boolean(existing?.email);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteStatusMsg, setDeleteStatusMsg] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'prompt' | 'unsupported'>('prompt');

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getNotificationPermissionState().then((perm) => {
      if (!cancelled && isMountedRef.current) setNotifPerm(perm);
    });
    return () => {
      cancelled = true;
    };
  }, [progress.notificationPref.enabled]);

  // Popup modal state for onboarding / editing profile / account deletion (Email ID is ALWAYS read-only!)
  const [modalMode, setModalMode] = useState<'complete' | 'edit' | 'delete' | null>(null);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (modalMode === 'edit' || modalMode === 'delete' || modalMode === 'complete') {
        if (modalMode === 'delete') {
          if (busy) return true;
          setDeleteConfirmText('');
          setDeleteStatusMsg(null);
        }
        if (modalMode === 'complete') {
          try {
            sessionStorage.setItem('coa_profile_setup_skipped', '1');
          } catch {
            // Ignore
          }
          setPendingProfileBase(null);
        }
        setModalMode(null);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, modalMode, busy]);
  const [draftName, setDraftName] = useState('');
  const [draftArea, setDraftArea] = useState('');
  const [draftMobile, setDraftMobile] = useState('');
  const [draftEmail, setDraftEmail] = useState('');
  const [pendingProfileBase, setPendingProfileBase] = useState<StudentProfile | null>(null);

  const getFreshCloudSyncPayload = () => {
    const fresh = readProgress();
    return {
      bestScores: fresh.bestScores,
      extra: {
        unitStats: fresh.unitStats,
        mistakes: fresh.mistakes,
        streak: fresh.streak,
        completedTheorySubtopics: fresh.completedTheorySubtopics,
        shortcutFlashcards: readStoredShortcutProgress(),
      },
    };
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

      // F-14: Save profile FIRST so cross-account switch wipes Student A's local state before merging Student B's cloud data
      onSaveProfile(merged);

      if (cloud) {
        const mergedProgress = mergeCloudProgress(cloud);
        onMergeCloudScores(mergedProgress.bestScores);
      }
      if (cloud?.unlockedModules) {
        onUpdateUnlockedModules(cloud.unlockedModules, true, {
          accessExpiresAt: cloud.accessExpiresAt ?? null,
          isExpired: cloud.isExpired,
        });
      }

      if (!isMountedRef.current) return;

      // Show Complete Your Profile popup if City or Mobile is missing (unless skipped this session)
      const needsDetails =
        !merged.name.trim() ||
        !merged.areaName.trim() ||
        !isValidIndianMobile(normalizeIndianMobile(merged.mobileNumber || ''));
      let skippedThisSession = false;
      try {
        skippedThisSession =
          typeof sessionStorage !== 'undefined' &&
          sessionStorage.getItem('coa_profile_setup_skipped') === '1';
      } catch {
        skippedThisSession = false;
      }

      if (needsDetails && !skippedThisSession) {
        setPendingProfileBase(merged);
        setDraftEmail(merged.email);
        setDraftName(merged.name);
        setDraftArea(merged.areaName);
        setDraftMobile(normalizeIndianMobile(merged.mobileNumber || ''));
        setModalMode('complete');
      } else {
        if (onSignedIn) onSignedIn();
        const freshPayload = getFreshCloudSyncPayload();
        const synced = await syncCoaProfileToCloud(merged, freshPayload.bestScores, freshPayload.extra);
        if (!isMountedRef.current) return;
        setMessage(
          synced
            ? 'Signed in with Google and saved to cloud!'
            : 'Signed in with Google!',
        );
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      if (err instanceof AuthCancelledError) {
        // Silent dismiss when student closes or cancels the Google account picker
        setError(null);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not complete Google Sign-In. Please check your internet connection and try again.',
        );
      }
    } finally {
      if (isMountedRef.current) setBusy(false);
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
    const mobileDigits = normalizeIndianMobile(draftMobile);
    if (!isValidIndianMobile(mobileDigits)) {
      setError('Please enter a valid 10-digit Indian mobile number (starts with 6, 7, 8, or 9).');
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
    const freshPayload = getFreshCloudSyncPayload();
    const synced = await syncCoaProfileToCloud(updated, freshPayload.bestScores, freshPayload.extra);
    if (!isMountedRef.current) return;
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
    try {
      sessionStorage.removeItem('coa_profile_setup_skipped');
    } catch {
      // Ignore storage restriction
    }
    onSaveProfile(null);
    if (!isMountedRef.current) return;
    setModalMode(null);
    setMessage(null);
    setError(null);
  };

  return (
    <div className="flex min-h-full flex-col justify-between px-4 pb-6 pt-5">
      <div className="space-y-4">
        {!isSignedIn ? (
          /* Signed Out: Clean, ONLY ONE primary Sign in with Google button */
          <div className="card-bento mt-6 flex flex-col items-center rounded-3xl px-6 py-10 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-200/80 shadow-sm">
              <User className="h-10 w-10" strokeWidth={1.8} />
            </div>
            <h1 className="mt-5 text-[21px] font-extrabold text-slate-900">Student Profile</h1>
            <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-slate-500">
              Sign in with Google to save your progress, unlock courses, and access your account on any device.
            </p>

            {error && (
              <div className="mt-4 w-full overflow-hidden break-words rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="tap-press mt-6 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#05166E] py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-amber-300" strokeWidth={1.9} />
              )}
              {busy ? 'Signing in...' : error ? 'Try Again with Google' : 'Sign in with Google'}
            </button>
            <p className="mt-3 text-[11.5px] font-medium text-slate-500">
              {PLAY_STORE_READER_MODE
                ? 'Your progress & account access stay safely synced to your Google account.'
                : 'Your progress & purchases stay safely synced to your Google account.'}
            </p>
          </div>
        ) : (
          /* Signed In: Clean Read-Only Student Card (NO Google Sign-In button, NO courses, NO stats) */
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#05166E] via-blue-900 to-indigo-800 p-5 text-white shadow-lg shadow-blue-950/15">
              <div className="flex items-center gap-3.5">
                <UserAvatar
                  photoUrl={existing?.photoUrl}
                  name={existing?.name}
                  signedIn
                  size="lg"
                  showVerifiedDot
                />
                <div className="min-w-0 flex-1">
                  <h1 className="truncate text-[20px] font-extrabold tracking-tight">
                    {existing?.name || 'COA Student'}
                  </h1>
                  <p className="mt-0.5 truncate text-[12.5px] text-blue-100">{existing?.email}</p>
                </div>
              </div>
            </div>

            {message && (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
              </div>
            )}

            <div className="card-bento space-y-3 p-4">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-100">
                  <Mail className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Email ID <Lock className="h-3 w-3" strokeWidth={2} />
                  </div>
                  <div className="truncate text-[14px] font-semibold text-slate-800">
                    {existing?.email}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-100">
                  <User className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Full Name
                  </div>
                  <div className="truncate text-[14px] font-semibold text-slate-900">
                    {existing?.name || '—'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-100">
                  <MapPin className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    City / Area
                  </div>
                  <div className="truncate text-[14px] font-semibold text-slate-900">
                    {existing?.areaName || '—'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#05166E] ring-1 ring-inset ring-indigo-100">
                  <Phone className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Mobile Number
                  </div>
                  <div className="truncate text-[14px] font-semibold text-slate-900">
                    {existing?.mobileNumber || '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={openEditModal}
                className="tap-press flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#05166E] py-3 text-xs font-extrabold text-white shadow-sm"
              >
                <Edit3 className="h-4 w-4" strokeWidth={1.9} /> Edit Profile
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="tap-press flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-700 active:bg-rose-100"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.9} /> Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Intelligent Study Goals & Notification Preferences */}
        {(() => {
          const pref: NotificationPreference = progress.notificationPref ?? {
            enabled: true,
            slot: 'evening',
            reminderHour: 19,
            quietStartHour: 21,
            quietEndHour: 7,
            maxPerDay: 1,
            categories: {
              dailyGoal: true,
              weakTopics: true,
              streakMilestones: true,
              weeklySummary: true,
            },
          };
          const cats = pref.categories ?? {
            dailyGoal: true,
            weakTopics: true,
            streakMilestones: true,
            weeklySummary: true,
          };
          const rHour = pref.reminderHour ?? (pref.slot === 'morning' ? 8 : 19);
          const qStart = pref.quietStartHour ?? 21;
          const qEnd = pref.quietEndHour ?? 7;
          const formatHr = (h: number) => {
            const hh = h % 12 === 0 ? 12 : h % 12;
            return `${hh}:00 ${h < 12 ? 'AM' : 'PM'}`;
          };

          return (
            <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              {/* Daily Study Goal Target */}
              {onUpdateDailyGoal && (
                <div className="space-y-2 border-b border-slate-100 pb-3.5">
                  <div className="text-xs font-extrabold text-slate-900">Daily Study Goal</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((t) => {
                      const active = (progress.dailyGoalTarget || 1) === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => onUpdateDailyGoal(t)}
                          className={`tap-press min-h-[44px] rounded-xl border text-xs font-extrabold ${
                            active
                              ? 'border-[#05166E] bg-[#05166E] text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {t} {t === 1 ? 'task' : 'tasks'}/day
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Master Notification Toggle */}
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
                      Study Reminders
                    </div>
                    <div className="text-[11.5px] font-medium text-slate-500">
                      {pref.enabled
                        ? `Max ${pref.maxPerDay === 2 ? '2' : '1'}/day · ${formatHr(rHour)} · Quiet ${formatHr(qStart)}–${formatHr(qEnd)}`
                        : 'Reminders paused'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pref.enabled}
                  aria-label="Toggle daily study reminders"
                  onClick={() =>
                    onUpdateNotificationPref({ ...pref, enabled: !pref.enabled })
                  }
                  className="flex min-h-[44px] min-w-[52px] items-center justify-end"
                >
                  <span
                    className={`relative block h-6 w-11 shrink-0 rounded-full transition-colors ${
                      pref.enabled ? 'bg-[#05166E]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-all ${
                        pref.enabled ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </span>
                </button>
              </div>

              {pref.enabled && notifPerm === 'denied' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-medium text-amber-900">
                  Notifications are turned off in Android Settings. Enable them under App Info → Notifications to receive study reminders.
                </div>
              )}

              {pref.enabled && (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {/* Preferred Reminder Time */}
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pref-reminder-hour" className="text-xs font-semibold text-slate-700">
                      Reminder Time
                    </label>
                    <select
                      id="pref-reminder-hour"
                      value={rHour}
                      onChange={(e) => {
                        const hr = Number(e.target.value);
                        onUpdateNotificationPref({
                          ...pref,
                          reminderHour: hr,
                          slot: hr < 12 ? 'morning' : 'evening',
                        });
                      }}
                      className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-900"
                    >
                      <option value={7}>7:00 AM</option>
                      <option value={8}>8:00 AM</option>
                      <option value={10}>10:00 AM</option>
                      <option value={17}>5:00 PM</option>
                      <option value={18}>6:00 PM</option>
                      <option value={19}>7:00 PM</option>
                      <option value={20}>8:00 PM</option>
                    </select>
                  </div>

                  {/* Quiet Hours */}
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pref-quiet-hours" className="text-xs font-semibold text-slate-700">
                      Quiet Hours
                    </label>
                    <select
                      id="pref-quiet-hours"
                      value={`${qStart}-${qEnd}`}
                      onChange={(e) => {
                        const [s, en] = e.target.value.split('-').map(Number);
                        onUpdateNotificationPref({ ...pref, quietStartHour: s, quietEndHour: en });
                      }}
                      className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-900"
                    >
                      <option value="21-7">9:00 PM – 7:00 AM</option>
                      <option value="22-7">10:00 PM – 7:00 AM</option>
                      <option value="20-8">8:00 PM – 8:00 AM</option>
                      <option value="22-8">10:00 PM – 8:00 AM</option>
                    </select>
                  </div>

                  {/* Reminder Categories */}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {(
                      [
                        { key: 'dailyGoal', label: 'Daily Goal' },
                        { key: 'weakTopics', label: 'Weak Topics' },
                        { key: 'streakMilestones', label: 'Milestones' },
                        { key: 'weeklySummary', label: 'Weekly Summary' },
                      ] as const
                    ).map(({ key, label }) => {
                      const on = Boolean(cats[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={on}
                          onClick={() =>
                            onUpdateNotificationPref({
                              ...pref,
                              categories: { ...cats, [key]: !on },
                            })
                          }
                          className={`tap-press min-h-[44px] rounded-xl border px-2 text-[11px] font-bold ${
                            on
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {on ? '✓ ' : ''}{label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Play Store Legal, Support & Account Deletion Card */}
        <div className="card-bento space-y-1 p-3.5">
          <div className="px-1.5 pb-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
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
            ...(PLAY_STORE_READER_MODE
              ? []
              : [
                  {
                    label: 'Refund & Cancellation Policy',
                    href: 'https://typing-app-docs.vercel.app/coa-refund-policy.html',
                    Icon: ShieldCheck,
                  },
                ]),
          ].map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="tap-press flex min-h-[44px] items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/70">
                  <Icon className="h-4 w-4" strokeWidth={1.9} />
                </span>
                {label}
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.9} />
            </a>
          ))}
          <button
            type="button"
            onClick={() => setModalMode('delete')}
            className="tap-press flex min-h-[44px] w-full items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-bold text-rose-600 hover:bg-rose-50 active:bg-rose-100"
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/70">
                <Trash2 className="h-4 w-4" strokeWidth={1.9} />
              </span>
              Request Account Deletion
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <footer className="flex flex-col items-center gap-1 pt-8 text-center text-[11px] text-slate-500">
        <img
          src="./brand/typing-thalaiva-watermark.png"
          alt="Typing Thalaiva"
          className="h-6 w-auto object-contain opacity-60"
        />
        <span>
          By <strong className="text-slate-600">Typing Thalaiva</strong>
        </span>
      </footer>

      {/* Post-Sign-In Onboarding Modal (Complete Profile with 10-box Mobile Input) */}
      {modalMode === 'complete' && (pendingProfileBase ?? existing) && (
        <CompleteProfileModal
          profile={(pendingProfileBase ?? existing)!}
          busy={busy}
          onSave={async (updated) => {
            setBusy(true);
            onSaveProfile(updated);
            const freshPayload = getFreshCloudSyncPayload();
            const synced = await syncCoaProfileToCloud(updated, freshPayload.bestScores, freshPayload.extra);
            if (!isMountedRef.current) return;
            setBusy(false);
            setModalMode(null);
            setPendingProfileBase(null);
            setMessage(synced ? 'Profile saved & ready!' : 'Profile saved on this device.');
            if (onSignedIn) onSignedIn();
          }}
          onSkip={() => {
            try {
              sessionStorage.setItem('coa_profile_setup_skipped', '1');
            } catch {
              // Ignore
            }
            setModalMode(null);
            setPendingProfileBase(null);
            if (onSignedIn) onSignedIn();
          }}
        />
      )}

      {/* Edit Profile Popup Modal (Email permanently locked) */}
      {modalMode === 'edit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-sm space-y-3.5 rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Edit Profile
              </h2>
              {modalMode === 'edit' && (
                <button
                  type="button"
                  aria-label="Close edit profile dialog"
                  onClick={() => setModalMode(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 active:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="block space-y-1">
              <span className="flex items-center gap-1 text-xs font-bold text-slate-500">
                <Mail className="h-3.5 w-3.5" /> Email ID <Lock className="h-3 w-3 text-slate-400" />
                <span className="text-[11.5px] font-medium">(Locked)</span>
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

            <MobileDigitInput
              value={draftMobile}
              onChange={setDraftMobile}
              disabled={busy}
            />

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="tap-press min-h-[48px] w-full rounded-2xl bg-[#05166E] py-3 text-sm font-extrabold text-white shadow-sm disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Changes'}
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
                Delete Account &amp; Data
              </h2>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setModalMode(null);
                  setDeleteConfirmText('');
                  setDeleteStatusMsg(null);
                }}
                aria-label="Close dialog"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 active:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Permanently removes your Google sign-in account, profile, quiz scores, accuracy stats, streaks, revision tracker, and local drafts. Anonymized payment ledger records (no name, email, or phone) may be kept up to <strong>8 years</strong> under Indian tax/GST rules (7 tax years post-tax-year; longer if under appeal).
            </p>
            {isSignedIn && (
              <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
                <label
                  htmlFor="delete-confirm-input"
                  className="block text-[11px] font-bold text-rose-900"
                >
                  Type <span className="font-mono">DELETE</span> to permanently delete your account now
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  autoCapitalize="characters"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE"
                  disabled={busy}
                  className="w-full rounded-xl border border-rose-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-rose-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  onClick={async () => {
                    setBusy(true);
                    setDeleteStatusMsg(null);
                    const res = await deleteCoaAccountSelf();
                    if (!res.ok) {
                      if (!isMountedRef.current) return;
                      setBusy(false);
                      setDeleteStatusMsg(res.error || 'Could not complete instant deletion.');
                      return;
                    }
                    try {
                      await signOutCoa();
                    } catch {
                      // Auth user already deleted on server
                    }
                    try {
                      Object.keys(localStorage)
                        .filter((k) => k.startsWith('coa_'))
                        .forEach((k) => localStorage.removeItem(k));
                    } catch {
                      // ignore storage restriction
                    }
                    try {
                      sessionStorage.removeItem('coa_profile_setup_skipped');
                    } catch {
                      // ignore storage restriction
                    }
                    onSaveProfile(null);
                    if (!isMountedRef.current) return;
                    setDeleteConfirmText('');
                    setModalMode(null);
                    setBusy(false);
                  }}
                  className="tap-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  {busy ? 'Deleting Account...' : 'Delete Account Permanently'}
                </button>
              </div>
            )}
            {deleteStatusMsg && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                {deleteStatusMsg}
              </div>
            )}
            <div className="space-y-2 pt-1">
              <a
                href={`mailto:support.kvntech@gmail.com?subject=${encodeURIComponent(
                  `COA Account Deletion Request${existing?.email ? ` — ${existing.email}` : ''}`,
                )}&body=${encodeURIComponent(
                  `Please permanently delete my COA Topper account and personal data.\n\nRegistered Email: ${existing?.email || '(enter your Google email)'}\nUID: ${existing?.uid || 'N/A'}\n`,
                )}`}
                className="tap-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-2.5 text-xs font-bold text-rose-700"
              >
                <Mail className="h-4 w-4" /> Email Deletion Request (7 business days)
              </a>
              <a
                href="https://typing-app-docs.vercel.app/coa-account-deletion.html"
                target="_blank"
                rel="noopener noreferrer"
                className="tap-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Web Deletion Form
              </a>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setModalMode(null);
                  setDeleteConfirmText('');
                  setDeleteStatusMsg(null);
                }}
                className="min-h-[44px] w-full rounded-xl py-2 text-xs font-bold text-slate-500"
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
