import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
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
import { loadManifest, loadQuizQuestions } from './lib/bankLoader';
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

  const [activeQuiz, setActiveQuiz] = useState<{
    entry: QuizEntry;
    questions: QuestionItem[];
    openReview: boolean;
  } | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // Ensure Android status bar never overlaps WebView header
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
      void StatusBar.setBackgroundColor({ color: '#1e3a8a' }).catch(() => undefined);
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    }
  }, []);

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

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    const updated = recordAttempt(attempt);
    setProgress(updated);
    if (updated.profile?.uid) {
      void syncCoaProfileToCloud(updated.profile, updated.bestScores);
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
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-950 sm:py-4">
      <div className="safe-pt relative flex h-screen w-full flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-[min(860px,calc(100vh-2rem))] sm:max-w-[440px] sm:rounded-[28px] sm:border sm:border-slate-800">
        {!manifest && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="h-7 w-7 animate-spin text-blue-800" />
            <p className="text-xs font-semibold">Loading Typing Thalaiva COA...</p>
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
              className="mt-2 rounded-xl bg-blue-800 px-4 py-2 text-xs font-bold text-white"
            >
              Reload App
            </button>
          </div>
        )}

        {loadingQuiz && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-white/90 backdrop-blur-xs">
            <Loader2 className="h-6 w-6 animate-spin text-blue-800" />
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
            onExit={() => setActiveQuiz(null)}
          />
        )}

        {manifest && !activeQuiz && (
          <>
            {showBrandHeader && (
              <header className="flex items-center justify-between border-b border-blue-950/15 bg-gradient-to-r from-blue-900 to-indigo-800 px-4 py-2.5 text-white shadow-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src="./img/logo-light.png"
                    alt="Typing Thalaiva"
                    className="h-9 w-9 shrink-0 rounded-xl bg-white/95 object-contain p-0.5 shadow-xs"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold leading-tight tracking-tight">
                      Typing Thalaiva
                    </div>
                    <div className="truncate text-[10px] font-medium text-blue-100">
                      COA Prep • Powered by K V N Techno Labs
                    </div>
                  </div>
                </div>
              </header>
            )}

            <main className="shell-scroll flex-1 overflow-y-auto">
              {activeTab === 'home' && (
                <HomeDashboard
                  manifest={manifest}
                  progress={progress}
                  onStartQuiz={(e) => handleStartQuiz(e, false)}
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
      </div>
    </div>
  );
};
export default App;
