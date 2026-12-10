"""One-shot Telegram bot configuration — name, bio, descriptions, commands.

Everything is pushed through the Bot API, so nothing has to be clicked in
@BotFather:

    setMyName                 default name
    setMyName(language_code)   localized name per language
    setMyShortDescription     what shows above "Start"
    setMyDescription          the "What can this bot do?" screen
    setMyCommands(+scope)     the blue command menu, per language
    setMyProfilePhoto?        not supported by the Bot API (BotFather only)

Languages: uz, ru, en, tr, es — matching the bot itself.
"""

from __future__ import annotations

import logging
from typing import Any

from .config import settings
from .i18n import LANGS
from .telegram import Telegram

log = logging.getLogger("vbox.bot_setup")

BRAND_NAME = "Vebox"

# Telegram limits: name ≤64, about/short description ≤120, description ≤512.
SHORT_DESCRIPTION: dict[str, str] = {
    "uz": "Sayt, Telegram bot va AI — g'oyangizni anonim yuboring. Oddiy landing va bot bepul.",
    "ru": "Сайты, Telegram-боты и AI — отправьте идею анонимно. Простой лендинг и бот бесплатно.",
    "en": "Websites, Telegram bots and AI — send your idea anonymously. Simple landing and bot are free.",
    "tr": "Web siteleri, Telegram botları ve AI — fikrinizi anonim gönderin. Basit landing ve bot ücretsiz.",
    "es": "Sitios web, bots de Telegram e IA — envía tu idea de forma anónima. Landing y bot simples gratis.",
}

DESCRIPTION: dict[str, str] = {
    "uz": (
        "Vebox — Namangandagi studiya: saytlar, Telegram botlar, SaaS panellar va AI yordamchilar.\n\n"
        "G'oyangizni shu yerda yozing — anonim, 5 tilda, tugmalar bilan. Javob shu chatga keladi.\n\n"
        "Oddiy landing, bot va hosting — bepul. Server va katta loyihalar — hisob-kitob bilan."
    ),
    "ru": (
        "Vebox — студия в Намангане: сайты, Telegram-боты, SaaS-панели и AI-ассистенты.\n\n"
        "Опишите идею здесь — анонимно, на 5 языках, с кнопками. Ответ придёт в этот чат.\n\n"
        "Простой лендинг, бот и хостинг — бесплатно. Сервер и крупные проекты — по смете."
    ),
    "en": (
        "Vebox — a studio in Namangan: websites, Telegram bots, SaaS dashboards and AI assistants.\n\n"
        "Describe your idea here — anonymously, in 5 languages, with buttons. The reply arrives in this chat.\n\n"
        "A simple landing page, bot and hosting are free. Servers and big projects are quoted."
    ),
    "tr": (
        "Vebox — Namangan'da bir stüdyo: web siteleri, Telegram botları, SaaS panelleri ve AI asistanları.\n\n"
        "Fikrinizi burada anlatın — anonim, 5 dilde, butonlarla. Yanıt bu sohbete gelir.\n\n"
        "Basit landing, bot ve hosting ücretsiz. Sunucu ve büyük projeler teklifle."
    ),
    "es": (
        "Vebox — un estudio en Namangan: sitios web, bots de Telegram, paneles SaaS y asistentes de IA.\n\n"
        "Describe tu idea aquí — de forma anónima, en 5 idiomas, con botones. La respuesta llega a este chat.\n\n"
        "Una landing simple, un bot y el hosting son gratis. Servidores y proyectos grandes, con presupuesto."
    ),
}

NAME: dict[str, str] = {
    "uz": "Vebox — sayt va bot",
    "ru": "Vebox — сайты и боты",
    "en": "Vebox — sites & bots",
    "tr": "Vebox — site ve bot",
    "es": "Vebox — webs y bots",
}

