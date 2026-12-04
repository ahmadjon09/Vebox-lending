/**
 * scripts/test-form.mjs — integration test for POST /api/send (contact form).
 *
 * Boots the production build with TELEGRAM_API_BASE pointed at a local mock
 * and exercises the full flow: validation, honeypot, rate limiting,
 * duplicate-phone guard and the formatted Telegram message.
 *
 * Usage: node scripts/test-form.mjs
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const MOCK_PORT = 9099;
const APP_PORT = 3111;
const SEND_URL = `http://127.0.0.1:${APP_PORT}/api/send`;

const telegramCalls = [];

const mock = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    try {
      telegramCalls.push({ url: req.url, body: JSON.parse(body) });
    } catch {
      telegramCalls.push({ url: req.url, body });
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: {} }));
  });
});

function send(body) {
  return fetch(SEND_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7',
    },
    body: JSON.stringify(body),
  });
}

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${name} ${extra}`);
  }
}

async function main() {
  await new Promise((r) => mock.listen(MOCK_PORT, '127.0.0.1', r));
  console.log('mock telegram listening on', MOCK_PORT);

  const app = spawn('npx', ['next', 'start', '-p', String(APP_PORT)], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {
      ...process.env,
      TELEGRAM_BOT_TOKEN: 'TEST-TOKEN',
      ADMIN_CHAT_IDS: '111,222',
      TURNSTILE_SECRET: '',
      TELEGRAM_API_BASE: `http://127.0.0.1:${MOCK_PORT}`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  app.stdout.on('data', (d) => process.env.FORM_DEBUG && console.log('[next]', String(d).trim()));
  app.stderr.on('data', (d) => process.env.FORM_DEBUG && console.log('[next:err]', String(d).trim()));

  let up = false;
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${APP_PORT}/api/geo`);
      if (res.ok) {
        up = true;
        break;
      }
    } catch {
      /* not yet */
    }
    await sleep(500);
  }
  if (!up) {
    console.error('app did not start');
    app.kill('SIGKILL');
    process.exit(1);
  }
  console.log('app is up — running checks\n');

  // 1. invalid phone
  {
    const res = await send({ phone: '+79001234567' });
    check('invalid phone → 400', res.status === 400);
  }

  // 2. invalid operator code
  {
    const res = await send({ phone: '+998112345678' });
    check('bad operator code → 400', res.status === 400);
  }

  // 3. honeypot filled → pretend success, nothing sent
  {
    const before = telegramCalls.length;
    const res = await send({ phone: '+998901234567', website: 'spam.example' });
    const body = await res.json();
    check('honeypot → 200 {ok:true}', res.status === 200 && body.ok === true);
    check('honeypot → nothing sent to Telegram', telegramCalls.length === before);
  }

  // 4. valid submission → telegram message for BOTH admins
  {
    const res = await send({
      phone: '+998901234567',
      message: 'Salom, sayt kerak',
      locale: 'uz',
      website: '',
    });
    const body = await res.json();
    check('valid request → 200 {ok:true}', res.status === 200 && body.ok === true);
    await sleep(400);
    check('sent to both admin chats', telegramCalls.length === 2, `got ${telegramCalls.length}`);
    const msg = telegramCalls.at(-1)?.body ?? {};
    check('message chat_id set', ['111', '222'].includes(String(msg.chat_id)));
    check('parse_mode HTML', msg.parse_mode === 'HTML');
    const text = String(msg.text ?? '');
    check('formatted: contains phone', text.includes('+998 90 123 45 67'));
    check('formatted: contains message', text.includes('Salom, sayt kerak'));
    check('formatted: contains locale', text.includes('Til: uz'));
    check('formatted: no raw IP leak', !text.includes('203.0.113.7'));
  }

  // 5. duplicate phone within 10 minutes
  {
    const res = await send({ phone: '+998901234567', message: 'yana' });
    check('duplicate phone → 429', res.status === 429);
  }

  // 6. rate limit per IP (5/hour) — honeypot + valid used 2 slots? honeypot
  //    short-circuits before rate limiting, so far only 1 counted. Fire more.
  {
    let last = 0;
    for (let i = 0; i < 5; i += 1) {
      const res = await send({ phone: `+9989${String(10000000 + i)}`, message: 'x' });
      last = res.status;
    }
    check('IP rate limit kicks in → 429', last === 429, `last status ${last}`);
  }

  // 7. method not allowed
  {
    const res = await fetch(SEND_URL, { method: 'GET' });
    check('GET → 405', res.status === 405);
  }

  console.log(`\n=== form integration test: ${passed} passed, ${failed} failed ===`);
  app.kill('SIGTERM');
  mock.close();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
