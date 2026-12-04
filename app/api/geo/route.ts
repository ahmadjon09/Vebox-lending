import { NextResponse } from 'next/server';

export const runtime = 'edge';

interface CfLike {
  city?: string;
  country?: string;
  timezone?: string;
  colo?: string;
}

/**
 * Lightweight geo payload built from the Cloudflare request context only —
 * no third-party IP services. The response never includes the IP itself and
 * nothing is stored server-side.
 */
export function GET(request: Request) {
  const cf = (request as Request & { cf?: CfLike }).cf;
  const payload = {
    ok: Boolean(cf && (cf.city || cf.country)),
    city: cf?.city ?? '',
    country: cf?.country ?? '',
    timezone: cf?.timezone ?? '',
    colo: cf?.colo ?? '',
  };
  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
