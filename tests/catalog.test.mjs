import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  isGenericTitle, displayTitle, shortTitle, effectiveCategory, bodyParagraphs,
  workTypes, locate, gregorianYear, thaiDate, sortableDate, isoDate, sizes, institution,
} from '../src/lib/catalog.ts';

const map = JSON.parse(await readFile(new URL('../src/lib/geo/map-data.json', import.meta.url)));
const rows = JSON.parse(await readFile(new URL('../data/imported.json', import.meta.url)));
const GENERIC = 'รับเหมาก่อสร้าง พะเยา เชียงราย โทร.082-492-6999 เวสสุวรรณ คอนสตรัคชั่น(1984)';

test('generic SEO titles are recognised and replaced by the first meaningful body line', () => {
  assert.equal(isGenericTitle(GENERIC), true);
  assert.equal(isGenericTitle('งานขุดสระ บ้านสันป่าหนาด'), false);
  const row = { path: '/project-page/19', category: 'project', title: GENERIC,
    body: 'งานขุดสระ\n\nขุดสระจากพื้นที่นา บ้านสันป่าหนาด\n\nวิดีโอผลงาน\n\nรับเหมาก่อสร้าง ถมที่ ขุดลอก ปรับพื้นที่ พร้อมให้คำปรึกษาและดูแลงานโดยวิศวกรมืออาชีพ ประสบการณ์มากกว่า 10 ปี' };
  assert.equal(displayTitle(row), 'งานขุดสระ');
  assert.deepEqual(bodyParagraphs(row), ['ขุดสระจากพื้นที่นา บ้านสันป่าหนาด']);
});

test('machine pages use their verified type label instead of the shared SEO title', () => {
  const row = { path: '/เครื่องจักรของบริษัท-dt4f26/8', category: 'equipment', title: GENERIC, body: '' };
  assert.equal(displayTitle(row, 'รถบดสั่นสะเทือน'), 'รถบดสั่นสะเทือน');
});

test('phone numbers and brand suffixes never reach a display title', () => {
  const row = { path: '/เช่ารถเครน-พะเยา', category: 'equipment', title: 'เช่ารถเครน พะเยา โทร.082 492 6999 สุดยอดเครื่องจักรยกของแนวดิ่ง', body: '' };
  assert.equal(displayTitle(row), 'เช่ารถเครน พะเยา สุดยอดเครื่องจักรยกของแนวดิ่ง');
  const water = { path: '/รถบรรทุกน้ำพะเยา', category: 'equipment', title: 'บริการให้เช่ารถบรรทุกน้ำ รถน้ำ ในพะเยา | เวสสุวรรณ คอนสตรัคชั่น โทร. 082 492 6999', body: '' };
  assert.equal(displayTitle(water), 'บริการให้เช่ารถบรรทุกน้ำ รถน้ำ ในพะเยา');
});

test('short titles drop the delivery prefix, the company name and a trailing address', () => {
  assert.equal(shortTitle('บริษัท เวสสุวรรณ คอนสตรัคชั่น (1984) จำกัด ส่งมอบโครงการซ่อมแซมถนนเพื่อการเกษตร ด้วยการลงหินคลุก'), 'ซ่อมแซมถนนเพื่อการเกษตร ด้วยการลงหินคลุก');
  assert.equal(shortTitle('ส่งมอบโครงการ  ก่อสร้างถนนคอนกรีตเสริมเหล็ก สายสันป่าพาดถึงบ้านร้อง หมู่ที่ 5 ต.แม่อิง อ.ภูกามยาว จ.พะเยา'), 'ก่อสร้างถนนคอนกรีตเสริมเหล็ก สายสันป่าพาดถึงบ้านร้อง');
  assert.equal(shortTitle('งานขุดสระ'), 'งานขุดสระ');
  assert.equal(shortTitle('บจก.เวสสุวรรณ คอนสตรัคชั่น (1984) ส่งมอบ โครงการก่อสร้างโรงจอดรถองค์การบริหารส่วนตำบลแม่ใส'), 'ก่อสร้างโรงจอดรถองค์การบริหารส่วนตำบลแม่ใส');
  assert.equal(shortTitle('ส่งมอบงานถมดินเตรียมสร้างบ้าน 2 งาน สูง 50 ซม. | บ้านดอนสนาม ดอกคำใต้ จ.พะเยา'), 'ถมดินเตรียมสร้างบ้าน 2 งาน สูง 50 ซม.');
});

