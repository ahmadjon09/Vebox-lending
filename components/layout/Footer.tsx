import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import Image from 'next/image';
import { NAV_ITEMS, SECONDARY_NAV, CONTACT, type SiteLocale } from '@/lib/site';
import { LangSwitcher } from './LangSwitcher';
import { LinkFX } from '@/components/ui/LinkFX';

export function Footer({ locale }: { locale: SiteLocale }) {
  const t = useTranslations('nav');
  const tf = useTranslations('footer');
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-hairline bg-ink-2">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link
            href="/"
            locale={locale}
            className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight text-paper"
          >
            <Image src="/logo.png" alt="" width={44} height={44} className="h-11 w-11" />
            <span className="tracking-[0.16em]">VEBOX</span>
            <span className="text-accent" aria-hidden>
              .
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{tf('about')}</p>
          <p className="mt-6 text-xs tracking-widest text-muted-2 uppercase">
            {tf('madeIn')}
          </p>
        </div>

        <nav aria-label={tf('navLabel')}>
          <h2 className="text-xs font-semibold tracking-widest text-muted-2 uppercase">
            {tf('navLabel')}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <LinkFX
                  href={item.href}
                  locale={locale}
                  className="text-sm text-muted hover:text-paper"
                  scramble={20}
                >
                  {t(item.key)}
                </LinkFX>
              </li>
            ))}
            {SECONDARY_NAV.filter((i) => i.key !== 'privacy').map((item) => (
              <li key={item.key}>
                <LinkFX
                  href={item.href}
                  locale={locale}
                  className="text-sm text-muted hover:text-paper"
                  scramble={20}
                >
                  {t(item.key)}
                </LinkFX>
              </li>
            ))}
            <li>
              <LinkFX
                href="/privacy"
                locale={locale}
                className="text-sm text-muted hover:text-paper"
                scramble={20}
              >
                {t('privacy')}
              </LinkFX>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-semibold tracking-widest text-muted-2 uppercase">
            {tf('contactLabel')}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <LinkFX href={CONTACT.phoneHref} external className="text-muted hover:text-paper" scramble={0}>
                {CONTACT.phoneDisplay}
              </LinkFX>
            </li>
            <li>
              <LinkFX
                href={`mailto:${CONTACT.email}`}
                external
                className="break-all text-muted hover:text-paper"
                scramble={0}
              >
                {CONTACT.email}
              </LinkFX>
            </li>
            <li>
              <LinkFX
                href={CONTACT.telegram1}
                external
                className="text-muted hover:text-paper"
              >
                {CONTACT.telegram1Label}
              </LinkFX>
            </li>
            <li>
              <LinkFX
                href={CONTACT.telegram2}
                external
                className="text-muted hover:text-paper"
              >
                {CONTACT.telegram2Label}
              </LinkFX>
            </li>
          </ul>
          <div className="mt-6 w-fit">
            <LangSwitcher />
          </div>
        </div>
      </div>

      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <p className="text-xs text-muted-2">{tf('rights', { year })}</p>
          <p className="text-xs text-muted-2">vebox.uz</p>
        </div>
      </div>
    </footer>
  );
}
