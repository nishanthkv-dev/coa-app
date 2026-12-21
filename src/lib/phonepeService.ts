/**
 * PhonePe Payment Gateway integration for COA Exam DoTE Prep.
 * Calls the isolated COA backend endpoints (`/api/coa/payments/*`), which enforce
 * exact server-side pricing (theory_quiz_combo: ₹99 / ₹50 upgrade, quiz: ₹49, practical: ₹99)
 * and route through the whitelisted Sri Kalaimagal bridge.
 */
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import { COA_API_BASE, getCurrentFirebaseIdToken } from './firebaseService';

export const COA_PAYMENTS_ENABLED = true;

export const FREE_QUIZ_IDS = new Set<string>(['U1-ST1']);
export const FREE_THEORY_IDS = new Set<string>(['U1-ST1']);

export interface CoaModuleSpec {
  key: CoaModuleKey;
  title: string;
  shortTitle: string;
  priceInr: number;
  upgradePriceInr?: number;
  bonusBadge?: string;
  subtitle: string;
  highlights: string[];
  missing?: string[];
  isHero?: boolean;
}

export const COA_MODULE_ORDER: CoaModuleKey[] = ['theory_quiz_combo', 'quiz', 'practical'];

export const COA_MODULE_CATALOG: Record<CoaModuleKey, CoaModuleSpec> = {
  theory_quiz_combo: {
    key: 'theory_quiz_combo',
    title: 'COA Theory Reading + Complete Quiz Combo',
    shortTitle: 'Theory + Quiz Combo',
    priceInr: 99,
    upgradePriceInr: 50,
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
  return Boolean(unlocked?.quiz || unlocked?.theory_quiz_combo);
}

export function isTheoryUnlocked(subtopicId: string, unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (FREE_THEORY_IDS.has(subtopicId)) return true;
  return Boolean(unlocked?.theory || unlocked?.theory_quiz_combo);
}

export function isPdfUnlocked(kind: 'practical' | 'theory', unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (kind === 'theory') return Boolean(unlocked?.theory || unlocked?.theory_quiz_combo);
  return Boolean(unlocked?.practical);
}

export async function initiateCoaPhonePeCheckout(params: {
  moduleKey: CoaModuleKey;
  email: string;
  name: string;
  mobile: string;
}): Promise<CoaInitiatePaymentResponse> {
  const idToken = await getCurrentFirebaseIdToken();
  if (!idToken) {
    return {
      ok: false,
      error: 'Please sign in with Google first so your purchase stays linked to your account.',
      code: 'AUTH_REQUIRED',
    };
  }
  const res = await fetch(`${COA_API_BASE}/api/coa/payments/initiate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      moduleKey: params.moduleKey,
      email: params.email,
      fullName: params.name,
      mobile: params.mobile,
    }),
  });
  return (await res.json()) as CoaInitiatePaymentResponse;
}

export async function checkCoaPaymentStatus(txnId: string): Promise<CoaPaymentStatusResponse> {
  const idToken = await getCurrentFirebaseIdToken();
  const res = await fetch(`${COA_API_BASE}/api/coa/payments/status/${encodeURIComponent(txnId)}`, {
    method: 'GET',
    headers: idToken ? { Authorization: `Bearer ${idToken}` } : undefined,
  });
  return (await res.json()) as CoaPaymentStatusResponse;
}
