"""FastAPI application: public API, admin panel and the Telegram webhook."""

from __future__ import annotations

import json
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, RedirectResponse
from pydantic import BaseModel, Field

from . import admin, bot, bot_setup, services
from .config import settings
from .db import db, seed
from .security import check_admin_credentials, hash_ip, make_csrf, make_session, read_session
from .telegram import Telegram

log = logging.getLogger("vbox.api")
STARTED = time.time()


# ── request/response models ──────────────────────────────────────────────────
class IdeaIn(BaseModel):
    idea: str = Field(min_length=20, max_length=2500)
    name: str = Field(default="", max_length=40)
    contact: str = Field(default="", max_length=120)
    budget: str = Field(default="", max_length=40)
    locale: str = Field(default="uz", max_length=5)
    website: str = Field(default="", max_length=200)  # honeypot


class ContactIn(BaseModel):
    phone: str = Field(default="", max_length=32)
    message: str = Field(default="", max_length=1200)
    locale: str = Field(default="uz", max_length=5)
    website: str = Field(default="", max_length=200)


class LoginIn(BaseModel):
    username: str = Field(max_length=64)
    password: str = Field(max_length=200)


# ── lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("starting vebox api")
    await db.connect()
    await seed()
    cfg = settings()
    if cfg.bot_token and cfg.public_base_url.startswith("https://"):
        try:
            await bot.set_webhook(cfg.public_base_url)
        except Exception as exc:  # never block startup on Telegram
            log.warning("webhook setup skipped: %s", exc)
    # Name, bio, descriptions and the / command menu in 5 languages — every boot,
    # so a renamed/restarted Space can never drift from the code.
    if cfg.bot_token:
        try:
            await bot_setup.configure_bot(cfg.bot_username)
        except Exception as exc:
            log.warning("bot auto-setup skipped: %s", exc)
    yield
    await Telegram().close()
    await db.dispose()


