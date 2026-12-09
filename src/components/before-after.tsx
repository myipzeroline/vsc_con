'use client';
import { useId, useState } from 'react';
import './before-after.css';
import type { Comparison } from '@/lib/types';

export function BeforeAfter({ comparison, title }: { comparison: Comparison; title: string }) {
  const [position, setPosition] = useState(50);
  const id = useId();
  if (!comparison.confirmed || !comparison.before || !comparison.after || comparison.before === comparison.after) return null;
  return <figure className="before-after">
    <div className="comparison-stage" role="group" aria-label={`ภาพก่อนและหลัง: ${title}`}>
      <img src={comparison.after} alt={`หลังดำเนินงาน — ${title}`} loading="lazy" />
      <img className="comparison-before" src={comparison.before} alt={`ก่อนดำเนินงาน — ${title}`} loading="lazy" style={{ clipPath: `inset(0 ${100-position}% 0 0)` }} />
      <span className="comparison-label before">ก่อนดำเนินงาน</span><span className="comparison-label after">หลังดำเนินงาน</span>
      <span className="comparison-divider" style={{ left: `${position}%` }} aria-hidden="true"><span>↔</span></span>
    </div>
    <label htmlFor={id}>เลื่อนเพื่อเปรียบเทียบภาพก่อน–หลัง</label>
    <input id={id} type="range" min="0" max="100" value={position} aria-valuetext={`แสดงภาพก่อนดำเนินงาน ${position}%`} onChange={event => setPosition(Number(event.target.value))} />
    {comparison.caption && <figcaption>{comparison.caption}</figcaption>}
  </figure>;
}
