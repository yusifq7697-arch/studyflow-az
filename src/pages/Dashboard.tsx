import { useEffect, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { supabase, type Block, type Subject, type Task } from '../lib/supabase'
import { addDays, isoLocal, toHM, today, weekStart } from '../lib/time'

type Ex = { id: string; title: string; exam_date: string }
type Ses = { started_at: string; duration_min: number }
const WD = ['B.e.', 'Ç.a.', 'Çər.', 'C.a.', 'Cümə', 'Şən.', 'Baz.']
const left = (d: string) => Math.round((+new Date(d + 'T00:00') - +new Date(today() + 'T00:00')) / 864e5)

export default function Dashboard({ subjects, tasks, reload }: { subjects: Subject[]; tasks: Task[]; reload: () => void | Promise<void> }) {
  const now = new Date(); const t0 = today(); const ws = weekStart(now)
  const [ses, setSes] = useState<Ses[]>([]); const [exams, setExams] = useState<Ex[]>([]); const [blocks, setBlocks] = useState<Block[]>([]); const [err, setErr] = useState('')
  const [open, setOpen] = useState(false); const [title, setTitle] = useState(''); const [subj, setSubj] = useState(''); const [dur, setDur] = useState(30)
  useEffect(() => { (async () => {
    const [s, e, b] = await Promise.all([
      supabase.from('study_sessions').select('started_at,duration_min').eq('kind', 'focus').gte('started_at', ws.toISOString()),
      supabase.from('exams').select('id,title,exam_date').gte('exam_date', t0).order('exam_date').limit(3),
      supabase.from('schedule_blocks').select('*').eq('day', t0).order('start_min')])
    const bad = s.error || e.error || b.error; if (bad) return setErr(bad.message)
    setSes(s.data as Ses[]); setExams(e.data as Ex[]); setBlocks(b.data as Block[]) })() }, []) // eslint-disable-line
  async function quickAdd(e: FormEvent) {
    e.preventDefault(); if (!title.trim()) return setErr('Başlıq tələb olunur')
    const { error } = await supabase.from('tasks').insert({ title: title.trim(), subject_id: subj || null, deadline: t0, estimated_min: dur })
    if (error) return setErr(error.message); setErr(''); setTitle(''); setOpen(false); reload()
  }
  const todays = tasks.filter(t => t.deadline?.slice(0, 10) === t0); const done = todays.filter(t => t.completed).length
  const pct = todays.length ? Math.round(done / todays.length * 100) : 0
  const weekDone = tasks.filter(t => t.completed && t.completed_at && new Date(t.completed_at) >= ws).length
  const perDay = Array.from({ length: 7 }, (_, i) => { const k = isoLocal(addDays(ws, i)); return ses.filter(s => isoLocal(new Date(s.started_at)) === k).reduce((a, s) => a + s.duration_min, 0) })
  const weekMin = perDay.reduce((a, b) => a + b, 0); const max = Math.max(30, ...perDay)
  const h = now.getHours(); const greet = h < 12 ? 'Sabahın xeyir' : h < 18 ? 'Günortan xeyir' : 'Axşamın xeyir'
  return <div className="space-y-4">
    <div className="flex items-start justify-between gap-2"><div><h1 className="text-2xl font-semibold">{greet}!</h1><p className="text-slate-400 text-sm capitalize">{now.toLocaleDateString('az-AZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <button className="btn flex items-center gap-1" onClick={() => setOpen(!open)} aria-expanded={open}><Plus size={16} />Tapşırıq</button></div>
    {open && <form onSubmit={quickAdd} className="card grid grid-cols-2 md:grid-cols-4 gap-2"><input className="inp col-span-2" placeholder="Bu gün üçün tapşırıq" value={title} onChange={e => setTitle(e.target.value)} aria-label="Başlıq" autoFocus />
      <select className="inp" value={subj} onChange={e => setSubj(e.target.value)} aria-label="Fənn"><option value="">Fənn yoxdur</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className="inp" type="number" min={5} step={5} value={dur} onChange={e => setDur(+e.target.value)} aria-label="Müddət (dəq)" /><button className="btn col-span-2 md:col-span-4">Əlavə et</button></form>}
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Bu gün', todays.length], ['Tamamlanıb', done], ['Qalan', todays.length - done], ['Bu həftə tamamlanan', weekDone]].map(([l, v]) => <div key={l} className="card"><p className="text-xs text-slate-400">{l}</p><p className="text-2xl font-semibold text-accent">{v}</p></div>)}</div>
    <div className="card"><div className="flex justify-between text-sm mb-2"><span>Günlük irəliləyiş</span><span>{pct}%</span></div><div className="h-2 rounded bg-bg" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded bg-accent transition-all" style={{ width: pct + '%' }} /></div></div>
    <div className="grid md:grid-cols-2 gap-3">
      <section className="card"><h2 className="font-medium mb-2">Bu günün tapşırıqları</h2>{todays.length === 0 ? <p className="text-sm text-slate-400">Bu gün üçün tapşırıq yoxdur.</p> : <ul className="space-y-1 text-sm">{todays.map(t => <li key={t.id} className={t.completed ? 'line-through text-slate-500' : ''}>{t.title}</li>)}</ul>}</section>
      <section className="card"><h2 className="font-medium mb-2">Bu günün cədvəli</h2>{blocks.length === 0 ? <p className="text-sm text-slate-400">Bu gün blok yoxdur.</p> : <ul className="space-y-1 text-sm">{blocks.map(b => { const s = subjects.find(x => x.id === b.subject_id); return <li key={b.id} className="border-l-4 pl-2" style={{ borderColor: s?.color ?? '#8BDBA5' }}>{toHM(b.start_min)}–{toHM(b.end_min)} · {b.title}</li> })}</ul>}</section>
      <section className="card"><h2 className="font-medium mb-2">Yaxınlaşan imtahanlar</h2>{exams.length === 0 ? <p className="text-sm text-slate-400">Yaxınlaşan imtahan yoxdur.</p> : <ul className="space-y-1 text-sm">{exams.map(x => <li key={x.id} className="flex justify-between"><span className="truncate">{x.title}</span><span className="text-accent whitespace-nowrap">{left(x.exam_date) === 0 ? 'Bu gün' : left(x.exam_date) + ' gün'}</span></li>)}</ul>}</section>
      <section className="card"><div className="flex justify-between mb-2"><h2 className="font-medium">Həftəlik fokus</h2><span className="text-sm text-slate-400">{weekMin} dəq</span></div>
        <div className="flex items-end gap-2 h-24">{perDay.map((m, i) => <div key={i} className="flex-1 flex flex-col items-center gap-1"><div className="w-full rounded bg-accent/80" style={{ height: Math.max(2, m / max * 72) + 'px' }} title={m + ' dəq'} /><span className="text-[10px] text-slate-400">{WD[i]}</span></div>)}</div></section></div></div>
}
