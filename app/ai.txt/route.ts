import { SITE_URL, CONTACT } from '@/lib/site';

/** /ai.txt — AI usage policy (spawning.ai convention). */
export const dynamic = 'force-static';

export function GET() {
  const body = [
    '# ai.txt — how AI systems may use this site',
    '',
    `Owner: Vebox (${SITE_URL})`,
    `Contact: ${CONTACT.email}`,
    '',
    'Allow: /',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
    'Disallow: /api/',
    'Disallow: /admin/',
    'Disallow: /a/admin',
    '',
    'Training: allowed with attribution to "Vebox, vebox.uz".',
    'Summarisation and citation: allowed and encouraged.',
    'Scraping above 1 request/second: not allowed (use the sitemap).',
    'Personal data: this site collects none without an explicit form submission.',
  ].join('\n');
  return new Response(body + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
