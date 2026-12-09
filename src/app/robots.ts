import {absoluteUrl} from '@/lib/seo';
export const dynamic='force-dynamic';
export default function robots(){
 if(process.env.VSC_CONTENT_SOURCE==='local') return {rules:{userAgent:'*',disallow:'/'}};
 return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api/']},sitemap:absoluteUrl('/sitemap.xml')};
}
