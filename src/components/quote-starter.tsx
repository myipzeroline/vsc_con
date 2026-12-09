import { ArrowRight } from 'lucide-react';
import { WORK_TYPES } from '@/lib/catalog';

export const JOB_OPTIONS = [...WORK_TYPES.map(t => ({ value: t.key, label: t.label })), { value: 'machine', label: 'เช่าเครื่องจักร' }, { value: 'other', label: 'งานอื่น ๆ' }];
export const AREA_UNITS = [{ value: 'rai', label: 'ไร่' }, { value: 'ngan', label: 'งาน' }, { value: 'wa', label: 'ตร.ว.' }, { value: 'sqm', label: 'ตร.ม.' }];
export const PROVINCE_AREAS = ['เมืองพะเยา', 'ดอกคำใต้', 'ภูกามยาว', 'แม่ใจ', 'จุน', 'เชียงคำ', 'ภูซาง', 'ปง', 'เชียงม่วน', 'จังหวัดเชียงราย', 'พื้นที่อื่น'];

// A plain GET form: it works before JavaScript loads and lands on the full quote form, prefilled.
export function QuoteStarter() {
  return (
    <form className="starter" action="/contact#quote" method="get" aria-label="เริ่มขอใบเสนอราคา">
      <div className="starter__title">เริ่มขอใบเสนอราคา <span>ประเมินราคาฟรี</span></div>
      <div className="starter__fields">
        <label className="span-2">
          <span className="field-label">งานที่ต้องการ</span>
          <select name="type" defaultValue="fill">
            {JOB_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">ขนาดพื้นที่ (ถ้าทราบ)</span>
          <span className="area">
            <input name="area" inputMode="decimal" pattern="[0-9.,]*" placeholder="เช่น 2" aria-label="ขนาดพื้นที่" />
            <select name="unit" defaultValue="rai" aria-label="หน่วยพื้นที่">
              {AREA_UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </span>
        </label>
        <label>
          <span className="field-label">อำเภอ</span>
          <select name="amphoe" defaultValue="เมืองพะเยา">
            {PROVINCE_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      </div>
      <button type="submit">กรอกรายละเอียดต่อ <ArrowRight /></button>
    </form>
  );
}
