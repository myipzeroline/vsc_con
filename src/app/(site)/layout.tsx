import './site.css';
import { absoluteUrl, serializeJsonLd } from '@/lib/seo';
import { getSettings } from '@/lib/content';
import { SiteHeader } from '@/components/site-header';
import { siteNav } from '@/lib/nav';
import { Dock, LEGAL_NAME, SiteFooter } from '@/components/site-footer';
import { Assistant } from '@/components/assistant';
import { assistantEnabled } from '@/lib/assistant';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSettings();
  const nav = siteNav(site);
  const c = site.contact;
  const postal = c.address.match(/\d{5}$/)?.[0];
  const business = {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    '@id': absoluteUrl('/#business'),
    name: site.brand.name,
    legalName: LEGAL_NAME,
    alternateName: site.brand.english,
    url: absoluteUrl('/'),
    logo: absoluteUrl(site.brand.logo),
    image: absoluteUrl(site.hero.image),
    description: site.seo.description,
    telephone: c.phone,
    email: c.email,
    address: { '@type': 'PostalAddress', streetAddress: c.address, addressRegion: 'พะเยา', ...(postal ? { postalCode: postal } : {}), addressCountry: 'TH' },
    areaServed: [{ '@type': 'AdministrativeArea', name: 'จังหวัดพะเยา' }, { '@type': 'AdministrativeArea', name: 'จังหวัดเชียงราย' }],
    knowsAbout: site.services.map(s => s.title),
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: 'บริการของเวสสุวรรณ คอนสตรัคชั่น',
      itemListElement: site.services.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.description, url: absoluteUrl(s.href) } })),
    },
    sameAs: [c.facebook, c.line, c.youtube, c.tiktok].filter(Boolean),
  };
  return (
    <div className="site">
      <a href="#main" className="skip">ข้ามไปเนื้อหาหลัก</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(business) }} />
      <SiteHeader nav={nav} logo={site.brand.logo} name={site.brand.name} line={c.line} />
      {children}
      <SiteFooter site={site} nav={nav} />
      <Dock site={site} />
      {assistantEnabled() && <Assistant />}
    </div>
  );
}
