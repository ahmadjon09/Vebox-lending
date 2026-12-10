'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';

export type ShaderVariant = 'home' | 'services' | 'projects' | 'contact' | 'privacy';

interface ShaderFrameProps {
  /** Lazily imported shader component (reactbits background) */
  Shader: ComponentType<Record<string, unknown>>;
  shaderProps?: Record<string, unknown>;
  variant: ShaderVariant;
  className?: string;
  children?: ReactNode;
}

function canRunWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGL2RenderingContext && canvas.getContext('webgl2'),
    );
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Hosts a WebGL shader background with the project's performance rules:
 *  - never on the critical path: it mounts only after the first real intent
 *    (pointer move / scroll), so the hero paints before any WebGL work
 *  - renders only while visible (IntersectionObserver → rAF pauses)
 *  - static CSS gradient fallback for reduced motion, weak devices, no WebGL
 *  - DPR capped at 1.5
 *  - the shader module itself is passed already dynamically imported (ssr:false)
 */
export function ShaderFrame({
  Shader,
  shaderProps,
  variant,
  className,
  children,
}: ShaderFrameProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(false);
  const [intent, setIntent] = useState(false);

  // Defer the WebGL module until the visitor actually interacts (or 1.8 s pass).
  useEffect(() => {
    let done = false;
    const fire = () => {
      if (done) return;
      done = true;
      setIntent(true);
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', fire);
      window.removeEventListener('pointerdown', fire);
      window.removeEventListener('scroll', fire);
      window.removeEventListener('keydown', fire);
      clearTimeout(timer);
    };
    const timer = window.setTimeout(fire, 1800);
    window.addEventListener('pointermove', fire, { passive: true, once: true });
    window.addEventListener('pointerdown', fire, { passive: true, once: true });
    window.addEventListener('scroll', fire, { passive: true, once: true });
    window.addEventListener('keydown', fire, { once: true });
    return cleanup;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !intent) return;

    const weak =
      (navigator.hardwareConcurrency ?? 8) <= 4 || !canRunWebGL();
    if (weak || prefersReducedMotion()) {
      setActive(false);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false;
        setInView(visible);
        setActive(visible);
      },
      { rootMargin: '80px' },
    );
    io.observe(host);
    return () => io.disconnect();
  }, [intent]);

  return (
    <div
      ref={hostRef}
      className={`absolute inset-0 overflow-hidden gradient-fallback-${variant} ${className ?? ''}`}
      aria-hidden="true"
    >
      {active && inView ? (
        <Shader
          paused={!inView}
          {...shaderProps}
          intro
          className="absolute inset-0 h-full w-full"
        />
      ) : null}
      {children}
    </div>
  );
}
