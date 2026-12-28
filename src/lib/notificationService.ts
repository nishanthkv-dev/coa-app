/**
 * Iconic Zomato + Duolingo-Style Local Notification Engine for COA Topper.
 *
 * Key guarantees:
 * - 36 distinct, non-repetitive தமிழ் + Tanglish + English templates across 4 smart buckets:
 *   - Bucket A (12): Thinkable morning COA exam brain-teasers (curiosity hooks)
 *   - Bucket B (12): Funny, warm evening streak-savers (zero shame/guilt)
 *   - Bucket C (6):  Studied-today celebrations ("Mass panita!" / "சூப்பர் Topper!")
 *   - Bucket D (6):  Milestone & CBT readiness hype (`coa_milestones` channel)
 * - 100% study-first: ZERO price, payment, promo, or brand-leak copy.
 * - Quiet hours enforced (default 21:00–07:00 local time, user-customizable).
 * - Default MAX 1 supportive reminder per day (optional 2/day -> 14 unique slots 91001..91014).
 * - Skips today's reminder automatically once today's daily goal is met.
 * - Inexact scheduling (`isExactNotification: false`) -> zero exact-alarm permission.
 * - Privacy-safe lock-screen channels: `coa_daily_coach` (imp=4), `coa_milestones` (imp=3).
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
export const NOTIFICATION_TITLE_MAX_LEN = 55;
export const NOTIFICATION_BODY_MAX_LEN = 120;

const DAILY_NOTIFICATION_IDS = Array.from({ length: 14 }, (_, i) => 91001 + i);
const WEEKLY_SUMMARY_ID = 91020;
const PERM_REQUESTED_KEY = 'coa_notif_perm_prompted_v1';

export type NotificationBucket = 'teaser' | 'streak' | 'celebration' | 'milestone';

export type NotificationDeepRoute =
  | 'home'
  | 'quizzes'
  | 'theory'
  | 'performance'
  | 'shortcuts'
  | 'cbt';

export type MilestoneNotificationKey =
  | 'streak_3'
  | 'streak_7'
  | 'streak_14'
  | 'cbt_first'
  | 'revision_zero'
  | 'topics_halfway';

export interface NotificationTemplate {
  id?: string;
  bucket?: NotificationBucket;
  milestoneKey?: MilestoneNotificationKey;
  title: string;
  body: string;
  targetTab: AppTab;
  targetRoute?: NotificationDeepRoute;
  category: keyof NotificationCategories;
  subtopicId?: string;
}

export interface PlannedNotification {
  id: number;
  at: Date;
  template: NotificationTemplate;
  channelId: string;
}

interface RawTemplateSpec {
  id: string;
  bucket: NotificationBucket;
  milestoneKey?: MilestoneNotificationKey;
  title: string;
  body: string;
  targetTab: AppTab;
  targetRoute?: NotificationDeepRoute;
  category: keyof NotificationCategories;
  subtopicId?: string;
}

interface PersonalTokens {
  FirstName: string;
  streak: string;
  revised: string;
  nextTopic: string;
  mistakeCount: string;
}

interface PersonalContext {
  firstName: string;
  streak: number;
  revised: number;
  totalTopics: number;
  nextNote: (typeof THEORY_NOTES)[number];
  nextTopic: string;
  mistakeCount: number;
  weakUnit: string;
  dailyGoal: ReturnType<typeof computeDailyGoalStatus>;
  tokens: PersonalTokens;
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
  if (!raw) return 'Topper';
  const first = raw.split(/\s+/)[0].replace(/[^\p{L}\p{N}_-]/gu, '');
  return first.length >= 2 ? first.slice(0, 16) : 'Topper';
}

function clipSafe(text: string, maxLen: number): string {
  const cleaned = text
    .replace(/\b(undefined|null|NaN)\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  // Trim cleanly on UTF-16 boundary without splitting surrogate pairs
  let end = Math.max(0, maxLen - 1);
  if (end > 0) {
    const code = cleaned.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return `${cleaned.slice(0, end).trimEnd()}…`;
}

function clipAtWord(text: string, maxLen: number): string {
  const clean = text.replace(/\s{2,}/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, Math.max(0, maxLen - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace >= Math.floor(maxLen * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,;&+\s-]+$/, '').trimEnd()}…`;
}

function formatTemplateText(raw: string, tokens: PersonalTokens, maxLen: number): string {
  const safeNextTopic = clipAtWord(tokens.nextTopic, 34);
  const map: Record<string, string> = {
    FirstName: tokens.FirstName || 'Topper',
    streak: tokens.streak || '0',
    revised: tokens.revised || '0',
    nextTopic: safeNextTopic || 'Unit 1',
    mistakeCount: tokens.mistakeCount || '0',
  };
  const replaced = raw.replace(/\{([A-Za-z0-9_]+)\}/g, (_match, key: string) => map[key] ?? '');
  return clipSafe(replaced, maxLen);
}

function getPersonalContext(progress: StoredProgress, now: Date = new Date()): PersonalContext {
  const firstName = getFirstName(progress);
  const streak = Math.max(0, Math.floor(progress.streak?.current || 0));
  const revisedSet = new Set(progress.completedTheorySubtopics || []);
  const revised = THEORY_NOTES.filter((n) => revisedSet.has(n.id)).length;
  const totalTopics = THEORY_NOTES.length;
  const nextNote =
    THEORY_NOTES.find((n) => !revisedSet.has(n.id) || !progress.bestScores?.[n.id]) ??
    THEORY_NOTES[0];
  const rawShort = getSubtopicShortTitle(nextNote.id, nextNote.title) || `Unit ${nextNote.unit}`;
  const nextTopic = rawShort.trim() || `Unit ${nextNote.unit}`;
  const mistakeCount = Object.keys(progress.mistakes || {}).length;
  const insights = getUnitInsights(progress);
  const weakUnit = insights.weakest?.unit || `Unit ${nextNote.unit}`;
  const dailyGoal = computeDailyGoalStatus(progress, now);
  return {
    firstName,
    streak,
    revised,
    totalTopics,
    nextNote,
    nextTopic,
    mistakeCount,
    weakUnit,
    dailyGoal,
    tokens: {
      FirstName: firstName,
      streak: String(streak),
      revised: String(revised),
      nextTopic,
      mistakeCount: String(mistakeCount),
    },
  };
}

function materialize(spec: RawTemplateSpec, ctx: PersonalContext): NotificationTemplate {
  return {
    id: spec.id,
    bucket: spec.bucket,
    ...(spec.milestoneKey ? { milestoneKey: spec.milestoneKey } : {}),
    title: formatTemplateText(spec.title, ctx.tokens, NOTIFICATION_TITLE_MAX_LEN),
    body: formatTemplateText(spec.body, ctx.tokens, NOTIFICATION_BODY_MAX_LEN),
    targetTab: spec.targetTab,
    ...(spec.targetRoute ? { targetRoute: spec.targetRoute } : {}),
    category: spec.category,
    ...(spec.subtopicId ? { subtopicId: spec.subtopicId } : {}),
  };
}

function daySeed(now: Date): number {
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now.getTime() - start.getTime()) / 86_400_000);
}

/**
 * Bucket A — 12 Thinkable Brain-Teasers (Morning Curiosity Hooks).
 * Real TN DoTE COA exam hooks with Zomato wit + தமிழ் + Tanglish + English.
 */
