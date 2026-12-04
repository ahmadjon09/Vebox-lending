import {
  GlobeHemisphereWest,
  Layout,
  Stack,
  Robot,
  ChatsCircle,
  GameController,
  ArrowRight,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { SERVICE_SLUGS, type ServiceSlug, type SiteLocale } from '@/lib/site';
import { SectionHeading } from '@/components/ui/SectionHeading';

const ICONS: Record<ServiceSlug, Icon> = {
  websites: GlobeHemisphereWest,
  'web-apps': Layout,
  saas: Stack,
  'telegram-bots': Robot,
  'ai-chat': ChatsCircle,
  games: GameController,
};

export function ServicesGrid({
  locale,
  headingId,
  title,
  lead,
  hideHeading = false,
}: {
  locale: SiteLocale;
  headingId: string;
  title: string;
  lead: string;
  hideHeading?: boolean;
}) {
  const t = useTranslations('services');
  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {hideHeading ? (
          <h2 id={headingId} className="sr-only">{title}</h2>
        ) : (
          <SectionHeading title={title} lead={lead} id={headingId} />
        )}
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_SLUGS.map((slug) => {
            const Icon = ICONS[slug];
            return (
              <li key={slug} className="group relative">
                <Link
                  href={`/services/${slug}`}
                  locale={locale}
                  className="flex h-full flex-col rounded-2xl hairline glass p-6 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-card"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/12 text-accent transition-transform duration-200 group-hover:scale-105">
                      <Icon size={22} weight="duotone" aria-hidden />
                    </span>
                    <ArrowRight
                      size={17}
                      className="text-muted-2 transition-all duration-200 group-hover:translate-x-1 group-hover:text-accent"
                      aria-hidden
                    />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight text-paper">
                    {t(`${slug}.title`)}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted">
                    {t(`${slug}.short`)}
                  </p>
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {(t.raw(`${slug}.stack`) as string[]).slice(0, 3).map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-hairline px-2.5 py-1 text-[11px] text-muted-2"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
