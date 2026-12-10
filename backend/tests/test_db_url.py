"""DATABASE_URL normalization: Neon libpq params must never reach asyncpg.

Regression test for the startup crash:
    TypeError: connect() got an unexpected keyword argument 'channel_binding'
Neon connection strings end in `?sslmode=require&channel_binding=require`;
SQLAlchemy's asyncpg dialect passes every query parameter to
`asyncpg.connect()` as a kwarg, and asyncpg has no `channel_binding`.
"""

import inspect
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from vbox.db import _normalize_url  # noqa: E402

NEON_URL = (
    "postgresql://neondb_owner:secretpass@ep-xxxxx-123.eu-central-1.aws.neon.tech"
    "/neondb?sslmode=require&channel_binding=require"
)


def test_neon_url_drops_channel_binding_keeps_ssl():
    dsn, is_sqlite = _normalize_url(NEON_URL)
    assert not is_sqlite
    assert dsn.startswith("postgresql+asyncpg://")
    assert "channel_binding" not in dsn
    assert "sslmode" not in dsn
    assert "ssl=require" in dsn


def test_postgres_scheme_and_prefer():
    dsn, _ = _normalize_url("postgres://u:p@host/db?sslmode=prefer&channel_binding=prefer")
    assert dsn == "postgresql+asyncpg://u:p@host/db?ssl=prefer"


def test_all_sslmode_values_map_to_ssl():
    for mode in ("disable", "allow", "prefer", "require", "verify-ca", "verify-full"):
        dsn, _ = _normalize_url(f"postgresql://u:p@host/db?sslmode={mode}")
        assert f"ssl={mode}" in dsn, mode
        assert "sslmode" not in dsn


def test_explicit_ssl_wins_over_sslmode():
    dsn, _ = _normalize_url("postgresql://u:p@host/db?sslmode=require&ssl=disable")
    assert "ssl=disable" in dsn
    assert "ssl=require" not in dsn


def test_password_looking_like_a_param_survives():
    # The old string-replace would corrupt this password.
    dsn, _ = _normalize_url("postgresql://u:sslmode=require@host/db?sslmode=require&channel_binding=require")
    assert "u:sslmode=require@host" in dsn
    assert dsn.endswith("?ssl=require")


def test_sqlite_and_empty_passthrough():
    assert _normalize_url("sqlite+aiosqlite:///./dev.db") == ("sqlite+aiosqlite:///./dev.db", True)
    assert _normalize_url("") == ("", True)


def test_no_query_stays_query_free():
    dsn, _ = _normalize_url("postgresql://u:p@host/db")
    assert dsn == "postgresql+asyncpg://u:p@host/db"


def test_every_query_param_is_a_valid_asyncpg_kwarg():
    """The check that would have caught the bug: run SQLAlchemy's asyncpg
    dialect over the normalized DSN and verify every resulting kwarg is in
    asyncpg.connect's own signature."""
    asyncpg = pytest.importorskip("asyncpg")
    from sqlalchemy.dialects.postgresql.asyncpg import PGDialect_asyncpg
    from sqlalchemy.engine import make_url

    dsn, _ = _normalize_url(NEON_URL)
    _, kwargs = PGDialect_asyncpg().create_connect_args(make_url(dsn))
    accepted = inspect.signature(asyncpg.connect).parameters
    unknown = [k for k in kwargs if k not in accepted]
    assert unknown == []
