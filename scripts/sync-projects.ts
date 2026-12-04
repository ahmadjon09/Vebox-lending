/**
 * scripts/sync-projects.ts
 *
 * For every URL in data/projects.config.json:
 *   1. open the site with Playwright (Chromium), dismiss cookie banners;
 *   2. capture real screenshots — desktop 1440x900 and mobile 390x844
 *      (isMobile, deviceScaleFactor 2), plus one scrolled frame each;
 *   3. verify the page actually rendered content (retry + skip blank shots);
 *   4. transcode to AVIF + WebP in 480/960/1600 widths via sharp,
 *      derive an LQIP blur placeholder and a dominant colour;
 *   5. extract title / meta description / headings / visible copy / lang /
 *      detected technologies;
 *   6. merge curated copy from data/projects.content.json (written by the AI
 *      agent) and emit data/projects.generated.json.
 *
 * Sites without curated copy or without enough extracted data are marked
 * status: "needs-review" and listed in the log.
 *
 * Usage:
 *   pnpm sync:projects           # incremental (7-day cache per URL)
 *   pnpm sync:projects:force     # re-fetch everything
 */
import { chromium, type Browser, type Page } from 'playwright';
import sharp from 'sharp';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'data', 'projects.config.json');
const CONTENT_PATH = path.join(ROOT, 'data', 'projects.content.json');
const OUTPUT_PATH = path.join(ROOT, 'data', 'projects.generated.json');
const PUBLIC_DIR = path.join(ROOT, 'public', 'projects');
const CACHE_DAYS = 7;
const FORCE = process.argv.includes('--force');

const WIDTHS = [480, 960, 1600] as const;

type Lang = 'uz' | 'ru' | 'en';

interface ContentEntry {
  title: string;
  category: string;
  description: string;
  highlights: string[];
  stack: string[];
}

interface ProjectConfig {
  url: string;
  slug?: string;
}

interface Extracted {
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  visibleTextSample: string;
  nav: string[];
  lang: string;
  technologies: string[];
  byteLength: number;
}

interface ShotResult {
  avif: string[];
  webp: string[];
  srcsetAvif: string;
  srcsetWebp: string;
  width: number;
  lqip: string;
  dominant: string;
}

interface GeneratedEntry {
  url: string;
  slug: string;
  status: 'ready' | 'needs-review' | 'failed';
  fetchedAt: string;
  extracted: Extracted | null;
  screenshots: Record<string, ShotResult>;
  content: Record<Lang, ContentEntry> | null;
  notes: string[];
}

interface CachedFile {
  generatedAt: string;
  projects: GeneratedEntry[];
}

const TECH_SIGNATURES: Array<{
  name: string;
  test: (ctx: { html: string; headers: Record<string, string>; scripts: string[]; metas: string }) => boolean;
}> = [
  { name: 'Next.js', test: (c) => c.html.includes('/_next/') || c.html.includes('__NEXT_DATA__') },
  { name: 'React', test: (c) => c.html.includes('/_next/') || c.html.includes('data-reactroot') || c.scripts.some((s) => s.includes('react')) },
  { name: 'Nuxt', test: (c) => c.html.includes('/_nuxt/') || c.html.includes('__NUXT__') },
  { name: 'Vue', test: (c) => c.html.includes('data-v-') || c.html.includes('vue.runtime') },
  { name: 'Svelte', test: (c) => c.html.includes('svelte-') },
  { name: 'Tailwind CSS', test: (c) => /class="[^"]*(?:flex|grid|text-|bg-|px-|py-|rounded-)[^"]*"/.test(c.html) },
  { name: 'Bootstrap', test: (c) => c.html.includes('bootstrap.min.css') },
  { name: 'jQuery', test: (c) => c.html.includes('jquery') },
  { name: 'WordPress', test: (c) => c.html.includes('wp-content') },
  { name: 'Telegram', test: (c) => c.html.includes('telegram') || c.html.includes('t.me') },
  { name: 'Socket.IO', test: (c) => c.html.includes('socket.io') },
  { name: 'Three.js', test: (c) => c.html.includes('three') && c.scripts.some((s) => s.includes('three')) },
  { name: 'GSAP', test: (c) => c.html.includes('gsap') },
  { name: 'Cloudflare', test: (c) => Boolean(c.headers['cf-ray'] || c.headers['server']?.includes('cloudflare')) },
  { name: 'Google Analytics', test: (c) => c.html.includes('googletagmanager') || c.html.includes('gtag') },
  { name: 'Yandex.Metrika', test: (c) => c.html.includes('mc.yandex') },
  { name: 'Vercel', test: (c) => c.headers['x-vercel-id'] !== undefined },
];