def create_app() -> FastAPI:
    cfg = settings()
    app = FastAPI(
        title="Vebox API",
        version="1.0.0",
        description="Ideas, contacts, admin panel and the Telegram bot for vebox.uz",
        docs_url="/api/docs" if not cfg.is_production else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if not cfg.is_production else None,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(cfg.cors_origins),
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-CSRF-Token", "X-Requested-With"],
        allow_credentials=True,
        max_age=600,
    )

    # ── middleware: id, timing, security headers ────────────────────────────
    @app.middleware("http")
    async def hardening(request: Request, call_next):
        rid = request.headers.get("X-Request-Id") or uuid.uuid4().hex[:12]
        start = time.perf_counter()
        response: Response = await call_next(request)
        response.headers["X-Request-Id"] = rid
        response.headers["X-Response-Time"] = f"{(time.perf_counter() - start) * 1000:.1f}ms"
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"
        )
        if request.url.path.startswith("/admin"):
            response.headers.setdefault(
                "Content-Security-Policy",
                "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'",
            )
            response.headers.setdefault("Cache-Control", "no-store")
        elif request.url.path.startswith("/api"):
            response.headers.setdefault("Cache-Control", "no-store, max-age=0")
        return response

    def client_ip(request: Request) -> str:
        hdr = request.headers
        if cfg.trust_proxy:
            for key in ("cf-connecting-ip", "x-real-ip", "x-forwarded-for"):
                if hdr.get(key):
                    return hdr[key].split(",")[0].strip()
        return request.client.host if request.client else "0.0.0.0"

    # ── public API ───────────────────────────────────────────────────────────
    @app.get("/api/health")
    async def health():
        ok, ms = await services.health_db()
        return {
            "ok": ok,
            "db_ms": ms,
            "uptime_s": int(time.time() - STARTED),
            "env": services.settings_meta(),
            "version": "1.0.0",
        }

    @app.post("/api/v1/bot/setup")
    async def bot_setup_endpoint(request: Request):
        """Re-run the Telegram profile/commands setup (called by CI and the panel)."""
        data = await request.json()
        if data.get("secret") not in (settings().secret_key, settings().webhook_secret):
            return JSONResponse({"ok": False}, status_code=403)
        report = await bot_setup.configure_bot(settings().bot_username)
        return {"ok": not report.get("errors"), "report": report}

    @app.get("/api/v1/bot/health")
    async def bot_health():
        return await bot_setup.health()

    @app.get("/api/v1/settings")
    async def public_settings():
        return {"ok": True, "settings": await services.public_settings(), "meta": services.settings_meta()}

    @app.get("/api/v1/supports")
    async def public_supports():
        rows = await services.list_supports()
        return {
            "ok": True,
            "items": [
                {"username": r["username"], "name": r["name"], "role": r["role"], "online": bool(r["is_online"])}
                for r in rows
            ],
        }

    @app.get("/api/v1/ideas/feed")
    async def ideas_feed(limit: int = 12):
        return {"ok": True, "items": await services.public_feed(min(30, max(1, limit)))}

    @app.get("/api/v1/stats")
    async def public_stats():
        s = await services.stats()
        return {"ok": True, "ideas": s["ideas_total"], "answered": s["by_status"].get("answered", 0), "stars": s["stars"]}

    @app.post("/api/v1/ideas")
    async def create_idea(payload: IdeaIn, request: Request):
        if payload.website:  # honeypot — silently accept
            return {"ok": True, "ticket": "HONEY"}
        ip = client_ip(request)
        if not await services.rate_check(f"idea-ip:{hash_ip(ip)}", settings().ideas_per_hour, 3600):
            return JSONResponse({"ok": False, "error": "rate_limited"}, status_code=429, headers={"Retry-After": "600"})
        if not await services.rate_check(f"idea-ip-day:{hash_ip(ip)}", 20, 86400):
            return JSONResponse({"ok": False, "error": "daily_limit"}, status_code=429)

        idea = await services.create_idea(
            body=payload.idea,
            source="site",
            lang=payload.locale if payload.locale in ("uz", "ru", "en", "tr", "es") else "uz",
            alias=payload.name.strip() or None,
            contact=payload.contact.strip() or None,
            budget=payload.budget.strip() or None,
        )
        await bot.notify_admin_of_idea(idea)
        await Telegram().send_message(
            int((settings().admin_chat_ids or [0])[0]),
            f"🌐 Sayt orqali g'oya: <code>#{idea['ticket']}</code>\n{idea['body'][:400]}",
        ) if settings().admin_chat_ids else None
        return {"ok": True, "ticket": idea.get("ticket")}

    @app.post("/api/v1/contact")
    async def contact(payload: ContactIn, request: Request):
        if payload.website:
            return {"ok": True}
        if not await services.rate_check(f"contact:{hash_ip(client_ip(request))}", settings().contact_per_hour, 3600):
            return JSONResponse({"ok": False, "error": "rate_limited"}, status_code=429)
        text = (
            "📞 <b>Yangi aloqa</b>\n"
            f"Telefon: {payload.phone}\n"
            f"Xabar: {payload.message or '—'}\n"
            f"Til: {payload.locale}"
        )
        await Telegram().notify_admins(text)
        return {"ok": True}

    # ── telegram webhook ─────────────────────────────────────────────────────
    @app.post("/telegram/webhook")
    async def telegram_webhook(request: Request):
        secret = settings().webhook_secret
        if secret and request.headers.get("X-Telegram-Bot-Api-Secret-Token") != secret:
            return JSONResponse({"ok": False}, status_code=403)
        if not bot.bot_enabled():
            return {"ok": True, "skipped": "bot disabled"}
        update = await request.json()
        await bot.handle_update(update)
        return {"ok": True}

    # ── one-click webhook registration ──────────────────────────────────────
    @app.post("/api/v1/bot/register-webhook")
    async def register_webhook(request: Request):
        data = await request.json()
        if data.get("secret") not in (settings().secret_key, settings().webhook_secret):
            return JSONResponse({"ok": False}, status_code=403)
        ok = await bot.set_webhook(data.get("url") or settings().public_base_url)
        return {"ok": ok}

    # ── admin panel ──────────────────────────────────────────────────────────
    admin.mount(app, client_ip)
    return app


app = create_app()
