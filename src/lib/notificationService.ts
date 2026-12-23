/**
 * Smart Twice-Daily Duolingo-Style Local Notification Service for COA Exam DoTE Prep.
 *
 * Strict Play-Store-friendly behavior:
 * - Automatically schedules 2 reminders per calendar day for the next 7 days (14 slots):
 *   1 Morning (8:00 AM) + 1 Evening (7:00 PM). No manual time chooser needed.
 * - Fixed ID range (91001..91014): cancels previous scheduled IDs (91000..91099) before
 *   rescheduling so duplicates NEVER fire.
 * - Personalized with student's first name (or "Champ"), streak, revised count (X/31), next subtopic, & weakest unit:
 *   - Unpaid students -> playful everyday-value nudges (Chicken Biryani ₹199, Cafe Snack ₹99, 2 Teas ₹49), taps open `Courses`.
 *   - Paid students   -> Duolingo-style habit escalation, taps open `Home` / `Quizzes`.
 * - Instant auto-reschedule on name change, quiz/theory completion, or purchase!
 * - Safe no-op on web browsers and when permission is denied.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AppTab, NotificationPreference, StoredProgress, UnlockedModules } from '../types/coa';
import { THEORY_NOTES } from '../data/theoryNotes';
import { getUnitInsights } from './storage';
import { PLAY_STORE_READER_MODE } from './phonepeService';

export const COA_NOTIFICATION_CHANNEL_ID = 'coa_daily_study';
const DAILY_NOTIFICATION_IDS = Array.from({ length: 14 }, (_, i) => 91001 + i);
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

function getFirstName(progress: StoredProgress): string {
  const raw = progress.profile?.name?.trim() || '';
  if (!raw) return 'Champ';
  const first = raw.split(/\s+/)[0];
  return first.length >= 2 ? first.slice(0, 20) : 'Champ';
}

export function buildBuyCourseMessages(progress?: StoredProgress): NotificationTemplate[] {
  const firstName = progress ? getFirstName(progress) : 'Champ';
  return [
    {
      title: `Hey ${firstName}! Ready to Ace COA?`,
      body: `🍗 Hey ${firstName}! Less than 1 Chicken Biryani (₹199) unlocks your entire COA Exam — Theory Notes + FREE PDF + 2,000+ Quizzes + Practical Book!`,
      targetTab: 'courses',
    },
    {
      title: 'Less Than 2 Teas & Snacks ☕',
      body: `🫖 Less than 2 teas & snacks (₹49) unlocks all 2,000+ COA Quizzes, PYQs & Full Mocks!`,
      targetTab: 'courses',
    },
    {
      title: '40% of Paper I Is Easy Marks 🎯',
      body: `🎯 40% of COA Paper I is Two-Statement MCQs — ready to unlock all 14 Unit Exams today, ${firstName}?`,
      targetTab: 'courses',
    },
    {
      title: 'Theory + Quiz + FREE PDF 🍕',
      body: `🍕 Less than 1 Cafe Snack (₹99) unlocks all 31 Study Notes, FREE Theory Book PDF & Feb 2026 PYQs!`,
      targetTab: 'courses',
    },
    {
      title: 'Practical Exam Sorted? ☕',
      body: `☕ Less than 1 Cold Coffee (₹99) gets you all 38 Practical Exercises, NIC e-Office v7 & DoTE Model Forms!`,
      targetTab: 'courses',
    },
    {
      title: `Don’t Stop at Unit 1, ${firstName}!`,
      body: `🚀 You’ve tried Unit 1 free! Unlock the Complete COA Pass (₹199) for lifetime exam access & zero stress.`,
      targetTab: 'courses',
    },
    {
      title: 'One Smart Step to Distinction 🏆',
      body: `👑 Hey ${firstName}, skip 1 biryani and invest ₹199 in your TN DoTE COA pass today — instant PhonePe unlock!`,
      targetTab: 'courses',
    },
  ];
}

export function buildDailyStudyMessages(progress: StoredProgress): NotificationTemplate[] {
  const firstName = getFirstName(progress);
  const streak = progress.streak?.current || 0;
  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const revised = THEORY_NOTES.filter((n) => revisedSet.has(n.id)).length;
  const nextNote = THEORY_NOTES.find((n) => !revisedSet.has(n.id) || !progress.bestScores[n.id]);
  const nextTopic = nextNote ? nextNote.id : 'a 50-Mark Mock';
  const insights = getUnitInsights(progress);
  const weakUnit = insights.weakest?.unit || 'your focus unit';

  return [
    {
      title: streak > 0 ? `${streak}-Day Streak Waiting 🔥` : `Start Your Streak, ${firstName} 🔥`,
      body: `🔥 Hey ${firstName}, your ${streak}-day COA streak is waiting! 5 minutes on ${nextTopic} keeps it alive.`,
      targetTab: 'home',
    },
    {
      title: `Two-Statement Check 👀`,
      body: `👀 ${firstName}, these Two-Statement MCQs won't solve themselves! Crush ${weakUnit} in one quick quiz.`,
      targetTab: 'quizzes',
    },
    {
      title: 'Keep Your Streak Warm 🥺',
      body: `🥺 Don't let your streak cool down! Read 1 short theory note & mark it complete before bed.`,
      targetTab: 'home',
    },
    {
      title: 'Tonight’s 40+/50 Challenge ⚡',
      body: `⚡ Quick challenge: Can you hit 40+/50 on a Feb 2026 PYQ tonight, ${firstName}?`,
      targetTab: 'quizzes',
    },
    {
      title: `${revised}/31 Topics Revised 🏆`,
      body: `🏆 ${revised}/31 topics revised — 10 minutes today = stress-free Distinction on exam day!`,
      targetTab: 'home',
    },
    {
      title: `1 Quick Quiz = Big Confidence`,
      body: `🎯 ${firstName}, sharpen ${weakUnit} with one quick drill today — every mark brings you closer to 45+/50!`,
      targetTab: 'quizzes',
    },
    {
      title: 'Exam-Mode Simulation Time 📝',
      body: `📝 Hey ${firstName}, take 1 timed 50-Mark Full Model Test today and check your real DoTE readiness!`,
      targetTab: 'quizzes',
    },
  ];
}

async function ensureChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: COA_NOTIFICATION_CHANNEL_ID,
      name: 'Daily COA Study Reminders',
      description: 'Twice-daily Duolingo-style reminders for TN DoTE COA revision, quizzes, and course updates.',
      importance: 3,
      visibility: 1,
      lights: true,
      lightColor: '#05166E',
      vibration: true,
    });
  } catch {
    // Channel API is Android-only
  }
}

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
    // Non-fatal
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
 * Schedules EXACTLY 2 notifications per calendar day (8:00 AM & 7:00 PM) for the next 7 days (14 slots).
 * Automatically switches between playful Buy Course nudges and Duolingo-style Study Coach reminders.
 */
