"""Hardened Telegram Bot API client (async httpx, retries, HTML escaping)."""

from __future__ import annotations

import asyncio
import html
import logging
from typing import Any

import httpx

from .config import settings

log = logging.getLogger("vbox.telegram")

API = "https://api.telegram.org"


class Telegram:
    def __init__(self, token: str | None = None) -> None:
        self.token = token if token is not None else settings().bot_token
        self._client: httpx.AsyncClient | None = None

    @property
    def enabled(self) -> bool:
        return bool(self.token)

    async def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(
                base_url=f"{API}/bot{self.token}",
                timeout=httpx.Timeout(12.0, connect=5.0),
                limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
            )
        return self._client

    async def close(self) -> None:
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    async def call(self, method: str, payload: dict[str, Any] | None = None, retries: int = 2) -> dict[str, Any] | None:
        if not self.enabled:
            log.debug("telegram disabled, skipping %s", method)
            return None
        cli = await self.client()
        body = payload or {}
        for attempt in range(retries + 1):
            try:
                res = await cli.post(f"/{method}", json=body)
                data = res.json()
                if res.status_code == 429:
                    retry_after = int(data.get("parameters", {}).get("retry_after", 2))
                    await asyncio.sleep(min(retry_after, 6))
                    continue
                if not data.get("ok"):
                    log.warning("telegram %s failed: %s", method, data.get("description"))
                    return None
                return data.get("result")
            except Exception as exc:  # network hiccup — retry with backoff
                log.warning("telegram %s error (attempt %s): %s", method, attempt + 1, exc)
                await asyncio.sleep(0.6 * (attempt + 1))
        return None

    # ── convenience wrappers ─────────────────────────────────────────────────
    async def send_message(
        self,
        chat_id: int,
        text: str,
        *,
        buttons: list[list[dict[str, Any]]] | None = None,
        preview: bool = False,
    ) -> dict[str, Any] | None:
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "text": text[:4096],
            "parse_mode": "HTML",
            "disable_web_page_preview": not preview,
        }
        if buttons:
            payload["reply_markup"] = {"inline_keyboard": buttons}
        return await self.call("sendMessage", payload)

    async def edit_message(
        self,
        chat_id: int,
        message_id: int,
        text: str,
        *,
        buttons: list[list[dict[str, Any]]] | None = None,
    ) -> None:
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "message_id": message_id,
            "text": text[:4096],
            "parse_mode": "HTML",
        }
        if buttons:
            payload["reply_markup"] = {"inline_keyboard": buttons}
        await self.call("editMessageText", payload)

    async def answer_callback(self, callback_id: str, text: str = "") -> None:
        await self.call("answerCallbackQuery", {"callback_query_id": callback_id, "text": text[:200]})

    async def set_webhook(self, url: str, secret: str) -> bool:
        result = await self.call(
            "setWebhook",
            {
                "url": url,
                "secret_token": secret or None,
                "allowed_updates": ["message", "callback_query", "pre_checkout_query"],
                "drop_pending_updates": False,
            },
            retries=1,
        )
        return bool(result)

    async def send_invoice(self, chat_id: int, title: str, description: str, payload: str, stars: int) -> None:
        await self.call(
            "sendInvoice",
            {
                "chat_id": chat_id,
                "title": title[:32],
                "description": description[:255],
                "payload": payload,
                "currency": "XTR",  # Telegram Stars
                "prices": [{"label": title[:32], "amount": int(stars)}],
            },
        )

    async def notify_admins(self, text: str, buttons: list[list[dict[str, Any]]] | None = None) -> None:
        for chat_id in settings().admin_chat_ids:
            await self.send_message(chat_id, text, buttons=buttons)


def esc(text: str | None) -> str:
    """Escape user content before putting it into parse_mode=HTML messages."""
    return html.escape(text or "", quote=False)


tg = Telegram()
