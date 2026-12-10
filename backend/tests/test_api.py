"""End-to-end API tests: SQLite, no network, no Telegram."""

import os
import sys
import tempfile
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

TMP = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{TMP}/test.db"
os.environ["ADMIN_USER"] = "admin"
os.environ["ADMIN_PASSWORD"] = "secret-pass"
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["TELEGRAM_BOT_TOKEN"] = ""
os.environ["CORS_ORIGINS"] = "http://testserver"

from app import api_app  # noqa: E402
from vbox import i18n  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(api_app) as c:
        yield c


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["db_ms"] >= 0


def test_public_settings_and_supports(client):
    s = client.get("/api/v1/settings").json()
    assert s["ok"] and "site.hero_title" in s["settings"]
    assert not any(k.startswith("bot.") for k in s["settings"])
    sup = client.get("/api/v1/supports").json()
    assert sup["ok"] and len(sup["items"]) >= 5
    assert {"username", "name", "online"} <= set(sup["items"][0])


def test_idea_validation_and_create(client):
    bad = client.post("/api/v1/ideas", json={"idea": "short"})
    assert bad.status_code == 422
    honeypot = client.post("/api/v1/ideas", json={"idea": "x" * 40, "website": "spam"})
    assert honeypot.json()["ticket"] == "HONEY"
    ok = client.post(
        "/api/v1/ideas",
        json={"idea": "Menga onlayn do'kon kerak, to'lov Click orqali bo'lsin", "name": "Ali", "locale": "uz"},
    )
    assert ok.status_code == 200
    assert len(ok.json()["ticket"]) == 8


def test_security_headers(client):
    res = client.get("/api/health")
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert "X-Request-Id" in res.headers
    assert "no-store" in res.headers["Cache-Control"]


def test_admin_login_flow_and_reply(client):
    page = client.get("/admin")
    assert page.status_code == 200 and "Admin kirish" in page.text

    bad = client.post("/admin/login", data={"username": "admin", "password": "nope"}, follow_redirects=False)
    assert bad.status_code == 303 and "error=" in bad.headers["location"]

    ok = client.post("/admin/login", data={"username": "admin", "password": "secret-pass"}, follow_redirects=False)
    assert ok.status_code == 303
    assert client.cookies.get("vbox_admin")

    dash = client.get("/admin")
    assert dash.status_code == 200 and "Boshqaruv" in dash.text

    settings_page = client.get("/admin/settings")
    assert "site.hero_title" in settings_page.text
    csrf = settings_page.text.split('name="csrf" value="')[1].split('"')[0]
    saved = client.post(
        "/admin/settings",
        data={"csrf": csrf, "site.hero_title": "Yangi sarlavha", "site.contact_phone": "+998 90 000 00 00"},
        follow_redirects=False,
    )
    assert saved.status_code == 303
    assert client.get("/api/v1/settings").json()["settings"]["site.hero_title"] == "Yangi sarlavha"

    forged = client.post("/admin/settings", data={"csrf": "bogus", "site.brand": "hack"}, follow_redirects=False)
    assert forged.status_code == 303 and "error" in forged.headers["location"]
    assert client.get("/api/v1/settings").json()["settings"]["site.brand"] == "Vebox"

    ideas_page = client.get("/admin/ideas").text
    csrf = ideas_page.split('name="csrf" value="')[1].split('"')[0]
    idea_id = ideas_page.split('action="/admin/ideas/')[1].split('/')[0]
    replied = client.post(
        f"/admin/ideas/{idea_id}/reply",
        data={"csrf": csrf, "reply": "Rahmat, ertaga bog'lanamiz", "status": "answered"},
        follow_redirects=False,
    )
    assert replied.status_code == 303
    feed = client.get("/api/v1/ideas/feed").json()["items"]
    assert feed and feed[0]["reply"].startswith("Rahmat")


def test_admin_supports_crud(client):
    page = client.get("/admin/supports")
    csrf = page.text.split('name="csrf" value="')[1].split('"')[0]
    add = client.post(
        "/admin/supports",
        data={"csrf": csrf, "username": "testsupport", "name": "Test Support", "role": "QA"},
        follow_redirects=False,
    )
    assert add.status_code == 303
    names = [s["username"] for s in client.get("/api/v1/supports").json()["items"]]
    assert "testsupport" in names


def test_rate_limit_ideas(client):
    codes = []
    for _ in range(9):
        res = client.post("/api/v1/ideas", json={"idea": f"Rate limit {uuid.uuid4()} " + "x" * 20})
        codes.append(res.status_code)
    assert 429 in codes


def test_admin_requires_auth_after_logout(client):
    client.post("/admin/logout", follow_redirects=False)
    assert "Admin kirish" in client.get("/admin").text


def test_i18n_detection_and_strings():
    assert i18n.detect("ru") == "ru"
    assert i18n.detect("uz-UZ") == "uz"
    assert i18n.detect(None, "Привет, нужен сайт") == "ru"
    assert i18n.detect(None, "Merhaba, bir site istiyorum") == "tr"
    assert i18n.detect(None, "Hola, necesito una página") == "es"
    assert i18n.detect(None, "hello there") == "en"
    for lang in i18n.LANGS:
        for key in ("start", "help", "about", "support_header", "idea_saved", "donate"):
            assert i18n.t(lang, key, total=1, page=1, pages=1, ticket="ABC", site="s", phone="p")
