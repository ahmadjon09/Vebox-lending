import { SITE_URL, SITE_NAME, SERVICE_SLUGS, CONTACT } from '@/lib/site';
import { getProjects, getProjectContent } from '@/lib/projects';
import { getTranslations } from 'next-intl/server';

/**
 * /llms-full.txt — the whole public site as one markdown document.
 * Built at build time; safe for crawlers (static, cacheable, no JS).
 */
export const dynamic = 'force-static';

export async function GET() {
  const out: string[] = [];
  const home = await getTranslations({ locale: 'uz', namespace: 'hero' });
  const faq = await getTranslations({ locale: 'uz', namespace: 'faq' });
  const svc = await getTranslations({ locale: 'uz', namespace: 'services' });

  out.push(`# ${SITE_NAME} — full site text (uz)`);
  out.push('');
  out.push(`> ${home('lead')}`);
  out.push('');
  out.push(`Contact: ${CONTACT.phoneDisplay} · ${CONTACT.email} · ${CONTACT.telegram1}`);
  out.push(`Bot: ${CONTACT.botUrl}`);
  out.push('');

  out.push('## Services');
  for (const slug of SERVICE_SLUGS) {
    out.push(`### ${svc(`${slug}.title`)}`);
    out.push(svc(`${slug}.lead`));
    const points = svc.raw(`${slug}.points`) as Array<{ title: string; text: string }>;
    for (const p of points) out.push(`- **${p.title}** — ${p.text}`);
    out.push(`Stack: ${(svc.raw(`${slug}.stack`) as string[]).join(', ')}`);
    out.push(`URL: ${SITE_URL}/uz/services/${slug}`);
    out.push('');
  }

  out.push('## FAQ');
  for (const item of faq.raw('items') as Array<{ q: string; a: string }>) {
    out.push(`### ${item.q}`);
    out.push(item.a);
    out.push('');
  }

  out.push('## Portfolio');
  for (const p of getProjects()) {
    const c = getProjectContent(p, 'uz');
    out.push(`### ${c.title} (${c.category})`);
    out.push(c.description);
    out.push(`Live: ${p.url}`);
    out.push(`Case: ${SITE_URL}/uz/projects/${p.slug}`);
    out.push('');
  }

  return new Response(out.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
