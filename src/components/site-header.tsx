'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LineIcon } from './icons';

import type { NavItem } from '@/lib/nav';

export function SiteHeader({ nav, logo, name, line }: { nav: NavItem[]; logo: string; name: string; line?: string }) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | undefined>();
  const toggle = useRef<HTMLButtonElement>(null);
  const path = usePathname();

  // Detail pages declare their parent section on <main data-section>, so the nav can mark it.
  useEffect(() => {
    setOpen(false);
    setSection(document.querySelector<HTMLElement>('main[data-section]')?.dataset.section);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  const active = (href: string) => path === href || section === href;

  return (
    <header className="masthead">
      <div className="wrap masthead__inner">
        <Link href="/" className="brand" aria-label={`${name} หน้าแรก`}>
          <img src={logo} alt={name} width={232} height={51} />
        </Link>
        <nav id="site-nav" aria-label="เมนูหลัก" className={open ? 'nav is-open' : 'nav'}>
          {nav.map(item => (
            <Link key={item.href} href={item.href} aria-current={path === item.href ? 'page' : undefined} className={active(item.href) ? 'is-active' : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="masthead__actions">
          {line && <a className="btn btn--small btn--line-cta" href={line} target="_blank" rel="noreferrer"><LineIcon />LINE</a>}
          <Link className="btn btn--mark btn--small" href="/contact#quote">ขอใบเสนอราคา</Link>
          <button ref={toggle} type="button" className="menu-btn" aria-expanded={open} aria-controls="site-nav" aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
