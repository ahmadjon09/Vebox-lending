import { Link } from '@/i18n/routing';
import { breadcrumbJsonLd, jsonLdGraph } from '@/lib/seo';
import type { SiteLocale } from '@/lib/site';
import { JsonLd } from './JsonLd';

export interface Crumb {
  name: string;
  path: string;
}

/**
 * Visible breadcrumbs + BreadcrumbList JSON-LD (required on every inner page).
 */
export function Breadcrumbs({
  locale,
  crumbs,
  homeLabel,
}: {
  locale: SiteLocale;
  crumbs: Crumb[];
  homeLabel: string;
}) {
  const all: Crumb[] = [{ name: homeLabel, path: '/' }, ...crumbs];
  return (
    <>
      <JsonLd data={jsonLdGraph([breadcrumbJsonLd(locale, all)], locale)} />
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-2">
          {all.map((c, i) => {
            const last = i === all.length - 1;
            return (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden className="text-muted-2/60">
                    /
                  </span>
                ) : null}
                {last ? (
                  <span aria-current="page" className="text-paper">
                    {c.name}
                  </span>
                ) : (
                  <Link
                    href={c.path}
                    locale={locale}
                    className="hover:text-paper"
                  >
                    {c.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
