import type { SiteSettings } from './types';

export type NavItem = { label: string; href: string };

// The nav comes from admin settings. Home and contact are reached through the logo and the
// quote button, and long labels get their short form for the sheet margin.
const ORDER = ['/services', '/projects', '/equipment', '/company-profile', '/news'];
const SHORT: Record<string, string> = { 'บริการของเรา': 'บริการ', 'ผลงานของเรา': 'ผลงาน', 'ข่าวสารและบทความ': 'ข่าวสาร' };

export function siteNav(site: SiteSettings): NavItem[] {
  return site.nav
    .filter(item => item.href !== '/' && item.href !== '/contact')
    .map(item => ({ href: item.href, label: SHORT[item.label] || item.label }))
    .sort((a, b) => (ORDER.indexOf(a.href) + 1 || 99) - (ORDER.indexOf(b.href) + 1 || 99));
}

// Which top-level section a content category belongs to, for breadcrumbs and the active nav mark.
export const SECTION: Record<string, { href: string; label: string }> = {
  project: { href: '/projects', label: 'ผลงาน' },
  equipment: { href: '/equipment', label: 'เครื่องจักร' },
  service: { href: '/services', label: 'บริการ' },
  article: { href: '/news', label: 'ข่าวสาร' },
};
