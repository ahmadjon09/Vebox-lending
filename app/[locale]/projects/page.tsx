import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ProjectsShowcase } from '@/components/portfolio/ProjectsShowcase';
import { ProjectGallery } from '@/components/portfolio/ProjectGallery';
import { ContactTeaser } from '@/components/sections/ContactTeaser';
import { JsonLd } from '@/components/ui/JsonLd';
import {
  buildPageMetadata,
  itemListJsonLd,
  jsonLdGraph,
} from '@/lib/seo';
import { getProjects, getProjectContent, projectPageUrl } from '@/lib/projects';
import type { SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.projects');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/projects',
    title: t('title'),
    description: t('description'),
    ogImage: `/${locale}/opengraph-image`,
  });
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('projectsPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');
  const th = await getTranslations('home');

  const projects = getProjects();

  return (
    <>
      <JsonLd
        data={jsonLdGraph(
          [
            itemListJsonLd(
              projects.map((p) => ({
                name: getProjectContent(p, loc).title,
                url: projectPageUrl(loc, p.slug),
              })),
            ),
          ],
          loc,
        )}
      />
      <PageHero
        variant="projects"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('projects'), path: '/projects' }]}
          />
        }
      />

      <ProjectGallery />

      <ProjectsShowcase
        headingId="projects-all"
        title={t('title')}
        showFilters
        showViewAll={false}
        hideHeading
      />

      <ContactTeaser
        locale={loc}
        headingId="projects-contact"
        title={th('contactTitle')}
        lead={th('contactLead')}
        ctaLabel={th('contactCta')}
        contactLabel={tc('ctaContact')}
      />
    </>
  );
}
