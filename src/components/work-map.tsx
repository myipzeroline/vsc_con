'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { WorkType } from '@/lib/catalog';
import type { Featured, MapBase, MapPoint } from '@/lib/site-data';
import { WorkGlyph } from './icons';
import { responsive } from '@/lib/images';

export type TypeCount = { key: WorkType; label: string; short: string; count: number };
type Props = {
  map: MapBase;
  points: MapPoint[];
  latest?: Featured;
  types: TypeCount[];
  years: [number, number][];
  totals: { projects: number; located: number };
  title?: string;
  type?: WorkType | 'all';
  year?: number | 'all';
  onType?: (type: WorkType | 'all') => void;
  onYear?: (year: number | 'all') => void;
};
type Selection = { kind: 'point'; key: string } | { kind: 'district'; name: string } | undefined;

const radius = (n: number) => 7 + Math.sqrt(n) * 3.4;
const STEP = 0.2;
// Hand-placed labels (view units) where a district's centroid sits under the point clusters.
const LABEL_AT: Record<string, [number, number]> = {
  'เมืองพะเยา': [150, 790], 'ดอกคำใต้': [440, 905], 'ภูกามยาว': [328, 372], 'แม่ใจ': [118, 468],
  'จุน': [528, 300], 'เชียงคำ': [790, 340],
};
const NEIGHBOUR_AT: Record<string, [number, number]> = { 'เชียงราย': [200, 96], 'ลำปาง': [70, 975], 'น่าน': [905, 905] };
const clip = (s: string, n = 30) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function WorkMap({ map, points, latest, types, years, totals, title, type: typeProp, year: yearProp, onType, onYear }: Props) {
  const [typeState, setTypeState] = useState<WorkType | 'all'>('all');
  const [yearState, setYearState] = useState<number | 'all'>('all');
  const [selected, setSelected] = useState<Selection>();
  const [plotting, setPlotting] = useState(true);
  const type = typeProp ?? typeState;
  const year = yearProp ?? yearState;
  const setType = (t: WorkType | 'all') => { setSelected(undefined); if (onType) onType(t); else setTypeState(t); };
  const setYear = (y: number | 'all') => { setSelected(undefined); if (onYear) onYear(y); else setYearState(y); };

  useEffect(() => { const timer = window.setTimeout(() => setPlotting(false), 2200); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    if (!selected) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(undefined); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [selected]);

  const visible = useMemo(() => points.map(point => ({
    ...point,
    items: point.items.filter(i => (type === 'all' || i.k === type) && (year === 'all' || i.y === year)),
    first: Math.min(...point.items.map(i => i.y || 9999)),
  })).sort((a, b) => b.items.length - a.items.length), [points, type, year]);
  const shown = visible.reduce((sum, p) => sum + p.items.length, 0);
  const places = visible.filter(p => p.items.length).length;

  const { width, height } = map.view;
  const { minLon, maxLon, minLat, maxLat } = map.bounds;
  const gx = (lon: number) => (lon - minLon) / (maxLon - minLon) * width;
  const gy = (lat: number) => (maxLat - lat) / (maxLat - minLat) * height;
  const lons: number[] = [], lats: number[] = [];
  for (let v = Math.ceil(minLon / STEP) * STEP; v < maxLon; v += STEP) lons.push(Number(v.toFixed(1)));
  for (let v = Math.ceil(minLat / STEP) * STEP; v < maxLat; v += STEP) lats.push(Number(v.toFixed(1)));
  const yearOrder = years.map(([y]) => y);
  const delayFor = (first: number) => `${first === 9999 ? yearOrder.length * 0.28 : Math.max(0, yearOrder.indexOf(first)) * 0.28}s`;

  // A true scale: the sheet is equirectangular, so one view unit spans the same ground both ways.
  const kmPerUnit = (maxLon - minLon) * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180) * 111.32 / width;
  const bar = 10 / kmPerUnit;
  const latestPoint = latest ? visible.find(p => p.items.some(i => i.p === latest.path)) : undefined;
  const panel = (() => {
    if (selected?.kind === 'point') {
      const point = visible.find(p => p.key === selected.key);
      if (point) return { heading: point.label, items: point.items };
    }
    if (selected?.kind === 'district') {
      return { heading: `อ.${selected.name}`, items: visible.filter(p => p.amphoe === selected.name).flatMap(p => p.items) };
    }
    return undefined;
  })();
  const select = (next: Selection) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(next); } };
  const filtered = type !== 'all' || year !== 'all';

  return (
    <figure className={`plate${plotting ? ' is-plotting' : ''}`}>
      <div className="plate__bar">
        <div>
          <h2>{title || 'แผนที่ผลงานที่ส่งมอบแล้ว'}</h2>
          <p>กดที่จุดหรืออำเภอเพื่อดูรายการงาน</p>
        </div>
        <p className="plate__tally"><strong className="num">{totals.projects}</strong>งานที่บันทึก<strong className="num">{totals.located}</strong>ปักหมุดบนแผนที่</p>
      </div>
      <div className="plate__stage">
        <svg className="plate__svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label={`แผนที่จังหวัดพะเยา แสดงผลงาน ${shown} งานใน ${places} พื้นที่`}>
          <g className="map-grid" aria-hidden="true">
            {lons.map(lon => <line key={`x${lon}`} x1={gx(lon)} y1={0} x2={gx(lon)} y2={height} />)}
            {lats.map(lat => <line key={`y${lat}`} x1={0} y1={gy(lat)} x2={width} y2={gy(lat)} />)}
          </g>
          <g aria-hidden="true">
            {lons.map(lon => <text key={`tx${lon}`} className="map-tick" x={gx(lon) + 5} y={20}>{lon.toFixed(1)}°E</text>)}
            {lats.map(lat => <text key={`ty${lat}`} className="map-tick" x={6} y={gy(lat) - 6}>{lat.toFixed(1)}°N</text>)}
          </g>
          {map.neighbours.map(n => <path key={n.province} className="map-neighbour" d={n.d} aria-hidden="true" />)}
          {map.neighbours.map(n => NEIGHBOUR_AT[n.province] && <text key={`n${n.province}`} className="map-neighbour-label" x={NEIGHBOUR_AT[n.province][0]} y={NEIGHBOUR_AT[n.province][1]} textAnchor="middle" aria-hidden="true">จ.{n.province}</text>)}
          {map.districts.map(d => {
            const count = visible.filter(p => p.amphoe === d.name).reduce((s, p) => s + p.items.length, 0);
            const next: Selection = { kind: 'district', name: d.name };
            return (
              <path key={d.name} className="map-district" d={d.d} tabIndex={0} role="button"
                aria-label={`อำเภอ${d.name}: ${count ? `${count} งาน` : 'ยังไม่มีงานที่บันทึก'}`}
                onClick={() => setSelected(next)} onKeyDown={select(next)} />
            );
          })}
          <path className="map-lake" d={map.lake.d} aria-hidden="true" />
          <text className="map-lake-label" x={map.lake.center[0] - 34} y={map.lake.center[1] + 6} textAnchor="end" aria-hidden="true">{map.lake.name}</text>
          {map.depot && (
            <g className="map-depot" aria-hidden="true">
              <rect x={map.depot.x - 7} y={map.depot.y - 7} width={14} height={14} />
              <text x={map.depot.x + 16} y={map.depot.y + 40}>สำนักงานบริษัท</text>
            </g>
          )}
          {latestPoint && (
            <g className="map-latest" aria-hidden="true">
              <circle className="pulse" cx={latestPoint.x} cy={latestPoint.y} r={radius(latestPoint.items.length) + 9} />
              <circle cx={latestPoint.x} cy={latestPoint.y} r={radius(latestPoint.items.length) + 9} />
            </g>
          )}
          <g className="map-north" aria-hidden="true" transform={`translate(${width - 48} 58)`}>
            <path d="M0 -22 L9 10 L0 4 L-9 10 Z" />
            <text x={0} y={34} textAnchor="middle">N</text>
          </g>
          <g className="map-scale" aria-hidden="true" transform={`translate(${width - 96 - bar} 126)`}>
            <rect x={0} y={0} width={bar / 2} height={7} />
            <rect className="alt" x={bar / 2} y={0} width={bar / 2} height={7} />
            <text x={0} y={-8}>0</text>
            <text x={bar} y={-8} textAnchor="middle">10 กม.</text>
          </g>
          {visible.map(point => {
            const n = point.items.length;
            const r = radius(Math.max(n, 1));
            const next: Selection = { kind: 'point', key: point.key };
            const isSel = selected?.kind === 'point' && selected.key === point.key;
            return (
              <g key={point.key} className={`map-point${n ? '' : ' is-empty'}${isSel ? ' is-selected' : ''}`} style={{ '--delay': delayFor(point.first) } as React.CSSProperties}
                tabIndex={n ? 0 : -1} role="button" aria-label={`${point.label}: ${n} งาน`}
                onClick={e => { e.stopPropagation(); setSelected(next); }} onKeyDown={select(next)}>
                <circle className="ring" cx={point.x} cy={point.y} r={r + 5} fill="none" />
                <circle className="dot" cx={point.x} cy={point.y} r={r} />
                {n > 1 && <text x={point.x} y={point.y} fontSize={n > 9 ? 17 : 15}>{n}</text>}
              </g>
            );
          })}
          {map.districts.map(d => {
            const [x, y] = LABEL_AT[d.name] || [d.center[0], d.center[1]];
            return <text key={`l${d.name}`} className="map-district-label" x={x} y={y} textAnchor="middle" aria-hidden="true">{d.name}</text>;
          })}
        </svg>

        {panel && (
          <div className="place" role="region" aria-live="polite" aria-label={panel.heading}>
            <button type="button" className="place__close" onClick={() => setSelected(undefined)} aria-label="ปิดรายการ"><X size={18} /></button>
            <div className="place__body">
              <strong className="place__title">{panel.heading}</strong>
              <span className="place__meta">{panel.items.length ? `${panel.items.length} งานในพื้นที่นี้` : 'ยังไม่มีงานที่บันทึก'}</span>
              {panel.items.length ? (
                <ul className="place__list">
                  {panel.items.slice(0, 40).map(item => (
                    <li key={item.p}><Link href={item.p}><span>{item.t}</span><span className="num">{item.y ? item.y + 543 : ''}</span></Link></li>
                  ))}
                </ul>
              ) : (
                <div className="place__invite">
                  <p className="meta">ยังไม่มีผลงานที่บันทึกในพื้นที่นี้ตามตัวกรองที่เลือก งานของคุณอาจเป็นงานแรกของเราที่นี่</p>
                  <Link className="btn btn--mark btn--small" href={selected?.kind === 'district' ? `/contact?amphoe=${encodeURIComponent(selected.name)}#quote` : '/contact#quote'}>ขอใบเสนอราคา</Link>
                </div>
              )}
            </div>
          </div>
        )}
        {latest && !panel && (
          <Link className="plate__inset" href={latest.path}>
            <img {...responsive(latest.image, '240px')} alt="" loading="lazy" />
            <span>
              <strong>{latest.title}</strong>
              <span className="place__meta">ส่งมอบล่าสุด {latest.dateLabel}{latest.place ? ` · ${latest.place}` : ''}</span>
            </span>
          </Link>
        )}
      </div>

      <div className="legend">
        <div className="legend__types" role="group" aria-label="กรองตามประเภทงาน">
          {types.filter(t => t.count).map(t => (
            <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => setType(type === t.key ? 'all' : t.key)}>
              <WorkGlyph type={t.key} />{t.short}<span className="count">{t.count}</span>
            </button>
          ))}
        </div>
        <div className="legend__row">
          <div className="legend__years" role="group" aria-label="กรองตามปีที่ส่งมอบ">
            <span className="legend__label">พ.ศ.</span>
            {years.map(([y, count]) => (
              <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(year === y ? 'all' : y)}>
                {y + 543}<span className="count">{count}</span>
              </button>
            ))}
          </div>
          <p className="legend__total" aria-live="polite">
            <span>แสดง <strong>{shown}</strong> งาน · <strong>{places}</strong> พื้นที่</span>
            {filtered && <button type="button" className="legend__clear" onClick={() => { setType('all'); setYear('all'); }}>ล้างตัวกรอง</button>}
          </p>
        </div>
      </div>
      <figcaption className="plate__note">ระบุตำแหน่งได้ {totals.located} จาก {totals.projects} งาน ตำแหน่งเป็นระดับตำบลหรืออำเภอ ไม่ใช่พิกัดหน้างาน · {map.attribution}</figcaption>
    </figure>
  );
}
