import generated from '@/data/projects.generated.json';
import { SITE_URL, type SiteLocale } from './site';

export interface ProjectContent {
  title: string;
  category: string;
  description: string;
  highlights: string[];
  stack: string[];
}

interface ShotResult {
  avif: string[];
  webp: string[];
  srcsetAvif: string;
  srcsetWebp: string;
  width: number;
  lqip: string;
  dominant: string;
}

interface GeneratedEntry {
  url: string;
  slug: string;
  status: 'ready' | 'needs-review' | 'failed';
  fetchedAt: string;
  extracted: {
    title: string;
    metaDescription: string;
    h1: string[];
    h2: string[];
    visibleTextSample: string;
    nav: string[];
    lang: string;
    technologies: string[];
  } | null;
  screenshots: Record<string, ShotResult>;
  content: Record<SiteLocale, ProjectContent> | null;
  notes: string[];
}

const data = generated as unknown as { projects: GeneratedEntry[] };

export type Project = GeneratedEntry;

/** Projects that are actually presentable (content authored + screenshots). */
export function getProjects(): Project[] {
  return data.projects.filter(
    (p) => p.status === 'ready' && p.content && Object.keys(p.screenshots).length > 0,
  );
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}

export function getProjectSlugs(): string[] {
  return getProjects().map((p) => p.slug);
}

export function getProjectContent(project: Project, locale: SiteLocale): ProjectContent {
  const c = project.content?.[locale] ?? project.content?.uz;
  if (!c) {
    return {
      title: project.slug,
      category: '—',
      description: project.extracted?.metaDescription ?? '',
      highlights: [],
      stack: [],
    };
  }
  return c;
}

export function projectPageUrl(locale: SiteLocale, slug: string): string {
  return `${SITE_URL}/${locale}/projects/${slug}`;
}

/** Ordered list with neighbours, for prev/next navigation on detail pages. */
export function getNeighbours(slug: string): { prev?: Project; next?: Project } {
  const list = getProjects();
  const idx = list.findIndex((p) => p.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? list[idx - 1] : undefined,
    next: idx < list.length - 1 ? list[idx + 1] : undefined,
  };
}
