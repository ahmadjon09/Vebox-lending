---
title: Vebox API
emoji: 🟦
colorFrom: indigo
colorTo: blue
sdk: gradio
sdk_version: 5.9.1
python_version: "3.11"
app_file: app.py
pinned: false
short_description: Vebox API — ideas, admin panel, Telegram bot
---

# Vebox API

FastAPI served through the Gradio SDK on a free Hugging Face Space
(`cpu-basic`: 2 vCPU, 16 GB RAM). Gradio runs on FastAPI, so the API is mounted
first and a small status page lives at `/ui`.

```
GET  /api/health                 DB latency + uptime
GET  /api/v1/settings            public site copy (no bot/secret keys)
GET  /api/v1/supports            support directory
GET  /api/v1/ideas/feed          answered ideas (public wall)
POST /api/v1/ideas               anonymous idea (honeypot + rate limit)
POST /api/v1/contact             contact form → admins
POST /telegram/webhook           Telegram updates (secret-token checked)
GET  /admin                      admin panel (session + CSRF) — remountable via ADMIN_PATH, e.g. ADMIN_PATH=a/admin
```

## Local development

```bash
cd backend
python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt
DATABASE_URL="sqlite+aiosqlite:///./dev.db" \
ADMIN_PASSWORD=dev-pass SECRET_KEY=dev-secret-key-please-change \
./.venv/bin/python -m uvicorn app:hf_app --host 0.0.0.0 --port 7860 --reload
# API:   http://localhost:7860/api/health
# Admin: http://localhost:7860/admin  (admin / dev-pass)
# ADMIN_PATH=a/admin python -m uvicorn app:hf_app ...  # serve it at /a/admin instead
./.venv/bin/python -m pytest tests -q     # 13 tests, no network
```

The site's `next dev` proxies `/api/v1/*` and `/api/health` to
`http://127.0.0.1:7860`, so the browser only ever talks to one origin.

## Deploy (free, Gradio SDK)

```bash
HF_TOKEN=hf_xxx ./scripts/deploy-hf-space.sh your-name/vebox-api
```

Create the Space first: huggingface.co/new-space → **Gradio** → **CPU basic**.
Note that recent Hugging Face rules need a PRO plan (or ZeroGPU on a free
personal account) to *create* a compute Space; static Spaces stay free.

## Space secrets

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon: `postgresql://user:pass@ep-…neon.tech/vebox?sslmode=require` (Neon's `&channel_binding=require` suffix is stripped automatically — asyncpg has no channel-binding support) |
| `TELEGRAM_BOT_TOKEN` | BotFather token |
| `ADMIN_CHAT_IDS` | `123456789,987654321` |
| `ADMIN_USER` / `ADMIN_PASSWORD` | admin credentials (`pbkdf2$…` hashes accepted) |
| `SECRET_KEY` | 32+ random chars (session signing + IP-hash salt) |
| `WEBHOOK_SECRET` | random; Telegram echoes it on each update |
| `PUBLIC_BASE_URL` | `https://<user>-<space>.hf.space` |
| `SITE_URL` | `https://vebox.uz` |
| `CORS_ORIGINS` | `https://vebox.uz,https://www.vebox.uz` |
| `BOT_USERNAME` | `Veboxuzbot` |
| `SECRET_KEY` (again) | must equal the GitHub **Actions** secret `SECRET_KEY` |

The GitHub side (`HF_TOKEN`, `SECRET_KEY`, `HF_SPACE`, `SPACE_URL`) is documented
in [`.github/SECRETS.md`](../.github/SECRETS.md).

## Bot auto-setup

`vbox/bot_setup.py` runs on every boot and pushes name, short description,
description and the command menu in **uz · ru · en · tr · es** through the Bot
API (`setMyName`, `setMyShortDescription`, `setMyDescription`, `setMyCommands`).
The GitHub Action calls `POST /api/v1/bot/setup` after each deploy, and the
admin panel has the same button. Idempotent — safe to run any number of times.

## Operational notes

- **Sleep**: free hardware pauses after ~48 h of inactivity; the next request
  wakes it. The website never waits on the API for page delivery (static
  export + CDN) and the forms degrade gracefully.
- **Space port**: the app listens on `GRADIO_SERVER_PORT` (defaults to 7860),
  not the generic `PORT` variable, which may be reserved internally by Spaces.
  The mounted `/ui` disables SSR so Gradio's Node renderer cannot take the
  public uvicorn port before the API starts.
- **Zombie ports**: `python scripts/supervise.py` health-checks
  `/api/health` every 60 s and kills/restarts a hung uvicorn (3 misses); it
  uses the same `GRADIO_SERVER_PORT` setting as `app.py`.
- **Neon**: async pool (`pool_pre_ping`, size 5, 6 s command timeout), every
  table indexed on its hot paths, queries stay in single-digit ms.
- **ZeroGPU**: not required — the bot and API are CPU-only. But free accounts
  cannot create a `cpu-basic` compute Space, so the Space may end up on
  ZeroGPU hardware, which **refuses to boot with no `@spaces.GPU` function**
  ("No @spaces.GPU function detected during startup"). `app.py` therefore
  registers a never-called `@spaces.GPU(duration=1)` placeholder and sends
  `spaces.zero.startup()` before uvicorn starts (Gradio is mounted on FastAPI,
  so `Blocks.launch()` — the normal report path — never runs). No GPU quota is
  consumed because the function is never invoked. `requirements.txt` pins
  `spaces==0.52.1` — the exact version HF's Gradio build installs alongside
  the Space's pinned `gradio[oauth]==5.9.1`; any other pin conflicts at build
  time. If you have PRO (or switch
  the Space to `cpu-basic`), everything still works unchanged. If you add a
  real GPU endpoint later, guard it with `@spaces.GPU` and a CPU fallback.
- **Data**: schema is created on boot (`CREATE TABLE IF NOT EXISTS`), defaults
  are seeded idempotently, and the admin panel can restore default copy at any
  time — nothing is destructive.
