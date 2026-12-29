import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Loader2, Share2 } from 'lucide-react';
import {
  buildScorecardShareText,
  copyScorecardSummary,
  downloadScorecardPng,
  shareScorecardOnWhatsApp,
  type ScorecardShareInput,
} from '../lib/scorecardShare';

interface ShareScorecardBarProps {
  payload: ScorecardShareInput;
}

export const ShareScorecardBar: React.FC<ShareScorecardBarProps> = ({ payload }) => {
  const [busyAction, setBusyAction] = useState<'share' | 'download' | null>(null);
  const [copied, setCopied] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const shareText = useMemo(() => buildScorecardShareText(payload), [payload]);

  const handleWhatsAppShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    setStatusNote(null);
    try {
      const outcome = await shareScorecardOnWhatsApp(payload);
      if (outcome === 'shared_file') {
        setStatusNote('Scorecard ready to share!');
      } else if (outcome === 'opened_whatsapp') {
        setStatusNote('WhatsApp opened with your score summary.');
      }
    } catch {
      setStatusNote('Could not share right now. Try Download Card.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownload = async () => {
    if (busyAction) return;
    setBusyAction('download');
    setStatusNote(null);
    try {
      await downloadScorecardPng(payload);
      setStatusNote('Saved coa-topper-scorecard.png');
    } catch {
      setStatusNote('Could not generate scorecard image.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopy = async () => {
    setStatusNote(null);
    const ok = await copyScorecardSummary(shareText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setStatusNote('Copy unavailable on this device.');
    }
  };

  return (
    <div
      data-testid="share-scorecard-bar"
      className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white p-3.5 shadow-xs"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-emerald-900">
          Share Your Score Card
        </span>
        <span className="text-[11px] font-semibold text-emerald-800">
          1080×1080 PNG
        </span>
      </div>

      <button
        type="button"
        onClick={() => void handleWhatsAppShare()}
        disabled={busyAction !== null}
        className="tap-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-[13px] font-extrabold text-white shadow-sm transition-transform hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-70"
      >
        {busyAction === 'share' ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
        <span>Share on WhatsApp</span>
      </button>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={busyAction !== null}
          className="tap-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[12px] font-bold text-slate-800 transition-transform hover:bg-slate-50 active:scale-[0.98] disabled:opacity-70"
        >
          {busyAction === 'download' ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
          ) : (
            <Download className="h-4 w-4 text-slate-700" />
          )}
          <span>Download Card</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="tap-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[12px] font-bold text-slate-800 transition-transform hover:bg-slate-50 active:scale-[0.98]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-700" />
              <span className="text-emerald-800">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-slate-700" />
              <span>Copy Summary</span>
            </>
          )}
        </button>
      </div>

      {statusNote && (
        <p className="mt-2 text-center text-[11.5px] font-semibold text-emerald-900">
          {statusNote}
        </p>
      )}
    </div>
  );
};
