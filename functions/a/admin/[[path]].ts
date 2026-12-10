/**
 * Cloudflare Pages Function — admin panel at /a/admin.
 * Forwards to the FastAPI backend (see lib/cf-admin-proxy.ts).
 * Env: BACKEND_URL — same variable the Workers deployment uses.
 */
import { proxyAdmin, type AdminProxyEnv } from "../../../lib/cf-admin-proxy";

export async function onRequest(context: {
  request: Request;
  env: AdminProxyEnv;
}): Promise<Response> {
  return proxyAdmin(context.request, context.env);
}
