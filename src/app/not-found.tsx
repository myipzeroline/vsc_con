import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="status-page">
      <code>404</code>
      <h1>ไม่พบหน้าที่คุณกำลังค้นหา</h1>
      <p>หน้านี้อาจถูกย้ายหรือยังไม่ได้เผยแพร่ ลองดูผลงานทั้งหมด หรือกลับไปที่หน้าแรก</p>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><Link href="/">กลับหน้าแรก</Link><Link href="/projects">ดูผลงานทั้งหมด</Link></p>
    </main>
  );
}
