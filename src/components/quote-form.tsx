'use client';
import { useState } from 'react';
import { ArrowRight, CircleCheck, LoaderCircle } from 'lucide-react';
import { AREA_UNITS, JOB_OPTIONS, PROVINCE_AREAS } from './quote-starter';
import { LineIcon } from './icons';

type Prefill = { type?: string; area?: string; unit?: string; height?: string; amphoe?: string };
type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent'; id?: number } | { kind: 'error'; message: string; fields: Record<string, string> };
const TIMELINES = ['ภายใน 1 เดือน', '1–3 เดือน', 'มากกว่า 3 เดือน', 'ยังไม่แน่ใจ'];

export function QuoteForm({ prefill, line, phone }: { prefill: Prefill; line?: string; phone: string }) {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [type, setType] = useState(prefill.type && JOB_OPTIONS.some(o => o.value === prefill.type) ? prefill.type : 'fill');
  const fields = state.kind === 'error' ? state.fields : {};
  const invalid = (name: string) => (fields[name] ? { 'aria-invalid': true as const, 'aria-describedby': `${name}-error` } : {});
  const error = (name: string) => fields[name] && <span className="field-error" id={`${name}-error`}>{fields[name]}</span>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    setState({ kind: 'sending' });
    try {
      const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, sourcePage: document.referrer || location.pathname }) });
      const result = await response.json().catch(() => ({}));
      if (response.ok) setState({ kind: 'sent', id: result.id });
      else setState({ kind: 'error', message: result.error || 'ส่งคำขอไม่สำเร็จ กรุณาลองอีกครั้ง', fields: result.fields || {} });
    } catch {
      setState({ kind: 'error', message: 'เชื่อมต่อไม่สำเร็จ ข้อมูลยังอยู่ในฟอร์ม กดส่งอีกครั้ง หรือติดต่อทาง LINE/โทรศัพท์', fields: {} });
    }
  }

  if (state.kind === 'sent') {
    return (
      <div className="form" role="status">
        <div className="form__msg form__msg--ok"><CircleCheck size={20} style={{ display: 'inline', verticalAlign: '-4px', marginRight: 8 }} />ได้รับคำขอแล้ว{state.id ? ` เลขที่ ${state.id}` : ''}</div>
        <div className="form__foot">
          <p style={{ fontSize: '1rem', color: 'var(--ink-2)' }}>ทีมงานจะติดต่อกลับตามเบอร์ที่ให้ไว้เพื่อนัดสำรวจหน้างาน ถ้าต้องการคุยทันที ติดต่อได้ทาง LINE หรือโทร {phone}</p>
          {line && <a className="btn" href={line} target="_blank" rel="noreferrer"><LineIcon />คุยทาง LINE</a>}
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate aria-describedby="quote-note">
      {state.kind === 'error' && <div className="form__msg form__msg--error" role="alert">{state.message}</div>}
      <div className="form__grid">
        <label className="span-2">
          <span className="field-label">งานที่ต้องการ</span>
          <select name="workType" value={type} onChange={e => setType(e.target.value)} {...invalid('workType')}>
            {JOB_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {error('workType')}
        </label>
        <label>
          <span className="field-label">ขนาดพื้นที่ (ถ้าทราบ)</span>
          <span className="area">
            <input name="area" inputMode="decimal" defaultValue={prefill.area} placeholder="เช่น 2" aria-label="ขนาดพื้นที่" />
            <select name="unit" defaultValue={prefill.unit || 'rai'} aria-label="หน่วยพื้นที่">
              {AREA_UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </span>
        </label>
        <label>
          <span className="field-label">{type === 'fill' ? 'ความสูงที่ต้องการถม (เมตร)' : 'ขนาดหรือปริมาณงานอื่น ๆ'}</span>
          <input name="height" defaultValue={prefill.height} inputMode={type === 'fill' ? 'decimal' : 'text'} placeholder={type === 'fill' ? 'เช่น 1.5' : 'เช่น ยาว 200 เมตร'} />
        </label>
        <label>
          <span className="field-label">อำเภอ</span>
          <select name="amphoe" defaultValue={prefill.amphoe && PROVINCE_AREAS.includes(prefill.amphoe) ? prefill.amphoe : 'เมืองพะเยา'}>
            {PROVINCE_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">ตำบล / หมู่บ้าน / จุดสังเกต</span>
          <input name="place" autoComplete="address-level3" placeholder="เช่น ต.จำป่าหวาย ใกล้โรงเรียน" />
        </label>
        <label>
          <span className="field-label">ต้องการเริ่มงาน</span>
          <select name="timeline" defaultValue="ยังไม่แน่ใจ">{TIMELINES.map(t => <option key={t}>{t}</option>)}</select>
        </label>
        <label>
          <span className="field-label">ชื่อผู้ติดต่อ</span>
          <input name="name" autoComplete="name" required {...invalid('name')} />
          {error('name')}
        </label>
        <label>
          <span className="field-label">เบอร์โทรศัพท์</span>
          <input name="phone" type="tel" autoComplete="tel" inputMode="tel" required placeholder="08x-xxx-xxxx" {...invalid('phone')} />
          {error('phone')}
        </label>
        <label>
          <span className="field-label">LINE ID (ถ้ามี)</span>
          <input name="lineId" autoComplete="off" />
        </label>
        <label className="span-2">
          <span className="field-label">รายละเอียดเพิ่มเติม</span>
          <textarea name="message" placeholder="เช่น สภาพพื้นที่ ทางเข้าออก หรือแบบที่มีอยู่" />
        </label>
        <label className="hp" aria-hidden="true">เว็บไซต์<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="form__foot">
        <button className="btn btn--mark" type="submit" disabled={state.kind === 'sending'}>
          {state.kind === 'sending' ? <><LoaderCircle className="spin" />กำลังส่ง…</> : <>ส่งคำขอใบเสนอราคา <ArrowRight /></>}
        </button>
        <p id="quote-note">ประเมินราคาฟรี ข้อมูลนี้ใช้เพื่อติดต่อกลับเรื่องงานของคุณเท่านั้น</p>
      </div>
    </form>
  );
}
