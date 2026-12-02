import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { supabase, type Subject } from '../lib/supabase'

type Mode = 'focus' | 'short' | 'long'
const names: Record<Mode, string> = { focus: 'Fokus', short: 'Qısa fasilə', long: 'Uzun fasilə' }
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function Focus({ subjects }: { subjects: Subject[] }) {
  const [dur, setDur] = useState<Record<Mode, number>>({ focus: 25, short: 5, long: 15 })
  const [mode, setMode] = useState<Mode>('focus'); const [left, setLeft] = useState(25 * 60); const [running, setRunning] = useState(false)
  const [cycle, setCycle] = useState(0); const [subj, setSubj] = useState(''); const [stats, setStats] = useState({ n: 0, min: 0 }); const [err, setErr] = useState('')
  const endAt = useRef(0)
  const loadStats = useCallback(async () => {
    const mid = new Date(); mid.setHours(0, 0, 0, 0)
    const { data, error } = await supabase.from('study_sessions').select('duration_min').eq('kind', 'focus').gte('started_at', mid.toISOString())
    if (error) return setErr(error.message)
    setStats({ n: data.length, min: data.reduce((a, r) => a + r.duration_min, 0) })
  }, [])
  useEffect(() => { loadStats() }, [loadStats])
  useEffect(() => { if (!running) return
    const id = setInterval(() => setLeft(Math.max(0, Math.round((endAt.current - Date.now()) / 1000))), 250); return () => clearInterval(id) }, [running])
  useEffect(() => { document.title = running ? `${mmss(left)} · STUDYFLOW AZ` : 'STUDYFLOW AZ'; return () => { document.title = 'STUDYFLOW AZ' } }, [left, running])
  useEffect(() => { if (running && left === 0) finish() }) // eslint-disable-line

  async function finish() {
    setRunning(false); let next: Mode = 'focus'
    if (mode === 'focus') {
      const started = new Date(Date.now() - dur.focus * 60000)
      const { error } = await supabase.from('study_sessions').insert({ subject_id: subj || null, started_at: started.toISOString(), duration_min: dur.focus, kind: 'focus' })
      if (error) setErr(error.message); else { setErr(''); loadStats() }
      const c = cycle + 1; setCycle(c); next = c % 4 === 0 ? 'long' : 'short'
    }
    setMode(next); setLeft(dur[next] * 60)
    if ('vibrate' in navigator) navigator.vibrate?.(300)
  }
  const start = () => { endAt.current = Date.now() + left * 1000; setRunning(true) }
  const reset = () => { setRunning(false); setLeft(dur[mode] * 60) }
  const pick = (m: Mode) => { if (running) return; setMode(m); setLeft(dur[m] * 60) }
  const setD = (m: Mode, v: number) => { const n = Math.min(180, Math.max(1, v || 1)); setDur({ ...dur, [m]: n }); if (m === mode && !running) setLeft(n * 60) }
  const total = dur[mode] * 60; const pct = Math.round((1 - left / total) * 100)
  const started = left !== total

  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Fokus taymeri</h1>
    <div className="card flex flex-col items-center gap-4">
      <div className="flex gap-1" role="tablist">{(Object.keys(names) as Mode[]).map(m => <button key={m} role="tab" aria-selected={mode === m} onClick={() => pick(m)} className={'rounded-lg px-3 py-1.5 text-sm ' + (mode === m ? 'bg-accent/15 text-accent' : 'text-slate-400')}>{names[m]}</button>)}</div>
      <p className="text-6xl md:text-7xl font-semibold tabular-nums" role="timer" aria-live="off">{mmss(left)}</p>
      <div className="h-1.5 w-full max-w-xs rounded bg-bg"><div className="h-1.5 rounded bg-accent transition-all" style={{ width: pct + '%' }} /></div>
      <div className="flex gap-2">
        {!running ? <button className="btn flex items-center gap-2" onClick={start}><Play size={16} />{started ? 'Davam et' : 'Başla'}</button>
          : <button className="btn flex items-center gap-2" onClick={() => setRunning(false)}><Pause size={16} />Fasilə ver</button>}
        <button className="inp !w-auto flex items-center gap-2" onClick={reset}><RotateCcw size={16} />Sıfırla</button></div>
      <select className="inp max-w-xs" value={subj} onChange={e => setSubj(e.target.value)} aria-label="Fənn" disabled={running}><option value="">Fənn seçilməyib</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <p className="text-xs text-slate-400">Tamamlanmış fokus sessiyası: {cycle % 4}/4 (4-cü sessiyadan sonra uzun fasilə)</p></div>
    <div className="card grid grid-cols-3 gap-2">{(Object.keys(names) as Mode[]).map(m => <label key={m} className="text-xs text-slate-400">{names[m]} (dəq)
      <input className="inp mt-1" type="number" min={1} max={180} value={dur[m]} disabled={running} onChange={e => setD(m, +e.target.value)} /></label>)}</div>
    <div className="grid grid-cols-2 gap-3"><div className="card"><p className="text-xs text-slate-400">Bu gün sessiya</p><p className="text-2xl font-semibold text-accent">{stats.n}</p></div>
      <div className="card"><p className="text-xs text-slate-400">Bu gün fokus (dəq)</p><p className="text-2xl font-semibold text-accent">{stats.min}</p></div></div>
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}</div>
}
