'use client';

import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';
import { getProjects, getProjectContent } from '@/lib/projects';
import { Picture } from '@/components/ui/Picture';
import type { SiteLocale } from '@/lib/site';

const CircularGallery = dynamic(
  () => import('@/components/reactbits/ui/CircularGallery'),
  { ssr: false },
);

/**
 * Drag/scroll circular gallery of real project screenshots (hero strip on
 * the projects page). Titles are per-locale.
 */
export function ProjectGallery() {
  const locale = useLocale() as SiteLocale;
  const projects = getProjects();

  const items = projects.flatMap((p) => {
    const content = getProjectContent(p, locale);
    const out: Array<{
      image: string;
      text: string;
      alt: string;
      srcsetAvif: string;
      srcsetWebp: string;
      lqip: string;
    }> = [];
    const d = p.screenshots['desktop-1'];
    const m = p.screenshots['mobile-1'];
    for (const [shot, suffix] of [
      [d, content.title],
      [m, `${content.title} · mobile`],
    ] as const) {
      if (!shot) continue;
      out.push({
        image: shot.webp[1] ?? shot.webp[0] ?? '',
        text: suffix,
        alt: suffix,
        srcsetAvif: shot.srcsetAvif,
        srcsetWebp: shot.srcsetWebp,
        lqip: shot.lqip,
      });
    }
    return out;
  });

  if (items.length === 0) return null;

  return (
    <>
      {/* mobile: simple snap row — big gallery crops badly on narrow screens */}
      <div
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:hidden"
        aria-hidden
      >
        {items.map((item, i) => (
          <figure
            key={i}
            className="w-[78vw] shrink-0 snap-center overflow-hidden rounded-2xl border border-hairline"
          >
            <Picture
              srcsetAvif={item.srcsetAvif}
              srcsetWebp={item.srcsetWebp}
              src={item.image}
              lqip={item.lqip}
              width={960}
              height={600}
              alt={item.alt}
              sizes="(max-width: 640px) 78vw, 300px"
              className="aspect-[16/10] w-full object-cover object-top"
            />
            <figcaption className="bg-ink-2 px-4 py-2.5 text-xs font-semibold text-muted">
              {item.text}
            </figcaption>
          </figure>
        ))}
      </div>

      {/* desktop: curved circular gallery */}
      <div className="relative hidden h-[440px] w-full overflow-hidden sm:block" aria-hidden>
        <CircularGallery
          items={items}
          bend={1.1}
          textColor="#eaf3ff"
          borderRadius={0.12}
          scrollSpeed={1.1}
          scrollEase={0.9}
          itemSize={1.15}
          itemAspect={1.15}
          gap={0.14}
          wave={0.12}
          fadeEdges={0.5}
          shadow={0.45}
          showTitles
          snap
          autoScroll={0.3}
          dpr={1.5}
        />
      </div>
    </>
  );
}
