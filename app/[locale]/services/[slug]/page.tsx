import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  Check,
  ArrowRight,
  Stack,
  ArrowSquareOut,
} from '@phosphor-icons/react/dist/ssr';
import { Link } from '@/i18n/routing';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { JsonLd } from '@/components/ui/JsonLd';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { ProjectsShowcase } from '@/components/portfolio/ProjectsShowcase';
import {
  buildPageMetadata,
  jsonLdGraph,
  serviceJsonLd,
} from '@/lib/seo';
import { SERVICE_SLUGS, type SiteLocale } from '@/lib/site';

interface ServicePoint {
  title: string;
  text: string;
}

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!(SERVICE_SLUGS as readonly string[]).includes(slug)) return {};
  const t = await getTranslations('meta.serviceDetail');
  const ts = await getTranslations('services');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: `/services/${slug}`,
    title: t('title', { name: ts(`${slug}.title`) }),
    description: t('description', { short: ts(`${slug}.short`) }),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!(SERVICE_SLUGS as readonly string[]).includes(slug)) notFound();
  setRequestLocale(locale);
  const loc = locale as SiteLocale;

  const t = await getTranslations('services');
  const tp = await getTranslations('servicesPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const th = await getTranslations('home');

  const title = t(`${slug}.title`);
  const short = t(`${slug}.short`);
  const lead = t(`${slug}.lead`);
  const points = t.raw(`${slug}.points`) as ServicePoint[];
  const stack = t.raw(`${slug}.stack`) as string[];

  return (
    <>
      <JsonLd
        data={jsonLdGraph(
          [
            serviceJsonLd({
              locale: loc,
              slug,
              name: title,
              description: short,
            }),
          ],
          loc,
        )}
      />
      <PageHero
        variant="services"
        title={title}
        lead={lead}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[
              { name: tn('services'), path: '/services' },
              { name: title, path: `/services/${slug}` },
            ]}
          />
        }
      />

      {/* what's included */}
      <section aria-labelledby="service-points" className="relative py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <h2
            id="service-points"
            className="font-display text-[clamp(1.45rem,3vw,2.15rem)] font-semibold tracking-tight"
          >
            {tp('included')}
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p.title} className="rounded-2xl hairline glass p-6">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                    <Check size={15} weight="bold" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-paper">{p.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* stack */}
          <div className="mt-12 rounded-2xl hairline glass p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-xs font-semibold tracking-widest text-muted-2 uppercase">
              <Stack size={16} aria-hidden />
              {tp('stackTitle')}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {stack.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-sm font-medium text-accent"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* related work */}
      <ProjectsShowcase
        headingId="service-projects"
        title={tp('nextCta')}
        limit={2}
        showFilters={false}
        showViewAll
      />

      {/* next links */}
      <nav
        aria-label={tc('ctaProjects')}
        className="mx-auto w-full max-w-[1200px] px-4 pb-8 sm:px-6"
      >
        <div className="flex flex-wrap gap-3">
          <Link
            href="/projects"
            locale={loc}
            className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-5 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
          >
            {th('projectsTitle')}
            <ArrowRight size={15} aria-hidden />
          </Link>
          <Link
            href="/contact"
            locale={loc}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-ink hover:bg-accent-2"
          >
            {tp('contactCta')}
            <ArrowSquareOut size={15} aria-hidden />
          </Link>
        </div>
      </nav>

      <ContactTeaser
        locale={loc}
        headingId="service-contact"
        title={th('contactTitle')}
        lead={th('contactLead')}
        ctaLabel={th('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
