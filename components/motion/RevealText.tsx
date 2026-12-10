'use client';

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';

/**
 * Lightweight text reveal — replaces the GSAP/SplitText stack (~70 KB gzip of
 * gsap + ScrollTrigger + SplitText plugin) with three small primitives:
 *
 *  • `useInView`   IntersectionObserver, one per element, disconnects on hit
 *  • CSS keyframes `vb-rise` / `vb-blur` (compositor-friendly: transform+opacity)
 *  • a `reveal-ghost` wrapper for above-the-fold text so the LCP element is
 *    server-rendered plain HTML and never waits on JavaScript
 *
 * Everything degrades: no IntersectionObserver, reduced motion, or blocked JS
 * still shows the text (see `.reveal-ghost` in globals.css).
 */

type Tag = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';

export interface RevealTextProps {
  text: string;
  as?: Tag;
  /** 'rise' = words drift up; 'blur' = words focus in; 'fade' = whole block. */
  effect?: 'rise' | 'blur' | 'fade';
  /** ms between words */
  stagger?: number;
  /** ms before the first word */
  delay?: number;
  className?: string;
  /** Keep the static text invisible until JS starts (hero only). */
  ghost?: boolean;
  /** Animate on mount instead of on scroll. */
  immediate?: boolean;
}

const WORD_STYLES: Record<'rise' | 'blur', (i: number, stagger: number, delay: number) => CSSProperties> = {
  rise: (i, stagger, delay) => ({ animationDelay: `${delay + i * stagger}ms` }),
  blur: (i, stagger, delay) => ({ animationDelay: `${delay + i * stagger}ms` }),
};

export function RevealText({
  text,
  as: Tag = 'p',
  effect = 'rise',
  stagger = 45,
  delay = 0,
  className = '',
  ghost = false,
  immediate = false,
}: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const words = useMemo(() => text.split(/(\s+)/).filter(Boolean), [text]);

  useEffect(() => {
    const el = ref.current;
    if (!el || immediate) return;

    if (typeof IntersectionObserver === 'undefined') {
      el.dataset.revealed = 'true';
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = 'true';
            io.disconnect();
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  if (effect === 'fade') {
    return (
      <Tag
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={ref as any}
        data-reveal={immediate ? 'now' : 'scroll'}
        className={`reveal-fade ${ghost ? 'reveal-ghost' : ''} ${className}`.trim()}
      >
        {text}
      </Tag>
    );
  }

  const wordClass = effect === 'rise' ? 'reveal-word-rise' : 'reveal-word-blur';

  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      data-reveal={immediate ? 'now' : 'scroll'}
      className={`${ghost ? 'reveal-ghost' : ''} ${className}`.trim()}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) =>
          /^\s+$/.test(word) ? (
            ' '
          ) : (
            <span
              key={`${word}-${i}`}
              className={wordClass}
              style={WORD_STYLES[effect](i, stagger, delay)}
            >
              {word}
            </span>
          ),
        )}
      </span>
    </Tag>
  );
}

export function useInView<T extends HTMLElement>(rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null);
  const shown = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          shown.current = true;
          el.dataset.revealed = 'true';
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return ref as React.RefObject<T>;
}

export default RevealText;
