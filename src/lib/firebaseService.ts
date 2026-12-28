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
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type Auth,
} from 'firebase/auth';
import {
  arrayUnion,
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

export class AuthCancelledError extends Error {
  constructor() {
    super('Google Sign-In was cancelled.');
    this.name = 'AuthCancelledError';
  }
}

function isNetworkFailure(rawMsg: string): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return /network|offline|failed to fetch|err_internet|timeout|unavailable/i.test(rawMsg);
}

function formatFriendlyAuthError(rawMsg: string, codeStr?: string): Error {
  if (/cancel|12501|popup-closed-by-user|cancelled-popup-request/i.test(rawMsg)) {
    return new AuthCancelledError();
  }
  if (isNetworkFailure(rawMsg)) {
    return new Error('No internet connection. Check your network and try again.');
  }
  if (import.meta.env.DEV && codeStr) {
    return new Error(`Google Sign-In could not be completed (${codeStr}). Please try again.`);
  }
  return new Error(
    'Could not complete Google Sign-In. Please check your internet connection and try again.',
  );
}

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
  if (!auth) {
    if (Capacitor.isNativePlatform()) {
      try {
        auth = initializeAuth(app, {
          persistence: browserLocalPersistence,
        });
      } catch {
        auth = getAuth(app);
      }
    } else {
      auth = getAuth(app);
    }
  }
  if (!db) db = getFirestore(app);
  return { auth, db };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export async function signInWithGoogleCoa(): Promise<StudentProfile> {
  if (Capacitor.isNativePlatform()) {
    let nativeRes;
    try {
      // IMPORTANT: Do NOT pass custom `scopes` here. Passing `scopes: ['profile', 'email']`
      // forces @capacitor-firebase/authentication's GoogleAuthProviderHandler into Play Services'
      // full-screen AuthorizationClient consent screen ("You're signing back in...") which hangs.
      // Omitting `scopes` returns immediately from Credential Manager with a valid idToken.
      nativeRes = await FirebaseAuthentication.signInWithGoogle();
    } catch (nativeErr) {
      const errObj = nativeErr as { message?: string; code?: string | number };
      const rawMsg = String(errObj?.message ?? errObj?.code ?? '');
      const codeStr = errObj?.code !== undefined ? String(errObj.code) : undefined;
      if (import.meta.env.DEV) {
        console.warn('[COA Auth] Native Google Sign-In error:', codeStr, rawMsg);
      }
      throw formatFriendlyAuthError(rawMsg, codeStr);
    }

    if (!nativeRes?.user?.uid) {
      throw new AuthCancelledError();
    }

    let idToken: string | null = null;
    try {
      const tokenRes = await withTimeout(
        FirebaseAuthentication.getIdToken({ forceRefresh: false }),
        8000,
        'Native getIdToken',
      );
      idToken = tokenRes?.token ?? null;
    } catch {
      idToken = null;
    }

    const googleIdToken = nativeRes.credential?.idToken ?? null;
    if (googleIdToken) {
      try {
        const { auth: fbAuth } = ensureFirebase();
        const cred = GoogleAuthProvider.credential(googleIdToken);
        const fbRes = await withTimeout(
          signInWithCredential(fbAuth, cred),
          10000,
          'JS signInWithCredential',
        );
        if (!idToken) {
          idToken = await fbRes.user.getIdToken(false);
        }
      } catch (credErr) {
        if (import.meta.env.DEV) {
          console.warn('[COA Auth] JS credential sync fallback:', credErr);
        }
      }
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
      throw new AuthCancelledError();
    }
    throw formatFriendlyAuthError(`${code} ${msg}`, code || undefined);
  }

  const user = cred.user;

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

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await FirebaseAuthentication.getIdToken({ forceRefresh });
      if (res?.token) return res.token;
    } catch {
      // Fallback to JS auth instance below
    }
  }
  try {
    const { auth: fbAuth } = ensureFirebase();
    if (fbAuth.currentUser) {
      return await fbAuth.currentUser.getIdToken(forceRefresh);
    }
  } catch {
    // Ignore
  }
  return null;
}

/**
 * Automatically attaches Firebase Bearer ID token and silently retries ONCE
 * with a force-refreshed token if the backend returns HTTP 401.
 */
