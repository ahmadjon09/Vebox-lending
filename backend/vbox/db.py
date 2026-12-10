"""Async database layer — Neon Postgres in production, SQLite locally.

Only `DATABASE_URL` decides. `postgres://…` is normalised to `postgresql://`
and rewritten to the asyncpg driver. Locally, `DATABASE_URL=sqlite+aiosqlite:///./dev.db`
gives you the exact same schema with zero infrastructure.
"""

from __future__ import annotations

import asyncio
import json
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from .config import settings

log = logging.getLogger("vbox.db")

SCHEMA_POSTGRES = """
CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL PRIMARY KEY,
    tg_id         BIGINT UNIQUE,
    username      TEXT,
    first_name    TEXT,
    lang          TEXT NOT NULL DEFAULT 'uz',
    is_admin      BOOLEAN NOT NULL DEFAULT FALSE,
    stars_total   INTEGER NOT NULL DEFAULT 0,
    created_at    DOUBLE PRECISION NOT NULL DEFAULT 0,
    last_seen_at  DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ideas (
    id            BIGSERIAL PRIMARY KEY,
    ticket        TEXT UNIQUE NOT NULL,
    source        TEXT NOT NULL DEFAULT 'bot',        -- bot | site
    user_id       BIGINT,
    chat_id       BIGINT,
    alias         TEXT,
    contact       TEXT,
    budget        TEXT,
    body          TEXT NOT NULL,
    lang          TEXT NOT NULL DEFAULT 'uz',
    status        TEXT NOT NULL DEFAULT 'new',
    admin_reply   TEXT,
    replied_at    DOUBLE PRECISION,
    created_at    DOUBLE PRECISION NOT NULL DEFAULT 0,
    updated_at    DOUBLE PRECISION NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ideas_status_idx ON ideas (status, created_at DESC);
CREATE INDEX IF NOT EXISTS ideas_user_idx ON ideas (user_id);

CREATE TABLE IF NOT EXISTS settings (
    key           TEXT PRIMARY KEY,
    value         TEXT NOT NULL,
    updated_at    DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS supports (
    id            BIGSERIAL PRIMARY KEY,
    username      TEXT UNIQUE NOT NULL,
    name          TEXT NOT NULL,
    role          TEXT,
    is_online     BOOLEAN NOT NULL DEFAULT TRUE,
    sort          INTEGER NOT NULL DEFAULT 0,
    created_at    DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS donations (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT,
    tg_charge_id  TEXT UNIQUE,
    stars         INTEGER NOT NULL,
    amount_usd    TEXT,
    status        TEXT NOT NULL DEFAULT 'paid',
    created_at    DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rate_events (
    id            BIGSERIAL PRIMARY KEY,
    bucket        TEXT NOT NULL,
    at            DOUBLE PRECISION NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_events_bucket_idx ON rate_events (bucket, at);

CREATE TABLE IF NOT EXISTS messages_log (
    id            BIGSERIAL PRIMARY KEY,
    direction     TEXT NOT NULL,          -- in | out
    chat_id       BIGINT,
    idea_id       BIGINT,
    kind          TEXT,
    body          TEXT,
    created_at    DOUBLE PRECISION NOT NULL DEFAULT 0
);
"""

SCHEMA_SQLITE = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tg_id INTEGER UNIQUE, username TEXT, first_name TEXT,
    lang TEXT NOT NULL DEFAULT 'uz', is_admin INTEGER NOT NULL DEFAULT 0,
    stars_total INTEGER NOT NULL DEFAULT 0,
    created_at REAL NOT NULL DEFAULT 0, last_seen_at REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ideas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket TEXT UNIQUE NOT NULL, source TEXT NOT NULL DEFAULT 'bot',
    user_id INTEGER, chat_id INTEGER, alias TEXT, contact TEXT, budget TEXT,
    body TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'uz',
    status TEXT NOT NULL DEFAULT 'new', admin_reply TEXT, replied_at REAL,
    created_at REAL NOT NULL DEFAULT 0, updated_at REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ideas_status_idx ON ideas (status, created_at DESC);
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS supports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT,
    is_online INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
    created_at REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, tg_charge_id TEXT UNIQUE,
    stars INTEGER NOT NULL, amount_usd TEXT, status TEXT NOT NULL DEFAULT 'paid',
    created_at REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS rate_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, bucket TEXT NOT NULL, at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_events_bucket_idx ON rate_events (bucket, at);
