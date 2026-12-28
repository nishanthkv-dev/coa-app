import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  CheckSquare,
  ChevronRight,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Lock,
  Search,
  X,
} from 'lucide-react';
import type { BankManifest, QuizEntry, UnlockedModules } from '../types/coa';
import { THEORY_NOTES } from '../data/theoryNotes';
import { THEORY_BOOK_VISUALS, type TheoryBookVisual } from '../lib/theoryBookVisuals';
import {
  SHORTCUT_FLASHCARDS,
  isShortcutUnlocked,
  type ShortcutFlashcard,
} from '../lib/shortcutFlashcards';
import {
  BILINGUAL_GLOSSARY,
  isGlossaryTermUnlocked,
  type GlossaryTerm,
} from '../lib/bilingualGlossary';
import {
  PLAY_STORE_READER_MODE,
  isQuizUnlocked,
  isTheoryUnlocked,
} from '../lib/phonepeService';

export type SearchCategory = 'all' | 'notes' | 'visuals' | 'quizzes' | 'shortcuts' | 'glossary';

interface GlobalSearchModalProps {
  open: boolean;
  manifest: BankManifest;
  unlockedModules: UnlockedModules;
  onClose: () => void;
  onOpenTheory: (subtopicId: string) => void;
  onOpenQuiz: (entry: QuizEntry) => void;
  onOpenVisual: (visual: TheoryBookVisual, subtopicId: string) => void;
  onOpenShortcuts: (cardId?: string) => void;
  onOpenGlossary: (term: GlossaryTerm) => void;
}

interface SearchVisualEntry {
  subtopicId: string;
  visual: TheoryBookVisual;
  haystack: string;
}

const normalizeSearchText = (text: string): string =>
  text.toLowerCase().replace(/\s*\+\s*/g, '+');

const SUGGESTED_QUERIES = [
  'chmod',
  'Mail Merge',
  'VLOOKUP',
  'Green Note',
  'Ctrl+M',
  'BCC',
  'கணினி',
  'RAM',
];

const ALL_VISUALS_INDEX: SearchVisualEntry[] = Object.entries(THEORY_BOOK_VISUALS).flatMap(
  ([subtopicId, visuals]) =>
    visuals.map((visual) => ({
      subtopicId,
      visual,
      haystack: normalizeSearchText(`${subtopicId} ${visual.title} ${visual.caption} ${visual.type} page ${visual.bookPage}`),
    })),
);

const ALL_NOTES_INDEX = THEORY_NOTES.map((note) => ({
  note,
  haystack: normalizeSearchText(`${note.id} unit ${note.unit} ${note.title} ${note.keyPoints.join(' ')} ${(note.shortcuts ?? []).join(' ')} ${note.examTip}`),
}));

const ALL_SHORTCUTS_INDEX = SHORTCUT_FLASHCARDS.map((card) => ({
  card,
  haystack: normalizeSearchText(`${card.id} unit ${card.unit} ${card.category} ${card.action} ${card.msKeys} ${card.loKeys} ${card.examTip}`),
}));

const ALL_GLOSSARY_INDEX = BILINGUAL_GLOSSARY.map((term) => ({
  term,
  haystack: normalizeSearchText(`${term.id} unit ${term.unit} ${term.term} ${term.acronymExpansion ?? ''} ${term.english} ${term.tamil} ${term.tanglish} ${term.examTrap ?? ''}`),
}));