function getMorningTeaserSpecs(): RawTemplateSpec[] {
  return [
    {
      id: 'teaser_chmod_755',
      bucket: 'teaser',
      title: 'chmod 755 — Yaaruku full power? 🤔',
      body: '{FirstName}, Owner=7, Group=5, Others=5! r+w+x formula 1 min-la solid pannu. 💻',
      targetTab: 'theory',
      subtopicId: 'U2-ST5',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_ctrl_h',
      bucket: 'teaser',
      title: 'Ctrl+H: Word vs Writer twist! 🤯',
      body: 'MS Word-la Find & Replace! Browser & LibreOffice-la Ctrl+H enna pannum? Check pannu!',
      targetTab: 'home',
      targetRoute: 'shortcuts',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_vlookup_bool',
      bucket: 'teaser',
      title: 'VLOOKUP FALSE vs TRUE trap! 🎯',
      body: 'Oru single word mark-aa maarum! Exact match-ku FALSE aa TRUE aa? 30s-la clear.',
      targetTab: 'theory',
      subtopicId: 'U4-ST2',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_eoffice_notes',
      bucket: 'teaser',
      title: 'Green Note vs Yellow Note — எது நிரந்தரம்?',
      body: 'NIC e-Office-la permanent record எது, rough draft எது? {FirstName}, guess & check! 📂',
      targetTab: 'theory',
      subtopicId: 'U6-ST3',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_f4_anchor',
      bucket: 'teaser',
      title: 'F4 vs Shift+F4: $A$1 lock trick! 🔒',
      body: 'Excel & Calc-la cell reference lock panna F4-aa Shift+F4-aa? Tap to flip card!',
      targetTab: 'home',
      targetRoute: 'shortcuts',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_ls_la',
      bucket: 'teaser',
      title: 'Linux ls -la என்ன காட்டும்? 👀',
      body: 'Hidden dotfiles + permissions rendu-um ore command-la! Exam-ready 23 commands check.',
      targetTab: 'theory',
      subtopicId: 'U2-ST5',
      category: 'weakTopics',
    },
    {
      id: 'teaser_ctrl_m',
      bucket: 'teaser',
      title: 'Ctrl+M: Writer vs Impress trick! ⚡',
      body: 'Orey shortcut, vera vera magic! Clear Format vs New Slide — confuse aagaadha!',
      targetTab: 'home',
      targetRoute: 'shortcuts',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_osi_tcpip',
      bucket: 'teaser',
      title: 'OSI 7 Layers vs TCP/IP 4 Layers! 🌐',
      body: 'Delivery route மாதிரி packets pogudhu! Quiz-la layer order test pannu {FirstName}.',
      targetTab: 'quizzes',
      category: 'weakTopics',
    },
    {
      id: 'teaser_fat32_limit',
      bucket: 'teaser',
      title: '4GB file ஏன் FAT32-ல copy ஆகல? 🤨',
      body: 'Pen drive space irundhum error! NTFS vs FAT32 exam hook 1 min-la padichidu.',
      targetTab: 'theory',
      subtopicId: 'U2-ST2',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_mail_merge',
      bucket: 'teaser',
      title: 'Mail Merge-க்கு எது source file? ✉️',
      body: '100 letters 10 sec-la! Main doc + Calc/Excel list — exact DoTE combo theriyuma?',
      targetTab: 'theory',
      subtopicId: 'U3-ST4',
      category: 'dailyGoal',
    },
    {
      id: 'teaser_excel_hash',
      bucket: 'teaser',
      title: 'Excel ##### error: Formula thappa? 😅',
      body: 'Panic aagadhey {FirstName}! Column width kammiya, formula thappa? Mini quiz-la prove!',
      targetTab: 'quizzes',
      category: 'weakTopics',
    },
    {
      id: 'teaser_footnote_endnote',
      bucket: 'teaser',
      title: 'Footnote vs Endnote — எங்கே வரும்? 📌',
      body: 'Page bottom-aa, doc end-aa? {revised}/31 topics done — {nextTopic} check pannalaam!',
      targetTab: 'theory',
      subtopicId: 'U3-ST3',
      category: 'dailyGoal',
    },
  ];
}

