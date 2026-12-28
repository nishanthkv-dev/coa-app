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

  if (!visual) return null;

  const clamp = (z: number) => Math.min(2.6, Math.max(1, +z.toFixed(2)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enlarged diagram: ${visual.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/88 backdrop-blur-xs"
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#05166E] px-3 py-2.5 text-white">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-extrabold leading-snug">
            {visual.title}
          </div>
          <div className="text-[11px] font-medium text-blue-200">
            From COA Theory Book · p. {visual.bookPage}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close enlarged visual"
          className="tap-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white active:bg-white/25"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Zoom Area */}
      <div className="shell-scroll flex min-h-0 flex-1 items-center justify-center overflow-auto p-3">
        <div
          className="rounded-2xl bg-white p-2 shadow-2xl transition-all duration-150"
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

      {/* Bottom Controls + Caption */}
      <div className="safe-pb shrink-0 border-t border-white/10 bg-slate-900/95 px-4 pt-2.5 text-white">
        <p className="text-center text-[12px] font-medium leading-snug text-slate-200">
          {visual.caption}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(z - 0.4))}
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="tap-press flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="tabular-nums tap-press inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-white/15 px-3 text-[11.5px] font-extrabold text-amber-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(z + 0.4))}
            disabled={zoom >= 2.6}
            aria-label="Zoom in"
            className="tap-press flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white disabled:opacity-40"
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
              className="tap-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-[11.5px] font-black text-[#05166E]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Open p. {visual.bookPage}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
