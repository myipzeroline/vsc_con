import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeContentPath } from '../src/lib/content-path.ts';

test('encoded Thai URLs resolve the original imported record without changing route boundaries', async()=>{
  assert.equal(typeof normalizeContentPath,'function');
  const rows=JSON.parse(await readFile('data/imported.json','utf8'));
  for(const row of rows){
    assert.equal(normalizeContentPath(encodeURI(row.path)),row.path);
    assert.equal(normalizeContentPath(row.path),row.path);
  }
  assert.equal(normalizeContentPath('/a%2Fb'),'/a%2Fb');
});

test('malformed percent escapes remain an unmatched path rather than throwing a server error',()=>{
  assert.equal(typeof normalizeContentPath,'function');
  assert.equal(normalizeContentPath('/bad%E0%A4'),'/bad%E0%A4');
  assert.equal(normalizeContentPath('/100%'),'/100%');
});
