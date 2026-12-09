'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';

// Exact Thai land units: 1 rai = 1,600 m², 1 ngan = 400 m², 1 square wa = 4 m².
export const SQM_PER: Record<string, number> = { rai: 1600, ngan: 400, wa: 4, sqm: 1 };
const UNIT_LABEL: Record<string, string> = { rai: 'ไร่', ngan: 'งาน', wa: 'ตร.ว.', sqm: 'ตร.ม.' };
const fmt = (n: number, digits = 0) => n.toLocaleString('th-TH', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const parse = (v: string) => Number(v.replace(/,/g, ''));

export function SoilCalculator() {
  const [area, setArea] = useState('1');
  const [unit, setUnit] = useState('rai');
  const [height, setHeight] = useState('1');
  const result = useMemo(() => {
    const a = parse(area), h = parse(height);
    if (!(a > 0) || !(h > 0)) return undefined;
    const sqm = a * SQM_PER[unit];
    return { sqm, volume: sqm * h };
  }, [area, unit, height]);
  const query = new URLSearchParams({ type: 'fill', area, unit, height }).toString();

  return (
    <div className="calc">
      <div className="calc__head">
        <h3>คำนวณปริมาณดินถมเบื้องต้น</h3>
        <p>พื้นที่ × ความสูงที่ต้องการถม = ปริมาตรดินโดยประมาณ</p>
      </div>
      <div className="calc__fields">
        <label>
          <span className="field-label">ขนาดพื้นที่</span>
          <span className="area">
            <input inputMode="decimal" value={area} onChange={e => setArea(e.target.value)} aria-label="ขนาดพื้นที่" />
            <select value={unit} onChange={e => setUnit(e.target.value)} aria-label="หน่วยพื้นที่">
              {Object.entries(UNIT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </span>
        </label>
        <label>
          <span className="field-label">ความสูงที่ถม (เมตร)</span>
          <input inputMode="decimal" value={height} onChange={e => setHeight(e.target.value)} />
        </label>
        <label>
          <span className="field-label">พื้นที่เป็นตารางเมตร</span>
          <output className="num">{result ? `${fmt(result.sqm)} ตร.ม.` : '–'}</output>
        </label>
      </div>
      <div className="calc__result" aria-live="polite">
        <strong>{result ? `${fmt(result.volume)} คิว` : 'กรอกตัวเลข'}</strong>
        <span>ปริมาตรดิน (ลูกบาศก์เมตร) ก่อนบดอัด</span>
      </div>
      <div className="calc__foot">
        <p>ดินที่ต้องขนจริงมักมากกว่าค่านี้ เพราะดินยุบตัวเมื่อบดอัด ทีมงานจะประเมินอีกครั้งเมื่อลงพื้นที่สำรวจ ตัวเลขนี้ไม่ใช่ราคา</p>
        <Link className="btn btn--mark" href={`/contact?${query}#quote`}>ขอราคาจากตัวเลขนี้ <ArrowRight /></Link>
      </div>
    </div>
  );
}
