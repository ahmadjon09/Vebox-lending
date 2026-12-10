import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Check, Phone, EnvelopeSimple, CreditCard, TelegramLogo, Star } from '@phosphor-icons/react/dist/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { JsonLd } from '@/components/ui/JsonLd';
import { FreeTiers } from '@/components/sections/FreeTiers';
import { buildPageMetadata, jsonLdGraph, offerCatalogJsonLd } from '@/lib/seo';
import { CONTACT, OFFER_TIERS, SITE_URL, type SiteLocale } from '@/lib/site';
import { Link } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.pricing');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/pricing',
    title: t('title'),
    description: t('description'),
    ogImage: `/og-cover.jpg`,
  });
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('pricingPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const tf = await getTranslations('free');

  const offers = offerCatalogJsonLd(
    loc,
    OFFER_TIERS.map((tier) => ({
      name: tf(`${tier.id === 'free-landing' ? 'landing' : tier.id === 'free-bot' ? 'bot' : tier.id}.title`),
      description: tf(`${tier.id === 'free-landing' ? 'landing' : tier.id === 'free-bot' ? 'bot' : tier.id}.note`),
      url: `${SITE_URL}/${loc}/pricing#${tier.id}`,
    })),
  );

  const cards = [
    { title: t('domainTitle'), text: t('domainText'), icon: Check },
    { title: t('hostTitle'), text: t('hostText'), icon: Check },
    { title: t('payTitle'), text: t('payText'), icon: CreditCard },
    { title: t('donTitle'), text: t('donText'), icon: Star },
  ] as const;

  return (
    <>
      <JsonLd data={jsonLdGraph([offers], loc)} />
      <PageHero
        variant="privacy"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('pricing'), path: '/pricing' }]}
          />
        }
      />

      <FreeTiers locale={loc} headingId="pricing-tiers" showCta={false} />

      <section className="relative pb-8">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {cards.map((c) => (
              <article key={c.title} className="rounded-2xl hairline glass p-6 sm:p-7">
                <h2 className="text-base font-semibold tracking-tight text-paper">{c.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{c.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative py-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="rounded-3xl border border-violet/30 bg-linear-to-br from-violet/10 to-transparent p-7 sm:p-10">
            <h2 className="font-display text-[clamp(1.3rem,2.6vw,1.9rem)] font-semibold tracking-tight">
              {t('bigTitle')}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{t('bigText')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/start"
                locale={loc}
                className="inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
              >
                {t('cta')}
              </Link>
              <Link
                href="/contact"
                locale={loc}
                className="inline-flex min-h-11 items-center rounded-full hairline px-6 text-sm font-semibold text-paper hover:border-accent/50"
              >
                {t('ctaPaid')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="relative pb-24">
        <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 sm:px-6 md:grid-cols-3">
          <a
            href={CONTACT.phoneHref}
            className="flex items-center gap-3 rounded-2xl hairline p-5 text-sm text-paper hover:border-accent/40"
          >
            <Phone size={20} weight="duotone" className="text-accent" aria-hidden />
            {CONTACT.phoneDisplay}
          </a>
          <a
            href={`mailto:${CONTACT.email}`}
            className="flex items-center gap-3 rounded-2xl hairline p-5 text-sm text-paper hover:border-accent/40"
          >
            <EnvelopeSimple size={20} weight="duotone" className="text-accent" aria-hidden />
            <span className="break-all">{CONTACT.email}</span>
          </a>
          <a
            href={CONTACT.botUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl hairline p-5 text-sm text-paper hover:border-accent/40"
          >
            <TelegramLogo size={20} weight="duotone" className="text-accent" aria-hidden />
            @{CONTACT.botUsername}
          </a>
        </div>
      </section>
    </>
  );
}
