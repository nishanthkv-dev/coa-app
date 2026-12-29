import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Loader2, AlertCircle, CheckCircle2, Clock, Search, X } from 'lucide-react';
import type {
  AppTab,
  BankManifest,
  CoaModuleKey,
  NotificationPreference,
  PdfViewerKind,
  QuestionItem,
  QuizAttempt,
  QuizEntry,
  StoredProgress,
  StudentProfile,
  UnlockedModules,
} from './types/coa';
import { loadManifest, loadQuestionsByIds, loadQuizQuestions } from './lib/bankLoader';
import {
  addStudySeconds,
  clearAllQuizDrafts,
  mergeCloudProgress,
  mergeCloudScores,
  readProgress,
  recordAttempt,
  saveDailyGoalTarget,
  saveLastTheorySubtopic,
  saveNotificationPref,
  savePdfPage,
  savePendingPayment,
  saveProfile,
  saveUnlockedBadges,
  saveUnlockedModules,
  toggleBookmark,
  toggleTheoryCompleted,
} from './lib/storage';
import { evaluateAchievements } from './lib/engagementEngine';
import {
  getCurrentFirebaseIdToken,
  pullCoaCloudData,
  syncCoaProfileToCloud,
} from './lib/firebaseService';
import {
  cancelAllDailyStudyNotifications,
  getNotificationPermissionState,
  hasPromptedNotificationPermission,
  markNotificationPermissionPrompted,
  registerNotificationTapListener,
  syncDailyStudyNotification,
} from './lib/notificationService';
import { NotificationPrimerModal } from './components/NotificationPrimerModal';
import {
  PLAY_STORE_READER_MODE,
  checkCoaPaymentStatus,
  fetchLiveCoaPricing,
  getCachedCoaPricing,
  getEffectiveComboPrice,
  getEffectiveCompletePassPrice,
  getSafeHttpsRedirectUrl,
  initiateCoaPhonePeCheckout,
  isPdfUnlocked,
  isQuizUnlocked,
  isTheoryUnlocked,
} from './lib/phonepeService';
import { BottomNav } from './components/BottomNav';
import { HomeDashboard } from './components/HomeDashboard';
import { QuizzesTab, type QuizSection } from './components/QuizzesTab';
import { QuizEngine } from './components/QuizEngine';
import { PaywallCard } from './components/PaywallCard';
import { UserAvatar } from './components/UserAvatar';
import { VisualLightboxModal } from './components/VisualLightboxModal';
import type { TheoryBookVisual } from './lib/theoryBookVisuals';
import type { GlossaryTerm } from './lib/bilingualGlossary';

const ORDERED_SUBTOPIC_IDS = [
  'U1-ST1', 'U1-ST2', 'U1-ST3', 'U1-ST4',
  'U2-ST1', 'U2-ST2', 'U2-ST3', 'U2-ST4', 'U2-ST5',
  'U3-ST1', 'U3-ST2', 'U3-ST3', 'U3-ST4', 'U3-ST5',
  'U4-ST1', 'U4-ST2', 'U4-ST3', 'U4-ST4', 'U4-ST5',
  'U5-ST1', 'U5-ST2', 'U5-ST3', 'U5-ST4',
  'U6-ST1', 'U6-ST2', 'U6-ST3', 'U6-ST4',
  'U7-ST1', 'U7-ST2', 'U7-ST3', 'U7-ST4',
] as const;

// Offline-safe local code splitting (isolates pdfjs-dist, heavy modals & secondary tabs out of cold launch)
const TheoryNotesTab = lazy(() =>
  import('./components/TheoryNotesTab').then((m) => ({ default: m.TheoryNotesTab })),
);
const MyCoursesTab = lazy(() =>
  import('./components/MyCoursesTab').then((m) => ({ default: m.MyCoursesTab })),
);
const PerformanceTab = lazy(() =>
  import('./components/PerformanceTab').then((m) => ({ default: m.PerformanceTab })),
);
const PdfReaderTab = lazy(() =>
  import('./components/PdfReaderTab').then((m) => ({ default: m.PdfReaderTab })),
);
const ProfileTab = lazy(() =>
  import('./components/ProfileTab').then((m) => ({ default: m.ProfileTab })),
);
const CbtExamSimulator = lazy(() =>
  import('./components/CbtExamSimulator').then((m) => ({ default: m.CbtExamSimulator })),
);
const GlobalSearchModal = lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal })),
);
const ShortcutFlashcardsModal = lazy(() =>
  import('./components/ShortcutFlashcardsModal').then((m) => ({ default: m.ShortcutFlashcardsModal })),
);

const TabLoadingFallback: React.FC = () => (
  <div className="space-y-3 px-4 pb-8 pt-4" role="status" aria-label="Loading screen">
    <div className="h-24 animate-pulse rounded-3xl bg-slate-200/80" />
    <div className="grid grid-cols-2 gap-3">
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
    <div className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />
    <span className="sr-only">Loading…</span>
  </div>
);

