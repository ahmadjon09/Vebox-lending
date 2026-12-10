'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname, Link } from '@/i18n/routing';
import { NAV_ITEMS, CONTACT, type SiteLocale } from '@/lib/site';
import { LangSwitcher } from './LangSwitcher';
import { MobileMenu, MobileMenuItem } from './MobileMenu';
import { LinkFX } from '@/components/ui/LinkFX';
import Magnet from '@/components/reactbits/animations/Magnet';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';

export function Header({ locale }: { locale: SiteLocale }) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-hairline transition-[background-color,backdrop-filter,box-shadow] duration-200 ${
        scrolled
          ? 'bg-ink/92 shadow-card backdrop-blur-xl'
          : 'bg-ink/72 backdrop-blur-lg'
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
      >
        {t('skip')}
      </a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px]">
        <Link
          href="/"
          locale={locale}
          className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-paper"
          aria-label="Vebox"
        >
          <Image
            src="/logo.png"
            alt=""
            width={34}
            height={34}
            priority
            className="h-[30px] w-[30px] drop-shadow-[0_0_14px_rgba(53,230,255,0.45)] sm:h-[34px] sm:w-[34px]"
          />
          <span className="tracking-[0.16em]">VEBOX</span>
          <span className="text-accent" aria-hidden>
            .
          </span>
        </Link>

        <nav aria-label={tc('brand')} className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <li key={item.key}>
                  <LinkFX
                    href={item.href}
                    locale={locale}
                    className={`rounded-full px-3 py-2 text-[13px] font-medium ${
                      active ? 'bg-accent/12 text-accent' : 'text-muted hover:text-paper'
                    }`}
                  >
                    {t(item.key)}
                  </LinkFX>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitcher className="hidden sm:flex" />
          <div className="hidden md:block">
            <Magnet padding={28} magnetStrength={2.2} maxOffset={6}>
              <Link
              href="/contact"
              locale={locale}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-ink hover:bg-accent-2"
            >
                {tc('ctaContact')}
                <ArrowRight size={15} weight="bold" aria-hidden />
              </Link>
            </Magnet>
          </div>
          <MobileMenu label={t('openMenu')} closeLabel={t('closeMenu')}>
            {[
              ...NAV_ITEMS.map((item) => (
                <MobileMenuItem key={item.key}>
                  <LinkFX
                    href={item.href}
                    locale={locale}
                    className="min-h-14 w-full items-center justify-between gap-3 px-2 py-3 text-[19px] font-semibold text-paper"
                    trailing={<ArrowRight size={18} className="text-accent" aria-hidden />}
                  >
                    {t(item.key)}
                  </LinkFX>
                </MobileMenuItem>
              )),
              <MobileMenuItem key="contact-cta">
                <Link
                  href="/contact"
                  locale={locale}
                  className="mt-3 flex min-h-12 w-full items-center justify-center rounded-full bg-accent font-semibold text-ink"
                >
                  {tc('ctaContact')}
                </Link>
              </MobileMenuItem>,
              <MobileMenuItem key="extras">
                <div className="flex items-center justify-center px-2 py-4">
                  <LangSwitcher />
                </div>
              </MobileMenuItem>,
              <MobileMenuItem key="phone">
                <a
                  href={CONTACT.phoneHref}
                  className="block px-2 py-3 text-base text-muted hover:text-paper"
                >
                  {CONTACT.phoneDisplay}
                </a>
              </MobileMenuItem>,
            ]}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
