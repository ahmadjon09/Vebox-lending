#!/usr/bin/env bash
# Push the Vebox backend to a Hugging Face Gradio Space (free cpu-basic).
#
#   HF_TOKEN=hf_xxx ./scripts/deploy-hf-space.sh <hf-username>/<space-name>
#
# The Space must already exist: huggingface.co/new-space → SDK "Gradio",
# hardware "CPU basic (free)". Then add the secrets listed in backend/README.md.
set -euo pipefail

REPO="${1:-}"
if [[ -z "${REPO}" ]]; then
  echo "usage: HF_TOKEN=... $0 <hf-username>/<space-name>" >&2
  exit 1
fi
if [[ -z "${HF_TOKEN:-}" ]]; then
  echo "HF_TOKEN is not set (create one at https://huggingface.co/settings/tokens with write access)" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "→ staging backend/"
cp -r "$ROOT/backend/." "$WORK/"
rm -rf "$WORK/.venv" "$WORK/__pycache__" "$WORK/vbox/__pycache__" "$WORK/tests" "$WORK/dev.db"

cd "$WORK"
git init -q -b main
git add -A
git -c user.email="deploy@vebox.uz" -c user.name="Vebox deploy" commit -qm "deploy: $(date -u +%FT%TZ)"

git remote add space "https://user:${HF_TOKEN}@huggingface.co/spaces/${REPO}"
echo "→ pushing to https://huggingface.co/spaces/${REPO}"
git push -q --force space main

echo "✓ pushed. Build logs: https://huggingface.co/spaces/${REPO}/logs"
BASE="https://$(echo "$REPO" | tr '[:upper:]_' '[:lower:]-').hf.space"
echo "  URL will be: ${BASE}"
echo
echo "Next:"
echo "  1. Add Space secrets (DATABASE_URL, TELEGRAM_BOT_TOKEN, ADMIN_CHAT_IDS,"
echo "     ADMIN_USER, ADMIN_PASSWORD, SECRET_KEY, WEBHOOK_SECRET, PUBLIC_BASE_URL)."
echo "  2. Set BACKEND_URL in Cloudflare Pages to the .hf.space URL."
echo "  3. The bot configures itself on boot (name, bio, description, / commands"
echo "     in uz/ru/en/tr/es). Verify:"
echo "       curl -X POST ${BASE}/api/v1/bot/setup -H 'Content-Type: application/json' -d '{\"secret\":\"<SECRET_KEY>\"}'"
