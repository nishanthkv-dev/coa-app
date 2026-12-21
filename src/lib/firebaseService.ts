/**
 * Reused Google Authentication & Cloud Sync service for COA Prep
 * Mirrors the Typing Thalaiva Firebase project (`typingthalaiva`) while storing
 * ALL COA records in a completely separate Firestore collection (`coa_students`)
 * so it NEVER collides with typing app student collections.
 */
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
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
  const { auth: fbAuth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(fbAuth, provider);
  const user = cred.user;

  // Attempt optional backend verification handshake (non-blocking if offline or route not mounted)
  try {
    const idToken = await user.getIdToken();
    await fetch(`${COA_API_BASE}/api/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ app: 'coa_prep' }),
    }).catch(() => undefined);
  } catch {
    // Graceful offline fallback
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
    // Strip verbose answer maps to keep Firestore docs compact & fast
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
    return false;
  }
}

export async function pullCoaCloudData(uid: string): Promise<{
  profile?: Partial<StudentProfile>;
  bestScores?: Record<string, QuizScoreRecord>;
} | null> {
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
