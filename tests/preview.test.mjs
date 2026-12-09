import test from 'node:test';
import assert from 'node:assert/strict';
import * as preview from '../src/lib/preview-data.ts';

test('preview snapshot includes all imported routes and configured contact information', async () => {
  assert.equal(typeof preview.readPreviewData, 'function');
  const {contents, settings} = await preview.readPreviewData();
  assert.equal(contents.length, 399);
  assert.ok(contents.some(r => r.path === '/contact'));
  assert.ok(contents.some(r => r.path === '/company-profile'));
  assert.equal(settings.contact.phone, '082-492-6999');
  assert.equal(new Set(contents.map(r => r.path)).size, 398);
});
