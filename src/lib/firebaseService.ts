/**
 * Native Google Authentication & Cloud Sync service for COA Prep
 * Uses `@capacitor-firebase/authentication` on Android/iOS (zero WebView
 * `403: disallowed_useragent` block) and Firebase Auth popup on Web/PWA.
 *
 * Stores ALL COA student profiles & quiz progress in a separate Firestore
 * collection (`coa_students/{uid}`) so it never collides with typing app data.
 */
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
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

function ensureFirebase(): { auth: Auth; db: Firestore } {
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  }
  if (!auth) auth = getAuth(app);
  if (!db) db = getFirestore(app);
  return { auth, db };
}

export async function signInWithGoogleCoa(): Promise<StudentProfile> {
  // 1. Native Android / iOS Capacitor Google Sign-In via @capacitor-firebase/authentication
  if (Capacitor.isNativePlatform()) {
    let nativeRes;
    try {
      nativeRes = await FirebaseAuthentication.signInWithGoogle({
        scopes: ['profile', 'email'],
      });
    } catch (nativeErr) {
      const msg = String(
        (nativeErr as { message?: string; code?: string })?.message ??
          (nativeErr as { code?: string })?.code ??
          '',
      );
      if (/cancel|12501/i.test(msg)) {
        throw new Error('Google Sign-In was cancelled.');
      }
      if (/10|developer|12500|sha|google-services/i.test(msg)) {
        throw new Error(
          'Google Sign-In needs google-services.json and the APK SHA-1 added in Firebase Console for com.typingthalaiva.coaprep. You can save your details below meanwhile.',
        );
      }
      if (/network|7\b/i.test(msg)) {
        throw new Error('Network error during Google Sign-In. Please check your internet connection.');
      }
      throw new Error(
        'Google Sign-In could not be completed on this device. Please save your details below.',
      );
    }

    if (!nativeRes?.user?.uid) {
      throw new Error('Google Sign-In was cancelled.');
    }

    // Exchange Google ID token for a Firebase Web SDK session (needed for Firestore rules checking request.auth.uid)
    let idToken: string | null = null;
    const googleIdToken = nativeRes.credential?.idToken ?? null;
    if (googleIdToken) {
      try {
        const { auth: fbAuth } = ensureFirebase();
        const cred = GoogleAuthProvider.credential(googleIdToken);
        const fbRes = await signInWithCredential(fbAuth, cred);
        idToken = await fbRes.user.getIdToken(true);
      } catch {
        // Non-fatal fallback
      }
    }
    if (!idToken) {
      try {
        const tokenRes = await FirebaseAuthentication.getIdToken({ forceRefresh: true });
        idToken = tokenRes?.token ?? null;
      } catch {
        idToken = null;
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
  if (Capacitor.isNativePlatform()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch {
      // Ignore
    }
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
    // Gracefully fall back to localStorage if Firestore rules aren't deployed yet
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
