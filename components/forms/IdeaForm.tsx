'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { API_BASE, CONTACT, type SiteLocale } from '@/lib/site';

/**
 * Anonymous project submission (site side of the idea pipeline).
 * Posts to the backend (`NEXT_PUBLIC_API_URL/api/v1/ideas`) and — when the
 * backend is not configured — falls back to the Cloudflare `/api/send` route.
 */
export function IdeaForm({ locale, compact = false }: { locale: SiteLocale; compact?: boolean }) {
  const t = useTranslations('startPage');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [ticket, setTicket] = useState<string>('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    const form = new FormData(e.currentTarget);
    const idea = String(form.get('idea') ?? '').trim();
    if (idea.length < 20) {
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      const endpoint = API_BASE ? `${API_BASE}/api/v1/ideas` : '/api/v1/ideas';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea,
          name: String(form.get('name') ?? ''),
          contact: String(form.get('contact') ?? ''),
          budget: String(form.get('budget') ?? ''),
          locale,
          website: String(form.get('website') ?? ''), // honeypot
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; ticket?: string };
      if (res.ok && body.ok !== false) {
        setTicket(body.ticket ?? '');
        setStatus('done');
        return;
      }
      setStatus('error');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <div className="rounded-2xl hairline glass p-7">
        <p className="text-base font-semibold text-paper">{t('thanks')}</p>
        {ticket ? (
          <p className="mt-2 text-sm text-muted">
            {t('ticket')}: <span className="font-mono text-accent">#{ticket}</span>
          </p>
        ) : null}
        <p className="mt-3 text-sm text-muted">{t('success')}</p>
        <a
          href={CONTACT.botUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-ink"
        >
          Telegram bot
        </a>
      </div>
    );
  }

  const field =
    'mt-1.5 w-full rounded-xl border border-hairline bg-ink-2/60 px-3.5 py-3 text-sm text-paper placeholder:text-muted-2 focus:border-accent/60 focus:outline-none';

  return (
    <form onSubmit={onSubmit} noValidate className={`rounded-2xl hairline glass ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-muted">{t('name')}</span>
          <input name="name" maxLength={40} autoComplete="off" className={field} />
        </label>
        <label className="block text-sm">
          <span className="text-muted">{t('contact')}</span>
          <input name="contact" maxLength={80} autoComplete="off" className={field} />
          <span className="mt-1 block text-[11px] text-muted-2">{t('contactHint')}</span>
        </label>
      </div>

      <label className="mt-4 block text-sm">
        <span className="text-muted">{t('idea')}</span>
        <textarea
          name="idea"
          required
          minLength={20}
          maxLength={2000}
          rows={compact ? 4 : 6}
          placeholder={t('ideaPlaceholder')}
          className={`${field} resize-y`}
        />
      </label>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-muted">{t('budget')}</span>
          <select name="budget" className={field} defaultValue="">
            <option value="" />
            {(t.raw('budgetOptions') as string[]).map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <div className="hidden" aria-hidden>
          <label>
            {t('honeypot')}
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </div>

      {status === 'error' ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          {t('error')}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={status === 'sending'}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-full bg-accent px-7 text-sm font-semibold text-ink hover:bg-accent-2 disabled:opacity-60"
        >
          {status === 'sending' ? t('sending') : t('submit')}
        </button>
        <Link href="/privacy" locale={locale} className="text-xs text-muted-2 hover:text-paper">
          {t('anonTitle')}
        </Link>
      </div>
    </form>
  );
}
