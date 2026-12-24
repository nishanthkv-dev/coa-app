/**
 * Duolingo-Style Twice-Daily Local Notification Engine for COA Exam DoTE Prep.
 *
 * Strict Play-Store-friendly behavior:
 * - Automatically schedules 2 reminders per calendar day for the next 7 days (14 slots):
 *   1 Morning (8:00 AM) + 1 Evening (7:00 PM). Zero manual time chooser.
 * - Fixed ID range (91001..91014): cancels 91000..91099 before rescheduling so duplicates NEVER fire.
 * - High-importance Android channel (`coa_daily_coach`, importance: 4) for crisp heads-up banners.
 * - Smart "Already Studied Today" adaptation: switches tonight's 7 PM nudge to a celebratory bonus message.
 * - Respects PLAY_STORE_READER_MODE (0 payment nudges when true; max 2 gentle nudges/week when false & unpaid).
 * - Deep tap routing via `extra: { targetTab, subtopicId? }`.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AppTab, NotificationPreference, StoredProgress, UnlockedModules } from '../types/coa';
import { THEORY_NOTES } from '../data/theoryNotes';
import { getUnitInsights } from './storage';
import { PLAY_STORE_READER_MODE } from './phonepeService';
import { getSubtopicShortTitle } from './theoryVisuals';

export const COA_NOTIFICATION_CHANNEL_ID = 'coa_daily_coach';
const DAILY_NOTIFICATION_IDS = Array.from({ length: 14 }, (_, i) => 91001 + i);
const PERM_REQUESTED_KEY = 'coa_notif_perm_prompted_v1';

export interface NotificationTemplate {
  title: string;
  body: string;
  targetTab: AppTab;
  subtopicId?: string;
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

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getPersonalContext(progress: StoredProgress) {
  const firstName = getFirstName(progress);
  const streak = progress.streak?.current || 0;
  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const revised = THEORY_NOTES.filter((n) => revisedSet.has(n.id)).length;
  const nextNote = THEORY_NOTES.find((n) => !revisedSet.has(n.id) || !progress.bestScores[n.id]) ?? THEORY_NOTES[0];
  const nextTopic = getSubtopicShortTitle(nextNote.id, nextNote.title);
  const mistakeCount = Object.keys(progress.mistakes || {}).length;
  const insights = getUnitInsights(progress);
  const weakUnit = insights.weakest?.unit || `Unit ${nextNote.unit}`;
  const studiedToday = progress.streak?.lastStudyDate === todayKey();
  return { firstName, streak, revised, nextNote, nextTopic, mistakeCount, weakUnit, studiedToday };
}

export function buildMorningMessages(progress: StoredProgress): NotificationTemplate[] {
  const { firstName, revised, nextNote, nextTopic, mistakeCount } = getPersonalContext(progress);
  return [
    {
      title: `Morning ${firstName}! ☕`,
      body: `3 mins on ${nextTopic} = easy DoTE marks locked in before college starts.`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: `Quick Check, ${firstName}! 🧠`,
      body: `Can you beat your last score today? One fast quiz warms up your brain.`,
      targetTab: 'quizzes',
    },
    {
      title: `${revised}/31 Topics Done 🚀`,
      body: `Knock out ${nextTopic} in 3 mins and stay ahead of the COA syllabus.`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: mistakeCount > 0 ? `${mistakeCount} Cards Ready 👀` : `Fresh Morning Drill 🎯`,
      body:
        mistakeCount > 0
          ? `${mistakeCount} missed questions in your Revision Bank are waiting — crush them in 3 mins!`
          : `Top DoTE scorers start with 1 quick quiz every morning. Let's go, ${firstName}!`,
      targetTab: mistakeCount > 0 ? 'performance' : 'quizzes',
    },
    {
      title: `Beat the Paper I Traps ⚡`,
      body: `40% of marks are Two-Statement MCQs! Read ${nextTopic} with visual diagrams now.`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: `Hey ${firstName}, 10-Min Win! 🏆`,
      body: `Small daily wins beat last-minute cramming. Ready for a quick warm-up quiz?`,
      targetTab: 'quizzes',
    },
    {
      title: `Exam-Day Confidence 💪`,
      body: `Revised ${revised}/31 so far! Tap to read your next bite-sized visual note.`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
  ];
}

export function buildEveningMessages(
  progress: StoredProgress,
  includeGentleValueNudge: boolean,
): NotificationTemplate[] {
  const { firstName, streak, revised, nextNote, nextTopic, mistakeCount, weakUnit } =
    getPersonalContext(progress);

  const list: NotificationTemplate[] = [
    {
      title: streak > 0 ? `${streak}-Day Streak in Danger! 🔥` : `Start Your Streak Tonight 🔥`,
      body:
        streak > 0
          ? `${firstName}, your ${streak}-day streak is in danger! 2 mins keeps it alive tonight.`
          : `${firstName}, just 2 mins on ${nextTopic} starts your winning COA streak!`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: mistakeCount > 0 ? `Revision Bank Waiting 👀` : `Evening Quiz Challenge ⚡`,
      body:
        mistakeCount > 0
          ? `${mistakeCount} missed questions in your Revision Bank are waiting — crush them in 3 mins!`
          : `Quick challenge: sharpen ${weakUnit} before dinner and push past 40/50!`,
      targetTab: mistakeCount > 0 ? 'performance' : 'quizzes',
    },
    {
      title: `Don't Let Today Slip 🥺`,
      body: `Top DoTE scorers revise 1 topic before dinner, ${firstName}. ${nextTopic} takes ~3 mins!`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: `Two-Statement Check 🎯`,
      body: `Those Two-Statement MCQs won't solve themselves! Try 1 fast quiz tonight.`,
      targetTab: 'quizzes',
    },
    {
      title: `${revised}/31 Revised — Keep Going!`,
      body: `10 mins tonight = stress-free Distinction on exam day. Open your next note!`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
    {
      title: `Quick 50-Mark Check? 📝`,
      body: `Hey ${firstName}, test your speed on ${weakUnit} tonight and track your improvement.`,
      targetTab: 'quizzes',
    },
    {
      title: `Night Owl Revision 🦉`,
      body: `One last quick win before sleep locks facts into memory. Tap to open ${nextTopic}!`,
      targetTab: 'theory',
      subtopicId: nextNote.id,
    },
  ];

  // At most 2 gentle value nudges per week (only when PLAY_STORE_READER_MODE = false & unpaid)
  if (includeGentleValueNudge) {
    list[2] = {
      title: `Unlock All 31 Visual Notes 🍗`,
      body: `Hey ${firstName}, less than 1 Chicken Biryani (₹149) unlocks your entire COA Exam + Practical Book!`,
      targetTab: 'courses',
    };
    list[5] = {
      title: `Ready Beyond Unit 1? 🌯`,
      body: `Theory Notes + FREE Theory PDF + 2,000+ Quizzes for just ₹99 — instant PhonePe unlock.`,
      targetTab: 'courses',
    };
  }

  return list;
}

// Backwards-compatible exports for any tests/imports
export const buildBuyCourseMessages = (progress: StoredProgress) =>
  buildEveningMessages(progress, true);
export const buildDailyStudyMessages = (progress: StoredProgress) =>
  buildEveningMessages(progress, false);

async function ensureChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: COA_NOTIFICATION_CHANNEL_ID,
      name: 'Daily Study Coach',
      description: 'Playful Duolingo-style twice-daily reminders for TN DoTE COA prep.',
      importance: 4,
      sound: 'default',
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
 * Adapts tonight's 7 PM slot into a celebratory message if the student already studied today.
 */
