/**
 * Shared proxy for the Vebox admin panel (server-rendered HTML by the FastAPI
 * backend). Mounts the panel on the public site at `/a/admin`.
 *
 * Resolution order per request:
 *   1. forward the path unchanged — works when the Space secret
 *      ADMIN_PATH=a/admin is set (backend serves the panel natively);
 *   2. on 404, retry with the `/a/admin` prefix swapped for `/admin` —
 *      covers the default backend layout (panel at /admin);
 *   3. HTML bodies and redirect Location headers are rewritten so every link
 *      stays under `/a/admin` on the public origin (the backend renders
 *      absolute URLs with its own base, e.g. href="/admin/ideas").
 *
 * No secrets are embedded here; the backend keeps its own auth (session
 * cookie, CSRF on every mutation). The public path is obscurity, not auth.
 */

export const ADMIN_PREFIX = '/a/admin';
const BACKEND_PREFIX = '/admin';

export interface AdminProxyEnv {
  /** FastAPI backend origin, e.g. https://user-space.hf.space */
  BACKEND_URL?: string;
}

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_PREFIX || pathname.startsWith(`${ADMIN_PREFIX}/`);
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function clientIp(request: Request): string | null {
  return (
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    null
  );
}

function swapPrefix(location: string): string {
  const match = location.match(/^(\/[^?#]*)([?#].*)?$/);
  if (!match) return location;
  const [, path, rest = ''] = match;
  if (path === BACKEND_PREFIX || path.startsWith(`${BACKEND_PREFIX}/`)) {
    return ADMIN_PREFIX + path.slice(BACKEND_PREFIX.length) + rest;
  }
  if (path === ADMIN_PREFIX || path.startsWith(`${ADMIN_PREFIX}/`)) {
    return location; // already public-side
  }
  return location;
}

function rewriteLocation(location: string, backend: string): string {
  // Relative redirect ("/admin/ideas?…") — keep it on the public origin.
  if (location.startsWith('/')) return swapPrefix(location);
  try {
    const u = new URL(location);
    const backendOrigin = new URL(backend).origin;
    if (u.origin === backendOrigin || u.pathname.startsWith(`${BACKEND_PREFIX}/`) || u.pathname === BACKEND_PREFIX) {
      const path = swapPrefix(u.pathname);
      if (path !== u.pathname) {
        // Absolute URL on the Space host but the panel moved to /a/admin on
        // the public origin — drop the backend origin entirely.
        u.pathname = path;
        return u.pathname + u.search + u.hash;
      }
    }
    return location;
  } catch {
    return location;
  }
}

function rewriteHtml(html: string): string {
  // Covers href/src/action/formaction and inline JS strings. The backend's
  // native /a/admin HTML contains only "/a/admin…" URLs, for which neither
  // pattern matches — this is a no-op there.
  return html.replaceAll('"/admin', `"${ADMIN_PREFIX}`).replaceAll("'/admin", `'${ADMIN_PREFIX}`);
}

export async function proxyAdmin(request: Request, env: AdminProxyEnv): Promise<Response> {
  const backend = (env.BACKEND_URL || '').replace(/\/+$/, '');
  if (!backend) return json(503, { ok: false, error: 'backend_not_configured' });

  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  // Read the body once — the fallback retry needs to replay it.
  const bodyData = hasBody ? await request.arrayBuffer() : undefined;

  const ip = clientIp(request);
  const attempt = async (pathname: string): Promise<Response> => {
    const target = new URL(backend + pathname + url.search);
    const headers = new Headers(request.headers);
    headers.delete('host');
    if (ip) headers.set('X-Forwarded-For', ip);
    headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
    try {
      return await fetch(target.toString(), {
        method,
        headers,
        body: bodyData,
        redirect: 'manual',
      });
    } catch {
      return json(502, { ok: false, error: 'backend_unreachable' });
    }
  };

  // Native path first (ADMIN_PATH=a/admin on the backend), then the default
  // /admin layout — a FastAPI 404 means "no route", no side effects happened.
  let upstream = await attempt(url.pathname);
  if (upstream.status === 404 && isAdminPath(url.pathname)) {
    upstream = await attempt(BACKEND_PREFIX + url.pathname.slice(ADMIN_PREFIX.length));
  }

  // Backend unreachable already returns a JSON error response — pass through.
  const headers = new Headers(upstream.headers);
  const location = headers.get('location');
  if (location) headers.set('location', rewriteLocation(location, backend));
  headers.set('Cache-Control', 'no-store');
  // The panel must never be indexed or embedded.
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Frame-Options', 'DENY');

  const contentType = headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    const html = rewriteHtml(await upstream.text());
    headers.delete('content-length');
    return new Response(html, { status: upstream.status, headers });
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
