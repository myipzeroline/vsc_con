// AI drafting for project pages. The owner types a title and uploads photos; Claude writes the
// search title, meta description, body and photo descriptions from those facts alone.
// No local imports, so the tests load this file directly.
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

export const BRAND = 'เวสสุวรรณ คอนสตรัคชั่น';
export const MAX_PHOTOS = 6;
export const WRITER_MODEL = 'claude-opus-5-5';

const UPLOAD = /^\/media\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
const CDN = /^https:\/\/irp\.cdn-website\.com\/[^\s?#]+\.(?:jpe?g|png|webp)$/i;

// Cover first, each photo once, and only photos the server itself can read: admin uploads and the
// legacy CDN. Anything else could fail the whole request.
export function pickPhotos(cover: string, images: string[]) {
  return [...new Set([cover, ...images])].filter(url => UPLOAD.test(url) || CDN.test(url)).slice(0, MAX_PHOTOS);
}

// Byte-stable for a given set of company facts, so the API can cache it between drafts.
export function writerSystem(companyFacts: string) {
  return [
    'You write the project pages of the website of บริษัท เวสสุวรรณ คอนสตรัคชั่น (1984) จำกัด, a construction contractor and machinery rental company in Phayao, Thailand. Each page reports one delivered project.',
    'Readers are landowners, government agencies, cooperatives and contractors in Phayao, Chiang Rai and nearby provinces. They reach these pages by searching Google in Thai for a contractor near them, and decide from them whether to ask this company for a quotation.',
    'Write natural Thai, the way a capable Thai site engineer writes a short report for clients: plain, specific and confident, without hype. Use the words people search with, such as ถมดิน ถมที่ ปรับพื้นที่ ขุดสระ ขุดลอก ทำถนน ลานคอนกรีต รถแม็คโคร, where they fit the work.',
    '',
    'Truth comes first:',
    '- State only what the project facts, the photos or <company_facts> support. Never invent quantities, areas, depths, volumes, durations, dates, budgets, prices, client names, crew sizes, machine counts, brands, models, soil types or results.',
    '- From the photos, describe only what is clearly visible: machines by type (รถขุด, รถบดสั่นสะเทือน, รถเกรดเดอร์, รถบรรทุก and so on), the ground, structures and surroundings. Leave out anything you are unsure of. Do not say which day or stage a photo shows.',
    '- Company practice from <company_facts> (a site survey before quoting, engineers supervising, its own machinery) may be described as how the company works, not as something done on this particular job unless the project facts say so.',
    '- No superlatives or guarantees (ที่สุด, อันดับ 1, รับประกัน, มาตรฐานสูงสุด), no prices or costs, and no time frames.',
    '- Existing text, when given, may be the owner\'s notes or an older version of the page. Use the facts in it, rewrite it freely, and drop boilerplate and contact details.',
    '',
    'Search:',
    '- The main search phrase is the kind of work plus the place, for example "ถมดิน พะเยา" or "ทำถนน ดอกคำใต้". Use it naturally in seoTitle, in description and early in the first paragraph. Name the ตำบล, อำเภอ and จังหวัด as given. No keyword stuffing: no phrase more than twice in the body.',
    '- seoTitle: the search-result title without the company name, which the website appends. About 30 to 45 Thai characters, work and place first. Example: "ถมดินสร้างบ้าน 2 ไร่ ต.บ้านต๋อม เมืองพะเยา".',
    '- description: the Google snippet, 90 to 150 Thai characters in one or two sentences: what was done and where, ending with an invitation such as ขอใบเสนอราคาฟรี.',
    '- paragraphs: 3 to 5 paragraphs, 700 to 1,400 Thai characters in all. First, what was delivered, where and for whom, with size and date when given. Then what the photos show of the work. Then how the company handles this kind of work, from <company_facts>, and its record in this district from the numbers given. Last, one or two sentences inviting readers with similar land or projects nearby to ask for a free quotation. No headings, lists, emoji, phone numbers or URLs: the page already shows the contact buttons. Do not repeat the title as a paragraph.',
    '- photos: one entry for each photo you were given, by its number: a Thai description of what it shows, at most about 100 characters, naming the work and place once where natural. Do not begin with ภาพ or รูป.',
    '',
    companyFacts,
  ].join('\n');
}

export type ProjectFacts = {
  title: string; workType?: string; sizes: string[]; place?: string; institution?: string; delivered?: string; existingText?: string;
  record: { total: number; sameType?: number; district?: string; sameDistrict?: number };
};

export function writerBrief(f: ProjectFacts, photos: number) {
  const r = f.record;
  const record = `Company record on this website: ${r.total} delivered projects`
    + (f.workType && r.sameType ? `, ${r.sameType} of them ${f.workType}` : '')
    + (r.district && r.sameDistrict ? `, ${r.sameDistrict} in อ.${r.district}` : '') + '.';
  return [
    '<project>',
    `Title typed by the owner: ${f.title}`,
    f.workType && `Work type: ${f.workType}`,
    f.sizes.length > 0 && `Size stated in the title: ${f.sizes.join(', ')}`,
    f.place && `Place: ${f.place}`,
    f.institution && `Agency or client named: ${f.institution}`,
    f.delivered && `Delivered: ${f.delivered}`,
    record,
    f.existingText && `Existing text:\n${f.existingText}`,
    '</project>',
    photos > 0 ? `Photos 1–${photos} from the site are attached above, in order.` : 'There are no photos: write from the facts alone and return an empty photos list.',
    'Write the page.',
  ].filter(Boolean).join('\n');
}

export const draftSchema = z.object({
  seoTitle: z.string().describe('Search-result title without the company name: about 30 to 45 Thai characters, work and place first.'),
  description: z.string().describe('Meta description for Google: 90 to 150 Thai characters.'),
  paragraphs: z.array(z.string()).describe('The page body: 3 to 5 Thai paragraphs.'),
  photos: z.array(z.object({
    photo: z.number().describe('The whole photo number given in the input, starting at 1.'),
    alt: z.string().describe('What the photo shows, in Thai, at most about 100 characters.'),
  })).describe('One entry for each photo given.'),
});
export type DraftOutput = z.infer<typeof draftSchema>;
export type Draft = { seoTitle: string; description: string; body: string; imageAlts: Record<string, string> };

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

export function toDraft(out: DraftOutput, photos: string[]): Draft {
  // The page title carries the company name exactly once, whatever the model wrote.
  const title = oneLine(out.seoTitle).replace(/\s*[|｜:–—-]?\s*(?:บริษัท\s*)?เวสสุวรรณ.*$/, '').trim();
  const imageAlts: Record<string, string> = {};
  for (const { photo, alt } of out.photos) {
    const url = photos[photo - 1];
    const text = oneLine(alt).slice(0, 200);
    if (url && text) imageAlts[url] = text;
  }
  return {
    seoTitle: title ? `${title} | ${BRAND}` : '',
    description: oneLine(out.description),
    body: out.paragraphs.map(p => p.trim()).filter(Boolean).join('\n\n'),
    imageAlts,
  };
}

export function draftWarnings(f: { place?: string; workType?: string; photos: number }) {
  return [
    !f.place && 'ไม่พบชื่อตำบลหรืออำเภอในหัวข้อ ผลงานนี้จะไม่ขึ้นบนแผนที่ เพิ่มได้ เช่น ต.บ้านต๋อม อ.เมืองพะเยา',
    !f.workType && 'ระบบยังไม่รู้ประเภทงานจากหัวข้อ ใส่คำอย่าง ถมดิน ถนน ขุดสระ เคลียร์พื้นที่ กำแพงกันดิน หรืออาคาร',
    f.photos === 0 && 'ยังไม่มีรูปที่ AI อ่านได้ เนื้อหาจึงเขียนจากหัวข้ออย่างเดียว และผลงานที่ไม่มีรูปจะไม่ขึ้นหน้าแรก',
  ].filter((w): w is string => Boolean(w));
}

export class DraftError extends Error {
  reason: 'refusal' | 'incomplete';
  constructor(reason: 'refusal' | 'incomplete') {
    super(`draft ${reason}`);
    this.reason = reason;
  }
}

// The stable instructions and company facts sit in a cached system prefix; the photos and the
// project brief ride in the user turn after it.
export async function requestDraft(client: Anthropic, system: string, content: Anthropic.ContentBlockParam[], signal?: AbortSignal): Promise<DraftOutput> {
  const response = await client.messages.parse({
    model: WRITER_MODEL,
    max_tokens: 16000,
    output_config: { effort: 'medium', format: zodOutputFormat(draftSchema) },
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content }],
  }, { signal });
  if (response.stop_reason === 'refusal') throw new DraftError('refusal');
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) throw new DraftError('incomplete');
  return response.parsed_output;
}
