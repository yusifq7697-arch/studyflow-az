import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { fromHM, toHM } from '../lib/time'
import NotificationSettings from './NotificationSettings'
import ThemeSelector from './ThemeSelector'

const DN = [['1', 'B.e.'], ['2', 'Ç.a.'], ['3', 'Çər.'], ['4', 'C.a.'], ['5', 'Cümə'], ['6', 'Şən.'], ['0', 'Baz.']]
type F = { name: string; studyStart: string; studyEnd: string; sleepStart: string; sleepEnd: string; school: boolean; schoolStart: string; schoolEnd: string; brk: number; pomo: number; days: string[] }
const init: F = { name: '', studyStart: '08:00', studyEnd: '22:00', sleepStart: '23:30', sleepEnd: '07:00', school: false, schoolStart: '08:30', schoolEnd: '14:30', brk: 10, pomo: 25, days: DN.map(d => d[0]) }

export default function SettingsPage() {
  const { session } = useAuth(); const [f, setF] = useState<F>(init); const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [pw, setPw] = useState('')
  useEffect(() => { (async () => {
    const [s, p] = await Promise.all([supabase.from('user_settings').select('*').maybeSingle(), supabase.from('profiles').select('full_name').maybeSingle()])
    if (s.error || p.error) setErr((s.error || p.error)!.message)
    const x = s.data
    if (x) setF({ name: p.data?.full_name ?? '', studyStart: toHM(x.study_start), studyEnd: toHM(x.study_end), sleepStart: toHM(x.sleep_start), sleepEnd: toHM(x.sleep_end),
      school: x.school_start != null, schoolStart: toHM(x.school_start ?? 510), schoolEnd: toHM(x.school_end ?? 870), brk: x.break_min, pomo: x.pomodoro_min, days: (x.available_days ?? [0, 1, 2, 3, 4, 5, 6]).map(String) })
    else setF({ ...init, name: p.data?.full_name ?? '' })
    setLoading(false) })() }, [])
  const set = <K extends keyof F>(k: K, v: F[K]) => setF(o => ({ ...o, [k]: v }))
  async function save(e: FormEvent) {
    e.preventDefault(); setMsg(''); setErr('')
    if (fromHM(f.studyEnd) <= fromHM(f.studyStart)) return setErr('Dərs vaxtı bitişi başlanğıcdan sonra olmalıdır')
    if (f.school && fromHM(f.schoolEnd) <= fromHM(f.schoolStart)) return setErr('Məktəb saatlarında bitmə vaxtı səhvdir')
    if (f.days.length === 0) return setErr('Ən azı bir gün seçin')
    const uid = session!.user.id
    const a = await supabase.from('user_settings').upsert({ user_id: uid, study_start: fromHM(f.studyStart), study_end: fromHM(f.studyEnd), sleep_start: fromHM(f.sleepStart), sleep_end: fromHM(f.sleepEnd),
      school_start: f.school ? fromHM(f.schoolStart) : null, school_end: f.school ? fromHM(f.schoolEnd) : null, break_min: f.brk, pomodoro_min: f.pomo, available_days: f.days.map(Number) })
    const b = await supabase.from('profiles').upsert({ id: uid, full_name: f.name.trim() || null })
    if (a.error || b.error) return setErr((a.error || b.error)!.message); setMsg('Yadda saxlanıldı.')
  }
  async function changePw(e: FormEvent) { e.preventDefault(); setMsg(''); setErr('')
    if (pw.length < 6) return setErr('Şifrə ən azı 6 simvol olmalıdır')
    const { error } = await supabase.auth.updateUser({ password: pw }); if (error) return setErr(error.message); setPw(''); setMsg('Şifrə dəyişdirildi.') }
  async function exportData() { setErr('')
    const names = ['profiles', 'user_settings', 'subjects', 'tasks', 'study_sessions', 'schedule_blocks', 'exams', 'daily_reviews']
    const res = await Promise.all(names.map(n => supabase.from(n).select('*'))); const bad = res.find(r => r.error)
    if (bad) return setErr(bad.error!.message)
    const out: Record<string, unknown> = {}; names.forEach((n, i) => out[n] = res[i].data)
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }))
    a.download = `studyflow-export-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href) }
  if (loading) return <p className="text-slate-400">Yüklənir…</p>
  const L = (t: string, c: React.ReactNode) => <label className="text-xs text-slate-400">{t}<div className="mt-1">{c}</div></label>
  return <div className="space-y-4"><h1 className="text-2xl font-semibold">Ayarlar</h1>
    <form onSubmit={save} className="space-y-4">
      <section className="card grid md:grid-cols-2 gap-3"><h2 className="font-medium md:col-span-2">Profil</h2>
        {L('Ad', <input className="inp" value={f.name} onChange={e => set('name', e.target.value)} />)}
        {L('E-poçt', <input className="inp opacity-60" value={session?.user.email ?? ''} readOnly />)}</section>
      <section className="card grid grid-cols-2 gap-3"><h2 className="font-medium col-span-2">Saatlar</h2>
        {L('Dərs vaxtı başlanğıcı', <input className="inp" type="time" value={f.studyStart} onChange={e => set('studyStart', e.target.value)} />)}
        {L('Dərs vaxtı bitişi', <input className="inp" type="time" value={f.studyEnd} onChange={e => set('studyEnd', e.target.value)} />)}
        {L('Yuxu başlanğıcı', <input className="inp" type="time" value={f.sleepStart} onChange={e => set('sleepStart', e.target.value)} />)}
        {L('Oyanma', <input className="inp" type="time" value={f.sleepEnd} onChange={e => set('sleepEnd', e.target.value)} />)}
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#8BDBA5]" checked={f.school} onChange={e => set('school', e.target.checked)} />Məktəb saatlarını planlayıcıdan çıxar (bazar ertəsi–cümə)</label>
        {f.school && <>{L('Məktəb başlanğıcı', <input className="inp" type="time" value={f.schoolStart} onChange={e => set('schoolStart', e.target.value)} />)}{L('Məktəb bitişi', <input className="inp" type="time" value={f.schoolEnd} onChange={e => set('schoolEnd', e.target.value)} />)}</>}
        {L('Fasilə (dəq)', <input className="inp" type="number" min={0} max={60} value={f.brk} onChange={e => set('brk', +e.target.value)} />)}
        {L('Pomodoro (dəq)', <input className="inp" type="number" min={5} max={120} value={f.pomo} onChange={e => set('pomo', +e.target.value)} />)}</section>
      <section className="card"><h2 className="font-medium mb-2">Həftəlik mövcudluq</h2><div className="flex flex-wrap gap-2">{DN.map(([v, l]) => <label key={v} className={'rounded-lg border px-3 py-1.5 text-sm cursor-pointer ' + (f.days.includes(v) ? 'border-accent text-accent' : 'border-line text-slate-400')}>
        <input type="checkbox" className="sr-only" checked={f.days.includes(v)} onChange={() => set('days', f.days.includes(v) ? f.days.filter(d => d !== v) : [...f.days, v])} />{l}</label>)}</div></section>
      {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}{msg && <p className="text-sm text-accent">{msg}</p>}
      <button className="btn">Yadda saxla</button></form>
    <ThemeSelector />
    <NotificationSettings />
    <form onSubmit={changePw} className="card flex gap-2"><input className="inp" type="password" minLength={6} placeholder="Yeni şifrə" value={pw} onChange={e => setPw(e.target.value)} aria-label="Yeni şifrə" /><button className="btn whitespace-nowrap">Şifrəni dəyiş</button></form>
    <div className="card flex flex-wrap gap-2"><button className="inp !w-auto" onClick={exportData}>Məlumatları yüklə (JSON)</button>
      <button className="inp !w-auto text-red-400" onClick={() => supabase.auth.signOut()}>Hesabdan çıx</button></div></div>
}
