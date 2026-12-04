import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';

export interface ProcessStep {
  title: string;
  text: string;
  outcome: string;
  timeline: string;
}

interface ProcessStepsProps {
  locale: SiteLocale;
  headingId: string;
  title: string;
  lead?: string;
  detailed?: boolean;
  ctaLabel?: string;
}

export function ProcessSteps({
  locale,
  headingId,
  title,
  lead,
  detailed = false,
  ctaLabel,
  hideHeading = false,
}: ProcessStepsProps & { hideHeading?: boolean }) {
  const t = useTranslations('processPage');
  const steps = t.raw('steps') as ProcessStep[];

  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2
            id={headingId}
            className={`font-display text-[clamp(1.55rem,3.4vw,2.45rem)] leading-[1.12] font-semibold tracking-tight text-balance ${hideHeading ? 'sr-only' : ''}`}
          >
            {title}
          </h2>
          {lead && !hideHeading ? (
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{lead}</p>
          ) : null}
        </div>

        <ol className="mt-12 grid gap-4 lg:grid-cols-2">
          {steps.map((step, i) => (
            <li key={step.title} className="relative">
              <div className="flex h-full flex-col rounded-2xl hairline glass p-6 sm:p-7">
                <div className="flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent/40 font-display text-sm font-semibold text-accent">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight text-paper">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-muted sm:text-base">
                  {step.text}
                </p>
                <dl className="mt-6 grid gap-3 border-t border-hairline pt-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                      {t('outcome')}
                    </dt>
                    <dd className="mt-1 text-paper">{step.outcome}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                      {t('timeline')}
                    </dt>
                    <dd className="mt-1 text-accent">{step.timeline}</dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ol>

        {detailed && ctaLabel ? (
          <div className="mt-12">
            <Link
              href="/contact"
              locale={locale}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
            >
              {ctaLabel}
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
