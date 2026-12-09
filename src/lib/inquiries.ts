import 'server-only';
import { z } from 'zod';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from './db';

// Quote requests from the public form. The owner approved one new table on 2026-12-09;
// it is created on first use so no migration has to run against the live database first.
const DDL = `CREATE TABLE IF NOT EXISTS vsc_inquiries (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  name VARCHAR(200) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  line_id VARCHAR(100) NULL,
  work_type VARCHAR(40) NOT NULL,
  area VARCHAR(60) NULL,
  fill_height VARCHAR(20) NULL,
  location VARCHAR(300) NULL,
  timeline VARCHAR(60) NULL,
  message TEXT NULL,
  source_page VARCHAR(300) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new',
  INDEX created (created_at)
) DEFAULT CHARSET=utf8mb4`;

const ready = globalThis as unknown as { vscInquiriesReady?: Promise<unknown> };
const ensureTable = () => (ready.vscInquiriesReady ??= db.query(DDL).catch(error => { ready.vscInquiriesReady = undefined; throw error; }));

const text = (max: number) => z.string().trim().max(max);
export const inquirySchema = z.object({
  name: text(120).min(2, 'กรุณากรอกชื่อ'),
  phone: text(30).regex(/^[0-9+\-\s()]{9,30}$/, 'กรุณากรอกเบอร์โทรที่ติดต่อได้ เช่น 081-234-5678'),
  lineId: text(100).optional().default(''),
  workType: text(40).min(1, 'กรุณาเลือกประเภทงาน'),
  area: text(30).optional().default(''),
  unit: z.enum(['rai', 'ngan', 'wa', 'sqm']).optional().default('rai'),
  height: text(20).optional().default(''),
  amphoe: text(80).optional().default(''),
  place: text(200).optional().default(''),
  timeline: text(60).optional().default(''),
  message: text(2000).optional().default(''),
  sourcePage: text(300).optional().default(''),
  website: z.string().max(0, 'spam').optional().default(''),
});
export type InquiryInput = z.infer<typeof inquirySchema>;

const UNIT: Record<string, string> = { rai: 'ไร่', ngan: 'งาน', wa: 'ตร.ว.', sqm: 'ตร.ม.' };

export async function createInquiry(input: InquiryInput) {
  await ensureTable();
  const [result] = await db.query<ResultSetHeader>(
    'INSERT INTO vsc_inquiries (name, phone, line_id, work_type, area, fill_height, location, timeline, message, source_page) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [input.name, input.phone, input.lineId || null, input.workType, input.area ? `${input.area} ${UNIT[input.unit]}` : null,
      input.height || null, [input.place, input.amphoe].filter(Boolean).join(' · ') || null, input.timeline || null, input.message || null, input.sourcePage || null],
  );
  return result.insertId;
}

export type Inquiry = { id: number; created_at: string; name: string; phone: string; line_id: string | null; work_type: string; area: string | null; fill_height: string | null; location: string | null; timeline: string | null; message: string | null; source_page: string | null; status: string };

export async function listInquiries(limit = 300) {
  await ensureTable();
  const [rows] = await db.query<RowDataPacket[]>('SELECT * FROM vsc_inquiries ORDER BY created_at DESC LIMIT ?', [limit]);
  return rows as Inquiry[];
}

export async function setInquiryStatus(id: number, status: 'new' | 'contacted' | 'closed') {
  await ensureTable();
  await db.query('UPDATE vsc_inquiries SET status=? WHERE id=?', [status, id]);
}

// A small in-memory limiter: five requests per address per ten minutes is plenty for a person.
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max = 5, windowMs = 10 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(t => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}