const ModalLoadingFallback: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <div
    className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
    role="status"
    aria-label={label}
  >
    <div className="flex items-center gap-2.5 rounded-2xl bg-white px-5 py-3.5 text-xs font-extrabold text-[#05166E] shadow-xl">
      <Loader2 className="h-4 w-4 animate-spin text-[#05166E]" />
      <span>{label}</span>
    </div>
  </div>
);

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<BankManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activePdf, setActivePdf] = useState<PdfViewerKind | null>(null);
  const [selectedTheoryId, setSelectedTheoryId] = useState<string | null>(null);
  const [initialQuizSection, setInitialQuizSection] = useState<QuizSection | null>(null);
  const [progress, setProgress] = useState<StoredProgress>(() => readProgress());
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [quizPaywallOpen, setQuizPaywallOpen] = useState(false);
  const [notifPrimerOpen, setNotifPrimerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [shortcutsInitialCardId, setShortcutsInitialCardId] = useState<string | null>(null);
  const [searchVisual, setSearchVisual] = useState<{
    visual: TheoryBookVisual;
    subtopicId: string;
  } | null>(null);
  const [initialGlossaryTermId, setInitialGlossaryTermId] = useState<string | null>(null);
  const [cbtOpen, setCbtOpen] = useState(false);
  const [cbtInitialMock, setCbtInitialMock] = useState<number | null>(null);
  const [milestoneToast, setMilestoneToast] = useState<string | null>(null);
  const [paymentBusyKey, setPaymentBusyKey] = useState<CoaModuleKey | null>(null);
  const paymentInFlightRef = useRef(false);
  const launchUrlCheckedRef = useRef(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentMessageKind, setPaymentMessageKind] = useState<'success' | 'info'>('info');

  const [activeQuiz, setActiveQuiz] = useState<{
    entry: QuizEntry;
    questions: QuestionItem[];
    openReview: boolean;
  } | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const childBackHandlerRef = useRef<(() => boolean) | null>(null);
  const uidRef = useRef<string | undefined>(progress.profile?.uid);
  const pendingBuyModuleRef = useRef<CoaModuleKey | null>(null);
  const milestoneTimerRef = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const registerBackHandler = useCallback((fn: () => boolean) => {
    childBackHandlerRef.current = fn;
    return () => {
      if (childBackHandlerRef.current === fn) {
        childBackHandlerRef.current = null;
      }
    };
  }, []);
  useEffect(() => {
    uidRef.current = progress.profile?.uid;
  }, [progress.profile?.uid]);

  const navigateTab = (tab: AppTab) => {
    childBackHandlerRef.current = null;
    setActivePdf(null);
    if (tab !== 'courses') {
      setPaymentError(null);
    }
    if (tab === 'theory' && activeTab === 'theory') {
      setSelectedTheoryId(null);
    }
    setActiveTab(tab);
  };

  // Always start at the top when switching tabs or opening a Theory note
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab, selectedTheoryId, activePdf]);

  // Status bar setup matching #05166E deep royal navy
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
      void StatusBar.setBackgroundColor({ color: '#05166E' }).catch(() => undefined);
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    }
  }, []);

  // Intelligent local notifications: register tap deep links & reschedule silently ONLY if already granted.
  // NEVER ambush students with the OS permission popup on cold launch — show NotificationPrimerModal after first learning win!
  useEffect(() => {
    const cleanupTap = registerNotificationTapListener((tab, subtopicId, route) => {
      childBackHandlerRef.current = null;
      setPaymentError(null);
      setActiveQuiz(null);
      setActivePdf(null);
      setCbtOpen(false);
      setCbtInitialMock(null);
      setShortcutsOpen(false);
      setShortcutsInitialCardId(null);
      setSearchOpen(false);
      setSearchVisual(null);
      setQuizPaywallOpen(false);
      setNotifPrimerOpen(false);
      setExitModalOpen(false);
      if (route === 'shortcuts') {
        setActiveTab('home');
        setShortcutsOpen(true);
        return;
      }
      if (route === 'cbt') {
        setActiveTab('home');
        setCbtOpen(true);
        return;
      }
      if (tab === 'theory') {
        const validSubtopic =
          subtopicId &&
          ORDERED_SUBTOPIC_IDS.includes(subtopicId as (typeof ORDERED_SUBTOPIC_IDS)[number])
            ? subtopicId
            : null;
        setSelectedTheoryId(validSubtopic);
      }
      setActiveTab(tab);
    });
    const timer = window.setTimeout(() => {
      void syncDailyStudyNotification(readProgress(), { requestPermission: false });
    }, 1500);
    return () => {
      window.clearTimeout(timer);
      cleanupTap();
    };
  }, []);

  const maybePromptNotificationPrimer = () => {
    if (!Capacitor.isNativePlatform()) return;
    if (hasPromptedNotificationPermission()) return;
    if (!progress.notificationPref.enabled) return;
    void getNotificationPermissionState().then((st) => {
      if (st === 'prompt') setNotifPrimerOpen(true);
    });
  };

  const checkNewMilestones = (updated: StoredProgress) => {
    if (!manifest) return;
    const prevSet = new Set(updated.unlockedBadges || []);
    const earned = evaluateAchievements(manifest, updated).filter((a) => a.unlocked);
    const fresh = earned.filter((a) => !prevSet.has(a.id));
    if (fresh.length > 0) {
      setProgress(saveUnlockedBadges(earned.map((a) => a.id)));
      setMilestoneToast(`${fresh[0].icon} Milestone unlocked: ${fresh[0].title}`);
      if (milestoneTimerRef.current !== null) {
        window.clearTimeout(milestoneTimerRef.current);
      }
      milestoneTimerRef.current = window.setTimeout(() => {
        milestoneTimerRef.current = null;
        setMilestoneToast(null);
      }, 3600);
    }
  };

  useEffect(() => {
    return () => {
      if (milestoneTimerRef.current !== null) {
        window.clearTimeout(milestoneTimerRef.current);
      }
    };
  }, []);

  // Track study time while reading PDFs (every 15s)
  useEffect(() => {
    if (!activePdf) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setProgress(addStudySeconds(15));
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, [activePdf]);

  // Android Hardware Back Button handler — peels back exactly 1 screen/modal at a time
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const subPromise = CapApp.addListener('backButton', () => {
      if (exitModalOpen) {
        setExitModalOpen(false);
        return;
      }
      if (notifPrimerOpen) {
        markNotificationPermissionPrompted();
        setNotifPrimerOpen(false);
        return;
      }
      if (quizPaywallOpen) {
        setQuizPaywallOpen(false);
        return;
      }
      if (searchVisual) {
        setSearchVisual(null);
        return;
      }
      if (shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }
      if (searchOpen) {
        setSearchOpen(false);
        return;
      }
      if (cbtOpen && childBackHandlerRef.current) {
        if (childBackHandlerRef.current()) return;
      }
      if (activeQuiz && childBackHandlerRef.current) {
        if (childBackHandlerRef.current()) return;
      }
      if (activePdf) {
        if (childBackHandlerRef.current && childBackHandlerRef.current()) return;
        childBackHandlerRef.current = null;
        setActivePdf(null);
        return;
      }
      if (activeTab === 'theory') {
        if (childBackHandlerRef.current && childBackHandlerRef.current()) return;
        if (selectedTheoryId) {
          setSelectedTheoryId(null);
          return;
        }
      }
      if ((activeTab === 'quizzes' || activeTab === 'performance' || activeTab === 'profile') && childBackHandlerRef.current) {
        if (childBackHandlerRef.current()) return;
      }
      if (activeTab !== 'home') {
        childBackHandlerRef.current = null;
        setActiveTab('home');
        return;
      }
      setExitModalOpen(true);
    });
    return () => {
      void subPromise.then((h) => h.remove()).catch(() => undefined);
    };
  }, [activeTab, activeQuiz, cbtOpen, activePdf, selectedTheoryId, exitModalOpen, notifPrimerOpen, quizPaywallOpen, searchVisual, shortcutsOpen, searchOpen]);

  useEffect(() => {
    loadManifest()
      .then((m) => setManifest(m))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load study content.'));
  }, []);

  const verifyPendingPayment = async (
    quiet = false,
    overrideTxnId?: string,
    overrideModuleKey?: CoaModuleKey,
    fromDeepLink = false,
  ) => {
    if (PLAY_STORE_READER_MODE) return;
    const latest = readProgress();
    const txnId = (overrideTxnId || latest.pendingPayment?.txnId || '').trim();
    const modKey = overrideModuleKey || latest.pendingPayment?.moduleKey;
    if (!txnId || !txnId.startsWith('COA_')) {
      if (!quiet) {
        if (!overrideTxnId || !latest.pendingPayment || latest.pendingPayment.txnId === txnId) {
          setProgress(savePendingPayment(null));
        }
        setPaymentMessage(null);
        setPaymentError('Payment was not completed — no amount was deducted. You can try again anytime.');
      }
      return;
    }
    try {
      const res = await checkCoaPaymentStatus(txnId);
      const isPaidAndVerified = res.payment?.status === 'PAID' && res.verified === true;
      const isVerifiedPaid = isPaidAndVerified && res.unlocked !== false && !res.isExpired;
      if (res.unlockedModules) {
        const updated = saveUnlockedModules(
          res.unlockedModules,
          true,
          isVerifiedPaid
            ? { isExpired: false }
            : res.isExpired
              ? { isExpired: true }
              : undefined,
        );
        setProgress(updated);
        // Instant auto-switch: paying students immediately switch off Buy Course reminders
        void syncDailyStudyNotification(updated);
      }
      // Security: strictly require server verified === true, status === 'PAID', owner unlockedModules, AND not expired/un-unlocked
      if (isVerifiedPaid && Boolean(res.unlockedModules)) {
        setProgress(savePendingPayment(null));
        setQuizPaywallOpen(false);
        setPaymentError(null);
        setPaymentMessageKind('success');
        setPaymentMessage('Payment verified! Your course module is now unlocked.');
        if (fromDeepLink) {
          childBackHandlerRef.current = null;
          setCbtOpen(false);
          setCbtInitialMock(null);
          setActiveQuiz(null);
          setActivePdf(null);
        }
        if (modKey === 'complete_pass') setActiveTab('courses');
        else if (modKey === 'practical') setActiveTab('practical');
        else if (modKey === 'theory_quiz_combo') setActiveTab('theory');
        else if (modKey === 'quiz') setActiveTab('quizzes');
      } else if (isVerifiedPaid && !res.unlockedModules) {
        const authToken = latest.profile?.uid
          ? await Promise.race<string | null>([
              getCurrentFirebaseIdToken().catch(() => null),
              new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3000)),
            ])
          : null;
        if (latest.profile?.uid && !authToken) {
          if (!quiet || fromDeepLink) {
            setPaymentError(null);
            setPaymentMessageKind('info');
            setPaymentMessage(
              'Payment verified! Restoring your account to unlock your course...',
            );
          }
          return;
        }
        setProgress(savePendingPayment(null));
        setPaymentError(null);
        setPaymentMessageKind('info');
        if (!quiet || fromDeepLink) {
          setPaymentMessage(
            'Payment verified for this transaction. Sign in with the purchasing account to access unlocked courses.',
          );
        }
      } else if (isPaidAndVerified && (res.unlocked === false || res.isExpired)) {
        setProgress(savePendingPayment(null));
        setPaymentMessage(null);
        if (!quiet || fromDeepLink) {
          setPaymentError(
            res.message ||
              (res.isExpired
                ? 'This previous order has expired. Your study history is preserved — renew anytime from Courses.'
                : 'This previous payment does not unlock your current access. Please check Courses.'),
          );
        }
      } else if (res.payment?.status === 'FAILED') {
        setProgress(savePendingPayment(null));
        setPaymentMessage(null);
        if (!quiet || fromDeepLink) {
          setPaymentError(
            res.message ||
              'Payment was not completed — no amount was deducted. You can try again anytime.',
          );
        }
      } else if (res.code === 'COA_PAYMENT_NOT_FOUND' || res.code === 'INVALID_TXN_ID') {
        if (!latest.pendingPayment || latest.pendingPayment.txnId === txnId) {
          setProgress(savePendingPayment(null));
        }
        setPaymentMessage(null);
        if (!quiet || fromDeepLink) {
          setPaymentError(
            'Could not find a verified payment record for this reference — no course was unlocked.',
          );
        }
      } else if (!quiet) {
        setPaymentError(null);
        setPaymentMessageKind('info');
        setPaymentMessage(
          res.message ||
            'Payment verification is in progress. Please tap Verify Pending Payment in a moment — do not pay twice.',
        );
      }
    } catch {
      if (!quiet) {
        setPaymentMessage(null);
        setPaymentError('Unable to verify payment status right now. No course was unlocked.');
      }
    }
  };

  const handlePaymentReturnUrl = (url: string, isCancelled?: () => boolean) => {
    try {
      if (!url) return;
      const parsed = new URL(url);
      if (parsed.protocol !== 'coaprep:' || parsed.hostname !== 'payment-return') return;
      const txnId = (parsed.searchParams.get('txnId') || '').trim();
      const modParam = (parsed.searchParams.get('moduleKey') || '').trim().toLowerCase();
      const modKey =
        modParam === 'complete_pass' ||
        modParam === 'practical' ||
        modParam === 'theory_quiz_combo' ||
        modParam === 'quiz'
          ? (modParam as CoaModuleKey)
          : undefined;
      // Security: NEVER trust URL status=PAID or status=CANCELLED — always verify via backend
      void verifyPendingPayment(false, txnId || undefined, modKey, true);
      const uid = uidRef.current;
      if (uid) {
        void pullCoaCloudData(uid).then((cloud) => {
          if ((!isCancelled || !isCancelled()) && uidRef.current === uid && cloud) {
            const updated = mergeCloudProgress(cloud);
            setProgress(updated);
            void syncDailyStudyNotification(updated);
          }
        });
      }
    } catch {
      // Ignore malformed external deep link
    }
  };

  // Cold-start deep-link handler (when OS killed the app while user was in PhonePe/UPI or browser)
  useEffect(() => {
    if (PLAY_STORE_READER_MODE || !Capacitor.isNativePlatform() || launchUrlCheckedRef.current) return;
    launchUrlCheckedRef.current = true;
    void CapApp.getLaunchUrl()
      .then((launch) => {
        if (launch?.url) {
          handlePaymentReturnUrl(launch.url);
        }
      })
      .catch(() => undefined);
  }, []);

  // Auto-check pending payment, deep links (coaprep://payment-return) & cloud unlocks
  useEffect(() => {
    let cancelled = false;
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void verifyPendingPayment(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    let stateSubPromise: Promise<{ remove: () => Promise<void> }> | null = null;
    let urlSubPromise: Promise<{ remove: () => Promise<void> }> | null = null;

    if (Capacitor.isNativePlatform()) {
      stateSubPromise = CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void verifyPendingPayment(true);
        }
      });
      if (!PLAY_STORE_READER_MODE) {
        urlSubPromise = CapApp.addListener('appUrlOpen', ({ url }) => {
          handlePaymentReturnUrl(url, () => cancelled);
        });
      }
    }
    if (progress.profile?.uid) {
      void pullCoaCloudData(progress.profile.uid).then((cloud) => {
        if (!cancelled && cloud) {
          // Server is authoritative for entitlements & expiry, non-regressing merge for learning history
          const updated = mergeCloudProgress(cloud);
          setProgress(updated);
          void syncDailyStudyNotification(updated);
        }
      });
    }
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (stateSubPromise) void stateSubPromise.then((h) => h.remove()).catch(() => undefined);
      if (urlSubPromise) void urlSubPromise.then((h) => h.remove()).catch(() => undefined);
    };
  }, [progress.profile?.uid]);

  const handleBuyModule = async (moduleKey: CoaModuleKey) => {
    if (PLAY_STORE_READER_MODE) return;
    if (paymentInFlightRef.current) return;
    setPaymentError(null);
    setPaymentMessage(null);
    if (!progress.profile?.uid) {
      pendingBuyModuleRef.current = moduleKey;
      childBackHandlerRef.current = null;
      setCbtOpen(false);
      setCbtInitialMock(null);
      setActivePdf(null);
      setActiveQuiz(null);
      setQuizPaywallOpen(false);
      setActiveTab('profile');
      setPaymentError(null);
      setPaymentMessageKind('info');
      setPaymentMessage('Sign in with Google to continue unlocking your selected course.');
      return;
    }
    paymentInFlightRef.current = true;
    setPaymentBusyKey(moduleKey);
    try {
      const livePricing = getCachedCoaPricing();
      const expectedAmount =
        moduleKey === 'complete_pass'
          ? getEffectiveCompletePassPrice(progress.unlockedModules, livePricing).price
          : moduleKey === 'theory_quiz_combo'
            ? getEffectiveComboPrice(progress.unlockedModules, livePricing).price
            : livePricing.products[moduleKey]?.amount;
      const res = await initiateCoaPhonePeCheckout({
        moduleKey,
        email: progress.profile.email,
        name: progress.profile.name,
        mobile: progress.profile.mobileNumber,
        expectedAmount,
      });
      if (res.code === 'AMOUNT_MISMATCH') {
        void fetchLiveCoaPricing(true);
        setPaymentMessage(null);
        setPaymentError('Course price was just updated — please review the refreshed amount and try again.');
        return;
      }
      if (res.code === 'ALREADY_UNLOCKED' && res.unlockedModules) {
        const updated = saveUnlockedModules(res.unlockedModules, true);
        setProgress(updated);
        void syncDailyStudyNotification(updated);
        setQuizPaywallOpen(false);
        setPaymentMessageKind('success');
        setPaymentMessage('This module is already unlocked on your account!');
        return;
      }
      if (!res.ok || !res.payment?.txnId) {
        setPaymentError(res.error || 'Could not start PhonePe checkout.');
        return;
      }
      if (res.gateway?.redirectUrl) {
        const safeRedirectUrl = getSafeHttpsRedirectUrl(res.gateway.redirectUrl);
        if (!safeRedirectUrl) {
          setPaymentError('Received an invalid payment redirect URL. Please retry shortly.');
          return;
        }
        setProgress(
          savePendingPayment({
            txnId: res.payment.txnId,
            moduleKey,
            createdAt: new Date().toISOString(),
          }),
        );
        setPaymentMessageKind('info');
        setPaymentMessage('PhonePe checkout opened. Complete payment and return to unlock automatically.');
        if (Capacitor.isNativePlatform()) {
          window.open(safeRedirectUrl, '_system');
        } else {
          window.open(safeRedirectUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        setPaymentError(
          res.gateway?.error || 'PhonePe gateway did not return a checkout link. Please retry shortly.',
        );
      }
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Payment initiation failed.');
    } finally {
      paymentInFlightRef.current = false;
      setPaymentBusyKey(null);
    }
  };

  const handleUpdateUnlockedModules = (
    mods: Partial<UnlockedModules>,
    authoritative = false,
    expiryMeta?: { accessExpiresAt?: string | null; isExpired?: boolean },
  ) => {
    const updated = saveUnlockedModules(mods, authoritative, expiryMeta);
    setProgress(updated);
    void syncDailyStudyNotification(updated);
  };

  const handleUpdateNotificationPref = (pref: NotificationPreference) => {
    const updated = saveNotificationPref(pref);
    setProgress(updated);
    void syncDailyStudyNotification(updated, {
      requestPermission: pref.enabled,
      forcePrompt: pref.enabled,
    });
  };

  const handleStartQuiz = async (entry: QuizEntry, openReview = false) => {
    if (!isQuizUnlocked(entry.quiz_id, progress.unlockedModules)) {
      setPaymentError(null);
      setQuizPaywallOpen(true);
      return;
    }
    setLoadingQuiz(true);
    try {
      const qs = await loadQuizQuestions(entry);
      setActiveQuiz({ entry, questions: qs, openReview });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open quiz.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleStartWeakestUnit = async (unitNum: number) => {
    if (!manifest) return;
    const unitQuizzes = manifest.modules.units.filter((q) => q.unit === unitNum);
    const nextQuiz = unitQuizzes.find((q) => !progress.bestScores[q.quiz_id]) ?? unitQuizzes[0];
    if (nextQuiz) {
      await handleStartQuiz(nextQuiz, false);
    } else {
      setInitialQuizSection('units');
      setActiveTab('quizzes');
    }
  };

  const handleRetryMistakes = async () => {
    if (!manifest) return;
    if (!isQuizUnlocked('MISTAKE-DRILL', progress.unlockedModules)) {
      setPaymentError(null);
      setQuizPaywallOpen(true);
      return;
    }
    const ids = Object.values(progress.mistakes)
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .map((m) => m.questionId);
    if (!ids.length) return;
    setLoadingQuiz(true);
    try {
      const qs = await loadQuestionsByIds(manifest, ids);
      if (!qs.length) {
        setLoadingQuiz(false);
        return;
      }
      const totalMarks = qs.reduce((s, q) => s + q.marks, 0);
      const drillEntry: QuizEntry = {
        quiz_id: 'MISTAKE-DRILL',
        title: `Review Mistakes Drill (${qs.length} Qs)`,
        unit: null,
        quiz_type: 'subtopic',
        question_count: qs.length,
        max_marks: totalMarks,
        duration_minutes: Math.max(10, qs.length),
        question_types: {},
        difficulty: {},
        json_path: '',
      };
      setActiveQuiz({ entry: drillEntry, questions: qs, openReview: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load revision questions.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    const updated = recordAttempt(attempt);
    setProgress(updated);
    checkNewMilestones(updated);
    void syncDailyStudyNotification(updated);
    maybePromptNotificationPrimer();
    if (updated.profile?.uid) {
      void syncCoaProfileToCloud(updated.profile, updated.bestScores, {
        unitStats: updated.unitStats,
        mistakes: updated.mistakes,
        streak: updated.streak,
        completedTheorySubtopics: updated.completedTheorySubtopics,
      });
    }
  };

  const handleToggleTheoryComplete = (subtopicId: string) => {
    const updated = toggleTheoryCompleted(subtopicId);
    setProgress(updated);
    checkNewMilestones(updated);
    void syncDailyStudyNotification(updated);
    if (updated.completedTheorySubtopics.includes(subtopicId)) {
      maybePromptNotificationPrimer();
    }
    if (updated.profile?.uid) {
      void syncCoaProfileToCloud(updated.profile, updated.bestScores, {
        unitStats: updated.unitStats,
        mistakes: updated.mistakes,
        streak: updated.streak,
        completedTheorySubtopics: updated.completedTheorySubtopics,
      });
    }
  };

  const handleToggleBookmark = (questionId: string) => {
    setProgress(toggleBookmark(questionId));
  };

  const handleOpenSection = (section: QuizSection) => {
    childBackHandlerRef.current = null;
    setPaymentError(null);
    setInitialQuizSection(section);
    setActiveTab('quizzes');
  };

  const handleSaveProfile = (profile: StudentProfile | null) => {
    let updated = saveProfile(profile);
    if (!profile) {
      // Clear cached entitlements, pending payment & cancel scheduled notifications on sign-out
      updated = saveUnlockedModules(
        {
          practical: false,
          theory: false,
          quiz: false,
          theory_quiz_combo: false,
          complete_pass: false,
        },
        true,
        { accessExpiresAt: null, isExpired: false },
      );
      updated = savePendingPayment(null);
      clearAllQuizDrafts();
      pendingBuyModuleRef.current = null;
      void cancelAllDailyStudyNotifications();
    } else if (!PLAY_STORE_READER_MODE && pendingBuyModuleRef.current) {
      const targetModule = pendingBuyModuleRef.current;
      pendingBuyModuleRef.current = null;
      setPaymentMessageKind('info');
      setPaymentMessage(
        `Signed in! Tap to continue unlocking ${
          targetModule === 'complete_pass'
            ? 'All-in-One COA Pass'
            : targetModule === 'theory_quiz_combo'
              ? 'Theory + Quiz Combo'
              : targetModule === 'practical'
                ? 'Practical Book'
                : 'Quiz Pack'
        }.`,
      );
      setActiveTab('courses');
    }
    setProgress(updated);
    // Reschedule personalized Duolingo-style notifications whenever name/login changes
    void syncDailyStudyNotification(updated);
  };

  const handleMergeCloudScores = (scores: StoredProgress['bestScores']) => {
    setProgress(mergeCloudScores(scores));
  };

  const showBrandHeader =
    !activePdf && !(activeTab === 'practical' && isPdfUnlocked('practical', progress.unlockedModules));

  const handleOpenPdf = (kind: PdfViewerKind) => {
    childBackHandlerRef.current = null;
    setPaymentError(null);
    if (kind === 'theory') {
      setActiveTab('theory');
      setActivePdf('theory');
    } else {
      setActivePdf(null);
      setActiveTab('practical');
    }
  };

  return (
    <div className="app-screen-h flex w-full flex-col overflow-hidden bg-[#05166E] sm:items-center sm:justify-center sm:bg-slate-950 sm:py-4">
      <div className="app-screen-h relative flex w-full flex-col overflow-hidden bg-[#F6F8FC] shadow-2xl sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[480px] sm:rounded-[28px] sm:border sm:border-slate-800 md:max-w-[560px] lg:max-w-2xl">
        {!manifest && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#05166E] text-white">
            <img
              src="./brand/typing-thalaiva-logo.png"
              alt="Typing Thalaiva"
              className="h-14 w-14 object-contain"
            />
            <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
            <p className="text-xs font-bold">Loading COA Topper...</p>
          </div>
        )}

        {error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
              <AlertCircle className="h-7 w-7" strokeWidth={1.9} />
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">Something went wrong</h2>
            <p className="text-[13px] text-slate-600">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="tap-press mt-2 min-h-[48px] rounded-2xl bg-[#05166E] px-6 text-xs font-extrabold text-white shadow-sm"
            >
              Reload App
            </button>
          </div>
        )}

        {loadingQuiz && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-white/90 backdrop-blur-xs">
            <Loader2 className="h-6 w-6 animate-spin text-[#05166E]" />
            <span className="text-xs font-semibold text-slate-700">Opening quiz...</span>
          </div>
        )}

        {manifest && activeQuiz && (() => {
          const noteIdx = ORDERED_SUBTOPIC_IDS.indexOf(
            activeQuiz.entry.quiz_id as (typeof ORDERED_SUBTOPIC_IDS)[number],
          );
          const nextNoteId =
            noteIdx >= 0 && noteIdx < ORDERED_SUBTOPIC_IDS.length - 1
              ? ORDERED_SUBTOPIC_IDS[noteIdx + 1]
              : null;
          return (
            <QuizEngine
              entry={activeQuiz.entry}
              questions={activeQuiz.questions}
              bookmarks={progress.bookmarks}
              initialReview={activeQuiz.openReview}
              savedAnswers={progress.bestScores[activeQuiz.entry.quiz_id]?.lastAnswers}
              studentName={progress.profile?.name}
              streakDays={progress.streak.current}
              nextAction={
                nextNoteId
                  ? {
                      label: `Next: Read ${nextNoteId} Theory`,
                      onClick: () => {
                        childBackHandlerRef.current = null;
                        setActiveQuiz(null);
                        setSelectedTheoryId(nextNoteId);
                        setProgress(saveLastTheorySubtopic(nextNoteId));
                        setActiveTab('theory');
                      },
                    }
                  : undefined
              }
              onToggleBookmark={handleToggleBookmark}
              onComplete={handleCompleteQuiz}
              onExit={() => {
                childBackHandlerRef.current = null;
                setActiveQuiz(null);
              }}
              registerBackHandler={registerBackHandler}
            />
          );
        })()}

        {manifest && !activeQuiz && !cbtOpen && (
          <>
            {showBrandHeader && (
              <header className="safe-pt shrink-0 border-b border-blue-950/30 bg-[#05166E] text-white shadow-md">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <img
                      src="./brand/typing-thalaiva-logo.png"
                      alt="Typing Thalaiva"
                      className="h-9 w-9 shrink-0 rounded-xl object-contain drop-shadow-sm"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[16px] font-black leading-tight tracking-tight min-[360px]:text-[18px]">
                        COA Topper
                      </div>
                      <div className="truncate text-[11px] font-medium text-blue-100/95">
                        Typing Thalaiva
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSearchOpen(true)}
                      aria-label="Search offline study content"
                      className="tap-press flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/20 active:bg-white/20"
                    >
                      <Search className="h-5 w-5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTab('profile')}
                      aria-label="Open Student Profile"
                      className="tap-press flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full"
                    >
                      <UserAvatar
                        photoUrl={progress.profile?.photoUrl}
                        name={progress.profile?.name}
                        signedIn={Boolean(progress.profile?.email)}
                        size="md"
                        showVerifiedDot
                        activeRing={activeTab === 'profile'}
                      />
                    </button>
                  </div>
                </div>
              </header>
            )}

            {/* Global Payment Status Banner (uses Clock/Info for pending, CheckCircle2 ONLY for verified success) */}
            {(paymentError || paymentMessage) &&
              !quizPaywallOpen &&
              !(activeTab === 'courses' && !activePdf && paymentError) &&
              !(activeTab === 'theory' && selectedTheoryId && !progress.unlockedModules.theory && paymentError) && (
              <div
                className={`flex shrink-0 items-start justify-between gap-2 border-b px-4 py-2 text-xs font-semibold ${
                  paymentError
                    ? 'border-rose-200 bg-rose-50 text-rose-900'
                    : paymentMessageKind === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2">
                  {paymentError ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.9} />
                  ) : paymentMessageKind === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.9} />
                  ) : (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.9} />
                  )}
                  <span>{paymentError || paymentMessage}</span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={() => {
                    setPaymentError(null);
                    setPaymentMessage(null);
                  }}
                  className="tap-press flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg opacity-75 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            )}

            <main ref={mainRef} className="shell-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {activePdf ? (
                <div className="flex h-full flex-col">
                  <div className="safe-pt shrink-0 border-b border-slate-200 bg-[#05166E] text-white">
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          childBackHandlerRef.current = null;
                          setActivePdf(null);
                        }}
                        className="tap-press min-h-[44px] shrink-0 rounded-xl bg-white/15 px-3 text-xs font-bold text-white active:bg-white/25"
                      >
                        {activePdf === 'theory' ? '← Notes' : '← Back'}
                      </button>
                      <span className="min-w-0 flex-1 truncate text-center text-xs font-extrabold">
                        {activePdf === 'practical' ? 'COA Practical Book' : 'COA Theory Book · 304p'}
                      </span>
                      <span className="w-16 shrink-0" />
                    </div>
                  </div>
                  <div className="min-h-0 flex-1">
                    {isPdfUnlocked(activePdf, progress.unlockedModules) ? (
                      <Suspense fallback={<TabLoadingFallback />}>
                        <PdfReaderTab
                          kind={activePdf}
                          title={activePdf === 'practical' ? 'COA Practical Book' : 'COA Theory Book'}
                          pdfUrl={activePdf === 'practical' ? './pdfs/coa_practical.pdf' : './pdfs/coa_theory.pdf'}
                          dropPathHint={activePdf === 'practical' ? 'public/pdfs/coa_practical.pdf' : 'public/pdfs/coa_theory.pdf'}
                          initialPage={progress.pdfPages[activePdf]}
                          onPageChange={(p) => setProgress(savePdfPage(activePdf, p))}
                          registerBackHandler={registerBackHandler}
                        />
                      </Suspense>
                    ) : (
                      <div className="p-4 pt-5">
                        <PaywallCard
                          moduleKey={activePdf === 'practical' ? 'practical' : 'theory_quiz_combo'}
                          unlockedModules={progress.unlockedModules}
                          busyKey={paymentBusyKey}
                          error={paymentError}
                          onBuy={(k) => void handleBuyModule(k)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {activeTab === 'home' && (
                    <HomeDashboard
                      manifest={manifest}
                      progress={progress}
                      onStartQuiz={(e) => handleStartQuiz(e, false)}
                      onOpenTheorySubtopic={(subtopicId) => {
                        childBackHandlerRef.current = null;
                        setPaymentError(null);
                        setSelectedTheoryId(subtopicId);
                        setProgress(saveLastTheorySubtopic(subtopicId));
                        setActiveTab('theory');
                      }}
                      onStartWeakestUnit={handleStartWeakestUnit}
                      onRetryMistakes={handleRetryMistakes}
                      onOpenQuizzesSection={handleOpenSection}
                      onNavigateTab={navigateTab}
                      onOpenPdf={handleOpenPdf}
                      onOpenSearch={() => setSearchOpen(true)}
                      onOpenShortcuts={() => {
                        setShortcutsInitialCardId(null);
                        setShortcutsOpen(true);
                      }}
                      onOpenCbtSimulator={(mockNum) => {
                        childBackHandlerRef.current = null;
                        setPaymentError(null);
                        setCbtInitialMock(mockNum ?? null);
                        setCbtOpen(true);
                      }}
                    />
                  )}

                  {activeTab === 'quizzes' && (
                    <QuizzesTab
                      manifest={manifest}
                      progress={progress}
                      initialSection={initialQuizSection}
                      onClearInitialSection={() => setInitialQuizSection(null)}
                      onStartQuiz={handleStartQuiz}
                      onOpenTheorySubtopic={(subtopicId) => {
                        childBackHandlerRef.current = null;
                        setPaymentError(null);
                        setSelectedTheoryId(subtopicId);
                        setProgress(saveLastTheorySubtopic(subtopicId));
                        setActiveTab('theory');
                      }}
                      onRequestUnlockQuiz={() => {
                        setPaymentError(null);
                        setQuizPaywallOpen(true);
                      }}
                      onOpenCbtSimulator={(mockNum) => {
                        childBackHandlerRef.current = null;
                        setPaymentError(null);
                        setCbtInitialMock(mockNum ?? null);
                        setCbtOpen(true);
                      }}
                      registerBackHandler={registerBackHandler}
                    />
                  )}

                  {activeTab === 'practical' &&
                    (isPdfUnlocked('practical', progress.unlockedModules) ? (
                      <Suspense fallback={<TabLoadingFallback />}>
                        <PdfReaderTab
                          kind="practical"
                          title="COA Practical Book"
                          pdfUrl="./pdfs/coa_practical.pdf"
                          dropPathHint="public/pdfs/coa_practical.pdf"
                          initialPage={progress.pdfPages.practical}
                          onPageChange={(p) => setProgress(savePdfPage('practical', p))}
                          registerBackHandler={registerBackHandler}
                        />
                      </Suspense>
                    ) : (
                      <div className="p-4 pt-5">
                        <PaywallCard
                          moduleKey="practical"
                          unlockedModules={progress.unlockedModules}
                          busyKey={paymentBusyKey}
                          error={paymentError}
                          onBuy={(k) => void handleBuyModule(k)}
                        />
                      </div>
                    ))}

                  {activeTab === 'theory' && (
                    <Suspense fallback={<TabLoadingFallback />}>
                      <TheoryNotesTab
                        manifest={manifest}
                        progress={progress}
                        selectedSubtopicId={selectedTheoryId}
                        onSelectSubtopic={(id) => {
                          setSelectedTheoryId(id);
                          if (id) setProgress(saveLastTheorySubtopic(id));
                        }}
                        onToggleComplete={handleToggleTheoryComplete}
                        onOpenQuiz={(entry) => void handleStartQuiz(entry, false)}
                        onOpenFullPdf={(page?: number) => {
                          childBackHandlerRef.current = null;
                          setPaymentError(null);
                          if (typeof page === 'number' && page >= 1) {
                            setProgress(savePdfPage('theory', page));
                          }
                          setActivePdf('theory');
                        }}
                        paymentBusyKey={paymentBusyKey}
                        paymentError={paymentError}
                        onBuyModule={(k) => void handleBuyModule(k)}
                        registerBackHandler={registerBackHandler}
                        initialGlossaryTermId={initialGlossaryTermId}
                        onClearInitialGlossaryTerm={() => setInitialGlossaryTermId(null)}
                      />
                    </Suspense>
                  )}

                  {activeTab === 'courses' && (
                    <Suspense fallback={<TabLoadingFallback />}>
                      <MyCoursesTab
                        progress={progress}
                        paymentBusyKey={paymentBusyKey}
                        paymentError={paymentError}
                        paymentMessage={paymentMessage}
                        onBuyModule={(k) => void handleBuyModule(k)}
                        onVerifyPendingPayment={() => void verifyPendingPayment(false)}
                        onOpenPdf={handleOpenPdf}
                        onOpenTheoryNotes={() => {
                          setSelectedTheoryId(null);
                          setActivePdf(null);
                          setActiveTab('theory');
                        }}
                        onOpenQuizzes={() => setActiveTab('quizzes')}
                      />
                    </Suspense>
                  )}

                  {activeTab === 'performance' && (
                    <Suspense fallback={<TabLoadingFallback />}>
                      <PerformanceTab
                        manifest={manifest}
                        progress={progress}
                        onStartWeakestUnit={handleStartWeakestUnit}
                        onRetryMistakes={handleRetryMistakes}
                        onOpenTheoryTab={() => {
                          setSelectedTheoryId(null);
                          setActiveTab('theory');
                        }}
                        registerBackHandler={registerBackHandler}
                      />
                    </Suspense>
                  )}

                  {activeTab === 'profile' && (
                    <Suspense fallback={<TabLoadingFallback />}>
                      <ProfileTab
                        progress={progress}
                        onSaveProfile={handleSaveProfile}
                        onMergeCloudScores={handleMergeCloudScores}
                        onUpdateUnlockedModules={handleUpdateUnlockedModules}
                        onUpdateNotificationPref={handleUpdateNotificationPref}
                        onUpdateDailyGoal={(target) => {
                          const updated = saveDailyGoalTarget(target);
                          setProgress(updated);
                          void syncDailyStudyNotification(updated);
                        }}
                        onSignedIn={() => setPaymentError(null)}
                        registerBackHandler={registerBackHandler}
                      />
                    </Suspense>
                  )}
                </>
              )}
            </main>

            {!activePdf && <BottomNav active={activeTab} onChange={navigateTab} />}
          </>
        )}

        {/* Unlock Quiz Pack Modal (scrollable for compact 320px–360px phones) */}
        {quizPaywallOpen && manifest && (
          <div className="shell-scroll absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-[2px]">
            <div className="relative my-auto w-full max-w-md">
              <button
                type="button"
                aria-label="Close unlock dialog"
                onClick={() => setQuizPaywallOpen(false)}
                className="tap-press mb-2 ml-auto flex min-h-[44px] items-center rounded-full bg-white/95 px-4 text-xs font-extrabold text-slate-800 shadow-sm"
              >
                Close ✕
              </button>
              <PaywallCard
                moduleKey="theory_quiz_combo"
                unlockedModules={progress.unlockedModules}
                busyKey={paymentBusyKey}
                error={paymentError}
                onBuy={(k) => void handleBuyModule(k)}
                onTryFreePreview={() => {
                  setQuizPaywallOpen(false);
                  setSelectedTheoryId('U1-ST1');
                  setActiveTab('theory');
                }}
              />
            </div>
          </div>
        )}

        {/* Subtle Academic Milestone Toast */}
        {milestoneToast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-24 left-1/2 z-40 w-[90%] max-w-xs -translate-x-1/2 rounded-2xl border border-amber-300 bg-[#05166E] px-4 py-2.5 text-center text-xs font-extrabold text-amber-200 shadow-xl"
          >
            {milestoneToast}
          </div>
        )}

        {/* Global Offline Search Modal (lazy-mounted only when opened) */}
        {manifest && searchOpen && (
          <Suspense fallback={<ModalLoadingFallback label="Opening search…" />}>
            <GlobalSearchModal
              open={searchOpen}
              manifest={manifest}
              unlockedModules={progress.unlockedModules}
              onClose={() => setSearchOpen(false)}
              onOpenTheory={(subtopicId) => {
                setSelectedTheoryId(subtopicId);
                setProgress(saveLastTheorySubtopic(subtopicId));
                setActivePdf(null);
                setActiveTab('theory');
              }}
              onOpenQuiz={(entry) => void handleStartQuiz(entry, false)}
              onOpenVisual={(visual, subtopicId) => {
                if (isTheoryUnlocked(subtopicId, progress.unlockedModules)) {
                  setSearchVisual({ visual, subtopicId });
                } else {
                  setSelectedTheoryId(subtopicId);
                  setActivePdf(null);
                  setActiveTab('theory');
                }
              }}
              onOpenShortcuts={(cardId) => {
                setShortcutsInitialCardId(cardId ?? null);
                setShortcutsOpen(true);
              }}
              onOpenGlossary={(term: GlossaryTerm) => {
                setInitialGlossaryTermId(term.id);
                setSelectedTheoryId(null);
                setActivePdf(null);
                setActiveTab('theory');
              }}
            />
          </Suspense>
        )}

        {/* MS Office ↔ LibreOffice / Linux Shortcut Swipe Flashcards (lazy-mounted only when opened) */}
        {shortcutsOpen && (
          <Suspense fallback={<ModalLoadingFallback label="Opening flashcards…" />}>
            <ShortcutFlashcardsModal
              open={shortcutsOpen}
              unlockedModules={progress.unlockedModules}
              initialCardId={shortcutsInitialCardId}
              onClose={() => {
                setShortcutsOpen(false);
                setShortcutsInitialCardId(null);
              }}
              onOpenCourses={() => {
                childBackHandlerRef.current = null;
                setActivePdf(null);
                setActiveTab('courses');
              }}
            />
          </Suspense>
        )}

        {/* Visual Lightbox Modal when jumping to a Concept Visual from Search */}
        {searchVisual && (
          <VisualLightboxModal
            visual={searchVisual.visual}
            onClose={() => setSearchVisual(null)}
            onOpenBookPage={(page) => {
              childBackHandlerRef.current = null;
              setPaymentError(null);
              setProgress(savePdfPage('theory', page));
              setActiveTab('theory');
              setActivePdf('theory');
            }}
            bookUnlocked={isPdfUnlocked('theory', progress.unlockedModules)}
          />
        )}

        {/* Full Timed DoTE Paper-I CBT Exam Simulator (60 Minutes · 50 Marks) */}
        {manifest && cbtOpen && (
          <div className="absolute inset-0 z-30 flex flex-col bg-[#f6f8fc]">
            <Suspense fallback={<TabLoadingFallback />}>
              <CbtExamSimulator
                manifest={manifest}
                progress={progress}
                initialMockNumber={cbtInitialMock}
                onComplete={handleCompleteQuiz}
                onRequestUnlock={() => {
                  setPaymentError(null);
                  setQuizPaywallOpen(true);
                }}
                onOpenTheoryBookPage={(page) => {
                  childBackHandlerRef.current = null;
                  setCbtOpen(false);
                  setCbtInitialMock(null);
                  setProgress(savePdfPage('theory', page));
                  setActiveTab('theory');
                  setActivePdf('theory');
                }}
                onExit={() => {
                  childBackHandlerRef.current = null;
                  setCbtOpen(false);
                  setCbtInitialMock(null);
                }}
                registerBackHandler={registerBackHandler}
              />
            </Suspense>
          </div>
        )}

        {/* Friendly In-App Notification Permission Explainer */}
        {notifPrimerOpen && (
          <NotificationPrimerModal
            onAllow={() => {
              setNotifPrimerOpen(false);
              void syncDailyStudyNotification(readProgress(), {
                requestPermission: true,
                forcePrompt: true,
              });
            }}
            onDismiss={() => {
              markNotificationPermissionPrompted();
              setNotifPrimerOpen(false);
            }}
          />
        )}

        {/* Exit App Confirmation Modal (Android Hardware Back on Home) */}
        {exitModalOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-5">
            <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-2xl">
              <h3 className="text-base font-extrabold text-slate-900">Do you want to exit?</h3>
              <p className="mt-1.5 text-xs text-slate-600">
                Your scores, streaks, and reading pages are saved automatically.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setExitModalOpen(false)}
                  className="tap-press min-h-[48px] rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void CapApp.exitApp()}
                  className="tap-press min-h-[48px] rounded-xl bg-[#05166E] py-2.5 text-xs font-bold text-white"
                >
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default App;
