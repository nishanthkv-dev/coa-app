/**
 * Smart Once-a-Day Local Notification Service for COA Exam DoTE Prep.
 *
 * Strict Play-Store-friendly behavior:
 * - At most 1 notification per calendar day (default 7:00 PM; user toggle + Morning 8 AM / Evening 7 PM in Profile).
 * - Fixed ID range (91001..91007): always cancels previously scheduled reminders before rescheduling so duplicates NEVER fire.
 * - Dynamic 7-day rotating messages:
 *   - Unpaid users -> high-converting Course reminders (₹99 Combo + FREE Theory PDF, ₹49 Quiz, ₹99 Practical), taps open `Courses`.
 *   - Paid users   -> motivating Duolingo-style Practice/Revision reminders with streak & weak unit, taps open `Home` / `Quizzes`.
 * - Instant auto-switch whenever `unlockedModules` updates (login restore, PhonePe return, payment verification).
 * - Safe no-op on web browsers and when permission is denied.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AppTab, NotificationPreference, StoredProgress, UnlockedModules } from '../types/coa';
import { getUnitInsights } from './storage';

export const COA_NOTIFICATION_CHANNEL_ID = 'coa_daily_study';
const DAILY_NOTIFICATION_IDS = [91001, 91002, 91003, 91004, 91005, 91006, 91007];
const PERM_REQUESTED_KEY = 'coa_notif_perm_prompted_v1';

export interface NotificationTemplate {
  title: string;
  body: string;
  targetTab: AppTab;
}

export function hasAnyPurchasedCourse(mods?: UnlockedModules): boolean {
  if (!mods) return false;
  return Boolean(
    mods.complete_pass || mods.quiz || mods.theory || mods.practical || mods.theory_quiz_combo,
  );
}

export function buildBuyCourseMessages(): NotificationTemplate[] {
  return [
    {
      title: 'All-in-One COA Mastery Pass — ₹199',
      body: '👑 Paper I Theory + Paper II Practical + FREE Theory PDF + 2,000+ Quizzes — less than ₹3/day!',
      targetTab: 'courses',
    },
    {
      title: 'COA Exam DoTE Prep',
      body: '🔥 Master TN DoTE COA! Get 31 Study Notes + 2,000+ Quizzes + FREE Theory Book PDF for ₹99.',
      targetTab: 'courses',
    },
    {
      title: 'Boost Your Paper I Score',
      body: '🎯 40% of COA Paper I is Two-Statement MCQs — unlock all 14 Unit Exams & Feb 2026 PYQs today!',
      targetTab: 'courses',
    },
    {
      title: 'Ready Beyond Unit 1?',
      body: '📘 Ready to go beyond Unit 1? Unlock Theory Notes + FREE Theory PDF + All Quizzes in 1 tap.',
      targetTab: 'courses',
    },
    {
      title: 'Best Value Combo — ₹99',
      body: '✨ Don’t just guess answers! Pair 31 revision notes + FREE Theory Book PDF with every quiz for ₹99.',
      targetTab: 'courses',
    },
    {
      title: 'Complete Practical Guide',
      body: '🖥️ Preparing for COA Practicals? Unlock all 38 Official Exercises & DoTE Model Forms PDF for ₹99.',
      targetTab: 'courses',
    },
    {
      title: 'Quizzes Only Option — ₹49',
      body: '⚡ Just want mock practice? Unlock all 5 Feb 2026 PYQs, 7 Govt Model Sets & 5 Full Mocks from ₹49!',
      targetTab: 'courses',
    },
    {
      title: 'Clear COA with Confidence',
      body: '🏆 Revise smarter every day: Study Theory → Mark Complete → Attend Quiz. Unlock your full pack now!',
      targetTab: 'courses',
    },
  ];
}

export function buildDailyStudyMessages(progress: StoredProgress): NotificationTemplate[] {
  const streak = progress.streak?.current || 0;
  const revisedCount = progress.completedTheorySubtopics?.length || 0;
  const insights = getUnitInsights(progress);
  const weakUnitLabel = insights.weakest?.unit || 'your weakest unit';
  const streakLine =
    streak > 0
      ? `Keep your ${streak}-day streak alive!`
      : 'Start a fresh study streak today!';

  return [
    {
      title: 'Time for Your 10-Min COA Boost',
      body: `📚 10-minute COA study time! Read 1 subtopic note + attend its quiz. ${streakLine}`,
      targetTab: 'home',
    },
    {
      title: 'Quick Revision Boost',
      body: `⚡ Quick revision boost: Practice ${weakUnitLabel} today and lock in 45+/50!`,
      targetTab: 'quizzes',
    },
    {
      title: '50-Mark Exam Challenge',
      body: '🏆 Ready for a 50-Mark Exam? Test yourself with a Unit Exam or Feb 2026 PYQ tonight.',
      targetTab: 'quizzes',
    },
    {
      title: 'Revision Progress Check',
      body: `✅ You’ve revised ${revisedCount}/31 subtopics so far — mark 1 more complete today in 3 minutes!`,
      targetTab: 'home',
    },
    {
      title: 'Practice What Counts',
      body: '🎯 Master Two-Statement 2M questions & Match-the-Following blocks with one focused session today.',
      targetTab: 'quizzes',
    },
    {
      title: 'Keep Momentum Going',
      body: `🔥 Consistency clears DoTE Paper I. ${streakLine} One quick quiz makes a big difference.`,
      targetTab: 'home',
    },
    {
      title: 'Weekend Mock Reminder',
      body: '📝 Take a timed 1-hour / 50-mark Full Model Test to measure your real exam readiness.',
      targetTab: 'quizzes',
    },
  ];
}

function getSlotHour(slot: NotificationPreference['slot']): { hour: number; minute: number } {
  return slot === 'morning' ? { hour: 8, minute: 0 } : { hour: 19, minute: 0 };
}

/**
 * Ensures the dedicated Android notification channel exists with #05166E accent color.
 */