export async function syncDailyStudyNotification(
  progress: StoredProgress,
  opts?: { requestPermission?: boolean; forcePrompt?: boolean },
): Promise<{ scheduled: boolean; mode: 'buy_course' | 'study_reminder' | 'off'; count: number }> {
  const pref: NotificationPreference = progress.notificationPref ?? {
    enabled: true,
    slot: 'evening',
  };
  const isPaid = hasAnyPurchasedCourse(progress.unlockedModules);
  const includeGentleValueNudge = !PLAY_STORE_READER_MODE && !isPaid;
  const mode: 'buy_course' | 'study_reminder' = includeGentleValueNudge ? 'buy_course' : 'study_reminder';

  if (!Capacitor.isNativePlatform()) {
    return { scheduled: false, mode: pref.enabled ? mode : 'off', count: 0 };
  }

  await cancelAllDailyStudyNotifications();

  if (!pref.enabled) {
    return { scheduled: false, mode: 'off', count: 0 };
  }

  const granted = opts?.requestPermission
    ? await requestNotificationPermissionIfNeeded(Boolean(opts.forcePrompt))
    : (await getNotificationPermissionState()) === 'granted';

  if (!granted) {
    return { scheduled: false, mode, count: 0 };
  }

  await ensureChannel();

  const ctx = getPersonalContext(progress);
  const morningPool = buildMorningMessages(progress);
  const eveningPool = buildEveningMessages(progress, includeGentleValueNudge);

  const now = new Date();
  const todayStr = todayKey();
  const minTime = now.getTime() + 120_000;
  const slots: Array<{ at: Date; kind: 'morning' | 'evening'; dayIdx: number }> = [];

  for (let day = 0; slots.length < DAILY_NOTIFICATION_IDS.length && day < 10; day++) {
    const morning = new Date(now);
    morning.setDate(now.getDate() + day);
    morning.setHours(8, 0, 0, 0);
    if (morning.getTime() > minTime && slots.length < DAILY_NOTIFICATION_IDS.length) {
      slots.push({ at: morning, kind: 'morning', dayIdx: day });
    }

    const evening = new Date(now);
    evening.setDate(now.getDate() + day);
    evening.setHours(19, 0, 0, 0);
    if (evening.getTime() > minTime && slots.length < DAILY_NOTIFICATION_IDS.length) {
      slots.push({ at: evening, kind: 'evening', dayIdx: day });
    }
  }

  const notifications = slots.map((slot, idx) => {
    const id = DAILY_NOTIFICATION_IDS[idx];
    const slotDayStr = `${slot.at.getFullYear()}-${String(slot.at.getMonth() + 1).padStart(2, '0')}-${String(slot.at.getDate()).padStart(2, '0')}`;
    let tpl: NotificationTemplate;
    if (slot.kind === 'evening' && slotDayStr === todayStr && ctx.studiedToday) {
      tpl = {
        title: `Awesome Work Today, ${ctx.firstName}! 🎉`,
        body: `You already kept your ${ctx.streak || 1}-day streak alive! Optional 2-min bonus revision tonight?`,
        targetTab: ctx.mistakeCount > 0 ? 'performance' : 'home',
      };
    } else if (slot.kind === 'morning') {
      tpl = morningPool[slot.dayIdx % morningPool.length];
    } else {
      tpl = eveningPool[slot.dayIdx % eveningPool.length];
    }

    return {
      id,
      title: tpl.title,
      body: tpl.body,
      channelId: COA_NOTIFICATION_CHANNEL_ID,
      smallIcon: 'ic_stat_coa',
      iconColor: '#05166E',
      isExactNotification: false,
      schedule: {
        at: slot.at,
        allowWhileIdle: true,
      },
      extra: {
        targetTab: tpl.targetTab,
        ...(tpl.subtopicId ? { subtopicId: tpl.subtopicId } : {}),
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

export const scheduleCoaDailyNotifications = syncDailyStudyNotification;

export function registerNotificationTapListener(
  onNavigate: (tab: AppTab, subtopicId?: string) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  const listenerPromise = LocalNotifications.addListener(
    'localNotificationActionPerformed',
    (event) => {
      try {
        const extra = (event.notification?.extra ?? {}) as {
          targetTab?: string;
          subtopicId?: string;
          category?: string;
        };
        if (extra.targetTab === 'courses') {
          onNavigate('courses');
        } else if (extra.targetTab === 'quizzes') {
          onNavigate('quizzes');
        } else if (extra.targetTab === 'performance' || extra.targetTab === 'stats') {
          onNavigate('performance');
        } else if (extra.targetTab === 'theory') {
          onNavigate('theory', extra.subtopicId);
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
