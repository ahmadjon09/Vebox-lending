"""Runtime settings shared by the Space entrypoint and its supervisor."""

from __future__ import annotations

import os
from collections.abc import Mapping


def server_port(environ: Mapping[str, str] | None = None) -> int:
    """Return Gradio's public listener port, not the platform's generic PORT.

    Hugging Face Spaces may set ``PORT`` to an internal/reserved port (for
    example 7861). Gradio's public app port is configured with
    ``GRADIO_SERVER_PORT`` and defaults to 7860.
    """
    env = os.environ if environ is None else environ
    return int(env.get("GRADIO_SERVER_PORT", "7860"))
