import React, { useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import type { AppTab, BankManifest, QuestionItem, QuizAttempt, QuizEntry, StoredProgress } from './types/coa';
import { loadManifest, loadQuizQuestions } from './lib/bankLoader';
import { readProgress, recordAttempt, savePdfPage, toggleBookmark } from './lib/storage';
import { BottomNav } from './components/BottomNav';
import { HomeDashboard } from './components/HomeDashboard';
import { QuizzesTab, type QuizSection } from './components/QuizzesTab';
import { PdfReaderTab } from './components/PdfReaderTab';
import { QuizEngine } from './components/QuizEngine';

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<BankManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [quizSection, setQuizSection] = useState<QuizSection>('units');
  const [progress, setProgress] = useState<StoredProgress>(() => readProgress());

  const [activeQuiz, setActiveQuiz] = useState<{ entry: QuizEntry; questions: QuestionItem[] } | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  useEffect(() => {
    loadManifest()
      .then((m) => setManifest(m))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load question bank.'));
  }, []);

  const handleStartQuiz = async (entry: QuizEntry) => {
    setLoadingQuiz(true);
    try {
      const qs = await loadQuizQuestions(entry);
      setActiveQuiz({ entry, questions: qs });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quiz questions.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    setProgress(recordAttempt(attempt));
  };

  const handleToggleBookmark = (questionId: string) => {
    setProgress(toggleBookmark(questionId));
  };

  const handleOpenSection = (section: QuizSection) => {
    setQuizSection(section);
    setActiveTab('quizzes');
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-950 sm:py-4">
      {/* Mobile-first shell (full-screen on phones, centered phone frame on desktop) */}
      <div className="relative flex h-screen w-full flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-[min(860px,calc(100vh-2rem))] sm:max-w-[440px] sm:rounded-[28px] sm:border sm:border-slate-800">
        {/* Global Loading / Error */}
        {!manifest && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="h-7 w-7 animate-spin text-blue-700" />
            <p className="text-xs font-semibold">Loading COA Question Bank...</p>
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
              className="mt-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white"
            >
              Reload App
            </button>
          </div>
        )}

        {loadingQuiz && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-white/90 backdrop-blur-xs">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
            <span className="text-xs font-semibold text-slate-700">Opening quiz...</span>
          </div>
        )}

        {manifest && activeQuiz && (
          <QuizEngine
            entry={activeQuiz.entry}
            questions={activeQuiz.questions}
            bookmarks={progress.bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onComplete={handleCompleteQuiz}
            onExit={() => setActiveQuiz(null)}
          />
        )}

        {manifest && !activeQuiz && (
          <>
            {/* Compact Top App Header */}
            {activeTab !== 'practical' && activeTab !== 'theory' && (
              <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-900 text-[11px] font-extrabold text-white shadow-xs">
                    COA
                  </div>
                  <div>
                    <div className="text-sm font-extrabold leading-tight text-slate-900">
                      COA Exam Prep
                    </div>
                    <div className="text-[10px] font-medium text-slate-500">
                      June 2025 New Pattern • Offline
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  v1.0
                </span>
              </header>
            )}

            {/* Main Scroll Area */}
            <main className="shell-scroll flex-1 overflow-y-auto">
              {activeTab === 'home' && (
                <HomeDashboard
                  manifest={manifest}
                  progress={progress}
                  onStartQuiz={handleStartQuiz}
                  onOpenQuizzesSection={handleOpenSection}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'quizzes' && (
                <QuizzesTab
                  manifest={manifest}
                  progress={progress}
                  section={quizSection}
                  onSectionChange={setQuizSection}
                  onStartQuiz={handleStartQuiz}
                />
              )}

              {activeTab === 'practical' && (
                <PdfReaderTab
                  kind="practical"
                  title="COA Practical PDF"
                  pdfUrl="./pdfs/coa_practical.pdf"
                  dropPathHint="D:\Users\Nishanth\Desktop\coa_mobile_app\public\pdfs\coa_practical.pdf"
                  initialPage={progress.pdfPages.practical}
                  onPageChange={(p) => setProgress(savePdfPage('practical', p))}
                />
              )}

              {activeTab === 'theory' && (
                <PdfReaderTab
                  kind="theory"
                  title="COA Theory PDF"
                  pdfUrl="./pdfs/coa_theory.pdf"
                  dropPathHint="D:\Users\Nishanth\Desktop\coa_mobile_app\public\pdfs\coa_theory.pdf"
                  initialPage={progress.pdfPages.theory}
                  onPageChange={(p) => setProgress(savePdfPage('theory', p))}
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
