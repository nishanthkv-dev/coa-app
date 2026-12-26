/**
 * PhonePe Payment Gateway integration for COA Exam DoTE Prep.
 * Calls the isolated COA backend endpoints (`/api/coa/payments/*`), which enforce
 * exact server-side pricing (complete_pass: ₹149, practical: ₹99, theory_quiz_combo: ₹99, quiz: ₹49; upgrades: ₹50 / ₹100)
 * and route through the whitelisted Sri Kalaimagal bridge.
 */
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

export const COA_TRUST_LINE = PLAY_STORE_READER_MODE
  ? 'Included with your enrolled student account'
  : 'One-Time Payment • No Auto-Renewal • Instant UPI / PhonePe Unlock';

export const COA_UPGRADE_REASSURANCE = PLAY_STORE_READER_MODE
  ? ''
  : 'Start with ₹49 — upgrade anytime by paying only the price difference. Zero money wasted.';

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
    priceInr: 149,
    mrpInr: 299,
    savingsBadge: 'SAVE 50%',
    valuePill: '🍗 Less than 1 Chicken Biryani • One-time exam pass',
    valueLine: 'Worth ₹198 separately (Practical ₹99 + Theory & Quiz ₹99) — Save ₹49 instantly!',
    bonusBadge: 'Student Launch Price • One-Time Exam Pass',
    isHero: true,
    subtitle: 'Everything needed for TN DoTE COA Paper I & II in one pass.',
    highlights: [
      '113-Page DoTE Practical Workbook PDF (Instant Offline Access)',
      '31 Visual Theory Notes + Inline Concept Diagrams',
      'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank',
      'Theory Book PDF — Coming Soon (Included Free — auto-unlocks on release)',
    ],
  },
  theory_quiz_combo: {
    key: 'theory_quiz_combo',
    title: 'Theory + Quiz Combo',
    shortTitle: 'Theory + Quiz Combo',
    categoryLabel: 'STUDY + PRACTICE',
    priceInr: 99,
    mrpInr: 199,
    savingsBadge: 'SAVE 50%',
    upgradePriceInr: 50,
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: '31 Visual Theory Notes + All 62 Quizzes (2,030 Exam Qs) + Theory Book PDF — Coming Soon.',
    bonusBadge: 'Theory Book PDF — Coming Soon',
    isHero: false,
    subtitle: 'Master every June 2025 concept with visual notes, diagrams & instant quiz testing.',
    highlights: [
      '31 Visual Theory Notes + Inline Concept Diagrams',
      'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank',
      'Theory Book PDF — Coming Soon (Included Free — auto-unlocks on release)',
    ],
    missing: ['Practical Workbook PDF (113 pages)'],
    upgradeNudge: '+₹50 gets you Practical too in Complete Pass',
  },
  quiz: {
    key: 'quiz',
    title: 'Quiz Only',
    shortTitle: 'Quiz Only',
    categoryLabel: 'STARTER PACK',
    priceInr: 49,
    mrpInr: 99,
    savingsBadge: 'SAVE 50%',
    valuePill: '🫖 Less than 2 Teas & Snacks',
    valueLine: 'All 62 Unit & Model Quizzes (2,030 Exam Qs) + Smart Revision Bank.',
    subtitle: 'Fast exam practice & mock tests — upgrade anytime by paying only the difference.',
    highlights: [
      'All 62 Unit & Model Quizzes (2,030 Exam Qs)',
      'Smart Revision Bank for weak areas',
    ],
    missing: [
      '31 Visual Theory Notes',
      'Practical Workbook PDF (113 pages)',
    ],
    upgradeNudge: 'Upgrade to Complete Pass anytime by paying only the difference!',
  },
  practical: {
    key: 'practical',
    title: 'Practical Workbook',
    shortTitle: 'Practical Workbook',
    categoryLabel: 'LAB & RECORD PREP',
    priceInr: 99,
    mrpInr: 199,
    savingsBadge: 'SAVE 50%',
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: '113-Page DoTE Practical Workbook PDF (Instant Offline Access).',
    subtitle: 'All 38 Practical Exercises, NIC e-Office v7 & DoTE Model Forms inside the smooth reader.',
    highlights: [
      '113-Page DoTE Practical Workbook PDF (Instant Offline Access)',
      '38 Practical Exercises: G.O., Letters, Excel, PPT, e-Office & Internet',
    ],
    missing: ['62 Quizzes & 31 Visual Theory Notes'],
    upgradeNudge: '+₹50 gets you everything in Complete Pass',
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

export function getEffectiveCompletePassPrice(unlocked?: UnlockedModules): {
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
  const hasCombo = Boolean(unlocked?.theory && unlocked?.quiz);
  if (unlocked?.practical && unlocked?.quiz && !unlocked?.theory) {
    return {
      price: 50,
      mrp: 149,
      creditAmount: 99,
      creditLabel: 'Upgrade Credit Applied (-₹99)',
      isUpgrade: true,
      label: 'Pay only ₹50 more to add all 31 Visual Theory Notes + Theory Book PDF — Coming Soon (Included Free).',
    };
  }
  if (unlocked?.practical || hasCombo) {
    return {
      price: 50,
      mrp: 149,
      creditAmount: 99,
      creditLabel: 'Upgrade Credit Applied (-₹99)',
      isUpgrade: true,
      label: hasCombo
        ? 'Pay only ₹50 more to add the 113-Page DoTE Practical Workbook PDF!'
        : 'Pay only ₹50 more to add 31 Visual Theory Notes + All 62 Quizzes (2,030 Exam Qs)!',
    };
  }
  if (unlocked?.quiz) {
    return {
      price: 100,
      mrp: 149,
      creditAmount: 49,
      creditLabel: 'Upgrade Credit Applied (-₹49)',
      isUpgrade: true,
      label: 'Pay only ₹100 more to unlock 31 Visual Theory Notes & 113-Page Practical Workbook PDF!',
    };
  }
  return {
    price: 149,
    mrp: 299,
    creditAmount: 0,
    creditLabel: '',
    isUpgrade: false,
    label: 'Worth ₹198 separately (Practical ₹99 + Theory & Quiz ₹99) — Save ₹49 instantly!',
  };
}

export function getEffectiveComboPrice(unlocked?: UnlockedModules): {
  price: number;
  mrp: number;
  creditAmount: number;
  creditLabel: string;
  isUpgrade: boolean;
} {
  if (PLAY_STORE_READER_MODE) {
    return { price: 0, mrp: 0, creditAmount: 0, creditLabel: '', isUpgrade: false };
  }
  const isUpgrade = Boolean(unlocked?.quiz && !unlocked?.theory);
  return {
    price: isUpgrade ? 50 : 99,
    mrp: isUpgrade ? 99 : 199,
    creditAmount: isUpgrade ? 49 : 0,
    creditLabel: isUpgrade ? 'Upgrade Credit Applied (-₹49)' : '',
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
  const baseUrl = `https://typing-app-docs.vercel.app/coa-buy-course.html?module=${encodeURIComponent(moduleKey)}&from=app`;
  let targetUrl = baseUrl;
  try {
    const idToken = await getCurrentFirebaseIdToken();
    if (idToken) {
      for (let attempt = 0; attempt <= 1; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), COA_PAYMENT_TIMEOUT_MS);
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
          if (attempt === 1) break;
        } finally {
          clearTimeout(timer);
        }
        await sleep(RETRY_DELAY_MS);
      }
    }
  } catch {
    // Graceful fallback: open standard web checkout without blocking the student
  }
  if (typeof window !== 'undefined') {
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  }
}

export async function initiateCoaPhonePeCheckout(params: {
  moduleKey: CoaModuleKey;
  email: string;
  name: string;
  mobile: string;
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
