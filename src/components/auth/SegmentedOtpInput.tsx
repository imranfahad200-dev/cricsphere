import React, { useRef } from 'react';

interface SegmentedOtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  length?: number;
  autoFocus?: boolean;
  hasError?: boolean;
}

export const SegmentedOtpInput: React.FC<SegmentedOtpInputProps> = ({
  value,
  onChange,
  disabled = false,
  length = 6,
  autoFocus = true,
  hasError = false,
}) => {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const focusBox = (index: number) => {
    const target = inputsRef.current[Math.max(0, Math.min(length - 1, index))];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleChange = (index: number, rawInput: string) => {
    const clean = rawInput.replace(/\D/g, '');
    if (!clean) {
      const next = digits.slice();
      next[index] = '';
      onChange(next.join(''));
      return;
    }

    // Supports OS / browser SMS autofill or multi-character input
    if (clean.length > 1) {
      const pasted = clean.slice(0, length);
      onChange(pasted);
      focusBox(Math.min(length - 1, pasted.length - 1));
      return;
    }

    const next = digits.slice();
    next[index] = clean[0];
    onChange(next.join(''));
    if (index < length - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = '';
        onChange(next.join(''));
      } else if (index > 0) {
        const next = digits.slice();
        next[index - 1] = '';
        onChange(next.join(''));
        focusBox(index - 1);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusBox(index - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      focusBox(index + 1);
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedDigits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pastedDigits) return;
    e.preventDefault();
    onChange(pastedDigits);
    focusBox(Math.min(length - 1, pastedDigits.length - 1));
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5" role="group" aria-label="6-digit SMS verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={index === 0 ? length : 1}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Verification digit ${index + 1} of ${length}`}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          className={`h-12 sm:h-13 w-full rounded-xl bg-slate-950 border text-center font-mono tabular-nums text-lg font-bold text-white transition focus:outline-none focus:ring-2 ${
            hasError
              ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
              : digit
              ? 'border-emerald-500/60 focus:border-emerald-400 focus:ring-emerald-500/25'
              : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-500/25'
          } disabled:opacity-50`}
        />
      ))}
    </div>
  );
};
