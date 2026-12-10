/**
 * Regression tests for the /a/admin proxy (lib/cf-admin-proxy.ts).
 * Run: node scripts/test-admin-proxy.mjs   (requires tsx: pnpm dlx / npx tsx)
 *   or: npx tsx scripts/test-admin-proxy.mjs
 *
 * Exercises both backend layouts with a stubbed global fetch — no network:
 *   A. default backend (panel at /admin)  → /a/admin requests swap prefix
 *   B. ADMIN_PATH=a/admin backend (native) → /a/admin passes through
 * plus Location-header rewriting and the missing-BACKEND_URL case.
 */
import assert from 'node:assert/strict';
import {
  isAdminPath,
  proxyAdmin,
} from '../lib/cf-admin-proxy.ts';

const htmlDefault =
  '<html><head></head><body><form action="/admin/login"><a href="/admin/ideas">g\'oyalar</a><a href="/admin">dash</a></form></body></html>';
const htmlNative =
  '<html><body><form action="/a/admin/login"><a href="/a/admin/ideas">i</a></form></body></html>';

function stubFetch(handler) {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    return handler(url, init);
  };
  return calls;
}

const req = (path, init = {}) =>
  new Request(`https://vebox.uz${path}`, { method: 'GET', ...init });

// ── isAdminPath ──────────────────────────────────────────────────────────────
assert.equal(isAdminPath('/a/admin'), true);
assert.equal(isAdminPath('/a/admin/ideas'), true);
assert.equal(isAdminPath('/a/administrator'), false);
assert.equal(isAdminPath('/admin'), false);
assert.equal(isAdminPath('/api/health'), false);

// ── A. default /admin backend: 404 on native, HTML on /admin ────────────────
{
  const calls = stubFetch((url) => {
    const u = new URL(url);
    if (u.pathname.startsWith('/a/admin')) return new Response('not found', { status: 404 });
    if (u.pathname.startsWith('/admin')) {
      return new Response(htmlDefault, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    throw new Error(`unexpected ${url}`);
  });
  const res = await proxyAdmin(req('/a/admin'), { BACKEND_URL: 'https://backend.example' });
  const body = await res.text();
  assert.equal(res.status, 200);
  assert.deepEqual(calls.map((u) => new URL(u).pathname), ['/a/admin', '/admin']);
  assert.match(body, /action="\/a\/admin\/login"/);
  assert.match(body, /href="\/a\/admin\/ideas"/);
  assert.match(body, /href="\/a\/admin"/);
  assert.doesNotMatch(body, /"\/admin[\s/"]/);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
}

// ── A2. redirect Location is rewritten to /a/admin ──────────────────────────
{
  stubFetch(() =>
    new Response(null, { status: 303, headers: { Location: '/admin/ideas?flash=ok' } }),
  );
  const res = await proxyAdmin(req('/a/admin/ideas/1/reply', { method: 'POST' }), {
    BACKEND_URL: 'https://backend.example/',
  });
  assert.equal(res.headers.get('location'), '/a/admin/ideas?flash=ok');
}

// ── A3. bare /admin with query string is rewritten too ─────────────────────
{
  stubFetch(() =>
    new Response(null, { status: 303, headers: { Location: '/admin?error=Nope' } }),
  );
  const res = await proxyAdmin(req('/a/admin/login', { method: 'POST' }), {
    BACKEND_URL: 'https://backend.example',
  });
  assert.equal(res.headers.get('location'), '/a/admin?error=Nope');
}

// ── B. native ADMIN_PATH=a/admin backend: no swap, HTML untouched ───────────
{
  const calls = stubFetch(() => {
    return new Response(htmlNative, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  });
  const res = await proxyAdmin(req('/a/admin/settings'), { BACKEND_URL: 'https://backend.example' });
  const body = await res.text();
  assert.deepEqual(calls.map((u) => new URL(u).pathname), ['/a/admin/settings']);
  assert.match(body, /action="\/a\/admin\/login"/);
  assert.equal(res.status, 200);
}

// ── C. POST body is replayed to the fallback attempt ────────────────────────
{
  const seen = [];
  stubFetch(async (url, init) => {
    const u = new URL(url);
    seen.push(new Request(url, init).method);
    if (u.pathname.startsWith('/a/admin')) return new Response('nope', { status: 404 });
    const text = init?.body ? await new Response(init.body).text() : '';
    return new Response(`posted:${text}`, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  });
  const res = await proxyAdmin(
    req('/a/admin/login', {
      method: 'POST',
      body: 'username=admin&password=x',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
    { BACKEND_URL: 'https://backend.example' },
  );
  assert.equal(await res.text(), 'posted:username=admin&password=x');
  assert.deepEqual(seen, ['POST', 'POST']);
}

// ── D. missing BACKEND_URL ──────────────────────────────────────────────────
{
  const res = await proxyAdmin(req('/a/admin'), {});
  assert.equal(res.status, 503);
}

console.log('admin-proxy: all checks passed');
