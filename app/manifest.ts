import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vebox — sayt, bot va AI platforma',
    short_name: 'Vebox',
    description:
      "Vebox — veb-sayt, Telegram bot, SaaS va AI platformalar. Oddiy landing va bot bepul. Namangan, O'zbekiston.",
    start_url: '/uz',
    display: 'standalone',
    background_color: '#05080f',
    theme_color: '#05080f',
    lang: 'uz',
    categories: ['business', 'developer', 'productivity'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/logo.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcuts: [
      { name: 'Boshlash', short_name: 'Start', url: '/uz/start' },
      { name: 'Bot', short_name: 'Bot', url: '/uz/bot' },
    ],
  };
}
