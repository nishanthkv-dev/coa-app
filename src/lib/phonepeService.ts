/**
 * PhonePe Payment Gateway integration shell (reused from Typing Thalaiva backend architecture).
 *
 * FEATURE FLAG: Keep `COA_PAYMENTS_ENABLED = false` so ALL COA modules remain
 * 100% FREE & UNLOCKED until payment plans are activated later.
 */
import { COA_API_BASE } from './firebaseService';

export const COA_PAYMENTS_ENABLED = false;

export interface PhonePeCheckoutRequest {
  planId: string;
  amountInr: number;
  studentEmail: string;
  studentName: string;
  studentMobile: string;
  idToken?: string;
}

export interface PhonePeCheckoutResponse {
  ok: boolean;
  redirectUrl?: string;
  merchantTransactionId?: string;
  message?: string;
}

export function isModuleUnlocked(_moduleId: string): boolean {
  if (!COA_PAYMENTS_ENABLED) return true;
  return true;
}

export async function initiatePhonePeCheckout(
  req: PhonePeCheckoutRequest,
): Promise<PhonePeCheckoutResponse> {
  if (!COA_PAYMENTS_ENABLED) {
    return { ok: true, message: 'All COA modules are currently free and unlocked.' };
  }
  const res = await fetch(`${COA_API_BASE}/api/payments/phonepe/initiate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(req.idToken ? { Authorization: `Bearer ${req.idToken}` } : {}),
    },
    body: JSON.stringify({
      product: 'coa_prep',
      planId: req.planId,
      amountInr: req.amountInr,
      email: req.studentEmail,
      name: req.studentName,
      mobile: req.studentMobile,
    }),
  });
  return (await res.json()) as PhonePeCheckoutResponse;
}