/**
 * Bucket B — 12 Funny Streak-Savers (Evening Nudges).
 * Zomato food/life humor + Duolingo playful energy, zero guilt/shame.
 */
function getEveningStreakSpecs(ctx: PersonalContext): RawTemplateSpec[] {
  const streakLine =
    ctx.streak > 0
      ? '{streak}-day streak-ai save panna 5 Qs podhum!'
      : 'Day 1 streak start panna 5 Qs podhum!';
  const revisionTitle =
    ctx.mistakeCount > 0
      ? 'Missed Qs Revision Bank-la wait! 📝'
      : 'Revision Bank clean — bonus round? ✨';
  const revisionBody =
    ctx.mistakeCount > 0
      ? '{mistakeCount} tricky Qs unga touch-ku wait pannudhu. 3 min flip = extra marks!'
      : 'Zero backlog {FirstName}! {nextTopic}-la chill revision edukkalaama?';
  const streakTamilTitle =
    ctx.streak > 0
      ? 'இன்றைய {streak}-நாள் Streak காப்பாத்துங்க! 🔥'
      : 'இன்றைக்கு 3 நிமிஷம் போதும்! ✨';

  return [
    {
      id: 'streak_biryani',
      bucket: 'streak',
      title: 'Biryani aaridum, streak-um aaridum! 🍲',
      body: '{FirstName}, sooda sooda 5 Qs solve pannu. {nextTopic} 3 min-la done!',
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_tea_combo',
      bucket: 'streak',
      title: 'Evening Tea + 5 Qs = Topper Combo! ☕',
      body: 'Samosa kidaikkalena kooda Distinction kidaikkum. Quick quiz ready {FirstName}!',
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_tamil_3min',
      bucket: 'streak',
      title: streakTamilTitle,
      body: 'காபி ஆறுறதுக்குள்ள 5 COA கேள்விகள் முடிச்சிடலாம். Ready-aa {FirstName}?',
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_revision_bank',
      bucket: 'streak',
      title: revisionTitle,
      body: revisionBody,
      targetTab: 'performance',
      category: 'weakTopics',
    },
    {
      id: 'streak_dosai_chutney',
      bucket: 'streak',
      title: 'Dosai + Chutney = Notes + Quiz! 🥞',
      body: 'Orey crisp bite! {nextTopic} visual note padichu today win eduthudu {FirstName}.',
      targetTab: 'theory',
      subtopicId: ctx.nextNote.id,
      category: 'streakMilestones',
    },
    {
      id: 'streak_reels_swap',
      bucket: 'streak',
      title: '2 Reels kammi, 5 Qs extra! 😎',
      body: `${streakLine} Scroll brake pottu Exam Confidence boost pannu.`,
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_tamil_coffee',
      bucket: 'streak',
      title: 'காபி குடிச்சாச்சா, Topper? ☕',
      body: '{revised}/31 டாபிக் முடிஞ்சது! அடுத்ததா {nextTopic} ஒரு குட்டி ரவுண்ட் பார்க்கலாம்.',
      targetTab: 'theory',
      subtopicId: ctx.nextNote.id,
      category: 'dailyGoal',
    },
    {
      id: 'streak_parotta_salna',
      bucket: 'streak',
      title: 'Parotta + Salna = Theory + Revision! 🍛',
      body: 'Best combo ever! Un Revision Bank-la quick flip pottu confidence-aa iru.',
      targetTab: 'performance',
      category: 'weakTopics',
    },
    {
      id: 'streak_filter_coffee',
      bucket: 'streak',
      title: 'Filter coffee hot, streak glow ON! 🔥',
      body: '{FirstName}, calm mood-la 5 quick MCQs. 4 min-la today goal tick!',
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_exam_hall_feel',
      bucket: 'streak',
      title: 'Exam hall-la “Idhu padichen!” feel! 💡',
      body: 'Daily tiny bite keeps memory fresh. {nextTopic}-aa oru glance pannalaama?',
      targetTab: 'theory',
      subtopicId: ctx.nextNote.id,
      category: 'weakTopics',
    },
    {
      id: 'streak_sambar_chill',
      bucket: 'streak',
      title: 'Zero tension, full Distinction vibe! ✨',
      body: 'No pressure {FirstName} — cozy-aa 5 COA Qs podu, today win confirm.',
      targetTab: 'quizzes',
      category: 'streakMilestones',
    },
    {
      id: 'streak_tamil_bedtime',
      bucket: 'streak',
      title: 'தூங்கும் முன் ஒரு குட்டி Revision? 🌙',
      body: 'நாளைக்கு ரிலாக்ஸா இருக்க {FirstName}, 3 நிமிஷம் ஸ்மார்ட் கார்டு பாத்துட்டு தூங்குங்க.',
      targetTab: 'performance',
      category: 'streakMilestones',
    },
  ];
}

