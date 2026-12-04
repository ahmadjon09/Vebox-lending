'use client';

import ScrollFloat from '@/components/reactbits/text/ScrollFloat';
import ScrollReveal from '@/components/reactbits/text/ScrollReveal';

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
 * Section heading with scroll-driven text animation:
 *  - effect="float"  → ScrollFloat (words drift up into place on scroll)
 *  - effect="reveal" → ScrollReveal (blur reveal, word by word)
 * Both render plain text on the server (SEO) and animate on the client.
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
        {effect === 'float' ? (
          <ScrollFloat
            tag="span"
            containerClassName={align === 'center' ? 'block text-center' : 'block'}
            textClassName="inline-block"
            animationDuration={1.1}
            stagger={0.045}
            distance={70}
            stretch={14}
            mode="enter"
          >
            {title}
          </ScrollFloat>
        ) : (
          <ScrollReveal
            tag="span"
            containerClassName={align === 'center' ? 'block text-center' : 'block'}
            textClassName="inline-block"
            enableBlur
            blurStrength={5}
            baseOpacity={0.18}
            stagger={0.05}
            splitBy="words"
            mode="enter"
          >
            {title}
          </ScrollReveal>
        )}
      </h2>
      {lead ? (
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
          <ScrollReveal
            tag="span"
            containerClassName="block"
            textClassName="inline-block"
            enableBlur
            blurStrength={3}
            baseOpacity={0.35}
            stagger={0.012}
            splitBy="words"
            mode="enter"
          >
            {lead}
          </ScrollReveal>
        </p>
      ) : null}
    </div>
  );
}
