/**
 * Intelligent, Respectful, Play-Store-Compliant Local Notification Engine
 * for COA Exam DoTE Prep.
 *
 * Key guarantees:
 * - Default MAX 1 supportive study reminder per day (optional 2/day if user chooses).
 * - Zero guilt, zero shame, zero fake urgency, zero spammy countdowns.
 * - Quiet hours enforced (default 21:00–07:00 local time, user-customizable).
 * - Skips today's reminder automatically once the student's daily goal is met.
 * - Category preferences respected: dailyGoal, weakTopics, streakMilestones, weeklySummary.
 * - Pause-until date supported; logout cancels all pending reminders immediately.
 * - Fixed ID range 91001..91020 (cleans 91000..91099 before rescheduling → zero duplicates).
 * - Uses inexact scheduling (`isExactNotification: false`) → zero exact-alarm permission
 *   and zero Android 16 "Alarms & reminders" Settings redirect.
 * - Zero payment/course-promo notifications when PLAY_STORE_READER_MODE = true.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type {
  AppTab,
  NotificationCategories,
  NotificationPreference,
  StoredProgress,
  UnlockedModules,
} from '../types/coa';
import { THEORY_NOTES } from '../data/theoryNotes';
import { getUnitInsights, localDateKey } from './storage';
import { computeDailyGoalStatus } from './engagementEngine';
import { PLAY_STORE_READER_MODE } from './phonepeService';
import { getSubtopicShortTitle } from './theoryVisuals';

export const COA_NOTIFICATION_CHANNEL_ID = 'coa_daily_coach';
export const COA_MILESTONE_CHANNEL_ID = 'coa_milestones';
const DAILY_NOTIFICATION_IDS = Array.from({ length: 14 }, (_, i) => 91001 + i);
const WEEKLY_SUMMARY_ID = 91020;
const PERM_REQUESTED_KEY = 'coa_notif_perm_prompted_v1';

export interface NotificationTemplate {
  title: string;
  body: string;
  targetTab: AppTab;
  category: keyof NotificationCategories;
  subtopicId?: string;
}

export interface PlannedNotification {
  id: number;
  at: Date;
  template: NotificationTemplate;
  channelId: string;
}

export function hasAnyPurchasedCourse(mods?: UnlockedModules): boolean {
  if (!mods) return false;
  return Boolean(
    mods.complete_pass || mods.quiz || mods.theory || mods.practical || mods.theory_quiz_combo,
  );
}

export function isHourInQuietHours(
  hour: number,
  quietStartHour: number,
  quietEndHour: number,
): boolean {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const start = ((Math.floor(quietStartHour) % 24) + 24) % 24;
  const end = ((Math.floor(quietEndHour) % 24) + 24) % 24;
  if (start === end) return false;
  if (start < end) return h >= start && h < end;
  // Overnight quiet window (e.g., 21 -> 07)
  return h >= start || h < end;
}

export function clampHourOutsideQuietHours(
  desiredHour: number,
  quietStartHour: number,
  quietEndHour: number,
): number {
  const h = ((Math.floor(desiredHour) % 24) + 24) % 24;
  if (!isHourInQuietHours(h, quietStartHour, quietEndHour)) return h;
  const candidate = ((Math.floor(quietEndHour) % 24) + 24) % 24;
  return isHourInQuietHours(candidate, quietStartHour, quietEndHour) ? 10 : candidate;
}

export function isPaused(pref: NotificationPreference, now: Date = new Date()): boolean {
  if (!pref.enabled) return true;
  if (!pref.pausedUntil) return false;
  return localDateKey(now) <= pref.pausedUntil;
}

/**
 * Pure mirror of Android CoaBootRestoreReceiver quiet-hours policy for automated tests.
 * Drops missed-while-off alerts instead of firing a post-boot burst, and shifts any
 * future alert falling inside quiet hours to quietEndHour:00.
 */
