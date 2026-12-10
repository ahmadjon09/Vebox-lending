"""Domain logic shared by the HTTP API, the admin panel and the bot."""

from __future__ import annotations

from typing import Any, Iterable

from .config import settings
from .db import (
    cache,
    db,
    defaults_snapshot,
    get_settings_map,
    limiter,
    new_ticket,
    now,
    set_setting,
)

MAX_BODY = 2500
MIN_BODY = 20
STATUSES = ("new", "review", "answered", "closed")


# ── users ────────────────────────────────────────────────────────────────────
async def upsert_user(
    tg_id: int,
    *,
    username: str | None = None,
    first_name: str | None = None,
    lang: str | None = None,
) -> dict[str, Any]:
    row = await db.fetch_one("SELECT * FROM users WHERE tg_id = ?", tg_id=tg_id)
    if row:
        await db.execute(
            "UPDATE users SET username = COALESCE(?, username), first_name = COALESCE(?, first_name), "
            "lang = COALESCE(?, lang), last_seen_at = ? WHERE tg_id = ?",
            username=username,
            first_name=first_name,
            lang=lang,
            last_seen_at=now(),
            tg_id=tg_id,
        )
        return {**row, "lang": lang or row["lang"]}
    await db.execute(
        "INSERT INTO users (tg_id, username, first_name, lang, created_at, last_seen_at) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        tg_id=tg_id,
        username=username,
        first_name=first_name,
        lang=lang or "uz",
        created_at=now(),
        last_seen_at=now(),
    )
    created = await db.fetch_one("SELECT * FROM users WHERE tg_id = ?", tg_id=tg_id)
    return created or {}


async def get_user_lang(tg_id: int) -> str:
    row = await db.fetch_one("SELECT lang FROM users WHERE tg_id = ?", tg_id=tg_id)
    return (row or {}).get("lang") or "uz"


async def set_user_lang(tg_id: int, lang: str) -> None:
    await db.execute("UPDATE users SET lang = ? WHERE tg_id = ?", lang=lang, tg_id=tg_id)


# ── ideas ────────────────────────────────────────────────────────────────────
def pseudonym(seed: str) -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    h = abs(hash(seed)) if seed else 0
    return "anon-" + "".join(alphabet[(h >> (i * 5)) % len(alphabet)] for i in range(5))


async def create_idea(
    *,
    body: str,
    source: str,
    lang: str = "uz",
    user_id: int | None = None,
    chat_id: int | None = None,
    alias: str | None = None,
    contact: str | None = None,
    budget: str | None = None,
) -> dict[str, Any]:
    body = " ".join((body or "").split())[:MAX_BODY]
    ticket = new_ticket()
    idea_id = await db.insert_returning_id(
        "INSERT INTO ideas (ticket, source, user_id, chat_id, alias, contact, budget, body, lang, status, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)",
        ticket=ticket,
        source=source,
        user_id=user_id,
        chat_id=chat_id,
        alias=alias or (pseudonym(str(user_id)) if user_id else "anon"),
        contact=(contact or "")[:120] or None,
        budget=(budget or "")[:40] or None,
        body=body,
        lang=lang,
        created_at=now(),
        updated_at=now(),
    )
    await db.execute(
        "INSERT INTO messages_log (direction, chat_id, idea_id, kind, body, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        direction="in",
        chat_id=chat_id,
        idea_id=idea_id,
        kind="idea",
        body=body,
        created_at=now(),
    )
    await cache.invalidate("ideas")
    await cache.invalidate("stats")
    row = await db.fetch_one("SELECT * FROM ideas WHERE id = ?", id=idea_id)
    return row or {}


async def get_idea_by_ticket(ticket: str) -> dict[str, Any] | None:
    return await db.fetch_one("SELECT * FROM ideas WHERE ticket = ?", ticket=ticket.upper())


