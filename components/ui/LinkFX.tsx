'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';

interface LinkFXProps {
  href: string;
  children: ReactNode;
  className?: string;
  locale?: SiteLocale;
  external?: boolean;
  trailing?: ReactNode;
  /**
   * Scramble-on-hover strength: how many animation steps the text takes to
   * settle. `0` disables it for values that must stay readable at all costs
   * (phone numbers, e-mail). Defaults to 18.
   */
  scramble?: number;
}

const POOL = 'ABCDEFGHIKLMNOPRSTUVXYZabcdefghiklmnoprstuvxyz0123456789#$%&*+=/<>';
const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * Animated link: accent underline sweep on hover + a short "decrypt" scramble of
 * the label that settles back to the real text. Runs on hover/focus only, via
 * requestAnimationFrame on `textContent` (no re-render per frame) and no
 * animation library — the server-rendered label is always plain text, so SEO
 * and accessibility never depend on it.
 */
export function LinkFX({
  href,
  children,
  className = '',
  locale,
  external,
  trailing,
  scramble = 18,
}: LinkFXProps) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    const el = labelRef.current;
    if (el) el.textContent = el.dataset.text ?? el.textContent;
  }, []);

  const run = useCallback(() => {
    const el = labelRef.current;
    if (!el || scramble <= 0 || reduced()) return;
    const original = el.dataset.text ?? el.textContent ?? '';
    el.dataset.text = original;
    if (!original.trim()) return;

    stop();
    const steps = scramble;
    let step = 0;
    const start = performance.now();
    const duration = 90 + steps * 16; // ~380 ms at the default strength

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      step = Math.floor(progress * steps);
      const settled = Math.floor(progress * original.length);
      let out = '';
      for (let i = 0; i < original.length; i += 1) {
        const char = original[i];
        if (i < settled || char === ' ' || char === '\u00a0') out += char;
        else out += POOL[(i * 7 + step * 13 + Math.floor(now / 16)) % POOL.length];
      }
      el.textContent = out;
      if (progress < 1) frame.current = requestAnimationFrame(tick);
      else {
        frame.current = 0;
        el.textContent = original;
      }
    };

    frame.current = requestAnimationFrame(tick);
  }, [scramble, stop]);

  useEffect(() => stop, [stop]);

  const inner = (
    <>
      <span className="relative">
        <span ref={labelRef} data-text={typeof children === 'string' ? children : undefined}>
          {children}
        </span>
        <span
          aria-hidden
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100"
        />
      </span>
      {trailing}
    </>
  );

  const cls = `group relative inline-flex items-center gap-1.5 transition-colors duration-150 ${className}`;

  if (external) {
    return (
      <a
        href={href}
        className={cls}
        rel="noopener noreferrer"
        target={href.startsWith('http') ? '_blank' : undefined}
        onPointerEnter={run}
        onFocus={run}
        onPointerLeave={stop}
        onBlur={stop}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link
      href={href}
      locale={locale}
      className={cls}
      onPointerEnter={run}
      onFocus={run}
      onPointerLeave={stop}
      onBlur={stop}
    >
      {inner}
    </Link>
  );
}
