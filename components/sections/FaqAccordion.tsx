'use client';

import * as Accordion from '@radix-ui/react-accordion';
import { useTranslations } from 'next-intl';
import { CaretDown } from '@phosphor-icons/react/dist/ssr';
import { faqJsonLd, jsonLdGraph } from '@/lib/seo';
import { JsonLd } from '@/components/ui/JsonLd';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { SiteLocale } from '@/lib/site';

interface FaqItem {
  q: string;
  a: string;
}

/**
 * Radix Accordion, hand-styled to the Vebox design system (no shadcn).
 * Emits FAQPage JSON-LD for the items actually rendered.
 */
export function FaqAccordion({
  locale,
  headingId,
  title,
  lead,
  limit,
  hideHeading = false,
}: {
  locale: SiteLocale;
  headingId: string;
  title: string;
  lead?: string;
  limit?: number;
  hideHeading?: boolean;
}) {
  const t = useTranslations('faq');
  const items = (t.raw('items') as FaqItem[]).slice(0, limit ?? undefined);

  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-24">
      <JsonLd data={jsonLdGraph([faqJsonLd(items)], locale)} />
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {hideHeading ? (
          <h2 id={headingId} className="sr-only">{title}</h2>
        ) : (
          <SectionHeading title={title} lead={lead} id={headingId} effect="reveal" />
        )}

        <Accordion.Root
          type="multiple"
          className="mt-10 max-w-3xl divide-y divide-[color:var(--color-hairline)] rounded-2xl border border-[color:var(--color-hairline)]"
        >
          {items.map((item, i) => (
            <Accordion.Item key={item.q} value={`item-${i}`} className="group">
              <Accordion.Header>
                <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left text-base font-semibold text-paper hover:text-accent sm:px-6">
                  {item.q}
                  <CaretDown
                    size={16}
                    weight="bold"
                    aria-hidden
                    className="shrink-0 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180"
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="overflow-hidden data-[state=open]:animate-fade">
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted sm:px-6 sm:text-base">
                  {item.a}
                </p>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}
