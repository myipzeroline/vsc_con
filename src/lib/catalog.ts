// Pure content normalisation for the public site. No I/O, so tests import it directly.
// The legacy import left many pages with one shared SEO title; display text is derived here
// without touching the stored records.

export type WorkType = 'wall' | 'build' | 'road' | 'water' | 'clear' | 'fill';
export type Place = { tambon: string; amphoe: string; province: string; x: number; y: number };
export type District = { name: string; center: number[] };
export type Location = { tambon?: string; amphoe: string; province: string; x: number; y: number; precision: 'tambon' | 'amphoe' };
type Row = { path: string; category: string; title: string; body?: string; date?: string };

export const WORK_TYPES: { key: WorkType; label: string; short: string }[] = [
  { key: 'fill', label: 'ถมดินและปรับพื้นที่', short: 'ถมดิน' },
  { key: 'clear', label: 'เคลียร์พื้นที่และรื้อถอน', short: 'เคลียร์พื้นที่' },
  { key: 'water', label: 'ขุดสระ ขุดลอก และระบายน้ำ', short: 'งานน้ำ' },
  { key: 'road', label: 'ถนนและลานคอนกรีต', short: 'ถนน/ลาน' },
  { key: 'wall', label: 'กำแพงกันดิน', short: 'กำแพงกันดิน' },
  { key: 'build', label: 'อาคารและโกดัง', short: 'อาคาร' },
];

// Most specific first: a retaining wall with fill is a wall job; clearing for a road is clearing.
const TYPE_RULES: [WorkType, RegExp][] = [
  ['wall', /กำแพงกันดิน|ผนังกันดิน/],
  ['build', /โกดัง|อาคาร|โรงเรือน|ต่อเติม|โครงหลังคา|งานหลังคา/],
  ['road', /ถนน|ผิวทาง|หินคลุก|ลานคอนกรีต|ลานจอด|ลานตาก|ทางเชื่อม/],
  ['water', /ขุดสระ|สระเก็บน้ำ|สระน้ำ|ขุดลอก|ลอกคลอง|ขุดบ่อ|บ่อพัก|ระบายน้ำ|วางท่อ|ท่อระบาย|คลอง|โคก\s*หนอง\s*นา|ฝาย/],
  ['clear', /เคลียร์ริ่ง|เคลียริ่ง|เคลียร์|รื้อถอน|รื้อผิว/],
  ['fill', /ถมดิน|ถมที่|ถมทราย|ถมสระ|ถมบ่อ|ถมปรับ|ปรับพื้นที่|ปรับระดับ|ปรับปรุงพื้นที่|บดอัด/],
];

const GENERIC = /^รับเหมาก่อสร้าง\s*พะเยา\s*เชียงราย\s*โทร/;
const BOILERPLATE = [
  /^วิดีโอผลงาน$/,
  /^รับเหมาก่อสร้าง\s*ถมที่\s*ขุดลอก/,
  /^รับเหมาก่อสร้าง\s*พะเยา\s*เชียงราย/,
  /^รับเหมาก่อสร้าง\s*โทร/,
  /^(ติดต่อ(งาน)?\s*)?โทร\.?\s*0\d/,
];
const PHONE = /(?:โทร\.?\s*)?0\d{1,2}[\s-]?\d{3}[\s-]?\d{4}/g;

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

export const isGenericTitle = (title: string) => GENERIC.test(title.trim());

export function cleanText(text: string) {
  return squash(text
    .replace(/\s*[|｜]\s*เวสสุวรรณ.*$/, '')
    .replace(PHONE, ' ')
    .replace(/\s*เวสสุวรรณ\s*คอนสตรัคชั่น\s*\(?1984\)?\s*$/, ''))
    .replace(/[\s|\-–,:]+$/, '');
}

function lines(body = '') {
  return body.split(/\n+/).map(squash).filter(line => line && !BOILERPLATE.some(re => re.test(line)));
}

export function displayTitle(row: Row, machineLabel?: string) {
  if (row.category === 'equipment' && machineLabel && isGenericTitle(row.title)) return machineLabel;
  if (isGenericTitle(row.title)) {
    const first = lines(row.body).map(cleanText).find(Boolean);
    return first || machineLabel || 'ผลงานของเวสสุวรรณ คอนสตรัคชั่น';
  }
  return cleanText(row.title) || row.title.trim();
}

