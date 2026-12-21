/**
 * PhonePe Payment Gateway integration for COA Exam DoTE Prep.
 * Calls the isolated COA backend endpoints (`/api/coa/payments/*`), which enforce
 * exact server-side pricing and route through the whitelisted Sri Kalaimagal bridge.
 */
import type { CoaModuleKey, UnlockedModules } from '../types/coa';
import { COA_API_BASE, getCurrentFirebaseIdToken } from './firebaseService';

export const COA_PAYMENTS_ENABLED = true;

export const FREE_QUIZ_IDS = new Set<string>(['U1-ST1']);

export interface CoaModuleSpec {
  key: CoaModuleKey;
  title: string;
  shortTitle: string;
  priceInr: number;
  subtitle: string;
  highlights: string[];
}

export const COA_MODULE_ORDER: CoaModuleKey[] = ['quiz', 'theory', 'practical'];

export const COA_MODULE_CATALOG: Record<CoaModuleKey, CoaModuleSpec> = {
  quiz: {
    key: 'quiz',
    title: 'COA Complete Quiz Pack',
    shortTitle: 'Complete Quiz Pack',
    priceInr: 49,
    subtitle: 'All Units, 14 Unit Exams, 5 PYQs, 7 Govt Model Sets & 5 Full Mocks',
    highlights: [
      'All 2,000+ MCQs, Two-Statement, Match & T/F questions',
      'All 5 Feb 2026 Previous Year Papers (PYQ)',
      'All 7 Govt Model Sets & 5 Full-Syllabus Model Tests',
      'Full Answer Explanations, Mistake Bank & Unlimited Retakes',
    ],
  },
  theory: {
    key: 'theory',
    title: 'COA Theory Book',
    shortTitle: 'Theory Book',
    priceInr: 49,
    subtitle: 'Complete COA theory e-book inside the smooth PDF reader',
    highlights: [
      'Complete June 2025 pattern theory notes',
      'Units 1–7 quick-jump & offline reading',
      'Instant access inside your Theory reader',
    ],
  },
  practical: {
    key: 'practical',
    title: 'COA Practical Book',
    shortTitle: 'Practical Book',
    priceInr: 99,
    subtitle: 'Full 112-page practical exercises PDF with quick-jump & zoom',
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

export function isQuizUnlocked(quizId: string, unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  if (FREE_QUIZ_IDS.has(quizId)) return true;
  return Boolean(unlocked?.quiz);
}

export function isPdfUnlocked(kind: 'practical' | 'theory', unlocked?: UnlockedModules): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  return Boolean(unlocked?.[kind]);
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
