/**
 * PhonePe Payment Gateway integration for COA Exam DoTE Prep.
 * Calls the isolated COA backend endpoints (`/api/coa/payments/*`), which enforce
 * exact server-side pricing (complete_pass: ₹149, practical: ₹99, theory_quiz_combo: ₹99, quiz: ₹49; upgrades: ₹50 / ₹100)
 * and route through the whitelisted Sri Kalaimagal bridge.
 */
import { Capacitor } from '@capacitor/core';
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import { COA_API_BASE, fetchWithAuthRefresh, getCurrentFirebaseIdToken } from './firebaseService';

export const COA_PAYMENTS_ENABLED = true;

/**
 * Play Store Companion / Reader Mode (Option A).
 * Default remains `false` until owner authorizes switching the Play build.
 * Build a Play consumption-only bundle cleanly via `VITE_PLAY_STORE_READER_MODE=true npm run build`.
 * When true, hides in-app checkout buttons, prices, and external payment links
 * so the Android app complies strictly with Google Play's Payments Policy.
 */
export const PLAY_STORE_READER_MODE =
  import.meta.env.VITE_PLAY_STORE_READER_MODE === 'true';

export const FREE_QUIZ_IDS = new Set<string>(['U1-ST1']);
export const FREE_THEORY_IDS = new Set<string>(['U1-ST1']);

export interface CoaModuleSpec {
  key: CoaModuleKey;
  title: string;
  shortTitle: string;
  categoryLabel: string;
  priceInr: number;
  mrpInr: number;
  savingsBadge: string;
  upgradePriceInr?: number;
  valuePill: string;
  valueLine: string;
  bonusBadge?: string;
  subtitle: string;
  highlights: string[];
  missing?: string[];
  upgradeNudge?: string;
  isHero?: boolean;
}

export interface CoaPricingProduct {
  key: CoaModuleKey;
  amount: number;
  mrp: number;
  discountPct: number;
  savingsBadge: string;
}

export interface CoaPricingSnapshot {
  products: Record<CoaModuleKey, CoaPricingProduct>;
  separateTotal: number;
  bundleSavings: number;
  upgrades: {
    practical_to_complete: number;
    combo_to_complete: number;
    quiz_to_complete: number;
    quiz_to_combo: number;
  };
  updatedAt: string | null;
  isDefault: boolean;
  version: number;
}

const COA_PRICING_CACHE_KEY = 'coa_live_pricing_v1';

const ZERO_PRODUCT = (key: CoaModuleKey): CoaPricingProduct => ({
  key,
  amount: 0,
  mrp: 0,
  discountPct: 0,
  savingsBadge: '',
});

export const DEFAULT_COA_PRICING_SNAPSHOT: CoaPricingSnapshot = PLAY_STORE_READER_MODE
  ? {
      products: {
        complete_pass: ZERO_PRODUCT('complete_pass'),
        theory_quiz_combo: ZERO_PRODUCT('theory_quiz_combo'),
        practical: ZERO_PRODUCT('practical'),
        quiz: ZERO_PRODUCT('quiz'),
      },
      separateTotal: 0,
      bundleSavings: 0,
      upgrades: {
        practical_to_complete: 0,
        combo_to_complete: 0,
        quiz_to_complete: 0,
        quiz_to_combo: 0,
      },
      updatedAt: null,
      isDefault: true,
      version: 0,
    }
  : {
      products: {
        complete_pass: {
          key: 'complete_pass',
          amount: 149,
          mrp: 299,
          discountPct: 50,
          savingsBadge: 'SAVE 50%',
        },
        theory_quiz_combo: {
          key: 'theory_quiz_combo',
          amount: 99,
          mrp: 199,
          discountPct: 50,
          savingsBadge: 'SAVE 50%',
        },
        practical: {
          key: 'practical',
          amount: 99,
          mrp: 199,
          discountPct: 50,
          savingsBadge: 'SAVE 50%',
        },
        quiz: {
          key: 'quiz',
          amount: 49,
          mrp: 99,
          discountPct: 50,
          savingsBadge: 'SAVE 50%',
        },
      },
      separateTotal: 198,
      bundleSavings: 49,
      upgrades: {
        practical_to_complete: 50,
        combo_to_complete: 50,
        quiz_to_complete: 100,
        quiz_to_combo: 50,
      },
      updatedAt: null,
      isDefault: true,
      version: 0,
    };