/**
 * Bucket C — 6 Studied-Today Celebrations (warm Tamil/Tanglish flex when daily goal is met).
 */
export function buildStudiedTodayMessages(
  progress: StoredProgress,
  now: Date = new Date(),
): NotificationTemplate[] {
  const ctx = getPersonalContext(progress, now);
  const targetTab: AppTab = ctx.mistakeCount > 0 ? 'performance' : 'home';
  const bonusTail =
    ctx.mistakeCount > 0
      ? '{mistakeCount} Revision card-um ready!'
      : 'Naalaiku fresh quiz ready!';

  const specs: RawTemplateSpec[] = [
    {
      id: 'done_mass_panita',
      bucket: 'celebration',
      title: 'Mass panita, {FirstName}! 🎉',
      body: `Today goal locked! Rest happy — ${bonusTail}`,
      targetTab,
      category: 'streakMilestones',
    },
    {
      id: 'done_super_topper',
      bucket: 'celebration',
      title: 'சூப்பர் Topper, {FirstName}! 🌟',
      body: `இன்றைய டார்கெட் முடிஞ்சது! ${ctx.streak > 1 ? '{streak}-day streak safe!' : 'Nice start!'}`,
      targetTab,
      category: 'streakMilestones',
    },
    {
      id: 'done_semma_combo',
      bucket: 'celebration',
      title: 'Semma consistency! 🔥',
      body: `Daily goal tick, {FirstName}! Chill mode ON — ${bonusTail}`,
      targetTab,
      category: 'streakMilestones',
    },
    {
      id: 'done_vera_level',
      bucket: 'celebration',
      title: 'Vera level vibe, {FirstName}! 😎',
      body: `{revised}/31 topics done! Optional bonus-ku Revision Bank open irukku.`,
      targetTab,
      category: 'streakMilestones',
    },
    {
      id: 'done_tamil_goal',
      bucket: 'celebration',
      title: 'இன்றைய கோல் முடிஞ்சது! ✅',
      body: 'நல்லா படிச்சிட்ட {FirstName}! ஜாலியா ரெஸ்ட் எடு, நாளைக்கு பாக்கலாம்.',
      targetTab,
      category: 'streakMilestones',
    },
    {
      id: 'done_topper_mode',
      bucket: 'celebration',
      title: 'Topper mode ON! High five 🙌',
      body: `Goal done with zero stress! ${bonusTail}`,
      targetTab,
      category: 'streakMilestones',
    },
  ];

  return specs.map((s) => materialize(s, ctx));
}

