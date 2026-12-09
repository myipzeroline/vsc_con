import 'server-only';
import { cache } from 'react';
import { db } from './db';
import legacySeo from '../../data/legacy-seo.json';
import projectStories from '../../data/project-stories.json';
import { contentSeo } from './seo';
const legacy = legacySeo as Record<string,{title:string;description:string}>;
const stories = projectStories as Record<string,NonNullable<Content['projectStory']>>;
function enrichContent(row: Content): Content { return {...row,seoTitle:contentSeo(row,legacy[row.path]).title,projectStory:row.projectStory??stories[row.path]}; }
// Official channels linked from the legacy site; settings values (editable in admin) win.
const LEGACY_CHANNELS = { line: 'https://line.me/ti/p/B37umIbvSf', youtube: 'https://www.youtube.com/channel/UCoE-93ZnhvNhJp9Ki6ESFlQ', tiktok: 'https://vt.tiktok.com/ZSJbj1cTX/' };
function enrichSettings(settings: SiteSettings): SiteSettings {
  return {...settings,contact:{...LEGACY_CHANNELS,...settings.contact},seo:{
    title:settings.seo.title === 'เวสสุวรรณ คอนสตรัคชั่น (1984) | รับเหมาก่อสร้าง พะเยา เชียงราย' ? legacy['/'].title : settings.seo.title,
    description:settings.seo.description === 'รับเหมาก่อสร้าง ถมดิน ขุดลอก ปรับพื้นที่ และเช่าเครื่องจักร พะเยา เชียงราย โดยทีมงานมืออาชีพ โทร. 082-492-6999' ? legacy['/'].description : settings.seo.description,
  }};
}
import { normalizeContentPath } from './content-path';
import { readPreviewData } from './preview-data';
import type { RowDataPacket } from 'mysql2';
import type { Content, SiteSettings } from './types';

const preview = cache(readPreviewData);
const usePreview = () => process.env.VSC_CONTENT_SOURCE === 'local';

// The full content table is several MB and the database may be remote, so public reads are kept
// in memory for a few minutes and refreshed in the background (stale-while-revalidate).
// Admin reads (published=false) always go to the database, and saves call invalidateContent().
const TTL = 5 * 60_000;
type Memo<T> = { at: number; value: Promise<T>; refreshing?: boolean };
const memoStore = globalThis as unknown as { vscMemo?: Map<string, Memo<unknown>> };
function remember<T>(key: string, load: () => Promise<T>, ttl = TTL): Promise<T> {
  const store = (memoStore.vscMemo ??= new Map());
  const hit = store.get(key) as Memo<T> | undefined;
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  if (hit) {
    if (!hit.refreshing) {
      hit.refreshing = true;
      const next = load();
      next.then(() => store.set(key, { at: Date.now(), value: next }), () => { hit.refreshing = false; });
    }
    return hit.value;
  }
  const value = load();
  store.set(key, { at: Date.now(), value });
  value.catch(() => store.delete(key));
  return value;
}
export function invalidateContent() {
  memoStore.vscMemo?.clear();
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  if (usePreview()) return enrichSettings((await preview()).settings);
  return remember('settings', async () => {
    const [rows] = await db.query<RowDataPacket[]>("SELECT data FROM vsc_settings WHERE id='site'");
    if (!rows.length) throw Error('Run npm run db:init');
    return enrichSettings(typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data);
  }, 60_000);
});

async function loadContents(published: boolean): Promise<Content[]> {
  const [rows] = await db.query<RowDataPacket[]>(`SELECT data FROM vsc_content ${published ? 'WHERE published=1' : ''} ORDER BY sort_order, updated_at DESC`);
  return rows.map(row => enrichContent(typeof row.data === 'string' ? JSON.parse(row.data) : row.data));
}

export const getContents = cache(async (published = true): Promise<Content[]> => {
  if (usePreview()) return (await preview()).contents.filter(row => !published || row.published).map(enrichContent);
  return published ? remember('contents', () => loadContents(true)) : loadContents(false);
});

export async function getByPath(path: string): Promise<Content | undefined> {
  path = normalizeContentPath(path);
  if (usePreview()) return (await getContents()).find(row => row.path === path);
  const [rows] = await db.query<RowDataPacket[]>('SELECT data FROM vsc_content WHERE path=? AND published=1 LIMIT 1', [path]);
  return rows[0] ? enrichContent(typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data) : undefined;
}