test('2025 delivery reports count as projects while other 2025 pages stay pages', () => {
  assert.equal(effectiveCategory({ path: '/2025/4', category: 'page', title: 'ส่งมอบโครงการ ก่อสร้างโกดัง ขนาดไม่น้อยกว่า 1,000 ตัน' }), 'project');
  assert.equal(effectiveCategory({ path: '/2025/38', category: 'page', title: 'โครงการปรับปรุงเส้นทางเข้าบริษัท ประจำปี 2568' }), 'page');
  assert.equal(effectiveCategory({ path: '/company-profile', category: 'page', title: 'ส่งมอบ' }), 'page');
  assert.equal(effectiveCategory({ path: '/project-2024/1', category: 'project', title: 'x' }), 'project');
});

test('work types come from the words a project uses, most specific first', () => {
  assert.deepEqual(workTypes('งานก่อสร้างกำแพงกันดิน ความยาว 20 เมตร และงานถมดิน'), ['wall', 'fill']);
  assert.deepEqual(workTypes('ก่อสร้างโกดัง ขนาดไม่น้อยกว่า 1,000 ตัน และงานก่อสร้างลานตาก'), ['build', 'road']);
  assert.deepEqual(workTypes('โคก หนอง นา โมเดล แปลงที่ 5'), ['water']);
  assert.deepEqual(workTypes('ส่งมอบงานเคลียริ่งพื้นที่พร้อมถมปรับระดับ'), ['clear', 'fill']);
  assert.deepEqual(workTypes('อบรมซ้อมดับเพลิง'), []);
});

test('locations resolve to a tambon when named, otherwise to the district', () => {
  const at = text => locate(text, map.tambons, map.districts);
  assert.deepEqual(pick(at('งานถมดินปรับระดับพื้นที่ขนาด 2 งาน ต.จำป่าหวาย อ.เมือง จ.พะเยา')), ['จำป่าหวาย', 'เมืองพะเยา', 'tambon']);
  assert.deepEqual(pick(at('ส่งมอบโครงการ ก่อสร้างถนน หมู่ที่ 5 ต.แม่อิง อ.ภูกามยาว จ.พะเยา')), ['แม่อิง', 'ภูกามยาว', 'tambon']);
  assert.deepEqual(pick(at('ส่งมอบงานถมดิน 2 งาน บ้านดอนสนาม อ.ดอกคำใต้ จ.พะเยา')), [undefined, 'ดอกคำใต้', 'amphoe']);
  assert.deepEqual(pick(at('ส่งมอบงานปรับปรุงถนนทางเชื่อมคณะวิศวกรรมศาสตร์ มหาวิทยาลัยพะเยา')), ['แม่กา', 'เมืองพะเยา', 'tambon']);
  assert.deepEqual(pick(at('ส่งมอบงานถมดินเตรียมสร้างบ้าน 2 งาน | บ้านดอนสนาม ดอกคำใต้ จ.พะเยา')), [undefined, 'ดอกคำใต้', 'amphoe']);
  assert.equal(at('รับเหมาก่อสร้าง พะเยา เชียงราย'), undefined);
  assert.equal(at('ปงสนุก'), undefined);
  const point = at('ต.จำป่าหวาย อ.เมือง จ.พะเยา');
  assert.ok(point.x > 0 && point.x < map.view.width && point.y > 0 && point.y < map.view.height);
});
const pick = l => l ? [l.tambon, l.amphoe, l.precision] : undefined;

