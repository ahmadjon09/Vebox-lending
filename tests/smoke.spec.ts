import { test, expect } from '@playwright/test';

/** Collect console errors for the duration of a page visit. */
async function visit(page: import('@playwright/test').Page, url: string) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(url, { waitUntil: 'networkidle' });
  return errors;
}

test.describe('smoke: core pages', () => {
  test('home renders hero, services and projects', async ({ page }) => {
    const errors = await visit(page, '/uz');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('navigation').first()).toBeVisible();
    await expect(page.locator('#home-services')).toBeAttached();
    await expect(page.locator('#home-projects')).toBeAttached();
    expect(errors, `console errors: ${errors.join(' | ')}`).toHaveLength(0);
  });

  test('root redirects to a locale', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/(uz|ru|en)/);
  });

  test('all main routes return 200', async ({ page }) => {
    const routes = [
      '/uz', '/ru', '/en',
      '/uz/services', '/uz/services/web-apps',
      '/uz/projects', '/uz/projects/chess',
      '/uz/process', '/uz/faq', '/uz/contact', '/uz/privacy',
    ];
    for (const route of routes) {
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), route).toBe(200);
    }
  });

  test('404 page renders designed not-found', async ({ page }) => {
    const res = await page.goto('/uz/definitely-not-a-page');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/404/);
  });

  test('sitemap and robots are reachable', async ({ request }) => {
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect((await sitemap.text()).includes('<urlset')).toBeTruthy();
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect((await robots.text()).includes('sitemap.xml')).toBeTruthy();
  });
});

test.describe('smoke: i18n', () => {
  test('language switcher keeps the page and sets cookie', async ({ page }) => {
    await page.goto('/uz/projects');
    await page.getByRole('button', { name: 'RU' }).first().click();
    await expect(page).toHaveURL(/\/ru\/projects/, { timeout: 15_000 });
    const cookies = await page.context().cookies();
    expect(cookies.find((c) => c.name === 'NEXT_LOCALE')?.value).toBe('ru');
  });

  test('hreflang and canonical present', async ({ page }) => {
    await page.goto('/ru/faq');
    const langs = await page.$$eval('link[rel="alternate"]', (els) =>
      els.map((e) => e.getAttribute('hreflang')),
    );
    expect(langs).toContain('uz');
    expect(langs).toContain('ru');
    expect(langs).toContain('en');
    expect(langs).toContain('x-default');
    const canonical = await page.$eval('link[rel="canonical"]', (e) =>
      e.getAttribute('href'),
    );
    expect(canonical).toContain('/ru/faq');
  });
});

/** Dispatch a real ClipboardEvent('paste') — keyboard.insertText is truncated by maxLength. */
async function pasteInto(page: import('@playwright/test').Page, text: string) {
  await page.evaluate((value) => {
    const input = document.activeElement as HTMLInputElement | null;
    const dt = new DataTransfer();
    dt.setData('text/plain', value);
    (input ?? document.querySelector('input[data-idx="0"]')!).dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
    );
  }, text);
}

test.describe('smoke: contact form', () => {
  test('phone input validates operator and enables submit', async ({ page }) => {
    await page.goto('/uz/contact');
    const submit = page.getByRole('button', { name: /Yuborish/ });
    await expect(submit).toBeDisabled();

    // full paste with an invalid operator code (11 ...)
    const cells = page.locator('input[data-idx]');
    await cells.nth(0).focus();
    await pasteInto(page, '+998 11 234 56 78');
    await expect(page.getByText(/operator kodi/i).first()).toBeVisible();
    await expect(submit).toBeDisabled();

    // fix to a valid operator code (90 ...)
    await cells.nth(0).click();
    await page.keyboard.type('90', { delay: 40 });
    await expect(submit).toBeEnabled();
    await expect(page.getByText(/to'g'ri/i).first()).toBeVisible();
  });

  test('paste distributes digits correctly', async ({ page }) => {
    await page.goto('/ru/contact');
    const cells = page.locator('input[data-idx]');
    await cells.nth(0).focus();
    await pasteInto(page, '+998 94 996 51 54');
    await expect(cells.nth(0)).toHaveValue('9');
    await expect(cells.nth(1)).toHaveValue('4');
    await expect(cells.nth(8)).toHaveValue('4');
    const submit = page.getByRole('button', { name: /Отправить/ });
    await expect(submit).toBeEnabled();
  });

  test('honeypot field exists, hidden from humans and machines', async ({ page }) => {
    await page.goto('/en/contact');
    const hp = page.locator('#hp-website');
    await expect(hp).toHaveCount(1);
    await expect(hp).toHaveAttribute('tabindex', '-1');
    await expect(hp).toHaveAttribute('aria-hidden', 'true');
    // positioned off-screen (outside the viewport)
    const box = await hp.boundingBox();
    expect(box === null || box.x < 0 || (box?.width ?? 99) <= 1).toBeTruthy();
  });
});

test.describe('smoke: accessibility & layout', () => {
  test('no horizontal overflow on mobile', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile only');
    for (const route of ['/uz', '/uz/projects', '/uz/contact', '/uz/services/saas']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, route).toBeLessThanOrEqual(1);
    }
  });

  test('skip link and focusable main', async ({ page }) => {
    await page.goto('/uz');
    await expect(page.locator('a[href="#main"]').first()).toBeAttached();
    await expect(page.locator('main#main')).toBeAttached();
  });

  test('single h1 per page', async ({ page }) => {
    for (const route of ['/uz', '/uz/services', '/uz/projects/chess', '/uz/privacy']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const count = await page.locator('h1').count();
      expect(count, route).toBe(1);
    }
  });

  test('faq accordion opens', async ({ page }) => {
    await page.goto('/en/faq');
    const trigger = page.getByRole('button', { name: /price/i }).first();
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-state="open"] p').first()).toBeVisible();
  });
});

test.describe('smoke: visual', () => {
  test('capture desktop screenshots of key pages', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    test.skip(testInfo.project.name !== 'desktop-chromium', 'one project is enough');
    for (const route of [
      '/uz', '/ru', '/en',
      '/uz/services', '/uz/projects', '/uz/projects/chess',
      '/uz/process', '/uz/contact',
    ]) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(900); // let shaders/animation settle
      const name = route.replace(/\//g, '_');
      await page.screenshot({ path: `test-results/visual/${name}.png`, fullPage: false });
    }
  });
});
