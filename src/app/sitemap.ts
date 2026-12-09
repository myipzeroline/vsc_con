import {getContents} from '@/lib/content';
import {absoluteUrl} from '@/lib/seo';
export const dynamic='force-dynamic';
export default async function sitemap(){
 const rows=await getContents();
 const paths=[...new Set(['/', '/services','/projects','/equipment','/news',...rows.map(row=>row.path)])]
   .filter(path=>!/^\/(admin|api|media)(\/|$)/.test(path)&&path!=='/legacy-home');
 return paths.map(path=>({url:absoluteUrl(path),changeFrequency:'monthly' as const,priority:path==='/'?1:.7}));
}
