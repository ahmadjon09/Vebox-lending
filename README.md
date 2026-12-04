# Vebox

Production website for Vebox — a Namangan studio building web platforms, Telegram
bots and web games. Multi-page, three languages, real portfolio screenshots,
WebGL heroes and a contact pipeline that lands in Telegram.

- **Stack**: Next.js 16 (App Router, TS strict) · Tailwind CSS 4 · next-intl ·
  LazyMotion · Playwright · `@opennextjs/cloudflare`
- **Languages**: `/uz` (default) · `/ru` · `/en` — `Accept-Language` + `cf.country`
  redirect (307), `hreflang` + canonical on every page
- **Pages**: home, 6 services, projects + details, process, faq, contact,
  privacy, designed 404 — unique title/description, JSON-LD, breadcrumbs
- **Portfolio**: real screenshots captured by `scripts/sync-projects.ts`
  (7-day cache, AVIF + WebP, 480/960/1600, LQIP blur placeholders)
- **Effects**: React Bits (code adapted in `components/reactbits/`) — Aurora /
  Silk / Iridescence / Plasma / GradientBlinds / DotGrid shaders, SplitText,
  BlurText, ScrollFloat, ScrollReveal, ScrollVelocity, LogoLoop, ScrollStack,
  CardSwap, CircularGallery, Magnet, StarBorder, ClickSpark, TargetCursor, Noise.
  Dark-only theme, custom scrollbar, desktop smooth scroll + scroll progress.

## Commands

```bash
pnpm install
pnpm dev            # http://localhost:3000 (redirects to /uz)
pnpm build          # production build (static export for Cloudflare Pages)
pnpm preview        # wrangler pages dev .open-next — the Pages runtime
pnpm lint           # ESLint flat config
pnpm test:e2e       # Playwright smoke tests (desktop + mobile + webkit)
pnpm sync:projects  # refresh portfolio screenshots (incremental)
pnpm test:form      # integration test for POST /api/send (mock Telegram)
```

## Deploy: Cloudflare Pages (single project — no separate worker)

This is the only backend the site needs. Deploy the repo once and the contact
form works through `app/api/send/route.ts` (Edge runtime).

1. **Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git**,
   select this repo. Framework preset: **Next.js** (OpenNext adapter).
   - Build command: `pnpm build`
   - Build output directory: `.open-next/assets` (the adapter sets this up via
     `@opennextjs/cloudflare`; no extra config needed)
   - Node version: `22` (env var `NODE_VERSION=22`)
2. **Settings → Variables and Secrets** — add and mark as *Secret*:
   - `TELEGRAM_BOT_TOKEN` — token of your Telegram bot (get from @BotFather)
   - `ADMIN_CHAT_IDS` — comma-separated chat IDs that receive submissions
     (e.g. `123456789,987654321`)
   - `TURNSTILE_SECRET` — Cloudflare Turnstile secret (optional; empty = no
     Turnstile check)
   - Public (not secret): `NEXT_PUBLIC_TURNSTILE_SITEKEY` — your Turnstile
     sitekey (optional; empty = no widget)
3. **Settings → Bindings** *(optional)*: add a **KV namespace** named
   `RATE_LIMIT_KV` for durable rate limiting. Without it the route uses an
   in-memory fallback (per-isolate, still effective).
4. Deploy. The first deploy gives you `*.pages.dev`; attach the custom domain
   `vebox.uz` under **Custom domains**.

### How the contact form works

`ContactForm → POST /api/send` (same origin) → validates phone (UZ +998 with
operator-code rules) → honeypot + Turnstile → rate limit (hashed IP, 5/hour)
and duplicate-phone guard (10 min) → formats a message and delivers it to every
admin chat via the Telegram Bot API. The API route is stateless and lives inside
the same Pages project — nothing else to deploy.

Manual check after deploy: open `/uz/contact`, submit the form, and confirm the
Telegram message arrives (it includes phone, message, language, visitor
country/city from `cf`, and local time).

### Environment variables (frontend, optional)

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_TURNSTILE_SITEKEY` | Show the Turnstile widget on the form |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics (cookie-free) |

## Portfolio sync

`pnpm sync:projects` visits every URL in `data/projects.config.json`, captures
desktop (1920) and mobile (390@2x) screenshots, transcodes AVIF/WebP with LQIP,
extracts page copy and merges curated text from `data/projects.content.json`
into `data/projects.generated.json`. Sites with real URLs are always used as-is
in cards and JSON-LD (`sameAs`); the routes live under `/projects/[slug]`.
Cached captures are reused for 7 days; `pnpm sync:projects:force` re-captures.

## Scripts

| Script | Purpose |
| --- | --- |
| `scripts/sync-projects.ts` | Portfolio screenshots + content extraction |
| `scripts/test-form.mjs` | Integration test for the contact API (mock Telegram) |
| `scripts/gen-icons.ts` | Regenerates PWA icons from `app/icon.svg` |
