# Vebox

Production website for Vebox — a Namangan studio building web platforms,
Telegram bots, AI assistants and web games. Static-first Next.js frontend,
FastAPI backend on a free Hugging Face Gradio Space, Neon Postgres, and a
5-language Telegram bot that feeds the same admin panel.

- **Frontend**: Next.js 16 (App Router, TS strict, `output: export`) · Tailwind
  CSS 4 · next-intl (`/uz` default, `/ru`, `/en`) · self-hosted woff2 fonts ·
  zero animation libraries (CSS only) · Playwright · `@opennextjs/cloudflare`
- **Backend**: FastAPI + SQLAlchemy async · SQLite locally / **Neon Postgres**
  in production · server-rendered admin panel · aiogram 3 bot · Telegram Stars
- **Brand**: cyan→violet cube emblem, deep-navy canvas (`#05080f`), electric
  cyan accent (`#35e6ff`)

## What is free, what is paid

| | |
| --- | --- |
| **Free** | one-page landing (3 languages, SEO, AI-ready), a Telegram bot, static hosting + `*.vebox.uz` subdomain, your own domain hookup |
| **Paid** | server / worker / database (Neon), payments, big products (SaaS, dashboards, AI assistants) |

That promise is rendered from `OFFER_TIERS` in `lib/site.ts` on `/pricing`, the
home page and `/llms.txt`, so it can never drift between pages.

## Pages

`/` · `/pricing` · `/platform` · `/bot` · `/start` · `/services` (+6 details) ·
`/projects` (+details) · `/process` · `/faq` · `/contact` · `/privacy` — each in
`uz`, `ru`, `en` with unique title/description, canonical, hreflang and JSON-LD.

## SEO + AI agents

- `app/sitemap.ts` — every route × 3 locales with `alternates.languages`
- `app/robots.ts` — welcomes GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot,
  PerplexityBot, Google-Extended, CCBot… (and blocks `/api`, `/admin`)
- `app/llms.txt` — concise, machine-readable summary (llmstxt.org)
- `app/llms-full.txt` — the whole public site as one markdown document
- `app/ai.txt` — AI usage policy
- JSON-LD: Organization, WebSite, Service, OfferCatalog, FAQPage,
  BreadcrumbList, CreativeWork
- Static HTML with no JS requirement for content; immutable caches via
  `public/_headers`; self-hosted woff2 fonts (no third-party font request)

## Performance budget

The site ships **no animation library**. GSAP (~70 KB gzip with SplitText +
ScrollTrigger), Motion, the cursor follower, click sparks, momentum scrolling
and the pinned scroll-stack were all replaced by CSS keyframes plus one 2 KB
`RevealText` component; the per-page JS payload dropped from ~330 KB to ~270 KB
gzip and the total bundle from ~1.6 MB to ~1.2 MB.

