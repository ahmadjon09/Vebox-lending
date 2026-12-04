'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';
import type { ProcessStep } from './ProcessSteps';

const ScrollStack = dynamic(() => import('@/components/reactbits/ui/ScrollStack'), {
  ssr: false,
});

/**
 * Pinned, stacking process cards (ScrollStack) — the wow version of the
 * process timeline used on /process.
 */
export function ProcessStack({
  locale,
  ctaLabel,
}: {
  locale: SiteLocale;
  ctaLabel: string;
}) {
  const t = useTranslations('processPage');
  const steps = t.raw('steps') as ProcessStep[];

  return (
    <div className="relative">
      <ScrollStack
        itemDistance={22}
        itemStackDistance={12}
        stackPosition="18%"
        itemScale={0.03}
        baseScale={0.92}
        dimAmount={0.35}
        blurAmount={1.5}
        rotationAmount={2.2}
        tiltAmount={1.4}
        holdDistance={0.26}
        useWindowScroll
      >
        {steps.map((step, i) => (
          <div
            key={step.title}
            className="scroll-stack-item rounded-3xl border border-hairline bg-ink-2/95 p-7 shadow-card backdrop-blur-sm sm:p-10"
          >
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-accent/40 font-display text-base font-semibold text-accent">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="font-display text-[clamp(1.35rem,3vw,2rem)] leading-tight font-semibold tracking-tight text-paper">
                {step.title}
              </h3>
            </div>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              {step.text}
            </p>
            <dl className="mt-7 grid gap-4 border-t border-hairline pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                  {t('outcome')}
                </dt>
                <dd className="mt-1.5 text-paper">{step.outcome}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                  {t('timeline')}
                </dt>
                <dd className="mt-1.5 text-accent">{step.timeline}</dd>
              </div>
            </dl>
          </div>
        ))}
      </ScrollStack>

      <div className="mt-12">
        <Link
          href="/contact"
          locale={locale}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-ink hover:bg-accent-2"
        >
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}
