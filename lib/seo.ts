import type { Metadata } from 'next';
import { SITE_URL, SITE_NAME, LOCALES, type SiteLocale } from './site';

/** hreflang alternates for a locale-relative path like "/services". */
export function languageAlternates(path: string): Record<string, string> {
  const suffix = path === '/' ? '' : path;
  const out: Record<string, string> = {};
  for (const l of LOCALES) out[l] = `${SITE_URL}/${l}${suffix}`;
  out['x-default'] = `${SITE_URL}/uz${suffix}`;
  return out;
}

interface PageSeoInput {
  locale: SiteLocale;
  path: string; // locale-relative, e.g. "/services/web-apps"
  title: string;
  description: string;
  ogImage?: string;
}

export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  ogImage,
}: PageSeoInput): Metadata {
  const url = `${SITE_URL}/${locale}${path === '/' ? '' : path}`;
  const ogLocales: Record<SiteLocale, string> = {
    uz: 'uz_UZ',
    ru: 'ru_RU',
    en: 'en_US',
  };
  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description,
      url,
      locale: ogLocales[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => ogLocales[l]),
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                width: 1200,
                height: 630,
                alt: title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

/* ── JSON-LD helpers ──────────────────────────────────────────────────────── */

export function organizationJsonLd(locale: SiteLocale) {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    description:
      locale === 'ru'
        ? 'Студия веб-разработки из Намангана: сайты, боты, SaaS, игры.'
        : locale === 'en'
          ? 'Web development studio in Namangan: websites, bots, SaaS, games.'
          : "Namangandagi veb-raqamli studiya: saytlar, botlar, SaaS, o'yinlar.",
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Namangan',
      addressCountry: 'UZ',
    },
    areaServed: { '@type': 'Country', name: 'Uzbekistan' },
    sameAs: ['https://t.me/wxkow', 'https://t.me/makhmudov_sn'],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+998-94-996-51-54',
        contactType: 'sales',
        email: 'maxmudov8883@gmail.com',
        availableLanguage: ['uz', 'ru', 'en'],
      },
    ],
  };
}

export function websiteJsonLd(locale: SiteLocale) {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/${locale}#website`,
    url: `${SITE_URL}/${locale}`,
    name: SITE_NAME,
    inLanguage: locale,
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
}

export function breadcrumbJsonLd(
  locale: SiteLocale,
  crumbs: Array<{ name: string; path: string }>,
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}/${locale}${c.path === '/' ? '' : c.path}`,
    })),
  };
}

export function faqJsonLd(items: Array<{ q: string; a: string }>) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}

export function serviceJsonLd(opts: {
  locale: SiteLocale;
  slug: string;
  name: string;
  description: string;
}) {
  return {
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    url: `${SITE_URL}/${opts.locale}/services/${opts.slug}`,
    provider: { '@id': `${SITE_URL}/#organization` },
    areaServed: { '@type': 'Country', name: 'Uzbekistan' },
    serviceType: opts.name,
  };
}

export function creativeWorkJsonLd(opts: {
  locale: SiteLocale;
  slug: string;
  name: string;
  description: string;
  url: string;
  image: string[];
  keywords?: string[];
}) {
  return {
    '@type': 'CreativeWork',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    image: opts.image,
    ...(opts.keywords ? { keywords: opts.keywords.join(', ') } : {}),
    creator: { '@id': `${SITE_URL}/#organization` },
    inLanguage: opts.locale,
  };
}

export function itemListJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@type': 'ItemList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      url: it.url,
    })),
  };
}

/** Service catalogue attached to the organization (home page). */
export function offerCatalogJsonLd(
  locale: SiteLocale,
  services: Array<{ name: string; description: string; url: string }>,
) {
  return {
    '@type': 'OfferCatalog',
    name: SITE_NAME,
    itemListElement: services.map((s) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: s.name,
        description: s.description,
        url: s.url,
        provider: { '@id': `${SITE_URL}/#organization` },
      },
    })),
    inLanguage: locale,
  };
}

/** Contact page schema. */
export function contactPageJsonLd(locale: SiteLocale) {
  return {
    '@type': 'ContactPage',
    name: `${SITE_NAME} — ${locale === 'ru' ? 'Контакты' : locale === 'en' ? 'Contact' : 'Aloqa'}`,
    url: `${SITE_URL}/${locale}/contact`,
    mainEntity: { '@id': `${SITE_URL}/#organization` },
    inLanguage: locale,
  };
}

/** Wraps a set of nodes into a single @graph document. */
export function jsonLdGraph(nodes: Array<Record<string, unknown>>, locale: SiteLocale) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes.map((n) => ({ inLanguage: locale, ...n })),
  };
}
