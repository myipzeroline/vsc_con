'use client';
import { useState } from 'react';

const LABELS: Record<string, string> = { new: 'ใหม่', contacted: 'ติดต่อแล้ว', closed: 'ปิดงาน' };

export function InquiryStatus({ id, status }: { id: number; status: string }) {
  const [value, setValue] = useState(status);
  const [error, setError] = useState('');
  async function change(next: string) {
    const previous = value;
    setValue(next);
    setError('');
    const response = await fetch('/api/inquiries', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: next }) }).catch(() => null);
    if (!response?.ok) { setValue(previous); setError('บันทึกไม่สำเร็จ'); }
  }
  return (
    <>
      <select value={value} onChange={e => change(e.target.value)} aria-label={`สถานะคำขอ ${id}`}>
        {Object.entries(LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      {error && <small className="admin-error">{error}</small>}
    </>
  );
}
