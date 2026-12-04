'use client';

import dynamic from 'next/dynamic';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Compass, House, Stack } from '@phosphor-icons/react/dist/ssr';
import GlitchText from '@/components/reactbits/text/GlitchText';
import ScrollReveal from '@/components/reactbits/text/ScrollReveal';
import Magnet from '@/components/reactbits/animations/Magnet';
import ShinyText from '@/components/reactbits/text/ShinyText';

const DotGrid = dynamic(() => import('@/components/reactbits/backgrounds/DotGrid'), {
  ssr: false,
});
const Noise = dynamic(() => import('@/components/reactbits/animations/Noise'), {
  ssr: false,
});

export default function NotFound() {
  const t = useTranslations('notFound');
  const locale = useLocale();

  return (
    <section className="relative flex min-h-[86svh] items-center overflow-hidden pt-24">
      <div className="gradient-fallback-projects absolute inset-0" aria-hidden />

      {/* cursor-reactive dot field */}
      <div className="pointer-events-none absolute inset-0 opacity-40 mix-blend-screen" aria-hidden>
        <DotGrid
          dotSize={2.4}
          gap={26}
          baseColor="#1c2418"
          activeColor="#c3f53c"
          proximity={110}
          strength={0.16}
          glow={0.6}
          mouseInteraction
          clickShock
          paused={false}
          dpr={1.5}
          fade={0.5}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay" aria-hidden>
        <Noise opacity={0.55} size={1.1} fps={22} blendMode="overlay" contrast={200} colored={false} />
      </div>

      {/* drifting accent glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[110px] animate-[drift_14s_ease-in-out_infinite_alternate]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-16 sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full hairline glass px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">
          <Compass size={14} aria-hidden />
          404
        </p>

        {/* giant glitch numeral */}
        <div className="mt-4 select-none" aria-hidden>
          <GlitchText
            className="font-display text-[clamp(5.5rem,21vw,15rem)] leading-[0.92] font-semibold tracking-tight text-transparent"
            speed={0.55}
            enableShadows
            shadowColors={['#c3f53c', '#14b8a6']}
            intensity={0.55}
            skew={2}
            offset={5}
          >
            404
          </GlitchText>
        </div>

        <h1 className="mt-2 max-w-2xl font-display text-[clamp(1.75rem,4.8vw,3.15rem)] leading-[1.08] font-semibold tracking-tight text-balance">
          <ScrollReveal
            tag="span"
            containerClassName="block"
            textClassName="inline-block"
            enableBlur
            blurStrength={6}
            baseOpacity={0.15}
            stagger={0.05}
            splitBy="words"
            mode="enter"
          >
            {t('title')}
          </ScrollReveal>
        </h1>

        <p className="mt-5 max-w-md text-base leading-relaxed text-muted">{t('text')}</p>

        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Magnet padding={32} magnetStrength={2.2} maxOffset={7}>
            <Link
              href="/"
              locale={locale}
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-accent-2"
            >
              <ShinyText color="#0b0d0a" shineColor="#ffffff" speed={3.2} className="font-semibold">
                {t('home')}
              </ShinyText>
              <House
                size={16}
                weight="bold"
                aria-hidden
                className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5"
              />
            </Link>
          </Magnet>
          <Magnet padding={32} magnetStrength={1.8} maxOffset={6}>
            <Link
              href="/projects"
              locale={locale}
              className="group relative inline-flex min-h-12 items-center gap-2 overflow-hidden rounded-full border border-hairline-strong px-7 text-sm font-semibold"
            >
              <span
                aria-hidden
                className="absolute inset-0 origin-bottom scale-y-0 bg-accent transition-transform duration-250 ease-out group-hover:scale-y-100"
              />
              <Stack size={16} aria-hidden className="relative text-paper transition-colors duration-200 group-hover:text-ink" />
              <span className="relative text-paper transition-colors duration-200 group-hover:text-ink">
                {t('projects')}
              </span>
            </Link>
          </Magnet>
        </div>
      </div>
    </section>
  );
}
