import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FileText } from '@phosphor-icons/react/dist/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.privacy');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/privacy',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

interface PrivacySection {
  title: string;
  text: string;
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('privacyPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const sections = t.raw('sections') as PrivacySection[];

  return (
    <>
      <PageHero
        variant="privacy"
        title={t('title')}
        lead={t('intro')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('privacy'), path: '/privacy' }]}
          />
        }
      />

      <section className="relative pb-20 sm:pb-28">
        <div className="mx-auto w-full max-w-[820px] px-4 sm:px-6">
          <p className="flex items-center gap-2 text-xs tracking-widest text-muted-2 uppercase">
            <FileText size={15} aria-hidden />
            {t('updated')}
          </p>

          <div className="mt-8 space-y-4">
            {sections.map((s) => (
              <article key={s.title} className="rounded-2xl hairline glass p-6 sm:p-8">
                <h2 className="text-lg font-semibold tracking-tight text-paper">{s.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
