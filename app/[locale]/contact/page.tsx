import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Clock, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { JsonLd } from '@/components/ui/JsonLd';
import { contactPageJsonLd, jsonLdGraph } from '@/lib/seo';
import { ContactCards } from '@/components/contact/ContactCards';
import { ContactForm } from '@/components/contact/ContactForm';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.contact');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/contact',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('contactPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');

  return (
    <>
      <JsonLd data={jsonLdGraph([contactPageJsonLd(loc)], loc)} />
      <PageHero
        variant="contact"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('contact'), path: '/contact' }]}
          />
        }
      />

      <section className="relative pb-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <ContactCards />
              <ul className="mt-6 space-y-3">
                <li className="flex items-center gap-3 text-sm text-muted">
                  <Clock size={18} weight="duotone" className="text-accent" aria-hidden />
                  {t('responseTime')} · {t('workHours')}
                </li>
                <li className="flex items-center gap-3 text-sm text-muted">
                  <ShieldCheck size={18} weight="duotone" className="text-accent" aria-hidden />
                  <span>
                    {t('formLead')}
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-[clamp(1.45rem,3vw,2.15rem)] leading-tight font-semibold tracking-tight">
                {t('formTitle')}
              </h2>
              <p className="mt-3 mb-7 text-sm leading-relaxed text-muted">
                {t('formLead')}
              </p>
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