export const COA_TRUST_LINE = PLAY_STORE_READER_MODE
  ? 'Included with your enrolled student account'
  : 'One-Time Payment • No Auto-Renewal • Instant UPI / PhonePe Unlock';

export const COA_UPGRADE_REASSURANCE = PLAY_STORE_READER_MODE
  ? ''
  : `Start with ₹${DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.amount} — upgrade anytime by paying only the price difference. Zero money wasted.`;

export const COA_LAUNCH_TAG = PLAY_STORE_READER_MODE
  ? ''
  : 'Student Launch Price • One-Time Exam Pass';

export const COA_MODULE_ORDER: CoaModuleKey[] = [
  'complete_pass',
  'theory_quiz_combo',
  'practical',
  'quiz',
];

const EMPTY_READER_MODULE = (key: CoaModuleKey, title: string): CoaModuleSpec => ({
  key,
  title,
  shortTitle: title,
  categoryLabel: '',
  priceInr: 0,
  mrpInr: 0,
  savingsBadge: '',
  valuePill: '',
  valueLine: '',
  subtitle: 'Included with your enrolled student account.',
  highlights: [],
});

export const COA_MODULE_CATALOG: Record<CoaModuleKey, CoaModuleSpec> = PLAY_STORE_READER_MODE
  ? {
      complete_pass: EMPTY_READER_MODULE('complete_pass', 'Complete COA Mastery'),
      theory_quiz_combo: EMPTY_READER_MODULE('theory_quiz_combo', 'Theory & Quizzes'),
      quiz: EMPTY_READER_MODULE('quiz', 'COA Quizzes'),
      practical: EMPTY_READER_MODULE('practical', 'COA Practical Book'),
    }
  : {
  complete_pass: {
    key: 'complete_pass',
    title: 'All-in-One Complete Pass',
    shortTitle: 'Complete Pass',
    categoryLabel: 'BEST VALUE • ALL-IN-ONE',
    priceInr: DEFAULT_COA_PRICING_SNAPSHOT.products.complete_pass.amount,
    mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.complete_pass.mrp,
    savingsBadge: DEFAULT_COA_PRICING_SNAPSHOT.products.complete_pass.savingsBadge,
    valuePill: '🍗 Less than 1 Chicken Biryani • One-time exam pass',
    valueLine: `Worth ₹${DEFAULT_COA_PRICING_SNAPSHOT.separateTotal} separately (Practical ₹${DEFAULT_COA_PRICING_SNAPSHOT.products.practical.amount} + Theory & Quiz ₹${DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.amount}) — Save ₹${DEFAULT_COA_PRICING_SNAPSHOT.bundleSavings} instantly!`,
    bonusBadge: 'Student Launch Price • One-Time Exam Pass',
    isHero: true,
    subtitle: 'Everything needed for TN DoTE COA Paper I & II in one pass.',
    highlights: [
      '112-Page DoTE Practical Workbook PDF (Instant Offline Access)',
      '31 Visual Theory Notes + Inline Concept Diagrams',
      'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank',
      '304-Page COA Theory Book PDF (Instant Offline Access)',
      '60-Min Timed CBT Mocks',
      '68 MS↔LibreOffice Shortcuts',
      '68 EN/தமிழ் Glossary Terms',
    ],
  },
  theory_quiz_combo: {
    key: 'theory_quiz_combo',
    title: 'Theory + Quiz Combo',
    shortTitle: 'Theory + Quiz Combo',
    categoryLabel: 'STUDY + PRACTICE',
    priceInr: DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.amount,
    mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.mrp,
    savingsBadge: DEFAULT_COA_PRICING_SNAPSHOT.products.theory_quiz_combo.savingsBadge,
    upgradePriceInr: DEFAULT_COA_PRICING_SNAPSHOT.upgrades.quiz_to_combo,
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: '31 Visual Theory Notes + All 62 Quizzes (2,030 Exam Qs) + 304-Page Theory Book PDF.',
    bonusBadge: 'Includes 304-Page Theory Book PDF',
    isHero: false,
    subtitle: 'Master every June 2025 concept with visual notes, diagrams & instant quiz testing.',
    highlights: [
      '31 Visual Theory Notes + Inline Concept Diagrams',
      'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank',
      '304-Page COA Theory Book PDF (Instant Offline Access)',
      '60-Min Timed CBT Mocks',
      '68 MS↔LibreOffice Shortcuts',
      '68 EN/தமிழ் Glossary Terms',
    ],
    missing: ['Practical Workbook PDF (112 pages)'],
    upgradeNudge: `+₹${DEFAULT_COA_PRICING_SNAPSHOT.upgrades.combo_to_complete} gets you Practical too in Complete Pass`,
  },
  quiz: {
    key: 'quiz',
    title: 'Quiz Only',
    shortTitle: 'Quiz Only',
    categoryLabel: 'STARTER PACK',
    priceInr: DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.amount,
    mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.mrp,
    savingsBadge: DEFAULT_COA_PRICING_SNAPSHOT.products.quiz.savingsBadge,
    valuePill: '🫖 Less than 2 Teas & Snacks',
    valueLine: 'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank.',
    subtitle: 'Fast exam practice & mock tests — upgrade anytime by paying only the difference.',
    highlights: [
      'All 62 Unit & Model Quizzes (2,030 Exam Qs)',
      'Smart Revision Bank for weak areas',
      '60-Min Timed CBT Mocks',
      '68 MS↔LibreOffice Shortcuts',
    ],
    missing: [
      '31 Visual Theory Notes',
      'Practical Workbook PDF (112 pages)',
    ],
    upgradeNudge: 'Upgrade to Complete Pass anytime by paying only the difference!',
  },
  practical: {
    key: 'practical',
    title: 'Practical Workbook',
    shortTitle: 'Practical Workbook',
    categoryLabel: 'LAB & RECORD PREP',
    priceInr: DEFAULT_COA_PRICING_SNAPSHOT.products.practical.amount,
    mrpInr: DEFAULT_COA_PRICING_SNAPSHOT.products.practical.mrp,
    savingsBadge: DEFAULT_COA_PRICING_SNAPSHOT.products.practical.savingsBadge,
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: '112-Page DoTE Practical Workbook PDF (Instant Offline Access).',
    subtitle: 'All 38 Practical Exercises, NIC e-Office v7 & DoTE Model Forms inside the smooth reader.',
    highlights: [
      '112-Page DoTE Practical Workbook PDF (Instant Offline Access)',
      '38 Practical Exercises: G.O., Letters, Excel, PPT, e-Office & Internet',
    ],
    missing: ['62 Quizzes & 31 Visual Theory Notes'],
    upgradeNudge: `+₹${DEFAULT_COA_PRICING_SNAPSHOT.upgrades.practical_to_complete} gets you everything in Complete Pass`,
  },
};

