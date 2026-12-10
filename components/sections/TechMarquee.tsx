'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { SectionHeading } from '@/components/ui/SectionHeading';

const LogoLoop = dynamic(() => import('@/components/reactbits/animations/LogoLoop'), {
  ssr: false,
});

interface TechItem {
  name: string;
  note: string;
}

function TechChip({ item }: { item: TechItem }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5 rounded-full border border-hairline bg-glass px-4 py-2.5">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent/80" />
      <span className="text-sm font-semibold text-paper">{item.name}</span>
      <span className="hidden max-w-[220px] truncate text-xs text-muted-2 lg:block">
        {item.note}
      </span>
    </span>
  );
}

/**
 * Tech strip: infinite LogoLoop marquee (pauses on hover, fades at edges).
 * Reduced motion → static wrapped grid.
 */
export function TechMarquee({
  headingId,
  title,
  lead,
}: {
  headingId: string;
  title: string;
  lead: string;
}) {
  const t = useTranslations('tech');
  const groups = ['frontend', 'backend', 'data', 'platform'] as const;
  const all: TechItem[] = groups.flatMap((g) => t.raw(g) as TechItem[]);

  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <SectionHeading title={title} lead={lead} id={headingId} effect="float" />
      </div>

      <div className="mt-10">
        <LogoLoop
          logos={all.map((item) => ({ node: <TechChip item={item} />, title: item.name }))}
          speed={38}
          direction="left"
          logoHeight={44}
          gap={12}
          pauseOnHover
          scaleOnHover
          fadeOut
          fadeOutColor="#05080f"
          ariaLabel="Technologies"
        />
      </div>
    </section>
  );
}

/** Structured version used on inner pages. */
export function TechGrid({
  headingId,
  title,
  lead,
}: {
  headingId: string;
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  const t = useTranslations('tech');
  const tg = useTranslations('techPage');
  const groups = ['frontend', 'backend', 'data', 'platform'] as const;

  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2
            id={headingId}
            className="font-display text-[clamp(1.55rem,3.4vw,2.45rem)] leading-[1.12] font-semibold tracking-tight"
          >
            {title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{lead}</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g} className="rounded-2xl hairline glass p-6">
              <h3 className="text-xs font-semibold tracking-widest text-accent uppercase">
                {tg(`groups.${g}`)}
              </h3>
              <ul className="mt-4 space-y-3">
                {(t.raw(g) as TechItem[]).map((item) => (
                  <li key={item.name} className="flex items-baseline justify-between gap-4">
                    <span className="text-sm font-semibold text-paper">{item.name}</span>
                    <span className="text-right text-xs text-muted-2">{item.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
