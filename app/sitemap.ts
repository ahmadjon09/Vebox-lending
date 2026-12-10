import type { MetadataRoute } from 'next';
import { SITE_URL, LOCALES, SERVICE_SLUGS } from '@/lib/site';
import { getProjects } from '@/lib/projects';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPaths = [
    '',
    '/services',
    '/pricing',
    '/platform',
    '/bot',
    '/start',
    '/process',
    '/faq',
    '/contact',
    '/privacy',
    ...SERVICE_SLUGS.map((s) => `/services/${s}`),
  ];

  const projectPaths = getProjects().map((p) => `/projects/${p.slug}`);
  const allPaths = [...staticPaths, '/projects', ...projectPaths];

  const entries: MetadataRoute.Sitemap = [];

  for (const path of allPaths) {
    for (const locale of LOCALES) {
      const languages: Record<string, string> = {};
      for (const l of LOCALES) {
        languages[l] = `${SITE_URL}/${l}${path}`;
      }
      languages['x-default'] = `${SITE_URL}/uz${path}`;

      entries.push({
        url: `${SITE_URL}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === '' || path === '/projects' ? 'weekly' : 'monthly',
        priority: path === '' ? 1 : path.startsWith('/projects/') ? 0.7 : 0.8,
        alternates: { languages },
      });
    }
  }

  return entries;
}
