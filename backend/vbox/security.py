"""Auth primitives: signed session cookies, password hashing, CSRF tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any

from .config import settings

COOKIE_NAME = "vbox_admin"
CSRF_COOKIE = "vbox_csrf"
_PBKDF2_ROUNDS = 240_000


# ── passwords ────────────────────────────────────────────────────────────────
def hash_password(password: str, *, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(8)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), _PBKDF2_ROUNDS)
    return f"pbkdf2${_PBKDF2_ROUNDS}${salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, rounds, salt, digest = stored.split("$", 3)
    except ValueError:
        return False
    if scheme != "pbkdf2":
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), int(rounds))
    return hmac.compare_digest(dk.hex(), digest)


def check_admin_credentials(username: str, password: str) -> bool:
    cfg = settings()
    if not hmac.compare_digest(username.strip().lower(), cfg.admin_user.lower()):
        return False
    if not cfg.admin_password:
        # No password configured: only allow in local/dev mode.
        return not cfg.is_production
    if cfg.admin_password.startswith("pbkdf2$"):
        return verify_password(password, cfg.admin_password)
    return hmac.compare_digest(password, cfg.admin_password)


# ── signed tokens (session + CSRF) ───────────────────────────────────────────
def _sign(payload: bytes) -> str:
    return hmac.new(settings().secret_key.encode(), payload, hashlib.sha256).hexdigest()


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _unb64(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def make_session(username: str) -> str:
    cfg = settings()
    payload = json.dumps(
        {"u": username, "exp": int(time.time()) + cfg.session_ttl_s, "n": secrets.token_hex(6)},
        separators=(",", ":"),
    ).encode()
    return f"{_b64(payload)}.{_sign(payload)}"


def read_session(token: str | None) -> dict[str, Any] | None:
    if not token or "." not in token:
        return None
    raw, sig = token.rsplit(".", 1)
    try:
        payload = _unb64(raw)
    except Exception:
        return None
    if not hmac.compare_digest(sig, _sign(payload)):
        return None
    try:
        data = json.loads(payload)
    except Exception:
        return None
    if int(data.get("exp", 0)) < int(time.time()):
        return None
    return data


def make_csrf(session: str) -> str:
    return hmac.new(settings().secret_key.encode(), f"csrf:{session}".encode(), hashlib.sha256).hexdigest()[:32]


def check_csrf(session: str | None, csrf: str | None) -> bool:
    if not session or not csrf:
        return False
    return hmac.compare_digest(make_csrf(session), csrf)


def hash_ip(ip: str) -> str:
    """Never store raw IPs: daily-salted, truncated hash."""
    day = time.strftime("%Y-%m-%d", time.gmtime())
    return hashlib.sha256(f"{ip}:{day}:{settings().secret_key[:8]}".encode()).hexdigest()[:24]
