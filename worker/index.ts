import { handleSend, type SendEnv } from "./send";
import { isAdminPath, proxyAdmin } from "../lib/cf-admin-proxy";

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env extends SendEnv {
  ASSETS: AssetsFetcher;
  /** Backend (FastAPI on a Hugging Face Space), e.g. https://user-space.hf.space */
  BACKEND_URL?: string;
}

const PROXIED_PREFIXES = ["/api/ideas", "/api/v1/", "/api/health", "/api/docs", "/api/openapi.json"];

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

/** Forward an /api/* request to the FastAPI backend, keeping the client IP. */
async function proxy(request: Request, env: Env, url: URL): Promise<Response> {
  const backend = (env.BACKEND_URL || "").replace(/\/$/, "");
  if (!backend) return json(503, { ok: false, error: "backend_not_configured" });

  const target = new URL(backend + url.pathname + url.search);
  const headers = new Headers(request.headers);
  headers.delete("host");
  const ip =
    request.headers.get("CF-Connecting-IP") ??
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  if (ip) headers.set("X-Forwarded-For", ip);

  try {
    const upstream = await fetch(target.toString(), {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
      redirect: "manual",
    });
    const out = new Headers(upstream.headers);
    out.set("Cache-Control", out.get("Cache-Control") || "no-store");
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch {
    return json(502, { ok: false, error: "backend_unreachable" });
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Admin panel (server-rendered by the FastAPI backend) at /a/admin.
    if (isAdminPath(url.pathname)) {
      return proxyAdmin(request, env);
    }

    if (url.pathname === "/api/send") {
      return handleSend(request, env);
    }

    // Ideas + health + admin API live on the Python backend.
    if (PROXIED_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p))) {
      return proxy(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
