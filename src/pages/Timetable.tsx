import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { supabase, type Block, type Subject } from '../lib/supabase'
import { addDays, fromHM, isoLocal, toHM, today, weekStart } from '../lib/time'

const blank = { title: '', subject_id: '', day: today(), start: '16:00', end: '17:00' }

export default function Timetable({ subjects }: { subjects: Subject[] }) {
  const [ws, setWs] = useState(weekStart(new Date()))
  const [blocks, setBlocks] = useState<Block[]>([]); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true)
  const [f, setF] = useState(blank); const [editId, setEditId] = useState<string | null>(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('schedule_blocks').select('*').gte('day', isoLocal(ws)).lte('day', isoLocal(addDays(ws, 6))).order('start_min')
    if (error) setErr(error.message); else setBlocks(data as Block[])
    setLoading(false)
  }, [ws])
  useEffect(() => { load() }, [load])

  async function save(e: FormEvent) {
    e.preventDefault(); const s = fromHM(f.start), en = fromHM(f.end)
    if (!f.title.trim()) return setErr('Başlıq tələb olunur')
    if (isNaN(s) || isNaN(en) || en <= s) return setErr('Bitmə vaxtı başlanğıcdan sonra olmalıdır')
    const { data: same, error: qe } = await supabase.from('schedule_blocks').select('id,title,start_min,end_min').eq('day', f.day)
    if (qe) return setErr(qe.message)
    const c = (same ?? []).find(b => b.id !== editId && s < b.end_min && en > b.start_min)
    if (c) return setErr(`Konflikt: "${c.title}" (${toHM(c.start_min)}–${toHM(c.end_min)}) ilə üst-üstə düşür`)
    const row = { title: f.title.trim(), subject_id: f.subject_id || null, day: f.day, start_min: s, end_min: en, manual: true }
    const { error } = editId ? await supabase.from('schedule_blocks').update(row).eq('id', editId) : await supabase.from('schedule_blocks').insert(row)
    if (error) return setErr(error.message)
    setErr(''); setEditId(null); setF({ ...blank, day: f.day }); load()
  }
  const edit = (b: Block) => { setEditId(b.id); setF({ title: b.title ?? '', subject_id: b.subject_id ?? '', day: b.day, start: toHM(b.start_min), end: toHM(b.end_min) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const del = async (b: Block) => { if (confirm('Blok silinsin?')) { await supabase.from('schedule_blocks').delete().eq('id', b.id); load() } }
  const fmt = (d: Date) => d.toLocaleDateString('az-AZ', { day: 'numeric', month: 'short' })

  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Həftəlik cədvəl</h1>
    <form onSubmit={save} className="card grid grid-cols-2 md:grid-cols-6 gap-2">
      <input className="inp col-span-2" placeholder="Blok adı" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} aria-label="Blok adı" />
      <select className="inp" value={f.subject_id} onChange={e => setF({ ...f, subject_id: e.target.value })} aria-label="Fənn"><option value="">Fənn yoxdur</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className="inp" type="date" value={f.day} onChange={e => setF({ ...f, day: e.target.value })} aria-label="Gün" />
      <input className="inp" type="time" value={f.start} onChange={e => setF({ ...f, start: e.target.value })} aria-label="Başlanğıc" />
      <input className="inp" type="time" value={f.end} onChange={e => setF({ ...f, end: e.target.value })} aria-label="Bitmə" />
      <button className="btn col-span-2 md:col-span-3">{editId ? 'Yadda saxla' : 'Blok əlavə et'}</button>
      {editId && <button type="button" className="inp col-span-2 md:col-span-3 text-center" onClick={() => { setEditId(null); setF(blank); setErr('') }}>Ləğv et</button>}
      {err && <p className="col-span-full text-sm text-amber-300" role="alert">{err}</p>}</form>
    <div className="flex items-center justify-between">
      <button className="p-2" aria-label="Əvvəlki həftə" onClick={() => setWs(addDays(ws, -7))}><ChevronLeft /></button>
      <span className="text-sm">{fmt(ws)} – {fmt(addDays(ws, 6))}</span>
      <button className="p-2" aria-label="Növbəti həftə" onClick={() => setWs(addDays(ws, 7))}><ChevronRight /></button></div>
    {loading ? <p className="text-slate-400">Yüklənir…</p> :
      <div className="grid md:grid-cols-2 gap-3">{Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map(d => {
        const day = isoLocal(d); const bs = blocks.filter(b => b.day === day)
        return <section key={day} className={'card !p-3 ' + (day === today() ? 'border-accent/60' : '')}>
          <h2 className="text-sm font-medium mb-2 capitalize">{d.toLocaleDateString('az-AZ', { weekday: 'long', day: 'numeric', month: 'short' })}</h2>
          {bs.length === 0 ? <p className="text-xs text-slate-500">Blok yoxdur</p> :
            <ul className="space-y-1.5">{bs.map(b => { const s = subjects.find(x => x.id === b.subject_id)
              return <li key={b.id} className="flex items-center gap-2 rounded-lg bg-bg px-3 py-2 text-sm border-l-4" style={{ borderColor: s?.color ?? '#8BDBA5' }}>
                <div className="flex-1 min-w-0"><p className="truncate">{b.title}</p><p className="text-xs text-slate-400">{toHM(b.start_min)}–{toHM(b.end_min)}{s && ` · ${s.name}`}{!b.manual && ' · avtomatik'}</p></div>
                <button onClick={() => edit(b)} aria-label="Redaktə"><Pencil size={16} /></button>
                <button onClick={() => del(b)} aria-label="Sil" className="text-red-400"><Trash2 size={16} /></button></li> })}</ul>}</section> })}</div>}</div>
}
