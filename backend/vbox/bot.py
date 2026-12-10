"""Vebox Telegram bot.

aiogram is optional: if it is not installed the rest of the API still runs.
Run long-polling locally with `python -m vbox.bot`, or point Telegram at
`POST /telegram/webhook` in production (Hugging Face Space).

Commands: /start /help /about /support /idea /status /lang /donate /cancel
Languages: uz, ru, en, tr, es — detected from Telegram, switchable with /lang.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from . import services
from .config import settings
from .db import limiter
from .i18n import LANG_NAMES, LANGS, detect, normalize, status_label, t
from .telegram import Telegram, esc

log = logging.getLogger("vbox.bot")

try:  # pragma: no cover - exercised only when aiogram is installed
    from aiogram import Bot, Dispatcher, F
    from aiogram.filters import Command, CommandStart
    from aiogram.types import (
        CallbackQuery,
        LabeledPrice,
        Message,
        PreCheckoutQuery,
    )
    from aiogram.client.default import DefaultBotProperties

    AIOGRAM = True
except Exception:  # pragma: no cover
    AIOGRAM = False


def bot_enabled() -> bool:
    return AIOGRAM and bool(settings().bot_token)


# ── helpers ──────────────────────────────────────────────────────────────────
async def lang_of(user_id: int, tg_lang: str | None = None) -> str:
    stored = await services.get_user_lang(user_id)
    return normalize(stored) or detect(tg_lang)


def main_menu(lang: str) -> list[list[dict[str, str]]]:
    return [
        [{"text": t(lang, "menu_idea"), "callback_data": "idea:new"}],
        [
            {"text": t(lang, "menu_about"), "callback_data": "nav:about"},
            {"text": t(lang, "menu_support"), "callback_data": "support:1"},
        ],
        [
            {"text": t(lang, "menu_donate"), "callback_data": "donate:open"},
            {"text": t(lang, "menu_lang"), "callback_data": "lang:open"},
        ],
        [{"text": t(lang, "menu_site"), "url": settings().site_url}],
    ]


def support_keyboard(lang: str, page: int, pages: int) -> list[list[dict[str, str]]]:
    row: list[dict[str, str]] = []
    if page > 1:
        row.append({"text": t(lang, "prev"), "callback_data": f"support:{page - 1}"})
    row.append({"text": f"{page}/{pages}", "callback_data": "noop"})
    if page < pages:
        row.append({"text": t(lang, "next"), "callback_data": f"support:{page + 1}"})
    return [row, [{"text": t(lang, "menu_idea"), "callback_data": "idea:new"}]]


def lang_keyboard() -> list[list[dict[str, str]]]:
    rows, row = [], []
    for code in LANGS:
        row.append({"text": LANG_NAMES[code], "callback_data": f"lang:set:{code}"})
        if len(row) == 2:
            rows.append(row)
            row = []
    if row:
        rows.append(row)
    return rows


async def render_support(lang: str, page: int) -> tuple[str, list[list[dict[str, str]]]]:
    supports = await services.list_supports()
    size = settings().support_page_size
    items, page, pages = services.paginate(supports, page, size)
    if not supports:
        return t(lang, "support_empty"), [[{"text": t(lang, "menu_idea"), "callback_data": "idea:new"}]]
    head = t(lang, "support_header", total=len(supports), page=page, pages=pages)
    lines = [head, ""]
    for offset, s in enumerate(items):
        idx = (page - 1) * size + offset + 1
        state = t(lang, "online") if s.get("is_online") else t(lang, "offline")
        lines.append(
            t(
                lang,
                "support_item",
                i=idx,
                name=esc(s.get("name")),
                username=esc(s.get("username")),
                status=state,
                role=esc(s.get("role") or "—"),
            )
        )
    return "\n".join(lines), support_keyboard(lang, page, pages)


async def notify_admin_of_idea(idea: dict[str, Any]) -> None:
    tg = Telegram()
    text = (
        "💡 <b>Yangi g'oya</b>\n"
        f"Ticket: <code>#{idea['ticket']}</code>\n"
        f"Manba: {idea.get('source')} · Til: {idea.get('lang')}\n"
        f"Taxallus: {esc(idea.get('alias'))}\n"
        f"Aloqa: {esc(idea.get('contact') or '—')}\n"
        f"Byudjet: {esc(idea.get('budget') or '—')}\n\n"
        f"{esc(idea.get('body'))}"
    )
    await tg.notify_admins(text)


# ── the aiogram app ──────────────────────────────────────────────────────────
def donate_keyboard(lang: str) -> list[list[dict[str, str]]]:
    return [
        [
            {"text": "50 ⭐", "callback_data": "donate:stars:50"},
            {"text": "100 ⭐", "callback_data": "donate:stars:100"},
            {"text": "250 ⭐", "callback_data": "donate:stars:250"},
        ],
        [{"text": t(lang, "donate_custom"), "callback_data": "donate:custom"}],
        [{"text": t(lang, "menu_idea"), "callback_data": "idea:new"}],
    ]


async def send_donate_menu(chat_id: int, lang: str) -> None:
    await Telegram().send_message(chat_id, t(lang, "donate"), buttons=donate_keyboard(lang))


async def send_stars_invoice(chat_id: int, lang: str, stars: int) -> None:
    await Telegram().call(
        "sendInvoice",
        {
            "chat_id": chat_id,
            "title": "Vebox support",
            "description": t(lang, "donate")[:255],
            "payload": f"donate:{stars}",
            "currency": "XTR",
            "prices": [{"label": f"{stars} stars", "amount": stars}],
        },
    )


def build_dispatcher() -> Any:
    if not AIOGRAM:
        raise RuntimeError("aiogram is not installed")

    dp = Dispatcher()
    store: dict[int, dict[str, Any]] = {}  # tiny per-chat state (draft, setting lang)

    def state(chat_id: int) -> dict[str, Any]:
        return store.setdefault(chat_id, {})

    async def identify(message: Message) -> str:
        frm = message.from_user
        if not frm:
            return "uz"
        stored = await services.get_user_lang(frm.id)
        if stored and normalize(stored):
            await services.upsert_user(
                frm.id, username=frm.username, first_name=frm.first_name, lang=normalize(stored)
            )
            return normalize(stored) or "uz"
        lang = detect(frm.language_code, message.text)
        await services.upsert_user(frm.id, username=frm.username, first_name=frm.first_name, lang=lang)
        return lang

    # ── /start ───────────────────────────────────────────────────────────────
    @dp.message(CommandStart())
    async def on_start(message: Message) -> None:
        lang = await identify(message)
        state(message.chat.id).pop("draft", None)
        await message.answer(t(lang, "start"), reply_markup={"inline_keyboard": main_menu(lang)})

    # ── /help /about /support /lang /donate /status /cancel ──────────────────
    @dp.message(Command("help"))
    async def on_help(message: Message) -> None:
        lang = await identify(message)
        await message.answer(t(lang, "help"), reply_markup={"inline_keyboard": main_menu(lang)})

    @dp.message(Command("about"))
    async def on_about(message: Message) -> None:
        lang = await identify(message)
        await message.answer(
            t(lang, "about", site=settings().site_url, phone="+998 94 996 51 54"),
            reply_markup={"inline_keyboard": main_menu(lang)},
        )

    @dp.message(Command("support"))
    async def on_support(message: Message) -> None:
        lang = await identify(message)
        text, keyboard = await render_support(lang, 1)
        await message.answer(text, reply_markup={"inline_keyboard": keyboard})

    @dp.message(Command("lang"))
    async def on_lang(message: Message) -> None:
        lang = await identify(message)
        await message.answer(t(lang, "lang_pick"), reply_markup={"inline_keyboard": lang_keyboard()})

    @dp.message(Command("donate"))
    async def on_donate(message: Message) -> None:
        lang = await identify(message)
        await send_donate_menu(message.chat.id, lang)

    @dp.message(Command("status"))
    async def on_status(message: Message) -> None:
        if not message.from_user:
            return
        lang = await identify(message)
        ideas = await services.user_ideas(message.from_user.id, limit=5)
        if not ideas:
            await message.answer(t(lang, "status_empty"))
            return
        lines = [t(lang, "status_header", total=len(ideas)), ""]
        for idea in ideas:
            summary = esc((idea.get("admin_reply") or idea.get("body") or "")[:120])
            lines.append(
                t(
                    lang,
                    "status_line",
                    ticket=idea["ticket"],
                    status=status_label(lang, idea["status"]),
                    summary=summary,
                )
            )
        await message.answer("\n".join(lines))

    @dp.message(Command("cancel"))
    async def on_cancel(message: Message) -> None:
        lang = await identify(message)
        state(message.chat.id).pop("draft", None)
        await message.answer(t(lang, "cancelled"))

    # ── /idea ────────────────────────────────────────────────────────────────
    @dp.message(Command("idea"))
    async def on_idea(message: Message) -> None:
        lang = await identify(message)
        state(message.chat.id)["draft"] = True
        await message.answer(t(lang, "ask_idea"))

    # ── free text → idea ─────────────────────────────────────────────────────
    @dp.message(F.text)
    async def on_text(message: Message) -> None:
        if not message.from_user or not message.text:
            return
        lang = await identify(message)
        chat = state(message.chat.id)
        text = message.text.strip()

        # custom Stars amount flow
        if chat.get("await_amount"):
            chat.pop("await_amount", None)
            if text.isdigit() and 1 <= int(text) <= 10000:
                await send_stars_invoice(message.chat.id, lang, int(text))
                return
            await message.answer(t(lang, "donate_custom_ask"))
            return

        if not (chat.get("draft") or len(text) >= 20):
            await message.answer(t(lang, "fallback"))
            return
        if len(text) < 20:
            await message.answer(t(lang, "idea_too_short"))
            return

        ok = await limiter.hit(f"bot-idea:{message.from_user.id}", settings().ideas_per_hour, 3600)
        if not ok:
            await message.answer(t(lang, "idea_rate", limit=settings().ideas_per_hour))
            return

        idea = await services.create_idea(
            body=text,
            source="bot",
            lang=lang,
            user_id=message.from_user.id,
            chat_id=message.chat.id,
        )
        chat.pop("draft", None)
        await message.answer(t(lang, "idea_saved", ticket=idea.get("ticket", "")))
        await notify_admin_of_idea(idea)

    # ── callback buttons ─────────────────────────────────────────────────────
    @dp.callback_query()
    async def on_callback(query: CallbackQuery) -> None:
        data = query.data or ""
        lang = await lang_of(query.from_user.id, query.from_user.language_code)
        await query.answer()
        msg = query.message

        if data == "noop":
            return
        if data == "idea:new":
            state(query.message.chat.id if query.message else query.from_user.id)["draft"] = True
            await query.message.answer(t(lang, "ask_idea"))  # type: ignore[union-attr]
        elif data == "nav:about":
            await query.message.edit_text(  # type: ignore[union-attr]
                t(lang, "about", site=settings().site_url, phone="+998 94 996 51 54"),
                reply_markup={"inline_keyboard": main_menu(lang)},
            )
        elif data.startswith("support:"):
            page = int(data.split(":")[1] or 1)
            text, keyboard = await render_support(lang, page)
            await query.message.edit_text(text, reply_markup={"inline_keyboard": keyboard})  # type: ignore[union-attr]
        elif data == "lang:open":
            await query.message.edit_text(  # type: ignore[union-attr]
                t(lang, "lang_pick"), reply_markup={"inline_keyboard": lang_keyboard()}
            )
        elif data.startswith("lang:set:"):
            code = data.split(":")[2]
            if normalize(code):
                await services.set_user_lang(query.from_user.id, code)
                await query.message.edit_text(  # type: ignore[union-attr]
                    t(code, "lang_set"), reply_markup={"inline_keyboard": main_menu(code)}
                )
        elif data == "donate:open":
            await query.message.edit_text(  # type: ignore[union-attr]
                t(lang, "donate"), reply_markup={"inline_keyboard": donate_keyboard(lang)}
            )
        elif data == "donate:custom":
            state(query.message.chat.id if query.message else query.from_user.id)["await_amount"] = True
            await query.message.answer(t(lang, "donate_custom_ask"))  # type: ignore[union-attr]
        elif data.startswith("donate:stars:"):
            stars = int(data.split(":")[2])
            chat_id = query.message.chat.id if query.message else query.from_user.id
            await send_stars_invoice(chat_id, lang, stars)
        elif data == "menu:main":
            await query.message.edit_text(  # type: ignore[union-attr]
                t(lang, "main_menu"), reply_markup={"inline_keyboard": main_menu(lang)}
            )

    # ── Telegram Stars ───────────────────────────────────────────────────────
    @dp.pre_checkout_query()
    async def on_pre_checkout(query: PreCheckoutQuery) -> None:
        await query.answer(ok=True)

    @dp.message(F.successful_payment)
    async def on_paid(message: Message) -> None:
        payment = message.successful_payment
        if not payment:
            return
        lang = await lang_of(message.from_user.id) if message.from_user else "uz"
        stars = int(payment.total_amount)
        total = await services.record_donation(
            message.from_user.id if message.from_user else None,
            stars,
            payment.telegram_payment_charge_id,
        )
        await message.answer(t(lang, "donate_thanks", stars=stars, total=total))
        await Telegram().notify_admins(f"⭐ Donat: {stars} ⭐ (jami {total}) — @{message.from_user.username if message.from_user else '—'}")

    return dp


async def send_admin_reply(idea: dict[str, Any], reply: str) -> bool:
    """Called by the admin API when an operator answers an idea."""
    chat_id = idea.get("chat_id")
    if not chat_id:
        return False
    lang = normalize(idea.get("lang")) or "uz"
    text = t(lang, "answer_prefix", ticket=idea.get("ticket", "")) + "\n\n" + esc(reply)
    res = await Telegram().send_message(int(chat_id), text)
    return bool(res)


_DP: Any = None
_BOT: Any = None


def dispatcher() -> Any:
    global _DP
    if _DP is None:
        _DP = build_dispatcher()
    return _DP


async def handle_update(update: dict[str, Any]) -> None:
    """Feed a raw Telegram update (from the webhook) into aiogram."""
    global _BOT
    if not bot_enabled():
        return
    if _BOT is None:
        _BOT = Bot(token=settings().bot_token, default=DefaultBotProperties(parse_mode="HTML"))
    from aiogram.types import Update

    await dispatcher().feed_update(_BOT, Update.model_validate(update, context={"bot": _BOT}))


async def run_polling() -> None:
    """Local development: long polling instead of a webhook."""
    if not bot_enabled():
        raise SystemExit("aiogram/TELEGRAM_BOT_TOKEN missing — cannot start polling")
    bot = Bot(token=settings().bot_token, default=DefaultBotProperties(parse_mode="HTML"))
    dp = build_dispatcher()
    me = await bot.get_me()
    log.info("polling as @%s", me.username)
    await dp.start_polling(bot)


async def set_webhook(base_url: str) -> bool:
    cfg = settings()
    if not cfg.bot_token:
        return False
    url = f"{base_url.rstrip('/')}/telegram/webhook"
    ok = await Telegram().set_webhook(url, cfg.webhook_secret)
    log.info("webhook %s -> %s", url, ok)
    return ok


if __name__ == "__main__":  # pragma: no cover
    from .db import db, seed

    async def _main() -> None:
        await db.connect()
        await seed()
        await run_polling()

    logging.basicConfig(level=logging.INFO)
    asyncio.run(_main())
