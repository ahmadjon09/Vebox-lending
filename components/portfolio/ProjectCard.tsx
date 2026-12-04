'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/ssr';
import { Picture } from '@/components/ui/Picture';
import { PhoneFrame } from '@/components/portfolio/PhoneFrame';
import type { Project } from '@/lib/projects';
import { getProjectContent } from '@/lib/projects';
import type { SiteLocale } from '@/lib/site';

/**
 * Portfolio card: browser-frame mockup with the real screenshot, slow
 * pan on hover (CSS only), stack chips and a live-site link.
 */
export function ProjectCard({
  project,
  priority = false,
}: {
  project: Project;
  priority?: boolean;
}) {
  const locale = useLocale() as SiteLocale;
  const tc = useTranslations('common');
  const content = getProjectContent(project, locale);
  const shot = project.screenshots['desktop-1'];
  const mobile = project.screenshots['mobile-1'];

  if (!shot) return null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[color:var(--color-hairline)] bg-[color:var(--color-glass)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-card">
      {/* browser mockup */}
      <div className="relative overflow-hidden border-b border-[color:var(--color-hairline)] bg-ink-3">
        <div className="flex items-center gap-1.5 px-4 py-2.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
          <span className="ml-3 truncate rounded-full border border-[color:var(--color-hairline)] px-3 py-0.5 text-[10px] text-muted-2">
            {project.url.replace('https://', '')}
          </span>
        </div>
        <Link
          href={`/projects/${project.slug}`}
          locale={locale}
          className="block"
          tabIndex={-1}
          aria-hidden
        >
          <div className="relative overflow-hidden" style={{ aspectRatio: '16 / 10' }}>
            <span
              className="absolute inset-0 origin-top scale-[1.12] transition-transform duration-[2600ms] ease-linear group-hover:translate-y-[-8%]"
              style={{ height: '112%' }}
            >
              <Picture
                srcsetAvif={shot.srcsetAvif}
                srcsetWebp={shot.srcsetWebp}
                src={shot.webp[0] ?? ''}
                lqip={shot.lqip}
                width={shot.width}
                height={Math.round((shot.width * 10) / 16)}
                alt=""
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px"
                priority={priority}
                className="h-full w-full"
              />
            </span>
            {/* mobile overlay in a real-looking phone shell */}
            {mobile ? (
              <span className="absolute right-4 bottom-[-14px] hidden w-[86px] sm:block">
                <PhoneFrame width={86}>
                  <Picture
                    srcsetAvif={mobile.srcsetAvif}
                    srcsetWebp={mobile.srcsetWebp}
                    src={mobile.webp[0] ?? ''}
                    lqip={mobile.lqip}
                    width={mobile.width}
                    height={Math.round(mobile.width * 2.16)}
                    alt=""
                    sizes="86px"
                    className="h-full w-full object-cover object-top"
                  />
                </PhoneFrame>
              </span>
            ) : null}
          </div>
        </Link>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[10px] font-semibold tracking-widest text-accent uppercase">
            {content.category}
          </span>
        </div>
        <h3 className="mt-3 text-lg font-semibold tracking-tight text-paper">
          <Link
            href={`/projects/${project.slug}`}
            locale={locale}
            className="hover:text-accent"
          >
            <span className="absolute inset-0" aria-hidden />
            {content.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{content.description}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {content.stack.map((tech) => (
            <li
              key={tech}
              className="rounded-full border border-[color:var(--color-hairline)] px-2.5 py-1 text-[11px] text-muted-2"
            >
              {tech}
            </li>
          ))}
        </ul>

        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 mt-5 inline-flex items-center gap-1.5 self-start rounded-full border border-[color:var(--color-hairline)] px-4 py-2 text-xs font-semibold text-paper hover:border-accent/50 hover:text-accent"
        >
          {tc('openSite')}
          <ArrowSquareOut size={13} aria-hidden />
        </a>
      </div>
    </article>
  );
}