CREATE TABLE IF NOT EXISTS messages_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, direction TEXT NOT NULL, chat_id INTEGER,
    idea_id INTEGER, kind TEXT, body TEXT, created_at REAL NOT NULL DEFAULT 0
);
"""

SEED_SUPPORTS = [
    ("wxkow", "Vebox", "Founder · web & bots", 1, 1),
    ("makhmudov_sn", "Makhmudov S.", "Backend · servers", 1, 2),
    ("veboxsupport", "Vebox Support", "Landing & hosting", 1, 3),
    ("veboxai", "Vebox AI", "AI assistants", 1, 4),
    ("veboxgames", "Vebox Games", "Web games", 1, 5),
    ("veboxpay", "Vebox Pay", "Click / Payme / Stars", 0, 6),
    ("veboxdesign", "Vebox Design", "UI & branding", 1, 7),
]


def _normalize_url(url: str) -> tuple[str, bool]:
    """Return (sqlalchemy-ready dsn, is_sqlite).

    Neon connection strings are libpq-style (`?sslmode=require&
    channel_binding=require`), but SQLAlchemy's asyncpg dialect hands every
    query parameter to `asyncpg.connect()` as a keyword argument — and
    asyncpg has no `channel_binding` parameter (verified through 0.32.0),
    so leaving it in the DSN crashes startup with
    `TypeError: connect() got an unexpected keyword argument
    'channel_binding'`. We therefore map libpq's `sslmode` to asyncpg's
    `ssl` and drop `channel_binding` (TLS via `ssl` is kept; channel
    binding only matters on direct connections, and Neon's pooler can't
    do it anyway).
    """
    if not url:
        return "", True
    u = url.strip()
    if u.startswith("sqlite"):
        return u, True
    if u.startswith("postgres://"):
        u = "postgresql+asyncpg://" + u[len("postgres://") :]
    elif u.startswith("postgresql://"):
        u = "postgresql+asyncpg://" + u[len("postgresql://") :]
    elif not u.startswith("postgresql+asyncpg://"):
        # Unknown scheme: leave untouched so SQLAlchemy errors clearly.
        return u, False
    parts = urlsplit(u)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    if "sslmode" in query:
        # asyncpg takes ssl=, not libpq's sslmode= (same value vocabulary).
        # An explicit ssl= in the URL wins over sslmode=.
        sslmode = query.pop("sslmode")
        query.setdefault("ssl", sslmode)
    if "channel_binding" in query:
        # Never log the URL itself — it carries the password.
        log.warning(
            "DATABASE_URL: dropping channel_binding=%s "
            "(asyncpg has no SCRAM channel-binding support; TLS via ssl is kept)",
            query["channel_binding"],
        )
        query.pop("channel_binding")
    return urlunsplit(parts._replace(query=urlencode(query))), False


def connect_args(dsn: str) -> dict[str, Any]:
    cfg = settings()
    if dsn.startswith("sqlite"):
        return {"timeout": cfg.db_timeout_s}
    # asyncpg: hard timeouts so a cold Neon start can never hang a request
    return {
        "command_timeout": cfg.db_timeout_s,
        "timeout": cfg.db_timeout_s,
        "server_settings": {"application_name": "vebox-api"},
        "statement_cache_size": 0,
    }


def sql(query: str) -> str:
    """Convert `?` placeholders to `$1..$n` for asyncpg."""
    out: list[str] = []
    n = 0
    for ch in query:
        if ch == "?":
            n += 1
            out.append(f"${n}")
        else:
            out.append(ch)
    return "".join(out)


class Database:
    """Thin async wrapper used by the routes. Never exposes SQL to callers."""

    def __init__(self) -> None:
        self._engine: Any = None
        self.dsn = ""
        self.is_sqlite = True

    async def connect(self) -> None:
        from sqlalchemy.ext.asyncio import create_async_engine  # local import: startup only

        cfg = settings()
        self.dsn, self.is_sqlite = _normalize_url(cfg.database_url)
        kwargs: dict[str, Any] = {
            "pool_pre_ping": True,
            "connect_args": connect_args(self.dsn),
        }
        if not self.is_sqlite:  # SQLite uses StaticPool / no pool sizing
            kwargs.update(pool_size=cfg.pool_max, max_overflow=0, pool_recycle=1800)
        self._engine = create_async_engine(self.dsn, **kwargs)
        await self.init_schema()

    async def init_schema(self) -> None:
        schema = SCHEMA_SQLITE if self.is_sqlite else SCHEMA_POSTGRES
        async with self._engine.begin() as conn:
            for stmt in [s.strip() for s in schema.split(";") if s.strip()]:
                await conn.exec_driver_sql(stmt)

    @asynccontextmanager
    async def conn(self) -> AsyncIterator[Any]:
        async with self._engine.connect() as c:
            yield c

    async def fetch_all(self, query: str, **params: Any) -> list[dict[str, Any]]:
        q = self._q(query)
        # Both drivers take positional params. Passing the dict itself to
        # asyncpg would unpack its *keys* as values (fetch(*dict)), so the
        # query would receive parameter names instead of values.
        bound = tuple(params.values())
        async with self._engine.connect() as c:
            res = await c.exec_driver_sql(q, bound)
            cols = list(res.keys())
            return [dict(zip(cols, row)) for row in res.fetchall()]

    async def fetch_one(self, query: str, **params: Any) -> dict[str, Any] | None:
        rows = await self.fetch_all(query, **params)
        return rows[0] if rows else None

    async def execute(self, query: str, **params: Any) -> int:
        q = self._q(query)
        bound = tuple(params.values())
        async with self._engine.begin() as c:
            res = await c.exec_driver_sql(q, bound)
            try:
                return res.lastrowid or 0  # sqlite
            except Exception:  # pragma: no cover - asyncpg
                return getattr(res, "rowcount", 0) or 0

    async def insert_returning_id(self, query: str, **params: Any) -> int:
        q = self._q(query)
        if not self.is_sqlite and "RETURNING" not in q.upper():
            q = q + " RETURNING id"
        bound = tuple(params.values())
        async with self._engine.begin() as c:
            res = await c.exec_driver_sql(q, bound)
            if self.is_sqlite:
                return int(res.lastrowid or 0)
            row = res.fetchone()
            return int(row[0]) if row else 0

    def _q(self, query: str) -> str:
        return query if self.is_sqlite else sql(query)

    async def dispose(self) -> None:
        if self._engine is not None:
            await self._engine.dispose()


db = Database()


# ── helpers ───────────────────────────────────────────────────────────────────
def now() -> float:
    return time.time()


def new_ticket() -> str:
    return uuid.uuid4().hex[:8].upper()


class RateLimiter:
    """Sliding-window limiter backed by the database (durable across restarts)."""

    async def hit(self, bucket: str, limit: int, window_s: int) -> bool:
        """Record an event; return False when over the limit."""
        since = now() - window_s
        await db.execute("DELETE FROM rate_events WHERE bucket = ? AND at < ?", bucket=bucket, at=since)
        row = await db.fetch_one(
            "SELECT COUNT(*) AS n FROM rate_events WHERE bucket = ? AND at >= ?",
            bucket=bucket,
            at=since,
        )
        count = int(row["n"]) if row else 0
        if count >= limit:
            return False
        await db.execute("INSERT INTO rate_events (bucket, at) VALUES (?, ?)", bucket=bucket, at=now())
        return True

    async def remaining(self, bucket: str, limit: int, window_s: int) -> int:
        since = now() - window_s
        row = await db.fetch_one(
            "SELECT COUNT(*) AS n FROM rate_events WHERE bucket = ? AND at >= ?",
            bucket=bucket,
            at=since,
        )
        return max(0, limit - int(row["n"] if row else 0))


limiter = RateLimiter()


# ── tiny in-process cache (keeps Neon out of the hot path) ───────────────────
class TTLCache:
    def __init__(self) -> None:
        self._data: dict[str, tuple[float, Any]] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Any | None:
        item = self._data.get(key)
        if not item:
            return None
        expires, value = item
        if expires < now():
            self._data.pop(key, None)
            return None
        return value

    async def set(self, key: str, value: Any, ttl: int) -> None:
        async with self._lock:
            self._data[key] = (now() + ttl, value)

    async def invalidate(self, prefix: str = "") -> None:
        async with self._lock:
            for k in [k for k in self._data if k.startswith(prefix)]:
                self._data.pop(k, None)


cache = TTLCache()

SETTING_DEFAULTS: dict[str, Any] = {
    "site.brand": "Vebox",
    "site.tagline": "Sayt, bot va AI platformalar",
    "site.hero_title": "Sayt, bot va AI — g'oyadan ishga tushirishgacha",
    "site.hero_lead": "Oddiy landing va Telegram bot bepul. Katta tizim — aniq narx va muddat bilan.",
    "site.contact_phone": "+998 94 996 51 54",
    "site.contact_email": "maxmudov8883@gmail.com",
    "site.hero_cta": "Bepul boshlash",
    "pricing.free_landing": "Bepul",
    "pricing.free_bot": "Bepul",
    "pricing.server_from": "$5 / oy",
    "pricing.product_from": "Kelishuv bo'yicha",
    "bot.greeting": "G'oyangizni yozing — anonim, 5 tilda.",
    "bot.support_page_size": "5",
    "features.ideas": "1",
    "features.donations": "1",
    "features.site_ideas": "1",
}


def defaults_snapshot() -> str:
    return json.dumps(SETTING_DEFAULTS, ensure_ascii=False, indent=2)


async def get_settings_map(use_cache: bool = True) -> dict[str, Any]:
    cached = await cache.get("settings") if use_cache else None
    if cached:
        return cached
    rows = await db.fetch_all("SELECT key, value FROM settings")
    merged: dict[str, Any] = dict(SETTING_DEFAULTS)
    for r in rows:
        merged[r["key"]] = r["value"]
    await cache.set("settings", merged, settings().cache_ttl_s * 2)
    return merged


async def set_setting(key: str, value: str) -> None:
    exists = await db.fetch_one("SELECT key FROM settings WHERE key = ?", key=key)
    if exists:
        await db.execute("UPDATE settings SET value = ?, updated_at = ? WHERE key = ?", value=value, updated_at=now(), key=key)
    else:
        await db.execute(
            "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", key=key, value=value, updated_at=now()
        )
    await cache.invalidate("settings")


async def seed() -> None:
    """Idempotent seed: supports + default settings."""
    for username, name, role, online, sort in SEED_SUPPORTS:
        row = await db.fetch_one("SELECT id FROM supports WHERE username = ?", username=username)
        if not row:
            await db.execute(
                "INSERT INTO supports (username, name, role, is_online, sort, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                username=username,
                name=name,
                role=role,
                # Postgres BOOLEAN columns reject 1/0 (SQLite accepts them):
                # send a real bool, which SQLite stores as 1/0 anyway.
                is_online=bool(online),
                sort=sort,
                created_at=now(),
            )
    for key, value in SETTING_DEFAULTS.items():
        row = await db.fetch_one("SELECT key FROM settings WHERE key = ?", key=key)
        if not row:
            await db.execute(
                "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)",
                key=key,
                value=value,
                updated_at=now(),
            )