export interface CoaInitiatePaymentResponse {
  ok: boolean;
  error?: string;
  code?: string;
  payment?: {
    txnId: string;
    moduleKey: CoaModuleKey;
    amount: number;
    status: string;
    isUpgrade?: boolean;
  };
  gateway?: {
    configured: boolean;
    initiated: boolean;
    redirectUrl: string | null;
    error: string | null;
  };
  unlockedModules?: UnlockedModules;
}

export interface CoaPaymentStatusResponse {
  ok: boolean;
  error?: string;
  code?: string;
  verified?: boolean;
  unlocked?: boolean;
  isExpired?: boolean;
  status?: 'PENDING' | 'PAID' | 'FAILED';
  message?: string;
  payment?: {
    txnId: string;
    moduleKey: CoaModuleKey;
    amount: number;
    status: 'PENDING' | 'PAID' | 'FAILED';
    verified?: boolean;
    unlocked?: boolean;
  };
  unlockedModules?: UnlockedModules;
}

function sanitizePricingSnapshot(raw: unknown): CoaPricingSnapshot | null {
  if (PLAY_STORE_READER_MODE) return DEFAULT_COA_PRICING_SNAPSHOT;
  try {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const rawProducts = obj.products as Record<string, Record<string, unknown>> | undefined;
    if (!rawProducts || typeof rawProducts !== 'object') return null;
    const keys: CoaModuleKey[] = ['complete_pass', 'theory_quiz_combo', 'practical', 'quiz'];
    const products = {} as Record<CoaModuleKey, CoaPricingProduct>;
    for (const k of keys) {
      const item = rawProducts[k];
      if (!item || typeof item !== 'object') return null;
      if (typeof item.amount !== 'number' || typeof item.mrp !== 'number') return null;
      const amount = item.amount;
      const mrp = item.mrp;
      if (!Number.isInteger(amount) || !Number.isInteger(mrp)) return null;
      if (amount < 1 || amount > 9999 || mrp < amount || mrp > 9999) return null;
      const discountPct = mrp > amount ? Math.round(((mrp - amount) / mrp) * 100) : 0;
      products[k] = {
        key: k,
        amount,
        mrp,
        discountPct,
        savingsBadge: discountPct > 0 ? `SAVE ${discountPct}%` : '',
      };
    }
    const cp = products.complete_pass.amount;
    const tq = products.theory_quiz_combo.amount;
    const pr = products.practical.amount;
    const qz = products.quiz.amount;
    if (cp < pr || cp < tq || pr < qz || tq < qz) return null;
    const separateTotal = pr + tq;
    return {
      products,
      separateTotal,
      bundleSavings: Math.max(0, separateTotal - cp),
      upgrades: {
        practical_to_complete: Math.max(1, cp - pr),
        combo_to_complete: Math.max(1, cp - tq),
        quiz_to_complete: Math.max(1, cp - qz),
        quiz_to_combo: Math.max(1, tq - qz),
      },
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
      isDefault: Boolean(obj.isDefault),
      version: Number.isFinite(Number(obj.version)) ? Number(obj.version) : 0,
    };
  } catch {
    return null;
  }
}

