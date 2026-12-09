import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Download, Mail, MapPin, Phone } from 'lucide-react';
import { absoluteUrl, serializeJsonLd } from '@/lib/seo';
import { normalizeContentPath } from '@/lib/content-path';
import { getSettings } from '@/lib/content';
import { getCatalog, mapBase, placeLabel, relatedProjects, typeLabel, yearBE, type Entry } from '@/lib/site-data';
import { ledgerRows, projectsFor, serviceKind } from '@/lib/services';
import { SECTION } from '@/lib/nav';
import { safeHref, safeVideo } from '@/lib/urls';
import type { SiteSettings } from '@/lib/types';
import { Gallery } from '@/components/gallery';
import { BeforeAfter } from '@/components/before-after';
import { MiniMap, PageHead, ServiceLedger } from '@/components/sheet-parts';
import { ProjectsExplorer, type ProjectCard } from '@/components/projects-explorer';
import { QuoteForm } from '@/components/quote-form';
import { FacebookIcon, LineIcon } from '@/components/icons';
import { LEGAL_NAME, tel } from '@/components/site-footer';
import { isoDate, type WorkType } from '@/lib/catalog';
import { responsive, SIZES } from '@/lib/images';

type Params = { params: Promise<{ slug: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const INDEX: Record<string, { title: string; description: string }> = {
  services: { title: 'บริการของเรา | เวสสุวรรณ คอนสตรัคชั่น', description: 'รับเหมาก่อสร้าง ถมดิน ขุดลอก งานถนน และเช่าเครื่องจักร พะเยา เชียงราย' },
  projects: { title: 'ผลงานของเรา | เวสสุวรรณ คอนสตรัคชั่น', description: 'ผลงานที่ส่งมอบแล้วในพะเยาและเชียงราย พร้อมที่ตั้ง ปีที่ส่งมอบ และขนาดงาน' },
  equipment: { title: 'เครื่องจักรของเรา | เวสสุวรรณ คอนสตรัคชั่น', description: 'เครื่องจักรก่อสร้างของบริษัทพร้อมให้เช่าในพะเยา เชียงราย' },
  news: { title: 'ข่าวสารและบทความ | เวสสุวรรณ คอนสตรัคชั่น', description: 'เรื่องราว กิจกรรม และความเคลื่อนไหวจากเวสสุวรรณ คอนสตรัคชั่น' },
};
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const path = normalizeContentPath('/' + slug.join('/'));
  const index = slug.length === 1 ? INDEX[slug[0]] : undefined;
  const entry = (await getCatalog()).entries.find(e => e.path === (path === '/legacy-home' ? '/' : path));
  const title = index?.title || entry?.source.seoTitle || entry?.title || 'ไม่พบหน้า';
  const description = index?.description || entry?.description;
  const url = absoluteUrl(path === '/legacy-home' ? '/' : path);
  const images = entry?.image ? [absoluteUrl(entry.image)] : undefined;
  return {
    title, description, alternates: { canonical: url },
    robots: !index && !entry ? { index: false, follow: false } : undefined,
    openGraph: { title, description, url, locale: 'th_TH', type: 'website', ...(images ? { images } : {}) },
    twitter: { card: 'summary_large_image' as const, title, description, ...(images ? { images } : {}) },
  };
}

export default async function Page({ params, searchParams }: Params) {
  const { slug } = await params;
  const path = normalizeContentPath('/' + slug.join('/'));
  if (path === '/legacy-home') permanentRedirect('/');
  const [site, catalog] = await Promise.all([getSettings(), getCatalog()]);
  if (slug.length === 1 && INDEX[slug[0]]) {
    const key = slug[0];
    if (key === 'projects') return <ProjectsIndex catalog={catalog} query={await searchParams} />;
    if (key === 'equipment') return <EquipmentIndex catalog={catalog} site={site} />;
    if (key === 'services') return <ServicesIndex catalog={catalog} site={site} />;
    return <NewsIndex catalog={catalog} />;
  }
  const entry = catalog.entries.find(e => e.path === path);
  if (!entry) notFound();
  if (path === '/contact') return <ContactPage site={site} query={await searchParams} />;
  if (path === '/company-profile') return <AboutPage site={site} catalog={catalog} entry={entry} />;
  return <Detail entry={entry} site={site} catalog={catalog} />;
}

type Catalog = Awaited<ReturnType<typeof getCatalog>>;

function ProjectsIndex({ catalog, query }: { catalog: Catalog; query: Record<string, string | string[] | undefined> }) {
  const { stats } = catalog;
  const cards: ProjectCard[] = catalog.projects.map(e => ({
    p: e.path, t: e.short, img: e.image, y: e.year, k: e.type, a: e.location?.amphoe,
    place: e.location ? (e.location.tambon ? `ต.${e.location.tambon} อ.${e.location.amphoe}` : `อ.${e.location.amphoe}`) : undefined,
    d: e.dateLabel || undefined, s: e.sizes.join(' · ') || undefined, i: e.institution,
  }));
  const typeParam = one(query.type) as WorkType;
  const yearParam = Number(one(query.year)) - 543;
  const initial = {
    type: stats.byType.some(t => t.key === typeParam) ? typeParam : 'all' as const,
    year: stats.byYear.some(([y]) => y === yearParam) ? yearParam : 'all' as const,
    amphoe: one(query.amphoe), q: one(query.q),
  };
  const years = stats.byYear.map(([y]) => y + 543);
  return (
    <main id="main" data-section="/projects">
      <PageHead crumbs={[{ label: 'ผลงาน' }]} title="ผลงานที่ส่งมอบแล้ว"
        lede="รายงานผลงานทุกชิ้นของบริษัท ค้นหาตามประเภทงาน ปีที่ส่งมอบ หรืออำเภอ แล้วเปิดดูภาพและรายละเอียดของแต่ละงาน">
        <p className="page-head__facts">
          <span><strong>{stats.projects}</strong>งานที่บันทึก</span>
          <span><strong>{stats.located}</strong>งานที่ระบุพื้นที่ได้</span>
          {years.length > 0 && <span><strong>{years[0]}–{years[years.length - 1]}</strong>ปีที่มีรายงาน (พ.ศ.)</span>}
        </p>
      </PageHead>
      <section className="band band--flush">
        <div className="wrap">
          <ProjectsExplorer map={mapBase()} points={catalog.points} cards={cards} types={stats.byType} years={stats.byYear}
            totals={{ projects: stats.projects, located: stats.located }} initial={initial} />
        </div>
      </section>
    </main>
  );
}

function EquipmentIndex({ catalog, site }: { catalog: Catalog; site: SiteSettings }) {
  return (
    <main id="main" data-section="/equipment">
      <PageHead crumbs={[{ label: 'เครื่องจักร' }]} title={`เครื่องจักรของบริษัท ${catalog.fleet.length} ประเภท`} lede={`${site.sections.equipmentIntro} ภาพทั้งหมดถ่ายจากลานเครื่องจักรและหน้างานจริงของบริษัท`}>
        <p className="page-head__facts">
          <span>สอบถามคิวและราคาเช่า</span>
          {site.contact.line && <a className="link" href={site.contact.line} target="_blank" rel="noreferrer">LINE</a>}
          <a className="link" href={tel(site.contact.phone)}>โทร {site.contact.phone}</a>
        </p>
      </PageHead>
      {catalog.fleet.map((group, i) => (
        <section key={group.key} className={i % 2 ? 'band band--tint' : 'band'} aria-labelledby={`fleet-${group.key}`} style={{ paddingBlock: 'clamp(40px, 6vw, 72px)' }}>
          <div className="wrap">
            <div className="band__head">
              <div>
                <h2 id={`fleet-${group.key}`}>{group.label}</h2>
                <p className="meta" style={{ marginTop: 6 }}>{group.photos.length ? `ภาพจริง ${group.photos.length} ภาพจากลานเครื่องจักรและหน้างาน` : 'สอบถามรายละเอียดกับทีมงาน'}</p>
              </div>
              {group.rental && <Link className="link" href={group.rental}>รายละเอียดการเช่า</Link>}
            </div>
            {group.photos.length > 0 && <Gallery images={group.photos.map(p => p.image)} title={group.label} />}
          </div>
        </section>
      ))}
    </main>
  );
}

function ServicesIndex({ catalog, site }: { catalog: Catalog; site: SiteSettings }) {
  const listed = new Set(site.services.map(s => s.href));
  const more = catalog.services.filter(s => !listed.has(s.path));
  return (
    <main id="main" data-section="/services">
      <PageHead crumbs={[{ label: 'บริการ' }]} title="บริการของเรา" lede={site.sections.servicesIntro} />
      <section className="band">
        <div className="wrap">
          <ServiceLedger rows={ledgerRows(site, catalog.projects, catalog.fleet.length)} />
          {more.length > 0 && (
            <>
              <h2 style={{ fontSize: '1.4rem', margin: '48px 0 12px' }}>บริการอื่น ๆ</h2>
              <ul className="links">{more.map(s => <li key={s.path}><Link href={s.path}><span>{s.title}</span><ArrowRight size={18} /></Link></li>)}</ul>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function NewsIndex({ catalog }: { catalog: Catalog }) {
  return (
    <main id="main" data-section="/news">
      <PageHead crumbs={[{ label: 'ข่าวสาร' }]} title="ข่าวสารและกิจกรรม" lede="ความเคลื่อนไหว งานความปลอดภัย และกิจกรรมเพื่อชุมชนของเวสสุวรรณ คอนสตรัคชั่น" />
      <section className="band">
        <div className="wrap">
          <ul className="log">
            {catalog.articles.map(a => (
              <li key={a.path}>
                <Link href={a.path}>
                  <time>{a.dateLabel || (a.year ? `พ.ศ. ${yearBE(a.year)}` : '')}</time>
                  <h3>{a.short}</h3>
                  {a.image ? <img src={a.image} alt="" loading="lazy" /> : <span />}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

function Detail({ entry, site, catalog }: { entry: Entry; site: SiteSettings; catalog: Catalog }) {
  const section = SECTION[entry.category];
  const isProject = entry.category === 'project';
  const title = isProject ? entry.short : entry.title;
  const kind = entry.category === 'service' ? serviceKind(entry.title) : undefined;
  const related = isProject ? relatedProjects(catalog.projects, entry)
    : kind ? projectsFor(kind, catalog.projects).filter(e => e.image).slice(0, 4) : [];
  const sameMachine = entry.machine ? catalog.equipment.filter(e => e.machine?.key === entry.machine?.key && e.path !== entry.path && e.image) : [];
  const gallery = entry.images.filter(src => src !== entry.image);
  const links = [...new Map(entry.links.filter(l => l.text && l.href !== entry.path && !/^#/.test(l.href)).map(l => [l.href, l])).values()].slice(0, 10);
  const story = entry.source.projectStory;
  const quoteType = entry.type || (entry.machine ? 'machine' : kind && kind !== 'kok' ? kind : 'fill');
  const quoteHref = `/contact?type=${quoteType}${entry.location ? `&amphoe=${encodeURIComponent(entry.location.amphoe)}` : ''}#quote`;
  const crumbs = [...(section ? [{ href: section.href, label: section.label }] : []), { label: title }];
  const breadcrumbLd = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [{ '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: absoluteUrl('/') },
      ...(section ? [{ '@type': 'ListItem', position: 2, name: section.label, item: absoluteUrl(section.href) }] : []),
      { '@type': 'ListItem', position: section ? 3 : 2, name: title, item: absoluteUrl(entry.path) }],
  };
  const projectLd = isProject ? {
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: title, about: typeLabel(entry.type),
    ...(entry.location ? { locationCreated: { '@type': 'Place', name: placeLabel(entry.location) } } : {}),
    ...(entry.description ? { description: entry.description } : {}),
    ...(entry.year ? { dateCreated: isoDate(entry.source.date) || String(entry.year) } : {}), ...(entry.image ? { image: absoluteUrl(entry.image) } : {}),
    creator: { '@id': absoluteUrl('/#business') }, url: absoluteUrl(entry.path),
  } : undefined;

  return (
    <main id="main" data-section={section?.href}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(projectLd ? [breadcrumbLd, projectLd] : breadcrumbLd) }} />
      <PageHead crumbs={crumbs} title={title}>
        {(entry.dateLabel || entry.location || entry.machine) && (
          <p className="page-head__facts">
            {entry.dateLabel && <span>{isProject ? 'ส่งมอบ ' : ''}{entry.dateLabel}</span>}
            {entry.location && <span>{placeLabel(entry.location)}</span>}
            {entry.machine && <span>{entry.machine.label}</span>}
          </p>
        )}
      </PageHead>
      <div className="wrap record">
        <article>
          {entry.image && <img className="record__cover" {...responsive(entry.image, SIZES.full)} alt={entry.alts[entry.image]?.trim() || title} fetchPriority="high" />}
          {entry.source.comparison && <BeforeAfter comparison={entry.source.comparison} title={title} />}
          {entry.paragraphs.length > 0 && <div className="prose">{entry.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>}
          {entry.videos.map((v, i) => { const url = safeVideo(v); return url ? <iframe key={i} src={url} title={`วิดีโอ ${title}`} className="video" loading="lazy" allowFullScreen /> : null; })}
          {gallery.length > 0 && <><h2>ภาพจากหน้างาน</h2><Gallery images={gallery} title={title} alts={entry.alts} /></>}
          {links.length > 0 && (
            <>
              <h2>ข้อมูลที่เกี่ยวข้อง</h2>
              <ul className="links">{links.map(l => <li key={l.href}><a href={safeHref(l.href)}><span>{l.text}</span><ArrowUpRight size={18} /></a></li>)}</ul>
            </>
          )}
        </article>
        <aside className="record__aside">
          {(isProject || entry.machine) && (
            <div className="panel">
              <div className="panel__head">{isProject ? 'ข้อมูลงาน' : 'ข้อมูลเครื่องจักร'}</div>
              <div className="panel__body">
                <dl className="spec">
                  {entry.type && <><dt>ประเภท</dt><dd>{typeLabel(entry.type)}</dd></>}
                  {entry.machine && <><dt>ประเภท</dt><dd>{entry.machine.label}</dd></>}
                  {entry.institution && <><dt>หน่วยงาน</dt><dd>{entry.institution}</dd></>}
                  {entry.location && <><dt>สถานที่</dt><dd>{placeLabel(entry.location)}</dd></>}
                  {entry.year && <><dt>ส่งมอบ</dt><dd>{entry.dateLabel || `พ.ศ. ${yearBE(entry.year)}`}</dd></>}
                  {entry.sizes.length > 0 && <><dt>ขนาดงาน</dt><dd>{entry.sizes.join(' · ')}</dd></>}
                  {story?.challenge && <><dt>โจทย์</dt><dd>{story.challenge}</dd></>}
                  {story?.approach && <><dt>ขอบเขตงาน</dt><dd>{story.approach}</dd></>}
                </dl>
                {entry.location && <MiniMap map={mapBase()} location={entry.location} label={`ตำแหน่งโดยประมาณ ${placeLabel(entry.location)}`} />}
                {entry.machine?.rental && entry.machine.rental !== entry.path && <Link className="link" href={entry.machine.rental}>รายละเอียดการเช่า{entry.machine.label}</Link>}
              </div>
            </div>
          )}
          <div className="panel">
            <div className="panel__head">{isProject ? 'อยากได้งานแบบนี้' : entry.machine ? 'สอบถามการเช่า' : 'ปรึกษาโครงการของคุณ'}</div>
            <div className="panel__body">
              <p className="meta">{site.sections.contactIntro}</p>
              <Link className="btn btn--mark" href={quoteHref}>ขอใบเสนอราคา <ArrowRight /></Link>
              {site.contact.line && <a className="btn" href={site.contact.line} target="_blank" rel="noreferrer"><LineIcon />คุยทาง LINE</a>}
              <a className="btn" href={tel(site.contact.phone)}><Phone />{site.contact.phone}</a>
            </div>
          </div>
        </aside>
      </div>
      {(related.length > 0 || sameMachine.length > 0) && (
        <section className="band band--tint" aria-labelledby="related-title">
          <div className="wrap">
            <div className="band__head">
              <h2 id="related-title">{sameMachine.length ? `${entry.machine?.label}คันอื่นของบริษัท` : isProject ? 'งานใกล้เคียง' : 'ผลงานจากบริการนี้'}</h2>
              <Link className="link" href={sameMachine.length ? '/equipment' : '/projects'}>{sameMachine.length ? 'เครื่องจักรทั้งหมด' : 'ผลงานทั้งหมด'}</Link>
            </div>
            <div className="index">
              {(sameMachine.length ? sameMachine.slice(0, 4) : related).map(e => (
                <Link key={e.path} href={e.path} className="card">
                  <span className="card__frame"><img {...responsive(e.image, SIZES.card)} alt="" loading="lazy" /></span>
                  <h3>{e.category === 'project' ? e.short : e.title}</h3>
                  <span className="card__meta">{e.location && <b>{placeLabel(e.location)}</b>}{e.dateLabel && <span>{e.dateLabel}</span>}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

function ContactPage({ site, query }: { site: SiteSettings; query: Record<string, string | string[] | undefined> }) {
  const c = site.contact;
  const prefill = { type: one(query.type), area: one(query.area), unit: one(query.unit), height: one(query.height), amphoe: one(query.amphoe) };
  return (
    <main id="main">
      <PageHead crumbs={[{ label: 'ติดต่อและขอใบเสนอราคา' }]} title="ขอใบเสนอราคาและติดต่อเรา" lede={site.sections.contactIntro} />
      <section className="band">
        <div className="wrap split">
          <div id="quote">
            <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>ส่งรายละเอียดงาน</h2>
            <QuoteForm prefill={prefill} line={c.line} phone={c.phone} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 16 }}>ติดต่อโดยตรง</h2>
            <div className="channels">
              <a href={tel(c.phone)}><Phone /><span><small>โทร</small><strong>{c.phone}</strong></span><ArrowUpRight size={18} /></a>
              {c.line && <a href={c.line} target="_blank" rel="noreferrer"><LineIcon /><span><small>LINE</small><strong>เพิ่มเพื่อนและส่งข้อความ</strong></span><ArrowUpRight size={18} /></a>}
              <a href={`mailto:${c.email}`}><Mail /><span><small>อีเมล</small><strong>{c.email}</strong></span><ArrowUpRight size={18} /></a>
              <a href={c.facebook} target="_blank" rel="noreferrer"><FacebookIcon /><span><small>Facebook</small><strong>{site.brand.english}</strong></span><ArrowUpRight size={18} /></a>
            </div>
            <div className="panel" style={{ marginTop: 28 }}>
              <div className="panel__head">ที่ตั้งสำนักงานและลานเครื่องจักร</div>
              <div className="panel__body">
                <p><strong>{LEGAL_NAME}</strong><br />{c.address}</p>
                <MiniMap map={mapBase()} label="ที่ตั้งสำนักงาน ต.จำป่าหวาย อ.เมืองพะเยา" />
                <a className="btn" href={c.map} target="_blank" rel="noreferrer"><MapPin />เปิดแผนที่และเส้นทาง</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function AboutPage({ site, catalog, entry }: { site: SiteSettings; catalog: Catalog; entry: Entry }) {
  const { stats } = catalog;
  const years = stats.byYear.map(([y]) => y + 543);
  const pdf = entry.links.find(l => /\.pdf($|\?)/i.test(l.href));
  const community = catalog.articles.filter(a => /ความปลอดภัย|ดับเพลิง|อพยพ|CSR|การกุศล|โรงทาน|ชุมชน|ลอกคลอง/.test(a.title)).slice(0, 6);
  return (
    <main id="main" data-section="/company-profile">
      <PageHead crumbs={[{ label: 'เกี่ยวกับเรา' }]} title="เกี่ยวกับเวสสุวรรณ คอนสตรัคชั่น" lede={site.about.description}>
        {pdf && <p className="page-head__facts"><a className="btn" href={safeHref(pdf.href)} target="_blank" rel="noreferrer"><Download />ดาวน์โหลดโปรไฟล์บริษัท (PDF)</a></p>}
      </PageHead>
      <section className="band">
        <div className="wrap">
          <div className="band__head"><div><h2>ผลงานในตัวเลข</h2><p className="lede">นับจากรายงานผลงานที่บริษัทเผยแพร่ในเว็บไซต์นี้</p></div></div>
          <div className="facts">
            <div><strong>{stats.projects}</strong><span>งานที่มีรายงานผลงาน</span></div>
            <div><strong>{stats.located}</strong><span>งานที่ระบุตำบลหรืออำเภอได้</span></div>
            <div><strong>{catalog.fleet.length}</strong><span>ประเภทเครื่องจักรของบริษัท</span></div>
            <div><strong>{years.length ? `${years[0]}–${years[years.length - 1]}` : '–'}</strong><span>ปีที่มีรายงานผลงาน (พ.ศ.)</span></div>
          </div>
        </div>
      </section>
      <section className="band band--tint">
        <div className="wrap split">
          <div>
            <h2>ข้อมูลบริษัท</h2>
            <dl className="spec" style={{ marginTop: 20 }}>
              <dt>ชื่อนิติบุคคล</dt><dd>{LEGAL_NAME}</dd>
              <dt>ชื่อภาษาอังกฤษ</dt><dd>{site.brand.english}</dd>
              <dt>ที่ตั้ง</dt><dd>{site.contact.address}</dd>
              <dt>พื้นที่ให้บริการ</dt><dd>พะเยา เชียงราย และจังหวัดใกล้เคียง</dd>
              <dt>บริการ</dt><dd>{site.services.map(s => s.title).join(' · ')}</dd>
              <dt>ติดต่อ</dt><dd>{site.contact.phone} · {site.contact.email}</dd>
            </dl>
          </div>
          <div>
            <h2>หลักการทำงาน</h2>
            <ul className="steps steps--plain" style={{ marginTop: 20 }}>
              {site.values.map(v => <li key={v.title}><div><h3>{v.title}</h3><p>{v.description}</p></div></li>)}
            </ul>
          </div>
        </div>
      </section>
      {stats.institutions.length > 0 && (
        <section className="band">
          <div className="wrap">
            <div className="band__head"><div><h2>หน่วยงานที่เราเคยส่งมอบงาน</h2><p className="lede">นับจากชื่อหน่วยงานที่ระบุในรายงานผลงาน</p></div><Link className="link" href="/projects">ดูผลงานทั้งหมด</Link></div>
            <ul className="roster">{stats.institutions.map(([name, count]) => <li key={name}>{name}<span>{count} งาน</span></li>)}</ul>
          </div>
        </section>
      )}
      {community.length > 0 && (
        <section className="band band--tint">
          <div className="wrap">
            <div className="band__head"><div><h2>ความปลอดภัยและชุมชน</h2></div><Link className="link" href="/news">ข่าวสารทั้งหมด</Link></div>
            <ul className="log">
              {community.map(a => (
                <li key={a.path}><Link href={a.path}><time>{a.dateLabel || (a.year ? `พ.ศ. ${yearBE(a.year)}` : '')}</time><h3>{a.short}</h3>{a.image ? <img src={a.image} alt="" loading="lazy" /> : <span />}</Link></li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
