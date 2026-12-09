import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const artifacts=process.env.TEST_ARTIFACT_DIR || path.join(tmpdir(), 'vsc-review');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
const browser = await chromium.launch({headless:true, channel:'chrome'});
const errors=[];
const page = await browser.newPage({viewport:{width:1440,height:1000}});
page.on('pageerror', error => errors.push(error.message));
await mkdir(artifacts, {recursive:true});
try {
  const response=await page.goto(base, {waitUntil:'networkidle'});
  assert.equal(response.status(),200);
  await page.locator('main h1').waitFor();
  assert.match(await page.locator('main h1').innerText(), /สร้างรากฐานที่มั่นคง/);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.expertise-card').count(),6);
  assert.equal(await page.locator('.projects-section .story-card').count(),3);
  assert.equal(await page.locator('.machinery-card').count(),4);
  await page.screenshot({path:path.join(artifacts,'desktop.png'),fullPage:true});
  for(const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.ok(size.scroll<=size.viewport, `overflow at ${width}: ${size.scroll}`);
  }
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:path.join(artifacts,'mobile.png'),fullPage:true});
  const menu=page.getByRole('button',{name:'เปิดเมนู',exact:true});
  await menu.click();
  await page.getByRole('navigation',{name:'เมนูหลัก'}).getByRole('link',{name:'ผลงานของเรา',exact:true}).click();
  await page.waitForURL('**/projects');
  assert.equal(await page.getByRole('button',{name:'เปิดเมนู',exact:true}).getAttribute('aria-expanded'),'false');
  const search=page.getByRole('textbox',{name:'ค้นหารายการ'});
  await search.fill('no-matching-project-987654');
  await page.getByText('ไม่พบรายการที่ค้นหา ลองใช้คำค้นอื่น').waitFor();
  await page.getByRole('button',{name:'ล้างการค้นหา'}).click();
  const initialCount=await page.locator('.content-card').count();
  assert.equal(initialCount,12);
  await page.getByRole('button',{name:'แสดงเพิ่มเติม'}).click();
  assert.equal(await page.locator('.content-card').count(),24);
  const detail=await page.locator('.content-card').first().getAttribute('href');
  const result=await page.goto(base+detail,{waitUntil:'domcontentloaded'});
  assert.equal(result.status(),200);
  assert.equal(await page.locator('main h1').count(),1);
  for(const route of ['/company-profile','/services','/equipment','/news','/contact']) {
    const result=await page.goto(base+route,{waitUntil:'domcontentloaded'});
    assert.equal(result.status(),200,route);
    assert.equal(await page.locator('main h1').count(),1,route);
  }
  const bad=await page.goto(base+'/missing-page-superpowers-987654',{waitUntil:'domcontentloaded'});
  assert.equal(bad.status(),404);
  assert.deepEqual(errors,[]);
  console.log('PASS: homepage sections, 5 viewport widths, mobile navigation, search, pagination, detail, 5 main routes, 404, no client errors.');
  console.log(`Screenshots: ${artifacts}`);
} finally { await browser.close(); }
