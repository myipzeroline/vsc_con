import Link from 'next/link';
import type { Location } from '@/lib/catalog';
import type { MapBase } from '@/lib/site-data';
import { WorkGlyph } from './icons';
import type { WorkType } from '@/lib/catalog';

export function PageHead({ crumbs, title, lede, children }: { crumbs?: { href?: string; label: string }[]; title: string; lede?: string; children?: React.ReactNode }) {
  return (
    <section className="page-head">
      <div className="wrap">
        {crumbs && (
          <nav aria-label="ตำแหน่งในเว็บไซต์">
            <ol className="crumbs">
              <li><Link href="/">หน้าแรก</Link></li>
              {crumbs.map((c, i) => <li key={i}>{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>)}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}

// One point on the province outline: where this job sits, at the precision the report allows.
export function MiniMap({ map, location, label }: { map: MapBase; location?: Location; label?: string }) {
  const point = location || (map.depot ? { x: map.depot.x, y: map.depot.y } : undefined);
  return (
    <svg className="mini-map" viewBox={`40 20 ${map.view.width - 60} ${map.view.height - 40}`} role="img" aria-label={label || 'ตำแหน่งบนแผนที่จังหวัดพะเยา'}>
      {map.districts.map(d => <path key={d.name} className="map-district" d={d.d} />)}
      <path className="map-lake" d={map.lake.d} />
      {point && (
        <g className="map-point is-selected">
          <circle className="dot" cx={point.x} cy={point.y} r={22} />
        </g>
      )}
    </svg>
  );
}

export type LedgerRow = { href: string; title: string; description: string; glyph: WorkType | 'machine'; count: number; unit: string };
export function ServiceLedger({ rows }: { rows: LedgerRow[] }) {
  return (
    <div className="ledger">
      {rows.map(row => (
        <Link className="ledger__row" href={row.href} key={row.href}>
          <WorkGlyph type={row.glyph} className="glyph glyph--lg" />
          <h3>{row.title}</h3>
          <p>{row.description}</p>
          <span className="ledger__fig"><strong>{row.count}</strong><span>{row.unit}</span></span>
        </Link>
      ))}
    </div>
  );
}