export function filterAndAdjustRestoredNotifications(
  items: PlannedNotification[],
  now: Date,
  quietStartHour = 21,
  quietEndHour = 7,
): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  for (const item of items) {
    if (item.at.getTime() < now.getTime()) continue;
    const hr = item.at.getHours();
    if (!isHourInQuietHours(hr, quietStartHour, quietEndHour)) {
      out.push(item);
      continue;
    }
    const safeEnd = isHourInQuietHours(quietEndHour, quietStartHour, quietEndHour)
      ? 10
      : ((Math.floor(quietEndHour) % 24) + 24) % 24;
    const adjusted = new Date(item.at.getTime());
    if (quietStartHour > quietEndHour && hr >= quietStartHour) {
      adjusted.setDate(adjusted.getDate() + 1);
    }
    adjusted.setHours(safeEnd, 0, 0, 0);
    out.push({ ...item, at: adjusted });
  }
  return out;
}

function getFirstName(progress: StoredProgress): string {
  const raw = progress.profile?.name?.trim() || '';
  if (!raw) return 'Student';
  const first = raw.split(/\s+/)[0];
  return first.length >= 2 ? first.slice(0, 20) : 'Student';
}

function getPersonalContext(progress: StoredProgress, now: Date = new Date()) {
  const firstName = getFirstName(progress);
  const streak = progress.streak?.current || 0;
  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const revised = THEORY_NOTES.filter((n) => revisedSet.has(n.id)).length;
  const nextNote =
    THEORY_NOTES.find((n) => !revisedSet.has(n.id) || !progress.bestScores[n.id]) ??
    THEORY_NOTES[0];
  const nextTopic = getSubtopicShortTitle(nextNote.id, nextNote.title);
  const mistakeCount = Object.keys(progress.mistakes || {}).length;
  const insights = getUnitInsights(progress);
  const weakUnit = insights.weakest?.unit || `Unit ${nextNote.unit}`;
  const dailyGoal = computeDailyGoalStatus(progress, now);
  return {
    firstName,
    streak,
    revised,
    nextNote,
    nextTopic,
    mistakeCount,
    weakUnit,
    dailyGoal,
  };
}

/**
 * Pure, testable celebration message for when today's daily goal is already met.
 * Warm Duolingo-style positive reinforcement with optional light flashcard review — zero nagging.
 */
export function buildStudiedTodayMessage(
  progress: StoredProgress,
  now: Date = new Date(),
): NotificationTemplate {
  const ctx = getPersonalContext(progress, now);
  return {
    title:
      ctx.streak > 1
        ? `High five, ${ctx.firstName}! ${ctx.streak}-day streak kept 🎉`
        : `Daily goal done, ${ctx.firstName}! 🎉`,
    body:
      ctx.mistakeCount > 0
        ? `You hit today's goal! Optional bonus: flip ${Math.min(3, ctx.mistakeCount)} Smart Revision cards anytime, or rest happy.`
        : `You hit today's goal! Rest happy — your next quick DoTE COA nudge is lined up for tomorrow.`,
    targetTab: ctx.mistakeCount > 0 ? 'performance' : 'home',
    category: 'streakMilestones',
  };
}

/**
 * Pure, testable pool of warm, motivating, Duolingo-grade coaching messages.
 * Zero shame language, zero fake urgency, zero spammy promo pressure.
 */
