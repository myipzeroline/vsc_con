'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowDown, Search, X } from 'lucide-react';
import type { WorkType } from '@/lib/catalog';
import type { MapBase, MapPoint } from '@/lib/site-data';
import { WorkMap, type TypeCount } from './work-map';
import { responsive, SIZES } from '@/lib/images';

export type ProjectCard = { p: string; t: string; img: string; y?: number; k?: WorkType; a?: string; place?: string; d?: string; s?: string; i?: string };
type Filters = { type: WorkType | 'all'; year: number | 'all'; amphoe: string; q: string };

const PAGE = 24;

// The map and the list are one surface: the legend and the year chips filter both.
export function ProjectsExplorer({ map, points, cards, types, years, totals, initial }: {
  map: MapBase; points: MapPoint[]; cards: ProjectCard[]; types: TypeCount[]; years: [number, number][];
  totals: { projects: number; located: number }; initial: Filters;
}) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [limit, setLimit] = useState(PAGE);
  const amphoes = useMemo(() => [...new Set(cards.map(c => c.a).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'th')), [cards]);

  function update(next: Partial<Filters>) {
    const merged = { ...filters, ...next };
    setFilters(merged);
    setLimit(PAGE);
    const params = new URLSearchParams();
    if (merged.type !== 'all') params.set('type', merged.type);
    if (merged.year !== 'all') params.set('year', String(merged.year + 543));
    if (merged.amphoe) params.set('amphoe', merged.amphoe);
    if (merged.q) params.set('q', merged.q);
    const query = params.toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  }

  const q = filters.q.trim().toLowerCase();
  const result = cards.filter(c =>
    (filters.type === 'all' || c.k === filters.type) &&
    (filters.year === 'all' || c.y === filters.year) &&
    (!filters.amphoe || c.a === filters.amphoe) &&
    (!q || `${c.t} ${c.place || ''} ${c.i || ''}`.toLowerCase().includes(q)));
  const active = filters.type !== 'all' || filters.year !== 'all' || !!filters.amphoe || !!q;

  return (
    <div className="explorer">
      <div className="explorer__map">
        <WorkMap map={map} points={points} types={types} years={years} totals={totals} title="แผนที่ผลงานทั้งหมด"
          type={filters.type} year={filters.year} onType={type => update({ type })} onYear={year => update({ year })} />
      </div>
      <div className="explorer__list">
      <div className="filters">
        <label className="search">
          <Search aria-hidden="true" />
          <input type="search" value={filters.q} onChange={e => update({ q: e.target.value })} placeholder="ค้นหาชื่องาน ตำบล หรือหน่วยงาน" aria-label="ค้นหาผลงาน" />
          {filters.q && <button type="button" onClick={() => update({ q: '' })} aria-label="ล้างคำค้น"><X size={18} /></button>}
        </label>
        <select value={filters.amphoe} onChange={e => update({ amphoe: e.target.value })} aria-label="กรองตามอำเภอ">
          <option value="">ทุกอำเภอ</option>
          {amphoes.map(a => <option key={a} value={a}>อ.{a}</option>)}
        </select>
      </div>
      <p className="result-line" aria-live="polite">
        พบ <strong>{result.length}</strong> งาน{active && <> · <button type="button" className="link link--button" onClick={() => update({ type: 'all', year: 'all', amphoe: '', q: '' })}>ล้างตัวกรองทั้งหมด</button></>}
      </p>
      {result.length ? (
        <div className="index">
          {result.slice(0, limit).map(c => (
            <Link key={c.p} href={c.p} className="card">
              <span className="card__frame">{c.img ? <img {...responsive(c.img, SIZES.card)} alt="" loading="lazy" /> : null}</span>
              <h3>{c.t}</h3>
              <span className="card__meta">
                {c.place && <b>{c.place}</b>}
                {c.d ? <span>{c.d}</span> : c.y ? <span>พ.ศ. {c.y + 543}</span> : null}
                {c.s && <span>{c.s}</span>}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <strong>ยังไม่พบผลงานที่ตรงกับตัวกรองนี้</strong>
          <p className="meta">ลองล้างตัวกรอง หรือส่งรายละเอียดงานมาให้เราประเมิน งานของคุณอาจเป็นงานแรกของเราในพื้นที่นั้น</p>
          <span className="actions-row">
            <button type="button" className="btn btn--small" onClick={() => update({ type: 'all', year: 'all', amphoe: '', q: '' })}>ล้างตัวกรอง</button>
            <Link className="btn btn--mark btn--small" href="/contact#quote">ขอใบเสนอราคา</Link>
          </span>
        </div>
      )}
      {limit < result.length && (
        <div className="more">
          <button type="button" className="btn" onClick={() => setLimit(limit + PAGE)}>แสดงเพิ่มอีก {Math.min(PAGE, result.length - limit)} งาน <ArrowDown /></button>
        </div>
      )}
      </div>
    </div>
  );
}