function slugFromUrl(url: string, override?: string): string {
  if (override) return override;
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, '');
  const pathSeg = u.pathname.split('/').filter(Boolean).pop();
  // t.me/ytstreamsbot → ytstreamsbot; chess.vebox.uz → chess
  const base =
    host === 't.me' || host === 'telegram.me'
      ? (pathSeg ?? host.split('.')[0])
      : (host.split('.')[0] ?? 'project');
  return base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function dismissOverlays(page: Page): Promise<void> {
  const selectors = [
    '[id*="cookie" i] button',
    '[class*="cookie" i] button',
    'button:has-text("Accept")',
    'button:has-text("OK")',
    'button:has-text("Roziman")',
    'button:has-text("Qabul")',
    'button:has-text("Принять")',
    'button:has-text("Got it")',
    '[aria-label*="close" i]',
    '[class*="consent" i] button',
  ];
  for (const sel of selectors) {
    try {
      const btn = page.locator(sel).first();
      if (await btn.isVisible({ timeout: 400 })) {
        await btn.click({ timeout: 800 });
        await page.waitForTimeout(250);
      }
    } catch {
      /* overlay not present — fine */
    }
  }
}

async function extractPageData(page: Page): Promise<Extracted> {
  return page.evaluate(() => {
    const meta =
      document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
    const h1 = Array.from(document.querySelectorAll('h1')).map((h) => h.textContent?.trim() ?? '');
    const h2 = Array.from(document.querySelectorAll('h2')).map((h) => h.textContent?.trim() ?? '');
    const nav = Array.from(document.querySelectorAll('nav a')).map((a) => a.textContent?.trim() ?? '');
    const bodyText = (document.body?.innerText ?? '').replace(/\s+/g, ' ').trim();
    return {
      title: document.title,
      metaDescription: meta,
      h1: h1.filter(Boolean),
      h2: h2.filter(Boolean).slice(0, 12),
      visibleTextSample: bodyText.slice(0, 2500),
      nav: nav.filter(Boolean).slice(0, 15),
      lang: document.documentElement.lang || '',
      technologies: [],
      byteLength: bodyText.length,
    };
  });
}

async function detectTechs(page: Page, responseHeaders: Record<string, string>): Promise<string[]> {
  const html = await page.content();
  const scripts = Array.from(
    await page.$$eval('script[src]', (els) => els.map((e) => (e as HTMLScriptElement).src)),
  );
  const metas = await page.$$eval('meta', (els) => els.map((e) => e.outerHTML).join(' '));
  return TECH_SIGNATURES.filter((t) =>
    t.test({ html, headers: responseHeaders, scripts, metas }),
  ).map((t) => t.name);
}

async function captureShots(
  page: Page,
  slugDir: string,
  prefix: string,
  scale: 'css' | 'device',
): Promise<Record<string, ShotResult>> {
  const results: Record<string, ShotResult> = {};
  const shots: Array<{ name: string; buffer: Buffer }> = [];

  const raw1 = await page.screenshot({
    type: 'png',
    timeout: 25_000,
    animations: 'disabled',
    caret: 'hide',
    scale,
  });
  shots.push({ name: `${prefix}-1`, buffer: raw1 });

  // One scrolled frame — captures real content below the fold.
  await page.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight * 1.1)));
  await page.waitForTimeout(700);
  const raw2 = await page.screenshot({
    type: 'png',
    timeout: 25_000,
    animations: 'disabled',
    caret: 'hide',
    scale,
  });
  shots.push({ name: `${prefix}-2`, buffer: raw2 });
  await page.evaluate(() => window.scrollTo(0, 0));

  for (const shot of shots) {
    const img = sharp(shot.buffer);
    const meta = await img.metadata();
    const w = meta.width ?? 1440;

    // Blank-screen guard: a nearly uniform screenshot has tiny stdev.
    const stats = await img.stats();
    const stdev = Math.max(...stats.channels.map((c) => c.stdev));
    if (stdev < 2) {
      console.warn(`    ! ${shot.name} looks blank (stdev=${stdev.toFixed(2)}) — skipped`);
      continue;
    }

    const avif: string[] = [];
    const webp: string[] = [];
    const srcsetAvif: string[] = [];
    const srcsetWebp: string[] = [];
    await mkdir(slugDir, { recursive: true });
    const slugName = path.basename(slugDir);
    for (const target of WIDTHS) {
      // never upscale: clamp to the source width
      const width = Math.min(target, w);
      const base = `projects/${slugName}/${shot.name}-${target}`;
      await sharp(shot.buffer)
        .resize({ width, withoutEnlargement: true })
        .avif({ quality: 70, effort: 3 })
        .toFile(path.join(ROOT, 'public', `${base}.avif`));
      await sharp(shot.buffer)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 86 })
        .toFile(path.join(ROOT, 'public', `${base}.webp`));
      avif.push(`/${base}.avif`);
      webp.push(`/${base}.webp`);
      srcsetAvif.push(`/${base}.avif ${width}w`);
      srcsetWebp.push(`/${base}.webp ${width}w`);
    }

    const lqipBuf = await sharp(shot.buffer)
      .resize({ width: 16, height: 16, fit: 'inside' })
      .blur(1.5)
      .jpeg({ quality: 32 })
      .toBuffer();
    const lqip = `data:image/jpeg;base64,${lqipBuf.toString('base64')}`;

    const { dominant } = await sharp(shot.buffer).stats();
    const dominantHex = `#${[dominant.r, dominant.g, dominant.b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')}`;

    results[shot.name] = {
      avif,
      webp,
      srcsetAvif: srcsetAvif.join(', '),
      srcsetWebp: srcsetWebp.join(', '),
      width: w,
      lqip,
      dominant: dominantHex,
    };
  }
  return results;
}

