import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  CloudArrowUp,
  Database,
  Gauge,
  ShieldCheck,
  SlidersHorizontal,
  Lightning,
  TelegramLogo,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';
import { CONTACT, API_BASE, type SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.platform');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/platform',
    title: t('title'),
    description: t('description'),
    ogImage: `/og-cover.jpg`,
  });
}

const LAYER_ICONS: Icon[] = [CloudArrowUp, Lightning, Database, TelegramLogo];

export default async function PlatformPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('platformPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');

  const layers = t.raw('layers') as Array<{ name: string; text: string }>;
  const cache = t.raw('cache') as string[];
  const risks = t.raw('risks') as Array<{ risk: string; fix: string }>;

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
            crumbs={[{ name: tn('platform'), path: '/platform' }]}
          />
        }
      />

      <section className="relative pb-10">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-muted-2 uppercase">
            {t('layersTitle')}
          </h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-2">
            {layers.map((l, i) => {
              const Icon = LAYER_ICONS[i] ?? CloudArrowUp;
              return (
                <li key={l.name} className="relative rounded-2xl hairline glass p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/12 text-accent">
                      <Icon size={20} weight="duotone" aria-hidden />
                    </span>
                    <h3 className="text-base font-semibold tracking-tight text-paper">{l.name}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{l.text}</p>
                  <span className="absolute top-5 right-5 font-mono text-xs text-muted-2">
                    0{i + 1}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="relative py-14">
        <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl hairline glass p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-paper">
              <Gauge size={20} weight="duotone" className="text-accent" aria-hidden />
              {t('cacheTitle')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {cache.map((c) => (
                <li key={c} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                  <ShieldCheck size={16} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl hairline glass p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-paper">
              <SlidersHorizontal size={20} weight="duotone" className="text-violet" aria-hidden />
              {t('riskTitle')}
            </h2>
            <dl className="mt-4 space-y-4">
              {risks.map((r) => (
                <div key={r.risk}>
                  <dt className="text-sm font-semibold text-paper">{r.risk}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted">{r.fix}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="relative pb-24">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="rounded-3xl border border-hairline-strong bg-ink-2/70 p-7 sm:p-10">
            <h2 className="font-display text-[clamp(1.3rem,2.6vw,1.9rem)] font-semibold tracking-tight">
              {t('adminTitle')}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {t('adminText')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={API_BASE ? `${API_BASE}/admin` : '/admin'}
                className="inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
              >
                {t('adminCta')}
              </a>
              <code className="rounded-full border border-hairline px-4 py-2 font-mono text-[11px] text-muted-2">
                {API_BASE || 'NEXT_PUBLIC_API_URL'} · DATABASE_URL → Neon
              </code>
              <a
                href={CONTACT.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-muted hover:text-paper"
              >
                {CONTACT.botUsername}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
