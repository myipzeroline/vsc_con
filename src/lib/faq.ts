import type { SiteSettings } from './types';

type Stats = { projects: number; byAmphoe: [string, number][]; institutions: [string, number][] };
type Fleet = { label: string }[];

// Every answer restates something the company already publishes or something counted from its own
// project reports. No prices, timelines or guarantees are introduced here.
export function faqs(site: SiteSettings, stats: Stats, fleet: Fleet) {
  const areas = stats.byAmphoe.slice(0, 3).map(([name]) => `อ.${name}`).join(' ');
  const institutions = stats.institutions.slice(0, 3).map(([name]) => name).join(' ');
  return [
    {
      q: 'เวสสุวรรณ คอนสตรัคชั่น รับงานในพื้นที่ไหนบ้าง',
      a: `รับงานในจังหวัดพะเยา เชียงราย และจังหวัดใกล้เคียง ผลงานที่บันทึกในเว็บส่วนใหญ่อยู่ใน ${areas} จังหวัดพะเยา สำนักงานตั้งอยู่ที่ ${site.contact.address}`,
    },
    {
      q: 'ประเมินราคาและสำรวจหน้างานมีค่าใช้จ่ายไหม',
      a: `${site.sections.contactIntro} ส่งรายละเอียดงานผ่านฟอร์มขอใบเสนอราคา LINE หรือโทร ${site.contact.phone}`,
    },
    {
      q: 'ถมดินต้องใช้ดินกี่คิว คำนวณอย่างไร',
      a: 'นำพื้นที่เป็นตารางเมตรคูณความสูงที่ต้องการถมเป็นเมตร จะได้ปริมาตรเป็นลูกบาศก์เมตรหรือ "คิว" โดย 1 ไร่ = 1,600 ตารางเมตร 1 งาน = 400 ตารางเมตร และ 1 ตารางวา = 4 ตารางเมตร เช่น ถม 1 ไร่ สูง 1 เมตร ได้ประมาณ 1,600 คิว ดินที่ต้องขนจริงมักมากกว่านี้เพราะดินยุบตัวเมื่อบดอัด ทีมงานจะประเมินอีกครั้งหน้างาน',
    },
    {
      q: 'มีเครื่องจักรอะไรให้เช่าบ้าง',
      a: `มี${fleet.map(f => f.label).join(' ')} สอบถามคิวงานและรายละเอียดการเช่าได้ทาง LINE หรือโทร ${site.contact.phone}`,
    },
    {
      q: 'รับงานของหน่วยงานรัฐ สหกรณ์ หรือสถาบันไหม',
      a: `รับ ผลงานที่บันทึกในเว็บมีงานของหน่วยงานในพื้นที่ เช่น ${institutions} รวมถึงงานถนนและลานคอนกรีตในชุมชน`,
    },
    {
      q: 'ดูผลงานที่ผ่านมาได้ที่ไหน',
      a: `ดูได้ที่หน้าผลงาน ซึ่งรวบรวมรายงานผลงาน ${stats.projects} งาน พร้อมภาพจริง ปีที่ส่งมอบ และพื้นที่ ค้นหาตามประเภทงาน ปี และอำเภอได้`,
    },
  ];
}
