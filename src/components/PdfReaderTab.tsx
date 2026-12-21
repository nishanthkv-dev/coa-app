import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  FileWarning,
  List,
  Loader2,
  Moon,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PRACTICAL_QUICK_JUMPS, THEORY_UNIT_DEFAULT_PAGES } from '../types/coa';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfReaderTabProps {
  kind: 'practical' | 'theory';
  title: string;
  pdfUrl: string;
  dropPathHint: string;
  initialPage: number;
  onPageChange: (page: number) => void;
}

export const PdfReaderTab: React.FC<PdfReaderTabProps> = ({
  kind,
  title,
  pdfUrl,
  dropPathHint,
  initialPage,
  onPageChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [scale, setScale] = useState(1.1);
  const [darkBg, setDarkBg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMissing(false);
    setPdfDoc(null);

    const load = async () => {
      try {
        const doc = await pdfjsLib.getDocument(pdfUrl).promise;
        if (cancelled) {
          void doc.destroy();
          return;
        }
        const clamped = Math.min(Math.max(1, initialPage), doc.numPages);
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPage(clamped);
        setPageInput(String(clamped));
        setLoading(false);
      } catch {
        if (!cancelled) {
          setMissing(true);
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      setRendering(true);
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const pdfPage = await pdfDoc.getPage(page);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const task = pdfPage.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch {
        // Ignore cancelled render tasks
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderPage();
    onPageChange(page);
    setPageInput(String(page));

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, page, scale]);

  const jumpTo = (target: number) => {
    const clamped = Math.min(Math.max(1, target), Math.max(1, numPages));
    setPage(clamped);
    setDrawerOpen(false);
  };

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(pageInput, 10);
    if (!Number.isNaN(num)) jumpTo(num);
    else setPageInput(String(page));
  };

  return (
    <div
      className={`relative flex h-full flex-col transition-colors ${
        darkBg ? 'bg-slate-900 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top reader toolbar (view-only: no download button) */}
      <div
        className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${
          darkBg ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Quick jump chapters"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              darkBg
                ? 'border-slate-600 bg-slate-700 text-slate-100'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold">{title}</div>
            <div className={`text-[10px] ${darkBg ? 'text-slate-400' : 'text-slate-500'}`}>
              View-only reader {numPages > 0 ? `• ${numPages} pages` : ''}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              darkBg ? 'border-slate-600 bg-slate-700' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center text-[10px] font-semibold">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              darkBg ? 'border-slate-600 bg-slate-700' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDarkBg((d) => !d)}
            aria-label="Toggle reading theme"
            className={`ml-0.5 flex h-8 w-8 items-center justify-center rounded-lg border ${
              darkBg
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {darkBg ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main viewport */}
      <div className="shell-scroll flex-1 overflow-auto p-3">
        {loading && (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            Loading PDF reader...
          </div>
        )}

        {!loading && missing && (
          <div
            className={`mx-auto mt-6 max-w-sm rounded-2xl border p-5 text-center shadow-sm ${
              darkBg
                ? 'border-slate-700 bg-slate-800 text-slate-100'
                : 'border-amber-200 bg-white text-slate-800'
            }`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <FileWarning className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-bold">{title} Not Added Yet</h2>
            <p className={`mt-1.5 text-xs leading-relaxed ${darkBg ? 'text-slate-300' : 'text-slate-600'}`}>
              Drop your PDF file at the exact path below and reload this tab to start reading in view-only mode with auto-saved page progress.
            </p>
            <code
              className={`mt-3 block break-all rounded-xl px-3 py-2 text-[11px] font-semibold ${
                darkBg ? 'bg-slate-900 text-emerald-300' : 'bg-slate-100 text-blue-800'
              }`}
            >
              {dropPathHint}
            </code>
            <p className={`mt-3 text-[11px] ${darkBg ? 'text-slate-400' : 'text-slate-500'}`}>
              Saved resume page: <strong>Page {initialPage}</strong>
            </p>
          </div>
        )}

        {!loading && !missing && pdfDoc && (
          <div className="flex min-w-fit flex-col items-center">
            <div className={`relative rounded-lg shadow-md ${darkBg ? 'bg-slate-800 p-1' : 'bg-white'}`}>
              <canvas ref={canvasRef} className="block rounded select-none" />
              {rendering && (
                <div className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom page jump bar */}
      {!missing && numPages > 0 && (
        <div
          className={`flex items-center justify-between gap-2 border-t px-3 py-2 ${
            darkBg ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
          }`}
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => jumpTo(page - 1)}
            className="flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>

          <form onSubmit={handlePageSubmit} className="flex items-center gap-1.5 text-xs">
            <span>Page</span>
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className={`w-12 rounded-md border px-1.5 py-1 text-center text-xs font-semibold ${
                darkBg
                  ? 'border-slate-600 bg-slate-900 text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-900'
              }`}
            />
            <span className={darkBg ? 'text-slate-400' : 'text-slate-500'}>/ {numPages}</span>
          </form>

          <button
            type="button"
            disabled={page >= numPages}
            onClick={() => jumpTo(page + 1)}
            className="flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white disabled:opacity-35"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Quick Jump Drawer (Exact Real Page Numbers) */}
      {drawerOpen && (
        <div className="absolute inset-0 z-40 flex">
          <div className="w-76 max-w-[85%] overflow-y-auto bg-white p-4 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-bold">
                  {kind === 'practical' ? 'Practical Exercises Jump' : 'Theory Units Jump'}
                </h3>
                <p className="text-[10px] text-slate-500">
                  Exact page numbers {numPages > 0 ? `(${numPages} pages)` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-1.5">
              {(kind === 'practical' ? PRACTICAL_QUICK_JUMPS : THEORY_UNIT_DEFAULT_PAGES).map((u) => (
                <button
                  key={u.key}
                  type="button"
                  onClick={() => jumpTo(u.page)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-left text-xs font-semibold hover:bg-blue-50 active:bg-blue-100"
                >
                  <span className="min-w-0 truncate">{u.label}</span>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                    p. {u.page}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            className="flex-1 bg-slate-950/40"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}
    </div>
  );
};