export function bodyParagraphs(row: Row, machineLabel?: string) {
  const title = displayTitle(row, machineLabel);
  const seen = new Set([squash(title), squash(row.title)]);
  return (row.body || '').split(/\n{2,}/)
    .map(p => p.split('\n').map(line => line.trim()).filter(line => line && !BOILERPLATE.some(re => re.test(squash(line)))).join('\n').replace(PHONE, '').trim())
    .filter(p => {
      const key = squash(p);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function shortTitle(title: string) {
  // "… | บ้านดอนสนาม ดอกคำใต้ จ.พะเยา": a pipe-separated place suffix belongs in the location field.
  const pipe = title.lastIndexOf('|');
  if (pipe > 0 && /บ้าน|ต\.|อ\.|จ\.|ตำบล|อำเภอ|จังหวัด/.test(title.slice(pipe))) title = title.slice(0, pipe);
  const short = squash(title
    .replace(/^(?:บริษัท|บจก\.?)\s*เวสสุวรรณ\s*คอนสตรัคชั่น\s*\(?1984\)?\s*(?:จำกัด)?\s*/, '')
    .replace(/^ส่งมอบ\s*(?:งาน|โครงการ)?\s*/, '')
    .replace(/(?:\s+บ้าน\S+)?(?:\s+หมู่(?:ที่)?\s*\d+)?(?:\s+(?:ต\.|ตำบล)\s*\S+)?(?:\s+(?:อ\.|อำเภอ)\s*\S+)?\s+(?:จ\.|จังหวัด)\s*\S+\s*$/, ''));
  return short || squash(title);
}

export function effectiveCategory(row: Row) {
  if (row.category === 'page' && /^\/2025\/\d+$/.test(row.path) && /ส่งมอบ/.test(row.title)) return 'project';
  return row.category;
}

export function workTypes(text: string): WorkType[] {
  const work = text.replace(/เพื่อ.*?(?=พร้อม|และ|$)/g, ' ');
  return TYPE_RULES.filter(([, re]) => re.test(work)).map(([key]) => key);
}

const ALIASES: { re: RegExp; tambon?: string; amphoe: string }[] = [
  { re: /มหาวิทยาลัยพะเยา/, tambon: 'แม่กา', amphoe: 'เมืองพะเยา' },
  { re: /กว๊านพะเยา/, amphoe: 'เมืองพะเยา' },
];
const SPELLING: [RegExp, string][] = [[/จำปาหวาย/g, 'จำป่าหวาย'], [/พะยา/g, 'พะเยา']];
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stripBoilerplate(text: string) {
  let t = text
    .replace(/รับเหมาก่อสร้าง\s*พะเยา\s*เชียงราย[^\n]*/g, ' ')
    .replace(/รับเหมาก่อสร้าง\s*ถมที่\s*ขุดลอก[^\n]*/g, ' ')
    .replace(/รับเหมาก่อสร้าง\s*โทร[^\n]*/g, ' ');
  for (const [re, to] of SPELLING) t = t.replace(re, to);
  return t;
}

function amphoeCenter(amphoe: string, province: string, places: Place[], districts: District[]) {
  const district = districts.find(d => d.name === amphoe);
  if (district) return { x: district.center[0], y: district.center[1] };
  const members = places.filter(p => p.amphoe === amphoe && p.province === province);
  if (!members.length) return undefined;
  return { x: members.reduce((s, p) => s + p.x, 0) / members.length, y: members.reduce((s, p) => s + p.y, 0) / members.length };
}

export function locate(text: string, places: Place[], districts: District[]): Location | undefined {
  const t = stripBoilerplate(text);
  const phayao = /พะเยา/.test(t);
  const chiangRai = /เชียงราย/.test(t);
  const amphoes = new Set<string>();
  const amphoeRe = /(?:อ\.|อำเภอ)\s*([ก-๙]+)/g;
  for (const m of t.matchAll(amphoeRe)) {
    const name = m[1] === 'เมือง' ? (chiangRai && !phayao ? 'เมืองเชียงราย' : 'เมืองพะเยา') : m[1];
    const known = places.find(p => name.startsWith(p.amphoe));
    if (known) amphoes.add(known.amphoe);
  }
  // Reports often name a Phayao district without "อ." ("บ้านดอนสนาม ดอกคำใต้"). Only names long
  // enough not to occur inside other words count; short ones such as จุน or ปง need the prefix.
  for (const d of districts) {
    if (d.name.length >= 5 && !d.name.startsWith('เมือง') && t.includes(d.name)) amphoes.add(d.name);
  }
  const hits: Place[] = [];
  for (const p of places) {
    if (p.tambon.length < 2) continue;
    const name = escape(p.tambon);
    if (new RegExp(`(?:ต\\.|ตำบล)\\s*${name}`).test(t) || (p.province === 'พะเยา' && new RegExp(`บ้าน${name}`).test(t))) hits.push(p);
  }
  if (hits.length) {
    hits.sort((a, b) => b.tambon.length - a.tambon.length);
    const longest = hits.filter(h => h.tambon === hits[0].tambon);
    const best = longest.find(h => amphoes.has(h.amphoe)) || longest.find(h => h.province === 'พะเยา') || longest[0];
    return { tambon: best.tambon, amphoe: best.amphoe, province: best.province, x: best.x, y: best.y, precision: 'tambon' };
  }
  for (const alias of ALIASES) {
    if (!alias.re.test(t)) continue;
    const place = alias.tambon ? places.find(p => p.tambon === alias.tambon && p.amphoe === alias.amphoe) : undefined;
    if (place) return { tambon: place.tambon, amphoe: place.amphoe, province: place.province, x: place.x, y: place.y, precision: 'tambon' };
    const center = amphoeCenter(alias.amphoe, 'พะเยา', places, districts);
    if (center) return { amphoe: alias.amphoe, province: 'พะเยา', ...center, precision: 'amphoe' };
  }
  for (const amphoe of amphoes) {
    const province = places.find(p => p.amphoe === amphoe)?.province || 'พะเยา';
    const center = amphoeCenter(amphoe, province, places, districts);
    if (center) return { amphoe, province, ...center, precision: 'amphoe' };
  }
  return undefined;
}

const MONTHS: Record<string, [number, string]> = {
  Jan: [1, 'ม.ค.'], Feb: [2, 'ก.พ.'], Mar: [3, 'มี.ค.'], Apr: [4, 'เม.ย.'], May: [5, 'พ.ค.'], Jun: [6, 'มิ.ย.'],
  Jul: [7, 'ก.ค.'], Aug: [8, 'ส.ค.'], Sep: [9, 'ก.ย.'], Oct: [10, 'ต.ค.'], Nov: [11, 'พ.ย.'], Dec: [12, 'ธ.ค.'],
};
const parseDate = (date = '') => date.match(/^(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{2})$/);

export function thaiDate(date = '') {
  const m = parseDate(date.trim());
  if (!m || !MONTHS[m[2]]) return '';
  return `${Number(m[1])} ${MONTHS[m[2]][1]} ${2000 + Number(m[3]) + 543}`;
}

export function sortableDate(date = '') {
  const m = parseDate(date.trim());
  if (!m || !MONTHS[m[2]]) return 0;
  return (2000 + Number(m[3])) * 10000 + MONTHS[m[2]][0] * 100 + Number(m[1]);
}

export function gregorianYear(row: { date?: string; path: string }) {
  const m = parseDate((row.date || '').trim());
  if (m) return 2000 + Number(m[3]);
  const fromPath = row.path.match(/^\/(?:project-)?(20\d\d)/);
  return fromPath ? Number(fromPath[1]) : undefined;
}

const SIZE = /(?:(สูงเฉลี่ย|สูง|ลึก|ความยาว|ยาว|กว้าง|หนา)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(ไร่|งาน|ตารางวา|ตร\.\s?ว\.|ตารางเมตร|ตร\.\s?ม\.|กิโลเมตร|กม\.|เซนติเมตร|เมตร|ซม\.|cm|ตัน|ลูกบาศก์เมตร|ลบ\.\s?ม\.|คิว)/g;
const UNIT: Record<string, string> = { cm: 'ซม.', 'เซนติเมตร': 'ซม.' };

export function sizes(text: string) {
  const out: string[] = [];
  for (const m of text.matchAll(SIZE)) {
    const value = Number(m[2].replace(/,/g, ''));
    if ((m[3] === 'งาน' || m[3] === 'ไร่') && value >= 1900) continue;
    const item = `${m[1] ? m[1] + ' ' : ''}${m[2]} ${UNIT[m[3]] || m[3]}`;
    if (!out.includes(item)) out.push(item);
    if (out.length === 3) break;
  }
  return out;
}

const INSTITUTIONS = [
  /มหาวิทยาลัย[ก-๙]+/,
  /สหกรณ์[ก-๙]+/,
  /โรงเรียน[ก-๙]+/,
  /(?:องค์การบริหารส่วนตำบล|อบต\.)\s?[ก-๙]+/,
  /เทศบาล(?:ตำบล|เมือง|นคร)?\s?[ก-๙]+/,
];

function canonicalInstitution(name: string) {
  return name
    .replace(/^องค์การบริหารส่วนตำบล\s*/, 'อบต.')
    .replace(/^อบต\.\s+/, 'อบต.')
    .replace(/การเกษต(?!ร)/, 'การเกษตร')
    .replace(/การเกษตร์/, 'การเกษตร')
    .replace(/จำปาหวาย/, 'จำป่าหวาย')
    .replace(/^(สหกรณ์การเกษตรเมืองพะเยา).+$/, '$1');
}

export function institution(text: string) {
  let found: { index: number; value: string } | undefined;
  for (const re of INSTITUTIONS) {
    const m = text.match(re);
    if (m && m.index !== undefined && (!found || m.index < found.index)) found = { index: m.index, value: m[0] };
  }
  return found ? canonicalInstitution(found.value) : undefined;
}
