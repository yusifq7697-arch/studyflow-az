import { useCallback, useEffect, useState } from 'react'
import { supabase, type Subject, type Task } from '../lib/supabase'
import { useAuth } from '../auth'
import { addDays, isoLocal, today } from '../lib/time'

type Ses = { subject_id: string | null; duration_min: number }

export default function Review({ subjects }: { subjects: Subject[] }) {
  const { session } = useAuth(); const [day, setDay] = useState(today()); const [planned, setPlanned] = useState<Task[]>([]); const [older, setOlder] = useState<Task[]>([])
  const [ses, setSes] = useState<Ses[]>([]); const [note, setNote] = useState(''); const [to, setTo] = useState(isoLocal(addDays(new Date(), 1)))
  const [err, setErr] = useState(''); const [msg, setMsg] = useState('')
  const load = useCallback(async () => {
    const lo = new Date(day + 'T00:00'), hi = addDays(lo, 1)
    const [p, o, s, r] = await Promise.all([
      supabase.from('tasks').select('*').eq('deadline', day),
      supabase.from('tasks').select('*').eq('completed', false).lt('deadline', day),
      supabase.from('study_sessions').select('subject_id,duration_min').eq('kind', 'focus').gte('started_at', lo.toISOString()).lt('started_at', hi.toISOString()),
      supabase.from('daily_reviews').select('notes').eq('day', day).maybeSingle()])
    const bad = p.error || o.error || s.error || r.error; if (bad) return setErr(bad.message); setErr('')
    setPlanned(p.data as Task[]); setOlder(o.data as Task[]); setSes(s.data as Ses[]); setNote(r.data?.notes ?? '')
  }, [day])
  useEffect(() => { load() }, [load])
  const completed = planned.filter(t => t.completed); const missed = [...planned.filter(t => !t.completed), ...older]
  const minutes = ses.reduce((a, s) => a + s.duration_min, 0)
  async function moveTasks(ids: string[]) {
    if (ids.length === 0) return; if (to === day) return setErr('Başqa gün seçin')
    const { error } = await supabase.from('tasks').update({ deadline: to }).in('id', ids); if (error) return setErr(error.message); setMsg(`${ids.length} tapşırıq ${to} tarixinə köçürüldü.`); load()
  }
  async function saveNote() {
    const { error } = await supabase.from('daily_reviews').upsert({ user_id: session!.user.id, day, notes: note.trim() || null }, { onConflict: 'user_id,day' })
    if (error) return setErr(error.message); setErr(''); setMsg('Qeyd yadda saxlanıldı.')
  }
  const rows = subjects.map(s => { const pt = planned.filter(t => t.subject_id === s.id); return { s, total: pt.length, done: pt.filter(t => t.completed).length, min: ses.filter(x => x.subject_id === s.id).reduce((a, x) => a + x.duration_min, 0) } }).filter(r => r.total || r.min)
  const isToday = day === today()
  return <div className="space-y-4"><div className="flex items-center justify-between gap-2"><h1 className="text-2xl font-semibold">Günlük icmal</h1>
    <input className="inp !w-auto" type="date" value={day} max={today()} onChange={e => { setDay(e.target.value || today()); setMsg('') }} aria-label="Gün" /></div>
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}{msg && <p className="text-sm text-accent">{msg}</p>}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Planlaşdırılan', planned.length], ['Tamamlanan', completed.length], [isToday ? 'Qalan / gecikmiş' : 'Buraxılmış', missed.length], ['Fokus vaxtı (dəq)', minutes]].map(([l, v]) =>
      <div key={l} className="card"><p className="text-xs text-slate-400">{l}</p><p className="text-2xl font-semibold text-accent">{v}</p></div>)}</div>
    <section className="card space-y-2"><h2 className="font-medium">{isToday ? 'Bitməmiş tapşırıqlar' : 'Buraxılmış tapşırıqlar'}</h2>
      {missed.length === 0 ? <p className="text-sm text-slate-400">Bitməmiş tapşırıq yoxdur.</p> : <>
        <ul className="space-y-1 text-sm">{missed.map(t => <li key={t.id} className="flex items-center gap-2"><span className="flex-1 truncate">{t.title}<span className="text-xs text-slate-500"> · {t.deadline?.slice(0, 10)}</span></span>
          <button className="text-xs text-accent" onClick={() => moveTasks([t.id])}>Köçür</button></li>)}</ul>
        <div className="flex gap-2 items-center pt-1"><label className="text-xs text-slate-400" htmlFor="mv">Köçür:</label><input id="mv" className="inp !w-auto" type="date" value={to} onChange={e => setTo(e.target.value)} />
          <button className="btn" onClick={() => moveTasks(missed.map(t => t.id))}>Hamısını köçür</button></div></>}</section>
    <section className="card space-y-2"><h2 className="font-medium">Fənn üzrə irəliləyiş</h2>
      {rows.length === 0 ? <p className="text-sm text-slate-400">Bu gün üçün məlumat yoxdur.</p> : rows.map(r => <div key={r.s.id} className="text-sm"><div className="flex justify-between"><span style={{ color: r.s.color }}>{r.s.name}</span><span className="text-slate-400">{r.done}/{r.total} tapşırıq · {r.min} dəq</span></div>
        <div className="h-1.5 rounded bg-bg mt-1"><div className="h-1.5 rounded" style={{ width: (r.total ? r.done / r.total * 100 : 0) + '%', background: r.s.color }} /></div></div>)}</section>
    <section className="card space-y-2"><h2 className="font-medium">Günün qeydi</h2><textarea className="inp" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Nə yaxşı keçdi? Sabah nəyi dəyişərdin?" aria-label="Günün qeydi" /><button className="btn" onClick={saveNote}>Qeydi saxla</button></section></div>
}
