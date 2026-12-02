import { useEffect, useState } from 'react'
import { supabase, type Block, type Task } from './lib/supabase'
import { toHM, today } from './lib/time'

export default function DailyPanel({ tasks }: { tasks: Task[] }) {
  const [blocks, setBlocks] = useState<Block[]>([]); const [min, setMin] = useState(0); const [exam, setExam] = useState<{ title: string; exam_date: string } | null>(null)
  useEffect(() => { (async () => {
    const lo = new Date(); lo.setHours(0, 0, 0, 0)
    const [b, s, e] = await Promise.all([
      supabase.from('schedule_blocks').select('*').eq('day', today()).order('start_min'),
      supabase.from('study_sessions').select('duration_min').eq('kind', 'focus').gte('started_at', lo.toISOString()),
      supabase.from('exams').select('title,exam_date').gte('exam_date', today()).order('exam_date').limit(1)])
    setBlocks((b.data ?? []) as Block[]); setMin((s.data ?? []).reduce((a, x) => a + x.duration_min, 0)); setExam(e.data?.[0] ?? null) })() }, [])
  const now = new Date(); const nm = now.getHours() * 60 + now.getMinutes()
  const next = blocks.find(b => b.end_min > nm); const t = tasks.filter(x => x.deadline?.slice(0, 10) === today())
  const rest = t.filter(x => !x.completed); const days = exam ? Math.round((+new Date(exam.exam_date + 'T00:00') - +new Date(today() + 'T00:00')) / 864e5) : 0
  return <aside className="hidden xl:flex w-72 flex-col gap-3 border-l border-line p-4 fixed inset-y-0 right-0 overflow-y-auto" aria-label="Günün icmalı">
    <h2 className="text-sm font-medium text-slate-400">Günün icmalı</h2>
    <div className="card !p-3"><p className="text-xs text-slate-400">Qalan tapşırıq</p><p className="text-2xl font-semibold text-accent">{rest.length}</p>
      {rest.slice(0, 3).map(x => <p key={x.id} className="text-xs truncate mt-1">• {x.title}</p>)}</div>
    <div className="card !p-3"><p className="text-xs text-slate-400">Növbəti blok</p>{next ? <p className="text-sm mt-1">{toHM(next.start_min)}–{toHM(next.end_min)} · {next.title}</p> : <p className="text-sm text-slate-500 mt-1">Bu gün başqa blok yoxdur</p>}</div>
    <div className="card !p-3"><p className="text-xs text-slate-400">Bu gün fokus</p><p className="text-2xl font-semibold text-accent">{min} <span className="text-sm font-normal">dəq</span></p></div>
    <div className="card !p-3"><p className="text-xs text-slate-400">Ən yaxın imtahan</p>{exam ? <p className="text-sm mt-1">{exam.title} · {days === 0 ? 'bu gün' : days + ' gün qalıb'}</p> : <p className="text-sm text-slate-500 mt-1">Yoxdur</p>}</div></aside>
}