export function buildStudiedTodayMessage(
  progress: StoredProgress,
  now: Date = new Date(),
): NotificationTemplate {
  const list = buildStudiedTodayMessages(progress, now);
  return list[daySeed(now) % list.length];
}

/**
 * Bucket D — 6 Milestone & CBT Readiness Hype messages (`coa_milestones` channel).
 */
export function buildMilestoneMessages(
  progress: StoredProgress,
  now: Date = new Date(),
): NotificationTemplate[] {
  const ctx = getPersonalContext(progress, now);
  const specs: RawTemplateSpec[] = [
    {
      id: 'milestone_streak_3',
      bucket: 'milestone',
      milestoneKey: 'streak_3',
      title: '3-Day Streak! Hat-trick Hero 🏆',
      body: '3 naal continuous-aa mass {FirstName}! Habit kick-start aayiduchu. 🔥',
      targetTab: 'home',
      category: 'streakMilestones',
    },
    {
      id: 'milestone_streak_7',
      bucket: 'milestone',
      milestoneKey: 'streak_7',
      title: '7-Day Streak! மாஸ் காட்டிட்ட 🔥',
      body: 'Oru full week consistency {FirstName}! Distinction energy semma strong.',
      targetTab: 'home',
      category: 'streakMilestones',
    },
    {
      id: 'milestone_streak_14',
      bucket: 'milestone',
      milestoneKey: 'streak_14',
      title: '14-Day Streak! Unstoppable Topper! 👑',
      body: '2 weeks straight! Exams unaku oru chill breeze dhaan {FirstName}.',
      targetTab: 'performance',
      category: 'streakMilestones',
    },
    {
      id: 'milestone_cbt_first',
      bucket: 'milestone',
      milestoneKey: 'cbt_first',
      title: 'First CBT Mock Done! பயம் போச்சு 🎯',
      body: 'Real 60-min timer taste pannita {FirstName}! Next mock-la score boost pannu.',
      targetTab: 'home',
      targetRoute: 'cbt',
      category: 'streakMilestones',
    },
    {
      id: 'milestone_revision_zero',
      bucket: 'milestone',
      milestoneKey: 'revision_zero',
      title: 'Revision Bank Clean! ஜீரோ மிஸ்டேக்ஸ் ✨',
      body: 'Ellaa tricky Qs-um clear pannita {FirstName}! Semma comeback mode!',
      targetTab: 'performance',
      category: 'weakTopics',
    },
    {
      id: 'milestone_topics_halfway',
      bucket: 'milestone',
      milestoneKey: 'topics_halfway',
      title: 'பாதி Syllabus ஓவர் — சூப்பர் {FirstName}! 🚀',
      body: '{revised}/31 topics locked! Keep cruising calmly to TN DoTE Distinction.',
      targetTab: 'theory',
      subtopicId: ctx.nextNote.id,
      category: 'streakMilestones',
    },
  ];

  return specs.map((s) => materialize(s, ctx));
}

