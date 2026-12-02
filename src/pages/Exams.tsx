import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { supabase, type Subject } from '../lib/supabase'
import { today } from '../lib/time'

type Exam = { id: string; subject_id: string | null; title: string; exam_date: string; goal: string | null; progress: number }
const blank = { title: '', subject_id: '', exam_date: today(), goal: '' }
const daysLeft = (d: string) => Math.round((+new Date(d + 'T00:00') - +new Date(today() + 'T00:00')) / 864e5)

export default function Exams({ subjects }: { subjects: Subject[] }) {
  const [list, setList] = useState<Exam[]>([]); const [f, setF] = useState(blank); const [editId, setEditId] = useState<string | null>(null)
  const [err, setErr] = useState(''); const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('exams').select('*').order('exam_date')
    if (error) setErr(error.message); else setList(data as Exam[]); setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])
  async function save(e: FormEvent) {
    e.preventDefault(); if (!f.title.trim()) return setErr('Ad tələb olunur'); if (!f.exam_date) return setErr('Tarix tələb olunur')
    const row = { title: f.title.trim(), subject_id: f.subject_id || null, exam_date: f.exam_date, goal: f.goal.trim() || null }
    const { error } = editId ? await supabase.from('exams').update(row).eq('id', editId) : await supabase.from('exams').insert(row)
    if (error) return setErr(error.message); setErr(''); setEditId(null); setF(blank); load()
  }
  const setProg = (id: string, v: number) => setList(l => l.map(x => x.id === id ? { ...x, progress: v } : x))
  const saveProg = async (x: Exam) => { const { error } = await supabase.from('exams').update({ progress: x.progress }).eq('id', x.id); if (error) setErr(error.message) }
  const edit = (x: Exam) => { setEditId(x.id); setF({ title: x.title, subject_id: x.subject_id ?? '', exam_date: x.exam_date, goal: x.goal ?? '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const del = async (x: Exam) => { if (confirm(`"${x.title}" silinsin?`)) { await supabase.from('exams').delete().eq('id', x.id); load() } }
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">İmtahanlar</h1>
    <form onSubmit={save} className="card grid grid-cols-2 md:grid-cols-4 gap-2">
      <input className="inp col-span-2" placeholder="İmtahan adı" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} aria-label="İmtahan adı" />
      <select className="inp" value={f.subject_id} onChange={e => setF({ ...f, subject_id: e.target.value })} aria-label="Fənn"><option value="">Fənn yoxdur</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className="inp" type="date" value={f.exam_date} onChange={e => setF({ ...f, exam_date: e.target.value })} aria-label="Tarix" />
      <input className="inp col-span-2 md:col-span-4" placeholder="Hazırlıq məqsədi (məs: 1–5-ci mövzular, 80+ bal)" value={f.goal} onChange={e => setF({ ...f, goal: e.target.value })} aria-label="Məqsəd" />
      <button className="btn col-span-2">{editId ? 'Yadda saxla' : 'İmtahan əlavə et'}</button>
      {editId && <button type="button" className="inp col-span-2 text-center" onClick={() => { setEditId(null); setF(blank); setErr('') }}>Ləğv et</button>}
      {err && <p className="col-span-full text-sm text-amber-300" role="alert">{err}</p>}</form>
    {loading ? <p className="text-slate-400">Yüklənir…</p> : list.length === 0 ? <p className="text-sm text-slate-400">Hələ imtahan əlavə edilməyib.</p> :
      <ul className="space-y-2">{list.map(x => { const n = daysLeft(x.exam_date); const s = subjects.find(y => y.id === x.subject_id)
        return <li key={x.id} className={'card ' + (n < 0 ? 'opacity-60' : '')}>
          <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><p className="font-medium truncate">{x.title}</p>
            <p className="text-xs text-slate-400">{s && <span style={{ color: s.color }}>{s.name} · </span>}{x.exam_date}</p>{x.goal && <p className="text-sm mt-1">{x.goal}</p>}</div>
            <span className={'text-sm font-semibold whitespace-nowrap ' + (n >= 0 && n <= 7 ? 'text-amber-300' : 'text-accent')}>{n < 0 ? 'Keçib' : n === 0 ? 'Bu gün' : `${n} gün qalıb`}</span>
            <button onClick={() => edit(x)} aria-label="Redaktə"><Pencil size={16} /></button><button onClick={() => del(x)} aria-label="Sil" className="text-red-400"><Trash2 size={16} /></button></div>
          <label className="block mt-3 text-xs text-slate-400">Hazırlıq: {x.progress}%
            <input type="range" min={0} max={100} step={5} value={x.progress} className="w-full accent-[#8BDBA5]" onChange={e => setProg(x.id, +e.target.value)} onPointerUp={() => saveProg(x)} onKeyUp={() => saveProg(x)} /></label></li> })}</ul>}</div>
}