let currentCoaPricing: CoaPricingSnapshot | null = null;
const pricingListeners = new Set<(snapshot: CoaPricingSnapshot) => void>();
let inFlightPricingFetch: Promise<CoaPricingSnapshot> | null = null;
let lastPricingFetchAt = 0;
const PRICING_REFETCH_COOLDOWN_MS = 30_000;

function readPricingFromStorage(): CoaPricingSnapshot | null {
  if (PLAY_STORE_READER_MODE) return DEFAULT_COA_PRICING_SNAPSHOT;
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(COA_PRICING_CACHE_KEY);
    if (!raw) return null;
    return sanitizePricingSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writePricingToStorage(snapshot: CoaPricingSnapshot): void {
  if (PLAY_STORE_READER_MODE) return;
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(COA_PRICING_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Non-fatal storage error
  }
}

export function getCachedCoaPricing(): CoaPricingSnapshot {
  if (PLAY_STORE_READER_MODE) return DEFAULT_COA_PRICING_SNAPSHOT;
  if (!currentCoaPricing) {
    currentCoaPricing = readPricingFromStorage() ?? DEFAULT_COA_PRICING_SNAPSHOT;
  }
  return currentCoaPricing;
}

export function subscribeCoaPricing(
  cb: (snapshot: CoaPricingSnapshot) => void,
): () => void {
  if (PLAY_STORE_READER_MODE) {
    return () => undefined;
  }
  pricingListeners.add(cb);
  return () => {
    pricingListeners.delete(cb);
  };
}

export async function fetchLiveCoaPricing(force = false): Promise<CoaPricingSnapshot> {
  if (PLAY_STORE_READER_MODE) return DEFAULT_COA_PRICING_SNAPSHOT;
  const now = Date.now();
  if (!force && currentCoaPricing && now - lastPricingFetchAt < PRICING_REFETCH_COOLDOWN_MS) {
    return currentCoaPricing;
  }
  if (inFlightPricingFetch) return inFlightPricingFetch;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getCachedCoaPricing();
  }
  lastPricingFetchAt = now;
  inFlightPricingFetch = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      try {
        const res = await fetch(`${COA_API_BASE}/api/coa/pricing`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return getCachedCoaPricing();
        const data = await res.json().catch(() => null);
        const parsed = sanitizePricingSnapshot(data);
        if (!parsed) return getCachedCoaPricing();
        const prevJson = JSON.stringify(currentCoaPricing?.products ?? null);
        const nextJson = JSON.stringify(parsed.products);
        currentCoaPricing = parsed;
        writePricingToStorage(parsed);
        if (prevJson !== nextJson) {
          for (const listener of pricingListeners) {
            try {
              listener(parsed);
            } catch {
              // Ignore listener errors
            }
          }
        }
        return parsed;
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return getCachedCoaPricing();
    } finally {
      inFlightPricingFetch = null;
    }
  })();
  return inFlightPricingFetch;
}

