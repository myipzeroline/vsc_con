import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { load } from 'cheerio';
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
const rows=JSON.parse(await readFile('data/imported.json','utf8'));
const paths=[...new Set(['/', '/services','/projects','/equipment','/news','/company-profile','/contact',...rows.map(row=>row.path)])];
let checked=0;
for(let start=0;start<paths.length;start+=8) {
  await Promise.all(paths.slice(start,start+8).map(async path=>{
    const response=await fetch(base+path);
    assert.equal(response.status,200,`HTTP ${path}`);
    const $=load(await response.text());
    assert.equal($('main h1').length,1,`main heading ${path}`);
    assert.equal($('html').attr('lang'),'th');
    checked++;
  }));
}
const response=await fetch(base+'/missing-page-superpowers-987654');
assert.equal(response.status,404);
const $=load(await (await fetch(base)).text());
assert.equal($('.expertise-card').length,6);
assert.equal($('.projects-section .story-card').length,3);
assert.equal($('.machinery-card').length,4);
const internalLinks=[...new Set($('a[href^="/"]').map((_,el)=>$(el).attr('href')).get())];
for(const href of internalLinks) {
  assert.equal((await fetch(base+href)).status,200,`Home link ${href}`);
}
console.log(`PASS: ${checked} routes, main headings, Thai language, 404, homepage sections and ${internalLinks.length} homepage links.`);
