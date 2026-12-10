/**
 * POST /api/send — contact form → Telegram.
 *
 * Runs ONLY on requests to /api/send (never on page visits).
 *
 * Env (Cloudflare Workers/Pages → Settings → Variables & Secrets, mark secret):
 *   TELEGRAM_BOT_TOKEN  — Telegram bot token
 *   ADMIN_CHAT_IDS      — comma-separated admin chat ids
 *   TURNSTILE_SECRET    — optional; if empty, Turnstile is skipped
 *   RATE_LIMIT_KV       — optional KV namespace for durable rate limiting
 *
 * Privacy: the client IP is never stored or forwarded — rate-limit keys are
 * derived from a truncated SHA-256 of the IP + a daily salt.
 */

export interface RateStore {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    opts: { expirationTtl: number },
  ): Promise<void>;
}

export interface SendEnv {
  BACKEND_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  ADMIN_CHAT_IDS?: string;
  TURNSTILE_SECRET?: string;
  TELEGRAM_API_BASE?: string;
  RATE_LIMIT_KV?: RateStore;
}

const OPERATOR_CODES = new Set([
  "33",
  "50",
  "55",
  "61",
  "62",
  "65",
  "66",
  "67",
  "69",
  "70",
  "71",
  "72",
  "73",
  "74",
  "75",
  "76",
  "77",
  "78",
  "79",
  "88",
  "90",
  "91",
  "93",
  "94",
  "95",
  "97",
  "98",
  "99",
]);

const LOCALES = new Set(["uz", "ru", "en"]);

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function json(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyTurnstile(
  secret: string,
  token: string,
  ip: string,
): Promise<boolean> {
  if (!secret) return true;
  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  form.set("remoteip", ip);
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: form,
    },
  );
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

function formatPhone(raw: string): string {
  return `+998 ${raw.slice(4, 6)} ${raw.slice(6, 9)} ${raw.slice(9, 11)} ${raw.slice(11, 13)}`;
}

const memoryStore = new Map<string, { v: string; exp: number }>();

function rateStore(env: SendEnv): RateStore {
  const kv = env.RATE_LIMIT_KV;
  if (kv && typeof kv.get === "function" && typeof kv.put === "function")
    return kv;
  return {
    async get(key) {
      const e = memoryStore.get(key);
      if (!e) return null;
      if (Date.now() > e.exp) {
        memoryStore.delete(key);
        return null;
      }
      return e.v;
    },
    async put(key, value, opts) {
      memoryStore.set(key, {
        v: value,
        exp: Date.now() + opts.expirationTtl * 1000,
      });
    },
  };
}

export async function handleSend(
  request: Request,
  env: SendEnv = {},
): Promise<Response> {
  if (request.method !== "POST") {
    return json(405, { ok: false, error: "method_not_allowed" });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return json(400, { ok: false, error: "bad_json" });
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return json(400, { ok: false, error: "validation" });
  }

  const body = rawBody as Record<string, unknown>;
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (!/^\+998\d{9}$/.test(phone)) {
    return json(400, { ok: false, error: "phone_invalid" });
  }
  if (!OPERATOR_CODES.has(phone.slice(4, 6))) {
    return json(400, { ok: false, error: "phone_operator" });
  }

  let message = "";
  if (body.message !== undefined) {
    if (typeof body.message !== "string") {
      return json(400, { ok: false, error: "validation" });
    }
    message = body.message.trim();
    if (message.length > 1000) {
      return json(400, { ok: false, error: "message_too_long" });
    }
  }

  let locale = "uz";
  if (body.locale !== undefined) {
    if (typeof body.locale !== "string" || !LOCALES.has(body.locale)) {
      return json(400, { ok: false, error: "validation" });
    }
    locale = body.locale;
  }

  const website = typeof body.website === "string" ? body.website : "";
  if (website.length > 200) {
    return json(400, { ok: false, error: "validation" });
  }

  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  if (turnstileToken.length > 2048) {
    return json(400, { ok: false, error: "validation" });
  }

  // Honeypot: bots fill the hidden "website" field — pretend success.
  if (website !== "") return json(200, { ok: true });

  const ip =
    request.headers.get("CF-Connecting-IP") ??
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ??
    "0.0.0.0";

  const turnstileOk = await verifyTurnstile(
    env.TURNSTILE_SECRET ?? "",
    turnstileToken,
    ip,
  );
  if (!turnstileOk) return json(403, { ok: false, error: "turnstile_failed" });

  const store = rateStore(env);

  // 5 requests / hour per IP (hash only — raw IP is never stored).
  const daySalt = new Date().toISOString().slice(0, 10);
  const ipKey = `ip:${(await sha256Hex(`${ip}:${daySalt}`)).slice(0, 32)}`;
  const ipCount = Number((await store.get(ipKey)) ?? "0");
  if (ipCount >= 5) return json(429, { ok: false, error: "rate_limited" });

  // Duplicate-phone guard: 10 minutes.
  const phoneKey = `phone:${(await sha256Hex(phone)).slice(0, 32)}`;
  const lastSent = Number((await store.get(phoneKey)) ?? "0");
  if (lastSent && Date.now() - lastSent < 10 * 60 * 1000) {
    return json(429, { ok: false, error: "duplicate" });
  }

  const cf = (
    request as Request & {
      cf?: { city?: string; country?: string; timezone?: string };
    }
  ).cf;
  const place =
    [cf?.city ?? "", cf?.country ?? ""].filter(Boolean).join(", ") || "—";
  const tz = cf?.timezone ?? "Asia/Tashkent";

  const timeStr = new Intl.DateTimeFormat("sv-SE", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const text =
    `🆕 Yangi so'rov — Vebox\n` +
    `📞 ${escapeHtml(formatPhone(phone))}\n` +
    `💬 ${message ? escapeHtml(message) : "—"}\n` +
    `🌐 Til: ${locale}\n` +
    `📍 Shahar/mamlakat: ${escapeHtml(place)} (cf)\n` +
    `🕒 ${timeStr} (${tz})`;

  const token = env.TELEGRAM_BOT_TOKEN ?? "";
  const chatIds = (env.ADMIN_CHAT_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!token || chatIds.length === 0) {
    return json(502, { ok: false, error: "not_configured" });
  }

  const apiBase = env.TELEGRAM_API_BASE || "https://api.telegram.org";
  let anyOk = false;
  for (const chatId of chatIds) {
    try {
      const res = await fetch(`${apiBase}/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      });
      if (res.ok) anyOk = true;
    } catch {
      /* try next chat id */
    }
  }
  if (!anyOk) return json(502, { ok: false, error: "upstream" });

  // Mirror into the admin panel (Neon) — best effort, never blocks the reply.
  const backend = (env.BACKEND_URL ?? "").replace(/\/$/, "");
  if (backend) {
    try {
      await fetch(`${backend}/api/v1/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message, locale }),
      });
    } catch {
      /* panel copy is optional */
    }
  }

  await store.put(ipKey, String(ipCount + 1), { expirationTtl: 3600 });
  await store.put(phoneKey, String(Date.now()), { expirationTtl: 600 });

  return json(200, { ok: true });
}
