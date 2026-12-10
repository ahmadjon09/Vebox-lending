# GitHub Actions — secret va variable'lar

Deploy workflow: `.github/workflows/deploy-backend.yml`. U `main`ga `backend/**`
o'zgarganda ishga tushadi va `backend/`ni HF Space'ga force-push qiladi.

## 1. Repo sozlamalari (GitHub → Settings)

**Settings → Secrets and variables → Actions**

### Secrets (shifrlangan, logda ko'rinmaydi)

| Nomi | Qiymat | Qayerdan |
| --- | --- | --- |
| `HF_TOKEN` | `hf_...` — Hugging Face token, **write** huquqi bilan | huggingface.co → Settings → Access Tokens → *New token* → **Write** |
| `SECRET_KEY` | 32+ tasodifiy belgi | Space'dagi `SECRET_KEY` bilan **bir xil** bo'lishi shart |

### Variables (maxfiy emas)

| Nomi | Qiymat | Misol |
| --- | --- | --- |
| `HF_SPACE` | Space ID | `your-name/vebox-api` |
| `SPACE_URL` | Space manzili | `https://your-name-vebox-api.hf.space` |

> `SECRET_KEY` nima uchun kerak? Workflow deploydan keyin
> `POST /api/v1/bot/setup`ni chaqiradi — bu endpoint `{"secret": SECRET_KEY}`
> bilan himoyalangan. Shuning uchun repo secret'i va Space secret'i **aynan bir
> xil** bo'lishi kerak.

## 2. Tez yo'l (CLI)

```bash
# gh auth login qilingan bo'lishi kerak
./scripts/setup-github.sh
```

Skript qiymatlarni so'raydi, `HF_SPACE` / `SPACE_URL` variable'larini va
`HF_TOKEN` / `SECRET_KEY` secret'larini yozadi. `SECRET_KEY` bo'sh qoldirilsa —
yangi tasodifiy qiymat yaratiladi va ekranga chiqariladi (uni Space'ga ham
qo'yish kerak).

Qo'lda ham mumkin:

```bash
gh variable set HF_SPACE  --body "your-name/vebox-api"
gh variable set SPACE_URL --body "https://your-name-vebox-api.hf.space"
gh secret set HF_TOKEN    # so'raganda tokenni yopishtirasiz
gh secret set SECRET_KEY
```

## 3. Space tomonidagi secret'lar (Actions emas!)

Hugging Face → Space → **Settings → Variables and secrets**. Bularsiz API
ishlaydi, lekin bot va baza ulanmaydi:

| Nomi | Qiymat |
| --- | --- |
| `DATABASE_URL` | Neon: `postgresql://user:pass@ep-…neon.tech/vebox?sslmode=require` |
| `TELEGRAM_BOT_TOKEN` | BotFather tokeni |
| `ADMIN_CHAT_IDS` | `123456789` (vergul bilan bir nechta) |
| `ADMIN_USER` / `ADMIN_PASSWORD` | admin panel login/parol |
| `SECRET_KEY` | Actions secret'i bilan bir xil |
| `WEBHOOK_SECRET` | tasodifiy; Telegram har update'da qaytaradi |
| `PUBLIC_BASE_URL` | `https://your-name-vebox-api.hf.space` |
| `SITE_URL` | `https://vebox.uz` |
| `CORS_ORIGINS` | `https://vebox.uz,https://www.vebox.uz` |
| `BOT_USERNAME` | `Veboxuzbot` |

## 4. Deploy

- **Avtomatik:** `main`ga `backend/**` tegib push qilinsa.
- **Qo'lda:** Actions → *Deploy backend → Hugging Face Space* → **Run workflow**.
- **Faollashtirish:** repo → Settings → Actions → General → *Allow all actions*.

Workflow tartibi: konfiguratsiya tekshiruvi → `pytest` → `backend/` nusxasini
tayyorlash → Space'ga force-push → `/api/health` kutiladi → `bot/setup`
chaqiriladi (bot nomi, bio va 5 tildagi komandalar o'zi yangilanadi).

## 5. Muammolarni tashxislash

| Belgi | Sabab |
| --- | --- |
| `Repository variable HF_SPACE is not set` | 1-bo'limdagi variable qo'yilmagan |
| `Repository secret HF_TOKEN is not set` | token secret sifatida qo'yilmagan |
| `git push` da 401/403 | token **read** huquqida yoki Space ID xato |
| Health 10 daqiqada javob bermadi | Space uxlab qolgan / build sekin — deploy o'zi o'tgan, Space'ni ochib ko'ring |
| `bot setup did not run` | Space'da `TELEGRAM_BOT_TOKEN` yo'q yoki `SECRET_KEY` mos emas |
| Run darhol `failure`: *"recent account payments have failed or your spending limit…"* | GitHub Billing muammosi — Actions umuman ishga tushmaydi; **Billing & plans**ni tuzatish kerak |
