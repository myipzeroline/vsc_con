/** Reject mutations before auth/session, database, or upload side effects in preview. */
export function previewWriteResponse(source = process.env.VSC_CONTENT_SOURCE): Response | null {
  return source === 'local'
    ? Response.json({ error: 'โหมดแสดงตัวอย่างไม่รองรับการแก้ไขข้อมูล' }, { status: 503 })
    : null;
}
