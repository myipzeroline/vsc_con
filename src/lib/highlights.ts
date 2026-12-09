import type { Content } from './types';

/** Keep curated ordering while tolerating renamed, missing or unpublished links. */
export function selectHighlights(
  rows: Content[], category: Content['category'], limit: number, preferred: string[] = [],
): Content[] {
  const available = rows.filter(row => row.published && row.category === category && !['/blog', '/privacy'].includes(row.path));
  const byPath = new Map(available.map(row => [row.path, row]));
  const paths = [...new Set([...preferred, ...available.map(row => row.path)])];
  return paths.flatMap(path => byPath.has(path) ? [byPath.get(path)!] : []).slice(0, Math.max(0, limit));
}
