import { getSettings } from '@/lib/content';
import { getCatalog, placeLabel } from '@/lib/site-data';
import { absoluteUrl } from '@/lib/seo';
import { faqs } from '@/lib/faq';

export const dynamic = 'force-dynamic';

// A plain-text map of the company for AI assistants and AI search (llmstxt.org format).
export async function GET() {
  const [site, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const { stats } = catalog;
  const c = site.contact;
  const years = stats.byYear.map(([y]) => y + 543);
  const notable = catalog.projects.filter(e => e.institution || e.sizes.length).slice(0, 15);
  const text = [
    `# ${site.brand.name} (${site.brand.english})`,
    '',
    `> บริษัท เวสสุวรรณ คอนสตรัคชั่น (1984) จำกัด รับเหมาก่อสร้าง ถมดิน ขุดลอก งานถนนและลานคอนกรีต และให้เช่าเครื่องจักรก่อสร้าง ในจังหวัดพะเยา เชียงราย และจังหวัดใกล้เคียง สำนักงานและลานเครื่องจักรอยู่ที่ ${c.address}`,
    '',
    `- ผลงานที่มีรายงานในเว็บไซต์: ${stats.projects} งาน (ปี พ.ศ. ${years[0]}–${years[years.length - 1]}) ระบุพื้นที่ได้ ${stats.located} งาน`,
    `- อำเภอที่มีผลงานมากที่สุด: ${stats.byAmphoe.slice(0, 4).map(([a, n]) => `อ.${a} (${n})`).join(', ')}`,
    `- หน่วยงานที่ระบุในรายงานผลงาน: ${stats.institutions.slice(0, 8).map(([n]) => n).join(', ')}`,
    `- ${site.sections.contactIntro}`,
    `- ติดต่อ: โทร ${c.phone} · อีเมล ${c.email}${c.line ? ` · LINE ${c.line}` : ''} · ขอใบเสนอราคา ${absoluteUrl('/contact')}`,
    '',
    '## บริการ',
    ...site.services.map(s => `- [${s.title}](${absoluteUrl(s.href)}): ${s.description}`),
    '',
    '## เครื่องจักรให้เช่า',
    ...catalog.fleet.map(f => `- [${f.label}](${absoluteUrl(f.rental || '/equipment')})`),
    '',
    '## ผลงาน',
    `- [ผลงานทั้งหมดพร้อมแผนที่และตัวกรอง](${absoluteUrl('/projects')}): ค้นหาตามประเภทงาน ปี และอำเภอ`,
    ...notable.map(e => `- [${e.short}](${absoluteUrl(e.path)}): ${[placeLabel(e.location), e.dateLabel, e.sizes.join(' '), e.institution].filter(Boolean).join(' · ')}`),
    '',
    '## คำถามที่พบบ่อย',
    ...faqs(site, stats, catalog.fleet).map(f => `- ${f.q}: ${f.a}`),
    '',
    '## Optional',
    `- [เกี่ยวกับบริษัท](${absoluteUrl('/company-profile')})`,
    `- [ข่าวสารและกิจกรรม](${absoluteUrl('/news')})`,
  ].join('\n');
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
