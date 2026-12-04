import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Check,
  Stack,
} from '@phosphor-icons/react/dist/ssr';
import { Link } from '@/i18n/routing';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { PageHero } from '@/components/ui/PageHero';
import { Picture } from '@/components/ui/Picture';
import { PhoneFrame } from '@/components/portfolio/PhoneFrame';
import { JsonLd } from '@/components/ui/JsonLd';
import {
  getNeighbours,
  getProject,
  getProjectContent,
  getProjectSlugs,
  projectPageUrl,
} from '@/lib/projects';
import {
  buildPageMetadata,
  creativeWorkJsonLd,
  jsonLdGraph,
} from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const content = getProjectContent(project, locale as SiteLocale);
  const t = await getTranslations('meta.projectDetail');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: `/projects/${slug}`,
    title: t('title', { name: content.title }),
    description: t('description', { description: content.description }),
    ogImage: `/${locale}/projects/${slug}/opengraph-image`,
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  setRequestLocale(locale);
  const loc = locale as SiteLocale;

  const t = await getTranslations('projectDetail');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const tp = await getTranslations('projectsPage');
  const content = getProjectContent(project, loc);
  const { prev, next } = getNeighbours(slug);

  const desktop = project.screenshots['desktop-1'];
  const desktop2 = project.screenshots['desktop-2'];
  const mobile = project.screenshots['mobile-1'];

  return (
    <>
      <JsonLd
        data={jsonLdGraph(
          [
            creativeWorkJsonLd({
              locale: loc,
              slug,
              name: content.title,
              description: content.description,
              url: projectPageUrl(loc, slug),
              image: desktop ? [`https://vebox.uz${desktop.webp[1] ?? desktop.webp[0]}`] : [],
              keywords: content.stack,
            }),
          ],
          loc,
        )}
      />

      <PageHero
        variant="projects"
        title={content.title}
        lead={content.description}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[
              { name: tn('projects'), path: '/projects' },
              { name: content.title, path: `/projects/${slug}` },
            ]}
          />
        }
      />

      {/* actions */}
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-3 px-4 pt-2 pb-8 sm:px-6">
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
        >
          {t('visitSite')}
          <ArrowSquareOut size={16} weight="bold" aria-hidden />
        </a>
        <span className="rounded-full hairline px-4 py-2 text-xs font-semibold tracking-widest text-accent uppercase">
          {content.category}
        </span>
      </div>

      {/* screenshots */}
      <section aria-labelledby="shots" className="mx-auto w-full max-w-[1200px] px-4 pb-8 sm:px-6">
        <h2 id="shots" className="sr-only">
          {t('screenshots')}
        </h2>
        <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
          <div className="space-y-5">
            <figure>
              <div className="overflow-hidden rounded-2xl border border-[color:var(--color-hairline)]">
                {desktop ? (
                  <Picture
                    srcsetAvif={desktop.srcsetAvif}
                    srcsetWebp={desktop.srcsetWebp}
                    src={desktop.webp[1] ?? desktop.webp[0] ?? ''}
                    lqip={desktop.lqip}
                    width={desktop.width}
                    height={Math.round((desktop.width * 9) / 16)}
                    alt={`${content.title} — ${t('desktop')}`}
                    sizes="(max-width: 1024px) 92vw, 720px"
                    priority
                    style={{ aspectRatio: '16 / 10' }}
                  />
                ) : null}
              </div>
              <figcaption className="mt-2 text-xs text-muted-2">
                {t('desktop')} · 1440×900
              </figcaption>
            </figure>
            {desktop2 ? (
              <figure>
                <div className="overflow-hidden rounded-2xl border border-[color:var(--color-hairline)]">
                  <Picture
                    srcsetAvif={desktop2.srcsetAvif}
                    srcsetWebp={desktop2.srcsetWebp}
                    src={desktop2.webp[1] ?? desktop2.webp[0] ?? ''}
                    lqip={desktop2.lqip}
                    width={desktop2.width}
                    height={Math.round((desktop2.width * 9) / 16)}
                    alt={`${content.title} — ${t('screenshots')} 2`}
                    sizes="(max-width: 1024px) 92vw, 720px"
                    style={{ aspectRatio: '16 / 10' }}
                  />
                </div>
                <figcaption className="mt-2 text-xs text-muted-2">
                  {t('screenshots')} · 2
                </figcaption>
              </figure>
            ) : null}
          </div>

          {/* mobile shot + facts */}
          <div className="space-y-5">
            <figure>
              <PhoneFrame width={230} decorative={false}>
                {mobile ? (
                  <Picture
                    srcsetAvif={mobile.srcsetAvif}
                    srcsetWebp={mobile.srcsetWebp}
                    src={mobile.webp[1] ?? mobile.webp[0] ?? ''}
                    lqip={mobile.lqip}
                    width={mobile.width}
                    height={Math.round(mobile.width * 2.16)}
                    alt={`${content.title} — ${t('mobile')}`}
                    sizes="230px"
                    priority
                    className="h-full w-full object-cover object-top"
                  />
                ) : null}
              </PhoneFrame>
              <figcaption className="mt-2 text-center text-xs text-muted-2">
                {t('mobile')} · 390×844
              </figcaption>
            </figure>

            <div className="rounded-2xl hairline glass p-6">
              <h2 className="flex items-center gap-2 text-xs font-semibold tracking-widest text-muted-2 uppercase">
                <Check size={15} aria-hidden />
                {t('highlights')}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {content.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 text-sm text-paper">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {h}
                  </li>
                ))}
              </ul>

              <h2 className="mt-7 flex items-center gap-2 text-xs font-semibold tracking-widest text-muted-2 uppercase">
                <Stack size={15} aria-hidden />
                {t('stack')}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {content.stack.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* prev / next */}
      <nav
        aria-label={tp('listLabel')}
        className="mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-6"
      >
        <div className="grid gap-3 border-t border-[color:var(--color-hairline)] pt-8 sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              locale={loc}
              className="group flex items-center gap-3 rounded-2xl hairline p-5 hover:border-accent/40"
            >
              <ArrowLeft
                size={17}
                className="text-muted transition-transform group-hover:-translate-x-1"
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-[11px] tracking-widest text-muted-2 uppercase">
                  {t('prevProject')}
                </span>
                <span className="block truncate text-sm font-semibold text-paper">
                  {getProjectContent(prev, loc).title}
                </span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              locale={loc}
              className="group flex items-center justify-end gap-3 rounded-2xl hairline p-5 text-right hover:border-accent/40"
            >
              <span className="min-w-0">
                <span className="block text-[11px] tracking-widest text-muted-2 uppercase">
                  {t('nextProject')}
                </span>
                <span className="block truncate text-sm font-semibold text-paper">
                  {getProjectContent(next, loc).title}
                </span>
              </span>
              <ArrowRight
                size={17}
                className="text-muted transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          ) : null}
        </div>
        <div className="mt-8 text-center">
          <Link
            href="/projects"
            locale={loc}
            className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-5 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
          >
            {t('backToProjects')}
          </Link>
        </div>
      </nav>
    </>
  );
}
