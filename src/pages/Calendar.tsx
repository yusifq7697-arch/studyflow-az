import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase, type Block, type Subject, type Task } from '../lib/supabase'
import { addDays, isoLocal, toHM, today, weekStart } from '../lib/time'

type Ex = { id: string; title: string; exam_date: string }
type Ses = { started_at: string; duration_min: number }
const HEAD = ['B.e.', 'Ç.a.', 'Çər.', 'C.a.', 'Cümə', 'Şən.', 'Baz.']

export default function Calendar({ subjects }: { subjects: Subject[] }) {
  const [m, setM] = useState(() => { const d = new Date(); d.setDate(1); return d }); const [sel, setSel] = useState(today())
  const [tasks, setTasks] = useState<Task[]>([]); const [exams, setExams] = useState<Ex[]>([]); const [blocks, setBlocks] = useState<Block[]>([]); const [ses, setSes] = useState<Ses[]>([])
  const [err, setErr] = useState(''); const gs = weekStart(m)
  useEffect(() => { (async () => {
    const a = isoLocal(gs), b = isoLocal(addDays(gs, 41)); const lo = gs.toISOString(), hi = addDays(gs, 42).toISOString()
    const [t, e, bl, s] = await Promise.all([
      supabase.from('tasks').select('*').gte('deadline', a).lte('deadline', b),
      supabase.from('exams').select('id,title,exam_date').gte('exam_date', a).lte('exam_date', b),
      supabase.from('schedule_blocks').select('*').gte('day', a).lte('day', b).order('start_min'),
      supabase.from('study_sessions').select('started_at,duration_min').eq('kind', 'focus').gte('started_at', lo).lt('started_at', hi)])
    const bad = t.error || e.error || bl.error || s.error; if (bad) return setErr(bad.message); setErr('')
    setTasks(t.data as Task[]); setExams(e.data as Ex[]); setBlocks(bl.data as Block[]); setSes(s.data as Ses[]) })() }, [m]) // eslint-disable-line
  const sesOn = (d: string) => ses.filter(s => isoLocal(new Date(s.started_at)) === d)
  const dayTasks = tasks.filter(t => t.deadline?.slice(0, 10) === sel); const done = dayTasks.filter(t => t.completed).length
  const pct = dayTasks.length ? Math.round(done / dayTasks.length * 100) : 0; const focus = sesOn(sel).reduce((a, s) => a + s.duration_min, 0)
  const move = (n: number) => { const d = new Date(m); d.setMonth(d.getMonth() + n); setM(d) }
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Təqvim</h1>
    <div className="flex items-center justify-between"><button className="p-2" aria-label="Əvvəlki ay" onClick={() => move(-1)}><ChevronLeft /></button>
      <span className="font-medium capitalize">{m.toLocaleDateString('az-AZ', { month: 'long', year: 'numeric' })}</span><button className="p-2" aria-label="Növbəti ay" onClick={() => move(1)}><ChevronRight /></button></div>
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}
    <div className="card !p-2"><div className="grid grid-cols-7 text-center text-[11px] text-slate-400 mb-1">{HEAD.map(h => <span key={h}>{h}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">{Array.from({ length: 42 }, (_, i) => addDays(gs, i)).map(d => { const k = isoLocal(d); const inM = d.getMonth() === m.getMonth()
        const hasT = tasks.some(t => t.deadline?.slice(0, 10) === k), hasE = exams.some(e => e.exam_date === k), hasB = blocks.some(b => b.day === k), hasS = sesOn(k).length > 0
        return <button key={k} onClick={() => setSel(k)} aria-label={d.toLocaleDateString('az-AZ', { day: 'numeric', month: 'long' })} aria-pressed={sel === k}
          className={'aspect-square rounded-lg text-sm flex flex-col items-center justify-center gap-0.5 border ' + (sel === k ? 'border-accent bg-accent/10 ' : k === today() ? 'border-line bg-bg ' : 'border-transparent ') + (inM ? '' : 'opacity-35')}>
          {d.getDate()}<span className="flex gap-0.5 h-1.5">{hasT && <i className="h-1.5 w-1.5 rounded-full bg-[#8BDBA5]" />}{hasE && <i className="h-1.5 w-1.5 rounded-full bg-red-400" />}{hasB && <i className="h-1.5 w-1.5 rounded-full bg-sky-400" />}{hasS && <i className="h-1.5 w-1.5 rounded-full bg-violet-400" />}</span></button> })}</div>
      <p className="text-[11px] text-slate-400 mt-2 flex flex-wrap gap-x-3"><span><i className="inline-block h-1.5 w-1.5 rounded-full bg-[#8BDBA5]" /> Tapşırıq</span><span><i className="inline-block h-1.5 w-1.5 rounded-full bg-red-400" /> İmtahan</span><span><i className="inline-block h-1.5 w-1.5 rounded-full bg-sky-400" /> Blok</span><span><i className="inline-block h-1.5 w-1.5 rounded-full bg-violet-400" /> Fokus</span></p></div>
    <section className="card space-y-3"><h2 className="font-medium capitalize">{new Date(sel + 'T00:00').toLocaleDateString('az-AZ', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <div><div className="flex justify-between text-xs text-slate-400 mb-1"><span>Günün irəliləyişi ({done}/{dayTasks.length})</span><span>{pct}% · fokus {focus} dəq</span></div><div className="h-2 rounded bg-bg"><div className="h-2 rounded bg-accent" style={{ width: pct + '%' }} /></div></div>
      {exams.filter(e => e.exam_date === sel).map(e => <p key={e.id} className="text-sm text-red-300">İmtahan: {e.title}</p>)}
      {blocks.filter(b => b.day === sel).map(b => { const s = subjects.find(x => x.id === b.subject_id); return <p key={b.id} className="text-sm border-l-4 pl-2" style={{ borderColor: s?.color ?? '#8BDBA5' }}>{toHM(b.start_min)}–{toHM(b.end_min)} · {b.title}</p> })}
      {dayTasks.map(t => <p key={t.id} className={'text-sm ' + (t.completed ? 'line-through text-slate-500' : '')}>• {t.title}</p>)}
      {dayTasks.length + blocks.filter(b => b.day === sel).length + exams.filter(e => e.exam_date === sel).length === 0 && <p className="text-sm text-slate-400">Bu gün üçün qeyd yoxdur.</p>}</section></div>
}
