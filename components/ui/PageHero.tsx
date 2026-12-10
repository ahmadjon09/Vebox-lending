'use client';

import dynamic from 'next/dynamic';
import { ShaderFrame, type ShaderVariant } from '@/components/shader/ShaderFrame';
import { RevealText } from '@/components/motion/RevealText';
import type { ReactNode } from 'react';

const Silk = dynamic(() => import('@/components/reactbits/backgrounds/Silk'), {
  ssr: false,
});
const Iridescence = dynamic(
  () => import('@/components/reactbits/backgrounds/Iridescence'),
  { ssr: false },
);
const Plasma = dynamic(() => import('@/components/reactbits/backgrounds/Plasma'), {
  ssr: false,
});
const GradientBlinds = dynamic(
  () => import('@/components/reactbits/backgrounds/GradientBlinds'),
  { ssr: false },
);

const SHADERS: Record<
  Exclude<ShaderVariant, 'home'>,
  { Component: React.ComponentType<Record<string, unknown>>; props: Record<string, unknown> }
> = {
  services: {
    Component: Silk,
    props: {
      color: '#0b3b5c',
      sheenColor: '#35e6ff',
      speed: 0.6,
      scale: 1.1,
      mouseInteraction: true,
      interactionStrength: 0.6,
      dpr: 1.5,
      opacity: 0.75,
    },
  },
  projects: {
    Component: Iridescence,
    props: {
      color: [0.42, 0.72, 0.36],
      speed: 0.45,
      amplitude: 0.9,
      hueShift: 0.4,
      mouseReact: true,
      opacity: 0.7,
      grain: 0.35,
    },
  },
  contact: {
    Component: Plasma,
    props: {
      color: '#0b3b5c',
      speed: 0.5,
      twist: 0.7,
      wave: 0.8,
      mouseInteractive: true,
      dpr: 1.5,
      opacity: 0.72,
      grain: 0.3,
    },
  },
  privacy: {
    Component: GradientBlinds,
    props: {
      gradientColors: ['#05080f', '#0b3b5c', '#35e6ff'],
      angle: 100,
      noise: 0.22,
      blindCount: 16,
      blindMinWidth: 32,
      mouseDampening: 0.6,
      mirrorGradient: true,
      spotlightRadius: 0.45,
      dpr: 1.5,
      paused: false,
    },
  },
};

interface PageHeroProps {
  variant: Exclude<ShaderVariant, 'home'>;
  title: string;
  lead?: string;
  above?: ReactNode; // breadcrumbs slot
}

/** Inner-page hero: one shader character per page family, quiet and short. */
export function PageHero({ variant, title, lead, above }: PageHeroProps) {
  const { Component, props } = SHADERS[variant];
  return (
    <section className="relative overflow-hidden pt-28 pb-12 sm:pt-32 sm:pb-16">
      <ShaderFrame Shader={Component} shaderProps={props} variant={variant}>
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-ink" />
      </ShaderFrame>
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {above}
        <h1 className="mt-5 max-w-3xl font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.06] font-semibold tracking-tight text-balance">
          <RevealText
            as="span"
            text={title}
            effect="blur"
            stagger={38}
            delay={40}
            immediate
            ghost
            className="inline"
          />
        </h1>
        {lead ? (
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {lead}
          </p>
        ) : null}
      </div>
    </section>
  );
}
