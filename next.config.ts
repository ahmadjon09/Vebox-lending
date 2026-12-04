import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  output: "export",
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  trailingSlash: false,
  images: {
    // Served through <picture> with pre-generated AVIF/WebP (sharp, see
    // scripts/sync-projects.ts) so the runtime image optimizer is not needed.
    // Keeps LCP deterministic and cacheable.
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react", "motion", "next-intl"],
  },
};

export default withNextIntl(nextConfig);