Rules that keep it fast (and are easy to re-break — don't):

| Rule | Why |
| --- | --- |
| Hero H1 is server-rendered text, `opacity: 0.001` via `.reveal-ghost` until the first frame | LCP never waits for JS; `RevealFailsafe` + `<noscript>` drop the ghost class, so content is visible even with JS blocked |
| WebGL (Aurora, DotGrid, Noise) never mounts before the first intent (pointer/scroll/1.8 s) and pauses off-screen | Keeps the main thread and GPU free during load (INP, TBT) |
| Fonts are self-hosted woff2 + `preload` + `font-display: swap`, latin subset first | No third-party round-trip, no text flash, no CLS |
| `next.config` has `images.unoptimized` (static export) and every image has explicit dimensions | No 4-byte image placeholder, no layout shift |
| `public/_headers` serves `/_next/static/*` and `/projects/*` as `immutable` | Repeat visits are cache hits at the edge |
| `pnpm test:phone` + `pnpm lint` + `pnpm typecheck` + `pnpm build` gate every change | Regressions are caught before deploy |

Measured on the built output (`out/`): home page eager JS 270 KB gzip across
17 chunks, CSS 73 KB raw / 12 KB gzip, 2 font preloads, 0 third-party scripts.

## Commands

```bash
pnpm install
pnpm dev             # http://localhost:3000 → redirects to /uz
pnpm build           # static production build (out/)
pnpm lint            # ESLint flat config, zero warnings
pnpm typecheck       # tsc --noEmit

pnpm api:setup       # python venv + backend requirements
pnpm api:dev         # FastAPI on :7860 (API + /admin + webhook)
pnpm api:test        # backend pytest suite (SQLite, no network)
pnpm deploy:api      # push backend/ to a Hugging Face Gradio Space
```

## Architecture

```
visitor ──▶ Cloudflare CDN (static HTML, immutable assets)
                │  only /api/* runs the worker
                ▼
          worker/index.ts ──▶ /api/send  (contact → Telegram, always on)
                └────────────▶ /api/v1/* (proxy, client IP preserved)
                                        │
                                        ▼
                      Hugging Face Gradio Space :7860
                      FastAPI (api.py) ─ admin panel ─ Telegram webhook
                                        │
                                        ▼
                              Neon Postgres (DATABASE_URL)
```

- **Worker-less where possible**: page requests never invoke any function; the
  worker only sees `/api/send`, `/api/ideas`, `/api/v1/*`, `/api/health`.
- **Caching**: CDN immutable assets (`public/_headers`), 30 s in-process
  micro-cache for settings/supports/feed, DB pool with `pool_pre_ping`.
- **Rate limits** (durable, DB-backed sliding window): ideas 5/h per IP,
  contacts 5/h, logins 8/15 min, bot ideas 5/h per chat.
- **Lifecycle**: the Space sleeps after ~48 h idle; the first request wakes it
  and the site stays static meanwhile. `backend/scripts/supervise.py` restarts
  a hung/zombie process after three failed health checks.
- **Data safety**: defaults for every site string live in
  `SETTING_DEFAULTS`; the admin panel edits them in Neon and can restore the
  defaults at any time — nothing is lost.

## Admin panel

`https://vebox.uz/a/admin` (proxied to the Space; cookie session, CSRF on every mutation,
rate-limited login, CSP + `noindex`):

- dashboard (ideas, last 24 h, answered, users, stars, DB latency)
- ideas: filter/search/page, reply (delivered to the bot chat), status, delete
- site copy, prices, contacts, bot greeting — edit + restore defaults
- support directory for `/support` (add, toggle online, delete)
- logs (inbound ideas / outbound replies) and system health + webhook re-arm

## Telegram bot

`@Veboxuzbot` (set `NEXT_PUBLIC_BOT_USERNAME`). Five languages —
uz · ru · en · tr · es — detected from Telegram and switchable with `/lang`.

| Command | Does |
| --- | --- |
| `/start` | greeting + inline main menu |
| `/help` | how it works |
| `/about` | what Vebox does, what is free |
| `/support` | support directory, 5 per page, inline ◀ ▶ |
| `/idea` | send an idea anonymously (plain text works too) |
| `/status` | your submissions and their status |
| `/lang` | switch language |
| `/donate` | Telegram Stars (50 / 100 / 250 / custom) |

Admin replies written in the panel are delivered back to the user's chat.

**The bot configures itself.** On every boot (`lifespan`) and after every
backend deploy (CI step) it pushes, via the Bot API, in **uz/ru/en/tr/es**:

- `setMyName` — display name per language
- `setMyShortDescription` — the line above “Start”
- `setMyDescription` — the “What can this bot do?” screen
- `setMyCommands` — the blue `/` menu per language (start, idea, status, help,
  about, support, lang, donate)

No BotFather clicking is required (the profile photo is the only field the Bot
API does not expose). Re-run manually from the admin panel
(**Tizim → “Bot profilini va buyruqlarni sozlash”**) or:

```bash
curl -X POST https://<space>.hf.space/api/v1/bot/setup \
  -H 'Content-Type: application/json' -d '{"secret":"<SECRET_KEY>"}'
```

## Deploy

**Frontend — Cloudflare Pages** (Workers & Pages → Create → Pages → Connect to
Git), framework preset Next.js, build `pnpm build`, output `out/`.
Variables: `BACKEND_URL` (Space URL), `NEXT_PUBLIC_API_URL`, `TELEGRAM_BOT_TOKEN`,
`ADMIN_CHAT_IDS`, `TURNSTILE_SECRET` (secrets), `NEXT_PUBLIC_BOT_USERNAME`.
Optional KV binding `RATE_LIMIT_KV` makes `/api/send` rate limits durable.

**Admin panel** — `https://vebox.uz/a/admin` proxies to the Space through the
same Worker/Pages function (`lib/cf-admin-proxy.ts`): requests hit the
backend's `/a/admin` first (set the Space secret `ADMIN_PATH=a/admin` for this
native mode) and fall back to the default `/admin` layout automatically. All
links/redirects are rewritten to stay under `/a/admin`. Login is `ADMIN_USER` /
`ADMIN_PASSWORD` from the Space secrets. Ideas submitted on `/start` land in
the same panel (G'oyalar). If you have PRO and switch the Space to `cpu-basic`
nothing changes.

**Backend — Hugging Face Space** (Gradio SDK, CPU basic, free).
Automatic: `.github/workflows/deploy-backend.yml` force-pushes `backend/` to the
Space on every push to `main` that touches `backend/**` (or on demand from the
Actions tab), then health-checks the Space and configures the bot.

Required repository configuration:

| Kind | Name | Value |
| --- | --- | --- |
| secret | `HF_TOKEN` | Hugging Face token with **write** access |
| secret | `SECRET_KEY` | same value as the Space secret (used for the bot-setup call) |
| variable | `HF_SPACE` | `your-name/vebox-api` |
| variable | `SPACE_URL` | `https://your-name-vebox-api.hf.space` |

Fastest way to set all four (reads values, never echoes them):

```bash
./scripts/setup-github.sh
```

Step-by-step with screenshots-free instructions, the Space-side secrets and a
troubleshooting table: [`.github/SECRETS.md`](.github/SECRETS.md).

Manual fallback (same result):

```bash
HF_TOKEN=hf_xxx ./scripts/deploy-hf-space.sh your-name/vebox-api
```

Then add the Space secrets from `backend/README.md` / `.env.example`
(`DATABASE_URL` from Neon, `TELEGRAM_BOT_TOKEN`, `ADMIN_*`, `SECRET_KEY`,
`WEBHOOK_SECRET`, `PUBLIC_BASE_URL`, `CORS_ORIGINS`). Open `/a/admin/system` and
press “Telegram webhook'ni qayta ulash”.

## Portfolio sync

`pnpm sync:projects` visits every URL in `data/projects.config.json`, captures
desktop + mobile screenshots, transcodes AVIF/WebP with LQIP, and merges curated
copy into `data/projects.generated.json` (7-day cache).

## Content rules

- **No fixed deadlines.** Copy speaks in outcomes (“same day”, “by agreement”,
  “depends on scope”); a landing page can genuinely ship in a day, so we never
  promise a date we cannot keep. The process cards deliberately have no
  timeline column.
- **No meta-copy about the site itself.** No “this site is built for AI”
  sections, no architecture talk on marketing pages — that lives in `/llms.txt`
  for crawlers and in `/platform` for the one reader who asks.

## Tests

- `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test:phone`
- `pnpm api:test` — 13 backend tests: health, public settings, idea validation
  + honeypot, security headers, admin login/session/CSRF, reply → public feed,
  supports CRUD, rate limits, logout guard, i18n detection, bot keyboards
- `pnpm test:form` — Cloudflare `/api/send` integration (mock Telegram)
- `pnpm test:e2e` — Playwright smoke tests (needs a browser)
