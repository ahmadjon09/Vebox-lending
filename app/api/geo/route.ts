import { NextResponse } from "next/server";
import { getSafeCloudflareContext, type CfLike } from "@/lib/cf";

/**
 * Lightweight geo payload built from the Cloudflare request context only —
 * no third-party IP services. The response never includes the IP itself and
 * nothing is stored server-side.
 */
export function GET(request: Request) {
  const { cf: ctxCf } = getSafeCloudflareContext();
  const cf = ctxCf ?? (request as Request & { cf?: CfLike }).cf;
  const country = cf?.country ?? request.headers.get("cf-ipcountry") ?? "";
  const city = cf?.city ?? request.headers.get("cf-ipcity") ?? "";
  const timezone = cf?.timezone ?? request.headers.get("cf-timezone") ?? "";
  const colo = cf?.colo ?? "";

  const payload = {
    ok: Boolean(city || country),
    city,
    country,
    timezone,
    colo,
  };
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