test('dates read as Thai Buddhist-era dates and years fall back to the URL', () => {
  assert.equal(thaiDate('28 Aug 26'), '28 ส.ค. 2569');
  assert.equal(thaiDate(''), '');
  assert.equal(gregorianYear({ date: '09 Aug 26', path: '/project-2026/14' }), 2026);
  assert.equal(gregorianYear({ date: '', path: '/project-2024/3' }), 2024);
  assert.equal(gregorianYear({ date: '', path: '/2025/7' }), 2025);
  assert.equal(gregorianYear({ date: '', path: '/project-page/7' }), undefined);
});

test('dates entered in the admin sort as dates whichever way they were written', () => {
  const dec9 = 20261209;
  assert.equal(sortableDate('16 Jan 25'), 20250116, 'legacy export');
  assert.equal(sortableDate('2026-12-09'), dec9, 'admin date picker');
  assert.equal(sortableDate('9 ธ.ค. 2569'), dec9);
  assert.equal(sortableDate('9 ธ.ค.69'), dec9);
  assert.equal(sortableDate('9 ธันวาคม 2569'), dec9);
  assert.equal(sortableDate('๙ ธันวาคม ๒๕๖๙'), dec9);
  assert.equal(sortableDate('09/12/2569'), dec9);
  assert.equal(sortableDate('9/12/2026'), dec9);
  assert.equal(thaiDate('2026-12-09'), '9 ธ.ค. 2569');
  assert.equal(thaiDate('9 ธันวาคม 2569'), '9 ธ.ค. 2569');
  assert.equal(gregorianYear({ date: '2026-12-09', path: '/new-1765263000000' }), 2026);
  for (const bad of ['', 'เร็วๆ นี้', '2026-02-30', '31/13/2569', '9 Foo 26']) assert.equal(sortableDate(bad), 0, bad);
  assert.equal(isoDate('16 Jan 25'), '2025-01-16');
  assert.equal(isoDate('9 ธ.ค. 2569'), '2026-12-09');
  assert.equal(isoDate('ไม่ระบุ'), '');
});

test('sizes keep the measured quantities exactly as written', () => {
  assert.deepEqual(sizes('ส่งมอบงานถมดินพื้นที่ 2 ไร่ สูง 1.5 เมตร บ้านจำป่าหวาย'), ['2 ไร่', 'สูง 1.5 เมตร']);
  assert.deepEqual(sizes('กำแพงกันดิน สูงเฉลี่ย 2.00 เมตร ยาว 1,000 เมตร'), ['สูงเฉลี่ย 2.00 เมตร', 'ยาว 1,000 เมตร']);
  assert.deepEqual(sizes('ขนาด 2 งาน สูง 50 cm'), ['2 งาน', 'สูง 50 ซม.']);
  assert.deepEqual(sizes('งานขุดสระ'), []);
});

test('named public institutions are recognised, private addresses are not', () => {
  assert.equal(institution('ส่งมอบงานปรับปรุงถนนทางเชื่อมคณะวิศวกรรมศาสตร์ มหาวิทยาลัยพะเยา'), 'มหาวิทยาลัยพะเยา');
  assert.equal(institution('ก่อสร้างโกดัง ให้กับสหกรณ์ศุภนิมิตจุน อำเภอจุน'), 'สหกรณ์ศุภนิมิตจุน');
  assert.equal(institution('ถมดินพื้นที่ 3 ไร่ ข้างธนาคาร ธ.ก.ส.'), undefined);
  assert.equal(institution('งานถมดินบ้านคุณสมชาย'), undefined);
});

test('the real dataset yields distinct, readable project titles and plottable places', () => {
  const projects = rows.filter(r => r.published && effectiveCategory(r) === 'project');
  assert.ok(projects.length >= 300, `expected the 2025 reports to join, got ${projects.length}`);
  const titles = projects.map(r => displayTitle(r));
  assert.ok(titles.every(t => t && !isGenericTitle(t) && !/082/.test(t)), 'no generic or phone titles remain');
  const located = projects.filter(r => locate(`${r.title}\n${r.body}`, map.tambons, map.districts));
  assert.ok(located.length / projects.length > 0.6, `located ${located.length} of ${projects.length}`);
});