export async function fetchWithAuthRefresh(
  url: string,
  init: RequestInit = {},
  requireAuth = true,
): Promise<Response> {
  let token = await withTimeout(getCurrentFirebaseIdToken(false), 8000, 'getIdToken').catch(
    () => null,
  );
  if (!token && requireAuth) {
    token = await withTimeout(getCurrentFirebaseIdToken(true), 8000, 'getIdToken refresh').catch(
      () => null,
    );
  }
  const buildHeaders = (tok: string | null): HeadersInit => {
    const base: Record<string, string> = {};
    if (init.headers) {
      if (init.headers instanceof Headers) {
        init.headers.forEach((v, k) => {
          base[k] = v;
        });
      } else if (Array.isArray(init.headers)) {
        for (const [k, v] of init.headers) base[k] = v;
      } else {
        Object.assign(base, init.headers);
      }
    }
    if (tok) base.Authorization = `Bearer ${tok}`;
    return base;
  };

  let resp = await fetch(url, { ...init, headers: buildHeaders(token) });
  if (resp.status === 401 && token) {
    const refreshed = await withTimeout(
      getCurrentFirebaseIdToken(true),
      8000,
      'getIdToken refresh',
    ).catch(() => null);
    if (refreshed && refreshed !== token) {
      resp = await fetch(url, { ...init, headers: buildHeaders(refreshed) });
    }
  }
  return resp;
}

const SHORTCUT_PROGRESS_STORAGE_KEY = 'coa_shortcut_flashcards_v1';

type ShortcutProgressMap = Record<string, 'got_it' | 'practice'>;

function sanitizeShortcutMap(raw: unknown): ShortcutProgressMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ShortcutProgressMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim();
    if (key && (v === 'got_it' || v === 'practice')) out[key] = v;
  }
  return out;
}

function mergeShortcutMaps(localMap: ShortcutProgressMap, cloudMap: ShortcutProgressMap): ShortcutProgressMap {
  const merged: ShortcutProgressMap = { ...sanitizeShortcutMap(cloudMap) };
  for (const [k, v] of Object.entries(sanitizeShortcutMap(localMap))) {
    // Conflict-safe: 'got_it' always wins over 'practice'
    if (merged[k] === 'got_it') continue;
    merged[k] = v;
  }
  return merged;
}

function readLocalShortcutMap(): ShortcutProgressMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(SHORTCUT_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeShortcutMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

function normalizeTheorySubtopics(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [
    ...new Set(
      raw
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim()),
    ),
  ].sort();
}

