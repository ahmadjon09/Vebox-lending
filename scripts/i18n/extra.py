# -*- coding: utf-8 -*-
"""Adds the new marketing / product copy to messages/{uz,ru,en}.json."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

T = {
 "nav.pricing": ("Narxlar", "Цены", "Pricing"),
 "nav.platform": ("Platforma", "Платформа", "Platform"),
 "nav.bot": ("Bot", "Бот", "Bot"),
 "nav.start": ("Bepul boshlash", "Начать бесплатно", "Start free"),

 "hero.badge": ("Vebox · AI va bot davri uchun", "Vebox · для эпохи AI и ботов", "Vebox · built for the AI era"),
 "hero.title": ("Sayt, bot va AI — g'oyadan ishga tushirishgacha", "Сайт, бот и AI — от идеи до запуска", "Site, bot and AI — from idea to launch"),
 "hero.lead": ("Vebox g'oyangizni o'lchovli mahsulotga aylantiradi. Oddiy landing va Telegram bot — bepul. Katta tizim — aniq narx va muddat bilan.", "Vebox превращает идею в измеримый продукт. Простой лендинг и Telegram-бот — бесплатно. Большая система — с точной ценой и сроком.", "Vebox turns your idea into a measurable product. A simple landing page and a Telegram bot are free. Bigger systems come with a fixed scope and price."),
 "hero.ctaPrimary": ("Bepul boshlash", "Начать бесплатно", "Start free"),
 "hero.ctaSecondary": ("Narxlar va shartlar", "Цены и условия", "Pricing and terms"),
 "hero.freePill": ("Landing + bot bepul", "Лендинг + бот бесплатно", "Landing + bot free"),
 "hero.aiPill": ("AI agentlar uchun tayyor", "Готово для AI-агентов", "AI-agent ready"),

 "home.freeTitle": ("Nima bepul, nima pullik", "Что бесплатно, что платно", "What is free, what is paid"),
 "home.freeLead": ("Ochiq aytamiz: oddiy sayt va botni biz o'z hostingimizda bepul ishga tushiramiz. Faqat katta loyihalarda server va ishlab chiqish pullik.", "Говорим прямо: простой сайт и бота мы бесплатно запускаем на своём хостинге. Платно — только сервер и разработка больших проектов.", "Straight talk: we host a simple site and bot for free on our own infra. You only pay for servers and real engineering on big projects."),
 "home.freeCta": ("Barcha shartlar", "Все условия", "See all terms"),
 "free.tag": ("Bepul", "Бесплатно", "Free"),
 "free.tagPaid": ("Pullik", "Платно", "Paid"),
 "free.tagQuote": ("Kelishuv bo'yicha", "По договорённости", "By quote"),
 "free.landing.title": ("Landing sahifa", "Лендинг", "Landing page"),
 "free.landing.note": ("1 sahifa, 3 til, SEO, Telegram forma. Domen — vebox.uz subdomeni yoki o'zingizniki.", "1 страница, 3 языка, SEO, Telegram-форма. Домен — поддомен vebox.uz или ваш.", "One page, 3 languages, SEO, Telegram form. Domain: a vebox.uz subdomain or your own."),
 "free.bot.title": ("Telegram bot", "Telegram-бот", "Telegram bot"),
 "free.bot.note": ("G'oya qabul qiladi, admin panel bilan bog'lanadi, 5 tilda gapiradi.", "Принимает идеи, связан с админ-панелью, говорит на 5 языках.", "Takes ideas, talks to the admin panel, speaks 5 languages."),
 "free.hosting.title": ("Hosting va domen", "Хостинг и домен", "Hosting and domain"),
 "free.hosting.note": ("Workersiz statik hosting, CDN kesh, avtomatik HTTPS. Domenni ulash bepul.", "Статический хостинг без воркеров, CDN-кеш, авто-HTTPS. Подключение домена бесплатно.", "Worker-less static hosting, CDN cache, automatic HTTPS. Domain hookup is free."),
 "free.server.title": ("Server, baza, worker", "Сервер, база, воркер", "Server, database, worker"),
 "free.server.note": ("Neon Postgres, Python runtime, webhook, cron va rate limit — bu qism sizning hisobingizda.", "Neon Postgres, Python-рантайм, вебхук, cron и rate limit — эта часть на вашем счёте.", "Neon Postgres, Python runtime, webhook, cron and rate limits — billed to your account."),
 "free.product.title": ("Katta mahsulot", "Большой продукт", "Full product"),
 "free.product.note": ("SaaS, dashboard, to'lovlar, AI yordamchi, multi-tenant. Baho — vazifa hajmidan.", "SaaS, дашборд, платежи, AI-ассистент, multi-tenant. Цена — от объёма задачи.", "SaaS, dashboards, payments, AI assistant, multi-tenancy. Price follows scope."),

 "home.aiTitle": ("AI agentlar va botlar uchun tayyor", "Готово для AI-агентов и ботов", "Ready for AI agents and bots"),
 "home.aiLead": ("Sayt mashina o'qiydigan tarzda qurilgan: llms.txt, toza semantika, JSON-LD, sitemap va barqaror HTML. ChatGPT, Perplexity va qidiruv botlari sizni tez topadi.", "Сайт построен машиночитаемо: llms.txt, чистая семантика, JSON-LD, sitemap и стабильный HTML. ChatGPT, Perplexity и поисковые боты находят вас быстрее.", "The site is built to be machine-readable: llms.txt, clean semantics, JSON-LD, sitemap and stable HTML. ChatGPT, Perplexity and crawlers find you faster."),
 "home.aiPoints": (["llms.txt va llms-full.txt", "Har sahifada JSON-LD va canonical", "hreflang 3 til uchun", "Statik HTML — botlar uchun tez"], ["llms.txt и llms-full.txt", "JSON-LD и canonical на каждой странице", "hreflang для 3 языков", "Статический HTML — быстро для ботов"], ["llms.txt and llms-full.txt", "JSON-LD + canonical on every page", "hreflang for 3 languages", "Static HTML — fast for crawlers"]),
 "home.aiCta": ("Nima uchun shunday qurilgan", "Почему так сделано", "Why it is built this way"),
 "home.botTitle": ("G'oyani botdan aytish osonroq", "Идею проще сказать боту", "Telling the bot is easier"),
 "home.botLead": ("Bot anonim ishlaydi: ism shart emas. G'oyangiz admin panelga tushadi, javob shu botga qaytadi. Tilni o'zi aniqlaydi, /help /about /support bor.", "Бот работает анонимно: имя не нужно. Идея попадает в админ-панель, ответ возвращается в этот же бот. Язык определяется сам, есть /help /about /support.", "The bot is anonymous: no name needed. Your idea lands in the admin panel and the answer comes back to the same bot. It detects your language and has /help /about /support."),
 "home.botCta": ("Botni ochish", "Открыть бота", "Open the bot"),

 "meta.pricing.title": ("Narxlar — bepul landing, bot va hosting | Vebox", "Цены — бесплатный лендинг, бот и хостинг | Vebox", "Pricing — free landing, bot and hosting | Vebox"),
 "meta.pricing.description": ("Vebox narxlari ochiq: oddiy landing sahifa, Telegram bot va statik hosting bepul. Server, baza va katta mahsulot — kelishuv bo'yicha, to'lov Telegram Stars orqali ham.", "Цены Vebox открыты: простой лендинг, Telegram-бот и статический хостинг бесплатны. Сервер, база и большой продукт — по договорённости, оплата в том числе Telegram Stars.", "Vebox pricing is public: a simple landing page, Telegram bot and static hosting are free. Servers, databases and full products are quoted — payable with Telegram Stars."),
 "meta.platform.title": ("Platforma — server, baza va kesh arxitekturasi | Vebox", "Платформа — сервер, база и кеш архитектура | Vebox", "Platform — server, database and cache architecture | Vebox"),
 "meta.platform.description": ("Vebox platformasi: statik sayt CDN da, API Hugging Face Gradio Space da, baza Neon Postgres. Workersiz ishlaydi, kesh va rate limit bilan barqaror.", "Платформа Vebox: статический сайт на CDN, API в Hugging Face Gradio Space, база Neon Postgres. Работает без воркеров, стабильно за счёт кеша и rate limit.", "The Vebox platform: static site on a CDN, API on a Hugging Face Gradio Space, Neon Postgres. Worker-less, stable through caching and rate limits."),
 "meta.bot.title": ("Telegram bot — anonim g'oya, 5 til, admin panel | Vebox", "Telegram-бот — анонимная идея, 5 языков, админ-панель | Vebox", "Telegram bot — anonymous ideas, 5 languages, admin panel | Vebox"),
 "meta.bot.description": ("Vebox boti: /start /help /about /support, inline tugmalar, avtomatik til (uz, ru, en, tr, es), anonim loyiha qabul qilish va admin panelda javob yozish.", "Бот Vebox: /start /help /about /support, inline-кнопки, автоопределение языка (uz, ru, en, tr, es), приём анонимных проектов и ответ из админ-панели.", "The Vebox bot: /start /help /about /support, inline buttons, automatic language (uz, ru, en, tr, es), anonymous submissions and admin replies."),
 "meta.start.title": ("Bepul boshlash — loyihani yuborish | Vebox", "Начать бесплатно — отправить проект | Vebox", "Start free — submit your project | Vebox"),
 "meta.start.description": ("Loyihangizni anonim yuboring yoki botinga yozing. Oddiy landing va bot bepul — javob bir ish kuni ichida.", "Отправьте проект анонимно или напишите боту. Простой лендинг и бот бесплатны — ответ в течение рабочего дня.", "Send your project anonymously or message the bot. Simple landing pages and bots are free — reply within one business day."),

 "pricingPage.title": ("Narxlar va shartlar", "Цены и условия", "Pricing and terms"),
 "pricingPage.lead": ("Yashirin narx yo'q. Avval bepul qismni ishga tushiramiz — natijani ko'rasiz, keyin kattalashtiramiz.", "Скрытых цен нет. Сначала запускаем бесплатную часть — вы видите результат, потом масштабируем.", "No hidden pricing. We ship the free part first — you see the result, then we scale."),
 "pricingPage.includes": ("Nima kiradi", "Что входит", "What is included"),
 "pricingPage.cta": ("Boshlash", "Начать", "Get started"),
 "pricingPage.ctaPaid": ("Hisob-kitob olish", "Получить смету", "Request a quote"),
 "pricingPage.donTitle": ("Botni qo'llab-quvvatlash", "Поддержать бота", "Support the bot"),
 "pricingPage.donText": ("Bot ichida Telegram Stars orqali donat qilish mumkin. Har bir yulduz yangi server va loyihalarga ketadi.", "Внутри бота можно поддержать проект звёздами Telegram. Каждая звезда идёт на новые серверы и проекты.", "You can support the project with Telegram Stars right inside the bot. Every star goes into servers and new projects."),
 "pricingPage.donCta": ("Botda /support buyrug'i", "Команда /support в боте", "/support command in the bot"),
 "pricingPage.bigTitle": ("Katta ish — katta mas'uliyat", "Большая работа — большая ответственность", "Big work, big responsibility"),
 "pricingPage.bigText": ("Server, baza, AI va to'lovlar real xarajat talab qiladi. Shuning uchun yirik loyihalarda infratuzilma va ishlab chiqishni mijoz qoplaydi — biz kod, arxitektura va qo'llab-quvvatlashni beramiz. Hisob-kitob har doim oldindan, yozma.", "Сервер, база, AI и платежи требуют реальных затрат. Поэтому в крупных проектах инфраструктуру и разработку оплачивает клиент — мы даём код, архитектуру и поддержку. Смета всегда заранее и письменно.", "Servers, databases, AI and payments cost real money. So on large projects the client covers infrastructure and engineering — we deliver the code, the architecture and the support. The quote is always written and up front."),
 "pricingPage.domainTitle": ("Domen", "Домен", "Domain"),
 "pricingPage.domainText": ("Bepul: sizga.nom.vebox.uz subdomeni va SSL. O'z domeningizni ulash ham bepul — DNS yozuvini ko'rsatamiz.", "Бесплатно: поддомен sizga.nom.vebox.uz и SSL. Подключение своего домена тоже бесплатно — покажем DNS-записи.", "Free: a yourname.vebox.uz subdomain with SSL. Connecting your own domain is free too — we hand you the DNS records."),
 "pricingPage.hostTitle": ("Kim hosting qiladi", "Кто хостит", "Who hosts"),
 "pricingPage.hostText": ("Workersiz va serversiz loyihalarni o'zimiz bepul hosting qilamiz. Agar worker yoki server kerak bo'lsa — uni mijoz to'laydi, lekin biz sozlaymiz va kuzatamiz.", "Проекты без воркеров и серверов мы хостим бесплатно. Если нужен воркер или сервер — его оплачивает клиент, но настраиваем и наблюдаем мы.", "Projects that need no workers or servers we host for free. If a worker or server is required, the client pays for it — we set it up and keep it running."),
 "pricingPage.payTitle": ("Qanday to'lanadi", "Как оплатить", "How payment works"),
 "pricingPage.payText": ("Click, Payme, bank o'tkazmasi yoki Telegram Stars. Boshlash uchun oldindan to'lov shart emas.", "Click, Payme, банковский перевод или Telegram Stars. Предоплата для старта не нужна.", "Click, Payme, bank transfer or Telegram Stars. No prepayment is needed to start."),

 "platformPage.title": ("Platforma arxitekturasi", "Архитектура платформы", "Platform architecture"),
 "platformPage.lead": ("Uch qatlam: statik sayt, yengil API, bitta baza. Har bir qatlam o'z ishini qiladi — shuning uchun tez va arzon.", "Три слоя: статический сайт, лёгкий API, одна база. Каждый слой делает своё — поэтому быстро и дёшево.", "Three layers: a static site, a light API, one database. Each layer does one job — that is why it is fast and cheap."),
 "platformPage.layersTitle": ("Qatlamlar", "Слои", "Layers"),
 "platformPage.layers": ([
   {"name": "Sayt — statik, CDN", "text": "Next.js statik eksport, Cloudflare CDN. Worker har bir sahifa so'rovida ishlamaydi — faqat /api/send uchun. Natija: TTFB past, kesh barqaror."},
   {"name": "API — HF Gradio Space", "text": "FastAPI ilova Gradio SDK ichida 7860-portda. /api/v1/* marshrutlari, admin panel API, bot webhook. Bepul CPU Basic, 16 GB RAM."},
   {"name": "Baza — Neon Postgres", "text": "DATABASE_URL orqali ulanadi. Serverless, 0.25 CU bilan boshlanadi, avtomatik scale. Barcha kontent, g'oyalar, foydalanuvchilar shu yerda."},
   {"name": "Bot — webhook", "text": "aiogram 3 webhook orqali API ga ulanadi. Telegram update'lari navbatga tushadi, admin javobi shu yerga qaytadi."}
 ], [
   {"name": "Сайт — статика, CDN", "text": "Статический экспорт Next.js, Cloudflare CDN. Воркер не работает на каждом запросе страницы — только для /api/send. Итог: низкий TTFB, стабильный кеш."},
   {"name": "API — HF Gradio Space", "text": "Приложение FastAPI внутри Gradio SDK на порту 7860. Маршруты /api/v1/*, API админ-панели, вебхук бота. Бесплатный CPU Basic, 16 ГБ RAM."},
   {"name": "База — Neon Postgres", "text": "Подключение через DATABASE_URL. Serverless, старт с 0.25 CU, автоскейл. Весь контент, идеи и пользователи здесь."},
   {"name": "Бот — вебхук", "text": "aiogram 3 через вебхук обращается к API. Апдейты Telegram попадают в очередь, ответ админа возвращается сюда же."}
 ], [
   {"name": "Site — static, on a CDN", "text": "Next.js static export served by the Cloudflare CDN. The worker never runs for page requests — only for /api/send. Result: low TTFB and a stable cache."},
   {"name": "API — HF Gradio Space", "text": "A FastAPI app inside the Gradio SDK on port 7860. /api/v1/* routes, the admin API and the bot webhook. Free CPU Basic, 16 GB RAM."},
   {"name": "Database — Neon Postgres", "text": "Connected through DATABASE_URL. Serverless, starts at 0.25 CU and autoscales. All content, ideas and users live here."},
   {"name": "Bot — webhook", "text": "aiogram 3 talks to the API over a webhook. Telegram updates are queued; the admin reply travels back through the same path."}
 ]),
 "platformPage.cacheTitle": ("Kesh va barqarorlik", "Кеш и стабильность", "Caching and stability"),
 "platformPage.cache": ([
   "Statik HTML + immutable /_next/static kesh (1 yil)",
   "Ilova darajasida 30 soniyalik mikro-kesh: bir xil so'rov DB ga ikki marta bormaydi",
   "DB ulanish puli (pool) + timeout: Neon sovuq startda ham javob qaytadi",
   "Rate limit: IP + user + endpoint bo'yicha, 429 va Retry-After bilan",
   "Gradio Space uxlab qolsa, sayt statik qoladi — forma navbatga yoziladi"
 ], [
   "Статический HTML + immutable кеш /_next/static (1 год)",
   "Микро-кеш 30 секунд на уровне приложения: одинаковый запрос не идёт в БД дважды",
   "Пул соединений БД + таймауты: ответ даже при холодном старте Neon",
   "Rate limit: по IP, пользователю и эндпоинту, с 429 и Retry-After",
   "Если Gradio Space уснул, сайт остаётся статическим — форма пишется в очередь"
 ], [
   "Static HTML + immutable /_next/static caching (1 year)",
   "A 30-second micro-cache in the app: identical requests never hit the database twice",
   "A database connection pool with timeouts, so a cold Neon start still answers",
   "Rate limits per IP, user and endpoint, with 429 and Retry-After",
   "If the Gradio Space sleeps, the site stays static — form writes are queued"
 ]),
 "platformPage.riskTitle": ("Nima bo'lishi mumkin va nima qilamiz", "Что может случиться и что делаем", "What can go wrong, and what we do"),
 "platformPage.risks": ([
   {"risk": "Gradio Space uxlab qoladi (48 soat harakatsiz)", "fix": "Birinchi so'rov uni uyg'otadi; sayt esa baribir statik. Kesh tufayli foydalanuvchi sezmaydi."},
   {"risk": "Zombi port yoki osilib qolgan jarayon", "fix": "Supervisor skript 60 soniyada health-check qiladi, javob bermasa jarayonni qayta ishga tushiradi."},
   {"risk": "Neon kvotasi tugaydi", "fix": "Barcha jadvallar indekslangan, so'rovlar 50 ms dan tez; limit ko'rinsa admin panel ogohlantiradi."},
   {"risk": "ZeroGPU kvotasi", "fix": "AI funksiyalar ixtiyoriy: GPU yo'q bo'lsa CPU rejimga o'tadi, bot va sayt ishlashda davom etadi."}
 ], [
   {"risk": "Gradio Space уходит в сон (48 часов бездействия)", "fix": "Первый запрос его будит; сайт всё равно статический. Из-за кеша пользователь не замечает."},
   {"risk": "Зомби-порт или зависший процесс", "fix": "Supervisor-скрипт проверяет health каждые 60 секунд и перезапускает процесс."},
   {"risk": "Кончается квота Neon", "fix": "Все таблицы с индексами, запросы быстрее 50 мс; при приближении лимита админ-панель предупреждает."},
   {"risk": "Квота ZeroGPU", "fix": "AI-функции опциональны: без GPU включается CPU-режим, бот и сайт продолжают работать."}
 ], [
   {"risk": "The Gradio Space falls asleep (48 h idle)", "fix": "The first request wakes it; the site stays static anyway, and caching hides the delay."},
   {"risk": "Zombie port or a hung process", "fix": "A supervisor script health-checks every 60 s and restarts the process when it stops answering."},
   {"risk": "Neon quota runs out", "fix": "Every table is indexed and queries stay under 50 ms; the admin panel warns as the limit approaches."},
   {"risk": "ZeroGPU quota", "fix": "AI features are optional: without a GPU the API switches to CPU mode and the bot and site keep running."}
 ]),
 "platformPage.adminTitle": ("Admin panel — to'liq boshqaruv", "Админ-панель — полный контроль", "Admin panel — full control"),
 "platformPage.adminText": ("Sayt matni, narxlar, loyihalar, g'oyalar, bot javoblari, foydalanuvchilar va server holati — bitta joyda. Barcha o'zgarishlar Neon da saqlanadi, standart matnlar hech qachon yo'qolmaydi.", "Тексты сайта, цены, проекты, идеи, ответы бота, пользователи и состояние сервера — в одном месте. Все изменения хранятся в Neon, стандартные тексты не теряются никогда.", "Site copy, pricing, projects, ideas, bot replies, users and server health — in one place. Everything is stored in Neon, and the defaults never get lost."),
 "platformPage.adminCta": ("Admin panelni ochish", "Открыть админ-панель", "Open the admin panel"),

 "botPage.title": ("Telegram bot", "Telegram-бот", "Telegram bot"),
 "botPage.lead": ("G'oyangizni yozing — anonim, 5 tilda, tugmalar bilan. Admin panelda javob yoziladi va shu botga qaytadi.", "Напишите идею — анонимно, на 5 языках, с кнопками. Ответ пишется в админ-панели и возвращается в этот бот.", "Send your idea — anonymously, in 5 languages, with buttons. The reply is written in the admin panel and comes back to this bot."),
 "botPage.langsTitle": ("Tillar", "Языки", "Languages"),
 "botPage.langsText": ("Bot Telegram tilini o'zi aniqlaydi: o'zbek, rus, ingliz, turk, ispan. /lang bilan qo'lda almashtirish ham mumkin — tanlov eslab qolinadi.", "Бот сам определяет язык Telegram: узбекский, русский, английский, турецкий, испанский. /lang переключает вручную — выбор запоминается.", "The bot detects your Telegram language: Uzbek, Russian, English, Turkish, Spanish. /lang switches manually and the choice is remembered."),
 "botPage.commandsTitle": ("Buyruqlar", "Команды", "Commands"),
 "botPage.commands": ([
   {"c": "/start", "d": "Salomlashish va asosiy menyu (inline tugmalar)"},
   {"c": "/help", "d": "Qanday ishlatish: g'oya yuborish, status, til"},
   {"c": "/about", "d": "Vebox nima qiladi va nima bepul"},
   {"c": "/support", "d": "Barcha supportlar ro'yxati: username, ism, pagination"},
   {"c": "/idea", "d": "Yangi g'oya yoki loyiha yuborish (anonim)"},
   {"c": "/status", "d": "Yuborilgan g'oyalar holati"},
   {"c": "/lang", "d": "Tilni almashtirish"},
   {"c": "/donate", "d": "Telegram Stars bilan qo'llab-quvvatlash"}
 ], [
   {"c": "/start", "d": "Приветствие и главное меню (inline-кнопки)"},
   {"c": "/help", "d": "Как пользоваться: отправка идеи, статус, язык"},
   {"c": "/about", "d": "Что делает Vebox и что бесплатно"},
   {"c": "/support", "d": "Список всех саппортов: username, имя, пагинация"},
   {"c": "/idea", "d": "Отправить новую идею или проект (анонимно)"},
   {"c": "/status", "d": "Статус отправленных идей"},
   {"c": "/lang", "d": "Сменить язык"},
   {"c": "/donate", "d": "Поддержать звёздами Telegram"}
 ], [
   {"c": "/start", "d": "Greeting and the main menu (inline buttons)"},
   {"c": "/help", "d": "How to use it: send an idea, check status, change language"},
   {"c": "/about", "d": "What Vebox does and what is free"},
   {"c": "/support", "d": "Every support contact: username, name, pagination"},
   {"c": "/idea", "d": "Send a new idea or project (anonymous)"},
   {"c": "/status", "d": "Status of the ideas you sent"},
   {"c": "/lang", "d": "Switch language"},
   {"c": "/donate", "d": "Support with Telegram Stars"}
 ]),
 "botPage.anonTitle": ("Anonim qanday ishlaydi", "Как работает анонимность", "How anonymity works"),
 "botPage.anon": ([
   "Ism, familiya yoki telefon so'ralmaydi — faqat g'oya matni",
   "Saytda yuborilsa: IP xeshlanadi, 30 kun saqlanmaydi",
   "Botda yuborilsa: chat_id faqat javob qaytarish uchun, ko'rsatilmaydi",
   "Admin panelda ham taxallus ko'rinadi, haqiqiy ism emas"
 ], [
   "Имя, фамилия и телефон не запрашиваются — только текст идеи",
   "Через сайт: IP хешируется и не хранится 30 дней",
   "Через бота: chat_id только для ответа, нигде не показывается",
   "В админ-панели тоже виден псевдоним, а не настоящее имя"
 ], [
   "No name, surname or phone is asked for — only the idea text",
   "From the site: the IP is hashed and kept under 30 days",
   "From the bot: the chat_id exists only to deliver the reply, never shown",
   "The admin panel shows a pseudonym, not a real name"
 ]),
 "botPage.supportTitle": ("Support ro'yxati", "Список саппортов", "Support directory"),
 "botPage.supportText": ("/support har bir supportni username, ism va holat bilan ko'rsatadi. 5 tadan sahifalanadi — inline ◀ ▶ tugmalari bilan.", "Команда /support показывает каждого саппорта с username, именем и статусом. По 5 на странице — с inline-кнопками ◀ ▶.", "/support lists each support member with username, name and status. Five per page with inline ◀ ▶ buttons."),
 "botPage.starsTitle": ("Telegram Stars", "Telegram Stars", "Telegram Stars"),
 "botPage.starsText": ("Bot ichida donat: 50, 100, 250 yoki o'z summangiz. To'lov Telegram Stars orqali — karta kerak emas. Har bir to'lov jurnalga yoziladi.", "Донат в боте: 50, 100, 250 или своя сумма. Оплата звёздами Telegram — карта не нужна. Каждый платёж пишется в журнал.", "Donate inside the bot: 50, 100, 250 or your own amount. Paid with Telegram Stars — no card needed. Every payment is logged."),
 "botPage.cta": ("Botni ochish", "Открыть бота", "Open the bot"),
 "botPage.noToken": ("Bot hali ulanmagan: NEXT_PUBLIC_BOT_USERNAME ni o'rnating.", "Бот пока не подключён: задайте NEXT_PUBLIC_BOT_USERNAME.", "The bot is not connected yet: set NEXT_PUBLIC_BOT_USERNAME."),

 "startPage.title": ("Loyihangizni yuboring", "Отправьте свой проект", "Submit your project"),
 "startPage.lead": ("Ikki yo'l bor: bot orqali (tezroq va qulay) yoki saytdagi anonim forma. Ikkalasi ham admin panelga tushadi.", "Два пути: через бота (быстрее и удобнее) или анонимная форма на сайте. Оба ведут в админ-панель.", "Two ways: through the bot (faster, nicer) or the anonymous form on the site. Both land in the admin panel."),
 "startPage.botTitle": ("1. Bot orqali — tavsiya", "1. Через бота — рекомендуем", "1. Through the bot — recommended"),
 "startPage.botPoints": ("Tilni o'zi aniqlaydi, tugmalar bilan yuradi, javob shu yerda keladi, holatni /status bilan ko'rasiz.", "Сам определяет язык, ведёт кнопками, ответ приходит сюда же, статус — /status.", "It detects your language, guides you with buttons, delivers the reply here, and /status shows progress."),
 "startPage.formTitle": ("2. Sayt orqali — anonim", "2. Через сайт — анонимно", "2. Through the site — anonymous"),
 "startPage.anonTitle": ("Anonim nima degani", "Что значит анонимно", "What anonymous means"),
 "startPage.anonPoints": ("Ism va telefon shart emas. IP manzil xeshlanadi (30 kundan keyin o'chadi). Admin panelda taxallus ko'rinadi — javob yozsangiz, saytda shu taxallus ostida chiqadi.", "Имя и телефон не нужны. IP хешируется (удаляется через 30 дней). В админ-панели виден псевдоним — ответ появится под ним же на сайте.", "No name or phone required. Your IP is hashed (deleted after 30 days). The admin panel sees a pseudonym; any reply appears under it."),
 "startPage.name": ("Taxallus (ixtiyoriy)", "Псевдоним (необязательно)", "Nickname (optional)"),
 "startPage.contact": ("Aloqa (ixtiyoriy)", "Контакт (необязательно)", "Contact (optional)"),
 "startPage.contactHint": ("Telegram username, email yoki telefon — javob tezroq keladi.", "Telegram username, email или телефон — ответ придёт быстрее.", "Telegram username, email or phone — you get the reply faster."),
 "startPage.idea": ("G'oya yoki loyiha", "Идея или проект", "Idea or project"),
 "startPage.ideaPlaceholder": ("Nima qilmoqchisiz? Kim uchun? Qanday natija kerak?", "Что хотите сделать? Для кого? Какой результат нужен?", "What do you want to build? For whom? What result do you need?"),
 "startPage.budget": ("Byudjet (ixtiyoriy)", "Бюджет (необязательно)", "Budget (optional)"),
 "startPage.budgetOptions": (["Bepul variant", "100$ gacha", "100–500$", "500$+", "Bilmayman"], ["Бесплатный вариант", "до 100$", "100–500$", "500$+", "Не знаю"], ["Free option", "up to $100", "$100–500", "$500+", "Not sure"]),
 "startPage.submit": ("Yuborish", "Отправить", "Send"),
 "startPage.sending": ("Yuborilmoqda...", "Отправляем...", "Sending..."),
 "startPage.success": ("Qabul qilindi. Javobni botda yoki shu sahifada olasiz.", "Принято. Ответ придёт в боте или на этой странице.", "Received. You will get the reply in the bot or on this page."),
 "startPage.error": ("Yuborib bo'lmadi. Keyinroq urinib ko'ring yoki botga yozing.", "Не удалось отправить. Попробуйте позже или напишите боту.", "Could not send. Try again later or message the bot."),
 "startPage.ticket": ("Murojaat raqami", "Номер обращения", "Ticket"),
 "startPage.thanks": ("Rahmat! G'oyangiz navbatda.", "Спасибо! Ваша идея в очереди.", "Thanks! Your idea is in the queue."),
 "startPage.honeypot": ("Bu maydonni to'ldirmang", "Не заполняйте это поле", "Do not fill this field"),
 "startPage.required": ("G'oya matni kamida 20 belgi bo'lishi kerak", "Текст идеи — минимум 20 символов", "The idea needs at least 20 characters"),

 "adminPage.title": ("Admin panel", "Админ-панель", "Admin panel"),
}

META_FALLBACK = {}

def set_path(d, path, value):
    parts = path.split('.')
    cur = d
    for p in parts[:-1]:
        cur = cur.setdefault(p, {})
    cur[parts[-1]] = value

for i, loc in enumerate(['uz', 'ru', 'en']):
    f = ROOT / 'messages' / f'{loc}.json'
    data = json.loads(f.read_text())
    for key, vals in T.items():
        set_path(data, key, vals[i])
    # keep key order stable-ish: sort top-level like before is unnecessary
    f.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print('messages updated')
