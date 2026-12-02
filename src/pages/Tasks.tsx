import { useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { supabase, type Subject, type Task } from '../lib/supabase'
import { today } from '../lib/time'

type P = { subjects: Subject[]; tasks: Task[]; reload: () => void | Promise<void> }
const blank = { title: '', description: '', subject_id: '', deadline: today(), estimated_min: 45, priority: 2, difficulty: 3 }
const PR = ['', 'Aşağı', 'Orta', 'Yüksək']

export default function Tasks({ subjects, tasks, reload }: P) {
  const [f, setF] = useState(blank); const [editId, setEditId] = useState<string | null>(null); const [err, setErr] = useState('')
  const [q, setQ] = useState(''); const [fs, setFs] = useState(''); const [fp, setFp] = useState(0)
  async function save(e: FormEvent) {
    e.preventDefault(); if (!f.title.trim()) return setErr('Başlıq tələb olunur'); if (f.estimated_min < 5) return setErr('Müddət ən azı 5 dəq olmalıdır')
    const row = { title: f.title.trim(), description: f.description.trim() || null, subject_id: f.subject_id || null, deadline: f.deadline || null, estimated_min: f.estimated_min, priority: f.priority, difficulty: f.difficulty }
    const { error } = editId ? await supabase.from('tasks').update(row).eq('id', editId) : await supabase.from('tasks').insert(row)
    if (error) return setErr(error.message); setErr(''); setEditId(null); setF(blank); reload()
  }
  const edit = (t: Task) => { setEditId(t.id); setF({ title: t.title, description: t.description ?? '', subject_id: t.subject_id ?? '', deadline: t.deadline?.slice(0, 10) ?? '', estimated_min: t.estimated_min, priority: t.priority, difficulty: t.difficulty }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const toggle = async (t: Task) => { await supabase.from('tasks').update({ completed: !t.completed, completed_at: t.completed ? null : new Date().toISOString() }).eq('id', t.id); reload() }
  const del = async (t: Task) => { if (confirm('Silmək istəyirsiniz?')) { await supabase.from('tasks').delete().eq('id', t.id); reload() } }
  const list = tasks.filter(t => (!fs || t.subject_id === fs) && (!fp || t.priority === fp) && t.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'))
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Tapşırıqlar</h1>
    <form onSubmit={save} className="card grid grid-cols-2 md:grid-cols-6 gap-2">
      <input className="inp col-span-2 md:col-span-3" placeholder="Tapşırıq başlığı" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} aria-label="Başlıq" />
      <select className="inp md:col-span-1" value={f.subject_id} onChange={e => setF({ ...f, subject_id: e.target.value })} aria-label="Fənn"><option value="">Fənn yoxdur</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className="inp md:col-span-2" type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} aria-label="Son tarix" />
      <textarea className="inp col-span-2 md:col-span-6" rows={2} placeholder="Təsvir (könüllü)" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} aria-label="Təsvir" />
      <input className="inp" type="number" min={5} step={5} value={f.estimated_min} onChange={e => setF({ ...f, estimated_min: +e.target.value })} aria-label="Müddət (dəq)" />
      <select className="inp" value={f.priority} onChange={e => setF({ ...f, priority: +e.target.value })} aria-label="Prioritet">{[1, 2, 3].map(n => <option key={n} value={n}>Prioritet: {PR[n]}</option>)}</select>
      <select className="inp" value={f.difficulty} onChange={e => setF({ ...f, difficulty: +e.target.value })} aria-label="Çətinlik">{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Çətinlik {n}</option>)}</select>
      <button className="btn col-span-2 md:col-span-3">{editId ? 'Yadda saxla' : 'Əlavə et'}</button>
      {editId && <button type="button" className="inp col-span-2 md:col-span-6 text-center" onClick={() => { setEditId(null); setF(blank); setErr('') }}>Redaktəni ləğv et</button>}
      {err && <p className="col-span-full text-sm text-amber-300" role="alert">{err}</p>}</form>
    <div className="flex gap-2"><input className="inp" placeholder="Axtar…" value={q} onChange={e => setQ(e.target.value)} aria-label="Axtar" />
      <select className="inp max-w-[9rem]" value={fs} onChange={e => setFs(e.target.value)} aria-label="Fənn filtri"><option value="">Bütün fənlər</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <select className="inp max-w-[9rem]" value={fp} onChange={e => setFp(+e.target.value)} aria-label="Prioritet filtri"><option value={0}>Bütün prioritet</option>{[1, 2, 3].map(n => <option key={n} value={n}>{PR[n]}</option>)}</select></div>
    {list.length === 0 ? <p className="text-sm text-slate-400">Tapşırıq tapılmadı.</p> :
      <ul className="space-y-2">{list.map(t => { const s = subjects.find(x => x.id === t.subject_id); return <li key={t.id} className="card flex items-center gap-3 !p-3">
        <input type="checkbox" checked={t.completed} onChange={() => toggle(t)} aria-label="Tamamlandı" className="accent-[#8BDBA5] h-5 w-5" />
        <div className="flex-1 min-w-0"><p className={'truncate ' + (t.completed ? 'line-through text-slate-500' : '')}>{t.title}</p>
          <p className="text-xs text-slate-400">{s && <span style={{ color: s.color }}>{s.name} · </span>}{t.deadline?.slice(0, 10) ?? 'tarixsiz'} · {t.estimated_min} dəq · {PR[t.priority]}</p></div>
        <button onClick={() => edit(t)} aria-label="Redaktə"><Pencil size={16} /></button><button onClick={() => del(t)} aria-label="Sil" className="text-red-400"><Trash2 size={16} /></button></li> })}</ul>}</div>
}
