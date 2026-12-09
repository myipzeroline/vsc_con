'use client';
import type { Content, ProjectStory, Comparison } from '@/lib/types';
import { BeforeAfter } from './before-after';
export function ProjectFields({ item, onChange }: { item: Content; onChange: (item: Content) => void }) {
  if (item.category !== 'project') return null;
  const story: ProjectStory = item.projectStory || { challenge: '', approach: '', outcome: '' };
  const comparison: Comparison = item.comparison || { before: '', after: '', caption: '', confirmed: false };
  const updateComparison = (value: Partial<Comparison>) => onChange({...item,comparison:{...comparison,...value}});
  return <section className="project-editor">
    <h2>เรื่องราวโครงการ</h2><p>ใช้ข้อมูลจริงจากโครงการ ช่องที่เว้นว่างจะไม่แสดงบนเว็บไซต์</p>
    {([['challenge','โจทย์ของโครงการ'],['approach','ขอบเขตและวิธีทำงาน'],['outcome','ผลงานที่เกิดขึ้น']] as const).map(([key,label])=><label className="field" key={key}>{label}<textarea value={story[key]} rows={3} onChange={e=>onChange({...item,projectStory:{...story,[key]:e.target.value}})} /></label>)}
    <h2>ภาพก่อน–หลัง</h2><p>เลือกภาพงานเดียวกันและมุมใกล้เคียงกัน อัปโหลดภาพในกล่องด้านข้างแล้วนำ URL มาใส่</p>
    <label className="field">ภาพก่อนดำเนินงาน (URL)<input value={comparison.before} onChange={e=>updateComparison({before:e.target.value,confirmed:false})}/></label>
    <label className="field">ภาพหลังดำเนินงาน (URL)<input value={comparison.after} onChange={e=>updateComparison({after:e.target.value,confirmed:false})}/></label>
    <label className="field">คำบรรยายคู่ภาพ<input value={comparison.caption} onChange={e=>updateComparison({caption:e.target.value})}/></label>
    <label className="checkbox-field"><input type="checkbox" checked={comparison.confirmed} onChange={e=>updateComparison({confirmed:e.target.checked})}/>ยืนยันว่าเป็นภาพก่อนและหลังของโครงการเดียวกัน และเปิดแสดงบนเว็บ</label>
    <BeforeAfter comparison={comparison} title={item.title}/>
  </section>;
}
