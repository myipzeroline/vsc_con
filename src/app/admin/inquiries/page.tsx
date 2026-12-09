import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import { listInquiries } from '@/lib/inquiries';
import { InquiryStatus } from './status';
import '../legacy-base.css';
import '../admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'คำขอใบเสนอราคา | หลังบ้าน', robots: { index: false, follow: false } };

const JOBS: Record<string, string> = { fill: 'ถมดิน/ปรับพื้นที่', clear: 'เคลียร์พื้นที่/รื้อถอน', water: 'ขุดสระ/ระบายน้ำ', road: 'ถนน/ลาน', wall: 'กำแพงกันดิน', build: 'อาคาร/โกดัง', machine: 'เช่าเครื่องจักร', other: 'อื่น ๆ' };

export default async function Inquiries() {
  if (!await getAdmin()) redirect('/admin');
  let rows: Awaited<ReturnType<typeof listInquiries>> = [];
  let error = '';
  try { rows = await listInquiries(); } catch { error = 'อ่านข้อมูลคำขอไม่สำเร็จ ตรวจสอบการเชื่อมต่อฐานข้อมูล'; }
  return (
    <main className="admin-body" style={{ padding: 32, maxWidth: 1280, margin: '0 auto' }}>
      <p><Link href="/admin" className="text-link">← กลับหน้าจัดการ</Link></p>
      <h1 style={{ margin: '16px 0 8px' }}>คำขอใบเสนอราคา</h1>
      <p style={{ marginBottom: 24 }}>คำขอจากฟอร์มบนเว็บไซต์ ล่าสุดอยู่บนสุด ({rows.length} รายการ)</p>
      {error && <p className="admin-error">{error}</p>}
      {!error && rows.length === 0 && <p className="admin-empty">ยังไม่มีคำขอ เมื่อมีคนส่งฟอร์มขอใบเสนอราคา รายการจะขึ้นที่นี่</p>}
      {rows.length > 0 && (
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead><tr><th>วันที่</th><th>ผู้ติดต่อ</th><th>งาน</th><th>พื้นที่ / ขนาด</th><th>รายละเอียด</th><th>สถานะ</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td>#{r.id}<br />{new Date(r.created_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td><strong>{r.name}</strong><br /><a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>{r.phone}</a>{r.line_id && <><br />LINE: {r.line_id}</>}</td>
                  <td>{JOBS[r.work_type] || r.work_type}{r.timeline && <><br /><small>เริ่ม: {r.timeline}</small></>}</td>
                  <td>{r.location || '–'}{r.area && <><br />{r.area}</>}{r.fill_height && <><br />{r.fill_height}</>}</td>
                  <td style={{ maxWidth: 320, whiteSpace: 'pre-wrap' }}>{r.message || '–'}</td>
                  <td><InquiryStatus id={r.id} status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
