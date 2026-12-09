import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sameOrigin } from '@/lib/auth';
import { getSettings } from '@/lib/content';
import { getCatalog } from '@/lib/site-data';
import { rateLimited } from '@/lib/inquiries';
import { assistantEnabled, searchSite, systemPrompt } from '@/lib/assistant';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(1500) })).min(1).max(8),
});

const clientKey = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

let client: Anthropic | undefined;

export async function POST(request: Request) {
  if (!assistantEnabled()) return fail('ผู้ช่วย AI ยังไม่เปิดใช้งาน', 404);
  if (!sameOrigin(request)) return fail('ไม่สามารถใช้ผู้ช่วยจากหน้านี้ได้', 403);
  if (rateLimited(`ai:${clientKey(request)}`, 20)) return fail('ถามบ่อยเกินไป กรุณารอสักครู่ หรือติดต่อทีมงานทาง LINE หรือโทรศัพท์', 429);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  const history = parsed.success ? parsed.data.messages : [];
  const question = history.at(-1);
  if (!question || question.role !== 'user' || question.content.length > 500) return fail('คำถามยาวเกินไปหรือรูปแบบไม่ถูกต้อง', 400);

  const [site, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const results = searchSite(catalog, question.content);
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...history.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
    {
      role: 'user',
      content: `<search_results>\n${results.length ? results.join('\n') : 'No matching pages for this question.'}\n</search_results>\n\n${question.content}`,
    },
  ];

  client ??= new Anthropic();
  const encoder = new TextEncoder();
  const contactLine = `\n\nติดต่อทีมงานได้ที่ ${site.contact.phone}${site.contact.line ? ' หรือ LINE' : ''} หรือขอใบเสนอราคาที่ /contact#quote`;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // The company facts sit in a cached system prefix; the per-question search results ride
        // in the user turn after it, so the prefix stays byte-identical between visitors.
        const stream = client!.beta.messages.stream({
          model: 'claude-opus-5-5',
          max_tokens: 4096,
          output_config: { effort: 'low' },
          system: [{ type: 'text', text: systemPrompt(site, catalog), cache_control: { type: 'ephemeral' } }],
          messages,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        }, { signal: request.signal });
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') controller.enqueue(encoder.encode(event.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') controller.enqueue(encoder.encode(`ขออภัย ผู้ช่วยตอบคำถามนี้ไม่ได้${contactLine}`));
        else if (final.stop_reason === 'max_tokens') controller.enqueue(encoder.encode(`…${contactLine}`));
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('assistant failed', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
          const busy = error instanceof Anthropic.RateLimitError || (error instanceof Anthropic.APIError && (error.status ?? 0) >= 500);
          controller.enqueue(encoder.encode(`${busy ? 'ผู้ช่วยมีผู้ใช้งานมากในขณะนี้' : 'ผู้ช่วยขัดข้องชั่วคราว'}${contactLine}`));
        }
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