export function getDynamicModuleCatalog(
  pricingOverride?: CoaPricingSnapshot,
): Record<CoaModuleKey, CoaModuleSpec> {
  if (PLAY_STORE_READER_MODE) return COA_MODULE_CATALOG;
  const p = pricingOverride ?? getCachedCoaPricing();
  const cp = p.products.complete_pass;
  const tq = p.products.theory_quiz_combo;
  const pr = p.products.practical;
  const qz = p.products.quiz;
  const valueLine =
    p.bundleSavings > 0
      ? `Worth ₹${p.separateTotal} separately (Practical ₹${pr.amount} + Theory & Quiz ₹${tq.amount}) — Save ₹${p.bundleSavings} instantly!`
      : `Complete TN DoTE COA Paper I & II prep (Practical ₹${pr.amount} + Theory & Quiz ₹${tq.amount}).`;
  return {
    complete_pass: {
      ...COA_MODULE_CATALOG.complete_pass,
      priceInr: cp.amount,
      mrpInr: cp.mrp,
      savingsBadge: cp.savingsBadge,
      valueLine,
    },
    theory_quiz_combo: {
      ...COA_MODULE_CATALOG.theory_quiz_combo,
      priceInr: tq.amount,
      mrpInr: tq.mrp,
      savingsBadge: tq.savingsBadge,
      upgradePriceInr: p.upgrades.quiz_to_combo,
      upgradeNudge: `+₹${p.upgrades.combo_to_complete} gets you Practical too in Complete Pass`,
    },
    quiz: {
      ...COA_MODULE_CATALOG.quiz,
      priceInr: qz.amount,
      mrpInr: qz.mrp,
      savingsBadge: qz.savingsBadge,
      upgradeNudge: `Upgrade to Complete Pass anytime by paying only the difference (+₹${p.upgrades.quiz_to_complete})!`,
    },
    practical: {
      ...COA_MODULE_CATALOG.practical,
      priceInr: pr.amount,
      mrpInr: pr.mrp,
      savingsBadge: pr.savingsBadge,
      upgradeNudge: `+₹${p.upgrades.practical_to_complete} gets you everything in Complete Pass`,
    },
  };
}

export function getUpgradeReassuranceText(pricingOverride?: CoaPricingSnapshot): string {
  if (PLAY_STORE_READER_MODE) return '';
  const p = pricingOverride ?? getCachedCoaPricing();
  return `Start with ₹${p.products.quiz.amount} — upgrade anytime by paying only the price difference. Zero money wasted.`;
}

