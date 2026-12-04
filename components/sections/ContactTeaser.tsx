import { Link } from '@/i18n/routing';
import { ArrowRight, PaperPlaneRight } from '@phosphor-icons/react/dist/ssr';
import type { SiteLocale } from '@/lib/site';
import { ContactCards } from '@/components/contact/ContactCards';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { CursorDotGrid } from '@/components/shader/CursorDotGrid';

/**
 * Home-page contact teaser: the CTA section with its own cursor-reactive
 * shader accent (DotGrid) behind glass cards.
 */
export function ContactTeaser({
  locale,
  headingId,
  title,
  lead,
  ctaLabel,
  contactLabel,
}: {
  locale: SiteLocale;
  headingId: string;
  title: string;
  lead: string;
  ctaLabel: string;
  contactLabel: string;
}) {
  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden py-20 sm:py-28">
      <div className="gradient-fallback-contact absolute inset-0" aria-hidden>
        <div className="absolute inset-0 opacity-40">
          <CursorDotGrid />
        </div>
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink to-transparent" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <SectionHeading title={title} id={headingId} size="lg" effect="float" />
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
              {lead}
            </p>
            <Link
              href="/contact"
              locale={locale}
              className="mt-8 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-accent px-7 text-sm font-semibold text-ink shadow-glow hover:bg-accent-2"
            >
              <PaperPlaneRight size={16} weight="bold" aria-hidden />
              {ctaLabel}
              <ArrowRight size={15} weight="bold" aria-hidden />
            </Link>
            <p className="mt-4 text-xs text-muted-2">{contactLabel}</p>
          </div>

          <ContactCards />
        </div>
      </div>
    </section>
  );
}
