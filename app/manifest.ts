import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vebox',
    short_name: 'Vebox',
    description:
      'Vebox — veb-sayt, Telegram bot, SaaS va o\'yin ishlab chiqaruvchi studiya. Toshkent.',
    start_url: '/uz',
    display: 'standalone',
    background_color: '#0b0d0a',
    theme_color: '#0b0d0a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
