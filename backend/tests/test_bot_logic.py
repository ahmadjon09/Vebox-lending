"""Bot rendering logic without aiogram/Telegram (pure functions + DB)."""

import asyncio
import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

TMP = tempfile.mkdtemp()
os.environ.setdefault("DATABASE_URL", f"sqlite+aiosqlite:///{TMP}/bot.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

from vbox import bot, services  # noqa: E402
from vbox.db import db, seed  # noqa: E402


def test_support_pagination_renders_usernames():
    async def run():
        await db.connect()
        await seed()
        text, keyboard = await bot.render_support("uz", 1)
        assert "Supportlar" in text
        assert "@wxkow" in text
        assert len(keyboard) >= 1
        text2, kb2 = await bot.render_support("ru", 2)
        assert "2/" in text2
        assert any(btn["callback_data"].startswith("support:") for row in kb2 for btn in row)
        await db.dispose()

    asyncio.run(run())


def test_main_menu_is_inline_and_translated():
    for lang in ("uz", "ru", "en", "tr", "es"):
        menu = bot.main_menu(lang)
        flat = [btn for row in menu for btn in row]
        assert any(btn["callback_data"] == "idea:new" for btn in flat)
        assert any(btn["callback_data"].startswith("lang:") for btn in flat)
        assert any(btn.get("url") for btn in flat)


def test_lang_keyboard_covers_five_locales():
    codes = [btn["callback_data"] for row in bot.lang_keyboard() for btn in row]
    assert codes == [f"lang:set:{c}" for c in ("uz", "ru", "en", "tr", "es")]
