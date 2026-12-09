import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Content, SiteSettings } from './types';

/** Explicit, read-only preview source; never a silent database fallback. */
export async function readPreviewData(): Promise<{ contents: Content[]; settings: SiteSettings }> {
  const [contents, settings] = await Promise.all([
    readFile(path.join(process.cwd(), 'data/imported.json'), 'utf8'),
    readFile(path.join(process.cwd(), 'data/settings.json'), 'utf8'),
  ]);
  return { contents: JSON.parse(contents), settings: JSON.parse(settings) };
}
