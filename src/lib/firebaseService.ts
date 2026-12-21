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
  signInWithRedirect,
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
  UnlockedModules,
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
      if (/reauth|\[16\]|10|developer|12500|sha|google-services|default_web_client_id|CREDENTIAL_NOT_AVAILABLE/i.test(rawMsg)) {
        throw new Error(
          `Google Sign-In setup needed${codeStr}: ${rawMsg}. Add debug SHA-1 (B1:44:84:40:63:63:73:BB:7C:9B:11:4B:A0:2D:13:E2:30:C4:73:3D) & google-services.json in Firebase Console for com.typingthalaiva.coaprep.`,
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
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(fbAuth, provider);
      throw new Error('Redirecting to Google Sign-In...');
    }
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

export async function getCurrentFirebaseIdToken(): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await FirebaseAuthentication.getIdToken({ forceRefresh: false });
      if (res?.token) return res.token;
    } catch {
      // Fallback to JS auth instance below
    }
  }
  try {
    const { auth: fbAuth } = ensureFirebase();
    if (fbAuth.currentUser) {
      return await fbAuth.currentUser.getIdToken();
    }
  } catch {
    // Ignore
  }
  return null;
}

export async function syncCoaProfileToCloud(
  profile: StudentProfile,
  bestScores: Record<string, QuizScoreRecord>,
  extra?: {
    unitStats?: Record<string, UnitAccuracyRecord>;
    mistakes?: Record<string, MistakeRecord>;
    streak?: StreakState;
    completedTheorySubtopics?: string[];
  },
): Promise<boolean> {
  if (!profile.uid) return false;
  try {
    const idToken = await getCurrentFirebaseIdToken();
    const quizScores: Record<
      string,
      {
        bestScore: number;
        latestScore: number;
        maxMarks: number;
        attempts: number;
        passed: boolean;
        lastAttemptedAt: string;
      }
    > = {};
    for (const [qid, rec] of Object.entries(bestScores)) {
      const maxMarks = rec.maxMarks || 0;
      const passMark = maxMarks === 50 ? 20 : Math.ceil(maxMarks * 0.4);
      quizScores[qid] = {
        bestScore: rec.score,
        latestScore: rec.latestScore ?? rec.score,
        maxMarks,
        attempts: rec.attempts || 1,
        passed: maxMarks > 0 && rec.score >= passMark,
        lastAttemptedAt: rec.lastAt || new Date().toISOString(),
      };
    }

    const topMistakes = extra?.mistakes
      ? Object.values(extra.mistakes)
          .sort((a, b) => b.wrongCount - a.wrongCount)
          .slice(0, 50)
          .map((m) => ({
            questionId: m.questionId,
            unit: m.unit,
            wrongCount: m.wrongCount,
            lastWrongAt: m.lastWrongAt,
          }))
      : [];

    if (idToken) {
      const resp = await fetch(`${COA_API_BASE}/api/coa/student/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          email: profile.email,
          fullName: profile.name,
          area: profile.areaName,
          mobile: profile.mobileNumber,
          authProvider: profile.provider ?? 'google',
          appVersion: '1.0.0',
          quizScores,
          unitStats: extra?.unitStats ?? {},
          topMistakes,
          currentStreak: extra?.streak?.current ?? 0,
          bestStreak: extra?.streak?.best ?? 0,
          ...(extra?.completedTheorySubtopics
            ? { completedTheorySubtopics: extra.completedTheorySubtopics }
            : {}),
        }),
      });
      if (resp.ok) return true;
    }

    // Fallback: direct Firestore write if backend API is unreachable
    const { db: firestore } = ensureFirebase();
    const ref = doc(firestore, 'coa_students', profile.uid);
    await setDoc(
      ref,
      {
        uid: profile.uid,
        email: profile.email,
        fullName: profile.name,
        area: profile.areaName,
        mobile: profile.mobileNumber,
        authProvider: profile.provider ?? 'google',
        appNamespace: 'coa_prep',
        quizScores,
        ...(extra?.unitStats ? { unitStats: extra.unitStats } : {}),
        topMistakes,
        currentStreak: extra?.streak?.current ?? 0,
        bestStreak: extra?.streak?.best ?? 0,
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
  unlockedModules?: UnlockedModules;
  completedTheorySubtopics?: string[];
} | null> {
  if (!uid) return null;

  const mapBackendScores = (raw: Record<string, unknown>): Record<string, QuizScoreRecord> => {
    const out: Record<string, QuizScoreRecord> = {};
    for (const [qid, v] of Object.entries(raw || {})) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Record<string, unknown>;
      const score = Number(r.bestScore ?? r.score ?? 0);
      out[qid] = {
        score,
        latestScore: Number(r.latestScore ?? score),
        maxMarks: Number(r.maxMarks ?? 0),
        attempts: Number(r.attempts ?? 1),
        lastMode: (r.lastMode as QuizScoreRecord['lastMode']) ?? 'practice',
        lastAt: String(r.lastAttemptedAt ?? r.lastAt ?? new Date().toISOString()),
      };
    }
    return out;
  };

  try {
    const idToken = await getCurrentFirebaseIdToken();
    if (idToken) {
      const resp = await fetch(`${COA_API_BASE}/api/coa/student/me`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (resp.ok) {
        const json = (await resp.json()) as { student?: Record<string, unknown> };
        const st = json.student;
        if (st) {
          const um = (st.unlockedModules && typeof st.unlockedModules === 'object'
            ? st.unlockedModules
            : {}) as Record<string, unknown>;
          return {
            profile: {
              name: typeof st.fullName === 'string' ? st.fullName : '',
              areaName: typeof st.area === 'string' ? st.area : '',
              mobileNumber: typeof st.mobile === 'string' ? st.mobile : '',
            },
            bestScores: mapBackendScores(
              ((st.quizScores ?? st.bestScores) as Record<string, unknown>) ?? {},
            ),
            unlockedModules: (() => {
              const isAll = Boolean(um.complete_pass);
              const prac = Boolean(um.practical || isAll);
              const theo = Boolean(um.theory || um.theory_quiz_combo || isAll);
              const qz = Boolean(um.quiz || um.theory_quiz_combo || isAll);
              return {
                practical: prac,
                theory: theo,
                quiz: qz,
                theory_quiz_combo: Boolean(um.theory_quiz_combo || (theo && qz)),
                complete_pass: Boolean(isAll || (prac && theo && qz)),
              };
            })(),
            completedTheorySubtopics: Array.isArray(st.completedTheorySubtopics)
              ? (st.completedTheorySubtopics as string[])
              : [],
          };
        }
      }
      if (resp.status === 404) return null;
    }
  } catch {
    // Fall back to direct Firestore read below
  }

  try {
    const { db: firestore } = ensureFirebase();
    const snap = await getDoc(doc(firestore, 'coa_students', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      profile: {
        name: typeof data.fullName === 'string' ? data.fullName : typeof data.name === 'string' ? data.name : '',
        areaName: typeof data.area === 'string' ? data.area : typeof data.areaName === 'string' ? data.areaName : '',
        mobileNumber: typeof data.mobile === 'string' ? data.mobile : typeof data.mobileNumber === 'string' ? data.mobileNumber : '',
      },
      bestScores: mapBackendScores(
        ((data.quizScores ?? data.bestScores) as Record<string, unknown>) ?? {},
      ),
    };
  } catch {
    return null;
  }
}
