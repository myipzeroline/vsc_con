import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdmin, sameOrigin } from '@/lib/auth';
import { previewWriteResponse } from '@/lib/preview-write';
import { createInquiry, inquirySchema, listInquiries, rateLimited, setInquiryStatus } from '@/lib/inquiries';

const clientKey = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';

export async function POST(request: Request) {
  const preview = previewWriteResponse();
  if (preview) return NextResponse.json({ error: 'โหมดแสดงตัวอย่างยังไม่ส่งคำขอจริง กรุณาติดต่อทาง LINE หรือโทรศัพท์' }, { status: 503 });
  if (!sameOrigin(request)) return NextResponse.json({ error: 'ไม่สามารถส่งคำขอจากหน้านี้ได้ กรุณาลองใหม่จากเว็บไซต์ของบริษัท' }, { status: 403 });
  if (Number(request.headers.get('content-length') || 0) > 20_000) return NextResponse.json({ error: 'ข้อความยาวเกินไป' }, { status: 413 });
  if (rateLimited(clientKey(request))) return NextResponse.json({ error: 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่ หรือโทรหาเราโดยตรง' }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 }); }
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (key === 'website') return NextResponse.json({ ok: true });
      fields[key] ??= issue.message;
    }
    return NextResponse.json({ error: 'กรุณาตรวจสอบข้อมูลที่ไฮไลต์ไว้', fields }, { status: 422 });
  }
  try {
    const id = await createInquiry(parsed.data);
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error('inquiry insert failed', error);
    return NextResponse.json({ error: 'ระบบบันทึกคำขอขัดข้องชั่วคราว กรุณาโทรหรือติดต่อทาง LINE ข้อมูลที่กรอกยังอยู่ในฟอร์ม' }, { status: 500 });
  }
}

export async function GET() {
  if (!await getAdmin()) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
  return NextResponse.json({ inquiries: await listInquiries() }, { headers: { 'Cache-Control': 'no-store' } });
}

const statusSchema = z.object({ id: z.number().int().positive(), status: z.enum(['new', 'contacted', 'closed']) });
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'ไม่อนุญาตคำขอนี้' }, { status: 403 });
  if (!await getAdmin()) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 });
  await setInquiryStatus(parsed.data.id, parsed.data.status);
  return NextResponse.json({ ok: true });
}