export function buildSupportiveMessages(
  progress: StoredProgress,
  categories: NotificationCategories,
  now: Date = new Date(),
): NotificationTemplate[] {
  const ctx = getPersonalContext(progress, now);
  const pool: NotificationTemplate[] = [];

  if (categories.dailyGoal) {
    pool.push(
      {
        title: `Hi ${ctx.firstName}, ready for a 5-min win? ✨`,
        body: `Jump into ${ctx.nextTopic} (~${ctx.nextNote.readMinutes} min) — one small step builds real TN DoTE Paper I confidence!`,
        targetTab: 'theory',
        subtopicId: ctx.nextNote.id,
        category: 'dailyGoal',
      },
      {
        title: `Quick 5-minute COA quiz?`,
        body: `A short practice set today keeps exam recall super sharp, ${ctx.firstName}. You've got this!`,
        targetTab: 'quizzes',
        category: 'dailyGoal',
      },
      {
        title: `${ctx.revised} of 31 topics revised — nice!`,
        body: `Keep that steady momentum rolling with ${ctx.nextTopic}'s visual notes & exam hooks.`,
        targetTab: 'theory',
        subtopicId: ctx.nextNote.id,
        category: 'dailyGoal',
      },
    );
  }

  if (categories.weakTopics) {
    pool.push(
      ctx.mistakeCount > 0
        ? {
            title: `Smart Revision Bank is ready`,
            body: `Flip ${Math.min(5, ctx.mistakeCount)} bite-sized flashcards and turn tricky COA questions into easy marks!`,
            targetTab: 'performance',
            category: 'weakTopics',
          }
        : {
            title: `Level up ${ctx.weakUnit} in 5 mins`,
            body: `Zero backlog right now! A calm mini-quiz in ${ctx.weakUnit} keeps your exam edge sharp.`,
            targetTab: 'quizzes',
            category: 'weakTopics',
          },
      {
        title: `One concept closer to Distinction`,
        body: `Revisit ${ctx.nextTopic} with quick visual diagrams — steady daily wins beat cramming every time.`,
        targetTab: 'theory',
        subtopicId: ctx.nextNote.id,
        category: 'weakTopics',
      },
    );
  }

  if (categories.streakMilestones) {
    pool.push(
      ctx.streak >= 7
        ? {
            title: `Whoa, ${ctx.streak}-day streak! 🔥`,
            body: `Amazing consistency, ${ctx.firstName}! Just 5 minutes on ${ctx.nextTopic} keeps your streak happily glowing.`,
            targetTab: 'theory',
            subtopicId: ctx.nextNote.id,
            category: 'streakMilestones',
          }
        : ctx.streak > 0
          ? {
              title: `Keep your ${ctx.streak}-day streak smiling ✨`,
              body: `Every tiny session counts, ${ctx.firstName}. Ready for a cozy 5-minute check-in on ${ctx.nextTopic}?`,
              targetTab: 'theory',
              subtopicId: ctx.nextNote.id,
              category: 'streakMilestones',
            }
          : {
              title: `Fresh start, zero pressure 🌱`,
              body: `Hi ${ctx.firstName}, kick off Day 1 of your COA streak with a quick visual note on ${ctx.nextTopic}.`,
              targetTab: 'theory',
              subtopicId: ctx.nextNote.id,
              category: 'streakMilestones',
            },
    );
  }

  // Fallback safe message if every optional category was toggled off
  if (pool.length === 0) {
    pool.push({
      title: `Ready whenever you are ✨`,
      body: `Your TN DoTE COA notes, quizzes, and streaks are saved and waiting for your next calm session.`,
      targetTab: 'home',
      category: 'dailyGoal',
    });
  }

  return pool;
}

/**
 * Pure planner (unit-testable without Capacitor native layer!).
 * Enforces maxPerDay (default 1), quiet hours, dailyGoal.met skipping, and weekly summary.
 */
