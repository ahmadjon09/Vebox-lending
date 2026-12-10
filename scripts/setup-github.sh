#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Vebox — GitHub Actions sozlamalari (secret + variable)
#
#   ./scripts/setup-github.sh            # qiymatlarni so'rab yozadi
#   GH_REPO=user/repo ./scripts/setup-github.sh
#
# Talab: `gh auth login` qilingan bo'lishi (repo admin huquqi bilan).
# Qiymatlar hech qachon ekranga chiqmaydi va hech qayerga yozilmaydi —
# ular to'g'ridan-to'g'ri `gh secret set` / `gh variable set` orqali ketadi.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

command -v gh >/dev/null || { echo "gh CLI topilmadi: https://cli.github.com"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Avval 'gh auth login' qiling"; exit 1; }

REPO="${GH_REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
echo "Repo: ${REPO}"
echo

ask() { # ask <prompt> <default>
  local prompt="$1" default="${2:-}" value
  if [[ -n "${default}" ]]; then
    read -r -p "${prompt} [${default}]: " value
    printf '%s' "${value:-${default}}"
  else
    read -r -p "${prompt}: " value
    printf '%s' "${value}"
  fi
}

ask_secret() { # ask_secret <prompt> — input yashirin
  local value
  read -r -s -p "$1: " value; echo
  printf '%s' "${value}"
}

gen() { # 32+ belgili tasodifiy qiymat
  if command -v openssl >/dev/null; then openssl rand -hex 32; else
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'
  fi
}

echo "── Variables (maxfiy emas, Actions logida ko'rinadi) ──────────────────────"
HF_SPACE="$(ask 'HF Space ID (masalan your-name/vebox-api)')"
SPACE_URL="$(ask 'Space URL' "https://$(echo "${HF_SPACE}" | tr '[:upper:]_' '[:lower:]-').hf.space" | sed 's:/*$::')"

gh variable set HF_SPACE  --repo "${REPO}" --body "${HF_SPACE}"
gh variable set SPACE_URL --repo "${REPO}" --body "${SPACE_URL}"

echo
echo "── Secrets (shifrlangan, logda hech qachon ko'rinmaydi) ───────────────────"
HF_TOKEN="$(ask_secret 'Hugging Face token (write huquqi bilan, hf_...)')"
[[ -n "${HF_TOKEN}" ]] || { echo "HF_TOKEN bo'sh — to'xtatildi"; exit 1; }

echo "SECRET_KEY — Space'dagi SECRET_KEY bilan bir xil bo'lishi shart."
echo "  Space'da hali qo'yilmagan bo'lsa, Enter bosing: yangi qiymat yaratiladi."
SECRET_KEY="$(ask_secret 'SECRET_KEY (Enter = avtomatik yaratish)')"
GENERATED=0
if [[ -z "${SECRET_KEY}" ]]; then SECRET_KEY="$(gen)"; GENERATED=1; fi

gh secret set HF_TOKEN   --repo "${REPO}" --body "${HF_TOKEN}"
gh secret set SECRET_KEY --repo "${REPO}" --body "${SECRET_KEY}"

echo
echo "✔ Tayyor:"
gh secret list   --repo "${REPO}" || true
echo
gh variable list --repo "${REPO}" 2>/dev/null || gh api "repos/${REPO}/actions/variables" -q '.variables[] | "\(.name) = \(.value)"' || true

if [[ "${GENERATED}" == "1" ]]; then
  echo
  echo "⚠ SECRET_KEY yangi yaratildi. Hugging Face Space → Settings → Variables and"
  echo "  secrets bo'limiga AYNAN shu qiymatni qo'ying (bot-setup shu kalit bilan"
  echo "  chaqiriladi). Qiymat hozir hech qayerda saqlanmadi — uni hoziroq nusxalab"
  echo "  oling: ${SECRET_KEY}"
fi
