import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { getTheme, setTheme, type Theme } from '../theme'

const opts: [Theme, string][] = [['dark', 'Tünd'], ['light', 'İşıqlı'], ['system', 'Sistem']]
export default function ThemeSelector() {
  const { session } = useAuth(); const [t, setT] = useState<Theme>(getTheme()); const [err, setErr] = useState('')
  async function pick(v: Theme) {
    setT(v); setTheme(v)
    const { error } = await supabase.from('user_settings').upsert({ user_id: session!.user.id, theme: v }); setErr(error ? error.message : '')
  }
  return <section className="card space-y-2"><h2 className="font-medium">Tema</h2>
    <div className="flex gap-2" role="radiogroup" aria-label="Tema">{opts.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={t === v} onClick={() => pick(v)}
      className={'rounded-lg border px-4 py-1.5 text-sm ' + (t === v ? 'border-accent text-accent' : 'border-line text-slate-400')}>{l}</button>)}</div>
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}</section>
}
