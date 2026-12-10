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


# ── Postgres parameter binding (startup crash #2) ──────────────────────────────
# The seed INSERT crashed with: "invalid input for query argument $4: 'is_online'
# (a boolean is required (got type str))" — asyncpg's prepare/fetch were given
# the raw dict, and fetch(*dict) unpacks the parameter *names* as values.
# These tests exercise the Postgres code path (is_sqlite=False) with a fake
# engine and assert that the bound argument is a positional tuple of values.

import asyncio  # noqa: E402

import vbox.db as vboxdb  # noqa: E402


class _FakeResult:
    def __init__(self, rows=(), keys=("id",)):
        self._rows = list(rows)
        self._keys = list(keys)
        self.lastrowid = None
        self.rowcount = len(self._rows)

    def keys(self):
        return self._keys

    def fetchall(self):
        return self._rows

    def fetchone(self):
        return self._rows[0] if self._rows else None


class _RecordingConn:
    def __init__(self, engine, rows=(), keys=("id",)):
        self._engine = engine
        self._result = _FakeResult(rows, keys)

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    async def exec_driver_sql(self, query, bound):
        self._engine.calls.append((query, bound))
        return self._result


class _FakeEngine:
    """Mimics the async engine's connect()/begin() context managers."""

    def __init__(self, rows=(), keys=("id",)):
        self.calls = []
        self._rows = rows
        self._keys = keys

    def connect(self):
        return _RecordingConn(self, self._rows, self._keys)

    def begin(self):
        return _RecordingConn(self, self._rows, self._keys)


@pytest.fixture
def postgres_db(monkeypatch):
    fake = _FakeEngine(rows=[(7,)], keys=["id"])
    monkeypatch.setattr(vboxdb.db, "_engine", fake)
    monkeypatch.setattr(vboxdb.db, "is_sqlite", False)
    return fake


def test_execute_binds_positional_values_not_dict_keys(postgres_db):
    async def run():
        await vboxdb.db.execute(
            "INSERT INTO supports (username, name, role, is_online, sort) VALUES (?, ?, ?, ?, ?)",
            username="wxkow",
            name="Vebox",
            role="Founder",
            is_online=True,
            sort=1,
        )

    asyncio.run(run())
    query, bound = postgres_db.calls[0]
    assert query == "INSERT INTO supports (username, name, role, is_online, sort) VALUES ($1, $2, $3, $4, $5)"
    assert bound == ("wxkow", "Vebox", "Founder", True, 1)
    # asyncpg does bind(*bound) — keys must never appear as values.
    assert "is_online" not in bound


def test_fetch_all_binds_positional_values(postgres_db):
    async def run():
        await vboxdb.db.fetch_all("SELECT * FROM ideas WHERE user_id = ?", user_id=123)

    asyncio.run(run())
    query, bound = postgres_db.calls[0]
    assert query == "SELECT * FROM ideas WHERE user_id = $1"
    assert bound == (123,)


def test_insert_returning_id_binds_positional_values(postgres_db):
    async def run():
        return await vboxdb.db.insert_returning_id(
            "INSERT INTO ideas (ticket, user_id) VALUES (?, ?)", ticket="VBOX-1", user_id=42
        )

    new_id = asyncio.run(run())
    query, bound = postgres_db.calls[0]
    assert "RETURNING id" in query
    assert bound == ("VBOX-1", 42)
    assert new_id == 7
