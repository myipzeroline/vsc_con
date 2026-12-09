import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import { getAdmin, sameOrigin } from '@/lib/auth';
import { getSettings } from '@/lib/content';
import { getCatalog, placeLabel, toEntry, typeLabel } from '@/lib/site-data';
import { assistantEnabled, companyFacts } from '@/lib/assistant';
import { rateLimited } from '@/lib/inquiries';
import { responsive } from '@/lib/images';
import { DraftError, draftWarnings, pickPhotos, requestDraft, toDraft, writerBrief, writerSystem, type ProjectFacts } from '@/lib/writer';

export const dynamic = 'force-dynamic';

const input = z.object({
  title: z.string().trim().min(3).max(300),
  body: z.string().max(50_000).default(''),
  date: z.string().max(100).default(''),
  path: z.string().max(700).default('/'),
  image: z.string().max(2000).default(''),
  images: z.array(z.string().max(2000)).max(2000).default([]),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
let client: Anthropic | undefined;

// Photos reach the model as JPEG at most 1280px on the long edge: enough to tell machines and ground
// apart, at roughly 1,200 tokens each. A photo that cannot be read is skipped, not fatal.
async function loadPhotos(urls: string[]) {
  const loaded = await Promise.all(urls.map(async url => {
    try {
      let raw: Buffer;
      if (url.startsWith('/media/')) {
        raw = await readFile(path.join(process.cwd(), 'data/uploads', path.basename(url)));
      } else {
        const res = await fetch(responsive(url, '').src, { signal: AbortSignal.timeout(15_000) });
        if (!res.ok) return undefined;
        raw = Buffer.from(await res.arrayBuffer());
      }
      const jpeg = await sharp(raw, { limitInputPixels: 100_000_000 }).rotate()
        .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
      return { url, data: jpeg.toString('base64') };
    } catch {
      return undefined;
    }
  }));
  return loaded.filter((p): p is { url: string; data: string } => Boolean(p));
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail('ไม่อนุญาตคำขอนี้', 403);
  const admin = await getAdmin();
  if (!admin) return fail('กรุณาเข้าสู่ระบบ', 401);
  if (!assistantEnabled()) return fail('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY บนเซิร์ฟเวอร์ จึงยังใช้ AI เขียนเนื้อหาไม่ได้', 503);
  if (rateLimited(`writer:${admin.id}`, 30)) return fail('ใช้ AI บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่', 429);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('ใส่หัวข้อผลงานอย่างน้อย 3 ตัวอักษรก่อน', 400);
  const { title, body, date, path: pagePath, image, images } = parsed.data;

  // Read the title the way the public site will, so the draft states the same type, size and place.
  const [site, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const entry = toEntry({ id: 'draft', path: pagePath, title, category: 'project', description: '', body, image, images, links: [], videos: [], published: false, sourceUrl: '', date, sortOrder: 0 });
  const facts: ProjectFacts = {
    title, workType: typeLabel(entry.type), sizes: entry.sizes, place: placeLabel(entry.location), institution: entry.institution,
    delivered: entry.dateLabel || undefined, existingText: entry.paragraphs.join('\n\n').slice(0, 4000) || undefined,
    record: {
      total: catalog.stats.projects,
      sameType: catalog.stats.byType.find(t => t.key === entry.type)?.count,
      district: entry.location?.amphoe,
      sameDistrict: catalog.stats.byAmphoe.find(([amphoe]) => amphoe === entry.location?.amphoe)?.[1],
    },
  };
  const photos = await loadPhotos(pickPhotos(image, images));
  const content: Anthropic.ContentBlockParam[] = [
    ...photos.flatMap((p, i): Anthropic.ContentBlockParam[] => [
      { type: 'text', text: `Photo ${i + 1}` },
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p.data } },
    ]),
    { type: 'text', text: writerBrief(facts, photos.length) },
  ];

  const system = writerSystem(companyFacts(site, catalog));
  const warnings = draftWarnings({ place: facts.place, workType: facts.workType, photos: photos.length });

  // A draft can take about a minute and proxies close idle connections at around 60 s, so a space
  // goes out every 10 s while Claude writes. Leading whitespace is valid JSON: the admin still reads
  // the body with response.json(). Failures from here on arrive as { error } in that body.
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => { try { controller.enqueue(encoder.encode(text)); } catch { /* the admin left */ } };
      const beat = setInterval(() => send(' '), 10_000);
      try {
        client ??= new Anthropic();
        const draft = await requestDraft(client, system, content, request.signal);
        send(JSON.stringify({ ...toDraft(draft, photos.map(p => p.url)), warnings }));
      } catch (error) {
        if (!request.signal.aborted) send(JSON.stringify({ error: failure(error) }));
      } finally {
        clearInterval(beat);
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}

function failure(error: unknown) {
  if (error instanceof DraftError) {
    return error.reason === 'refusal' ? 'AI เขียนเนื้อหาจากหัวข้อนี้ไม่ได้ ลองปรับหัวข้อแล้วกดใหม่' : 'AI เขียนไม่เสร็จ กรุณากดใหม่อีกครั้ง';
  }
  console.error('writer failed', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
  const busy = error instanceof Anthropic.RateLimitError || (error instanceof Anthropic.APIError && (error.status ?? 0) >= 500);
  return busy ? 'บริการ AI มีผู้ใช้มากในขณะนี้ กรุณาลองใหม่ในอีกสักครู่' : 'AI ขัดข้องชั่วคราว กรุณาลองใหม่';
}