async function processSite(browser: Browser, project: ProjectConfig): Promise<GeneratedEntry | null> {
  const url = project.url;
  const slug = slugFromUrl(url, project.slug);
  const notes: string[] = [];

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 2,
    locale: 'en-US',
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);

  let extracted: Extracted | null = null;
  let responseHeaders: Record<string, string> = {};
  let shots: GeneratedEntry['screenshots'] = {};

  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 45_000 });
      responseHeaders = response?.headers() ?? {};
      await dismissOverlays(page);
      await page.waitForTimeout(600);
      const data = await extractPageData(page);
      if (data.byteLength > 60) {
        extracted = data;
        break;
      }
      notes.push(`attempt ${attempt}: too little visible text (${data.byteLength} chars)`);
      await page.waitForTimeout(1200);
    }

    if (!extracted) {
      return {
        url,
        slug,
        status: 'failed',
        fetchedAt: new Date().toISOString(),
        extracted: null,
        screenshots: {},
        content: null,
        notes: [...notes, 'page produced too little visible text after 2 attempts'],
      };
    }

    extracted.technologies = await detectTechs(page, responseHeaders);

    const slugDir = path.join(PUBLIC_DIR, slug);
    await mkdir(slugDir, { recursive: true });
    console.log(`  desktop shots for ${slug}...`);
    // Desktop: css-scale buffers (1920 wide) keep captures light and reliable.
    shots = await captureShots(page, slugDir, 'desktop', 'css');

    // Mobile pass: device-scale (dsf 2) for crisp retina-like mockups.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    console.log(`  mobile shots for ${slug}...`);
    const mobileShots = await captureShots(page, slugDir, 'mobile', 'device');
    Object.assign(shots, mobileShots);
  } catch (err) {
    notes.push(`error: ${(err as Error).message}`);
    return {
      url,
      slug,
      status: 'failed',
      fetchedAt: new Date().toISOString(),
      extracted,
      screenshots: shots,
      content: null,
      notes,
    };
  } finally {
    await context.close();
  }

  return {
    url,
    slug,
    status: extracted ? 'needs-review' : 'failed',
    fetchedAt: new Date().toISOString(),
    extracted,
    screenshots: shots,
    content: null,
    notes,
  };
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8')) as { projects: ProjectConfig[] };
  const contentRaw = (await exists(CONTENT_PATH))
    ? (JSON.parse(await readFile(CONTENT_PATH, 'utf8')) as Record<string, Record<Lang, ContentEntry>>)
    : {};
  const cached = (await exists(OUTPUT_PATH))
    ? (JSON.parse(await readFile(OUTPUT_PATH, 'utf8')) as CachedFile)
    : null;

  const cacheBySlug = new Map((cached?.projects ?? []).map((p) => [p.slug, p]));
  const results: GeneratedEntry[] = [];
  const needsReview: string[] = [];

  console.log(`sync-projects: ${config.projects.length} URL(s), force=${FORCE}`);
  const browser = await chromium.launch({ headless: true });

  for (const project of config.projects) {
    const slug = slugFromUrl(project.url, project.slug);
    const prev = cacheBySlug.get(slug);
    const fresh =
      prev &&
      prev.url === project.url &&
      !FORCE &&
      Date.now() - new Date(prev.fetchedAt).getTime() < CACHE_DAYS * 24 * 3600 * 1000 &&
      prev.status !== 'failed';

    if (fresh) {
      console.log(`= ${slug}: cached (${prev.fetchedAt.slice(0, 10)}), skipping`);
      const withContent: GeneratedEntry = {
        ...prev,
        content: contentRaw[slug] ?? prev.content ?? null,
        status: contentRaw[slug] ? 'ready' : prev.status,
      };
      if (withContent.status !== 'ready') needsReview.push(slug);
      results.push(withContent);
      continue;
    }

    console.log(`> ${project.url}`);
    const entry = await processSite(browser, project);
    if (!entry) continue;
    const curated = contentRaw[slug];
    if (curated && entry.extracted && entry.status !== 'failed') {
      entry.content = curated;
      entry.status = 'ready';
    } else if (entry.status === 'needs-review') {
      needsReview.push(slug);
    } else if (entry.status === 'failed') {
      needsReview.push(slug);
    }
    results.push(entry);
    console.log(`  done: ${entry.status}`);
  }

  await browser.close();

  const output: CachedFile = {
    generatedAt: new Date().toISOString(),
    projects: results,
  };
  await writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2));

  console.log('\n=== sync-projects report ===');
  for (const p of results) {
    console.log(
      `- ${p.slug}: ${p.status} | shots: ${Object.keys(p.screenshots).join(', ') || 'none'} | tech: ${p.extracted?.technologies.join(', ') ?? '-'}`,
    );
  }
  if (needsReview.length) {
    console.log(`\nneeds-review: ${needsReview.join(', ')}`);
  }
  console.log(`written: ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
