'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="status-page">
      <h1>โหลดข้อมูลไม่สำเร็จในขณะนี้</h1>
      <p>ระบบอาจเชื่อมต่อฐานข้อมูลไม่ได้ชั่วคราว ลองโหลดอีกครั้ง หรือโทรหาเราที่ 082-492-6999</p>
      <button type="button" onClick={reset}>ลองอีกครั้ง</button>
    </main>
  );
}