export function getEffectiveCompletePassPrice(
  unlocked?: UnlockedModules,
  pricingOverride?: CoaPricingSnapshot,
): {
  price: number;
  mrp: number;
  creditAmount: number;
  creditLabel: string;
  isUpgrade: boolean;
  label: string;
} {
  if (PLAY_STORE_READER_MODE) {
    return { price: 0, mrp: 0, creditAmount: 0, creditLabel: '', isUpgrade: false, label: '' };
  }
  const p = pricingOverride ?? getCachedCoaPricing();
  const cp = p.products.complete_pass;
  const tq = p.products.theory_quiz_combo;
  const pr = p.products.practical;
  const qz = p.products.quiz;
  const hasCombo = Boolean(unlocked?.theory && unlocked?.quiz);
  if (unlocked?.practical && unlocked?.quiz && !unlocked?.theory) {
    const diff = p.upgrades.practical_to_complete;
    return {
      price: diff,
      mrp: cp.amount,
      creditAmount: pr.amount,
      creditLabel: `Upgrade Credit Applied (-₹${pr.amount})`,
      isUpgrade: true,
      label: `Pay only ₹${diff} more to add all 31 Visual Theory Notes + 304-Page Theory Book PDF (Instant Offline Access).`,
    };
  }
  if (unlocked?.practical || hasCombo) {
    const diff = hasCombo ? p.upgrades.combo_to_complete : p.upgrades.practical_to_complete;
    const credit = hasCombo ? tq.amount : pr.amount;
    return {
      price: diff,
      mrp: cp.amount,
      creditAmount: credit,
      creditLabel: `Upgrade Credit Applied (-₹${credit})`,
      isUpgrade: true,
      label: hasCombo
        ? `Pay only ₹${diff} more to add the 112-Page DoTE Practical Workbook PDF!`
        : `Pay only ₹${diff} more to add 31 Visual Theory Notes + All 62 Quizzes (2,030 Exam Qs)!`,
    };
  }
  if (unlocked?.quiz) {
    const diff = p.upgrades.quiz_to_complete;
    return {
      price: diff,
      mrp: cp.amount,
      creditAmount: qz.amount,
      creditLabel: `Upgrade Credit Applied (-₹${qz.amount})`,
      isUpgrade: true,
      label: `Pay only ₹${diff} more to unlock 31 Visual Theory Notes, 304-Page Theory Book PDF & 112-Page Practical Workbook PDF!`,
    };
  }
  const worthLine =
    p.bundleSavings > 0
      ? `Worth ₹${p.separateTotal} separately (Practical ₹${pr.amount} + Theory & Quiz ₹${tq.amount}) — Save ₹${p.bundleSavings} instantly!`
      : `Complete TN DoTE COA Paper I & II prep (Practical ₹${pr.amount} + Theory & Quiz ₹${tq.amount}).`;
  return {
    price: cp.amount,
    mrp: cp.mrp,
    creditAmount: 0,
    creditLabel: '',
    isUpgrade: false,
    label: worthLine,
  };
}

export function getEffectiveComboPrice(
  unlocked?: UnlockedModules,
  pricingOverride?: CoaPricingSnapshot,
): {
  price: number;
  mrp: number;
  creditAmount: number;
  creditLabel: string;
  isUpgrade: boolean;
} {
  if (PLAY_STORE_READER_MODE) {
    return { price: 0, mrp: 0, creditAmount: 0, creditLabel: '', isUpgrade: false };
  }
  const p = pricingOverride ?? getCachedCoaPricing();
  const tq = p.products.theory_quiz_combo;
  const qz = p.products.quiz;
  const isUpgrade = Boolean(unlocked?.quiz && !unlocked?.theory);
  return {
    price: isUpgrade ? p.upgrades.quiz_to_combo : tq.amount,
    mrp: isUpgrade ? tq.amount : tq.mrp,
    creditAmount: isUpgrade ? qz.amount : 0,
    creditLabel: isUpgrade ? `Upgrade Credit Applied (-₹${qz.amount})` : '',
    isUpgrade,
  };
}

export function isQuizUnlocked(quizId: string, unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (FREE_QUIZ_IDS.has(quizId)) return true;
  return Boolean(unlocked?.complete_pass || unlocked?.quiz || unlocked?.theory_quiz_combo);
}

