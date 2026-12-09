import {load} from 'cheerio';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const origin='https://www.vessuwanconstruction.com';
await fs.mkdir('data/legacy',{recursive:true}); await fs.mkdir('public/images',{recursive:true});
const fetchText=async url=>{const r=await fetch(encodeURI(decodeURI(url)),{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(`${r.status}: ${url}`);return r.text();};
const sitemap=await fetchText(origin+'/sitemap.xml');
await fs.writeFile('data/legacy/sitemap.xml',sitemap);
const xml=load(sitemap,{xmlMode:true});
const urls=[...new Set([origin+'/',...xml('loc').map((i,e)=>xml(e).text()).get()])];
const records=[],failures=[];
const clean=t=>t.replace(/[\u200b\ufeff]/g,'').replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n').trim();
const normalize=u=>{try{const x=new URL(u,origin);return x.host.replace(/^www\./,'')==='vessuwanconstruction.com'?decodeURI(x.pathname):x.href;}catch{return '';}};
const category=p=> /project|ผลงาน|งานขุด|งานถม|งานทำถนน|โครงการ/.test(p)?'project':/รถ|เครื่องจักร|หัวลาก/.test(p)?'equipment':/รับถม|รับขุด|รับเหมา|บริการ|ขายดิน/.test(p)?'service':/blog|csr|กิจกรรม|อบรม|สมัคร|บทความ/.test(p)?'article':'page';
let cursor=0;
async function worker(){while(cursor<urls.length){const url=urls[cursor++];try{
 const id=createHash('sha256').update(url).digest('hex').slice(0,16);let html;try{html=await fs.readFile(`data/legacy/${id}.html`,'utf8');}catch{html=await fetchText(url);await fs.writeFile(`data/legacy/${id}.html`,html);}
 const $=load(html);const root=$('#dm_content').length?$('#dm_content'): $('body');root.find('script,style,noscript,nav,form').remove();
 const title=clean(root.find('h1').first().text()||$('meta[property="og:title"]').attr('content')||$('title').text());
 const paragraphs=[...new Set(root.find('.dmNewParagraph, .postDescription, .blog-post-content p').map((i,e)=>clean($(e).text())).get().filter(t=>t&&t!=='Related Projects'&&t!=='List of Services'))];
 const images=[...new Set(root.find('img,[data-background-image]').map((i,e)=>$(e).attr('data-src')||$(e).attr('data-background-image')||$(e).attr('src')).get().filter(u=>u&&/^https?:/.test(u)&&!/facebook|Grunge|logo|blank/i.test(u)))];
 const links=[];const seen=new Set();root.find('a[href]').each((i,e)=>{const a=$(e),href=normalize(a.attr('href')),text=clean(a.find('.itemName').first().text()||a.text());if(href&&text&&!seen.has(href)&&!href.startsWith('javascript:')){seen.add(href);links.push({href,text,image:a.find('[data-background-image]').attr('data-background-image')||a.find('img').attr('data-src')||a.find('img').attr('src')||'',date:clean(a.find('.itemText').text())});}});
 const videos=[...new Set(root.find('iframe').map((i,e)=>$(e).attr('src')||$(e).attr('data-src')).get().filter(u=>u&&/youtube|vimeo/.test(u)))];
 const pathname=decodeURI(new URL(url).pathname);const desc=$('meta[name="description"]').attr('content')||paragraphs.find(p=>p!==title)||title;
 records.push({id,path:pathname,title,category:category(pathname),description:clean(desc),body:paragraphs.join('\n\n'),image:images[0]||$('meta[property="og:image"]').attr('content')||'',images,links,videos,published:true,sourceUrl:url,date:$('meta[property="article:published_time"]').attr('content')||'',sortOrder:urls.indexOf(url)});
 if(records.length%25===0)console.log(`Imported ${records.length}/${urls.length}`);
 }catch(e){failures.push({url,error:e.message});console.log('Import failed',url,e.message);}}}
await Promise.all(Array.from({length:6},worker));
records.sort((a,b)=>a.sortOrder-b.sortOrder);
const home=records.find(r=>r.path==='/');
for(const r of records){for(const p of records){const link=p.links.find(l=>l.href===r.path);if(link?.image&&!r.image)r.image=link.image;if(link?.date&&!r.date)r.date=link.date;}if(r.category==='page'&&r.path!=='/'&&!/company-profile|contact|wallpaper|blog/.test(r.path)&&r.path.split('/').length===2)r.category='article';}
await fs.writeFile('data/imported.json',JSON.stringify(records,null,2));
await fs.writeFile('data/import-report.json',JSON.stringify({createdAt:new Date().toISOString(),total:urls.length,imported:records.length,failures},null,2));
const assets={logo:'https://irp-cdn.multiscreensite.com/3d4263ff/dms3rep/multi/vessuwanconstruction_logo.svg', 'logo-white':'https://irp-cdn.multiscreensite.com/3d4263ff/dms3rep/multi/vessuwanconstruction_logo_white.svg',hero:'https://irp.cdn-website.com/3d4263ff/dms3rep/multi/opt/471258623_1310785283658906_8422062545166957176_n-730h.jpg',about:'https://irp.cdn-website.com/3d4263ff/dms3rep/multi/opt/1747391061289-1920w.jpg'};
for(const [name,url] of Object.entries(assets)){try{const r=await fetch(url);if(!r.ok)throw Error(r.status);await fs.writeFile(`public/images/${name}.${name.includes('logo')?'svg':'jpg'}`,Buffer.from(await r.arrayBuffer()));}catch(e){console.log('Asset error',name,e.message);}}
console.log(JSON.stringify({total:urls.length,imported:records.length,failures:failures.length,homeLinks:home?.links.length}));
