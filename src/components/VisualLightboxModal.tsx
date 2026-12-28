import React, { useEffect, useState } from 'react';
import { BookOpen, Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { TheoryBookVisual } from '../lib/theoryBookVisuals';

interface VisualLightboxModalProps {
  visual: TheoryBookVisual | null;
  onClose: () => void;
  onOpenBookPage?: (page: number) => void;
  bookUnlocked?: boolean;
}

export const VisualLightboxModal: React.FC<VisualLightboxModalProps> = ({
  visual,
  onClose,
  onOpenBookPage,
  bookUnlocked = false,
}) => {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
  }, [visual?.id]);

  useEffect(() => {
    if (!visual) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visual, onClose]);

  if (!visual) return null;

  const clamp = (z: number) => Math.min(2.6, Math.max(1, +z.toFixed(2)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enlarged diagram: ${visual.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/92 backdrop-blur-xs"
    >
      {/* Top Bar (safe-pt outer wrapper so Android status bar never overlaps controls) */}
      <div className="safe-pt shrink-0 border-b border-white/15 bg-[#05166E] text-white shadow-sm">
        <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 rounded-md bg-white/15 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-200">
                {visual.type}
              </span>
              <span className="truncate text-[11.5px] font-semibold text-blue-100">
                Theory Book · p. {visual.bookPage}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[14px] font-extrabold leading-snug text-white">
              {visual.title}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enlarged visual"
            className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 active:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Zoom Area */}
      <div className="shell-scroll flex min-h-0 flex-1 items-center justify-center overflow-auto p-3.5">
        <div
          onDoubleClick={() => setZoom((z) => (z > 1.2 ? 1 : 1.8))}
          className="rounded-2xl bg-white p-2.5 shadow-2xl ring-1 ring-white/10 transition-all duration-150"
          style={{
            width: zoom === 1 ? '100%' : `${Math.round(zoom * 100)}%`,
            maxWidth: zoom === 1 ? '720px' : 'none',
          }}
        >
          <img
            src={visual.src}
            alt={visual.title}
            className="block h-auto w-full select-none rounded-xl object-contain"
          />
        </div>
      </div>

      {/* Bottom Controls + Caption (safe-pb outer wrapper clears Android gesture bar) */}
      <div className="safe-pb shrink-0 border-t border-white/15 bg-slate-900/98 text-white">
        <div className="px-4 pb-1 pt-3">
          <p className="mx-auto max-w-xl text-center text-[12.5px] font-medium leading-relaxed text-slate-100">
            {visual.caption}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 pb-1">
            <button
              type="button"
              onClick={() => setZoom((z) => clamp(z - 0.4))}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="tap-press flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/15 disabled:opacity-35"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom to 100%"
              className="tabular-nums tap-press inline-flex min-h-[44px] min-w-[84px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 text-[12px] font-extrabold text-amber-200 ring-1 ring-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clamp(z + 0.4))}
              disabled={zoom >= 2.6}
              aria-label="Zoom in"
              className="tap-press flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/15 disabled:opacity-35"
            >
              <Plus className="h-4 w-4" />
            </button>
            {onOpenBookPage && bookUnlocked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBookPage(visual.bookPage);
                }}
                className="tap-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-[12px] font-black text-[#05166E] shadow-xs"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open p. {visual.bookPage}
              </button>
            )}
          </div>
          <p className="mt-1 text-center text-[11px] font-medium text-slate-400">
            Double-tap diagram or use − / + to inspect details
          </p>
        </div>
      </div>
    </div>
  );
};