export function planUpcomingNotifications(
  progress: StoredProgress,
  now: Date = new Date(),
): PlannedNotification[] {
  const pref: NotificationPreference = progress.notificationPref;
  if (isPaused(pref, now)) return [];

  const categories: NotificationCategories = pref.categories ?? {
    dailyGoal: true,
    weakTopics: true,
    streakMilestones: true,
    weeklySummary: true,
  };
  const quietStart = pref.quietStartHour ?? 21;
  const quietEnd = pref.quietEndHour ?? 7;
  const maxPerDay: 1 | 2 = pref.maxPerDay === 2 ? 2 : 1;
  const primaryHour = clampHourOutsideQuietHours(pref.reminderHour ?? 19, quietStart, quietEnd);
  const primaryMinute = Math.max(0, Math.min(59, Math.floor(pref.reminderMinute ?? 0)));
  const morningHour = clampHourOutsideQuietHours(8, quietStart, quietEnd);

  const ctx = getPersonalContext(progress, now);
  const todayStr = localDateKey(now);
  const minTime = now.getTime() + 120_000;
  const pool = buildSupportiveMessages(progress, categories, now);
  const planned: PlannedNotification[] = [];

  let idCursor = 0;
  for (let dayOffset = 0; dayOffset < 7 && idCursor < DAILY_NOTIFICATION_IDS.length; dayOffset += 1) {
    const candidateDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    const dayStr = localDateKey(candidateDay);

    // Stop reminding today if today's daily goal is already completed!
    if (dayStr === todayStr && ctx.dailyGoal.met) {
      continue;
    }

    const hoursForDay =
      maxPerDay === 2 && morningHour !== primaryHour ? [morningHour, primaryHour] : [primaryHour];

    for (const hr of hoursForDay) {
      if (idCursor >= DAILY_NOTIFICATION_IDS.length) break;
      const safeHr = clampHourOutsideQuietHours(hr, quietStart, quietEnd);
      if (isHourInQuietHours(safeHr, quietStart, quietEnd)) continue;

      const at = new Date(
        candidateDay.getFullYear(),
        candidateDay.getMonth(),
        candidateDay.getDate(),
        safeHr,
        safeHr === primaryHour ? primaryMinute : 0,
        0,
        0,
      );
      if (at.getTime() <= minTime) continue;

      // Never spam more than 1 notification per day unless explicitly set to 2.
      // When today's goal was already met, open tomorrow with a warm kept-momentum celebration.
      const template =
        ctx.dailyGoal.met && dayOffset === 1 && hr === primaryHour && categories.streakMilestones
          ? {
              title:
                ctx.streak > 0
                  ? `Yesterday was awesome — keep that ${ctx.streak}-day glow! ✨`
                  : `Welcome back for another 5-min win!`,
              body: `Ready for ${ctx.nextTopic}? One bite-sized DoTE COA step today keeps you moving smoothly toward Distinction.`,
              targetTab: 'theory' as const,
              subtopicId: ctx.nextNote.id,
              category: 'streakMilestones' as const,
            }
          : pool[(dayOffset + (hr === morningHour ? 1 : 0)) % pool.length];
      planned.push({
        id: DAILY_NOTIFICATION_IDS[idCursor],
        at,
        template,
        channelId: COA_NOTIFICATION_CHANNEL_ID,
      });
      idCursor += 1;
    }
  }

  // Optional Weekly Performance Summary (next Sunday at 10:00 AM, outside quiet hours)
  if (categories.weeklySummary && !isHourInQuietHours(10, quietStart, quietEnd)) {
    const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
    const summaryAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysUntilSunday,
      10,
      0,
      0,
      0,
    );
    if (summaryAt.getTime() > minTime) {
      const quizCount = Object.keys(progress.bestScores).length;
      planned.push({
        id: WEEKLY_SUMMARY_ID,
        at: summaryAt,
        channelId: COA_MILESTONE_CHANNEL_ID,
        template: {
          title: `Your weekly COA milestone 🎉`,
          body: `${ctx.firstName}, you've revised ${ctx.revised}/31 topics and finished ${quizCount} ${quizCount === 1 ? 'quiz' : 'quizzes'}${ctx.streak > 0 ? ` (${ctx.streak}-day streak)` : ''}. Peek at your progress chart!`,
          targetTab: 'performance',
          category: 'weeklySummary',
        },
      });
    }
  }

  return planned;
}

// Backwards-compatible exports (zero shame language, respects PLAY_STORE_READER_MODE)
export const buildMorningMessages = (progress: StoredProgress) =>
  buildSupportiveMessages(progress, {
    dailyGoal: true,
    weakTopics: true,
    streakMilestones: false,
    weeklySummary: false,
  });
export const buildEveningMessages = (
  progress: StoredProgress,
  _includeGentleValueNudge = false,
) =>
  buildSupportiveMessages(progress, {
    dailyGoal: true,
    weakTopics: true,
    streakMilestones: true,
    weeklySummary: false,
  });
export const buildBuyCourseMessages = (progress: StoredProgress) =>
  PLAY_STORE_READER_MODE
    ? buildSupportiveMessages(progress, {
        dailyGoal: true,
        weakTopics: true,
        streakMilestones: true,
        weeklySummary: false,
      })
    : buildEveningMessages(progress, false);
export const buildDailyStudyMessages = (progress: StoredProgress) =>
  buildEveningMessages(progress, false);

