import { useEffect, useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { supabase, type Subject, type Task } from '../lib/supabase'
import { weekStart } from '../lib/time'

type P = { subjects: Subject[]; tasks: Task[]; reload: () => void | Promise<void> }
const blank = { name: '', color: '#8BDBA5', target: 180, diff: 3 }

export default function Subjects({ subjects, tasks, reload }: P) {
  const [f, setF] = useState(blank); const [editId, setEditId] = useState<string | null>(null); const [err, setErr] = useState('')
  const [week, setWeek] = useState<Record<string, number>>({})
  useEffect(() => { supabase.from('study_sessions').select('subject_id,duration_min').eq('kind', 'focus').gte('started_at', weekStart(new Date()).toISOString()).then(r => {
    if (r.error) return setErr(r.error.message)
    const m: Record<string, number> = {}; r.data.forEach(x => { if (x.subject_id) m[x.subject_id] = (m[x.subject_id] ?? 0) + x.duration_min }); setWeek(m) }) }, [])
  async function save(e: FormEvent) {
    e.preventDefault(); if (!f.name.trim()) return setErr('Ad tələb olunur'); if (f.target < 0) return setErr('Hədəf mənfi ola bilməz')
    const row = { name: f.name.trim(), color: f.color, weekly_target_min: f.target, difficulty: f.diff }
    const { error } = editId ? await supabase.from('subjects').update(row).eq('id', editId) : await supabase.from('subjects').insert(row)
    if (error) return setErr(error.message); setErr(''); setEditId(null); setF(blank); reload()
  }
  const edit = (s: Subject) => { setEditId(s.id); setF({ name: s.name, color: s.color, target: s.weekly_target_min, diff: s.difficulty }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const del = async (s: Subject) => { if (confirm(`"${s.name}" silinsin? Tapşırıqlar fənnsiz qalacaq.`)) { await supabase.from('subjects').delete().eq('id', s.id); reload() } }
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Fənlər</h1>
    <form onSubmit={save} className="card grid grid-cols-2 md:grid-cols-5 gap-2">
      <input className="inp col-span-2 md:col-span-1" placeholder="Fənn adı" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Fənn adı" />
      <input className="inp h-10" type="color" value={f.color} onChange={e => setF({ ...f, color: e.target.value })} aria-label="Rəng" />
      <input className="inp" type="number" min={0} step={15} value={f.target} onChange={e => setF({ ...f, target: +e.target.value })} aria-label="Həftəlik hədəf (dəq)" />
      <select className="inp" value={f.diff} onChange={e => setF({ ...f, diff: +e.target.value })} aria-label="Çətinlik">{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Çətinlik {n}</option>)}</select>
      <button className="btn">{editId ? 'Yadda saxla' : 'Əlavə et'}</button>
      {editId && <button type="button" className="inp col-span-2 md:col-span-5 text-center" onClick={() => { setEditId(null); setF(blank); setErr('') }}>Redaktəni ləğv et</button>}
      {err && <p className="col-span-full text-sm text-amber-300" role="alert">{err}</p>}</form>
    {subjects.length === 0 ? <p className="text-sm text-slate-400">Hələ fənn yoxdur.</p> :
      <ul className="grid md:grid-cols-2 gap-2">{subjects.map(s => { const ts = tasks.filter(t => t.subject_id === s.id); const dn = ts.filter(t => t.completed).length
        const min = week[s.id] ?? 0; const pct = s.weekly_target_min ? Math.min(100, Math.round(min / s.weekly_target_min * 100)) : 0
        return <li key={s.id} className="card space-y-2"><div className="flex items-center gap-2"><span className="flex-1 font-medium" style={{ color: s.color }}>{s.name}</span>
          <button onClick={() => edit(s)} aria-label="Redaktə"><Pencil size={16} /></button><button onClick={() => del(s)} aria-label="Sil" className="text-red-400"><Trash2 size={16} /></button></div>
          <div><div className="flex justify-between text-xs text-slate-400 mb-1"><span>Bu həftə: {min} / {s.weekly_target_min} dəq</span><span>{pct}%</span></div>
            <div className="h-1.5 rounded bg-bg" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-1.5 rounded" style={{ width: pct + '%', background: s.color }} /></div></div>
          <p className="text-xs text-slate-400">Çətinlik {s.difficulty} · tapşırıq: {dn}/{ts.length} tamamlanıb</p></li> })}</ul>}</div>
}
