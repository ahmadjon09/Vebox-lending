"""Bot auto-setup payloads (no network): names, bios, descriptions, commands."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from vbox import bot_setup  # noqa: E402
from vbox.i18n import LANGS  # noqa: E402

TG_LIMITS = {"name": 64, "about": 120, "description": 512, "commands": 100}


def test_every_language_is_covered():
    assert set(bot_setup.NAME) == set(LANGS)
    assert set(bot_setup.SHORT_DESCRIPTION) == set(LANGS)
    assert set(bot_setup.DESCRIPTION) == set(LANGS)
    assert set(bot_setup.COMMANDS) == set(LANGS)


def test_telegram_limits_are_respected():
    for lang in LANGS:
        assert 0 < len(bot_setup.NAME[lang]) <= TG_LIMITS["name"]
        assert 0 < len(bot_setup.SHORT_DESCRIPTION[lang]) <= TG_LIMITS["about"]
        assert 0 < len(bot_setup.DESCRIPTION[lang]) <= TG_LIMITS["description"]
        assert len(bot_setup.COMMANDS[lang]) <= TG_LIMITS["commands"]


def test_commands_are_valid_bot_api_syntax():
    for lang in LANGS:
        cmds = bot_setup._commands_payload(lang)
        names = [c["command"] for c in cmds]
        assert names == [c[0] for c in bot_setup.COMMANDS[lang]]
        assert len(set(names)) == len(names)
        for c in cmds:
            # lowercase, no leading slash, only a-z0-9_
            assert c["command"].islower() and c["command"].isidentifier()
            assert 1 <= len(c["description"]) <= 256
        assert {"start", "help", "about", "support", "idea", "status", "lang", "donate"} <= set(names)


def test_bot_usernames_are_consistent():
    from vbox.config import settings

    assert settings().bot_username.lower() == "veboxuzbot"
