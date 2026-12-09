import 'server-only';
import { cache } from 'react';
import mapData from './geo/map-data.json';
import equipmentTypes from '../../data/equipment-types.json';
import { getContents } from './content';
import {
  WORK_TYPES, bodyParagraphs, displayTitle, effectiveCategory, gregorianYear, institution, locate,
  shortTitle, sizes, sortableDate, thaiDate, workTypes,
  type Location, type Place, type WorkType,
} from './catalog';
import type { Content } from './types';

export type MachineType = { key: string; label: string; rental?: string };
export type Entry = {
  id: string; path: string; category: string; title: string; short: string; description: string;
  image: string; images: string[]; videos: string[]; links: Content['links'];
  dateLabel: string; sortDate: number; year?: number;
  alts: Record<string, string>;
  types: WorkType[]; type?: WorkType; location?: Location; sizes: string[]; institution?: string;
  machine?: MachineType; paragraphs: string[]; source: Content;
};
export type MapItem = { p: string; t: string; y?: number; k?: WorkType };
export type MapPoint = { key: string; label: string; amphoe: string; x: number; y: number; precision: 'tambon' | 'amphoe'; items: MapItem[] };
export type Geo = typeof mapData;

const places = mapData.tambons as Place[];
const districts = mapData.districts;
const types = equipmentTypes.types as Record<string, { label: string; rental: string }>;
const pages = equipmentTypes.pages as Record<string, string>;

export const geo = mapData;
export const FLEET_ORDER = ['excavator', 'mini-excavator', 'dump-truck', 'trailer-dump', 'roller', 'grader', 'dozer', 'farm-tractor', 'water-truck', 'crane', 'hiab', 'tractor-head', 'auger'];

function machineFor(path: string): MachineType | undefined {
  const key = pages[path];
  return key && types[key] ? { key, label: types[key].label, rental: types[key].rental } : undefined;
}

export function toEntry(row: Content): Entry {
  const category = effectiveCategory(row);
  const machine = category === 'equipment' ? machineFor(row.path) : undefined;
  const title = displayTitle(row, machine?.label);
  const body = row.body || '';
  const kinds = category === 'project' ? workTypes(title) : [];
  return {
    id: row.id, path: row.path, category, title, short: shortTitle(title), description: row.description,
    image: row.image, images: row.images || [], videos: row.videos || [], links: row.links || [],
    alts: row.imageAlts || {},
    dateLabel: thaiDate(row.date), sortDate: sortableDate(row.date), year: gregorianYear(row),
    types: kinds, type: kinds[0],
    location: category === 'project' ? locate(`${title}\n${body}`, places, districts) : undefined,
    sizes: category === 'project' ? sizes(title) : [],
    institution: category === 'project' ? institution(`${title} ${body.slice(0, 400)}`) : undefined,
    machine, paragraphs: bodyParagraphs(row, machine?.label), source: row,
  };
}

const newestFirst = (a: Entry, b: Entry) => b.sortDate - a.sortDate || (b.year || 0) - (a.year || 0) || b.source.sortOrder - a.source.sortOrder;

