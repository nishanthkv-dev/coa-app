/**
 * Native Google Authentication & Cloud Sync service for COA Exam DoTE Prep
 * Uses `@capacitor-firebase/authentication` on Android/iOS (zero WebView
 * `403: disallowed_useragent` block) and Firebase Auth popup on Web/PWA.
 *
 * Surfaces exact diagnostic codes when Sign-In fails (never swallows errors)
 * and syncs profiles, quiz marks, unit stats, streaks & mistakes to `coa_students/{uid}`.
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
import type {
  MistakeRecord,
  QuizScoreRecord,
  StreakState,
  StudentProfile,
  UnitAccuracyRecord,
} from '../types/coa';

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
  if (Capacitor.isNativePlatform()) {
    let nativeRes;
    try {
      nativeRes = await FirebaseAuthentication.signInWithGoogle({
        scopes: ['profile', 'email'],
      });
    } catch (nativeErr) {
      const errObj = nativeErr as { message?: string; code?: string | number };
      const rawMsg = String(errObj?.message ?? errObj?.code ?? 'Unknown native error');
      const codeStr = errObj?.code !== undefined ? ` [code: ${String(errObj.code)}]` : '';
      if (/cancel|12501/i.test(rawMsg)) {
        throw new Error(`Google Sign-In was cancelled.${codeStr}`);
      }
      if (/10|developer|12500|sha|google-services|default_web_client_id/i.test(rawMsg)) {
        throw new Error(
          `Google Sign-In config error${codeStr}: ${rawMsg}. Verify google-services.json & debug SHA-1 are added in Firebase Console for com.typingthalaiva.coaprep.`,
        );
      }
      throw new Error(`Google Sign-In failed${codeStr}: ${rawMsg}`);
    }

    if (!nativeRes?.user?.uid) {
      throw new Error('Google Sign-In returned no user profile (cancelled).');
    }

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

  // Web / PWA popup flow
  const { auth: fbAuth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });

  let cred;
  try {
    cred = await signInWithPopup(fbAuth, provider);
  } catch (popupErr) {
    const errObj = popupErr as { code?: string; message?: string };
    const code = String(errObj?.code ?? '');
    const msg = String(errObj?.message ?? 'Unknown error');
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google Sign-In was cancelled.');
    }
    throw new Error(`Google Sign-In failed (${code || 'error'}): ${msg}`);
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
    // Non-fatal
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
    // Ignore
  }
}

export async function syncCoaProfileToCloud(
  profile: StudentProfile,
  bestScores: Record<string, QuizScoreRecord>,
  extra?: {
    unitStats?: Record<string, UnitAccuracyRecord>;
    mistakes?: Record<string, MistakeRecord>;
    streak?: StreakState;
  },
): Promise<boolean> {
  if (!profile.uid) return false;
  try {
    const { db: firestore } = ensureFirebase();
    const ref = doc(firestore, 'coa_students', profile.uid);
    const compactScores: Record<string, Omit<QuizScoreRecord, 'lastAnswers'>> = {};
    let quizzesCompleted = 0;
    let totalBestMarks = 0;
    for (const [qid, rec] of Object.entries(bestScores)) {
      quizzesCompleted += 1;
      totalBestMarks += rec.score;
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
        quizzesCompleted,
        totalBestMarks,
        bestScores: compactScores,
        ...(extra?.unitStats ? { unitStats: extra.unitStats } : {}),
        ...(extra?.mistakes ? { mistakes: extra.mistakes } : {}),
        ...(extra?.streak ? { streak: extra.streak } : {}),
        lastActiveAt: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  } catch {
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