const CATEGORY_TABS: Array<{
  key: SearchCategory;
  label: string;
  activeClass: string;
  badgeClass: string;
}> = [
  { key: 'all', label: 'All', activeClass: 'bg-[#05166E] text-white', badgeClass: 'bg-slate-100 text-slate-600' },
  { key: 'notes', label: 'Notes', activeClass: 'bg-indigo-700 text-white', badgeClass: 'bg-indigo-50 text-indigo-700' },
  { key: 'visuals', label: 'Visuals', activeClass: 'bg-cyan-700 text-white', badgeClass: 'bg-cyan-50 text-cyan-800' },
  { key: 'quizzes', label: 'Quizzes', activeClass: 'bg-emerald-700 text-white', badgeClass: 'bg-emerald-50 text-emerald-800' },
  { key: 'shortcuts', label: 'Shortcuts', activeClass: 'bg-amber-600 text-white', badgeClass: 'bg-amber-50 text-amber-800' },
  { key: 'glossary', label: 'Glossary', activeClass: 'bg-rose-700 text-white', badgeClass: 'bg-rose-50 text-rose-700' },
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  manifest,
  unlockedModules,
  onClose,
  onOpenTheory,
  onOpenQuiz,
  onOpenVisual,
  onOpenShortcuts,
  onOpenGlossary,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const quizIndex = useMemo(() => {
    const all: QuizEntry[] = [
      ...manifest.modules.units,
      ...manifest.modules.pyq,
      ...manifest.modules.govt_model,
      ...manifest.modules.model_tests,
    ];
    return all.map((entry) => ({
      entry,
      haystack: `${entry.quiz_id} ${entry.title} ${entry.quiz_type} ${entry.unit ? `unit ${entry.unit}` : ''}`.toLowerCase(),
    }));
  }, [manifest]);

  const normalizedQuery = normalizeSearchText(query.trim());
  const tokens = useMemo(
    () => normalizedQuery.split(/\s+/).filter(Boolean),
    [normalizedQuery],
  );

  const matches = (haystack: string): boolean => {
    if (tokens.length === 0) return true;
    return tokens.every((tok) => haystack.includes(tok));
  };

  const results = useMemo(() => {
    if (tokens.length === 0) {
      return {
        notes: ALL_NOTES_INDEX.slice(0, 3).map((x) => x.note),
        visuals: ALL_VISUALS_INDEX.slice(0, 3),
        quizzes: quizIndex.slice(0, 3).map((x) => x.entry),
        shortcuts: ALL_SHORTCUTS_INDEX.slice(0, 4).map((x) => x.card),
        glossary: ALL_GLOSSARY_INDEX.slice(0, 4).map((x) => x.term),
      };
    }
    return {
      notes: ALL_NOTES_INDEX.filter((x) => matches(x.haystack)).map((x) => x.note),
      visuals: ALL_VISUALS_INDEX.filter((x) => matches(x.haystack)),
      quizzes: quizIndex.filter((x) => matches(x.haystack)).map((x) => x.entry),
      shortcuts: ALL_SHORTCUTS_INDEX.filter((x) => matches(x.haystack)).map((x) => x.card),
      glossary: ALL_GLOSSARY_INDEX.filter((x) => matches(x.haystack)).map((x) => x.term),
    };
  }, [tokens, quizIndex]);

  if (!open) return null;

  const counts: Record<SearchCategory, number> = {
    all:
      results.notes.length +
      results.visuals.length +
      results.quizzes.length +
      results.shortcuts.length +
      results.glossary.length,
    notes: results.notes.length,
    visuals: results.visuals.length,
    quizzes: results.quizzes.length,
    shortcuts: results.shortcuts.length,
    glossary: results.glossary.length,
  };

  const showSection = (key: Exclude<SearchCategory, 'all'>) =>
    category === 'all' || category === key;

  const totalVisible =
    (showSection('notes') ? results.notes.length : 0) +
    (showSection('visuals') ? results.visuals.length : 0) +
    (showSection('quizzes') ? results.quizzes.length : 0) +
    (showSection('shortcuts') ? results.shortcuts.length : 0) +
    (showSection('glossary') ? results.glossary.length : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Offline Search"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-max-h flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#F6F8FC] shadow-2xl sm:rounded-3xl">
        {/* Search Header */}
        <div className="shrink-0 bg-[#05166E] px-3.5 pb-3 pt-3 text-white">
          <div className="flex items-center gap-2">
            <div className="relative flex min-w-0 flex-1 items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" />
              <input
                ref={inputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, shortcuts, தமிழ், Tanglish..."
                aria-label="Search all COA offline study content"
                className="min-h-[46px] w-full rounded-2xl bg-white pl-9 pr-11 text-[13.5px] font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="tap-press absolute right-0.5 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Search"
              className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-blue-100">
            <span>
              Offline search · 31 Notes · {ALL_VISUALS_INDEX.length} Visuals · {quizIndex.length} Quizzes · {SHORTCUT_FLASHCARDS.length} Shortcuts · {BILINGUAL_GLOSSARY.length} Glossary
            </span>
          </div>
        </div>

        {/* Semantic Category Filter Pills */}
        <div
          role="group"
          aria-label="Filter search results by category"
          className="shell-scroll flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-3.5 py-2"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(tab.key)}
                className={`tap-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-extrabold transition-colors ${
                  active
                    ? tab.activeClass
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/20 text-white' : tab.badgeClass
                  }`}
                >
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Results Feed */}
        <div className="shell-scroll safe-pb min-h-0 flex-1 space-y-4 overflow-y-auto px-3.5 pb-6 pt-3">
          {tokens.length === 0 && (
            <div>
              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Try Quick Searches
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_QUERIES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="tap-press min-h-[44px] rounded-full border border-indigo-200 bg-indigo-50 px-3.5 text-[12px] font-bold text-[#05166E]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {totalVisible === 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                No matches for “{query}”
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-600">
                Try shorter keywords in English, Tamil (தமிழ்), or Tanglish — or reset filters.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                      inputRef.current?.focus();
                    }}
                    className="tap-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#05166E] px-4 text-[12px] font-extrabold text-white"
                  >
                    Clear Search
                  </button>
                )}
                {category !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setCategory('all')}
                    className="tap-press inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-4 text-[12px] font-bold text-slate-700"
                  >
                    Search All Categories
                  </button>
                )}
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {SUGGESTED_QUERIES.slice(0, 4).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setQuery(chip);
                      setCategory('all');
                    }}
                    className="tap-press min-h-[44px] rounded-full border border-indigo-200 bg-indigo-50 px-3.5 text-[11.5px] font-bold text-[#05166E]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Theory Notes */}
          {showSection('notes') && results.notes.length > 0 && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-indigo-800">
                <BookMarked className="h-3.5 w-3.5" /> Theory Notes ({results.notes.length})
              </div>
              <div className="space-y-2">
                {results.notes.map((note) => {
                  const unlocked = isTheoryUnlocked(note.id, unlockedModules);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTheory(note.id);
                      }}
                      className="tap-press flex min-h-[48px] w-full items-start justify-between gap-2.5 rounded-2xl border border-indigo-100 bg-white p-3 text-left shadow-xs active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-extrabold text-indigo-700">
                            {note.id}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            Unit {note.unit} · {note.readMinutes}m read
                          </span>
                        </div>
                        <div className="mt-1 text-[13px] font-bold leading-snug text-slate-900">
                          {note.title}
                        </div>
                        {!unlocked && PLAY_STORE_READER_MODE && (
                          <div className="mt-1 text-[11px] font-semibold text-slate-500">
                            Included with Account Access
                          </div>
                        )}
                      </div>
                      {unlocked ? (
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-indigo-400" />
                      ) : (
                        <Lock className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Theory Book Visuals */}
          {showSection('visuals') && results.visuals.length > 0 && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-cyan-800">
                <ImageIcon className="h-3.5 w-3.5" /> Concept Visuals ({results.visuals.length})
              </div>
              <div className="space-y-2">
                {results.visuals.map((item) => {
                  const unlocked = isTheoryUnlocked(item.subtopicId, unlockedModules);
                  return (
                    <button
                      key={item.visual.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVisual(item.visual, item.subtopicId);
                      }}
                      className="tap-press flex min-h-[48px] w-full items-center gap-3 rounded-2xl border border-cyan-100 bg-white p-2.5 text-left shadow-xs active:scale-[0.98]"
                    >
                      <img
                        src={item.visual.src}
                        alt={item.visual.title}
                        className="h-12 w-16 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[11px] font-extrabold text-cyan-800">
                            {item.visual.type}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {item.subtopicId} · p. {item.visual.bookPage}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[13px] font-bold text-slate-900">
                          {item.visual.title}
                        </div>
                        <div className="truncate text-[11.5px] text-slate-600">
                          {unlocked || !PLAY_STORE_READER_MODE
                            ? item.visual.caption
                            : 'Included with Account Access'}
                        </div>
                      </div>
                      {!unlocked && <Lock className="h-4 w-4 shrink-0 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Quizzes */}
          {showSection('quizzes') && results.quizzes.length > 0 && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-emerald-800">
                <CheckSquare className="h-3.5 w-3.5" /> Quizzes ({results.quizzes.length})
              </div>
              <div className="space-y-2">
                {results.quizzes.map((entry) => {
                  const unlocked = isQuizUnlocked(entry.quiz_id, unlockedModules);
                  return (
                    <button
                      key={entry.quiz_id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenQuiz(entry);
                      }}
                      className="tap-press flex min-h-[48px] w-full items-start justify-between gap-2.5 rounded-2xl border border-emerald-100 bg-white p-3 text-left shadow-xs active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                            {entry.quiz_id}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {entry.question_count} Qs · {entry.max_marks}M · {entry.duration_minutes}m
                          </span>
                        </div>
                        <div className="mt-1 text-[13px] font-bold leading-snug text-slate-900">
                          {entry.title}
                        </div>
                        {!unlocked && PLAY_STORE_READER_MODE && (
                          <div className="mt-1 text-[11px] font-semibold text-slate-500">
                            Included with Account Access
                          </div>
                        )}
                      </div>
                      {unlocked ? (
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Lock className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Shortcut Flashcards */}
          {showSection('shortcuts') && results.shortcuts.length > 0 && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-amber-800">
                <Keyboard className="h-3.5 w-3.5" /> Shortcut Flashcards ({results.shortcuts.length})
              </div>
              <div className="space-y-2">
                {results.shortcuts.map((card: ShortcutFlashcard) => {
                  const unlocked = isShortcutUnlocked(card, unlockedModules);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShortcuts(card.id);
                      }}
                      className="tap-press flex min-h-[48px] w-full items-start justify-between gap-2.5 rounded-2xl border border-amber-100 bg-white p-3 text-left shadow-xs active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                            {card.category}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            Unit {card.unit}
                          </span>
                        </div>
                        <div className="mt-1 text-[13px] font-bold text-slate-900">
                          {card.action}
                        </div>
                        {unlocked ? (
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11.5px] font-bold text-slate-700">
                            <span className="text-[#05166E]">MS: {card.msKeys}</span>
                            <span className="text-emerald-800">LO/Linux: {card.loKeys}</span>
                          </div>
                        ) : (
                          <div className="mt-1 text-[11px] font-semibold text-slate-500">
                            {PLAY_STORE_READER_MODE ? 'Included with Account Access' : 'Tap to view unlock details'}
                          </div>
                        )}
                      </div>
                      {!unlocked && <Lock className="mt-1 h-4 w-4 shrink-0 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Bilingual Glossary */}
          {showSection('glossary') && results.glossary.length > 0 && (
            <section>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-rose-800">
                <Languages className="h-3.5 w-3.5" /> EN / தமிழ் Glossary ({results.glossary.length})
              </div>
              <div className="space-y-2">
                {results.glossary.map((term: GlossaryTerm) => {
                  const unlocked = isGlossaryTermUnlocked(term, unlockedModules);
                  return (
                    <button
                      key={term.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenGlossary(term);
                      }}
                      className="tap-press flex min-h-[48px] w-full items-start justify-between gap-2.5 rounded-2xl border border-rose-100 bg-white p-3 text-left shadow-xs active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-extrabold text-rose-700">
                            Unit {term.unit}
                          </span>
                          {term.unit === 1 && (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                              FREE
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[13px] font-extrabold text-slate-900">
                          {term.term}
                          {term.acronymExpansion && (
                            <span className="ml-1 font-semibold text-slate-500">
                              ({term.acronymExpansion})
                            </span>
                          )}
                        </div>
                        {unlocked ? (
                          <>
                            <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-slate-800">
                              {term.tamil}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11.5px] font-semibold leading-snug text-[#05166E]">
                              {term.tanglish}
                            </p>
                          </>
                        ) : (
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            {PLAY_STORE_READER_MODE
                              ? 'Included with Account Access'
                              : term.unit === 1
                                ? 'Unit 1 · FREE glossary term'
                                : `Unit ${term.unit} · Locked glossary term`}
                          </p>
                        )}
                      </div>
                      {unlocked ? (
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-rose-400" />
                      ) : (
                        <Lock className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
