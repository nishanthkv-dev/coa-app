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
  registerBackHandler?: (fn: () => boolean) => void;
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
        if (entries[0]?.isIntersecting) setIsNear(true);
      },
      { rootMargin: '700px 0px' },
    );

    const activeObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onVisible(pageNumber);
      },
      { threshold: 0.4 },
    );

    loadObs.observe(el);
    activeObs.observe(el);
    return () => {
      loadObs.disconnect();
      activeObs.disconnect();
    };
  }, [pageNumber, onVisible]);

  useEffect(() => {
    if (!isNear || !canvasRef.current || displayWidth < 80) return;
    const roundedW = Math.round(displayWidth);
    const key = `${pageNumber}@${roundedW}`;
    if (renderedKey === key) return;

    let cancelled = false;
    const render = async () => {
      try {
        if (renderTaskRef.current) renderTaskRef.current.cancel();
        const pdfPage = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseVp = pdfPage.getViewport({ scale: 1 });
        const scale = roundedW / baseVp.width;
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
        // Ignore cancelled render task during rapid zoom/scroll
      }
    };

    void render();
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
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
  dropPathHint: _dropPathHint,
  initialPage,
  onPageChange,
  registerBackHandler,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(1.414);
  const [baseWidth, setBaseWidth] = useState(340);
  const [zoom, setZoom] = useState(1.0);
  const [currentPage, setCurrentPage] = useState(Math.max(1, initialPage));
  const [darkBg, setDarkBg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  const clampZoom = (z: number) => Math.min(2.5, Math.max(0.6, +z.toFixed(2)));

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, drawerOpen]);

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
    let scrollTimer: number | null = null;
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
          scrollTimer = window.setTimeout(() => {
            if (!cancelled) {
              document.getElementById(`pdf-page-${target}`)?.scrollIntoView({ behavior: 'auto' });
            }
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
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
    };
  }, [pdfUrl, retryNonce]);

  // Properly destroy loaded PDFDocumentProxy on unmount/swap to prevent 30MB+ WebView memory leaks
  useEffect(() => {
    return () => {
      if (pdfDoc) {
        void pdfDoc.destroy().catch(() => undefined);
      }
    };
  }, [pdfDoc]);

  const handleVisible = useCallback(
    (pg: number) => {
      setCurrentPage(pg);
      onPageChange(pg);
    },
    [onPageChange],
  );

  // Two-finger pinch-to-zoom handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), startZoom: zoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartRef.current.dist > 10) {
        const ratio = dist / pinchStartRef.current.dist;
        setZoom(clampZoom(pinchStartRef.current.startZoom * ratio));
      }
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
  };

  const jumpTo = (target: number) => {
    const clamped = Math.min(Math.max(1, target), Math.max(1, numPages));
    setDrawerOpen(false);
    setCurrentPage(clamped);
    onPageChange(clamped);
    document.getElementById(`pdf-page-${clamped}`)?.scrollIntoView({ behavior: 'smooth' });
  };

  const displayWidth = Math.max(200, baseWidth * zoom);

  return (
    <div
      className={`relative flex h-full min-h-0 flex-col transition-colors ${
        darkBg ? 'bg-slate-900 text-slate-100' : 'bg-slate-200/80 text-slate-900'
      }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Reader Bar with Fit / - / % / + */}
      <div
        className={`flex shrink-0 items-center justify-between gap-1.5 border-b px-2.5 py-2 ${
          darkBg ? 'border-slate-700 bg-[#05166E]' : 'border-blue-950/20 bg-[#05166E]'
        } text-white`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Quick jump chapters"
            className="tap-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <List className="h-4 w-4" strokeWidth={2} />
          </button>
          <div className="min-w-0">
            <div className="text-[13px] font-extrabold leading-tight">{title}</div>
            <div className="text-[11px] font-medium text-blue-200">
              {numPages > 0 ? `p. ${currentPage} / ${numPages}` : 'Reader'}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z - 0.2))}
            aria-label="Zoom out"
            className="tap-press flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <ZoomOut className="h-4 w-4" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.0)}
            title="Reset to Fit"
            className="tap-press min-h-[36px] rounded-xl bg-white/15 px-2.5 py-1 text-[11px] font-extrabold text-white active:bg-white/25"
          >
            {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z + 0.2))}
            aria-label="Zoom in"
            className="tap-press flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => setDarkBg((d) => !d)}
            aria-label="Toggle reading theme"
            className="tap-press flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-amber-300 active:bg-white/25"
          >
            {darkBg ? <Sun className="h-4 w-4" strokeWidth={1.9} /> : <Moon className="h-4 w-4" strokeWidth={1.9} />}
          </button>
        </div>
      </div>

      {/* Continuous Scroll + Pan + Pinch Viewport */}
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="shell-scroll min-h-0 flex-1 overflow-auto px-2.5 py-3"
      >
        {loading && (
          <div className="mx-auto max-w-md space-y-3 py-4" role="status" aria-label="Opening book">
            <div
              className={`aspect-[1/1.414] w-full animate-pulse rounded-2xl p-6 shadow-sm ${
                darkBg ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <div className={`h-5 w-2/3 rounded-lg ${darkBg ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`mt-4 h-3 w-full rounded ${darkBg ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`mt-2 h-3 w-5/6 rounded ${darkBg ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`mt-2 h-3 w-4/5 rounded ${darkBg ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`mt-6 h-32 w-full rounded-xl ${darkBg ? 'bg-slate-700/70' : 'bg-slate-100'}`} />
            </div>
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#05166E]" />
              Opening workbook…
            </div>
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
              Unable to open the document right now. Tap Retry to reload.
            </p>
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="tap-press mt-4 min-h-[48px] rounded-2xl bg-[#05166E] px-6 text-xs font-extrabold text-white shadow-sm"
            >
              Retry Loading PDF
            </button>
          </div>
        )}

        {!loading && !missing && pdfDoc && (
          <div style={{ width: zoom > 1 ? `${Math.ceil(displayWidth)}px` : '100%' }}>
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

      {/* Subtle non-blocking Typing Thalaiva watermark */}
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

      {/* Floating Translucent Bottom Zoom & Page Pill */}
      {!missing && numPages > 0 && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/20 bg-[#05166E]/88 px-2 py-1 text-white shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z - 0.2))}
            aria-label="Zoom out"
            className="tap-press flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.0)}
            title="Reset zoom to Fit"
            className="tabular-nums tap-press rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-extrabold text-amber-200"
          >
            {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => clampZoom(z + 0.2))}
            aria-label="Zoom in"
            className="tap-press flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <span className="mx-0.5 h-4 w-px bg-white/25" />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="tabular-nums tap-press rounded-full px-2.5 py-1 text-[11.5px] font-extrabold text-white"
          >
            {currentPage}/{numPages}
          </button>
        </div>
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
                <p className="text-[11.5px] text-slate-500">Tap any section to jump</p>
              </div>
              <button
                type="button"
                aria-label="Close quick jump drawer"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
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
                  <span className="min-w-0 leading-snug">{u.label}</span>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11.5px] text-slate-600">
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
