import type { WorkType } from './catalog';
import type { SiteSettings } from './types';
import type { Entry } from './site-data';
import type { LedgerRow } from '@/components/sheet-parts';

export type ServiceKind = WorkType | 'machine' | 'kok';

export function serviceKind(title: string): ServiceKind {
  if (/เครื่องจักร|เช่า/.test(title)) return 'machine';
  if (/โคก/.test(title)) return 'kok';
  if (/ถนน|ลาน/.test(title)) return 'road';
  if (/ขุดลอก|ระบายน้ำ|สระ/.test(title)) return 'water';
  if (/ถมดิน|ถมที่|ปรับพื้นที่/.test(title)) return 'fill';
  return 'build';
}

// Which projects demonstrate a service, so its row and its page can show real work.
export function projectsFor(kind: ServiceKind, projects: Entry[]) {
  if (kind === 'kok') return projects.filter(e => /โคก\s*หนอง\s*นา/.test(e.title));
  if (kind === 'machine') return [];
  const keys: WorkType[] = kind === 'fill' ? ['fill', 'clear'] : kind === 'build' ? ['build', 'wall'] : [kind];
  return projects.filter(e => e.type && keys.includes(e.type));
}

const UNIT: Record<ServiceKind, string> = {
  build: 'งานอาคาร โกดัง และกำแพงกันดิน', fill: 'งานถมดินและเคลียร์พื้นที่', water: 'งานสระ คลอง และระบายน้ำ',
  road: 'งานถนนและลาน', wall: 'งานกำแพงกันดิน', clear: 'งานเคลียร์พื้นที่', machine: 'ประเภทเครื่องจักร', kok: 'งานโคก หนอง นา',
};

export function ledgerRows(site: SiteSettings, projects: Entry[], machineTypes: number): LedgerRow[] {
  return site.services.map(service => {
    const kind = serviceKind(service.title);
    return {
      href: service.href, title: service.title, description: service.description,
      glyph: kind === 'kok' ? 'water' : kind,
      count: kind === 'machine' ? machineTypes : projectsFor(kind, projects).length,
      unit: UNIT[kind],
    };
  });
}
