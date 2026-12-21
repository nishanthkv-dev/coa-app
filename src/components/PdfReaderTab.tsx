import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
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

interface LazyPageProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  displayWidth: number;
  aspectRatio: number;
  darkBg: boolean;
  onVisible: (pageNumber: number) => void;
}

const LazyPdfPage: React.FC<LazyPageProps> = ({
  pdfDoc,
  pageNumber,
  displayWidth,
  aspectRatio,
  darkBg,
  onVisible,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isNear, setIsNear] = useState(pageNumber <= 2);
  const [renderedKey, setRenderedKey] = useState('');
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const loadObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsNear(true);
        }
      },
      { rootMargin: '600px 0px' },
    );

    const activeObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onVisible(pageNumber);
        }
      },
      { threshold: 0.45 },
    );

    loadObs.observe(el);
    activeObs.observe(el);
    return () => {
      loadObs.disconnect();
      activeObs.disconnect();
    };
  }, [pageNumber, onVisible]);

  useEffect(() => {
    if (!isNear || !canvasRef.current || displayWidth < 100) return;
    const key = `${pageNumber}@${Math.round(displayWidth)}`;
    if (renderedKey === key) return;

    let cancelled = false;
    const render = async () => {
      try {
        if (renderTaskRef.current) renderTaskRef.current.cancel();
        const pdfPage = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseVp = pdfPage.getViewport({ scale: 1 });
        const scale = displayWidth / baseVp.width;
        const vp = pdfPage.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(vp.width * dpr);
        canvas.height = Math.floor(vp.height * dpr);
        canvas.style.width = `${Math.floor(vp.width)}px`;
        canvas.style.height = `${Math.floor(vp.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const task = pdfPage.render({ canvasContext: ctx, viewport: vp });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) setRenderedKey(key);
      } catch {
        // Ignore cancelled renders while fast-scrolling
      }
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [isNear, pdfDoc, pageNumber, displayWidth, renderedKey]);

  const estHeight = Math.round(displayWidth * aspectRatio);

  return (
    <div
      id={`pdf-page-${pageNumber}`}
      ref={containerRef}
      style={{ width: `${Math.floor(displayWidth)}px`, minHeight: `${estHeight}px` }}
      className={`relative mx-auto mb-3 overflow-hidden rounded-lg shadow-md ${
        darkBg ? 'bg-slate-800' : 'bg-white'
      }`}
    >
      <canvas ref={canvasRef} className="block select-none" />
      {renderedKey !== `${pageNumber}@${Math.round(displayWidth)}` && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-400">
          Page {pageNumber}
        </div>
      )}
    </div>
  );
};

export const PdfReaderTab: React.FC<PdfReaderTabProps> = ({
  kind,
  title,
  pdfUrl,
  dropPathHint,
  initialPage,
  onPageChange,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(1.414); // A4 fallback
  const [baseWidth, setBaseWidth] = useState(360);
  const [zoom, setZoom] = useState(1.0);
  const [currentPage, setCurrentPage] = useState(Math.max(1, initialPage));
  const [darkBg, setDarkBg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Measure container width so PDF auto-fits cleanly on any phone screen
  useEffect(() => {
    const updateWidth = () => {
      if (!scrollRef.current) return;
      const w = scrollRef.current.clientWidth - 20;
      if (w > 180) setBaseWidth(w);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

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
        const p1 = await doc.getPage(1);
        const vp1 = p1.getViewport({ scale: 1 });
        setAspectRatio(vp1.height / vp1.width);
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);

        const target = Math.min(Math.max(1, initialPage), doc.numPages);
        setCurrentPage(target);
        if (target > 1) {
          window.setTimeout(() => {
            document.getElementById(`pdf-page-${target}`)?.scrollIntoView({ behavior: 'auto' });
          }, 180);
        }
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

  const handleVisible = useCallback(
    (pg: number) => {
      setCurrentPage(pg);
      onPageChange(pg);
    },
    [onPageChange],
  );

  const jumpTo = (target: number) => {
    const clamped = Math.min(Math.max(1, target), Math.max(1, numPages));
    setDrawerOpen(false);
    setCurrentPage(clamped);
    onPageChange(clamped);
    document.getElementById(`pdf-page-${clamped}`)?.scrollIntoView({ behavior: 'smooth' });
  };

  const displayWidth = Math.max(240, baseWidth * zoom);

  return (
    <div
      className={`relative flex h-full flex-col transition-colors ${
        darkBg ? 'bg-slate-900 text-slate-100' : 'bg-slate-200/70 text-slate-900'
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
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              darkBg
                ? 'border-slate-600 bg-slate-700 text-slate-100'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold">{title}</div>
            <div className={`text-[10px] ${darkBg ? 'text-slate-400' : 'text-slate-500'}`}>
              {numPages > 0 ? `Page ${currentPage} of ${numPages}` : 'Reading view'}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              darkBg ? 'border-slate-600 bg-slate-700' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-9 text-center text-[10px] font-bold">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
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

      {/* Continuous Vertical Scroll PDF Viewport */}
      <div ref={scrollRef} className="shell-scroll flex-1 overflow-auto px-2.5 py-3">
        {loading && (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
            Opening book...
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
            <h2 className="mt-3 text-base font-bold">{title} Unavailable</h2>
            <p className="mt-1.5 text-xs text-slate-500">
              Expected file: <code className="text-[10px]">{dropPathHint}</code>
            </p>
          </div>
        )}

        {!loading && !missing && pdfDoc && (
          <div className="w-fit min-w-full">
            {Array.from({ length: numPages }, (_, i) => (
              <LazyPdfPage
                key={i + 1}
                pdfDoc={pdfDoc}
                pageNumber={i + 1}
                displayWidth={displayWidth}
                aspectRatio={aspectRatio}
                darkBg={darkBg}
                onVisible={handleVisible}
              />
            ))}
          </div>
        )}
      </div>

      {/* Subtle non-blocking Typing Thalaiva Watermark */}
      {!missing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
        >
          <img
            src={
              darkBg
                ? './brand/typing-thalaiva-logo.png'
                : './brand/typing-thalaiva-watermark.png'
            }
            alt=""
            className="w-56 max-w-[65%] select-none object-contain opacity-[0.07]"
          />
        </div>
      )}

      {/* Compact Floating Page Indicator */}
      {!missing && numPages > 0 && (
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="absolute bottom-3 right-3 z-20 rounded-full bg-slate-900/80 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-sm active:bg-slate-900"
        >
          {currentPage} / {numPages}
        </button>
      )}

      {/* Quick Jump Drawer */}
      {drawerOpen && (
        <div className="absolute inset-0 z-40 flex">
          <div className="w-76 max-w-[85%] overflow-y-auto bg-white p-4 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="text-sm font-bold">
                  {kind === 'practical' ? 'Practical Exercises' : 'Theory Chapters'}
                </h3>
                <p className="text-[10px] text-slate-500">Tap any section to jump</p>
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
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold active:bg-blue-100 ${
                    currentPage === u.page
                      ? 'border-blue-400 bg-blue-50 text-blue-900'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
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
