import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  output: "export",
  compress: true,
  // Cloudflare Pages/Workers has no sharp at runtime — never emit /_next/image.
  // Keeps build-time optimization (sizes/format via <Picture>) and drops 502s.
  images: { unoptimized: true },
  // Drop the Next.js dev/telemetry hint header on responses.
  poweredByHeader: false,
  reactStrictMode: true,
  // Preview/dev only: allows the sandbox proxy host to load HMR resources.
  // Ignored entirely by `next build` (static export).
  ...(process.env.NODE_ENV === 'development'
    ? { allowedDevOrigins: ['*.e2b.app', '*.arena.ai'] }
    : {}),
  trailingSlash: false,
  /**
   * Dev only: proxy the API to the local FastAPI server so the browser always
   * talks to one origin (the same shape Cloudflare gives us in production via
   * the worker). Production is a static export — rewrites do not apply there.
   * The admin panel is served at /a/admin; its HTML links point at /admin,
   * which is proxied too so dev navigation keeps working. For full parity
   * with production, set ADMIN_PATH=a/admin on the local backend instead.
   */
  async rewrites() {
    const backend = process.env.BACKEND_URL || 'http://127.0.0.1:7860';
    return [
      { source: '/api/v1/:path*', destination: `${backend}/api/v1/:path*` },
      { source: '/api/health', destination: `${backend}/api/health` },
      { source: '/a/admin/:path*', destination: `${backend}/admin/:path*` },
      { source: '/a/admin', destination: `${backend}/admin` },
      { source: '/admin/:path*', destination: `${backend}/admin/:path*` },
    ];
  },
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react", "motion", "next-intl"],
  },
};

export default withNextIntl(nextConfig);
