import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { selectHighlights as select } from '../src/lib/highlights.ts';

test('highlights retain named project URLs and exclude unpublished and duplicate entries', () => {
  assert.equal(typeof select, 'function', 'highlight selection is available');
  const row = (path, published = true) => ({path, category:'project', published, title:path, image:'/image.jpg'});
  const rows = [row('/hidden', false), row('/earthworks'), row('/concrete'), row('/earthworks')];
  assert.deepEqual(select(rows, 'project', 3).map(r => r.path), ['/earthworks', '/concrete']);
});

test('preferred links determine order and missing links are filled from available content', () => {
  assert.equal(typeof select, 'function');
  const rows = ['/earthworks','/concrete','/drainage'].map(path => ({path, category:'project', published:true}));
  assert.deepEqual(select(rows, 'project', 3, ['/missing','/drainage','/drainage']).map(r => r.path), ['/drainage','/earthworks','/concrete']);
});

test('the real imported dataset provides project, equipment and news highlights', async () => {
  assert.equal(typeof select, 'function');
  const rows = JSON.parse(await readFile(new URL('../data/imported.json', import.meta.url)));
  for (const category of ['project','equipment','article']) {
    const result = select(rows, category, 3);
    assert.equal(result.length, 3);
    assert.ok(result.every(r => r.category === category && r.published));
    assert.equal(new Set(result.map(r => r.path)).size, 3);
  }
});
