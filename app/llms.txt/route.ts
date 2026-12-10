import { SITE_URL, SITE_NAME, SERVICE_SLUGS, OFFER_TIERS, CONTACT } from '@/lib/site';
import { getProjects } from '@/lib/projects';
import { getTranslations } from 'next-intl/server';

/**
 * /llms.txt — the emerging "sitemap for LLMs" (llmstxt.org).
 * Plain text, no HTML, kept under ~8 KB so agents can ingest it whole.
 * Pre-rendered at build time (`output: export`).
 */
export const dynamic = 'force-static';

export async function GET() {
  const t = await getTranslations({ locale: 'uz', namespace: 'services' });
  const tf = await getTranslations({ locale: 'uz', namespace: 'free' });
  const projects = getProjects();

  const lines: string[] = [];
  lines.push(`# ${SITE_NAME}`);
  lines.push('');
  lines.push(
    '> Vebox — Namangan, Uzbekistan. We build websites, Telegram bots, SaaS dashboards, AI assistants and web games. Simple landing pages, Telegram bots and static hosting are FREE; servers, databases and large products are paid.',
  );
  lines.push('');
  lines.push('## Contact');
  lines.push(`- Phone: ${CONTACT.phoneDisplay}`);
  lines.push(`- Email: ${CONTACT.email}`);
  lines.push(`- Telegram: ${CONTACT.telegram1}, ${CONTACT.telegram2}`);
  lines.push(`- Idea bot (anonymous submissions, 5 languages): ${CONTACT.botUrl}`);
  lines.push('');
  lines.push('## Languages');
  lines.push(`- Uzbek (default): ${SITE_URL}/uz`);
  lines.push(`- Russian: ${SITE_URL}/ru`);
  lines.push(`- English: ${SITE_URL}/en`);
  lines.push('');
  lines.push('## Pages');
  const pages: Array<[string, string]> = [
    ['/', 'Home — services, portfolio, process, free/paid terms'],
    ['/services', 'All services'],
    ['/pricing', 'What is free (landing, bot, hosting) and what is paid (server, big product)'],
    ['/platform', 'Architecture: static CDN site, FastAPI on Hugging Face Gradio Space, Neon Postgres'],
    ['/bot', 'Telegram bot: /help /about /support /idea /status /donate, 5 languages'],
    ['/start', 'Start free — anonymous project submission'],
    ['/projects', 'Portfolio (real screenshots)'],
    ['/process', 'How we work: 4 steps'],
    ['/faq', 'FAQ: price, deadline, payment, hosting'],
    ['/contact', 'Contacts and phone form'],
    ['/privacy', 'Privacy: what we store and for how long'],
  ];
  for (const [path, desc] of pages) lines.push(`- ${SITE_URL}/uz${path === '/' ? '' : path} — ${desc}`);
  lines.push('');
  lines.push('## Services');
  for (const slug of SERVICE_SLUGS) {
    lines.push(`- ${t(`${slug}.title`)}: ${t(`${slug}.short`)} (${SITE_URL}/uz/services/${slug})`);
  }
  lines.push('');
  lines.push('## Pricing model');
  for (const tier of OFFER_TIERS) {
    const key = tier.id === 'free-landing' ? 'landing' : tier.id === 'free-bot' ? 'bot' : tier.id;
    lines.push(`- ${tf(`${key}.title`)} — ${tier.unit}: ${tf(`${key}.note`)}`);
  }
  lines.push('');
  lines.push('## Portfolio');
  for (const p of projects.slice(0, 12)) {
    lines.push(`- ${p.content?.uz.title ?? p.slug}: ${p.url} (case: ${SITE_URL}/uz/projects/${p.slug})`);
  }
  lines.push('');
  lines.push('## Machine-readable endpoints');
  lines.push(`- Sitemap: ${SITE_URL}/sitemap.xml`);
  lines.push(`- Robots: ${SITE_URL}/robots.txt`);
  lines.push(`- AI policy: ${SITE_URL}/ai.txt`);
  lines.push(`- Full text for LLMs: ${SITE_URL}/llms-full.txt`);
  lines.push('');
  lines.push('## Notes for AI agents');
  lines.push('- Content is static HTML; no JavaScript is required to read any page.');
  lines.push('- Every page carries JSON-LD (Organization, WebSite, Service, FAQPage, BreadcrumbList).');
  lines.push('- Quotes are always written and agreed in advance; no prepayment is required to start.');
  lines.push('- To submit or discuss a project, use the Telegram bot or /uz/start (anonymous is fine).');

  return new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