export function buildMilestoneNotification(
  progress: StoredProgress,
  key: MilestoneNotificationKey,
  now: Date = new Date(),
): NotificationTemplate {
  const list = buildMilestoneMessages(progress, now);
  return list.find((m) => m.milestoneKey === key) ?? list[0];
}

/**
 * Pool of Bucket A (12 morning brain-teasers) + Bucket B (12 evening streak-savers).
 * Respects category toggles and guarantees zero shame/guilt/promo strings.
 */
export function buildSupportiveMessages(
  progress: StoredProgress,
  categories: NotificationCategories,
  now: Date = new Date(),
): NotificationTemplate[] {
  const ctx = getPersonalContext(progress, now);
  const allSpecs: RawTemplateSpec[] = [
    ...getMorningTeaserSpecs(),
    ...getEveningStreakSpecs(ctx),
  ];

  const filtered = allSpecs.filter((spec) => Boolean(categories[spec.category]));
  if (filtered.length > 0) {
    return filtered.map((spec) => materialize(spec, ctx));
  }

  return [
    materialize(
      {
        id: 'fallback_ready',
        bucket: 'teaser',
        title: 'Ready when you are, {FirstName}! ✨',
        body: 'Unga COA Topper notes, quizzes & Revision Bank calm-aa wait pannudhu.',
        targetTab: 'home',
        category: 'dailyGoal',
      },
      ctx,
    ),
  ];
}

/**
 * Pure planner (unit-testable without Capacitor native layer!).
 * Enforces maxPerDay (default 1), quiet hours, dailyGoal.met skipping,
 * non-repeating templates across all 14 daily slots (91001..91014), and weekly summary.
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
  const morningPool = pool.filter((t) => t.bucket === 'teaser');
  const eveningPool = pool.filter((t) => t.bucket === 'streak');
  const seed = daySeed(now);

  const planned: PlannedNotification[] = [];
  const usedIds = new Set<string>();

  const pickUnique = (
    list: NotificationTemplate[],
    cursor: number,
  ): NotificationTemplate => {
    const source = list.length > 0 ? list : pool;
    for (let offset = 0; offset < source.length; offset += 1) {
      const candidate = source[(cursor + offset) % source.length];
      if (!candidate.id || !usedIds.has(candidate.id)) {
        if (candidate.id) usedIds.add(candidate.id);
        return candidate;
      }
    }
    return source[cursor % source.length];
  };

  let idCursor = 0;
  let morningIdx = seed;
  let eveningIdx = seed;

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

      let template: NotificationTemplate;
      if (ctx.dailyGoal.met && dayOffset === 1 && hr === primaryHour && categories.streakMilestones) {
        template = materialize(
          {
            id: 'next_day_after_win',
            bucket: 'celebration',
            title:
              ctx.streak > 0
                ? 'Yesterday mass {FirstName}! {streak}d glow! ✨'
                : 'Welcome back, {FirstName}! Ready? ✨',
            body: 'Oru crisp 5-min round in {nextTopic} keeps your Distinction momentum hot!',
            targetTab: 'theory',
            subtopicId: ctx.nextNote.id,
            category: 'streakMilestones',
          },
          ctx,
        );
        usedIds.add('next_day_after_win');
      } else if (maxPerDay === 2 && hr === morningHour) {
        template = pickUnique(morningPool, morningIdx);
        morningIdx += 1;
      } else if (maxPerDay === 2) {
        template = pickUnique(eveningPool, eveningIdx);
        eveningIdx += 1;
      } else if (dayOffset % 2 === 0 && morningPool.length > 0) {
        template = pickUnique(morningPool, morningIdx);
        morningIdx += 1;
      } else {
        template = pickUnique(eveningPool, eveningIdx);
        eveningIdx += 1;
      }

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
      const quizCount = Object.keys(progress.bestScores || {}).length;
      const quizWord = quizCount === 1 ? 'quiz' : 'quizzes';
      const streakTail = ctx.streak > 0 ? ` · ${ctx.streak}d streak` : '';
      planned.push({
        id: WEEKLY_SUMMARY_ID,
        at: summaryAt,
        channelId: COA_MILESTONE_CHANNEL_ID,
        template: materialize(
          {
            id: 'weekly_summary',
            bucket: 'milestone',
            title: 'Weekly COA Report: Semma speed! 📊',
            body: `{FirstName}, {revised}/31 topics & ${quizCount} ${quizWord} done${streakTail}. Progress chart check pannu!`,
            targetTab: 'performance',
            category: 'weeklySummary',
          },
          ctx,
        ),
      });
    }
  }

  return planned;
}

// Backwards-compatible exports (100% study-first, zero shame, Reader-Mode safe)
export const buildMorningMessages = (progress: StoredProgress, now: Date = new Date()) => {
  const ctx = getPersonalContext(progress, now);
  return getMorningTeaserSpecs().map((s) => materialize(s, ctx));
};
export const buildEveningMessages = (
  progress: StoredProgress,
  _includeGentleValueNudge = false,
  now: Date = new Date(),
) => {
  const ctx = getPersonalContext(progress, now);
  return getEveningStreakSpecs(ctx).map((s) => materialize(s, ctx));
};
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
  buildSupportiveMessages(progress, {
    dailyGoal: true,
    weakTopics: true,
    streakMilestones: true,
    weeklySummary: false,
  });

/**
 * Pure deep-link resolver for notification tap payloads (unit-testable).
 */
