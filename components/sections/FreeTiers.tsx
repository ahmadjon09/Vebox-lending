import { Check, Gift, HardDrives, Sparkle, TelegramLogo, Globe } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { SiteLocale } from '@/lib/site';

const TIER_ICONS: Record<string, Icon> = {
  'free-landing': Globe,
  'free-bot': TelegramLogo,
  hosting: Sparkle,
  server: HardDrives,
  product: Gift,
};

/**
 * The "what is free / what is paid" block. Single source of truth for the
 * promise we make on every page: landing + bot + static hosting are free.
 */
export function FreeTiers({
  locale,
  headingId,
  showCta = true,
}: {
  locale: SiteLocale;
  headingId: string;
  showCta?: boolean;
}) {
  const t = useTranslations('home');
  const tf = useTranslations('free');
  const tp = useTranslations('pricingPage');

  const tiers = [
    { id: 'free-landing', tag: 'free', price: tf('tag'), note: tf('landing.note'), title: tf('landing.title') },
    { id: 'free-bot', tag: 'free', price: tf('tag'), note: tf('bot.note'), title: tf('bot.title') },
    { id: 'hosting', tag: 'free', price: tf('tag'), note: tf('hosting.note'), title: tf('hosting.title') },
    { id: 'server', tag: 'paid', price: tf('tagPaid'), note: tf('server.note'), title: tf('server.title') },
    { id: 'product', tag: 'quote', price: tf('tagQuote'), note: tf('product.note'), title: tf('product.title') },
  ] as const;

  return (
    <section aria-labelledby={headingId} className="relative py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <SectionHeading title={t('freeTitle')} lead={t('freeLead')} id={headingId} effect="reveal" />

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier, i) => {
            const Icon = TIER_ICONS[tier.id] ?? Sparkle;
            const free = tier.tag === 'free';
            return (
              <li
                key={tier.id}
                className={`group relative flex flex-col rounded-2xl hairline p-6 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-1 ${
                  free
                    ? 'bg-linear-to-b from-accent/10 to-transparent hover:border-accent/45'
                    : 'glass hover:border-hairline-strong'
                } ${i === 0 ? 'lg:col-span-1' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      free ? 'bg-accent/15 text-accent' : 'bg-violet/15 text-violet'
                    }`}
                  >
                    <Icon size={22} weight="duotone" aria-hidden />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase ${
                      free
                        ? 'bg-accent text-ink'
                        : tier.tag === 'paid'
                          ? 'border border-violet/40 text-violet'
                          : 'border border-hairline-strong text-muted'
                    }`}
                  >
                    {tier.price}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-paper">{tier.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{tier.note}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-2">
                  <Check size={14} weight="bold" className={free ? 'text-accent' : 'text-violet'} aria-hidden />
                  {tp('includes')}
                </p>
              </li>
            );
          })}
        </ul>

        {showCta ? (
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/start"
              locale={locale}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
            >
              {t('freeCta')}
            </Link>
            <Link
              href="/pricing"
              locale={locale}
              className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-6 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
            >
              {tp('title')}
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
