"""Bot + API strings in five languages, with automatic detection.

Uzbek, Russian, English, Turkish, Spanish. `detect()` first honours the
explicit Telegram `language_code`, then falls back to a light heuristic on the
message text (Cyrillic → ru, Turkish-specific letters → tr, Spanish letters and
common words → es, Latin Uzbek markers → uz, otherwise en).
"""

from __future__ import annotations

LANGS: tuple[str, ...] = ("uz", "ru", "en", "tr", "es")
DEFAULT_LANG = "uz"

LANG_NAMES = {
    "uz": "O'zbekcha",
    "ru": "Русский",
    "en": "English",
    "tr": "Türkçe",
    "es": "Español",
}

_TG_PREFIX = {
    "uz": "uz",
    "ru": "ru",
    "en": "en",
    "tr": "tr",
    "es": "es",
    "uk": "ru",
    "kk": "ru",
    "ky": "ru",
    "tg": "ru",
    "az": "tr",
    "tk": "tr",
    "ca": "es",
    "gl": "es",
    "pt": "es",
}


def normalize(lang: str | None) -> str | None:
    if not lang:
        return None
    code = lang.replace("_", "-").split("-")[0].lower()
    if code in LANGS:
        return code
    return _TG_PREFIX.get(code)


def detect(lang: str | None, text: str | None = None) -> str:
    """Best-effort language for a new user. Always returns a supported code."""
    code = normalize(lang)
    if code:
        return code
    sample = (text or "").lower()
    if not sample:
        return DEFAULT_LANG
    if any("\u0400" <= ch <= "\u04ff" for ch in sample):
        return "ru"
    if any(ch in sample for ch in "ığşİ") or any(
        w in f" {sample} " for w in (" bir ", " merhaba ", " istiyorum ", " fiyat ", " için ")
    ):
        return "tr"
    if any(w in sample for w in (" yaxshi", " kerak", " sayt", " loyiha", " ilova", " bot ")):
        return "uz"
    if any(ch in sample for ch in "ñáéíóú¿¡") or any(
        w in sample for w in (" hola", " gracias", " proyecto", " necesito", " página")
    ):
        return "es"
    if any(ch in sample for ch in "ãõç") or "obrigad" in sample:
        return "es"
    return "en"


