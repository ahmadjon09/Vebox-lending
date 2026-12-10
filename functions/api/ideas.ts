/**
 * POST /api/ideas — Cloudflare Pages function.
 * Forwards the anonymous idea to the FastAPI backend when API_BASE is set;
 * otherwise answers 503 so the form can fall back gracefully.
 */
interface Env {
  API_BASE?: string;
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (request.method !== "POST") {
    return json(405, { ok: false, error: "method_not_allowed" });
  }
  const base = (env.API_BASE || "").replace(/\/$/, "");
  if (!base) return json(503, { ok: false, error: "backend_not_configured" });

  const ip =
    request.headers.get("CF-Connecting-IP") ??
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ??
    "";
  const headers = new Headers({ "Content-Type": "application/json" });
  if (ip) headers.set("X-Forwarded-For", ip);

  try {
    const upstream = await fetch(`${base}/api/v1/ideas`, {
      method: "POST",
      headers,
      body: await request.text(),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return json(502, { ok: false, error: "backend_unreachable" });
  }
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
