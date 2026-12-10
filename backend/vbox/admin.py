"""Server-rendered admin panel (no build step, no client framework).

Everything the site shows is editable here: hero copy, prices, contacts,
supports, ideas and the bot replies. Defaults are seeded into the database and
can always be restored — nothing is ever lost.
"""

from __future__ import annotations

import html
from typing import Any, Callable

from fastapi import FastAPI, Form, Request
from fastapi.responses import HTMLResponse, RedirectResponse

from . import bot, services
from .config import settings
from .db import get_settings_map
from .i18n import STATUS_LABEL, status_label
from .security import (
    COOKIE_NAME,
    CSRF_COOKIE,
    check_admin_credentials,
    check_csrf,
    make_csrf,
    make_session,
    read_session,
)

E = html.escape
EMPTY = '<p class="muted">Bo&#39;sh</p>'
EMPTY_ROW = '<tr><td colspan="3" class="muted">Bo&#39;sh</td></tr>'
EMPTY = '<p class="muted">Bo&#39;sh</p>'
EMPTY_ROW = '<tr><td colspan="3" class="muted">Bo&#39;sh</td></tr>'

CSS = """
:root{--ink:#05080f;--ink2:#080e1b;--ink3:#0f172a;--paper:#eaf3ff;--muted:#93a6c0;
--muted2:#64789a;--accent:#35e6ff;--violet:#8b6bf5;--line:rgba(234,243,255,.12);
--danger:#f87171;--ok:#34d399}
*{box-sizing:border-box}
body{margin:0;background:var(--ink);color:var(--paper);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
header.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:16px;
padding:12px 20px;background:rgba(8,14,27,.92);border-bottom:1px solid var(--line);backdrop-filter:blur(10px)}
header.top img{width:30px;height:30px}
header.top b{letter-spacing:.16em;font-size:14px}
header.top nav{display:flex;gap:14px;margin-left:auto;flex-wrap:wrap;font-size:13px}
main{max-width:1180px;margin:0 auto;padding:24px 20px 80px}
h1{font-size:22px;margin:0 0 4px}
h2{font-size:16px;margin:26px 0 10px;color:var(--paper)}
p.lead{color:var(--muted);margin:0 0 18px;font-size:14px}
.grid{display:grid;gap:14px}
.grid.k{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.card{background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:16px}
.card .n{font-size:26px;font-weight:700}
.card .l{font-size:12px;color:var(--muted2);text-transform:uppercase;letter-spacing:.08em}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted2);font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.08em}
input,select,textarea,button{font:inherit}
input[type=text],input[type=password],input[type=number],select,textarea{
width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);
background:#0b1220;color:var(--paper)}
textarea{min-height:76px;resize:vertical}
button,.btn{cursor:pointer;border:1px solid transparent;border-radius:999px;padding:9px 16px;
background:var(--accent);color:#04121a;font-weight:600;font-size:13px}
button.ghost,.btn.ghost{background:transparent;color:var(--paper);border-color:var(--line)}
button.danger{background:transparent;color:var(--danger);border-color:rgba(248,113,113,.4)}
button:hover{filter:brightness(1.06)}
.badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;border:1px solid var(--line);color:var(--muted)}
.badge.new{color:#7dd3fc;border-color:rgba(53,230,255,.4)}
.badge.review{color:#fbbf24;border-color:rgba(251,191,36,.4)}
.badge.answered{color:var(--ok);border-color:rgba(52,211,153,.4)}
.badge.closed{color:var(--muted2)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.muted{color:var(--muted2)}
.small{font-size:12px}
.err{background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.35);color:#fecaca;
padding:10px 12px;border-radius:10px;margin-bottom:14px;font-size:13px}
.ok{background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.35);color:#bbf7d0;
padding:10px 12px;border-radius:10px;margin-bottom:14px;font-size:13px}
.login{max-width:380px;margin:12vh auto;padding:26px;background:var(--ink2);border:1px solid var(--line);border-radius:18px}
.pager{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
.settings-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.settings-grid label{display:block;font-size:12px;color:var(--muted)}
.settings-grid label span{display:block;margin-bottom:5px}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--accent)}
.idcard{display:flex;gap:10px;justify-content:space-between;border-bottom:1px solid var(--line);padding:14px 0}
.idcard:last-child{border-bottom:0}
.idbody{flex:1;min-width:0}
.idmeta{font-size:11px;color:var(--muted2);margin-bottom:4px}
.idea{white-space:pre-wrap;word-break:break-word;font-size:13px}
footer.bot{padding:26px 0;color:var(--muted2);font-size:12px;text-align:center}
"""

