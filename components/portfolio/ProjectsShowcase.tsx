'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getProjects, getProjectContent } from '@/lib/projects';
import type { SiteLocale } from '@/lib/site';
import { ProjectCard } from './ProjectCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';

/**
 * Projects grid with category filtering. The filter only toggles
 * visibility — the grid keeps its position (no layout jump for CLS),
 * and mobile gets a horizontal snap carousel for the featured list.
 */
export function ProjectsShowcase({
  headingId,
  title,
  lead,
  limit,
  showFilters,
  showViewAll,
  hideHeading = false,
}: {
  headingId: string;
  title: string;
  lead?: string;
  limit?: number;
  showFilters: boolean;
  showViewAll: boolean;
  hideHeading?: boolean;
}) {
  const locale = useLocale() as SiteLocale;
  const tc = useTranslations('common');
  const tp = useTranslations('projectsPage');
  const all = useMemo(() => getProjects(), []);
  const [active, setActive] = useState<string>('__all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of all) set.add(getProjectContent(p, locale).category);
    return Array.from(set);
  }, [all, locale]);

  const visible = useMemo(() => {
    let list = all;
    if (active !== '__all') {
      list = list.filter((p) => getProjectContent(p, locale).category === active);
    }
    return limit ? list.slice(0, limit) : list;
  }, [all, active, locale, limit]);

  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          {hideHeading ? (
            <h2 id={headingId} className="sr-only">{title}</h2>
          ) : (
            <SectionHeading title={title} lead={lead} id={headingId} effect="reveal" />
          )}
          {showViewAll ? (
            <Link
              href="/projects"
              locale={locale}
              className="group inline-flex items-center gap-2 rounded-full hairline px-5 py-2.5 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
            >
              {tc('ctaAllProjects')}
              <ArrowRight
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          ) : null}
        </div>

        {showFilters ? (
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={tp('filterLabel')}>
            <button
              type="button"
              onClick={() => setActive('__all')}
              aria-pressed={active === '__all'}
              className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-medium ${
                active === '__all'
                  ? 'bg-accent text-ink'
                  : 'hairline text-muted hover:text-paper'
              }`}
            >
              {tp('filterAll')}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActive(cat)}
                aria-pressed={active === cat}
                className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-medium ${
                  active === cat ? 'bg-accent text-ink' : 'hairline text-muted hover:text-paper'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        ) : null}

        {/* mobile: horizontal snap carousel */}
        <ul
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:hidden"
          aria-label={tp('listLabel')}
        >
          {visible.map((p, i) => (
            <li key={p.slug} className="w-[86vw] shrink-0 snap-center">
              <ProjectCard project={p} priority={i < 1} />
            </li>
          ))}
        </ul>

        {/* tablet & desktop: grid */}
        <ul
          className="mt-10 hidden grid-cols-2 gap-5 sm:grid lg:grid-cols-2 xl:gap-6"
          aria-label={tp('listLabel')}
        >
          {visible.map((p, i) => (
            <li key={p.slug} className="min-h-0">
              <ProjectCard project={p} priority={i < 2} />
            </li>
          ))}
        </ul>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl hairline p-10 text-center text-muted">
            {tp('empty')}
          </p>
        ) : null}
      </div>
    </section>
  );
}
