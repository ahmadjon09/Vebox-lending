import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { NextRequest, NextResponse } from "next/server";
import { getSafeCloudflareContext } from "@/lib/cf";

const intlMiddleware = createMiddleware(routing);

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse|headless|whatsapp|telegrambot|vkshare|yandex|duckduckbot|baiduspider|applebot|embedly|quora link preview|outbrain|pinterest|redditbot|skypeuripreview|slackbot|twitterbot|viber|w3c_validator|validator|monitoring|pingdom|ahrefs|semrush|mj12bot|dotbot|bytespider/i;

export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only handle locale-less root and bare paths; locale-prefixed URLs pass
  // straight through to the intl middleware.
  const hasLocalePrefix = routing.locales.some(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );

  if (!hasLocalePrefix) {
    const ua = req.headers.get("user-agent") ?? "";
    const cookieLocale = req.cookies.get("NEXT_LOCALE")?.value;
    const cookieValid =
      cookieLocale &&
      (routing.locales as readonly string[]).includes(cookieLocale)
        ? cookieLocale
        : null;

    // Search engines: / is the x-default page — always point at /uz.
    if (BOT_RE.test(ua)) {
      return NextResponse.redirect(
        new URL(`/uz${pathname === "/" ? "" : pathname}`, req.url),
        307,
      );
    }

    if (cookieValid) {
      return NextResponse.redirect(
        new URL(`/${cookieValid}${pathname === "/" ? "" : pathname}`, req.url),
        307,
      );
    }

    // Cloudflare country hints for first-time visitors.
    const { cf: ctxCf } = getSafeCloudflareContext();
    const cfCountry = (
      ctxCf?.country ??
      (req as NextRequest & { cf?: { country?: string } }).cf?.country ??
      req.headers.get("cf-ipcountry")
    )?.toUpperCase();
    const accept = (req.headers.get("accept-language") ?? "").toLowerCase();
    let locale = routing.defaultLocale;
    if (cfCountry === "RU" || cfCountry === "BY" || cfCountry === "KZ") {
      locale = "ru";
    } else if (
      cfCountry === "UZ" ||
      cfCountry === "TJ" ||
      cfCountry === "TM" ||
      cfCountry === "KG"
    ) {
      locale = "uz";
    } else if (accept.startsWith("ru")) {
      locale = "ru";
    } else if (accept.startsWith("en")) {
      locale = "en";
    }
    return NextResponse.redirect(
      new URL(`/${locale}${pathname === "/" ? "" : pathname}`, req.url),
      307,
    );
  }

  return intlMiddleware(req);
}

export const config = {
  // Skip API routes, Next internals and all static assets.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
