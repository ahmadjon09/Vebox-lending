import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TelegramLogo, Star, UsersThree, Translate, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';
import { BOT_LOCALES, CONTACT, type SiteLocale } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('meta.bot');
  return buildPageMetadata({
    locale: locale as SiteLocale,
    path: '/bot',
    title: t('title'),
    description: t('description'),
    ogImage: `/og-cover.jpg`,
  });
}

const LANG_LABELS: Record<string, string> = {
  uz: "O'zbekcha",
  ru: 'Русский',
  en: 'English',
  tr: 'Türkçe',
  es: 'Español',
};

export default async function BotPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as SiteLocale;
  const t = await getTranslations('botPage');
  const tn = await getTranslations('nav');
  const tc = await getTranslations('common');

  const commands = t.raw('commands') as Array<{ c: string; d: string }>;
  const anon = t.raw('anon') as string[];

  return (
    <>
      <PageHero
        variant="projects"
        title={t('title')}
        lead={t('lead')}
        above={
          <Breadcrumbs
            locale={loc}
            homeLabel={tc('breadcrumbHome')}
            crumbs={[{ name: tn('bot'), path: '/bot' }]}
          />
        }
      />

      <section className="relative pb-6">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={CONTACT.botUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-ink shadow-glow hover:bg-accent-2"
            >
              <TelegramLogo size={17} weight="bold" aria-hidden />
              {t('cta')}
            </a>
            <span className="font-mono text-sm text-muted">@{CONTACT.botUsername}</span>
          </div>
        </div>
      </section>

      <section className="relative py-12">
        <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr]">
          <div className="rounded-2xl hairline glass p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <span className="font-mono text-accent">/</span>
              {t('commandsTitle')}
            </h2>
            <dl className="mt-4 divide-y divide-[color:var(--color-hairline)]">
              {commands.map((cmd) => (
                <div key={cmd.c} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-5">
                  <dt className="w-24 shrink-0 font-mono text-sm text-accent">{cmd.c}</dt>
                  <dd className="text-sm leading-relaxed text-muted">{cmd.d}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-4">
            <div className="rounded-2xl hairline glass p-6">
              <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
                <Translate size={19} weight="duotone" className="text-accent" aria-hidden />
                {t('langsTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{t('langsText')}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {BOT_LOCALES.map((l) => (
                  <li
                    key={l}
                    className="rounded-full border border-hairline px-3 py-1.5 text-xs font-medium text-paper/85"
                  >
                    <span className="font-mono text-accent">{l}</span> · {LANG_LABELS[l]}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl hairline bg-linear-to-b from-violet/10 to-transparent p-6">
              <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
                <Star size={19} weight="duotone" className="text-violet" aria-hidden />
                {t('starsTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{t('starsText')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative pb-14">
        <div className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 sm:px-6 md:grid-cols-2">
          <div className="rounded-2xl border border-accent/25 bg-accent/5 p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <EyeSlash size={19} weight="duotone" className="text-accent" aria-hidden />
              {t('anonTitle')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {anon.map((a) => (
                <li key={a} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {a}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl hairline glass p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <UsersThree size={19} weight="duotone" className="text-violet" aria-hidden />
              {t('supportTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{t('supportText')}</p>
            <div className="mt-5 rounded-xl border border-hairline bg-ink-2/70 p-4 font-mono text-[12px] leading-relaxed text-muted">
              <p className="text-paper">@support · Alisher M. · online</p>
              <p>@wxkow · Vebox · online</p>
              <p className="text-muted-2">◀ 1/3 ▶</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
