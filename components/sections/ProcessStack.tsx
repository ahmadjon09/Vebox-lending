'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';
import type { ProcessStep } from './ProcessSteps';

/**
 * Process cards for /process. Plain CSS: no scroll-jacking, no per-frame JS —
 * each card is a static panel that fades in once (see .reveal-fade).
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
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="reveal-fade rounded-3xl border border-hairline bg-ink-2/95 p-7 shadow-card sm:p-10"
            data-reveal="scroll"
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
            <dl className="mt-7 border-t border-hairline pt-6">
              <dt className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                {t('outcome')}
              </dt>
              <dd className="mt-1.5 text-paper">{step.outcome}</dd>
            </dl>
          </li>
        ))}
      </ol>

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
