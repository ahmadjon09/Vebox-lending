'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, ChatCircleDots } from '@phosphor-icons/react/dist/ssr';
import { API_BASE, type SiteLocale } from '@/lib/site';

interface FeedItem {
  ticket: string;
  alias: string;
  idea: string;
  reply: string;
  lang: string;
}

const COPY = {
  uz: { title: 'So\u2019nggi javoblar', lead: 'Sayt orqali yuborilgan anonim g\u2019oyalar va ularga berilgan javoblar.', empty: null },
  ru: { title: 'Последние ответы', lead: 'Анонимные идеи с сайта и ответы на них.', empty: null },
  en: { title: 'Recent answers', lead: 'Anonymous ideas sent from the site and the replies they got.', empty: null },
} as const;

/**
 * Public wall of answered ideas. Client-side on purpose: the site is a static
 * export, so the API is queried at runtime and the block simply stays hidden
 * when the backend is not configured or has no answered ideas yet.
 */
export function AnonFeed({ locale }: { locale: SiteLocale }) {
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const copy = COPY[locale] ?? COPY.uz;

  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/v1/ideas/feed?limit=6`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((body: { items?: FeedItem[] }) => {
        if (alive) setItems(body.items ?? []);
      })
      .catch(() => {
        if (alive) setItems([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!items || items.length === 0) return null;

  return (
    <section aria-labelledby="anon-feed" className="relative pb-24">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <h2 id="anon-feed" className="text-xs font-semibold tracking-[0.2em] text-muted-2 uppercase">
          {copy.title}
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted">{copy.lead}</p>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.ticket} className="rounded-2xl hairline glass p-5">
              <p className="flex items-center gap-2 text-[11px] tracking-wide text-muted-2 uppercase">
                <ChatCircleDots size={14} weight="duotone" className="text-accent" aria-hidden />
                <code className="font-mono">#{item.ticket}</code> · {item.alias}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-paper/85">{item.idea}</p>
              <p className="mt-3 flex gap-2 border-t border-hairline pt-3 text-sm leading-relaxed text-muted">
                <CheckCircle size={16} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden />
                {item.reply}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
