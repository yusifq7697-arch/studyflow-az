import { useState } from 'react'
import { supabase, type Subject, type Task } from '../lib/supabase'
import { plan, type PlanTask, type Settings, type Slot } from '../lib/planner'
import { addDays, isoLocal, toHM } from '../lib/time'

export default function Planner({ subjects }: { subjects: Subject[] }) {
  const [days, setDays] = useState(7); const [prev, setPrev] = useState<Slot[] | null>(null)
  const [tasks, setTasks] = useState<Task[]>([]); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [ok, setOk] = useState('')

  async function generate() {
    setBusy(true); setMsg(''); setOk(''); setPrev(null)
    const from = new Date(); const start = isoLocal(from); const end = isoLocal(addDays(from, days - 1))
    const [t, b, s] = await Promise.all([
      supabase.from('tasks').select('*').eq('completed', false),
      supabase.from('schedule_blocks').select('*').eq('manual', true).gte('day', start).lte('day', end),
      supabase.from('user_settings').select('*').maybeSingle()])
    setBusy(false)
    if (t.error || b.error || s.error) return setMsg((t.error || b.error || s.error)!.message)
    const st = s.data ?? { study_start: 480, study_end: 1320, sleep_start: 1410, sleep_end: 420, school_start: null, school_end: null, break_min: 10 }
    const settings: Settings = { studyStart: st.study_start, studyEnd: st.study_end, sleepStart: st.sleep_start, sleepEnd: st.sleep_end,
      school: st.school_start != null && st.school_end != null ? { start: st.school_start, end: st.school_end } : null, breakMin: st.break_min, maxChunk: 90, availableDays: st.available_days ?? [0, 1, 2, 3, 4, 5, 6] }
    const fixed: Slot[] = (b.data ?? []).map(x => ({ taskId: x.task_id ?? '', date: x.day, start: x.start_min, end: x.end_min }))
    const nowMin = from.getHours() * 60 + from.getMinutes(); fixed.push({ taskId: '', date: start, start: 0, end: Math.ceil(nowMin / 15) * 15 }) // keçmiş vaxt
    setTasks(t.data as Task[])
    const res = plan(t.data as PlanTask[], fixed, settings, from, days)
    setPrev(res); if (res.length === 0) setMsg('Planlaşdırılacaq tapşırıq və ya boş vaxt tapılmadı.')
  }
  async function apply() {
    if (!prev || prev.length === 0) return; setBusy(true); setMsg('')
    const from = new Date(); const start = isoLocal(from); const end = isoLocal(addDays(from, days - 1))
    const { data: old, error } = await supabase.from('schedule_blocks').select('id').eq('manual', false).gte('day', start).lte('day', end)
    if (error) { setBusy(false); return setMsg(error.message) }
    if (old && old.length > 0 && !confirm(`${old.length} əvvəlki avtomatik blok silinib yenisi ilə əvəz olunacaq. Əl ilə yaradılan bloklara toxunulmayacaq. Davam edilsin?`)) { setBusy(false); return }
    if (old && old.length > 0) { const d = await supabase.from('schedule_blocks').delete().in('id', old.map(o => o.id)); if (d.error) { setBusy(false); return setMsg(d.error.message) } }
    const rows = prev.map(p => { const t = tasks.find(x => x.id === p.taskId); return { title: t?.title ?? 'Tapşırıq', subject_id: t?.subject_id ?? null, task_id: p.taskId, day: p.date, start_min: p.start, end_min: p.end, manual: false } })
    const r = await supabase.from('schedule_blocks').insert(rows); setBusy(false)
    if (r.error) return setMsg(r.error.message)
    setOk(`${rows.length} blok cədvələ əlavə olundu.`); setPrev(null)
  }
  const placed = (id: string) => (prev ?? []).filter(p => p.taskId === id).reduce((a, p) => a + p.end - p.start, 0)
  const unfit = prev ? tasks.filter(t => placed(t.id) < t.estimated_min) : []
  const dates = prev ? [...new Set(prev.map(p => p.date))].sort() : []

  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Ağıllı planlayıcı</h1>
    <div className="card space-y-3"><p className="text-sm text-slate-400">Qaydalar: son tarix, prioritet, çətinlik, yuxu/dərs saatları və əl ilə yaradılmış bloklar nəzərə alınır. Əvvəlcə önizləmə göstərilir, heç nə avtomatik yazılmır.</p>
      <div className="flex gap-2 items-center"><label className="text-sm" htmlFor="days">Gün sayı</label>
        <select id="days" className="inp max-w-[8rem]" value={days} onChange={e => setDays(+e.target.value)}>{[3, 7, 14].map(n => <option key={n} value={n}>{n}</option>)}</select>
        <button className="btn" onClick={generate} disabled={busy}>{busy ? 'Gözləyin…' : 'Plan hazırla'}</button></div>
      {msg && <p className="text-sm text-amber-300" role="alert">{msg}</p>}{ok && <p className="text-sm text-accent">{ok}</p>}</div>
    {prev && prev.length > 0 && <>
      {unfit.length > 0 && <p className="card text-sm text-amber-300">Tam yerləşmədi: {unfit.map(t => t.title).join(', ')}. Gün sayını artırın və ya ayarlarda boş vaxtı genişləndirin.</p>}
      {dates.map(d => <section key={d} className="card !p-3"><h2 className="text-sm font-medium mb-2 capitalize">{new Date(d + 'T00:00').toLocaleDateString('az-AZ', { weekday: 'long', day: 'numeric', month: 'short' })}</h2>
        <ul className="space-y-1">{prev.filter(p => p.date === d).sort((a, b) => a.start - b.start).map((p, i) => { const t = tasks.find(x => x.id === p.taskId); const s = subjects.find(x => x.id === t?.subject_id)
          return <li key={i} className="flex gap-3 text-sm rounded bg-bg px-3 py-2 border-l-4" style={{ borderColor: s?.color ?? '#8BDBA5' }}><span className="text-slate-400 tabular-nums">{toHM(p.start)}–{toHM(p.end)}</span><span className="truncate">{t?.title}</span></li> })}</ul></section>)}
      <div className="flex gap-2 sticky bottom-20 md:bottom-4"><button className="btn flex-1" onClick={apply} disabled={busy}>Planı tətbiq et</button><button className="inp !w-auto" onClick={() => setPrev(null)}>Ləğv et</button></div></>}</div>
}
