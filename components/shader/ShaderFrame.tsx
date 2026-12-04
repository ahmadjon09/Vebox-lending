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

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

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
  }, []);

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
          className="absolute inset-0 h-full w-full"
        />
      ) : null}
      {children}
    </div>
  );
}