export function isTheoryUnlocked(subtopicId: string, unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (FREE_THEORY_IDS.has(subtopicId)) return true;
  return Boolean(unlocked?.complete_pass || unlocked?.theory || unlocked?.theory_quiz_combo);
}

export function isPdfUnlocked(kind: 'practical' | 'theory', unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (unlocked?.complete_pass) return true;
  if (kind === 'theory') return Boolean(unlocked?.theory || unlocked?.theory_quiz_combo);
  return Boolean(unlocked?.practical);
}

export const COA_PAYMENT_TIMEOUT_MS = 35_000;
export const COA_HANDOFF_TIMEOUT_MS = 10_000;

let lastPreWarmAt = 0;
/**
 * Non-blocking Render warm-up ping fired when Courses / Paywall opens so
 * cold starts finish before the student taps Buy. Throttled to once per 60s.
 */
export function preWarmCoaBackend(): void {
  const now = Date.now();
  if (now - lastPreWarmAt < 60_000) return;
  lastPreWarmAt = now;
  try {
    void fetch(`${COA_API_BASE}/api/health`, { method: 'GET', cache: 'no-store' }).catch(() => undefined);
  } catch {
    // Non-fatal
  }
}

export function sanitizePaymentErrorMessage(raw?: string | null): string {
  const s = String(raw ?? '').trim();
  if (!s) return 'Could not start PhonePe checkout. Please tap Retry in a few seconds.';
  if (/bridge\s*http\s*429|429|rate\s*limit|too\s*many|momentarily\s*busy/i.test(s)) {
    return 'Payment gateway is momentarily busy. Tap Retry in a few seconds, or use our Secure Web Checkout.';
  }
  if (/bridge\s*http\s*5\d\d|http\s*5\d\d|temporarily\s*unavailable|bad\s*gateway/i.test(s)) {
    return 'Payment gateway is temporarily busy. Tap Retry in a few seconds, or use our Secure Web Checkout.';
  }
  return s;
}

const RETRY_DELAY_MS = 1200;
const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getSafeHttpsRedirectUrl(rawUrl?: string | null): string | null {
  try {
    const parsed = new URL(String(rawUrl ?? '').trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export async function openCoaWebCheckoutWithAutoLogin(moduleKey: CoaModuleKey): Promise<void> {
  if (PLAY_STORE_READER_MODE) return;
  const baseUrl = `https://typing-app-docs.vercel.app/coa-buy-course.html?module=${encodeURIComponent(moduleKey)}&from=app`;
  let targetUrl = baseUrl;
  try {
    const idToken = await getCurrentFirebaseIdToken();
    if (idToken) {
      const deadline = Date.now() + COA_HANDOFF_TIMEOUT_MS;
      for (let attempt = 0; attempt <= 1; attempt++) {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) break;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), remainingMs);
        let timedOut = false;
        try {
          const resp = await fetchWithAuthRefresh(`${COA_API_BASE}/api/coa/auth/web-handoff`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
            signal: controller.signal,
          });
          if (resp.ok) {
            const data = (await resp.json().catch(() => null)) as { code?: string } | null;
            if (data?.code) {
              targetUrl = `${baseUrl}#handoff=${encodeURIComponent(data.code)}`;
            }
            break;
          }
          if (!TRANSIENT_STATUS_CODES.has(resp.status) || attempt === 1) break;
        } catch {
          timedOut = controller.signal.aborted;
          if (timedOut || attempt === 1) break;
        } finally {
          clearTimeout(timer);
        }
        const waitMs = Math.min(RETRY_DELAY_MS, Math.max(0, deadline - Date.now()));
        if (waitMs <= 0) break;
        await sleep(waitMs);
      }
    }
  } catch {
    // Graceful fallback: open standard web checkout without blocking the student
  }
  if (typeof window !== 'undefined') {
    if (Capacitor.isNativePlatform()) {
      window.open(targetUrl, '_system');
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }
}

