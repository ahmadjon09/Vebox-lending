import { CheckCircle, Robot, ArrowRight, TelegramLogo, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { CONTACT, type SiteLocale } from '@/lib/site';

/**
 * Two-sided pitch: the site is machine-readable (AI agents / crawlers) and the
 * bot is the fastest, anonymous way to send an idea.
 */
export function AiBotSplit({ locale, headingId }: { locale: SiteLocale; headingId: string }) {
  const t = useTranslations('home');
  const points = t.raw('aiPoints') as string[];

  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden py-20 sm:py-28">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        aria-hidden
        style={{
          background:
            'radial-gradient(900px 420px at 15% 0%, rgba(53,230,255,0.10), transparent 60%), radial-gradient(760px 420px at 90% 100%, rgba(139,107,245,0.12), transparent 60%)',
        }}
      />
      <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <span className="sr-only" id={headingId}>
          {t('aiTitle')}
        </span>
        <div className="grid gap-4 lg:grid-cols-2">
          {/* AI-ready */}
          <article className="flex flex-col rounded-3xl hairline glass p-7 sm:p-9">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/12 text-accent">
              <Sparkle size={24} weight="duotone" aria-hidden />
            </span>
            <h2 className="mt-6 font-display text-[clamp(1.35rem,2.6vw,1.9rem)] leading-tight font-semibold tracking-tight">
              {t('aiTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{t('aiLead')}</p>
            <ul className="mt-6 grid gap-2.5">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm text-paper/90">
                  <CheckCircle size={17} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
            <Link
              href="/platform"
              locale={locale}
              className="mt-auto inline-flex items-center gap-2 pt-7 text-sm font-semibold text-accent hover:gap-3"
            >
              {t('aiCta')}
              <ArrowRight size={15} weight="bold" aria-hidden />
            </Link>
          </article>

          {/* Bot */}
          <article className="flex flex-col rounded-3xl hairline bg-linear-to-b from-violet/12 to-transparent p-7 sm:p-9">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet/15 text-violet">
              <Robot size={24} weight="duotone" aria-hidden />
            </span>
            <h2 className="mt-6 font-display text-[clamp(1.35rem,2.6vw,1.9rem)] leading-tight font-semibold tracking-tight">
              {t('botTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{t('botLead')}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-7">
              <a
                href={CONTACT.botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink hover:bg-accent-2"
              >
                <TelegramLogo size={16} weight="bold" aria-hidden />
                {t('botCta')}
              </a>
              <Link
                href="/bot"
                locale={locale}
                className="inline-flex min-h-11 items-center gap-2 rounded-full hairline px-6 text-sm font-semibold text-paper hover:border-accent/50 hover:text-accent"
              >
                /help · /about · /support
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
