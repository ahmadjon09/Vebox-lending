import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { IdeaForm } from '@/components/forms/IdeaForm';
import { AnonFeed } from '@/components/sections/AnonFeed';
import { buildPageMetadata } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.start');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/start',
    title: t('title'),
    description: t('description'),
    ogImage: `/og-cover.jpg`,
  });
}

export default async function StartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('startPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');

  return (
    <>
      <PageHero
        variant="contact"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('start'), path: '/start' }]}
          />
        }
      />

      <section className="relative pb-24">
        <div className="mx-auto grid w-full max-w-[1200px] gap-6 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-4">

            <article className="rounded-2xl border border-accent/30 bg-accent/5 p-6">
              <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
                <EyeSlash size={19} weight="duotone" className="text-violet" aria-hidden />
                {t('anonTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{t('anonPoints')}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t('anonPitch')}</p>
            </article>
          </div>

          <div>
            <h2 className="mb-4 font-display text-[clamp(1.3rem,2.6vw,1.8rem)] font-semibold tracking-tight">
              {t('formTitle')}
            </h2>
            <IdeaForm locale={loc} />
          </div>
        </div>
      </section>

      <AnonFeed locale={loc} />
    </>
  );
}
