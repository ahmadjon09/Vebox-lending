"""Runtime configuration (env driven — no secrets in the repo)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache


def _env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


def _int(name: str, default: int) -> int:
    try:
        return int(_env(name) or default)
    except ValueError:
        return default


def _ids(name: str) -> list[int]:
    out: list[int] = []
    for part in _env(name).split(","):
        part = part.strip()
        if part.lstrip("-").isdigit():
            out.append(int(part))
    return out


@dataclass(frozen=True)
class Settings:
    # ── storage ──────────────────────────────────────────────────────────────
    database_url: str = field(default_factory=lambda: _env("DATABASE_URL"))
    pool_min: int = field(default_factory=lambda: _int("DB_POOL_MIN", 1))
    pool_max: int = field(default_factory=lambda: _int("DB_POOL_MAX", 5))
    db_timeout_s: float = field(default_factory=lambda: float(_env("DB_TIMEOUT_S") or 6))

    # ── http ─────────────────────────────────────────────────────────────────
    public_base_url: str = field(default_factory=lambda: _env("PUBLIC_BASE_URL", "https://vebox.uz"))
    site_url: str = field(default_factory=lambda: _env("SITE_URL", "https://vebox.uz"))
    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            o.strip()
            for o in _env(
                "CORS_ORIGINS",
                "https://vebox.uz,https://www.vebox.uz,http://localhost:3000",
            ).split(",")
            if o.strip()
        )
    )
    trust_proxy: bool = field(default_factory=lambda: _env("TRUST_PROXY", "1") == "1")

    # ── admin ────────────────────────────────────────────────────────────────
    admin_user: str = field(default_factory=lambda: _env("ADMIN_USER", "admin"))
    admin_password: str = field(default_factory=lambda: _env("ADMIN_PASSWORD"))
    secret_key: str = field(default_factory=lambda: _env("SECRET_KEY", "dev-only-change-me"))
    session_ttl_s: int = field(default_factory=lambda: _int("SESSION_TTL_S", 60 * 60 * 8))
    admin_path: str = field(default_factory=lambda: "/" + _env("ADMIN_PATH", "admin").strip("/"))

    # ── telegram ─────────────────────────────────────────────────────────────
    bot_token: str = field(default_factory=lambda: _env("TELEGRAM_BOT_TOKEN"))
    bot_username: str = field(default_factory=lambda: _env("BOT_USERNAME", "Veboxuzbot"))
    admin_chat_ids: list[int] = field(default_factory=lambda: _ids("ADMIN_CHAT_IDS"))
    webhook_secret: str = field(default_factory=lambda: _env("WEBHOOK_SECRET"))
    stars_price_small: int = field(default_factory=lambda: _int("STARS_PRESET_1", 50))
    stars_price_mid: int = field(default_factory=lambda: _int("STARS_PRESET_2", 100))
    stars_price_big: int = field(default_factory=lambda: _int("STARS_PRESET_3", 250))

    # ── behaviour ────────────────────────────────────────────────────────────
    cache_ttl_s: int = field(default_factory=lambda: _int("CACHE_TTL_S", 30))
    ideas_per_hour: int = field(default_factory=lambda: _int("IDEAS_PER_HOUR", 5))
    contact_per_hour: int = field(default_factory=lambda: _int("CONTACT_PER_HOUR", 5))
    login_attempts_per_15m: int = field(default_factory=lambda: _int("LOGIN_ATTEMPTS", 8))
    support_page_size: int = field(default_factory=lambda: _int("SUPPORT_PAGE_SIZE", 5))
    dev_seed: bool = field(default_factory=lambda: _env("DEV_SEED", "0") == "1")

    @property
    def uses_postgres(self) -> bool:
        return self.database_url.startswith(("postgres://", "postgresql://"))

    @property
    def is_production(self) -> bool:
        return self.uses_postgres


@lru_cache(maxsize=1)
def settings() -> Settings:
    return Settings()