async def list_ideas(
    *,
    status: str | None = None,
    q: str | None = None,
    page: int = 1,
    size: int = 20,
) -> dict[str, Any]:
    page = max(1, page)
    size = min(100, max(5, size))
    clauses: list[str] = []
    params: dict[str, Any] = {}
    if status and status in STATUSES:
        clauses.append("status = ?")
        params["status"] = status
    if q and q.strip():
        like = f"%{q.strip()}%"
        clauses.append("(body LIKE ? OR alias LIKE ? OR ticket LIKE ? OR contact LIKE ?)")
        params["q1"] = like
        params["q2"] = like
        params["q3"] = like.upper()
        params["q4"] = like
    where = f" WHERE {' AND '.join(clauses)}" if clauses else ""
    count_row = await db.fetch_one(f"SELECT COUNT(*) AS n FROM ideas{where}", **params)
    total = int(count_row["n"]) if count_row else 0
    rows = await db.fetch_all(
        f"SELECT * FROM ideas{where} ORDER BY created_at DESC LIMIT {size} OFFSET {(page - 1) * size}",
        **params,
    )
    return {"items": rows, "total": total, "page": page, "size": size, "pages": max(1, -(-total // size))}


async def user_ideas(user_id: int, limit: int = 5) -> list[dict[str, Any]]:
    return await db.fetch_all(
        f"SELECT * FROM ideas WHERE user_id = ? ORDER BY created_at DESC LIMIT {int(limit)}", user_id=user_id
    )


async def reply_to_idea(idea_id: int, reply: str, status: str = "answered", notify: Any = None) -> dict[str, Any]:
    """Persist an admin reply and (optionally) deliver it through `notify`."""
    reply = reply.strip()[:1500]
    await db.execute(
        "UPDATE ideas SET admin_reply = ?, replied_at = ?, status = ?, updated_at = ? WHERE id = ?",
        admin_reply=reply,
        replied_at=now(),
        status=status if status in STATUSES else "answered",
        updated_at=now(),
        id=idea_id,
    )
    idea = await db.fetch_one("SELECT * FROM ideas WHERE id = ?", id=idea_id)
    await cache.invalidate("ideas")
    if idea and notify is not None and idea.get("chat_id"):
        await notify(idea, reply)
        await db.execute(
            "INSERT INTO messages_log (direction, chat_id, idea_id, kind, body, created_at) VALUES ('out', ?, ?, 'reply', ?, ?)",
            chat_id=idea["chat_id"],
            idea_id=idea_id,
            body=reply,
            created_at=now(),
        )
    return idea or {}


async def set_status(idea_id: int, status: str) -> None:
    if status not in STATUSES:
        return
    await db.execute("UPDATE ideas SET status = ?, updated_at = ? WHERE id = ?", status=status, updated_at=now(), id=idea_id)
    await cache.invalidate("ideas")


async def delete_idea(idea_id: int) -> None:
    await db.execute("DELETE FROM ideas WHERE id = ?", id=idea_id)
    await cache.invalidate("ideas")
    await cache.invalidate("stats")


async def public_feed(limit: int = 12) -> list[dict[str, Any]]:
    """Answered ideas shown on the site (never exposes chat ids or contacts)."""
    cached = await cache.get("feed")
    if cached:
        return cached
    rows = await db.fetch_all(
        "SELECT ticket, alias, body, admin_reply, lang, replied_at FROM ideas "
        "WHERE status IN ('answered') AND admin_reply IS NOT NULL ORDER BY replied_at DESC LIMIT ?",
        limit=limit,
    )
    out = [
        {
            "ticket": r["ticket"],
            "alias": r["alias"] or "anon",
            # Raw text on purpose: JSON is not HTML, React escapes on render.
            "idea": (r["body"] or "")[:280],
            "reply": (r["admin_reply"] or "")[:400],
            "lang": r["lang"],
            "at": int(r["replied_at"] or 0),
        }
        for r in rows
    ]
    await cache.set("feed", out, 60)
    return out


# ── stats ────────────────────────────────────────────────────────────────────
async def stats() -> dict[str, Any]:
    cached = await cache.get("stats")
    if cached:
        return cached
    total = await db.fetch_one("SELECT COUNT(*) AS n FROM ideas")
    by_status = await db.fetch_all("SELECT status, COUNT(*) AS n FROM ideas GROUP BY status")
    users = await db.fetch_one("SELECT COUNT(*) AS n FROM users")
    stars = await db.fetch_one("SELECT COALESCE(SUM(stars), 0) AS n FROM donations")
    today = await db.fetch_one("SELECT COUNT(*) AS n FROM ideas WHERE created_at >= ?", at=now() - 86400)
    data = {
        "ideas_total": int(total["n"]) if total else 0,
        "ideas_24h": int(today["n"]) if today else 0,
        "by_status": {r["status"]: int(r["n"]) for r in by_status},
        "users": int(users["n"]) if users else 0,
        "stars": int(stars["n"]) if stars else 0,
    }
    await cache.set("stats", data, 20)
    return data


# ── supports ─────────────────────────────────────────────────────────────────
async def list_supports(only_online: bool = False) -> list[dict[str, Any]]:
    cached = await cache.get("supports")
    if cached is None:
        cached = await db.fetch_all("SELECT * FROM supports ORDER BY sort ASC, id ASC")
        await cache.set("supports", cached, 60)
    if only_online:
        return [s for s in cached if s.get("is_online")]
    return list(cached)


def paginate(items: Iterable[Any], page: int, size: int) -> tuple[list[Any], int, int]:
    items = list(items)
    pages = max(1, -(-len(items) // size))
    page = min(max(1, page), pages)
    start = (page - 1) * size
    return items[start : start + size], page, pages


async def add_support(username: str, name: str, role: str = "", is_online: bool = True) -> None:
    username = username.strip().lstrip("@")[:64]
    if not username:
        return
    row = await db.fetch_one("SELECT id FROM supports WHERE username = ?", username=username)
    if row:
        await db.execute(
            "UPDATE supports SET name = ?, role = ?, is_online = ? WHERE username = ?",
            name=name[:64],
            role=role[:64],
            is_online=is_online,
            username=username,
        )
    else:
        await db.execute(
            "INSERT INTO supports (username, name, role, is_online, sort, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            username=username,
            name=name[:64],
            role=role[:64],
            is_online=is_online,
            sort=99,
            created_at=now(),
        )
    await cache.invalidate("supports")


async def toggle_support(support_id: int) -> None:
    await db.execute("UPDATE supports SET is_online = NOT is_online WHERE id = ?", id=support_id)
    await cache.invalidate("supports")


async def delete_support(support_id: int) -> None:
    await db.execute("DELETE FROM supports WHERE id = ?", id=support_id)
    await cache.invalidate("supports")


# ── donations ────────────────────────────────────────────────────────────────
async def record_donation(user_id: int | None, stars: int, charge_id: str | None = None) -> int:
    if stars <= 0:
        return 0
    exists = None
    if charge_id:
        exists = await db.fetch_one("SELECT id FROM donations WHERE tg_charge_id = ?", tg_charge_id=charge_id)
    if not exists:
        await db.execute(
            "INSERT INTO donations (user_id, tg_charge_id, stars, created_at) VALUES (?, ?, ?, ?)",
            user_id=user_id,
            tg_charge_id=charge_id,
            stars=stars,
            created_at=now(),
        )
        if user_id:
            await db.execute("UPDATE users SET stars_total = stars_total + ? WHERE tg_id = ?", stars=stars, tg_id=user_id)
        await cache.invalidate("stats")
    total = await db.fetch_one("SELECT COALESCE(SUM(stars), 0) AS n FROM donations WHERE user_id = ?", user_id=user_id)
    return int(total["n"]) if total else stars


async def donations_total() -> int:
    row = await db.fetch_one("SELECT COALESCE(SUM(stars), 0) AS n FROM donations")
    return int(row["n"]) if row else 0


# ── content / settings ───────────────────────────────────────────────────────
async def public_settings() -> dict[str, Any]:
    """Settings that are safe to publish on the site."""
    all_settings = await get_settings_map()
    return {
        k: v
        for k, v in all_settings.items()
        if not k.startswith(("bot.", "features.")) and "secret" not in k and "password" not in k
    }


async def admin_settings() -> dict[str, Any]:
    return await get_settings_map(use_cache=False)


async def save_settings(payload: dict[str, str]) -> int:
    saved = 0
    for key, value in payload.items():
        if key.startswith("__"):  # csrf / control fields
            continue
        await set_setting(str(key)[:80], str(value)[:4000])
        saved += 1
    await cache.invalidate("settings")
    return saved


async def reset_settings() -> None:
    import json

    for key, value in json.loads(defaults_snapshot()).items():
        await set_setting(key, str(value))
    await cache.invalidate("settings")


async def recent_log(limit: int = 40) -> list[dict[str, Any]]:
    return await db.fetch_all(
        f"SELECT * FROM messages_log ORDER BY created_at DESC LIMIT {int(limit)}"
    )


async def health_db() -> tuple[bool, int]:
    import time

    start = time.perf_counter()
    try:
        await db.fetch_one("SELECT 1 AS ok")
        return True, int((time.perf_counter() - start) * 1000)
    except Exception:
        return False, -1


async def rate_check(bucket: str, limit: int, window_s: int) -> bool:
    return await limiter.hit(bucket, limit, window_s)


def settings_meta() -> dict[str, str]:
    cfg = settings()
    return {
        "env": "production" if cfg.is_production else "dev",
        "db": "postgres(neon)" if cfg.is_production else "sqlite",
        "bot": "on" if cfg.bot_token else "off",
        "admin_path": cfg.admin_path,
    }
