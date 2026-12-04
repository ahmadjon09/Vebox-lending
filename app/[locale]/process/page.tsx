import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ProcessStack } from '@/components/sections/ProcessStack';
import { TechGrid } from '@/components/sections/TechMarquee';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { FaqAccordion } from '@/components/sections/FaqAccordion';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.process');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/process',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function ProcessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('processPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const th = await getTranslations('home');
  const tt = await getTranslations('techPage');
  const tf = await getTranslations('faqPage');

  return (
    <>
      <PageHero
        variant="services"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('process'), path: '/process' }]}
          />
        }
      />

      <section aria-labelledby="process-steps" className="relative">
        <h2 id="process-steps" className="sr-only">{t('title')}</h2>
        <div className="mx-auto w-full max-w-[900px] px-4 pb-6 sm:px-6">
          <ProcessStack locale={loc} ctaLabel={t('cta')} />
        </div>
      </section>

      <TechGrid
        headingId="process-tech"
        title={tt('title')}
        lead={tt('lead')}
      />

      <FaqAccordion
        locale={loc}
        headingId="process-faq"
        title={tf('title')}
        lead={tf('lead')}
        limit={4}
      />

      <ContactTeaser
        locale={loc}
        headingId="process-contact"
        title={th('contactTitle')}
        lead={th('contactLead')}
        ctaLabel={th('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
