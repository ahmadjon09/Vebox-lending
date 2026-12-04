'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { LOCALES, type SiteLocale } from '@/lib/site';
import { useEffect, useTransition } from 'react';

const LABELS: Record<SiteLocale, string> = { uz: 'UZ', ru: 'RU', en: 'EN' };

/**
 * Compact UZ · RU · EN switcher. Stays on the current page, sets the
 * NEXT_LOCALE cookie so the middleware honours the choice on later visits.
 */
export function LangSwitcher({ className }: { className?: string }) {
  const locale = useLocale() as SiteLocale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  // Persist the manual language choice for the middleware (external system).
  useEffect(() => {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
  }, [locale]);

  function switchTo(next: SiteLocale) {
    if (next === locale) return;
    startTransition(() => {
      router.replace(pathname, { locale: next });
    });
  }

  return (
    <div
      role="group"
      aria-label="Language"
      className={`flex w-fit items-center gap-0.5 rounded-full hairline p-0.5 ${className ?? ''}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          disabled={pending}
          onClick={() => switchTo(l)}
          aria-current={l === locale ? 'true' : undefined}
          aria-label={LABELS[l]}
          className={`min-h-8 min-w-9 cursor-pointer rounded-full px-2 text-[11px] font-semibold tracking-widest ${
            l === locale
              ? 'bg-accent text-ink'
              : 'text-muted hover:text-paper'
          }`}
        >
          {LABELS[l]}
        </button>
      ))}
    </div>
  );
}