# (command, description) — descriptions are what the / menu shows.
COMMANDS: dict[str, list[tuple[str, str]]] = {
    "uz": [
        ("start", "Boshlash va asosiy menyu"),
        ("idea", "G'oya yoki loyiha yuborish (anonim)"),
        ("status", "Murojaatlar holati"),
        ("help", "Qanday ishlatish"),
        ("about", "Vebox nima qiladi"),
        ("support", "Supportlar ro'yxati"),
        ("lang", "Tilni almashtirish"),
        ("donate", "Telegram Stars bilan qo'llab-quvvatlash"),
    ],
    "ru": [
        ("start", "Начать и главное меню"),
        ("idea", "Отправить идею или проект (анонимно)"),
        ("status", "Статус обращений"),
        ("help", "Как пользоваться"),
        ("about", "Чем занимается Vebox"),
        ("support", "Список саппортов"),
        ("lang", "Сменить язык"),
        ("donate", "Поддержать звёздами Telegram"),
    ],
    "en": [
        ("start", "Start and the main menu"),
        ("idea", "Send an idea or project (anonymous)"),
        ("status", "Status of your submissions"),
        ("help", "How to use the bot"),
        ("about", "What Vebox does"),
        ("support", "Support directory"),
        ("lang", "Change language"),
        ("donate", "Support with Telegram Stars"),
    ],
    "tr": [
        ("start", "Başlat ve ana menü"),
        ("idea", "Fikir veya proje gönder (anonim)"),
        ("status", "Başvuruların durumu"),
        ("help", "Nasıl kullanılır"),
        ("about", "Vebox ne yapıyor"),
        ("support", "Destek listesi"),
        ("lang", "Dili değiştir"),
        ("donate", "Telegram Stars ile destek"),
    ],
    "es": [
        ("start", "Iniciar y menú principal"),
        ("idea", "Enviar una idea o proyecto (anónimo)"),
        ("status", "Estado de tus envíos"),
        ("help", "Cómo usar el bot"),
        ("about", "Qué hace Vebox"),
        ("support", "Lista de soporte"),
        ("lang", "Cambiar idioma"),
        ("donate", "Apoyar con Telegram Stars"),
    ],
}


def _commands_payload(lang: str) -> list[dict[str, str]]:
    return [{"command": c, "description": d} for c, d in COMMANDS.get(lang, COMMANDS["en"])]


async def configure_bot(bot_username: str | None = None) -> dict[str, Any]:
    """Push name / descriptions / commands for every language. Idempotent."""
    cfg = settings()
    tg = Telegram()
    report: dict[str, Any] = {"enabled": tg.enabled, "languages": {}, "short": "", "errors": []}

    if not tg.enabled:
        report["errors"].append("TELEGRAM_BOT_TOKEN is not set")
        return report

    # 1. default name + per-language names
    res = await tg.call("setMyName", {"name": NAME["en"][:64]})
    report["short"] = bool(res)
    for lang in LANGS:
        ok = await tg.call("setMyName", {"name": NAME[lang][:64], "language_code": lang})
        report["languages"].setdefault(lang, {})["name"] = bool(ok)

    # 2. short description ("above Start") + full description ("What can this bot do?")
    await tg.call("setMyShortDescription", {"short_description": SHORT_DESCRIPTION["en"][:120]})
    await tg.call("setMyDescription", {"description": DESCRIPTION["en"][:512]})
    for lang in LANGS:
        await tg.call(
            "setMyShortDescription",
            {"short_description": SHORT_DESCRIPTION[lang][:120], "language_code": lang},
        )
        ok = await tg.call(
            "setMyDescription",
            {"description": DESCRIPTION[lang][:512], "language_code": lang},
        )
        report["languages"][lang]["description"] = bool(ok)

    # 3. command menu — default scope + per language
    await tg.call("setMyCommands", {"commands": _commands_payload("en")})
    for lang in LANGS:
        ok = await tg.call(
            "setMyCommands",
            {"commands": _commands_payload(lang), "language_code": lang},
        )
        report["languages"][lang]["commands"] = bool(ok)

    # 4. readable summary for the admin panel / CI log
    me = await tg.call("getMe") or {}
    if isinstance(me, dict):
        report["username"] = me.get("username")
        report["bot_id"] = me.get("id")
        report["can_join_groups"] = me.get("can_join_groups")
        if bot_username and me.get("username") and me["username"].lower() != bot_username.lower():
            report["errors"].append(
                f"bot username is @{me['username']} but NEXT_PUBLIC_BOT_USERNAME says @{bot_username}"
            )

    cmds = await tg.call("getMyCommands") or []
    report["verified_commands"] = len(cmds) if isinstance(cmds, list) else 0
    log.info("bot configured: %s", report)
    return report


async def health() -> dict[str, Any]:
    """Light check used by /api/health and the GitHub Action."""
    tg = Telegram()
    if not tg.enabled:
        return {"ok": True, "bot": "disabled"}
    me = await tg.call("getMe") or {}
    return {
        "ok": bool(me),
        "username": (me or {}).get("username"),
        "commands": len(await tg.call("getMyCommands") or []),
    }