async function ensureChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: COA_NOTIFICATION_CHANNEL_ID,
      name: 'Daily COA Study Reminders',
      description: 'Once-a-day reminders for TN DoTE COA revision, quizzes, and course updates.',
      importance: 3, // DEFAULT (visible banner without intrusive sound spam)
      visibility: 1, // PUBLIC
      lights: true,
      lightColor: '#05166E',
      vibration: true,
    });
  } catch {
    // Channel API is Android-only; ignore elsewhere
  }
}

/**
 * Cancels all known COA daily notification IDs so duplicates can NEVER fire.
 */
export async function cancelAllDailyStudyNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const cancelIds = new Set<number>(DAILY_NOTIFICATION_IDS);
    const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] }));
    for (const n of pending.notifications) {
      if (typeof n.id === 'number' && n.id >= 91000 && n.id <= 91099) {
        cancelIds.add(n.id);
      }
    }
    await LocalNotifications.cancel({
      notifications: [...cancelIds].map((id) => ({ id })),
    });
  } catch {
    // Never break app flow on notification cancel failure
  }
}

export async function getNotificationPermissionState(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  if (!Capacitor.isNativePlatform()) return 'unsupported';
  try {
    const status = await LocalNotifications.checkPermissions();
    return status.display === 'granted'
      ? 'granted'
      : status.display === 'denied'
        ? 'denied'
        : 'prompt';
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermissionIfNeeded(forcePrompt = false): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const current = await LocalNotifications.checkPermissions();
    if (current.display === 'granted') return true;
    if (current.display === 'denied' && !forcePrompt) return false;

    if (!forcePrompt) {
      try {
        if (localStorage.getItem(PERM_REQUESTED_KEY) === '1') return false;
        localStorage.setItem(PERM_REQUESTED_KEY, '1');
      } catch {
        // Ignore storage error
      }
    }
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Schedules EXACTLY 1 notification per calendar day for the next 7 days.
 * Automatically switches between Buy Course (Case A) and Study Practice (Case B).
 */
export async function syncDailyStudyNotification(
  progress: StoredProgress,
  opts?: { requestPermission?: boolean; forcePrompt?: boolean },
): Promise<{ scheduled: boolean; mode: 'buy_course' | 'study_reminder' | 'off'; count: number }> {
  const pref: NotificationPreference = progress.notificationPref ?? {
    enabled: true,
    slot: 'evening',
  };
  const mode: 'buy_course' | 'study_reminder' = hasAnyPurchasedCourse(progress.unlockedModules)
    ? 'study_reminder'
    : 'buy_course';

  if (!Capacitor.isNativePlatform()) {
    return { scheduled: false, mode: pref.enabled ? mode : 'off', count: 0 };
  }

  await cancelAllDailyStudyNotifications();

  if (!pref.enabled) {
    return { scheduled: false, mode: 'off', count: 0 };
  }

  let granted = false;
  if (opts?.requestPermission) {
    granted = await requestNotificationPermissionIfNeeded(Boolean(opts.forcePrompt));
  } else {
    granted = (await getNotificationPermissionState()) === 'granted';
  }

  if (!granted) {
    return { scheduled: false, mode, count: 0 };
  }

  await ensureChannel();

  const pool =
    mode === 'buy_course'
      ? buildBuyCourseMessages()
      : buildDailyStudyMessages(progress);

  const { hour, minute } = getSlotHour(pref.slot);
  const now = new Date();
  const base = new Date(now);
  base.setHours(hour, minute, 0, 0);

  // If today's chosen time has already passed (or is < 2 minutes away), start tomorrow
  const startDayOffset = base.getTime() <= now.getTime() + 120_000 ? 1 : 0;

  const notifications = DAILY_NOTIFICATION_IDS.map((id, idx) => {
    const at = new Date(base);
    at.setDate(base.getDate() + startDayOffset + idx);
    const tpl = pool[(now.getDate() + idx) % pool.length];
    return {
      id,
      title: tpl.title,
      body: tpl.body,
      channelId: COA_NOTIFICATION_CHANNEL_ID,
      smallIcon: 'ic_stat_coa',
      iconColor: '#05166E',
      schedule: {
        at,
        allowWhileIdle: true,
      },
      extra: {
        targetTab: tpl.targetTab,
        category: mode,
      },
    };
  });

  try {
    await LocalNotifications.schedule({ notifications });
    return { scheduled: true, mode, count: notifications.length };
  } catch {
    return { scheduled: false, mode, count: 0 };
  }
}

/**
 * Registers notification tap listener so tapping a reminder opens the right tab.
 * Returns a cleanup callback.
 */
export function registerNotificationTapListener(
  onNavigate: (tab: AppTab) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  const listenerPromise = LocalNotifications.addListener(
    'localNotificationActionPerformed',
    (event) => {
      try {
        const extra = (event.notification?.extra ?? {}) as {
          targetTab?: string;
          category?: string;
        };
        if (extra.targetTab === 'courses') {
          onNavigate('courses');
        } else if (extra.targetTab === 'quizzes') {
          onNavigate('quizzes');
        } else if (extra.category === 'buy_course') {
          onNavigate('courses');
        } else {
          onNavigate('home');
        }
      } catch {
        // Ignore malformed payloads
      }
    },
  );

  return () => {
    void listenerPromise.then((h) => h.remove()).catch(() => undefined);
  };
}
