import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import type { Metadata } from 'next';
import { Hero } from '@/components/sections/Hero';
import { ScrollTicker } from '@/components/sections/ScrollTicker';
import { ServicesGrid } from '@/components/sections/ServicesGrid';
import { ProjectsShowcase } from '@/components/portfolio/ProjectsShowcase';
import { ProcessSteps } from '@/components/sections/ProcessSteps';
import { TechMarquee } from '@/components/sections/TechMarquee';
import { FaqAccordion } from '@/components/sections/FaqAccordion';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { FreeTiers } from '@/components/sections/FreeTiers';
import { AiBotSplit } from '@/components/sections/AiBotSplit';
import { buildPageMetadata, jsonLdGraph, offerCatalogJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/ui/JsonLd';
import { SERVICE_SLUGS, SITE_URL, type SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.home');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/',
    title: t('title'),
    description: t('description'),
    ogImage: `/og-cover.jpg`,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  const tc = await getTranslations('common');
  const ts = await getTranslations('services');
  const loc = locale as SiteLocale;

  const catalog = offerCatalogJsonLd(
    loc,
    SERVICE_SLUGS.map((slug) => ({
      name: ts(`${slug}.title`),
      description: ts(`${slug}.short`),
      url: `${SITE_URL}/${loc}/services/${slug}`,
    })),
  );

  return (
    <>
      <JsonLd data={jsonLdGraph([catalog], loc)} />
      <Hero />

      <ServicesGrid
        locale={loc}
        headingId="home-services"
        title={t('servicesTitle')}
        lead={t('servicesLead')}
      />

      <FreeTiers locale={loc} headingId="home-free" />

      <ScrollTicker items={['Vebox', 'Web', 'Bots', 'SaaS', 'AI', 'Games', 'Namangan']} />

      <AiBotSplit locale={loc} headingId="home-ai-bot" />

      <ProjectsShowcase
        headingId="home-projects"
        title={t('projectsTitle')}
        lead={t('projectsLead')}
        limit={4}
        showFilters={false}
        showViewAll
      />

      <ProcessSteps
        locale={loc}
        headingId="home-process"
        title={t('processTitle')}
        lead={t('processLead')}
      />
      <div className="-mt-10 mb-10 text-center">
        <Link
          href="/process"
          locale={loc}
          className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-5 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
        >
          {t('processAll')}
        </Link>
      </div>

      <TechMarquee
        headingId="home-tech"
        title={t('techTitle')}
        lead={t('techLead')}
      />

      <FaqAccordion
        locale={loc}
        headingId="home-faq"
        title={t('faqTitle')}
        lead={t('faqLead')}
        limit={5}
      />
      <div className="-mt-10 mb-10 text-center">
        <Link
          href="/faq"
          locale={loc}
          className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-5 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
        >
          {t('faqAll')}
        </Link>
      </div>

      <ContactTeaser
        locale={loc}
        headingId="home-contact"
        title={t('contactTitle')}
        lead={t('contactLead')}
        ctaLabel={t('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