export async function syncDailyStudyNotification(
  progress: StoredProgress,
  opts?: { requestPermission?: boolean; forcePrompt?: boolean },
): Promise<{ scheduled: boolean; mode: 'buy_course' | 'study_reminder' | 'off'; count: number }> {
  const pref: NotificationPreference = progress.notificationPref ?? {
    enabled: true,
    slot: 'evening',
  };
  const mode: 'buy_course' | 'study_reminder' =
    PLAY_STORE_READER_MODE || hasAnyPurchasedCourse(progress.unlockedModules)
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
      ? buildBuyCourseMessages(progress)
      : buildDailyStudyMessages(progress);

  const now = new Date();
  const minTime = now.getTime() + 120_000;
  const scheduledTimes: Date[] = [];

  for (let day = 0; scheduledTimes.length < DAILY_NOTIFICATION_IDS.length && day < 10; day++) {
    const morning = new Date(now);
    morning.setDate(now.getDate() + day);
    morning.setHours(8, 0, 0, 0);
    if (morning.getTime() > minTime && scheduledTimes.length < DAILY_NOTIFICATION_IDS.length) {
      scheduledTimes.push(morning);
    }

    const evening = new Date(now);
    evening.setDate(now.getDate() + day);
    evening.setHours(19, 0, 0, 0);
    if (evening.getTime() > minTime && scheduledTimes.length < DAILY_NOTIFICATION_IDS.length) {
      scheduledTimes.push(evening);
    }
  }

  const notifications = scheduledTimes.map((at, idx) => {
    const id = DAILY_NOTIFICATION_IDS[idx];
    const tpl =
      mode === 'study_reminder'
        ? pool[idx % pool.length]
        : pool[(now.getDate() + idx) % pool.length];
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
