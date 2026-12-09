import test from 'node:test';
import assert from 'node:assert/strict';
import * as guard from '../src/lib/preview-write.ts';
test('local preview rejects writes before any persistence is attempted', async () => {
  assert.equal(typeof guard.previewWriteResponse,'function');
  const response=guard.previewWriteResponse('local');
  assert.equal(response.status,503);
  assert.equal((await response.json()).error,'โหมดแสดงตัวอย่างไม่รองรับการแก้ไขข้อมูล');
});
test('database mode continues through normal authentication and validation', () => {
  assert.equal(typeof guard.previewWriteResponse,'function');
  assert.equal(guard.previewWriteResponse('database'),null);
  assert.equal(guard.previewWriteResponse(''),null);
});