function unique(list: Entry[]) {
  const seen = new Set<string>();
  return list.filter(entry => {
    const key = `${entry.short}|${entry.image}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function countBy<T extends string | number>(list: Entry[], pick: (e: Entry) => T | undefined) {
  const out = new Map<T, number>();
  for (const e of list) { const k = pick(e); if (k !== undefined) out.set(k, (out.get(k) || 0) + 1); }
  return out;
}

export function mapPoints(projects: Entry[]): MapPoint[] {
  const points = new Map<string, MapPoint>();
  for (const e of projects) {
    const l = e.location;
    if (!l) continue;
    const key = l.precision === 'tambon' ? `t:${l.tambon}:${l.amphoe}` : `a:${l.amphoe}`;
    const label = l.precision === 'tambon' ? `ต.${l.tambon} อ.${l.amphoe}` : `อ.${l.amphoe}`;
    const point = points.get(key) || { key, label, amphoe: l.amphoe, x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10, precision: l.precision, items: [] };
    point.items.push({ p: e.path, t: e.short, y: e.year, k: e.type });
    points.set(key, point);
  }
  return [...points.values()].sort((a, b) => b.items.length - a.items.length);
}

export const getCatalog = cache(async () => {
  const entries = (await getContents()).map(toEntry);
  const projects = unique(entries.filter(e => e.category === 'project')).sort(newestFirst);
  const equipment = entries.filter(e => e.category === 'equipment');
  const articles = entries.filter(e => e.category === 'article' && !['/blog', '/privacy'].includes(e.path)).sort(newestFirst);
  const services = entries.filter(e => e.category === 'service' && !['/blog', '/privacy'].includes(e.path));
  const located = projects.filter(e => e.location);
  const institutions = [...countBy(projects, e => e.institution)].sort((a, b) => b[1] - a[1]);
  const fleet = FLEET_ORDER.map(key => ({
    key, label: types[key].label,
    rental: entries.find(e => e.path === types[key].rental) ? types[key].rental : undefined,
    photos: equipment.filter(e => e.machine?.key === key && e.image),
  })).filter(group => group.photos.length || group.rental);
  const years = [...countBy(projects, e => e.year)].sort((a, b) => a[0] - b[0]);
  return {
    entries, projects, equipment, articles, services, fleet,
    points: mapPoints(projects),
    latest: projects.find(e => e.image && e.sortDate && e.location),
    stats: {
      projects: projects.length,
      located: located.length,
      byType: WORK_TYPES.map(t => ({ ...t, count: projects.filter(e => e.type === t.key).length })),
      byYear: years,
      byAmphoe: [...countBy(located, e => e.location?.amphoe)].sort((a, b) => b[1] - a[1]),
      institutions,
      machineTypes: fleet.length,
    },
  };
});

export async function getEntry(path: string) {
  return (await getCatalog()).entries.find(e => e.path === path);
}

export function relatedProjects(all: Entry[], entry: Entry, limit = 4) {
  const score = (e: Entry) => (e.type && e.type === entry.type ? 2 : 0) + (e.location?.amphoe && e.location.amphoe === entry.location?.amphoe ? 1 : 0);
  return all.filter(e => e.path !== entry.path && e.image).map(e => [score(e), e] as const)
    .sort((a, b) => b[0] - a[0] || newestFirst(a[1], b[1])).slice(0, limit).map(([, e]) => e);
}

export const typeLabel = (key?: WorkType) => WORK_TYPES.find(t => t.key === key)?.label;

export type MapBase = {
  view: { width: number; height: number };
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number };
  districts: { name: string; d: string; center: number[] }[];
  neighbours: { province: string; d: string }[];
  lake: { name: string; d: string; center: number[] };
  depot?: { x: number; y: number; label: string };
  attribution: string;
};

// The static sheet every map draws on: boundaries, the lake and the company's own office.
export function mapBase(): MapBase {
  const depot = places.find(p => p.tambon === 'จำป่าหวาย' && p.amphoe === 'เมืองพะเยา');
  return {
    view: mapData.view, bounds: mapData.bounds,
    districts: mapData.districts.map(({ name, d, center }) => ({ name, d, center })),
    neighbours: mapData.neighbours, lake: mapData.lake,
    depot: depot ? { x: depot.x, y: depot.y, label: 'สำนักงานบริษัท ต.จำป่าหวาย' } : undefined,
    attribution: `${mapData.attribution.boundaries} · ${mapData.attribution.lake}`,
  };
}

export type Featured = { path: string; title: string; image: string; dateLabel: string; place?: string };
export const featured = (e?: Entry): Featured | undefined => e && ({
  path: e.path, title: e.short, image: e.image, dateLabel: e.dateLabel,
  place: e.location ? (e.location.tambon ? `ต.${e.location.tambon} อ.${e.location.amphoe}` : `อ.${e.location.amphoe}`) : undefined,
});
export const placeLabel = (l?: Location) => l ? (l.tambon ? `ต.${l.tambon} อ.${l.amphoe} จ.${l.province}` : `อ.${l.amphoe} จ.${l.province}`) : undefined;
export const yearBE = (year?: number) => year ? year + 543 : undefined;
