/**
 * POST /api/send — contact form → Telegram.
 *
 * Runs as a Cloudflare Worker route (via @opennextjs/cloudflare) so the
 * whole site + form work after connecting this single project to Cloudflare.
 * No separate worker deployment is needed.
 *
 * Env (Cloudflare Workers → Settings → Variables & Secrets, mark secret):
 *   TELEGRAM_BOT_TOKEN  — Telegram bot token
 *   ADMIN_CHAT_IDS      — comma-separated admin chat ids
 *   TURNSTILE_SECRET    — optional; if empty, Turnstile is skipped
 *
 * Privacy: the client IP is never stored or forwarded — rate-limit keys are
 * derived from a truncated SHA-256 of the IP + a daily salt.
 */
import { z } from "zod";
import { getSafeCloudflareContext, type CfLike } from "@/lib/cf";

/** Uzbek mobile operator prefixes (2nd+3rd digits after +998). */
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

const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+998\d{9}$/, "phone_invalid")
  .refine((p) => OPERATOR_CODES.has(p.slice(4, 6)), {
    message: "phone_operator",
  });

const bodySchema = z.object({
  phone: phoneSchema,
  message: z
    .string()
    .trim()
    .max(1000, "message_too_long")
    .optional()
    .default(""),
  locale: z.enum(["uz", "ru", "en"]).optional().default("uz"),
  website: z.string().max(200).optional().default(""), // honeypot — must stay empty
  turnstileToken: z.string().max(2048).optional().default(""),
});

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
  if (!secret) return true; // not configured — do not block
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

interface RateStore {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    opts: { expirationTtl: number },
  ): Promise<void>;
}

/**
 * Best-effort rate limiting: KV when bound, in-memory fallback otherwise.
 * The in-memory map lives at module scope so it survives across requests
 * within one isolate (a per-call map would reset the counters every time).
 */
const memoryStore = new Map<string, { v: string; exp: number }>();

function rateStore(env: Record<string, unknown>): RateStore {
  const kv = env.RATE_LIMIT_KV as RateStore | undefined;
  if (kv && typeof kv.get === "function" && typeof kv.put === "function")
    return kv;
  const mem = memoryStore;
  return {
    async get(key) {
      const e = mem.get(key);
      if (!e) return null;
      if (Date.now() > e.exp) {
        mem.delete(key);
        return null;
      }
      return e.v;
    },
    async put(key, value, opts) {
      mem.set(key, { v: value, exp: Date.now() + opts.expirationTtl * 1000 });
    },
  };
}

export async function POST(request: Request): Promise<Response> {
  const { env: cfEnv, cf: ctxCf } = getSafeCloudflareContext();
  const processEnv: Record<string, string | undefined> =
    typeof process !== "undefined"
      ? (process.env as Record<string, string | undefined>)
      : {};
  const readVar = (key: string): string => {
    const fromCf = cfEnv[key];
    if (typeof fromCf === "string" && fromCf.length > 0) return fromCf;
    return processEnv[key] ?? "";
  };

  const TELEGRAM_BOT_TOKEN = readVar("TELEGRAM_BOT_TOKEN");
  const ADMIN_CHAT_IDS = readVar("ADMIN_CHAT_IDS");
  const TURNSTILE_SECRET = readVar("TURNSTILE_SECRET");

  let payload: z.infer<typeof bodySchema>;
  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return json(400, {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "validation",
      });
    }
    payload = parsed.data;
  } catch {
    return json(400, { ok: false, error: "bad_json" });
  }

  // Honeypot: bots fill the hidden "website" field — pretend success.
  if (payload.website !== "") return json(200, { ok: true });

  const ip =
    request.headers.get("CF-Connecting-IP") ??
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ??
    "0.0.0.0";

  const turnstileOk = await verifyTurnstile(
    TURNSTILE_SECRET,
    payload.turnstileToken,
    ip,
  );
  if (!turnstileOk) return json(403, { ok: false, error: "turnstile_failed" });

  const store = rateStore({ ...processEnv, ...cfEnv });

  // 5 requests / hour per IP (hash only — raw IP is never stored).
  const daySalt = new Date().toISOString().slice(0, 10);
  const ipKey = `ip:${(await sha256Hex(`${ip}:${daySalt}`)).slice(0, 32)}`;
  const ipCount = Number((await store.get(ipKey)) ?? "0");
  if (ipCount >= 5) return json(429, { ok: false, error: "rate_limited" });

  // Duplicate-phone guard: 10 minutes.
  const phoneKey = `phone:${(await sha256Hex(payload.phone)).slice(0, 32)}`;
  const lastSent = Number((await store.get(phoneKey)) ?? "0");
  if (lastSent && Date.now() - lastSent < 10 * 60 * 1000) {
    return json(429, { ok: false, error: "duplicate" });
  }

  const cf = ctxCf ?? (request as Request & { cf?: CfLike }).cf;
  const city = cf?.city ?? request.headers.get("cf-ipcity") ?? "";
  const country = cf?.country ?? request.headers.get("cf-ipcountry") ?? "";
  const place = [city, country].filter(Boolean).join(", ") || "—";
  const tz =
    cf?.timezone ?? request.headers.get("cf-timezone") ?? "Asia/Tashkent";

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
    `📞 ${escapeHtml(formatPhone(payload.phone))}\n` +
    `💬 ${payload.message ? escapeHtml(payload.message) : "—"}\n` +
    `🌐 Til: ${payload.locale}\n` +
    `📍 Shahar/mamlakat: ${escapeHtml(place)} (cf)\n` +
    `🕒 ${timeStr} (${tz})`;

  const chatIds = ADMIN_CHAT_IDS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!TELEGRAM_BOT_TOKEN || chatIds.length === 0) {
    return json(502, { ok: false, error: "not_configured" });
  }

  const apiBase = readVar("TELEGRAM_API_BASE") || "https://api.telegram.org";
  let anyOk = false;
  for (const chatId of chatIds) {
    try {
      const res = await fetch(
        `${apiBase}/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
        },
      );
      if (res.ok) anyOk = true;
    } catch {
      /* try next chat id */
    }
  }
  if (!anyOk) return json(502, { ok: false, error: "upstream" });

  await store.put(ipKey, String(ipCount + 1), { expirationTtl: 3600 });
  await store.put(phoneKey, String(Date.now()), { expirationTtl: 600 });

  return json(200, { ok: true });
}

export function GET(): Response {
  return json(405, { ok: false, error: "method_not_allowed" });
}
