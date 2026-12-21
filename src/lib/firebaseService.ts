/**
 * Google Authentication & Cloud Sync service for COA Prep
 * Mirrors the Typing Thalaiva Firebase project (`typingthalaiva`) while storing
 * ALL COA records in a separate Firestore collection (`coa_students`).
 *
 * Android Safety:
 * - On native Android/iOS, checks for the native `FirebaseAuthentication` plugin
 *   (matching Typing Thalaiva's `@capacitor-firebase/authentication` pattern).
 * - NEVER opens a WebView `signInWithPopup` on native Android (which Google blocks
 *   with `403: disallowed_useragent`).
 * - Handles missing Firestore `coa_students` rules or offline states gracefully
 *   with zero crashes or unhandled promise rejections.
 */
import { Capacitor } from '@capacitor/core';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut as fbSignOut,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import type { QuizScoreRecord, StudentProfile } from '../types/coa';

export const COA_API_BASE = 'https://typing-thalaiva-backend.onrender.com';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD3YiNnU5KESSmxD6L7dwh2lN6dwG7lgis',
  authDomain: 'typingthalaiva.firebaseapp.com',
  projectId: 'typingthalaiva',
  storageBucket: 'typingthalaiva.firebasestorage.app',
  messagingSenderId: '1063058977311',
  appId: '1:1063058977311:web:726136ce2335c16acc5b2a',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

interface NativeFirebaseAuthPlugin {
  signInWithGoogle: (opts?: { scopes?: string[] }) => Promise<{
    user?: { uid?: string; displayName?: string; email?: string; photoUrl?: string };
    credential?: { idToken?: string };
  }>;
  getIdToken?: (opts?: { forceRefresh?: boolean }) => Promise<{ token?: string }>;
  signOut?: () => Promise<void>;
}

function getNativeAuthPlugin(): NativeFirebaseAuthPlugin | null {
  try {
    if (!Capacitor.isNativePlatform()) return null;
    const w = window as unknown as {
      Capacitor?: { Plugins?: { FirebaseAuthentication?: NativeFirebaseAuthPlugin } };
    };
    const plugin = w.Capacitor?.Plugins?.FirebaseAuthentication;
    return plugin && typeof plugin.signInWithGoogle === 'function' ? plugin : null;
  } catch {
    return null;
  }
}

export function isNativeGoogleAuthAvailable(): boolean {
  return !Capacitor.isNativePlatform() || getNativeAuthPlugin() !== null;
}

function ensureFirebase(): { auth: Auth; db: Firestore } {
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  }
  if (!auth) auth = getAuth(app);
  if (!db) db = getFirestore(app);
  return { auth, db };
}

