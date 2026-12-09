import Link from 'next/link';
import { ArrowRight, Phone } from 'lucide-react';
import { getSettings } from '@/lib/content';
import { getCatalog, mapBase, featured, placeLabel, typeLabel, yearBE, type Entry } from '@/lib/site-data';
import { absoluteUrl, serializeJsonLd } from '@/lib/seo';
import { faqs } from '@/lib/faq';
import { WorkMap } from '@/components/work-map';
import { QuoteStarter } from '@/components/quote-starter';
import { SoilCalculator } from '@/components/soil-calculator';
import { LineIcon } from '@/components/icons';
import { ServiceLedger } from '@/components/sheet-parts';
import { ledgerRows } from '@/lib/services';
import { tel } from '@/components/site-footer';
import { responsive, SIZES } from '@/lib/images';

export async function generateMetadata() {
  const site = await getSettings();
  return {
    title: site.seo.title,
    description: site.seo.description,
    alternates: { canonical: absoluteUrl('/') },
    openGraph: { title: site.seo.title, description: site.seo.description, url: absoluteUrl('/'), locale: 'th_TH', type: 'website', images: [absoluteUrl(site.hero.image)] },
  };
}

// The newest dated project leads, so work added in the admin shows here as soon as it is saved.
// The other three prove scale: named institutions, measured size, recent, structural.
function pickFeatured(projects: Entry[]) {
  const score = (e: Entry) => (e.institution ? 3 : 0) + (e.sizes.length ? 1 : 0) + ((e.year || 0) >= 2025 ? 1 : 0) + (['build', 'road', 'wall'].includes(e.type || '') ? 1 : 0);
  const newest = projects.find(p => p.image && p.sortDate);
  const picks: Entry[] = newest ? [newest] : [];
  for (const e of projects.filter(p => p.image && p.location).sort((a, b) => score(b) - score(a) || b.sortDate - a.sortDate)) {
    if (picks.some(p => p.path === e.path || (p.institution && p.institution === e.institution) || p.type === e.type)) continue;
    picks.push(e);
    if (picks.length === 4) break;
  }
  return picks;
}

