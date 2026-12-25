import React, { useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';

interface MobileDigitInputProps {
  value: string;
  onChange: (digits: string) => void;
  disabled?: boolean;
  label?: string;
}

export function normalizeIndianMobile(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function isValidIndianMobile(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits);
}

export const MobileDigitInput: React.FC<MobileDigitInputProps> = ({
  value,
  onChange,
  disabled = false,
  label = 'Mobile Number',
}) => {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const clean = normalizeIndianMobile(value);
  const chars = Array.from({ length: 10 }, (_, i) => clean[i] ?? '');
  const isComplete = clean.length === 10;
  const isValid = isValidIndianMobile(clean);
  const showInvalid = isComplete && !isValid;

  const setDigitAt = (index: number, digit: string) => {
    const arr = Array.from({ length: 10 }, (_, i) => clean[i] ?? '');
    arr[index] = digit;
    onChange(arr.join('').slice(0, 10));
  };

  const focusBox = (index: number) => {
    const el = inputRefs.current[Math.max(0, Math.min(9, index))];
    el?.focus();
    el?.select?.();
  };

  const handleChange = (index: number, raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    if (!digitsOnly) {
      setDigitAt(index, '');
      return;
    }
    // Paste or multi-digit autofill inside a single box
    if (digitsOnly.length > 1) {
      const normalized = normalizeIndianMobile(raw);
      onChange(normalized);
      focusBox(Math.min(9, normalized.length));
      return;
    }
    setDigitAt(index, digitsOnly[0]);
    if (index < 9) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!chars[index] && index > 0) {
        e.preventDefault();
        setDigitAt(index - 1, '');
        focusBox(index - 1);
      } else if (chars[index]) {
        e.preventDefault();
        setDigitAt(index, '');
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === 'ArrowRight' && index < 9) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text') || '';
    const normalized = normalizeIndianMobile(pasted);
    if (!normalized) return;
    onChange(normalized);
    focusBox(Math.min(9, normalized.length - 1));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-600">
          {label}
          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-black text-[#05166E] ring-1 ring-indigo-200">
            +91
          </span>
        </span>
        {isValid && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Valid
          </span>
        )}
      </div>

      <div className="grid grid-cols-10 gap-1">
        {chars.map((ch, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={10}
            autoComplete={idx === 0 ? 'tel-national' : 'off'}
            disabled={disabled}
            value={ch}
            aria-label={`Mobile digit ${idx + 1}`}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={`tabular-nums h-11 w-full min-w-0 rounded-lg border-2 px-0 text-center text-sm font-black outline-none transition-all disabled:opacity-50 ${
              isValid
                ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950 focus:ring-2 focus:ring-emerald-200'
                : showInvalid
                  ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:ring-2 focus:ring-rose-200'
                  : ch
                    ? 'border-[#05166E]/60 bg-indigo-50/40 text-slate-900 focus:border-[#05166E] focus:ring-2 focus:ring-indigo-200'
                    : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-[#05166E] focus:bg-white focus:ring-2 focus:ring-indigo-200'
            }`}
          />
        ))}
      </div>

      {showInvalid ? (
        <p className="text-[11.5px] font-semibold text-rose-600">
          Please enter a valid 10-digit Indian mobile number (starts with 6, 7, 8, or 9).
        </p>
      ) : (
        <p className="text-[11px] font-medium text-slate-500">
          {PLAY_STORE_READER_MODE
            ? 'Enter 10 digits or paste your number directly (for exam updates & student support).'
            : 'Enter 10 digits or paste your number directly (for exam updates & receipts).'}
        </p>
      )}
    </div>
  );
};
