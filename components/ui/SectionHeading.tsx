'use client';

import { RevealText } from '@/components/motion/RevealText';

interface SectionHeadingProps {
  title: string;
  lead?: string;
  id?: string;
  align?: 'left' | 'center';
  size?: 'lg' | 'md';
  /** 'float' = big scroll-driven letter float (main sections) */
  effect?: 'float' | 'reveal';
}

/**
 * Section heading with a scroll-driven word reveal.
 *  - effect="float"  → words drift up into place
 *  - effect="reveal" → words focus in from a blur
 * Plain text is in the HTML for SEO; the animation costs one CSS keyframe.
 */
export function SectionHeading({
  title,
  lead,
  id,
  align = 'left',
  size = 'md',
  effect = 'float',
}: SectionHeadingProps) {
  const isLg = size === 'lg';
  return (
    <div className={`${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
      <h2
        id={id}
        className={`font-display font-semibold tracking-tight text-balance ${
          isLg
            ? 'text-[clamp(1.85rem,4.4vw,3.15rem)] leading-[1.08]'
            : 'text-[clamp(1.55rem,3.4vw,2.45rem)] leading-[1.12]'
        }`}
      >
        <RevealText
          as="span"
          text={title}
          effect={effect === 'float' ? 'rise' : 'blur'}
          stagger={42}
          className="inline-block"
        />
      </h2>
      {lead ? (
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
          <RevealText as="span" text={lead} effect="fade" className="inline" />
        </p>
      ) : null}
    </div>
  );
}