T: dict[str, dict[str, str]] = {
    # ── onboarding ───────────────────────────────────────────────────────────
    "start": {
        "uz": (
            "<b>Vebox</b> — sayt, bot va AI platformalar.\n\n"
            "G'oyangizni shu yerda yozishingiz mumkin. <b>Anonim</b> — ism va telefon shart emas. "
            "Javob shu botga keladi.\n\n"
            "Oddiy landing va bot — <b>bepul</b>. Server va katta loyihalar — hisob-kitob bilan."
        ),
        "ru": (
            "<b>Vebox</b> — сайты, боты и AI-платформы.\n\n"
            "Можете описать идею прямо здесь. <b>Анонимно</b> — имя и телефон не нужны. "
            "Ответ придёт в этот бот.\n\n"
            "Простой лендинг и бот — <b>бесплатно</b>. Сервер и крупные проекты — по смете."
        ),
        "en": (
            "<b>Vebox</b> — websites, bots and AI platforms.\n\n"
            "Describe your idea right here. <b>Anonymous</b> — no name or phone needed. "
            "The reply arrives in this chat.\n\n"
            "A simple landing page and a bot are <b>free</b>. Servers and big projects are quoted."
        ),
        "tr": (
            "<b>Vebox</b> — web siteleri, botlar ve AI platformları.\n\n"
            "Fikrinizi burada anlatabilirsiniz. <b>Anonim</b> — isim ve telefon gerekmez. "
            "Yanıt bu bota gelir.\n\n"
            "Basit açılış sayfası ve bot — <b>ücretsiz</b>. Sunucu ve büyük projeler — teklifle."
        ),
        "es": (
            "<b>Vebox</b> — sitios web, bots y plataformas de IA.\n\n"
            "Describe tu idea aquí mismo. <b>Anónimo</b> — no necesitas nombre ni teléfono. "
            "La respuesta llega a este chat.\n\n"
            "Una landing simple y un bot son <b>gratis</b>. Servidores y proyectos grandes, con presupuesto."
        ),
    },
    "help": {
        "uz": (
            "<b>Qanday ishlaydi</b>\n\n"
            "/idea — yangi g'oya yoki loyiha yuborish (anonim)\n"
            "/status — yuborganlaringiz holati\n"
            "/about — Vebox nima qiladi\n"
            "/support — supportlar ro'yxati\n"
            "/lang — tilni almashtirish\n"
            "/donate — Telegram Stars bilan qo'llab-quvvatlash\n\n"
            "Matn yozsangiz — u g'oya sifatida qabul qilinadi. Bekor qilish: /cancel"
        ),
        "ru": (
            "<b>Как это работает</b>\n\n"
            "/idea — отправить идею или проект (анонимно)\n"
            "/status — статус ваших заявок\n"
            "/about — чем занимается Vebox\n"
            "/support — список саппортов\n"
            "/lang — сменить язык\n"
            "/donate — поддержать звёздами Telegram\n\n"
            "Любой текст принимается как идея. Отмена: /cancel"
        ),
        "en": (
            "<b>How it works</b>\n\n"
            "/idea — send an idea or project (anonymous)\n"
            "/status — the status of what you sent\n"
            "/about — what Vebox does\n"
            "/support — the support directory\n"
            "/lang — change language\n"
            "/donate — support with Telegram Stars\n\n"
            "Any plain message is accepted as an idea. Cancel with /cancel"
        ),
        "tr": (
            "<b>Nasıl çalışır</b>\n\n"
            "/idea — fikir veya proje gönder (anonim)\n"
            "/status — gönderdiklerinizin durumu\n"
            "/about — Vebox ne yapıyor\n"
            "/support — destek listesi\n"
            "/lang — dili değiştir\n"
            "/donate — Telegram Stars ile destek\n\n"
            "Düz metin fikir olarak kabul edilir. İptal: /cancel"
        ),
        "es": (
            "<b>Cómo funciona</b>\n\n"
            "/idea — enviar una idea o proyecto (anónimo)\n"
            "/status — estado de lo que enviaste\n"
            "/about — qué hace Vebox\n"
            "/support — lista de soporte\n"
            "/lang — cambiar idioma\n"
            "/donate — apoyar con Telegram Stars\n\n"
            "Cualquier texto se acepta como idea. Cancela con /cancel"
        ),
    },
    "about": {
        "uz": (
            "<b>Vebox</b> — Namangandagi studiya.\n\n"
            "Saytlar, Telegram botlar, SaaS panellar, AI yordamchilar va o'yinlar.\n\n"
            "<b>Bepul:</b> oddiy landing (1 sahifa, 3 til, SEO), Telegram bot, statik hosting va subdomen.\n"
            "<b>Pullik:</b> server, baza (Neon), katta mahsulot, to'lov integratsiyasi.\n\n"
            "Sayt: {site}\nAloqa: {phone}"
        ),
        "ru": (
            "<b>Vebox</b> — студия в Намангане.\n\n"
            "Сайты, Telegram-боты, SaaS-панели, AI-ассистенты и игры.\n\n"
            "<b>Бесплатно:</b> простой лендинг (1 страница, 3 языка, SEO), Telegram-бот, статический хостинг и поддомен.\n"
            "<b>Платно:</b> сервер, база (Neon), большой продукт, интеграция платежей.\n\n"
            "Сайт: {site}\nСвязь: {phone}"
        ),
        "en": (
            "<b>Vebox</b> — a studio in Namangan, Uzbekistan.\n\n"
            "Websites, Telegram bots, SaaS dashboards, AI assistants and games.\n\n"
            "<b>Free:</b> a simple landing page (1 page, 3 languages, SEO), a Telegram bot, static hosting and a subdomain.\n"
            "<b>Paid:</b> servers, databases (Neon), full products, payment integration.\n\n"
            "Site: {site}\nContact: {phone}"
        ),
        "tr": (
            "<b>Vebox</b> — Namangan, Özbekistan'da bir stüdyo.\n\n"
            "Web siteleri, Telegram botları, SaaS panelleri, AI asistanları ve oyunlar.\n\n"
            "<b>Ücretsiz:</b> basit açılış sayfası (1 sayfa, 3 dil, SEO), Telegram botu, statik hosting ve alt alan adı.\n"
            "<b>Ücretli:</b> sunucu, veritabanı (Neon), büyük ürünler, ödeme entegrasyonu.\n\n"
            "Site: {site}\nİletişim: {phone}"
        ),
        "es": (
            "<b>Vebox</b> — un estudio en Namangan, Uzbekistán.\n\n"
            "Sitios web, bots de Telegram, paneles SaaS, asistentes de IA y juegos.\n\n"
            "<b>Gratis:</b> una landing simple (1 página, 3 idiomas, SEO), un bot de Telegram, hosting estático y subdominio.\n"
            "<b>De pago:</b> servidores, bases de datos (Neon), productos completos, pagos.\n\n"
            "Sitio: {site}\nContacto: {phone}"
        ),
    },
    "support_header": {
        "uz": "🛟 <b>Supportlar</b> — {total} ta. Sahifa {page}/{pages}",
        "ru": "🛟 <b>Саппорты</b> — {total}. Страница {page}/{pages}",
        "en": "🛟 <b>Support</b> — {total}. Page {page}/{pages}",
        "tr": "🛟 <b>Destek</b> — {total}. Sayfa {page}/{pages}",
        "es": "🛟 <b>Soporte</b> — {total}. Página {page}/{pages}",
    },
    "support_empty": {
        "uz": "Hozircha supportlar qo'shilmagan.",
        "ru": "Пока саппорты не добавлены.",
        "en": "No support members yet.",
        "tr": "Henüz destek ekibi yok.",
        "es": "Todavía no hay miembros de soporte.",
    },
    "support_item": {
        "uz": "{i}. <b>{name}</b> — @{username}\n   {status} · {role}",
        "ru": "{i}. <b>{name}</b> — @{username}\n   {status} · {role}",
        "en": "{i}. <b>{name}</b> — @{username}\n   {status} · {role}",
        "tr": "{i}. <b>{name}</b> — @{username}\n   {status} · {role}",
        "es": "{i}. <b>{name}</b> — @{username}\n   {status} · {role}",
    },
    "online": {"uz": "onlayn", "ru": "онлайн", "en": "online", "tr": "çevrimiçi", "es": "en línea"},
    "offline": {"uz": "oflayn", "ru": "офлайн", "en": "offline", "tr": "çevrimdışı", "es": "desconectado"},
    "prev": {"uz": "◀ Oldingi", "ru": "◀ Назад", "en": "◀ Prev", "tr": "◀ Önceki", "es": "◀ Anterior"},
    "next": {"uz": "Keyingi ▶", "ru": "Вперёд ▶", "en": "Next ▶", "tr": "Sonraki ▶", "es": "Siguiente ▶"},
    "ask_idea": {
        "uz": "G'oyangizni yozing — 20 belgidan ko'p. Ism va telefon shart emas.\nBekor qilish: /cancel",
        "ru": "Опишите идею — больше 20 символов. Имя и телефон не нужны.\nОтмена: /cancel",
        "en": "Describe your idea — 20+ characters. No name or phone needed.\nCancel: /cancel",
        "tr": "Fikrinizi yazın — 20+ karakter. İsim ve telefon gerekmez.\nİptal: /cancel",
        "es": "Describe tu idea — 20+ caracteres. No necesitas nombre ni teléfono.\nCancelar: /cancel",
    },
    "idea_too_short": {
        "uz": "Juda qisqa. Kamida 20 belgi yozing.",
        "ru": "Слишком коротко. Нужно минимум 20 символов.",
        "en": "Too short. Please write at least 20 characters.",
        "tr": "Çok kısa. En az 20 karakter yazın.",
        "es": "Demasiado corto. Escribe al menos 20 caracteres.",
    },
    "idea_saved": {
        "uz": "✅ Qabul qilindi. Murojaat: <code>#{ticket}</code>\nJavob shu chatga keladi. Holat: /status",
        "ru": "✅ Принято. Обращение: <code>#{ticket}</code>\nОтвет придёт в этот чат. Статус: /status",
        "en": "✅ Received. Ticket: <code>#{ticket}</code>\nThe reply arrives here. Check /status.",
        "tr": "✅ Alındı. Kayıt: <code>#{ticket}</code>\nYanıt buraya gelecek. Durum: /status",
        "es": "✅ Recibido. Ticket: <code>#{ticket}</code>\nLa respuesta llega aquí. Estado: /status",
    },
    "idea_rate": {
        "uz": "⏳ Juda ko'p so'rov. Bir soatda {limit} ta. Biroz kuting.",
        "ru": "⏳ Слишком много запросов. {limit} в час. Подождите немного.",
        "en": "⏳ Too many requests — {limit} per hour. Please wait.",
        "tr": "⏳ Çok fazla istek — saatte {limit}. Lütfen bekleyin.",
        "es": "⏳ Demasiadas solicitudes — {limit} por hora. Espera un poco.",
    },
    "idea_daily": {
        "uz": "⏳ Bugunlik limit tugadi. Ertaga yana yozishingiz mumkin.",
        "ru": "⏳ Дневной лимит исчерпан. Попробуйте завтра.",
        "en": "⏳ Daily limit reached. Try again tomorrow.",
        "tr": "⏳ Günlük limit doldu. Yarın tekrar deneyin.",
        "es": "⏳ Límite diario alcanzado. Inténtalo mañana.",
    },
    "cancelled": {
        "uz": "Bekor qilindi. /start bilan davom eting.",
        "ru": "Отменено. Продолжите командой /start.",
        "en": "Cancelled. Continue with /start.",
        "tr": "İptal edildi. /start ile devam edin.",
        "es": "Cancelado. Continúa con /start.",
    },
    "status_header": {
        "uz": "📋 <b>Sizning murojaatlaringiz</b> ({total})",
        "ru": "📋 <b>Ваши обращения</b> ({total})",
        "en": "📋 <b>Your submissions</b> ({total})",
        "tr": "📋 <b>Başvurularınız</b> ({total})",
        "es": "📋 <b>Tus envíos</b> ({total})",
    },
    "status_empty": {
        "uz": "Hozircha murojaat yo'q. /idea bilan boshlang.",
        "ru": "Обращений пока нет. Начните с /idea.",
        "en": "No submissions yet. Start with /idea.",
        "tr": "Henüz başvuru yok. /idea ile başlayın.",
        "es": "Aún no hay envíos. Empieza con /idea.",
    },
    "status_line": {
        "uz": "• <code>#{ticket}</code> — {status}\n  {summary}",
        "ru": "• <code>#{ticket}</code> — {status}\n  {summary}",
        "en": "• <code>#{ticket}</code> — {status}\n  {summary}",
        "tr": "• <code>#{ticket}</code> — {status}\n  {summary}",
        "es": "• <code>#{ticket}</code> — {status}\n  {summary}",
    },
    "answer_prefix": {
        "uz": "💬 <b>Javob</b> — #{ticket}",
        "ru": "💬 <b>Ответ</b> — #{ticket}",
        "en": "💬 <b>Reply</b> — #{ticket}",
        "tr": "💬 <b>Yanıt</b> — #{ticket}",
        "es": "💬 <b>Respuesta</b> — #{ticket}",
    },
    "lang_pick": {
        "uz": "Tilni tanlang:",
        "ru": "Выберите язык:",
        "en": "Choose a language:",
        "tr": "Bir dil seçin:",
        "es": "Elige un idioma:",
    },
    "lang_set": {
        "uz": "Til o'zgartirildi: O'zbekcha",
        "ru": "Язык изменён: Русский",
        "en": "Language set: English",
        "tr": "Dil değiştirildi: Türkçe",
        "es": "Idioma cambiado: Español",
    },
    "donate": {
        "uz": "⭐ Botni Telegram Stars bilan qo'llab-quvvatlang — har bir yulduz serverga ketadi.",
        "ru": "⭐ Поддержите бота звёздами Telegram — каждая звезда идёт на серверы.",
        "en": "⭐ Support the bot with Telegram Stars — every star goes to servers.",
        "tr": "⭐ Botu Telegram Stars ile destekleyin — her yıldız sunucuya gider.",
        "es": "⭐ Apoya el bot con Telegram Stars — cada estrella va a servidores.",
    },
    "donate_custom": {
        "uz": "Boshqa summa",
        "ru": "Другая сумма",
        "en": "Custom amount",
        "tr": "Farklı tutar",
        "es": "Otro importe",
    },
    "donate_custom_ask": {
        "uz": "Miqdorni raqamda yozing (1–10000):",
        "ru": "Введите сумму числом (1–10000):",
        "en": "Send the amount as a number (1–10000):",
        "tr": "Tutarı sayı olarak yazın (1–10000):",
        "es": "Envía el importe como número (1–10000):",
    },
    "donate_thanks": {
        "uz": "🙏 Rahmat! {stars} ⭐ qabul qilindi. Jami: {total} ⭐",
        "ru": "🙏 Спасибо! Получено {stars} ⭐. Всего: {total} ⭐",
        "en": "🙏 Thank you! {stars} ⭐ received. Total: {total} ⭐",
        "tr": "🙏 Teşekkürler! {stars} ⭐ alındı. Toplam: {total} ⭐",
        "es": "🙏 ¡Gracias! {stars} ⭐ recibidas. Total: {total} ⭐",
    },
    "fallback": {
        "uz": "Tushunmadim. /help — buyruqlar, yoki shunchaki g'oyangizni yozing.",
        "ru": "Не понял. /help — команды, или просто опишите идею.",
        "en": "Did not get that. /help for commands, or just describe your idea.",
        "tr": "Anlamadım. /help komutlar, ya da fikrinizi yazın.",
        "es": "No entendí. /help para comandos, o escribe tu idea.",
    },
    "main_menu": {
        "uz": "Asosiy menyu",
        "ru": "Главное меню",
        "en": "Main menu",
        "tr": "Ana menü",
        "es": "Menú principal",
    },
    "menu_idea": {"uz": "💡 G'oya yuborish", "ru": "💡 Отправить идею", "en": "💡 Send an idea", "tr": "💡 Fikir gönder", "es": "💡 Enviar idea"},
    "menu_about": {"uz": "ℹ️ Vebox haqida", "ru": "ℹ️ О Vebox", "en": "ℹ️ About Vebox", "tr": "ℹ️ Vebox hakkında", "es": "ℹ️ Sobre Vebox"},
    "menu_support": {"uz": "🛟 Support", "ru": "🛟 Поддержка", "en": "🛟 Support", "tr": "🛟 Destek", "es": "🛟 Soporte"},
    "menu_donate": {"uz": "⭐ Donat", "ru": "⭐ Донат", "en": "⭐ Donate", "tr": "⭐ Bağış", "es": "⭐ Donar"},
    "menu_lang": {"uz": "🌐 Til", "ru": "🌐 Язык", "en": "🌐 Language", "tr": "🌐 Dil", "es": "🌐 Idioma"},
    "menu_site": {"uz": "🌍 Sayt", "ru": "🌍 Сайт", "en": "🌍 Website", "tr": "🌍 Site", "es": "🌍 Sitio"},
}