export default async function Home() {
  const [site, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const { stats, fleet } = catalog;
  const plots = pickFeatured(catalog.projects);
  const questions = faqs(site, stats, fleet);
  const c = site.contact;
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <section className="sheet-hero" aria-labelledby="home-title">
        <div className="wrap sheet-hero__grid">
          <div className="sheet-hero__copy">
            <h1 id="home-title"><span className="nb">รับเหมาก่อสร้าง</span> <span className="nb">ถมดิน</span> <span className="nb">ขุดลอก</span> <span className="nb">และเช่าเครื่องจักร</span></h1>
            <p className="sheet-hero__area">พะเยา · เชียงราย และจังหวัดใกล้เคียง</p>
            <p className="lede">ผลงาน {stats.projects} งานที่บันทึกไว้ ตั้งแต่ถมดินสร้างบ้าน ถนนในหมู่บ้าน จนถึงงานของมหาวิทยาลัยพะเยาและสหกรณ์การเกษตร ดูบนแผนที่ได้ว่าเราทำงานที่ไหนมาแล้วบ้าง</p>
            <QuoteStarter />
            <div className="sheet-hero__contact">
              <a href={tel(c.phone)}><Phone />{c.phone}</a>
              {c.line && <a href={c.line} target="_blank" rel="noreferrer"><LineIcon />คุยทาง LINE</a>}
            </div>
          </div>
          <WorkMap map={mapBase()} points={catalog.points} latest={featured(catalog.latest)} types={stats.byType} years={stats.byYear} totals={{ projects: stats.projects, located: stats.located }} />
        </div>
      </section>

      <section className="band" aria-labelledby="services-title">
        <div className="wrap">
          <div className="band__head">
            <div>
              <h2 id="services-title">บริการของเรา</h2>
              <p className="lede">{site.sections.servicesIntro}</p>
            </div>
            <Link className="link" href="/services">รายละเอียดทุกบริการ</Link>
          </div>
          <ServiceLedger rows={ledgerRows(site, catalog.projects, fleet.length)} />
        </div>
      </section>

      <section className="band band--tint" aria-labelledby="work-title">
        <div className="wrap">
          <div className="band__head">
            <div>
              <h2 id="work-title">ผลงานที่ส่งมอบแล้ว</h2>
              <p className="lede">ทุกงานมีที่ตั้ง ปีที่ส่งมอบ และขนาดงานตามรายงานผลงานของบริษัท</p>
            </div>
            <Link className="link" href="/projects">ดูผลงานทั้งหมด {stats.projects} งาน</Link>
          </div>
          <div className="plots">
            {plots.map((e, i) => (
              <Link key={e.path} href={e.path} className={i === 0 ? 'plot plot--lead' : 'plot'}>
                <span className="plot__frame">
                  <img {...responsive(e.image, i === 0 ? SIZES.full : SIZES.third)} alt={e.alts[e.image]?.trim() || e.short} loading={i === 0 ? 'eager' : 'lazy'} />
                  {e.location && <span className="plot__pin"><i />{e.location.tambon ? `ต.${e.location.tambon}` : `อ.${e.location.amphoe}`}</span>}
                </span>
                <h3>{e.short}</h3>
                <dl className="spec">
                  {e.institution && <><dt>หน่วยงาน</dt><dd>{e.institution}</dd></>}
                  {e.location && <><dt>สถานที่</dt><dd>{placeLabel(e.location)}</dd></>}
                  {e.year && <><dt>ส่งมอบ</dt><dd>{e.dateLabel || `พ.ศ. ${yearBE(e.year)}`}</dd></>}
                  {e.sizes.length > 0 && <><dt>ขนาดงาน</dt><dd>{e.sizes.join(' · ')}</dd></>}
                  {e.type && <><dt>ประเภท</dt><dd>{typeLabel(e.type)}</dd></>}
                </dl>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {stats.institutions.length > 0 && (
        <section className="band" aria-labelledby="clients-title">
          <div className="wrap">
            <div className="band__head">
              <div>
                <h2 id="clients-title">หน่วยงานที่เราเคยส่งมอบงาน</h2>
                <p className="lede">นับจากชื่อหน่วยงานที่ระบุในรายงานผลงานของบริษัท</p>
              </div>
            </div>
            <ul className="roster">
              {stats.institutions.slice(0, 12).map(([name, count]) => <li key={name}>{name}<span>{count} งาน</span></li>)}
            </ul>
          </div>
        </section>
      )}

      <section className="band" aria-labelledby="fleet-title">
        <div className="wrap">
          <div className="band__head">
            <div>
              <h2 id="fleet-title">เครื่องจักรของบริษัท {fleet.length} ประเภท</h2>
              <p className="lede">{site.sections.equipmentIntro} ภาพทั้งหมดถ่ายจากลานเครื่องจักรและหน้างานจริง</p>
            </div>
            <Link className="link" href="/equipment">ดูเครื่องจักรทั้งหมด</Link>
          </div>
          <div className="schedule">
            {fleet.slice(0, 8).map(group => (
              <Link key={group.key} className="unit" href={group.rental || '/equipment'}>
                {group.photos[0] ? <img {...responsive(group.photos[0].image, SIZES.half)} alt={group.label} loading="lazy" /> : <span />}
                <span className="unit__body">
                  <h3>{group.label}</h3>
                  <span>{group.rental ? 'ดูรายละเอียดการเช่า' : 'สอบถามคิวงาน'}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band band--tint" aria-labelledby="process-title">
        <div className="wrap split">
          <div>
            <h2 id="process-title">เริ่มงานกับเราอย่างไร</h2>
            <p className="lede" style={{ margin: '12px 0 28px' }}>{site.sections.contactIntro}</p>
            <ol className="steps">
              <li><div><h3>ส่งรายละเอียดงาน</h3><p>ผ่านฟอร์มขอใบเสนอราคา LINE หรือโทร พร้อมขนาดพื้นที่และที่ตั้ง</p></div></li>
              <li><div><h3>ลงพื้นที่สำรวจ</h3><p>ทีมงานลงพื้นที่ดูหน้างาน สภาพดิน และทางเข้าออกของเครื่องจักร</p></div></li>
              <li><div><h3>รับใบเสนอราคา</h3><p>ประเมินราคาตามขอบเขตงานจริงโดยไม่มีค่าใช้จ่าย</p></div></li>
              <li><div><h3>ดำเนินงานและส่งมอบ</h3><p>ดูแลงานโดยวิศวกร ด้วยทีมงานและเครื่องจักรของบริษัท</p></div></li>
            </ol>
          </div>
          <SoilCalculator />
        </div>
      </section>

      <section className="band" aria-labelledby="faq-title">
        <div className="wrap split">
          <div>
            <h2 id="faq-title">คำถามที่พบบ่อย</h2>
            <p className="lede" style={{ marginTop: 12 }}>ถ้ายังไม่พบคำตอบ ถามทีมงานได้ทาง LINE หรือโทร {c.phone}</p>
          </div>
          <div className="faq">
            {questions.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>

      {catalog.articles.length > 0 && (
        <section className="band" aria-labelledby="news-title">
          <div className="wrap">
            <div className="band__head">
              <div><h2 id="news-title">ข่าวสารและกิจกรรม</h2></div>
              <Link className="link" href="/news">ข่าวสารทั้งหมด</Link>
            </div>
            <ul className="log">
              {catalog.articles.slice(0, 4).map(a => (
                <li key={a.path}>
                  <Link href={a.path}>
                    <time>{a.dateLabel || (a.year ? `พ.ศ. ${yearBE(a.year)}` : '')}</time>
                    <h3>{a.short}</h3>
                    {a.image ? <img {...responsive(a.image, SIZES.thumb)} alt="" loading="lazy" /> : <span />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="closing" aria-labelledby="closing-title">
        <div className="wrap closing__grid">
          <div>
            <h2 id="closing-title">{site.sections.contactTitle}</h2>
            <p>{site.sections.contactIntro} · {c.address}</p>
          </div>
          <div className="closing__actions">
            <Link className="btn btn--mark" href="/contact#quote">ขอใบเสนอราคา <ArrowRight /></Link>
            {c.line && <a className="btn" href={c.line} target="_blank" rel="noreferrer">คุยทาง LINE <LineIcon /></a>}
            <a className="btn" href={tel(c.phone)}>โทร {c.phone} <Phone /></a>
          </div>
        </div>
      </section>
    </main>
  );
}
