import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  trailingSlash: false,
  images: {
    // Served through <picture> with pre-generated AVIF/WebP (sharp, see
    // scripts/sync-projects.ts) so the runtime image optimizer is not needed
    // on Cloudflare Workers. Keeps LCP deterministic and cacheable.
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react', 'motion', 'next-intl'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
          },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
