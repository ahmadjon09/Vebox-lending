import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { FaqAccordion } from '@/components/sections/FaqAccordion';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.faq');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/faq',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('faqPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const th = await getTranslations('home');

  return (
    <>
      <PageHero
        variant="projects"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('faq'), path: '/faq' }]}
          />
        }
      />

      <FaqAccordion
        locale={loc}
        headingId="faq-all"
        title={t('title')}
        lead={t('lead')}
        hideHeading
      />

      <ContactTeaser
        locale={loc}
        headingId="faq-contact"
        title={th('contactTitle')}
        lead={th('contactLead')}
        ctaLabel={th('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
