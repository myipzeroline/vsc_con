import test from 'node:test';
import assert from 'node:assert/strict';
import { BRAND, MAX_PHOTOS, draftWarnings, pickPhotos, toDraft, writerBrief, writerSystem } from '../src/lib/writer.ts';

const upload = n => `/media/${String(n).padStart(8, '0')}-0000-4000-8000-000000000000.jpg`;
const cdn = 'https://irp.cdn-website.com/1c6b1b3a/dms3rep/multi/site-1280w.jpg';

test('the writer sees the cover first, each photo once, and only photos the server can load', () => {
  const photos = pickPhotos(upload(1), [upload(1), upload(2), 'https://example.com/x.jpg', cdn, '', upload(3), upload(4), upload(5), upload(6), upload(7)]);
  assert.equal(photos[0], upload(1));
  assert.equal(photos.length, MAX_PHOTOS);
  assert.ok(photos.includes(cdn));
  assert.ok(!photos.includes('https://example.com/x.jpg'));
  assert.ok(!photos.includes('/media/../../.env.local'));
  assert.equal(new Set(photos).size, photos.length);
  assert.deepEqual(pickPhotos('/media/../../.env.local', ['']), []);
});

test('the brief carries only the facts the site extracted, and says when there are no photos', () => {
  const facts = {
    title: 'ถมดินสร้างบ้าน 2 ไร่ ต.บ้านต๋อม อ.เมืองพะเยา', workType: 'ถมดินและปรับพื้นที่', sizes: ['2 ไร่'],
    place: 'ต.บ้านต๋อม อ.เมืองพะเยา จ.พะเยา', delivered: '9 ธ.ค. 2569',
    record: { total: 294, sameType: 81, district: 'เมืองพะเยา', sameDistrict: 120 },
  };
  const brief = writerBrief(facts, 2);
  for (const s of ['ถมดินสร้างบ้าน 2 ไร่', 'ถมดินและปรับพื้นที่', '2 ไร่', 'ต.บ้านต๋อม อ.เมืองพะเยา จ.พะเยา', '9 ธ.ค. 2569', '81', '120', 'Photos 1–2']) {
    assert.ok(brief.includes(s), s);
  }
  const bare = writerBrief({ title: 'งานใหม่', sizes: [], record: { total: 294 } }, 0);
  assert.ok(!/undefined|null|NaN/.test(bare));
  assert.match(bare, /no photos/i);
});

test('the system prompt is byte-stable so the API can cache it', () => {
  const facts = '<company_facts>\nfacts\n</company_facts>';
  assert.equal(writerSystem(facts), writerSystem(facts));
  assert.ok(writerSystem(facts).endsWith(facts));
});

test('a draft maps photo numbers to URLs and ends the title with the company name exactly once', () => {
  const photos = [upload(1), upload(2)];
  const draft = toDraft({
    seoTitle: '  ถมดินสร้างบ้าน 2 ไร่ ต.บ้านต๋อม | เวสสุวรรณ คอนสตรัคชั่น (1984) ',
    description: 'ส่งมอบงานถมดิน\nพื้นที่ 2 ไร่',
    paragraphs: [' ย่อหน้าแรก ', '', 'ย่อหน้าสอง'],
    photos: [{ photo: 1, alt: ' รถเกรดเดอร์ปรับระดับดิน ' }, { photo: 3, alt: 'ไม่มีภาพนี้' }, { photo: 2, alt: '  ' }],
  }, photos);
  assert.equal(draft.seoTitle, `ถมดินสร้างบ้าน 2 ไร่ ต.บ้านต๋อม | ${BRAND}`);
  assert.equal(draft.description, 'ส่งมอบงานถมดิน พื้นที่ 2 ไร่');
  assert.equal(draft.body, 'ย่อหน้าแรก\n\nย่อหน้าสอง');
  assert.deepEqual(draft.imageAlts, { [upload(1)]: 'รถเกรดเดอร์ปรับระดับดิน' });
  assert.equal(toDraft({ seoTitle: 'งานถนน', description: '', paragraphs: [], photos: [] }, []).seoTitle, `งานถนน | ${BRAND}`);
});

test('warnings tell the owner what the title is missing', () => {
  assert.deepEqual(draftWarnings({ place: 'ต.แม่กา', workType: 'ถนน', photos: 1 }), []);
  const all = draftWarnings({ photos: 0 }).join(' ');
  assert.match(all, /ตำบล|อำเภอ/);
  assert.match(all, /ประเภทงาน/);
  assert.match(all, /รูป/);
});
