import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { JsonLd } from '@/components/ui/JsonLd';
import { itemListJsonLd, jsonLdGraph } from '@/lib/seo';
import { SERVICE_SLUGS, SITE_URL } from '@/lib/site';
import { ServicesGrid } from '@/components/sections/ServicesGrid';
import { ProcessSteps } from '@/components/sections/ProcessSteps';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.services');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/services',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('servicesPage');
  const th = await getTranslations('home');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const ts = await getTranslations('services');
  const loc = locale as SiteLocale;

  return (
    <>
      <JsonLd
        data={jsonLdGraph(
          [
            itemListJsonLd(
              SERVICE_SLUGS.map((slug) => ({
                name: ts(`${slug}.title`),
                url: `${SITE_URL}/${loc}/services/${slug}`,
              })),
            ),
          ],
          loc,
        )}
      />

      <PageHero
        variant="services"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('services'), path: '/services' }]}
          />
        }
      />

      <ServicesGrid
        locale={loc}
        headingId="services-all"
        title={t('title')}
        lead={t('lead')}
        hideHeading
      />

      <ProcessSteps
        locale={loc}
        headingId="services-process"
        title={th('processTitle')}
        lead={th('processLead')}
      />

      <ContactTeaser
        locale={loc}
        headingId="services-contact"
        title={th('contactTitle')}
        lead={th('contactLead')}
        ctaLabel={t('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
