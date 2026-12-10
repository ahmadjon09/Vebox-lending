'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react';
import { Check, Warning } from '@phosphor-icons/react/dist/ssr';

/**
 * Uzbek phone input.
 *
 * One real <input> (native autofill, one tab stop, screen readers announce the
 * whole number) that shows the number live-formatted as `90 123 45 67`.
 * Parsing is forgiving: `998 90 123 45 67`, `+998-90-123-45-67`, `8 90 …`,
 * `90 1234567` all normalise to the same 9 national digits.
 */

/** Uzbek mobile operator prefixes (first two national digits). */
const OPERATOR_CODES = new Set([
  '33', '50', '55', '61', '62', '65', '66', '67', '69', '70', '71', '72',
  '73', '74', '75', '76', '77', '78', '79', '88', '90', '91', '93', '94',
  '95', '97', '98', '99',
]);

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
  shakeSignal?: number;
}

/** Keep only digits, drop the country/trunk prefix, cap at 9. */
export function normalisePhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  while (d.length > TOTAL) {
    if (d.startsWith('998')) {
      d = d.slice(3);
      continue;
    }
    if (d.startsWith('8') && d.length >= 10) {
      d = d.slice(1);
      continue;
    }
    d = d.slice(0, TOTAL);
  }
  return d.slice(0, TOTAL);
}

/** 901234567 → "90 123 45 67" (progressively, while typing). */
export function formatPhone(digits: string): string {
  const parts: string[] = [];
  const groups = [2, 3, 2, 2];
  let cursor = 0;
  for (const size of groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }
  return parts.join(' ');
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
  const [digits, setDigits] = useState('');
  const [focused, setFocused] = useState(false);
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const complete = digits.length === TOTAL;
  const operatorOk = complete && OPERATOR_CODES.has(digits.slice(0, 2));
  const valid = complete && operatorOk;
  const showError = digits.length > 0 && complete && !operatorOk;

  useEffect(() => {
    onChangeRef.current({
      value: digits,
      complete,
      valid,
      errorKey: valid ? null : complete ? 'errorOperator' : 'errorIncomplete',
    });
  }, [digits, complete, valid]);

  useEffect(() => {
    if (shakeSignal > 0) setShake((s) => s + 1);
  }, [shakeSignal]);

  const apply = useCallback((raw: string) => {
    setDigits(normalisePhone(raw));
  }, []);

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    apply(e.clipboardData.getData('text'));
  }

  const formatted = formatPhone(digits);

  // Keep the caret at the end while typing/appending; deletions keep their spot.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || document.activeElement !== el) return;
    const end = el.value.length;
    if (el.selectionStart !== end && el.selectionEnd === end) {
      el.setSelectionRange(end, end);
    }
  }, [formatted]);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="phone-national" className="text-sm font-semibold text-paper">
          {label}
        </label>
        <span className="shrink-0 text-xs text-muted-2">{hint}</span>
      </div>

      <div
        className={`mt-2.5 flex h-12 w-full items-center gap-2 rounded-xl border bg-glass px-3 transition-colors duration-150 ${
          shake > 0 ? 'animate-[shake_0.4s_ease]' : ''
        } ${
          showError
            ? 'border-danger/70'
            : valid
              ? 'border-accent/60'
              : focused
                ? 'border-accent shadow-[0_0_0_3px_rgba(53,230,255,0.14)]'
                : 'border-hairline-strong hover:border-muted-2'
        }`}
        onAnimationEnd={() => setShake(0)}
      >
        <span className="flex shrink-0 items-center gap-1.5 border-r border-hairline pr-2.5 text-sm font-semibold text-paper">
          <span aria-hidden className="text-base leading-none">
            🇺🇿
          </span>
          +998
        </span>

        <input
          ref={inputRef}
          id="phone-national"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          disabled={disabled}
          value={formatted}
          aria-label={label}
          aria-invalid={showError || undefined}
          aria-describedby="phone-help"
          placeholder="90 123 45 67"
          onPaste={handlePaste}
          onChange={(e) => apply(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="phone-cell min-w-0 flex-1 bg-transparent font-mono text-base font-semibold tracking-wide text-paper outline-none placeholder:font-sans placeholder:text-muted-2"
        />

        <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden>
          {valid ? (
            <Check size={18} weight="bold" className="text-accent" />
          ) : showError ? (
            <Warning size={17} weight="bold" className="text-danger" />
          ) : null}
        </span>
      </div>

      <p id="phone-help" className="mt-2 min-h-5 text-xs" aria-live="polite">
        {showError ? (
          <span className="text-danger">{errorMessages.errorOperator}</span>
        ) : digits.length > 0 && !complete ? (
          <span className="text-muted-2">{errorMessages.errorIncomplete}</span>
        ) : valid ? (
          <span className="text-accent">{validMessage}</span>
        ) : null}
      </p>
    </div>
  );
}
