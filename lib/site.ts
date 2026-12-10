export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://vebox.uz';
export const SITE_NAME = 'Vebox';
export const SITE_TAGLINE = 'Vebox — sayt, bot va AI platforma';
export const LOCALES = ['uz', 'ru', 'en'] as const;
export type SiteLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: SiteLocale = 'uz';

/** Languages the Telegram bot speaks (auto-detected, switchable with /lang). */
export const BOT_LOCALES = ['uz', 'ru', 'en', 'tr', 'es'] as const;
export type BotLocale = (typeof BOT_LOCALES)[number];

export const CONTACT = {
  phoneDisplay: '+998 94 996 51 54',
  phoneHref: 'tel:+998949965154',
  email: 'maxmudov8883@gmail.com',
  telegram1: 'https://t.me/wxkow',
  telegram1Label: 'Telegram',
  telegram2: 'https://t.me/makhmudov_sn',
  telegram2Label: '@makhmudov_sn',
  /** Main project / idea bot — set NEXT_PUBLIC_BOT_USERNAME to your bot. */
  botUsername: process.env.NEXT_PUBLIC_BOT_USERNAME || 'Veboxuzbot',
  botUrl: `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || 'Veboxuzbot'}`,
  supportUsername: process.env.NEXT_PUBLIC_SUPPORT_USERNAME || 'wxkow',
} as const;

/**
 * Backend (FastAPI on a Hugging Face Gradio Space + Neon Postgres).
 * Empty string = same-origin (the Cloudflare `/api/send` fallback).
 */
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');

export const SERVICE_SLUGS = [
  'websites',
  'web-apps',
  'saas',
  'telegram-bots',
  'ai-chat',
  'games',
] as const;
export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

export const NAV_ITEMS = [
  { href: '/services', key: 'services' },
  { href: '/pricing', key: 'pricing' },
  { href: '/platform', key: 'platform' },
  { href: '/bot', key: 'bot' },
  { href: '/projects', key: 'projects' },
  { href: '/contact', key: 'contact' },
] as const;

/** Secondary links kept in the footer only (keeps the header airy). */
export const SECONDARY_NAV = [
  { href: '/start', key: 'start' },
  { href: '/process', key: 'process' },
  { href: '/faq', key: 'faq' },
  { href: '/privacy', key: 'privacy' },
] as const;

/**
 * What we give away for free vs. what the client pays for.
 * Single source of truth for /pricing, the home teaser and llms.txt.
 */
export const OFFER_TIERS = [
  {
    id: 'free-landing',
    price: 0,
    unit: 'free',
    highlight: true,
    includes: ['1 page', '3 languages', 'SEO + AI-ready', 'subdomain', 'Telegram form'],
  },
  {
    id: 'free-bot',
    price: 0,
    unit: 'free',
    highlight: true,
    includes: ['Telegram bot', '5 languages', 'inline buttons', '/help /about /support', 'admin replies'],
  },
  {
    id: 'hosting',
    price: 0,
    unit: 'free',
    highlight: false,
    includes: ['static hosting', 'CDN cache', 'auto HTTPS', 'vebox.uz subdomain'],
  },
  {
    id: 'server',
    price: 0,
    unit: 'paid',
    highlight: false,
    includes: ['Neon Postgres', 'Gradio/FastAPI runtime', 'webhook + cron', 'backups', 'rate limits'],
  },
  {
    id: 'product',
    price: 0,
    unit: 'quote',
    highlight: false,
    includes: ['SaaS / dashboard', 'payments', 'AI assistant', 'multi-tenant', '24/7 support'],
  },
] as const;

export type OfferTierId = (typeof OFFER_TIERS)[number]['id'];
