'use client';

import { useEffect } from 'react';

/**
 * Above-the-fold text is rendered server-side as plain HTML but starts at
 * `opacity: 0.001` (`.reveal-ghost`) so the first paint is not a flash of
 * unanimated text. This tiny component is the only thing that has to run for
 * the content to become visible: it flips `html.reveal-ready` on the first
 * frame after hydration.
 *
 * If JS never runs (blocked, slow network, crawler), a CSS-independent
 * `<noscript>` rule and a 1.2 s timer both drop the ghost class, so the page is
 * always readable — animations are a bonus, never a requirement.
 */
export function RevealFailsafe() {
  useEffect(() => {
    const root = document.documentElement;
    const show = () => root.classList.add('reveal-ready');
    const raf = requestAnimationFrame(show);
    // Failsafe: never keep content hidden for longer than a second.
    const timer = window.setTimeout(() => root.classList.add('reveal-ghost-off'), 1200);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, []);

  return (
    <noscript>
      <style>{`.reveal-ghost{opacity:1 !important}`}</style>
    </noscript>
  );
}
