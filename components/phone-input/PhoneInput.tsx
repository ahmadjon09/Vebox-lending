'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { Check, Warning } from '@phosphor-icons/react/dist/ssr';
import { UZ as FlagUZ } from 'country-flag-icons/react/3x2';

/** Uzbek mobile operator prefixes (digits 1–2 of the national number). */
const OPERATOR_CODES = new Set([
  '33', '50', '55', '61', '62', '65', '66', '67', '69', '70', '71', '72',
  '73', '74', '75', '76', '77', '78', '79', '88', '90', '91', '93', '94',
  '95', '97', '98', '99',
]);

const GROUPS = [2, 3, 2, 2]; // 9 digits total: [XX] [XXX] [XX] [XX]
const TOTAL = 9;

export type PhoneState = {
  value: string; // 9 national digits or partial
  complete: boolean;
  valid: boolean;
  errorKey: null | 'errorPhone' | 'errorOperator' | 'errorIncomplete';
};

interface PhoneInputProps {
  label: string;
  hint: string;
  disabled?: boolean;
  errorMessages: Record<'errorPhone' | 'errorOperator' | 'errorIncomplete', string>;
  validMessage: string;
  onChange: (state: PhoneState) => void;
  shakeSignal?: number; // increment to trigger a shake (e.g. on failed submit)
}

function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

/** Normalises any pasted variant to 9 national digits. */
function normalisePasted(raw: string): string {
  let d = digitsOnly(raw);
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  if (d.length > 9 && d.startsWith('7')) d = d.slice(1);
  return d.slice(0, TOTAL);
}

export function PhoneInput({
  label,
  hint,
  disabled = false,
  errorMessages,
  validMessage,
  onChange,
  shakeSignal = 0,
}: PhoneInputProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(TOTAL).fill(''));
  const [shake, setShake] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const value = digits.join('');
    const complete = value.length === TOTAL;
    const operatorOk = complete && OPERATOR_CODES.has(value.slice(0, 2));
    const valid = complete && operatorOk;
    onChange({
      value,
      complete,
      valid,
      errorKey: complete ? (operatorOk ? null : 'errorOperator') : 'errorIncomplete',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits]);

  useEffect(() => {
    if (shakeSignal > 0) setShake((s) => s + 1);
  }, [shakeSignal]);

  const focusAt = useCallback((idx: number) => {
    const el = inputs.current[Math.max(0, Math.min(TOTAL - 1, idx))];
    el?.focus();
    el?.select();
  }, []);

  const fillFrom = useCallback(
    (startIdx: number, digitChars: string) => {
      setDigits((prev) => {
        const next = [...prev];
        let i = startIdx;
        for (const ch of digitChars) {
          if (i >= TOTAL) break;
          next[i] = ch;
          i += 1;
        }
        return next;
      });
      const nextIdx = Math.min(TOTAL - 1, startIdx + digitChars.length);
      requestAnimationFrame(() => focusAt(nextIdx));
    },
    [focusAt],
  );

  function handleChange(idx: number, raw: string) {
    const d = digitsOnly(raw);
    if (!d) {
      setDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }
    // multi-char (autofill / programmatic insert) — normalise and spread
    if (d.length > 1) {
      fillFrom(idx, normalisePasted(raw));
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[idx] = d;
      return next;
    });
    if (idx < TOTAL - 1) requestAnimationFrame(() => focusAt(idx + 1));
  }

  function handleKeyDown(idx: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (digits[idx] === '' && idx > 0) {
        e.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[idx - 1] = '';
          return next;
        });
        focusAt(idx - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(idx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(idx + 1);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusAt(TOTAL - 1);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = normalisePasted(e.clipboardData.getData('text'));
    if (!pasted) return;
    const idx = e.currentTarget.dataset.idx ? Number(e.currentTarget.dataset.idx) : 0;
    fillFrom(idx, pasted);
  }

  const value = digits.join('');
  const complete = value.length === TOTAL;
  const operatorOk = complete && OPERATOR_CODES.has(value.slice(0, 2));
  const showError = complete && !operatorOk;

  // build group cells: [XX] [XXX] [XX] [XX]
  const cells: React.ReactNode[] = [];
  let cursor = 0;
  GROUPS.forEach((count, g) => {
    cells.push(
      <div key={`g-${g}`} className="flex min-w-0 items-center gap-1 sm:gap-1.5">
        {Array.from({ length: count }, (_, i) => {
          const idx = cursor + i;
          return (
            <input
              key={idx}
              ref={(el) => {
                inputs.current[idx] = el;
              }}
              data-idx={idx}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? 'tel-national' : 'off'}
              aria-label={`${label} ${idx + 1}/${TOTAL}`}
              maxLength={2}
              disabled={disabled}
              value={digits[idx] ?? ''}
              placeholder="0"
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              onFocus={(e) => {
                setFocused(idx);
                e.target.select();
              }}
              onBlur={() => setFocused(null)}
              className={`phone-cell h-11 w-4 min-w-0 flex-1 sm:w-10 rounded-lg border text-center text-base font-semibold text-paper outline-none transition-all duration-150 sm:h-12 sm:max-w-11 ${
                showError
                  ? 'border-danger/70 bg-danger/8'
                  : complete && operatorOk
                    ? 'border-accent/50 bg-accent/8'
                    : focused === idx
                      ? 'border-accent bg-accent/8 shadow-[0_0_0_3px_rgba(195,245,60,0.14)]'
                      : 'border-hairline-strong bg-glass hover:border-muted-2'
              }`}
            />
          );
        })}
      </div>,
    );
    cursor += count;
    if (g < GROUPS.length - 1) {
      cells.push(
        <span key={`sep-${g}`} className="h-6 w-px bg-hairline-strong" aria-hidden />,
      );
    }
  });

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-sm font-semibold text-paper">{label}</label>
        <span className="shrink-0 text-xs text-muted-2">{hint}</span>
      </div>
      <div
        role="group"
        aria-label={label}
        className={`mt-2.5 flex w-full items-center gap-1.5 sm:gap-2 ${
          shake > 0 ? 'animate-[shake_0.4s_ease]' : ''
        }`}
        onAnimationEnd={() => setShake(0)}
      >
        {/* +998 prefix chip with the library flag */}
        <span className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-hairline-strong bg-glass px-2.5 text-base font-semibold text-paper sm:h-12 sm:px-3">
          {FlagUZ ? <FlagUZ title="Uzbekistan" /> : null}
          <span className="tracking-tight">+998</span>
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">{cells}</div>
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center"
          aria-live="polite"
        >
          {complete && operatorOk ? (
            <Check size={20} weight="bold" className="text-accent" aria-label="ok" />
          ) : showError ? (
            <Warning size={19} weight="bold" className="text-danger" aria-label="error" />
          ) : null}
        </span>
      </div>
      <p className="mt-2 min-h-5 text-xs" aria-live="polite">
        {showError ? (
          <span className="text-danger">{errorMessages.errorOperator}</span>
        ) : value.length > 0 && !complete ? (
          <span className="text-muted-2">{errorMessages.errorIncomplete}</span>
        ) : complete && operatorOk ? (
          <span className="text-accent">{validMessage}</span>
        ) : null}
      </p>
    </div>
  );
}
