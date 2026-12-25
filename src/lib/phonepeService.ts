/**
 * PhonePe Payment Gateway integration for COA Exam DoTE Prep.
 * Calls the isolated COA backend endpoints (`/api/coa/payments/*`), which enforce
 * exact server-side pricing (theory_quiz_combo: ₹99 / ₹50 upgrade, quiz: ₹49, practical: ₹99)
 * and route through the whitelisted Sri Kalaimagal bridge.
 */
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import { COA_API_BASE, fetchWithAuthRefresh, getCurrentFirebaseIdToken } from './firebaseService';

export const COA_PAYMENTS_ENABLED = true;

/**
 * Play Store Companion / Reader Mode (Option A).
 * When true, hides in-app checkout buttons, prices, and external payment links
 * so the Android app complies strictly with Google Play's Payments Policy.
 * Students enrolled via Typing Thalaiva / website unlock everything automatically
 * upon signing in with Google.
 */
export const PLAY_STORE_READER_MODE = false;

export const FREE_QUIZ_IDS = new Set<string>(['U1-ST1']);
export const FREE_THEORY_IDS = new Set<string>(['U1-ST1']);

export interface CoaModuleSpec {
  key: CoaModuleKey;
  title: string;
  shortTitle: string;
  priceInr: number;
  upgradePriceInr?: number;
  valuePill: string;
  valueLine: string;
  bonusBadge?: string;
  subtitle: string;
  highlights: string[];
  missing?: string[];
  isHero?: boolean;
}

export const COA_TRUST_LINE = '⚡ Instant Unlock • 🔒 Verified PhonePe UPI • ∞ Lifetime Exam Access';

export const COA_MODULE_ORDER: CoaModuleKey[] = [
  'complete_pass',
  'theory_quiz_combo',
  'practical',
  'quiz',
];

export const COA_MODULE_CATALOG: Record<CoaModuleKey, CoaModuleSpec> = {
  complete_pass: {
    key: 'complete_pass',
    title: 'All-in-One COA Mastery Pass',
    shortTitle: 'Complete COA Pass',
    priceInr: 149,
    valuePill: '🍗 Less than 1 Chicken Biryani',
    valueLine: 'Skip 1 biryani, pass your entire TN DoTE COA Exam (Theory Notes + FREE Theory PDF + All 2,000+ Quizzes + Practical Book)!',
    bonusBadge: 'Less than ₹3/day • Lifetime Exam Access',
    isHero: true,
    subtitle: 'Complete Paper I Theory + Paper II Practical + All 2,000+ Quizzes & PYQs in One Place.',
    highlights: [
      'All 31 Subtopic Study & Revision Notes + Mark-as-Complete Tracker',
      'Full COA Theory Book PDF — FREE Included',
      'All 2,000+ Quizzes, 14 Unit Exams, 5 PYQs, 7 Govt Model Sets & 5 Full Mocks',
      'Full COA Practical Book PDF (38 Exercises, NIC e-Office v7 & Model Forms)',
    ],
  },
  theory_quiz_combo: {
    key: 'theory_quiz_combo',
    title: 'COA Theory Reading + Complete Quiz Combo',
    shortTitle: 'Theory + Quiz Combo',
    priceInr: 99,
    upgradePriceInr: 50,
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: 'Master all 31 Study Notes + FREE Theory Book PDF + Every Quiz & PYQ.',
    bonusBadge: '+ FREE Full Theory Book PDF Included!',
    isHero: true,
    subtitle: 'Master every June 2025 concept, revise with the FREE Theory Book PDF & test yourself.',
    highlights: [
      'Study Theory → Mark Complete → Attend Quiz (31 Subtopics)',
      'Full COA Theory Book PDF — FREE Included',
      'All 2,000+ Quizzes, 14 Unit Exams, 5 PYQs & 5 Full Mocks',
    ],
  },
  quiz: {
    key: 'quiz',
    title: 'COA Complete Quiz Pack Only',
    shortTitle: 'Quiz Pack Only',
    priceInr: 49,
    valuePill: '🫖 Less than 2 Teas & Snacks',
    valueLine: 'All 2,000+ Quizzes, 14 Unit Exams, 5 PYQs & 5 Full Mocks.',
    subtitle: 'Practice questions, exams & mock tests without theory notes or the Theory Book PDF.',
    highlights: [
      'All 2,000+ Quizzes, 14 Unit Exams, 5 PYQs & 5 Full Mocks',
    ],
    missing: [
      'No Theory Study Notes',
      'No Free Theory Book PDF',
    ],
  },
  practical: {
    key: 'practical',
    title: 'COA Practical Book',
    shortTitle: 'Practical Book',
    priceInr: 99,
    valuePill: '🌯 Less than 1 Chicken Roll',
    valueLine: 'All 38 Practical Exercises, NIC e-Office v7 & DoTE Model Forms.',
    subtitle: 'All 38 Practical Exercises & DoTE Model Forms inside the smooth PDF reader.',
    highlights: [
      'All 38 official TN DoTE practical exercises',
      'Unit-wise quick-jump drawer & pinch-to-zoom',
      'G.O., Letters, Excel, PPT, e-Office & Internet labs',
    ],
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
  isUpgrade: boolean;
  label: string;
} {
  const hasCombo = Boolean(unlocked?.theory && unlocked?.quiz);
  if (unlocked?.practical || hasCombo) {
    return {
      price: 50,
      isUpgrade: true,
      label: 'Smart upgrade — pay only ₹50 more to unlock EVERYTHING!',
    };
  }
  if (unlocked?.quiz) {
    return {
      price: 100,
      isUpgrade: true,
      label: 'Smart upgrade — pay only ₹100 more for Theory Notes, FREE PDF & Practical Book!',
    };
  }
  return {
    price: 149,
    isUpgrade: false,
    label: 'Instant Activation • Verified PhonePe UPI • Lifetime Exam Access',
  };
}

export function getEffectiveComboPrice(unlocked?: UnlockedModules): {
  price: number;
  isUpgrade: boolean;
} {
  const isUpgrade = Boolean(unlocked?.quiz && !unlocked?.theory);
  return { price: isUpgrade ? 50 : 99, isUpgrade };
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
const TRANSIENT_STATUS_CODES = new Set([429, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
              targetUrl = `${baseUrl}&handoff=${encodeURIComponent(data.code)}`;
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
      if (data) {
        lastData = data;
        const shouldRetryHttp = TRANSIENT_STATUS_CODES.has(res.status);
        const gatewayErr = String(data.gateway?.error || data.error || '');
        const shouldRetryMsg = /429|rate\s*limit|momentarily\s*busy|temporarily\s*unavailable|bad\s*gateway/i.test(gatewayErr);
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
        message: 'Payment verification is taking slightly longer. Please tap Recheck Status in a moment — do not pay twice.',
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
      message: 'Payment verification is in progress. Please tap Recheck Status in a moment — do not pay twice.',
    };
  }
  return data;
}