NAV = [
    ("/admin", "Boshqaruv"),
    ("/admin/ideas", "G'oyalar"),
    ("/admin/settings", "Sayt matni"),
    ("/admin/supports", "Supportlar"),
    ("/admin/logs", "Jurnal"),
    ("/admin/system", "Tizim"),
]


def layout(
    title: str,
    body: str,
    user: str | None = None,
    flash: str = "",
    error: str = "",
    csrf: str = "",
) -> str:
    nav = "".join(f'<a href="{href}">{E(label)}</a>' for href, label in NAV)
    logout = (
        f'<form method="post" action="/admin/logout" style="margin:0">'
        f'<input type="hidden" name="csrf" value="{csrf}"><button class="ghost">Chiqish</button></form>'
        f'<span class="muted small">{E(user)}</span>'
        if user
        else ""
    )
    return f"""<!doctype html>
<html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{E(title)} · Vebox admin</title><style>{CSS}</style></head>
<body>
<header class="top">
  <img src="https://vebox.uz/logo.png" alt="">
  <b>VEBOX</b><span class="muted small">admin</span>
  <nav>{nav}</nav>
  {logout}
</header>
<main>
{flash}{error}
<h1>{E(title)}</h1>
{body}
</main>
<footer class="bot">Vebox · Neon Postgres · FastAPI on Hugging Face · <a href="/api/health">/api/health</a></footer>
</body></html>"""


