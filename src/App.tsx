import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Loader2, AlertCircle } from 'lucide-react';
import type {
  AppTab,
  BankManifest,
  QuestionItem,
  QuizAttempt,
  QuizEntry,
  StoredProgress,
  StudentProfile,
} from './types/coa';
import { loadManifest, loadQuestionsByIds, loadQuizQuestions } from './lib/bankLoader';
import {
  mergeCloudScores,
  readProgress,
  recordAttempt,
  savePdfPage,
  saveProfile,
  toggleBookmark,
} from './lib/storage';
import { syncCoaProfileToCloud } from './lib/firebaseService';
import { BottomNav } from './components/BottomNav';
import { HomeDashboard } from './components/HomeDashboard';
import { QuizzesTab, type QuizSection } from './components/QuizzesTab';
import { PdfReaderTab } from './components/PdfReaderTab';
import { ProfileTab } from './components/ProfileTab';
import { QuizEngine } from './components/QuizEngine';

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<BankManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [initialQuizSection, setInitialQuizSection] = useState<QuizSection | null>(null);
  const [progress, setProgress] = useState<StoredProgress>(() => readProgress());
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState<{
    entry: QuizEntry;
    questions: QuestionItem[];
    openReview: boolean;
  } | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const childBackHandlerRef = useRef<(() => boolean) | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const registerBackHandler = (fn: () => boolean) => {
    childBackHandlerRef.current = fn;
  };

  // Always start at the top when switching tabs so top cards are never clipped
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  // Status bar setup matching #05166E deep royal navy
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
      void StatusBar.setBackgroundColor({ color: '#05166E' }).catch(() => undefined);
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    }
  }, []);

  // Android Hardware Back Button handler
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const subPromise = CapApp.addListener('backButton', () => {
      if (exitModalOpen) {
        setExitModalOpen(false);
        return;
      }
      if (activeQuiz && childBackHandlerRef.current) {
        if (childBackHandlerRef.current()) return;
      }
      if ((activeTab === 'practical' || activeTab === 'theory') && childBackHandlerRef.current) {
        if (childBackHandlerRef.current()) return;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return;
      }
      setExitModalOpen(true);
    });
    return () => {
      void subPromise.then((h) => h.remove()).catch(() => undefined);
    };
  }, [activeTab, activeQuiz, exitModalOpen]);

  useEffect(() => {
    loadManifest()
      .then((m) => setManifest(m))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load study content.'));
  }, []);

  const handleStartQuiz = async (entry: QuizEntry, openReview = false) => {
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
    // Open the first uncompleted subtopic or first subtopic of that unit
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
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    const updated = recordAttempt(attempt);
    setProgress(updated);
    if (updated.profile?.uid) {
      void syncCoaProfileToCloud(updated.profile, updated.bestScores, {
        unitStats: updated.unitStats,
        mistakes: updated.mistakes,
        streak: updated.streak,
      });
    }
  };

  const handleToggleBookmark = (questionId: string) => {
    setProgress(toggleBookmark(questionId));
  };

  const handleOpenSection = (section: QuizSection) => {
    setInitialQuizSection(section);
    setActiveTab('quizzes');
  };

  const handleSaveProfile = (profile: StudentProfile | null) => {
    setProgress(saveProfile(profile));
  };

  const handleMergeCloudScores = (scores: StoredProgress['bestScores']) => {
    setProgress(mergeCloudScores(scores));
  };

  const showBrandHeader = activeTab !== 'practical' && activeTab !== 'theory';

  return (
    <div className="app-screen-h flex w-full flex-col overflow-hidden bg-[#05166E] sm:items-center sm:justify-center sm:bg-slate-950 sm:py-4">
      <div className="app-screen-h relative flex w-full flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-[min(860px,calc(100vh-2rem))] sm:max-w-[480px] sm:rounded-[28px] sm:border sm:border-slate-800 md:max-w-[540px]">
        {!manifest && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-[#05166E] text-white">
            <img
              src="./brand/typing-thalaiva-logo.png"
              alt="Typing Thalaiva"
              className="h-14 w-14 object-contain"
            />
            <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
            <p className="text-xs font-bold">Loading COA Exam DoTE Prep...</p>
          </div>
        )}

        {error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <AlertCircle className="h-8 w-8 text-rose-600" />
            <h2 className="text-sm font-bold text-slate-900">Something went wrong</h2>
            <p className="text-xs text-slate-600">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 rounded-xl bg-[#05166E] px-4 py-2 text-xs font-bold text-white"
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

        {manifest && activeQuiz && (
          <QuizEngine
            entry={activeQuiz.entry}
            questions={activeQuiz.questions}
            bookmarks={progress.bookmarks}
            initialReview={activeQuiz.openReview}
            savedAnswers={progress.bestScores[activeQuiz.entry.quiz_id]?.lastAnswers}
            onToggleBookmark={handleToggleBookmark}
            onComplete={handleCompleteQuiz}
            onExit={() => {
              childBackHandlerRef.current = null;
              setActiveQuiz(null);
            }}
            registerBackHandler={registerBackHandler}
          />
        )}

        {manifest && !activeQuiz && (
          <>
            {showBrandHeader && (
              <header className="flex shrink-0 items-center justify-between border-b border-blue-950/30 bg-[#05166E] px-4 py-2.5 text-white shadow-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src="./brand/typing-thalaiva-logo.png"
                    alt="Typing Thalaiva"
                    className="h-9 w-9 shrink-0 object-contain"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold leading-tight tracking-tight">
                      COA Exam DoTE Prep
                    </div>
                    <div className="truncate text-[10px] font-medium text-blue-200">
                      Typing Thalaiva • Powered by KVN Techno Labs
                    </div>
                  </div>
                </div>
              </header>
            )}

            <main ref={mainRef} className="shell-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {activeTab === 'home' && (
                <HomeDashboard
                  manifest={manifest}
                  progress={progress}
                  onStartQuiz={(e) => handleStartQuiz(e, false)}
                  onStartWeakestUnit={handleStartWeakestUnit}
                  onRetryMistakes={handleRetryMistakes}
                  onOpenQuizzesSection={handleOpenSection}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'quizzes' && (
                <QuizzesTab
                  manifest={manifest}
                  progress={progress}
                  initialSection={initialQuizSection}
                  onClearInitialSection={() => setInitialQuizSection(null)}
                  onStartQuiz={handleStartQuiz}
                />
              )}

              {activeTab === 'practical' && (
                <PdfReaderTab
                  kind="practical"
                  title="COA Practical Book"
                  pdfUrl="./pdfs/coa_practical.pdf"
                  dropPathHint="public/pdfs/coa_practical.pdf"
                  initialPage={progress.pdfPages.practical}
                  onPageChange={(p) => setProgress(savePdfPage('practical', p))}
                  registerBackHandler={registerBackHandler}
                />
              )}

              {activeTab === 'theory' && (
                <PdfReaderTab
                  kind="theory"
                  title="COA Theory Book"
                  pdfUrl="./pdfs/coa_theory.pdf"
                  dropPathHint="public/pdfs/coa_theory.pdf"
                  initialPage={progress.pdfPages.theory}
                  onPageChange={(p) => setProgress(savePdfPage('theory', p))}
                  registerBackHandler={registerBackHandler}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab
                  manifest={manifest}
                  progress={progress}
                  onSaveProfile={handleSaveProfile}
                  onMergeCloudScores={handleMergeCloudScores}
                />
              )}
            </main>

            <BottomNav active={activeTab} onChange={setActiveTab} />
          </>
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
                  className="rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void CapApp.exitApp()}
                  className="rounded-xl bg-[#05166E] py-2.5 text-xs font-bold text-white"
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
