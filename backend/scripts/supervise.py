"""Tiny process supervisor for the Hugging Face Space.

Free Spaces can leave a "zombie" uvicorn behind (hung socket, port still bound,
process alive). This script health-checks the API every 60 s and restarts
uvicorn when it stops answering, so users never hit a dead port.

    python scripts/supervise.py

Env: PORT (7860), CHECK_INTERVAL_S (60), HEALTH_PATH (/api/health)
"""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from vbox.runtime import server_port  # noqa: E402

PORT = str(server_port())
INTERVAL = int(os.environ.get("CHECK_INTERVAL_S", "60"))
HEALTH = f"http://127.0.0.1:{PORT}{os.environ.get('HEALTH_PATH', '/api/health')}"


def spawn() -> subprocess.Popen:
    print(f"[supervisor] starting uvicorn on :{PORT}", flush=True)
    return subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app:hf_app", "--host", "0.0.0.0", "--port", PORT, "--proxy-headers"],
        cwd=ROOT,
    )


def healthy() -> bool:
    try:
        with urllib.request.urlopen(HEALTH, timeout=8) as res:
            return res.status == 200
    except (urllib.error.URLError, TimeoutError, OSError):
        return False


def main() -> None:
    proc = spawn()
    misses = 0
    while True:
        time.sleep(INTERVAL)
        if proc.poll() is not None:
            print(f"[supervisor] process exited ({proc.returncode}) — restarting", flush=True)
            proc = spawn()
            misses = 0
            continue
        if healthy():
            misses = 0
            continue
        misses += 1
        print(f"[supervisor] health check failed ({misses}/3)", flush=True)
        if misses >= 3:
            print("[supervisor] killing zombie and restarting", flush=True)
            proc.send_signal(signal.SIGKILL)
            proc.wait(timeout=10)
            proc = spawn()
            misses = 0


if __name__ == "__main__":
    main()
