# Vebox

Production website for Vebox — a Namangan studio building web platforms,
Telegram bots, AI assistants and web games. Static-first Next.js frontend,
FastAPI backend on a free Hugging Face Gradio Space, Neon Postgres, and a
5-language Telegram bot that feeds the same admin panel.

- **Frontend**: Next.js 16 (App Router, TS strict, `output: export`) · Tailwind
  CSS 4 · next-intl (`/uz` default, `/ru`, `/en`) · self-hosted fonts ·
  Playwright · `@opennextjs/cloudflare`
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

`https://<space>.hf.space/admin` (cookie session, CSRF on every mutation,
rate-limited login, CSP + `noindex`):

- dashboard (ideas, last 24 h, answered, users, stars, DB latency)
- ideas: filter/search/page, reply (delivered to the bot chat), status, delete
- site copy, prices, contacts, bot greeting — edit + restore defaults
- support directory for `/support` (add, toggle online, delete)
- logs (inbound ideas / outbound replies) and system health + webhook re-arm

## Telegram bot

`@veboxbot` (set `NEXT_PUBLIC_BOT_USERNAME`). Five languages —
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

## Deploy

**Frontend — Cloudflare Pages** (Workers & Pages → Create → Pages → Connect to
Git), framework preset Next.js, build `pnpm build`, output `out/`.
Variables: `BACKEND_URL` (Space URL), `NEXT_PUBLIC_API_URL`, `TELEGRAM_BOT_TOKEN`,
`ADMIN_CHAT_IDS`, `TURNSTILE_SECRET` (secrets), `NEXT_PUBLIC_BOT_USERNAME`.
Optional KV binding `RATE_LIMIT_KV` makes `/api/send` rate limits durable.

**Backend — Hugging Face Space** (Gradio SDK, CPU basic, free):

```bash
HF_TOKEN=hf_xxx ./scripts/deploy-hf-space.sh your-name/vebox-api
```

Then add the Space secrets from `backend/README.md` / `.env.example`
(`DATABASE_URL` from Neon, `TELEGRAM_BOT_TOKEN`, `ADMIN_*`, `SECRET_KEY`,
`WEBHOOK_SECRET`, `PUBLIC_BASE_URL`, `CORS_ORIGINS`). Open `/admin/system` and
press “Telegram webhook'ni qayta ulash”.

## Portfolio sync

`pnpm sync:projects` visits every URL in `data/projects.config.json`, captures
desktop + mobile screenshots, transcodes AVIF/WebP with LQIP, and merges curated
copy into `data/projects.generated.json` (7-day cache).

## Tests

- `pnpm lint`, `pnpm typecheck`, `pnpm build`
- `pnpm api:test` — 13 backend tests: health, public settings, idea validation
  + honeypot, security headers, admin login/session/CSRF, reply → public feed,
  supports CRUD, rate limits, logout guard, i18n detection, bot keyboards
- `pnpm test:form` — Cloudflare `/api/send` integration (mock Telegram)
- `pnpm test:e2e` — Playwright smoke tests (needs a browser)
