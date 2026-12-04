'use client';

import { useEffect, useRef } from 'react';

/**
 * Desktop-only momentum scrolling + a thin scroll progress bar.
 * Wheel input is lerped into window.scrollTo so native scrolling, position:fixed
 * and accessibility stay intact. External scrolls (keyboard, anchors,
 * programmatic) are adopted instead of fought. Disabled for touch devices and
 * prefers-reduced-motion.
 */
export function SmoothScroll() {
  const raf = useRef<number>(0);
  const target = useRef<number>(0);
  const current = useRef<number>(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (reduced || !fine) return;

    target.current = window.scrollY;
    current.current = window.scrollY;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch zoom
      const max = document.documentElement.scrollHeight - window.innerHeight;
      // Sync with the real position first so external scrolls are never fought.
      if (Math.abs(window.scrollY - current.current) > 4) {
        target.current = window.scrollY;
        current.current = window.scrollY;
      }
      target.current = Math.min(max, Math.max(0, target.current + e.deltaY));
      e.preventDefault();
    };

    const loop = () => {
      const y = window.scrollY;
      // Adopt external scrolls (keyboard, anchors, programmatic) instead of
      // snapping the page back to our own target.
      if (Math.abs(y - current.current) > 64) {
        target.current = y;
        current.current = y;
      }
      current.current += (target.current - current.current) * 0.11;
      if (Math.abs(target.current - current.current) < 0.35) {
        current.current = target.current;
      }
      if (Math.abs(window.scrollY - current.current) > 0.35) {
        window.scrollTo({ top: current.current, left: 0, behavior: 'instant' });
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-accent/80"
      style={{
        transform: `scaleX(var(--scroll-progress, 0))`,
        transition: 'transform 80ms linear',
      }}
      ref={(el) => {
        if (!el) return;
        const update = () => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          el.style.setProperty('--scroll-progress', String(max > 0 ? window.scrollY / max : 0));
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
      }}
    />
  );
}
