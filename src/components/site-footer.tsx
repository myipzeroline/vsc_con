import Link from 'next/link';
import { Mail, MapPin, Phone, FileText } from 'lucide-react';
import type { SiteSettings } from '@/lib/types';
import { FacebookIcon, LineIcon, TiktokIcon, YoutubeIcon } from './icons';
import type { NavItem } from '@/lib/nav';

export const LEGAL_NAME = 'บริษัท เวสสุวรรณ คอนสตรัคชั่น (1984) จำกัด';
export const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export function SiteFooter({ site, nav }: { site: SiteSettings; nav: NavItem[] }) {
  const c = site.contact;
  return (
    <footer className="sheet-foot">
      <div className="wrap">
        <div className="sheet-foot__grid">
          <div>
            <img src={site.brand.logo} alt={site.brand.name} width={260} height={57} />
            <address>{LEGAL_NAME}<br />{c.address}</address>
          </div>
          <div>
            <h2>สำรวจเว็บไซต์</h2>
            <ul>
              <li><Link href="/">หน้าแรก</Link></li>
              {nav.map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
              <li><Link href="/contact">ติดต่อและขอใบเสนอราคา</Link></li>
            </ul>
          </div>
          <div>
            <h2>บริการ</h2>
            <ul>{site.services.map(s => <li key={s.href}><Link href={s.href}>{s.title}</Link></li>)}</ul>
          </div>
          <div>
            <h2>ติดต่อ</h2>
            <ul>
              <li><a href={tel(c.phone)}><Phone />{c.phone}</a></li>
              {c.line && <li><a href={c.line} target="_blank" rel="noreferrer"><LineIcon />LINE</a></li>}
              <li><a href={`mailto:${c.email}`}><Mail />อีเมล</a></li>
              <li><a href={c.facebook} target="_blank" rel="noreferrer"><FacebookIcon />Facebook</a></li>
              {c.youtube && <li><a href={c.youtube} target="_blank" rel="noreferrer"><YoutubeIcon />YouTube</a></li>}
              {c.tiktok && <li><a href={c.tiktok} target="_blank" rel="noreferrer"><TiktokIcon />TikTok</a></li>}
              <li><a href={c.map} target="_blank" rel="noreferrer"><MapPin />แผนที่และเส้นทาง</a></li>
            </ul>
          </div>
        </div>
        <div className="sheet-foot__legal">
          <span>© {new Date().getFullYear() + 543} {LEGAL_NAME}</span>
          <Link href="/privacy"><FileText />นโยบายความเป็นส่วนตัว</Link>
        </div>
      </div>
    </footer>
  );
}

export function Dock({ site }: { site: SiteSettings }) {
  return (
    <nav className="dock" aria-label="ติดต่อด่วน">
      {site.contact.line && <a href={site.contact.line} target="_blank" rel="noreferrer"><LineIcon />LINE</a>}
      <a href={tel(site.contact.phone)}><Phone />โทร</a>
      <Link href="/contact#quote">ขอใบเสนอราคา</Link>
    </nav>
  );
}