export async function signInWithGoogleCoa(): Promise<StudentProfile> {
  // 1. Native Android / iOS Capacitor flow (no WebView 403 disallowed_useragent)
  if (Capacitor.isNativePlatform()) {
    const plugin = getNativeAuthPlugin();
    if (!plugin) {
      throw new Error(
        'Native Google Sign-In requires google-services.json for com.typingthalaiva.coaprep in this APK. Please save your Name, Email, Area & Mobile below to continue.',
      );
    }

    let nativeRes;
    try {
      nativeRes = await plugin.signInWithGoogle({ scopes: ['profile', 'email'] });
    } catch (nativeErr) {
      const msg = String((nativeErr as { message?: string; code?: string })?.message ?? '');
      if (/cancel|12501/i.test(msg)) throw new Error('Google Sign-In was cancelled.');
      if (/10|developer|12500|sha/i.test(msg)) {
        throw new Error('Google Sign-In configuration mismatch (SHA-1/OAuth). Please save details below.');
      }
      if (/network|7\b/i.test(msg)) {
        throw new Error('Network error during Google Sign-In. Check your internet connection.');
      }
      throw new Error('Google Sign-In could not be completed on this device.');
    }

    if (!nativeRes?.user?.uid) {
      throw new Error('Google Sign-In was cancelled.');
    }

    let idToken: string | null = null;
    try {
      const tokenRes = await plugin.getIdToken?.({ forceRefresh: true });
      idToken = tokenRes?.token ?? null;
    } catch {
      idToken = null;
    }

    const googleIdToken = nativeRes.credential?.idToken ?? null;
    if (!idToken && googleIdToken) {
      try {
        const { auth: fbAuth } = ensureFirebase();
        const cred = GoogleAuthProvider.credential(googleIdToken);
        const fbRes = await signInWithCredential(fbAuth, cred);
        idToken = await fbRes.user.getIdToken(true);
      } catch {
        // Non-fatal; continue with native user info
      }
    }

    if (idToken) {
      void fetch(`${COA_API_BASE}/api/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ app: 'coa_prep' }),
      }).catch(() => undefined);
    }

    return {
      uid: nativeRes.user.uid,
      email: nativeRes.user.email ?? '',
      name: nativeRes.user.displayName ?? '',
      areaName: '',
      mobileNumber: '',
      photoUrl: nativeRes.user.photoUrl ?? undefined,
      provider: 'google',
      updatedAt: new Date().toISOString(),
    };
  }

  // 2. Web / PWA Firebase Auth popup flow
  const { auth: fbAuth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });

  let cred;
  try {
    cred = await signInWithPopup(fbAuth, provider);
  } catch (popupErr) {
    const code = String((popupErr as { code?: string })?.code ?? '');
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google Sign-In was cancelled.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Pop-up blocked by your browser. Please allow pop-ups and try again.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('This domain is not authorized for Google Sign-In. Please save details below.');
    }
    throw new Error('Unable to sign in with Google right now. You can save your details below.');
  }

  const user = cred.user;
  try {
    const idToken = await user.getIdToken();
    void fetch(`${COA_API_BASE}/api/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ app: 'coa_prep' }),
    }).catch(() => undefined);
  } catch {
    // Non-fatal offline fallback
  }

  return {
    uid: user.uid,
    email: user.email ?? '',
    name: user.displayName ?? '',
    areaName: '',
    mobileNumber: '',
    photoUrl: user.photoURL ?? undefined,
    provider: 'google',
    updatedAt: new Date().toISOString(),
  };
}

export async function signOutCoa(): Promise<void> {
  try {
    const plugin = getNativeAuthPlugin();
    if (plugin?.signOut) await plugin.signOut();
  } catch {
    // Ignore
  }
  try {
    const { auth: fbAuth } = ensureFirebase();
    await fbSignOut(fbAuth);
  } catch {
    // Ignore when signed in locally/offline
  }
}

export async function syncCoaProfileToCloud(
  profile: StudentProfile,
  bestScores: Record<string, QuizScoreRecord>,
): Promise<boolean> {
  if (!profile.uid) return false;
  try {
    const { db: firestore } = ensureFirebase();
    const ref = doc(firestore, 'coa_students', profile.uid);
    const compactScores: Record<string, Omit<QuizScoreRecord, 'lastAnswers'>> = {};
    for (const [qid, rec] of Object.entries(bestScores)) {
      compactScores[qid] = {
        score: rec.score,
        latestScore: rec.latestScore,
        maxMarks: rec.maxMarks,
        attempts: rec.attempts,
        lastMode: rec.lastMode,
        lastAt: rec.lastAt,
      };
    }
    await setDoc(
      ref,
      {
        uid: profile.uid,
        email: profile.email,
        name: profile.name,
        areaName: profile.areaName,
        mobileNumber: profile.mobileNumber,
        photoUrl: profile.photoUrl ?? '',
        provider: profile.provider ?? 'google',
        appNamespace: 'coa_prep',
        bestScores: compactScores,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  } catch {
    // Gracefully fall back to localStorage if Firestore rules for `coa_students` aren't enabled yet
    return false;
  }
}

export async function pullCoaCloudData(uid: string): Promise<{
  profile?: Partial<StudentProfile>;
  bestScores?: Record<string, QuizScoreRecord>;
} | null> {
  if (!uid) return null;
  try {
    const { db: firestore } = ensureFirebase();
    const snap = await getDoc(doc(firestore, 'coa_students', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      profile: {
        name: typeof data.name === 'string' ? data.name : '',
        areaName: typeof data.areaName === 'string' ? data.areaName : '',
        mobileNumber: typeof data.mobileNumber === 'string' ? data.mobileNumber : '',
      },
      bestScores: (data.bestScores as Record<string, QuizScoreRecord>) ?? {},
    };
  } catch {
    return null;
  }
}
