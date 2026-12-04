'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  Copy,
  EnvelopeSimple,
  Phone,
  TelegramLogo,
  Check,
} from '@phosphor-icons/react/dist/ssr';
import { CONTACT } from '@/lib/site';
import { useState } from 'react';

interface CardDef {
  key: string;
  label: string;
  value: string;
  href: string;
  icon: typeof Phone;
  external?: boolean;
  copyable: string;
}

export function ContactCards() {
  const t = useTranslations('contactPage');
  const tc = useTranslations('common');
  const [copied, setCopied] = useState<string | null>(null);

  const cards: CardDef[] = [
    {
      key: 'phone',
      label: t('cards.phone'),
      value: CONTACT.phoneDisplay,
      href: CONTACT.phoneHref,
      icon: Phone,
      copyable: CONTACT.phoneDisplay,
    },
    {
      key: 'email',
      label: t('cards.email'),
      value: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
      icon: EnvelopeSimple,
      copyable: CONTACT.email,
    },
    {
      key: 'telegram',
      label: t('cards.telegram'),
      value: 't.me/wxkow',
      href: CONTACT.telegram1,
      icon: TelegramLogo,
      external: true,
      copyable: CONTACT.telegram1,
    },
    {
      key: 'telegram2',
      label: t('cards.telegram2'),
      value: CONTACT.telegram2Label,
      href: CONTACT.telegram2,
      icon: TelegramLogo,
      external: true,
      copyable: CONTACT.telegram2,
    },
  ];

  async function copy(card: CardDef) {
    try {
      await navigator.clipboard.writeText(card.copyable);
      setCopied(card.key);
      toast.success(tc('copied'));
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast.error(tc('copy'));
    }
  }

  return (
    <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <li
            key={card.key}
            className="group flex min-w-0 items-center gap-4 rounded-2xl hairline glass p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/40 sm:p-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
              <Icon size={21} weight="duotone" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-widest text-muted-2 uppercase">
                {card.label}
              </p>
              <a
                href={card.href}
                {...(card.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="mt-0.5 block truncate text-sm font-semibold text-paper hover:text-accent"
              >
                {card.value}
              </a>
            </div>
            <button
              type="button"
              onClick={() => copy(card)}
              aria-label={`${tc('copy')}: ${card.value}`}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full hairline text-muted hover:text-accent"
            >
              {copied === card.key ? (
                <Check size={16} weight="bold" className="text-accent" aria-hidden />
              ) : (
                <Copy size={16} aria-hidden />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