export async function initiateCoaPhonePeCheckout(params: {
  moduleKey: CoaModuleKey;
  email: string;
  name: string;
  mobile: string;
  expectedAmount?: number;
}): Promise<CoaInitiatePaymentResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'You appear to be offline. Connect to the internet and try again.',
      code: 'OFFLINE',
    };
  }
  const idToken = await getCurrentFirebaseIdToken();
  if (!idToken) {
    return {
      ok: false,
      error: 'Please sign in with Google first so your purchase stays linked to your account.',
      code: 'AUTH_REQUIRED',
    };
  }

  let lastData: CoaInitiatePaymentResponse | null = null;
  let lastError: unknown = null;

  // Automatic 1-time retry on transient cold-start timeout, network hiccup, or HTTP 429/502/503/504
  for (let attempt = 0; attempt <= 1; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), COA_PAYMENT_TIMEOUT_MS);
    try {
      const res = await fetchWithAuthRefresh(`${COA_API_BASE}/api/coa/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          moduleKey: params.moduleKey,
          email: params.email,
          fullName: params.name,
          mobile: params.mobile,
          ...(params.expectedAmount !== undefined ? { expectedAmount: params.expectedAmount } : {}),
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => null)) as CoaInitiatePaymentResponse | null;
      if (res.status === 429) {
        const busyMsg = sanitizePaymentErrorMessage(data?.gateway?.error || data?.error || '429');
        if (data) {
          data.ok = false;
          data.error = busyMsg;
          if (data.gateway) data.gateway.error = busyMsg;
          return data;
        }
        return {
          ok: false,
          error: busyMsg,
          code: 'GATEWAY_RATE_LIMITED',
        };
      }
      if (data) {
        lastData = data;
        const shouldRetryHttp = TRANSIENT_STATUS_CODES.has(res.status);
        const gatewayErr = String(data.gateway?.error || data.error || '');
        const isRateLimitMsg = /429|rate\s*limit|too\s*many|momentarily\s*busy/i.test(gatewayErr);
        const shouldRetryMsg =
          !isRateLimitMsg && /temporarily\s*unavailable|bad\s*gateway/i.test(gatewayErr);
        if (attempt === 0 && (shouldRetryHttp || (!data.gateway?.redirectUrl && shouldRetryMsg))) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }
        if (data.error) data.error = sanitizePaymentErrorMessage(data.error);
        if (data.gateway?.error) data.gateway.error = sanitizePaymentErrorMessage(data.gateway.error);
        return data;
      }

      if (attempt === 0 && TRANSIENT_STATUS_CODES.has(res.status)) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      return {
        ok: false,
        error: sanitizePaymentErrorMessage(`HTTP ${res.status}`),
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastData) {
    if (lastData.error) lastData.error = sanitizePaymentErrorMessage(lastData.error);
    if (lastData.gateway?.error) lastData.gateway.error = sanitizePaymentErrorMessage(lastData.gateway.error);
    return lastData;
  }
  if (lastError instanceof Error && lastError.name === 'AbortError') {
    return {
      ok: false,
      error: 'Payment gateway took too long to respond. Please check your internet and tap Retry, or use Secure Web Checkout.',
    };
  }
  throw lastError instanceof Error ? lastError : new Error('Could not reach payment gateway.');
}

export async function checkCoaPaymentStatus(txnId: string): Promise<CoaPaymentStatusResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), COA_PAYMENT_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetchWithAuthRefresh(
      `${COA_API_BASE}/api/coa/payments/status/${encodeURIComponent(txnId)}`,
      { method: 'GET', signal: controller.signal },
      false,
    );
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        verified: false,
        status: 'PENDING',
        message: 'Payment verification is taking slightly longer. Please tap Verify Pending Payment in a moment — do not pay twice.',
      };
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const data = (await res.json().catch(() => null)) as CoaPaymentStatusResponse | null;
  if (!data) {
    return {
      ok: false,
      verified: false,
      status: 'PENDING',
      error: `Could not parse status response (HTTP ${res.status}).`,
      message: 'Payment verification is in progress. Please tap Verify Pending Payment in a moment — do not pay twice.',
    };
  }
  return data;
}
