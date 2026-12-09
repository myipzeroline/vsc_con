'use client';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Send, X } from 'lucide-react';

type Turn = { role: 'user' | 'assistant'; content: string };
const SUGGESTIONS = ['รับถมดินแถวดอกคำใต้ไหม', 'มีรถบดให้เช่าไหม', 'ถมดิน 1 ไร่ สูง 1 เมตร ใช้ดินกี่คิว', 'เคยทำงานให้หน่วยงานไหนบ้าง'];

// Paths the assistant cites ("/projects", "/contact#quote") become links; everything else stays text.
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(\/[^\s)\]、，,]+)/g);
  return <>{parts.map((part, i) => part.startsWith('/') && part.length > 1 ? <Link key={i} href={part}>{part}</Link> : <Fragment key={i}>{part}</Fragment>)}</>;
}

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [turns]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  useEffect(() => () => abort.current?.abort(), []);

  async function ask(question: string) {
    const text = question.trim().slice(0, 500);
    if (!text || busy) return;
    const history: Turn[] = [...turns, { role: 'user', content: text }];
    setTurns([...history, { role: 'assistant', content: '' }]);
    setDraft('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.current.signal,
        body: JSON.stringify({ messages: history.filter(t => t.content).slice(-8) }),
      });
      if (!response.ok || !response.body) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'ผู้ช่วยตอบไม่ได้ในขณะนี้');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setTurns([...history, { role: 'assistant', content: answer }]);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setTurns([...history, { role: 'assistant', content: `${(error as Error).message} ติดต่อทีมงานได้ทาง LINE หรือขอใบเสนอราคาที่ /contact#quote` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button ref={toggle} type="button" className="assistant-toggle" aria-expanded={open} aria-controls="assistant-panel" onClick={() => setOpen(!open)}>
        {open ? <X size={20} /> : <MessageCircleQuestion size={20} />}{open ? 'ปิดผู้ช่วย' : 'ถามผู้ช่วย AI'}
      </button>
      {open && (
        <section id="assistant-panel" className="assistant" role="dialog" aria-label="ผู้ช่วย AI ของเวสสุวรรณ">
          <div className="assistant__head">
            <div>
              <strong>ผู้ช่วยเวสสุวรรณ (AI)</strong>
              <p>ตอบจากข้อมูลในเว็บไซต์นี้ ไม่ใช่ใบเสนอราคา · ประมวลผลโดย Claude</p>
            </div>
            <button type="button" className="place__close" style={{ position: 'static' }} onClick={() => setOpen(false)} aria-label="ปิดผู้ช่วย"><X size={18} /></button>
          </div>
          <div className="assistant__log" ref={log} aria-live="polite">
            {turns.length === 0 && (
              <>
                <p className="bubble bubble--bot">สวัสดีครับ ถามเรื่องงานถมดิน ขุดลอก ถนน อาคาร หรือการเช่าเครื่องจักรได้เลย ผมจะตอบจากผลงานและข้อมูลของบริษัท เรื่องราคาจะส่งต่อให้ทีมงานประเมินให้ฟรี</p>
                <div className="assistant__suggest">{SUGGESTIONS.map(s => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>
              </>
            )}
            {turns.map((t, i) => (
              <p key={i} className={t.role === 'user' ? 'bubble bubble--user' : 'bubble bubble--bot'}>
                {t.content ? <Linkified text={t.content} /> : <span className="meta">กำลังค้นข้อมูล…</span>}
              </p>
            ))}
          </div>
          <form onSubmit={e => { e.preventDefault(); ask(draft); }}>
            <input ref={input} value={draft} onChange={e => setDraft(e.target.value)} maxLength={500} placeholder="พิมพ์คำถาม" aria-label="คำถามถึงผู้ช่วย" disabled={busy} />
            <button type="submit" disabled={busy || !draft.trim()} aria-label="ส่งคำถาม"><Send size={18} /></button>
          </form>
        </section>
      )}
    </>
  );
}
