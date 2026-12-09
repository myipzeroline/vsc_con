import type { SVGProps } from 'react';
import type { WorkType } from '@/lib/catalog';

// Brand channels drawn as outline marks at lucide's 2px weight, so they sit with the rest of the icon set.
const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function LineIcon(props: SVGProps<SVGSVGElement>) {
  return <svg {...base} {...props}><path d="M12 4C7 4 3 7.1 3 11c0 3.4 3 6.2 7.1 6.9.3.1.6.3.5.8l-.2 1.3c0 .3.2.5.5.4 3.4-1.7 8.1-5 8.1-9.4C21 7.1 17 4 12 4Z" /><path d="M7.5 9.5v3h1.7M11 9.5v3M13 12.5v-3l2 3v-3M18 9.5h-1.7v3H18M16.3 11H18" strokeWidth="1.4" /></svg>;
}
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return <svg {...base} {...props}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M15.5 8H14a2 2 0 0 0-2 2v11M9.5 13h5" /></svg>;
}
export function YoutubeIcon(props: SVGProps<SVGSVGElement>) {
  return <svg {...base} {...props}><rect x="2.5" y="5.5" width="19" height="13" rx="3" /><path d="m10 9.2 4.8 2.8-4.8 2.8Z" /></svg>;
}
export function TiktokIcon(props: SVGProps<SVGSVGElement>) {
  return <svg {...base} {...props}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.4 2.6 2.2 4.3 5 4.5" /></svg>;
}

// Legend symbols, one per work type, in map inks. Buildings are solid like on a topographic sheet,
// earthworks are hatched, water is drawn in blue, roads in marking orange.
export function WorkGlyph({ type, className = 'glyph' }: { type: WorkType | 'machine'; className?: string }) {
  const common = { className, viewBox: '0 0 24 24', 'aria-hidden': true } as const;
  switch (type) {
    case 'fill':
      return <svg {...common}><rect x="3" y="3" width="18" height="18" fill="var(--glyph-bg)" stroke="var(--terrain)" strokeWidth="2" /><path d="M3 15 15 3M3 21 21 3M9 21 21 9" stroke="var(--terrain)" strokeWidth="1.6" /></svg>;
    case 'clear':
      return <svg {...common}><rect x="3" y="3" width="18" height="18" fill="var(--glyph-bg)" stroke="var(--ink)" strokeWidth="2" strokeDasharray="3 2.4" /><path d="m8 8 8 8M16 8l-8 8" stroke="var(--ink)" strokeWidth="2" /></svg>;
    case 'water':
      return <svg {...common}><path d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" fill="none" stroke="var(--water)" strokeWidth="2" strokeLinecap="round" /></svg>;
    case 'road':
      return <svg {...common}><path d="M2 7h20M2 17h20" stroke="var(--ink)" strokeWidth="2" /><path d="M2 12h20" stroke="var(--mark)" strokeWidth="3" strokeDasharray="4 3" /></svg>;
    case 'wall':
      return <svg {...common}><path d="M2 9h20" stroke="var(--ink)" strokeWidth="3" /><path d="M5 9v8M10 9v8M15 9v8M20 9v8" stroke="var(--ink)" strokeWidth="1.6" /></svg>;
    case 'build':
      return <svg {...common}><rect x="4" y="6" width="16" height="13" fill="var(--ink)" /><path d="M2 6h20" stroke="var(--ink)" strokeWidth="2" /></svg>;
    case 'machine':
      return <svg {...common}><circle cx="12" cy="12" r="8" fill="var(--glyph-bg)" stroke="var(--ink)" strokeWidth="2" /><circle cx="12" cy="12" r="3" fill="var(--mark)" stroke="var(--ink)" strokeWidth="1.5" /></svg>;
  }
}
