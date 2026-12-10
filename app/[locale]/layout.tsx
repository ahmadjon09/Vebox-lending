import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import '@fontsource-variable/unbounded/wght.css';
import '@fontsource-variable/manrope/wght.css';
import { Toaster } from 'sonner';
import { routing } from '@/i18n/routing';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SmoothScroll } from '@/components/scroll/SmoothScroll';
import { CursorFX } from '@/components/effects/CursorFX';
import ClickSpark from '@/components/reactbits/animations/ClickSpark';
import { JsonLd } from '@/components/ui/JsonLd';
import { jsonLdGraph, organizationJsonLd, websiteJsonLd } from '@/lib/seo';
import { SITE_URL, type SiteLocale } from '@/lib/site';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: 'Vebox',
      template: '%s | Vebox',
    },
    alternates: {
      languages: {
        uz: `${SITE_URL}/uz`,
        ru: `${SITE_URL}/ru`,
        en: `${SITE_URL}/en`,
        'x-default': `${SITE_URL}/uz`,
      },
    },
    openGraph: {
      siteName: 'Vebox',
      locale,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [{ color: '#05080f' }],
  width: 'device-width',
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <NextIntlClientProvider>
          <SmoothScroll />
          <CursorFX />
          <ClickSpark sparkColor="#35e6ff" sparkSize={8} sparkRadius={24} sparkCount={7} duration={0.42} shape="star" glow={0.5}>
            <Header locale={locale as SiteLocale} />
            <main id="main" tabIndex={-1} className="outline-none">
              {children}
            </main>
            <Footer locale={locale as SiteLocale} />
          </ClickSpark>
          <Toaster
            theme="dark"
            position="bottom-center"
            toastOptions={{
              style: {
                background: '#0f172a',
                border: '1px solid rgba(234,243,255,0.14)',
                color: '#eaf3ff',
              },
            }}
          />
        </NextIntlClientProvider>
        <JsonLd
          data={jsonLdGraph(
            [organizationJsonLd(locale as SiteLocale), websiteJsonLd(locale as SiteLocale)],
            locale as SiteLocale,
          )}
        />
      </body>
    </html>
  );
}
