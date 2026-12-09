import fs from 'node:fs';
import path from 'node:path';
import {load} from 'cheerio';
const directory=process.argv[2] || '/private/tmp/vsc-seo-audit';
const paths=JSON.parse(fs.readFileSync(path.join(directory,'paths.json'),'utf8'));
const legacy=JSON.parse(fs.readFileSync('data/legacy-seo.json','utf8'));
const normalize=value=>(value||'').replace(/\s+/g,' ').trim();
const errors=[];let restored=0;
for(let i=0;i<paths.length;i++){
 const route=paths[i];const $=load(fs.readFileSync(path.join(directory,`${i}.html`),'utf8'));
 const title=$('title').text(), description=$('meta[name="description"]').attr('content');
 const canonical=$('link[rel="canonical"]').attr('href');
 const expected=new URL(route,'https://www.vessuwanconstruction.com').href;
 if(!canonical || new URL(canonical).href!==expected) errors.push({route,issue:'canonical',actual:canonical,expected});
 if(!title||!description) errors.push({route,issue:'missing title/description'});
 if($('main h1').length!==1) errors.push({route,issue:'main heading'});
 if(($('meta[name="robots"]').attr('content')||'').includes('noindex')) errors.push({route,issue:'unexpected noindex'});
 if(legacy[route]){
  if(normalize(title)!==normalize(legacy[route].title)) errors.push({route,issue:'legacy title',actual:title,expected:legacy[route].title});else restored++;
  if(legacy[route].description&&normalize(description)!==normalize(legacy[route].description))errors.push({route,issue:'legacy description'});
 }
 $('script[type="application/ld+json"]').each((_,el)=>{try{JSON.parse($(el).text());}catch{errors.push({route,issue:'invalid JSON-LD'});}});
}
const result={checked:paths.length,legacyTitlesMatched:restored,errors};
fs.writeFileSync(path.join(directory,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(errors.length)process.exitCode=1;
