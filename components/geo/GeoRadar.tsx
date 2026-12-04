'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { X } from '@phosphor-icons/react/dist/ssr';

interface GeoPayload {
  city?: string;
  country?: string;
  timezone?: string;
  colo?: string;
  latencyMs?: number;
  ok: boolean;
}

/**
 * The "wow" block under the hero: a short terminal/radar style reveal driven
 * by Cloudflare request.cf data (via /api/geo) plus real Performance timings.
 *
 * Privacy rules (enforced):
 *  - no IP is shown, stored or logged anywhere;
 *  - no cookies/identifiers are created by this block;
 *  - reserved height so LCP/CLS never suffer; on any failure the block
 *    quietly hides itself.
 */
export function GeoRadar() {
  const t = useTranslations('geo');
  const locale = useLocale();
  const [data, setData] = useState<GeoPayload | null>(null);
  const [step, setStep] = useState(0);
  const [closed, setClosed] = useState(false);
  const [loadSeconds, setLoadSeconds] = useState<number | null>(null);
  const [screen, setScreen] = useState<{ w: number; h: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Real load time from PerformanceNavigationTiming.
    try {
      const nav = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (nav && nav.loadEventEnd > 0) {
        setLoadSeconds(Math.max(0.1, Math.round((nav.loadEventEnd / 1000) * 10) / 10));
      } else {
        const fallback = Math.max(0.1, Math.round((performance.now() / 1000) * 10) / 10);
        setLoadSeconds(fallback);
      }
    } catch {
      /* keep null — the line just won't render */
    }
    setScreen({ w: window.screen.width, h: window.screen.height });

    const ctrl = new AbortController();
    const t0 = performance.now();
    fetch('/api/geo', { signal: ctrl.signal, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: GeoPayload | null) => {
        if (json && json.ok) {
          // Real round-trip measurement of this request — not an estimate.
          const rtt = Math.max(1, Math.round(performance.now() - t0));
          setData({ ...json, latencyMs: rtt });
        }
      })
      .catch(() => {
        /* VPN/unknown — silently keep the block hidden */
      });
    return () => {
      ctrl.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // 2–3s staged reveal.
  useEffect(() => {
    if (!data || closed) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStep(4);
      return;
    }
    const schedule = [
      setTimeout(() => setStep(1), 150),
      setTimeout(() => setStep(2), 900),
      setTimeout(() => setStep(3), 1700),
      setTimeout(() => setStep(4), 2500),
    ];
    timerRef.current = null;
    return () => schedule.forEach(clearTimeout);
  }, [data, closed]);

  if (closed) return null;

  const hour = new Date().getHours();
  const greeting =
    hour < 5
      ? t('greetingNight')
      : hour < 12
        ? t('greetingMorning')
        : hour < 18
          ? t('greetingDay')
          : t('greetingEvening');

  const place =
    locale === 'en'
      ? (data?.city ?? data?.country ?? '')
      : (data?.city ?? data?.country ?? '');

  const visible = data && step > 0;

  return (
    <div
      className="relative mb-10 rounded-2xl hairline glass overflow-hidden"
      style={{ minHeight: 168 }}
      aria-live="polite"
    >
      {/* radar sweep decoration */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-40 opacity-20"
        style={{
          background:
            'radial-gradient(circle at 70% 50%, var(--color-accent) 0%, transparent 60%)',
        }}
        aria-hidden
      />
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label={t('dismiss')}
        className="absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hairline text-muted hover:text-paper"
      >
        <X size={15} aria-hidden />
      </button>

      <div className="p-5 pr-12 sm:p-6 sm:pr-14">
        {!visible ? (
          <div className="flex h-[120px] items-center gap-3 text-sm text-muted-2">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden />
            <span className="font-mono text-xs tracking-widest uppercase">
              {t('radar')}…
            </span>
          </div>
        ) : (
          <ul className="space-y-2.5 font-mono text-[13px] leading-relaxed">
            <li
              className={`text-paper transition-all duration-500 ${step >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
            >
              <span className="text-accent">$</span>{' '}
              {place
                ? t('fromPlace', { place })
                : t('fromPlaceUnknown')}
              <span className="text-muted"> — {greeting}</span>
            </li>
            {data?.colo ? (
              <li
                className={`text-muted transition-all duration-500 ${step >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
              >
                <span className="text-accent">›</span>{' '}
                {t('nearest', { colo: data.colo })}
                {typeof data.latencyMs === 'number' ? (
                  <span className="text-muted-2">
                    {' '}
                    · {t('ping', { ms: data.latencyMs })}
                  </span>
                ) : null}
              </li>
            ) : null}
            {loadSeconds !== null ? (
              <li
                className={`text-muted transition-all duration-500 ${step >= 3 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
              >
                <span className="text-accent">›</span>{' '}
                {t('loadTime', { sec: loadSeconds.toFixed(1) })}
                {screen ? (
                  <span className="text-muted-2">
                    {' '}
                    · {t('screen', { w: screen.w, h: screen.h })}
                  </span>
                ) : null}
              </li>
            ) : null}
            <li
              className={`pt-1 text-[11px] text-muted-2 transition-opacity duration-700 ${step >= 4 ? 'opacity-100' : 'opacity-0'}`}
            >
              {t('privacyNote')}
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
