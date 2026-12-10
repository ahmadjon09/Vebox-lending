"""Hugging Face Gradio Space entrypoint.

Gradio's server *is* FastAPI, so we mount the Vebox API directly on the same
app: every `/api/*`, `/admin*` and `/telegram/webhook` route is served first,
and a small status page is mounted at `/ui`. One process, port 7860, no Docker
(so it runs on the free `cpu-basic` hardware with a Gradio SDK).

Start:  python app.py            (or: uvicorn app:hf_app --host 0.0.0.0 --port 7860)
"""

from __future__ import annotations

import logging
import os
import time

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s :: %(message)s")

# ZeroGPU Spaces refuse to boot when no @spaces.GPU function is registered at
# startup ("No @spaces.GPU function detected during startup"). This bot/API is
# CPU-only, so register a placeholder and send the ZeroGPU startup report
# manually in __main__ — spaces must be imported before gradio/torch.
# (HF Gradio Spaces install their own spaces==0.52.1 alongside our
# requirements, which is why requirements.txt pins exactly that.)
try:
    import spaces

    @spaces.GPU(duration=1)
    def _zero_gpu_placeholder() -> str:
        """Never called. Exists so ZeroGPU detects a GPU function at boot."""
        return "ok"

except ImportError:  # local dev without `spaces` installed — no-op
    spaces = None  # type: ignore[assignment]

from vbox.api import app as api_app  # noqa: E402  (API first: routes take priority)
from vbox.runtime import server_port  # noqa: E402

try:
    import gradio as gr

    def _status() -> str:
        return (
            "## Vebox API\n\n"
            "- `GET /api/health` — database + uptime\n"
            "- `GET /api/v1/settings` — public site copy\n"
            "- `POST /api/v1/ideas` — anonymous project submission\n"
            "- `POST /telegram/webhook` — Telegram updates\n"
            "- `/admin` — content, ideas, bot replies, supports\n"
        )

    demo = gr.Interface(fn=_status, inputs=None, outputs=gr.Markdown(), title="Vebox API")
    # Hugging Face enables SSR by default. The SSR Node process can bind the
    # app's HTTP port before uvicorn; this status page doesn't need SSR.
    hf_app = gr.mount_gradio_app(api_app, demo, path="/ui", ssr_mode=False)
except Exception as exc:  # gradio optional for local runs
    logging.getLogger("vbox").warning("gradio not mounted: %s", exc)
    hf_app = api_app


def _port_is_free(port: int) -> bool:
    import socket

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            sock.bind(("0.0.0.0", port))
            return True
        except OSError:
            return False


if __name__ == "__main__":
    import uvicorn

    port = server_port()
    # ZeroGPU: send the startup report from here — gradio's launch() (which
    # normally sends it) is never called because Gradio is mounted on FastAPI
    # and uvicorn serves the app directly. Only on ZeroGPU (SPACES_ZERO_GPU),
    # where the device API actually exists.
    on_zerogpu = os.environ.get("SPACES_ZERO_GPU", "").strip().lower() in {"1", "true", "yes", "on"}
    _report = getattr(getattr(spaces, "zero", None), "startup", None) if (spaces and on_zerogpu) else None
    if callable(_report):
        try:
            _report()
        except Exception as exc:
            logging.getLogger("vbox").warning("spaces.zero.startup() failed: %s", exc)
    # A leftover (zombie) process can still hold the port on a restarted Space:
    # wait for it briefly, then fail loudly instead of hanging silently.
    for attempt in range(10):
        if _port_is_free(port):
            break
        logging.getLogger("vbox").warning("port %s busy (attempt %s/10), waiting", port, attempt + 1)
        time.sleep(1)
    uvicorn.run(hf_app, host="0.0.0.0", port=port, log_level="info", proxy_headers=True)
