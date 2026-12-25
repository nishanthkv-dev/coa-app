import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMsg: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMsg: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMsg: error?.message || 'Unexpected display error.',
    };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('[COA ErrorBoundary]', error);
    }
  }

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="app-screen-h flex w-full flex-col items-center justify-center bg-[#F6F8FC] p-6 text-center text-slate-900">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-lg font-extrabold">Something went wrong</h1>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-600">
          Your scores, streaks, and reading progress are safely saved on this device. Tap below to reload cleanly.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="tap-press mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#05166E] px-6 text-sm font-extrabold text-white shadow-md"
        >
          <RotateCcw className="h-4 w-4" /> Reload App
        </button>
      </div>
    );
  }
}
