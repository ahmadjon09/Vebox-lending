export const SITE_URL = 'https://vebox.uz';
export const SITE_NAME = 'Vebox';
export const LOCALES = ['uz', 'ru', 'en'] as const;
export type SiteLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: SiteLocale = 'uz';

export const CONTACT = {
  phoneDisplay: '+998 94 996 51 54',
  phoneHref: 'tel:+998949965154',
  email: 'maxmudov8883@gmail.com',
  telegram1: 'https://t.me/wxkow',
  telegram1Label: 'Telegram',
  telegram2: 'https://t.me/makhmudov_sn',
  telegram2Label: '@makhmudov_sn',
} as const;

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
  { href: '/projects', key: 'projects' },
  { href: '/process', key: 'process' },
  { href: '/faq', key: 'faq' },
  { href: '/contact', key: 'contact' },
] as const;