STATUS_LABEL: dict[str, dict[str, str]] = {
    "new": {"uz": "🆕 yangi", "ru": "🆕 новое", "en": "🆕 new", "tr": "🆕 yeni", "es": "🆕 nuevo"},
    "review": {"uz": "👀 ko'rilmoqda", "ru": "👀 на рассмотрении", "en": "👀 in review", "tr": "👀 inceleniyor", "es": "👀 en revisión"},
    "answered": {"uz": "✅ javob berildi", "ru": "✅ отвечено", "en": "✅ answered", "tr": "✅ yanıtlandı", "es": "✅ respondido"},
    "closed": {"uz": "🔒 yopildi", "ru": "🔒 закрыто", "en": "🔒 closed", "tr": "🔒 kapandı", "es": "🔒 cerrado"},
}

STATUSES = tuple(STATUS_LABEL.keys())


def t(lang: str, key: str, **kwargs: object) -> str:
    """Translate `key` into `lang` (falls back to Uzbek, then English)."""
    lang = lang if lang in LANGS else DEFAULT_LANG
    block = T.get(key)
    if not block:
        return key
    text = block.get(lang) or block.get(DEFAULT_LANG) or block.get("en") or key
    return text.format(**kwargs) if kwargs else text


def status_label(lang: str, status: str) -> str:
    lang = lang if lang in LANGS else DEFAULT_LANG
    return STATUS_LABEL.get(status, {}).get(lang, status)