def mount(app: FastAPI, client_ip: Callable[[Request], str]) -> None:
    base = settings().admin_path

    def session_of(request: Request) -> str | None:
        token = request.cookies.get(COOKIE_NAME)
        if read_session(token):
            return token
        return None

    def csrf_token(request: Request) -> str:
        sess = session_of(request)
        return make_csrf(sess) if sess else ""

    def require(request: Request):
        sess = session_of(request)
        if not sess:
            return None
        return read_session(sess)

    def guard(request: Request, csrf: str) -> str | None:
        sess = session_of(request)
        if not check_csrf(sess, csrf):
            return "CSRF tekshiruvi o'tmadi. Sahifani yangilang."
        return None

    # ── login / logout ───────────────────────────────────────────────────────
    @app.get(base, response_class=HTMLResponse)
    async def admin_root(request: Request, flash: str = "", error: str = ""):
        if not read_session(request.cookies.get(COOKIE_NAME)):
            body = f"""
<div class="login">
  <h1>Admin kirish</h1>
  <p class="lead">Vebox boshqaruv paneli</p>
  {f'<div class="err">{E(error)}</div>' if error else ''}
  <form method="post" action="{base}/login">
    <label class="small muted">Login</label>
    <input type="text" name="username" autocomplete="username" required>
    <label class="small muted" style="display:block;margin-top:10px">Parol</label>
    <input type="password" name="password" autocomplete="current-password" required>
    <button style="margin-top:16px;width:100%">Kirish</button>
  </form>
</div>"""
            return HTMLResponse(layout("Admin kirish", body))

        s = await services.stats()
        ideas = await services.list_ideas(page=1, size=5)
        db_ok, db_ms = await services.health_db()
        meta = services.settings_meta()
        rows = "".join(
            f'<tr><td><code>#{E(i["ticket"])}</code></td><td>{E((i["body"] or "")[:90])}…</td>'
            f'<td><span class="badge {E(i["status"])}">{E(status_label("uz", i["status"]))}</span></td>'
            f'<td class="muted small">{E(i["source"])}</td></tr>'
            for i in ideas["items"]
        ) or EMPTY_ROW

        cards = [
            ("G'oyalar", s["ideas_total"]),
            ("Oxirgi 24 soat", s["ideas_24h"]),
            ("Javob berilgan", s["by_status"].get("answered", 0)),
            ("Foydalanuvchilar", s["users"]),
            ("Yulduzlar ⭐", s["stars"]),
        ]
        cards_html = "".join(
            f'<div class="card"><div class="n">{v}</div><div class="l">{E(k)}</div></div>' for k, v in cards
        )
        body = f"""
{f'<div class="ok">{E(flash)}</div>' if flash else ''}
<p class="lead">Hamma narsa shu yerdan boshqariladi: matn, narx, supportlar, g'oyalar va bot javoblari.</p>
<div class="grid k">{cards_html}</div>
<h2>Oxirgi g'oyalar</h2>
<div class="card"><table><thead><tr><th>Ticket</th><th>G'oya</th><th>Holat</th><th>Manba</th></tr></thead>
<tbody>{rows}</tbody></table>
<div class="pager"><a class="btn" href="{base}/ideas">Barchasini ko'rish →</a></div></div>
<h2>Tizim</h2>
<div class="card"><div class="row">
<span class="badge">env: {E(meta['env'])}</span>
<span class="badge">db: {E(meta['db'])} {db_ms} ms</span>
<span class="badge">bot: {E(meta['bot'])}</span>
<span class="badge">{'baza ishlayapti' if db_ok else 'baza javob bermadi'}</span>
</div></div>"""
        return HTMLResponse(layout("Boshqaruv", body, user=read_session(session_of(request))["u"], flash=flash, csrf=csrf_token(request)))

    @app.post(f"{base}/login")
    async def admin_login(request: Request, username: str = Form(...), password: str = Form(...)):
        ip = client_ip(request)
        if not await services.rate_check(f"login:{ip}", settings().login_attempts_per_15m, 900):
            return RedirectResponse(f"{base}?error=Juda+ko%27p+urinish.+15+daqiqadan+keyin.", status_code=303)
        if not check_admin_credentials(username, password):
            return RedirectResponse(f"{base}?error=Login+yoki+parol+noto%27g%27ri.", status_code=303)

        token = make_session(username)
        target = request.query_params.get("next") or base
        resp = RedirectResponse(target, status_code=303)
        secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
        resp.set_cookie(COOKIE_NAME, token, httponly=True, samesite="lax", secure=secure,
                        max_age=settings().session_ttl_s, path="/")
        resp.set_cookie(CSRF_COOKIE, make_csrf(token), httponly=False, samesite="lax", secure=secure,
                        max_age=settings().session_ttl_s, path="/")
        return resp

    @app.post(f"{base}/logout")
    async def admin_logout():
        resp = RedirectResponse(base, status_code=303)
        resp.delete_cookie(COOKIE_NAME, path="/")
        resp.delete_cookie(CSRF_COOKIE, path="/")
        return resp

    # ── ideas ────────────────────────────────────────────────────────────────
    @app.get(f"{base}/ideas", response_class=HTMLResponse)
    async def admin_ideas(request: Request, status: str = "", q: str = "", page: int = 1, flash: str = ""):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        data = await services.list_ideas(status=status or None, q=q or None, page=page, size=20)
        csrf = csrf_token(request)

        rows = []
        for i in data["items"]:
            statuses = "".join(
                f'<option value="{s}" {"selected" if s == i["status"] else ""}>{status_label("uz", s)}</option>'
                for s in ("new", "review", "answered", "closed")
            )
            reply = E(i.get("admin_reply") or "")
            rows.append(f"""
<div class="idcard">
  <div class="idbody">
    <div class="idmeta">
      <code>#{E(i['ticket'])}</code> · {E(i['source'])} · {E(i['lang'])} ·
      {E(i.get('alias') or 'anon')} · {E(i.get('contact') or '—')} · {E(i.get('budget') or '—')}
      <span class="badge {E(i['status'])}">{E(status_label('uz', i['status']))}</span>
    </div>
    <div class="idea">{E(i['body'])}</div>
    <form method="post" action="{base}/ideas/{i['id']}/reply" style="margin-top:10px">
      <input type="hidden" name="csrf" value="{csrf}">
      <textarea name="reply" placeholder="Javob matni (botga yuboriladi)" style="min-height:64px">{reply}</textarea>
      <div class="row" style="margin-top:8px">
        <button>Javob yuborish</button>
        <select name="status" style="max-width:190px">{statuses}</select>
      </div>
    </form>
    <form method="post" action="{base}/ideas/{i['id']}/delete" style="margin-top:6px"
          onsubmit="return confirm('O\\'chirilsinmi?')">
      <input type="hidden" name="csrf" value="{csrf}">
      <button class="danger">O'chirish</button>
    </form>
  </div>
</div>""")

        filter_form = f"""
<form method="get" action="{base}/ideas" class="row" style="margin-bottom:14px">
  <input type="text" name="q" value="{E(q)}" placeholder="Qidirish: matn, ticket, taxallus" style="max-width:320px">
  <select name="status" style="max-width:200px">
    <option value="">Barcha holatlar</option>
    {''.join(f'<option value="{s}" {"selected" if s == status else ""}>{status_label("uz", s)}</option>' for s in ('new','review','answered','closed'))}
  </select>
  <button class="ghost">Filtr</button>
  <span class="muted small">{data['total']} ta natija</span>
</form>"""

        pager = []
        for p in range(1, data["pages"] + 1):
            cls = "" if p != data["page"] else ' style="outline:2px solid var(--accent)"'
            pager.append(
                f'<a class="btn ghost"{cls} href="{base}/ideas?page={p}&status={E(status)}&q={E(q)}">{p}</a>'
            )
        body = f"""{f'<div class="ok">{E(flash)}</div>' if flash else ''}
{filter_form}
<div class="card">{''.join(rows) or EMPTY}</div>
<div class="pager">{''.join(pager)}</div>"""
        return HTMLResponse(layout("G'oyalar", body, user=read_session(session_of(request))["u"], csrf=csrf_token(request)))

    @app.post(f"{base}/ideas/{{idea_id}}/reply")
    async def admin_reply(request: Request, idea_id: int, reply: str = Form(""), status: str = Form("answered"), csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/ideas?error=CSRF", status_code=303)
        if reply.strip():
            await services.reply_to_idea(idea_id, reply, status=status, notify=bot.send_admin_reply)
        else:
            await services.set_status(idea_id, status)
        return RedirectResponse(f"{base}/ideas?flash=Javob+sag%27landi", status_code=303)

    @app.post(f"{base}/ideas/{{idea_id}}/delete")
    async def admin_delete(request: Request, idea_id: int, csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/ideas?error=CSRF", status_code=303)
        await services.delete_idea(idea_id)
        return RedirectResponse(f"{base}/ideas?flash=O%27chirildi", status_code=303)

    # ── settings (site copy / prices / contacts) ────────────────────────────
    @app.get(f"{base}/settings", response_class=HTMLResponse)
    async def admin_settings(request: Request, flash: str = ""):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        values = await get_settings_map(use_cache=False)
        csrf = csrf_token(request)
        fields = []
        for key, value in sorted(values.items()):
            label = key.replace(".", " · ")
            tag = "textarea" if len(str(value)) > 70 else "input"
            if tag == "textarea":
                control = f'<textarea name="{E(key)}">{E(str(value))}</textarea>'
            else:
                control = f'<input type="text" name="{E(key)}" value="{E(str(value))}">'
            fields.append(f'<label><span>{E(label)} <code>{E(key)}</code></span>{control}</label>')

        body = f"""{f'<div class="ok">{E(flash)}</div>' if flash else ''}
<p class="lead">Bu qiymatlar sayt va botda ishlatiladi. Bo'sh qoldirsangiz standart matn qoladi.
Har bir o'zgarish Neon bazasida saqlanadi.</p>
<form method="post" action="{base}/settings">
  <input type="hidden" name="csrf" value="{csrf}">
  <div class="settings-grid">{''.join(fields)}</div>
  <div class="row" style="margin-top:18px">
    <button>Saqlash</button>
    <a class="btn ghost" href="{base}/settings">Bekor qilish</a>
  </div>
</form>
<form method="post" action="{base}/settings/reset" style="margin-top:22px"
      onsubmit="return confirm('Standart matnlarga qaytarilsinmi?')">
  <input type="hidden" name="csrf" value="{csrf}">
  <button class="danger">Standart qiymatlarni tiklash</button>
  <span class="muted small">Hech qanday ma'lumot o'chmaydi — faqat matnlar tiklanadi.</span>
</form>"""
        return HTMLResponse(layout("Sayt matni va narxlar", body, user=read_session(session_of(request))["u"], csrf=csrf_token(request)))

    @app.post(f"{base}/settings")
    async def admin_settings_save(request: Request):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        form = await request.form()
        if guard(request, str(form.get("csrf") or "")):
            return RedirectResponse(f"{base}/settings?error=CSRF", status_code=303)
        await services.save_settings({str(k): str(v) for k, v in form.items()})
        return RedirectResponse(f"{base}/settings?flash=Saqlandi", status_code=303)

    @app.post(f"{base}/settings/reset")
    async def admin_settings_reset(request: Request, csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/settings?error=CSRF", status_code=303)
        await services.reset_settings()
        return RedirectResponse(f"{base}/settings?flash=Standart+qiymatlar+tiklandi", status_code=303)

    # ── supports ─────────────────────────────────────────────────────────────
    @app.get(f"{base}/supports", response_class=HTMLResponse)
    async def admin_supports(request: Request, flash: str = ""):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        rows_data = await services.list_supports()
        csrf = csrf_token(request)
        rows = "".join(
            f"""<tr>
<td><b>@{E(r['username'])}</b></td><td>{E(r['name'])}</td><td class="muted small">{E(r.get('role') or '—')}</td>
<td><span class="badge {'answered' if r['is_online'] else 'closed'}">{'online' if r['is_online'] else 'offline'}</span></td>
<td><form method="post" action="{base}/supports/{r['id']}/toggle" style="display:inline">
<input type="hidden" name="csrf" value="{csrf}"><button class="ghost">Almashtirish</button></form>
<form method="post" action="{base}/supports/{r['id']}/delete" style="display:inline"
 onsubmit="return confirm('O\\'chirilsinmi?')"><input type="hidden" name="csrf" value="{csrf}">
<button class="danger">×</button></form></td></tr>"""
            for r in rows_data
        )
        body = f"""{f'<div class="ok">{E(flash)}</div>' if flash else ''}
<p class="lead">/support buyrug'i shu ro'yxatni 5 tadan sahifalab ko'rsatadi (inline ◀ ▶).</p>
<div class="card"><table><thead><tr><th>Username</th><th>Ism</th><th>Rol</th><th>Holat</th><th></th></tr></thead>
<tbody>{rows}</tbody></table></div>
<h2>Yangi support</h2>
<form method="post" action="{base}/supports" class="card">
  <input type="hidden" name="csrf" value="{csrf}">
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
    <label class="small muted">Username<input type="text" name="username" placeholder="veboxsupport" required></label>
    <label class="small muted">Ism<input type="text" name="name" placeholder="Vebox Support" required></label>
    <label class="small muted">Rol<input type="text" name="role" placeholder="Hosting"></label>
  </div>
  <div class="row" style="margin-top:12px"><button>Qo'shish</button></div>
</form>"""
        return HTMLResponse(layout("Supportlar", body, user=read_session(session_of(request))["u"], csrf=csrf_token(request)))

    @app.post(f"{base}/supports")
    async def admin_support_add(request: Request, username: str = Form(...), name: str = Form(...),
                                role: str = Form(""), csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/supports?error=CSRF", status_code=303)
        await services.add_support(username, name, role)
        return RedirectResponse(f"{base}/supports?flash=Qo%27shildi", status_code=303)

    @app.post(f"{base}/supports/{{sid}}/toggle")
    async def admin_support_toggle(request: Request, sid: int, csrf: str = Form("")):
        if not require(request) or guard(request, csrf):
            return RedirectResponse(f"{base}/supports", status_code=303)
        await services.toggle_support(sid)
        return RedirectResponse(f"{base}/supports", status_code=303)

    @app.post(f"{base}/supports/{{sid}}/delete")
    async def admin_support_delete(request: Request, sid: int, csrf: str = Form("")):
        if not require(request) or guard(request, csrf):
            return RedirectResponse(f"{base}/supports", status_code=303)
        await services.delete_support(sid)
        return RedirectResponse(f"{base}/supports?flash=O%27chirildi", status_code=303)

    # ── logs & system ────────────────────────────────────────────────────────
    @app.get(f"{base}/logs", response_class=HTMLResponse)
    async def admin_logs(request: Request):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        rows = await services.recent_log(60)
        body_rows = "".join(
            f'<tr><td class="muted small">{E(str(r["direction"]))}</td><td class="muted small">{E(str(r.get("kind") or ""))}</td>'
            f'<td class="idea">{E((r.get("body") or "")[:300])}</td></tr>'
            for r in rows
        ) or EMPTY_ROW
        body = f"""<p class="lead">Kelgan g'oyalar va yuborilgan javoblar jurnali.</p>
<div class="card"><table><thead><tr><th>Yo'nalish</th><th>Turi</th><th>Matn</th></tr></thead>
<tbody>{body_rows}</tbody></table></div>"""
        return HTMLResponse(layout("Jurnal", body, user=read_session(session_of(request))["u"], csrf=csrf_token(request)))

    @app.get(f"{base}/system", response_class=HTMLResponse)
    async def admin_system(request: Request, flash: str = ""):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        ok, ms = await services.health_db()
        cfg = settings()
        csrf = csrf_token(request)
        bot_state = "ulangan" if cfg.bot_token else "ulanmagan (TELEGRAM_BOT_TOKEN)"
        body = f"""{f'<div class="ok">{E(flash)}</div>' if flash else ''}
<p class="lead">Server, baza, bot va kesh holati.</p>
<div class="card">
<div class="row">
  <span class="badge {'answered' if ok else 'closed'}">baza: {ms} ms</span>
  <span class="badge">{E('production' if cfg.is_production else 'dev (sqlite)')}</span>
  <span class="badge">cache: {cfg.cache_ttl_s}s</span>
  <span class="badge">bot: {E(bot_state)}</span>
</div>
<p class="small muted" style="margin-top:12px">
  Standart sozlamalar: rate limit {cfg.ideas_per_hour} g'oya/soat, {cfg.contact_per_hour} kontakt/soat,
  login {cfg.login_attempts_per_15m}/15 daqiqa. Gradio Space 48 soat harakatsizlikdan keyin uxlaydi —
  birinchi so'rov uni uyg'otadi, sayt esa statik bo'lib qolaveradi.
</p>
<form method="post" action="{base}/system/bot" style="margin-top:12px">
  <input type="hidden" name="csrf" value="{csrf}">
  <button>Bot profilini va buyruqlarni sozlash (5 til)</button>
  <span class="muted small">ism · bio · tavsif · /buyruqlar</span>
</form>
<form method="post" action="{base}/system/webhook" style="margin-top:12px">
  <input type="hidden" name="csrf" value="{csrf}">
  <button class="ghost">Telegram webhook'ni qayta ulash</button>
  <span class="muted small">{E(cfg.public_base_url)}/telegram/webhook</span>
</form>
</div>
<h2>Kalitlar (faqat mavjudligi ko'rinadi)</h2>
<div class="card"><table><tbody>
<tr><td>DATABASE_URL</td><td>{'✅' if cfg.database_url else '❌ (sqlite)'}</td></tr>
<tr><td>TELEGRAM_BOT_TOKEN</td><td>{'✅' if cfg.bot_token else '❌'}</td></tr>
<tr><td>WEBHOOK_SECRET</td><td>{'✅' if cfg.webhook_secret else '❌'}</td></tr>
<tr><td>ADMIN_PASSWORD</td><td>{'✅' if cfg.admin_password else '⚠️ sozlanmagan (dev)'}</td></tr>
</tbody></table></div>"""
        return HTMLResponse(layout("Tizim", body, user=read_session(session_of(request))["u"], flash=flash, csrf=csrf_token(request)))

    @app.post(f"{base}/system/bot")
    async def admin_bot_setup(request: Request, csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/system?error=CSRF", status_code=303)
        from .bot_setup import configure_bot

        report = await configure_bot(settings().bot_username)
        ok = not report.get("errors")
        return RedirectResponse(
            f"{base}/system?flash=" + ("Bot+sozlandi+(5+til)" if ok else "Bot+sozlanmadi"),
            status_code=303,
        )

    @app.post(f"{base}/system/webhook")
    async def admin_webhook(request: Request, csrf: str = Form("")):
        if not require(request):
            return RedirectResponse(base, status_code=303)
        if guard(request, csrf):
            return RedirectResponse(f"{base}/system?error=CSRF", status_code=303)
        ok = await bot.set_webhook(settings().public_base_url)
        return RedirectResponse(f"{base}/system?flash=" + ("Webhook+ulandi" if ok else "Webhook+ulanmadi"), status_code=303)