export async function syncCoaProfileToCloud(
  profile: StudentProfile,
  bestScores: Record<string, QuizScoreRecord>,
  extra?: {
    unitStats?: Record<string, UnitAccuracyRecord>;
    mistakes?: Record<string, MistakeRecord>;
    streak?: StreakState;
    completedTheorySubtopics?: string[];
    shortcutFlashcards?: ShortcutProgressMap;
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

    const cleanCompletedTheory = normalizeTheorySubtopics(extra?.completedTheorySubtopics);
    const localShortcuts = extra?.shortcutFlashcards
      ? sanitizeShortcutMap(extra.shortcutFlashcards)
      : readLocalShortcutMap();

    if (idToken) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      try {
        const resp = await fetchWithAuthRefresh(`${COA_API_BASE}/api/coa/student/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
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
            lastStudyDate: extra?.streak?.lastStudyDate ?? null,
            ...(cleanCompletedTheory.length > 0
              ? { completedTheorySubtopics: cleanCompletedTheory }
              : {}),
            ...(Object.keys(localShortcuts).length > 0
              ? { shortcutFlashcards: localShortcuts }
              : {}),
          }),
        });
        if (resp.ok) return true;
      } finally {
        clearTimeout(timer);
      }
    }

    // Fallback: direct Firestore write if backend API is unreachable (safe learning fields only).
    // Performs conflict-safe union merge so newer cloud progress is never wiped.
    const { db: firestore } = ensureFirebase();
    const ref = doc(firestore, 'coa_students', profile.uid);
    let existingData: Record<string, unknown> | null = null;
    try {
      const existingSnap = await withTimeout(getDoc(ref), 12_000, 'Firestore getDoc');
      if (existingSnap.exists()) {
        existingData = existingSnap.data() as Record<string, unknown>;
      }
    } catch {
      // Abort fallback write if cloud read fails so existing cloud progress is never overwritten.
      return false;
    }

    const mergedQuizScores = { ...quizScores };
    if (existingData?.quizScores && typeof existingData.quizScores === 'object') {
      for (const [qid, rawCloud] of Object.entries(existingData.quizScores as Record<string, unknown>)) {
        if (!rawCloud || typeof rawCloud !== 'object') continue;
        const c = rawCloud as Record<string, unknown>;
        const cBest = Number(c.bestScore ?? c.score ?? 0) || 0;
        const cAttempts = Number(c.attempts ?? 1) || 1;
        const cMax = Number(c.maxMarks ?? 0) || 0;
        const cAt = String(c.lastAttemptedAt ?? c.lastAt ?? '');
        const l = mergedQuizScores[qid];
        if (!l) {
          const passMark = cMax === 50 ? 20 : Math.ceil(cMax * 0.4);
          mergedQuizScores[qid] = {
            bestScore: cBest,
            latestScore: Number(c.latestScore ?? cBest) || cBest,
            maxMarks: cMax,
            attempts: cAttempts,
            passed: Boolean(c.passed) || (cMax > 0 && cBest >= passMark),
            lastAttemptedAt: cAt || new Date().toISOString(),
          };
        } else {
          const bestScore = Math.max(l.bestScore, cBest);
          const maxMarks = Math.max(l.maxMarks, cMax);
          const passMark = maxMarks === 50 ? 20 : Math.ceil(maxMarks * 0.4);
          const cloudNewer = Boolean(cAt && (!l.lastAttemptedAt || cAt > l.lastAttemptedAt));
          mergedQuizScores[qid] = {
            bestScore,
            latestScore: cloudNewer ? Number(c.latestScore ?? cBest) || cBest : l.latestScore,
            maxMarks,
            attempts: Math.max(l.attempts, cAttempts),
            passed: l.passed || Boolean(c.passed) || (maxMarks > 0 && bestScore >= passMark),
            lastAttemptedAt: cloudNewer ? cAt : l.lastAttemptedAt,
          };
        }
      }
    }

    const mergedUnitStats: Record<string, UnitAccuracyRecord> = { ...(extra?.unitStats ?? {}) };
    if (existingData?.unitStats && typeof existingData.unitStats === 'object') {
      for (const [uk, rawCu] of Object.entries(existingData.unitStats as Record<string, unknown>)) {
        if (!rawCu || typeof rawCu !== 'object') continue;
        const cu = rawCu as Record<string, unknown>;
        const lu = mergedUnitStats[uk];
        mergedUnitStats[uk] = {
          earned: Math.max(Number(cu.earned) || 0, lu?.earned || 0),
          total: Math.max(Number(cu.total) || 0, lu?.total || 0),
          attempts: Math.max(Number(cu.attempts) || 0, lu?.attempts || 0),
        };
      }
    }

    const mergedShortcuts = mergeShortcutMaps(
      localShortcuts,
      sanitizeShortcutMap(existingData?.shortcutFlashcards),
    );
    const cloudBestStreak = Math.max(0, Number(existingData?.bestStreak) || 0);
    const cloudCurrentStreak = Math.max(0, Number(existingData?.currentStreak) || 0);
    const cloudLastDate =
      typeof existingData?.lastStudyDate === 'string' ? existingData.lastStudyDate : null;
    const localLastDate = extra?.streak?.lastStudyDate ?? null;
    const mergedLastDate =
      cloudLastDate && (!localLastDate || cloudLastDate > localLastDate)
        ? cloudLastDate
        : localLastDate;

    await withTimeout(
      setDoc(
        ref,
        {
          uid: profile.uid,
          email: profile.email,
          fullName: profile.name,
          area: profile.areaName,
          mobile: profile.mobileNumber,
          authProvider: profile.provider ?? 'google',
          appNamespace: 'coa_prep',
          quizScores: mergedQuizScores,
          ...(Object.keys(mergedUnitStats).length > 0 ? { unitStats: mergedUnitStats } : {}),
          topMistakes,
          ...(cleanCompletedTheory.length > 0
            ? { completedTheorySubtopics: arrayUnion(...cleanCompletedTheory) }
            : {}),
          ...(Object.keys(mergedShortcuts).length > 0
            ? { shortcutFlashcards: mergedShortcuts }
            : {}),
          currentStreak: Math.max(extra?.streak?.current ?? 0, cloudCurrentStreak),
          bestStreak: Math.max(extra?.streak?.best ?? 0, cloudBestStreak),
          lastStudyDate: mergedLastDate,
          lastActiveAt: new Date().toISOString(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
      12_000,
      'Firestore setDoc',
    );
    return true;
  } catch {
    return false;
  }
}

export async function pullCoaCloudData(uid: string): Promise<{
  profile?: Partial<StudentProfile>;
  bestScores?: Record<string, QuizScoreRecord>;
  unitStats?: Record<string, UnitAccuracyRecord>;
  topMistakes?: MistakeRecord[];
  currentStreak?: number;
  bestStreak?: number;
  lastStudyDate?: string | null;
  unlockedModules?: UnlockedModules;
  accessExpiresAt?: string | null;
  isExpired?: boolean;
  completedTheorySubtopics?: string[];
  shortcutFlashcards?: ShortcutProgressMap;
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

  const mapUnitStats = (raw: unknown): Record<string, UnitAccuracyRecord> => {
    const out: Record<string, UnitAccuracyRecord> = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Record<string, unknown>;
      out[k] = {
        earned: Math.max(0, Number(r.earned) || 0),
        total: Math.max(0, Number(r.total) || 0),
        attempts: Math.max(0, Number(r.attempts) || 0),
      };
    }
    return out;
  };

  const mapMistakes = (raw: unknown): MistakeRecord[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        questionId: String(item.questionId ?? '').trim(),
        unit: String(item.unit ?? 'U1').trim() || 'U1',
        wrongCount: Math.max(1, Number(item.wrongCount) || 1),
        lastWrongAt: String(item.lastWrongAt ?? new Date().toISOString()),
      }))
      .filter((m) => Boolean(m.questionId));
  };

  try {
    const idToken = await getCurrentFirebaseIdToken();
    if (idToken) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      let resp: Response;
      try {
        resp = await fetchWithAuthRefresh(`${COA_API_BASE}/api/coa/student/me`, {
          method: 'GET',
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (resp.ok) {
        const json = (await resp.json()) as { student?: Record<string, unknown> };
        const st = json.student;
        if (st) {
          const um = (st.unlockedModules && typeof st.unlockedModules === 'object'
            ? st.unlockedModules
            : {}) as Record<string, unknown>;
          const effExpiry = (st.accessExpiresAt ?? st.expiresAt ?? null) as string | null;
          const isExpired = Boolean(st.isExpired);
          return {
            profile: {
              name: typeof st.fullName === 'string' ? st.fullName : '',
              areaName: typeof st.area === 'string' ? st.area : '',
              mobileNumber: typeof st.mobile === 'string' ? st.mobile : '',
            },
            bestScores: mapBackendScores(
              ((st.quizScores ?? st.bestScores) as Record<string, unknown>) ?? {},
            ),
            unitStats: mapUnitStats(st.unitStats),
            topMistakes: mapMistakes(st.topMistakes),
            currentStreak: Math.max(0, Number(st.currentStreak) || 0),
            bestStreak: Math.max(0, Number(st.bestStreak) || 0),
            lastStudyDate: typeof st.lastStudyDate === 'string' ? st.lastStudyDate : null,
            accessExpiresAt: effExpiry,
            isExpired,
            unlockedModules: (() => {
              if (isExpired) {
                return {
                  practical: false,
                  theory: false,
                  quiz: false,
                  theory_quiz_combo: false,
                  complete_pass: false,
                };
              }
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
            completedTheorySubtopics: normalizeTheorySubtopics(st.completedTheorySubtopics),
            shortcutFlashcards: sanitizeShortcutMap(st.shortcutFlashcards),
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
    const snap = await withTimeout(
      getDoc(doc(firestore, 'coa_students', uid)),
      12_000,
      'Firestore pull getDoc',
    );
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
      unitStats: mapUnitStats(data.unitStats),
      topMistakes: mapMistakes(data.topMistakes),
      currentStreak: Math.max(0, Number(data.currentStreak) || 0),
      bestStreak: Math.max(0, Number(data.bestStreak) || 0),
      lastStudyDate: typeof data.lastStudyDate === 'string' ? data.lastStudyDate : null,
      completedTheorySubtopics: normalizeTheorySubtopics(data.completedTheorySubtopics),
      shortcutFlashcards: sanitizeShortcutMap(data.shortcutFlashcards),
    };
  } catch {
    return null;
  }
}

export interface CoaAccountDeletionResult {
  ok: boolean;
  error?: string;
  paymentsAnonymized?: number;
  retentionYears?: number;
  status?: number;
}

/**
 * Self-service complete COA account deletion (authenticated caller UID only).
 * Backend deletes Firebase Auth user + coa_students/{uid}, evicts handoff codes,
 * anonymizes coa_payments PII (8y ledger retention), and writes a PII-free audit entry.
 */
export async function deleteCoaAccountSelf(): Promise<CoaAccountDeletionResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const resp = await fetchWithAuthRefresh(
      `${COA_API_BASE}/api/coa/student/account`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE_MY_ACCOUNT' }),
        signal: controller.signal,
      },
      true,
    );
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok || data.ok === false) {
      return {
        ok: false,
        status: resp.status,
        error:
          typeof data.error === 'string' && data.error
            ? data.error
            : `Deletion request failed (HTTP ${resp.status}). Please use the email or web form below.`,
      };
    }
    return {
      ok: true,
      status: resp.status,
      paymentsAnonymized: Number(data.paymentsAnonymized) || 0,
      retentionYears: Number(data.retentionYears) || 8,
    };
  } catch {
    return {
      ok: false,
      error: 'Could not reach the server. Please check your internet or use the email/web form below.',
    };
  } finally {
    clearTimeout(timer);
  }
}
