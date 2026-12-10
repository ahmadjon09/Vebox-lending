'use client';

import dynamic from 'next/dynamic';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ShaderFrame } from '@/components/shader/ShaderFrame';
import { RevealText } from '@/components/motion/RevealText';
import Magnet from '@/components/reactbits/animations/Magnet';
import ShinyText from '@/components/reactbits/text/ShinyText';
import {
  ArrowRight,
  GameController,
  GlobeHemisphereWest,
  MusicNotes,
  Robot,
} from '@phosphor-icons/react/dist/ssr';
import { GeoRadar } from '@/components/geo/GeoRadar';
import { getProjects, getProjectContent } from '@/lib/projects';
import type { SiteLocale } from '@/lib/site';

const Aurora = dynamic(() => import('@/components/reactbits/backgrounds/Aurora'), {
  ssr: false,
});
const DotGrid = dynamic(() => import('@/components/reactbits/backgrounds/DotGrid'), {
  ssr: false,
});
const Noise = dynamic(() => import('@/components/reactbits/animations/Noise'), {
  ssr: false,
});
const CardSwap = dynamic(() => import('@/components/reactbits/ui/CardSwap'), {
  ssr: false,
});

const SLUG_ICONS: Record<string, typeof GlobeHemisphereWest> = {
  chess: GameController,
  aksam: GlobeHemisphereWest,
  commedical: GlobeHemisphereWest,
  auralis: MusicNotes,
  ytstreamsbot: Robot,
};

export function Hero() {
  const t = useTranslations('hero');
  const locale = useLocale() as SiteLocale;
  const projects = getProjects().slice(0, 4);

  const swapItems = projects.map((p) => {
    const content = getProjectContent(p, locale);
    const shot = p.screenshots['desktop-1'];
    const Icon = SLUG_ICONS[p.slug] ?? GlobeHemisphereWest;
    return {
      title: content.title,
      image: shot ? shot.webp[2] ?? shot.webp[1] ?? shot.webp[0] ?? '' : '',
      alt: content.title,
      icon: <Icon size={14} weight="bold" />,
    };
  });

  return (
    <section className="relative flex min-h-[94svh] flex-col overflow-hidden pt-24">
      <ShaderFrame
        Shader={Aurora}
        variant="home"
        shaderProps={{
          colorStops: ['#05080f', '#0b3b5c', '#35e6ff'],
          amplitude: 1.15,
          blend: 0.38,
          speed: 0.55,
          glow: 0.6,
          mouseInteraction: true,
          dpr: 1.5,
          opacity: 0.85,
        }}
      >
        <div className="grid-lines absolute inset-0 opacity-40" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      </ShaderFrame>

      {/* cursor-reactive dot field — mounted lazily, after the hero has painted */}
      <div className="pointer-events-none absolute inset-0 opacity-45 mix-blend-screen" aria-hidden>
        <DotGrid
          lazy
          dotSize={2.6}
          gap={24}
          baseColor="#0d1a2e"
          activeColor="#35e6ff"
          proximity={120}
          strength={0.18}
          glow={0.65}
          mouseInteraction
          clickShock={false}
          paused={false}
          dpr={1.5}
          fade={0.5}
        />
      </div>

      {/* film grain — 12 fps is plenty at 5% opacity and costs a quarter of the CPU */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" aria-hidden>
        <Noise opacity={0.55} size={1.1} fps={12} blendMode="overlay" contrast={210} colored={false} />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6">
        <div className="grid items-center gap-10 pt-8 pb-6 lg:grid-cols-[1.5fr_1fr] lg:pt-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full hairline glass px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
              {t('badge')}
            </p>

            <h1 className="mt-6 max-w-3xl font-display text-[clamp(2.15rem,6.4vw,4.7rem)] leading-[1.02] font-semibold tracking-tight text-balance">
              <RevealText
                as="span"
                text={t('title')}
                effect="rise"
                stagger={32}
                delay={60}
                immediate
                ghost
                className="inline"
              />
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              {t('lead')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {/* primary: accent pill + shimmer label + sliding arrow */}
              <Magnet padding={32} magnetStrength={2.2} maxOffset={7}>
                <Link
                  href="/projects"
                  locale={locale}
                  className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-accent-2"
                >
                  <ShinyText color="#05080f" shineColor="#ffffff" speed={3.2} className="font-semibold">
                    {t('ctaPrimary')}
                  </ShinyText>
                  <ArrowRight
                    size={16}
                    weight="bold"
                    aria-hidden
                    className="transition-transform duration-200 ease-out group-hover:translate-x-1"
                  />
                </Link>
              </Magnet>
              {/* secondary: outline pill + bottom-up accent fill */}
              <Magnet padding={32} magnetStrength={1.8} maxOffset={6}>
                <Link
                  href="/contact"
                  locale={locale}
                  className="group relative inline-flex min-h-12 items-center overflow-hidden rounded-full border border-hairline-strong px-7 text-sm font-semibold"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 origin-bottom scale-y-0 bg-accent transition-transform duration-250 ease-out group-hover:scale-y-100"
                  />
                  <span className="relative text-paper transition-colors duration-200 group-hover:text-ink">
                    {t('ctaSecondary')}
                  </span>
                </Link>
              </Magnet>
            </div>
          </div>

          {/* stacked project cards */}
          <aside className="relative hidden lg:block" aria-hidden>
            <CardSwap
              items={swapItems}
              width={420}
              height={300}
              cardDistance={52}
              verticalDistance={62}
              delay={3600}
              autoplay
              pauseOnHover
              draggable
            />
          </aside>
        </div>

        <GeoRadar />
      </div>
    </section>
  );
}