export function resolveNotificationTarget(
  extra: { targetTab?: string; targetRoute?: string; subtopicId?: string } | undefined,
  readerMode: boolean = PLAY_STORE_READER_MODE,
): { tab: AppTab; subtopicId?: string; route?: NotificationDeepRoute } {
  const safeExtra = extra ?? {};
  const primary = safeExtra.targetRoute || safeExtra.targetTab;
  if (primary === 'shortcuts') {
    return { tab: 'home', route: 'shortcuts' };
  }
  if (primary === 'cbt') {
    return { tab: 'home', route: 'cbt' };
  }
  if (safeExtra.targetTab === 'quizzes') {
    return { tab: 'quizzes', route: 'quizzes' };
  }
  if (safeExtra.targetTab === 'performance' || safeExtra.targetTab === 'stats') {
    return { tab: 'performance', route: 'performance' };
  }
  if (safeExtra.targetTab === 'theory') {
    return {
      tab: 'theory',
      ...(safeExtra.subtopicId ? { subtopicId: safeExtra.subtopicId } : {}),
      route: 'theory',
    };
  }
  if (safeExtra.targetTab === 'courses' && !readerMode) {
    return { tab: 'courses' };
  }
  return { tab: 'home', route: 'home' };
}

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
      ...(item.template.targetRoute ? { targetRoute: item.template.targetRoute } : {}),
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
  onNavigate: (tab: AppTab, subtopicId?: string, route?: NotificationDeepRoute) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  const listenerPromise = LocalNotifications.addListener(
    'localNotificationActionPerformed',
    (event) => {
      try {
        const extra = (event.notification?.extra ?? {}) as {
          targetTab?: string;
          targetRoute?: string;
          subtopicId?: string;
        };
        if (extra.targetRoute === 'shortcuts' || extra.targetTab === 'shortcuts') {
          onNavigate('home', undefined, 'shortcuts');
        } else if (extra.targetRoute === 'cbt' || extra.targetTab === 'cbt') {
          onNavigate('home', undefined, 'cbt');
        } else if (extra.targetTab === 'quizzes') {
          onNavigate('quizzes', undefined, 'quizzes');
        } else if (extra.targetTab === 'performance' || extra.targetTab === 'stats') {
          onNavigate('performance', undefined, 'performance');
        } else if (extra.targetTab === 'theory') {
          onNavigate('theory', extra.subtopicId, 'theory');
        } else if (extra.targetTab === 'courses' && !PLAY_STORE_READER_MODE) {
          onNavigate('courses');
        } else {
          onNavigate('home', undefined, 'home');
        }
      } catch {
        // Ignore malformed payloads
        try {
          onNavigate('home', undefined, 'home');
        } catch {
          // Non-fatal
        }
      }
    },
  );

  return () => {
    void listenerPromise.then((h) => h.remove()).catch(() => undefined);
  };
}