async function ensureChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: COA_NOTIFICATION_CHANNEL_ID,
      name: 'Study Reminders',
      description: 'Supportive daily study goals and weak-topic revision reminders.',
      importance: 4,
      visibility: 0, // Privacy-safe lock-screen content (PRIVATE)
      lights: true,
      lightColor: '#05166E',
      vibration: true,
    });
    await LocalNotifications.createChannel({
      id: COA_MILESTONE_CHANNEL_ID,
      name: 'Progress & Weekly Summaries',
      description: 'Weekly learning summaries and achievement milestones.',
      importance: 3,
      visibility: 0,
    });
  } catch {
    // Channel API is Android-only
  }
}

export async function cancelAllDailyStudyNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const cancelIds = new Set<number>([...DAILY_NOTIFICATION_IDS, WEEKLY_SUMMARY_ID]);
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

export async function getNotificationPermissionState(): Promise<
  'granted' | 'denied' | 'prompt' | 'unsupported'
> {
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

export function hasPromptedNotificationPermission(): boolean {
  try {
    return localStorage.getItem(PERM_REQUESTED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markNotificationPermissionPrompted(): void {
  try {
    localStorage.setItem(PERM_REQUESTED_KEY, '1');
  } catch {
    // Ignore storage error
  }
}

export async function requestNotificationPermissionIfNeeded(
  forcePrompt = false,
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const current = await LocalNotifications.checkPermissions();
    if (current.display === 'granted') return true;
    if (current.display === 'denied' && !forcePrompt) return false;
    if (!forcePrompt && hasPromptedNotificationPermission()) return false;
    markNotificationPermissionPrompted();
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Cancels stale IDs and schedules only relevant, quiet-hours-compliant reminders.
 * Never requests system permission unless caller explicitly opts in after explaining value.
 */
export async function syncDailyStudyNotification(
  progress: StoredProgress,
  opts?: { requestPermission?: boolean; forcePrompt?: boolean },
): Promise<{ scheduled: boolean; mode: 'study_reminder' | 'off'; count: number }> {
  const pref = progress.notificationPref;
  if (!Capacitor.isNativePlatform()) {
    return { scheduled: false, mode: isPaused(pref) ? 'off' : 'study_reminder', count: 0 };
  }

  // Always cancel prior slots first for strict deduplication / idempotency
  await cancelAllDailyStudyNotifications();

  if (isPaused(pref)) {
    return { scheduled: false, mode: 'off', count: 0 };
  }

  const granted = opts?.requestPermission
    ? await requestNotificationPermissionIfNeeded(Boolean(opts.forcePrompt))
    : (await getNotificationPermissionState()) === 'granted';

  if (!granted) {
    return { scheduled: false, mode: 'study_reminder', count: 0 };
  }

  await ensureChannels();

  const planned = planUpcomingNotifications(progress, new Date());
  if (planned.length === 0) {
    return { scheduled: true, mode: 'study_reminder', count: 0 };
  }

  const quietStart = pref.quietStartHour ?? 21;
  const quietEnd = pref.quietEndHour ?? 7;

  const notifications = planned.map((item) => ({
    id: item.id,
    title: item.template.title,
    body: item.template.body,
    channelId: item.channelId,
    smallIcon: 'ic_stat_coa',
    iconColor: '#05166E',
    // Always inexact so Android 12-16 never forces "Alarms & reminders" Settings redirect
    isExactNotification: false,
    schedule: {
      at: item.at,
      allowWhileIdle: true,
    },
    extra: {
      targetTab: item.template.targetTab,
      ...(item.template.subtopicId ? { subtopicId: item.template.subtopicId } : {}),
      category: item.template.category,
      quietStartHour: quietStart,
      quietEndHour: quietEnd,
    },
  }));

  try {
    await LocalNotifications.schedule({ notifications });
    return { scheduled: true, mode: 'study_reminder', count: notifications.length };
  } catch {
    return { scheduled: false, mode: 'study_reminder', count: 0 };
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
        };
        if (extra.targetTab === 'quizzes') {
          onNavigate('quizzes');
        } else if (extra.targetTab === 'performance' || extra.targetTab === 'stats') {
          onNavigate('performance');
        } else if (extra.targetTab === 'theory') {
          onNavigate('theory', extra.subtopicId);
        } else if (extra.targetTab === 'courses' && !PLAY_STORE_READER_MODE) {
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
