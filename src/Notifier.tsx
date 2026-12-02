import { useEffect } from 'react'
import { supabase } from './lib/supabase'
import { addDays, isoLocal, today, toHM } from './lib/time'
import { showNotification } from './lib/notify'

type D = { on: boolean; blocks: { title: string | null; start_min: number }[]; tasks: { title: string; deadline: string }[]; exams: { title: string; exam_date: string }[]; at: number }
const seen = (k: string) => {
  try { const key = 'sf-n-' + today(); const s = JSON.parse(localStorage.getItem(key) ?? '[]') as string[]
    if (s.includes(k)) return true; s.push(k); localStorage.setItem(key, JSON.stringify(s)); return false } catch { return false }
}
const daysTo = (d: string) => Math.round((+new Date(d + 'T00:00') - +new Date(today() + 'T00:00')) / 864e5)

export function Notifier() {
  useEffect(() => {
    if (!('Notification' in window)) return
    const d: D = { on: false, blocks: [], tasks: [], exams: [], at: 0 }
    async function refresh() {
      const t = today()
      const [s, b, tk, ex] = await Promise.all([
        supabase.from('user_settings').select('notifications').maybeSingle(),
        supabase.from('schedule_blocks').select('title,start_min').eq('day', t),
        supabase.from('tasks').select('title,deadline').eq('completed', false).gte('deadline', t).lte('deadline', isoLocal(addDays(new Date(), 1))),
        supabase.from('exams').select('title,exam_date').gte('exam_date', t).lte('exam_date', isoLocal(addDays(new Date(), 7)))])
      d.on = Boolean(s.data?.notifications); d.blocks = b.data ?? []; d.tasks = tk.data ?? []; d.exams = ex.data ?? []; d.at = Date.now()
    }
    async function tick() {
      if (Notification.permission !== 'granted') return
      if (Date.now() - d.at > 6e5) await refresh()
      if (!d.on) return
      const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes(); const t = today()
      for (const b of d.blocks) { const diff = b.start_min - nowMin
        if (diff >= 0 && diff <= 10 && !seen('b' + b.title + b.start_min)) showNotification('Planlaşdırılmış dərs', `${b.title ?? 'Dərs'} saat ${toHM(b.start_min)}-də başlayır`) }
      const td = d.tasks.filter(x => x.deadline.slice(0, 10) === t)
      if (td.length && now.getHours() >= 8 && !seen('td')) showNotification('Bu gün son tarix', `${td.length} tapşırığın son tarixi bu gündür: ${td.map(x => x.title).slice(0, 3).join(', ')}`)
      const tm = d.tasks.filter(x => x.deadline.slice(0, 10) !== t)
      if (tm.length && now.getHours() >= 18 && !seen('tm')) showNotification('Sabah son tarix', `${tm.length} tapşırığın son tarixi sabahdır: ${tm.map(x => x.title).slice(0, 3).join(', ')}`)
      for (const e of d.exams) { const n = daysTo(e.exam_date)
        if ([0, 1, 3, 7].includes(n) && !seen('e' + e.title + e.exam_date)) showNotification('İmtahan yaxınlaşır', `${e.title}: ${n === 0 ? 'bu gün' : n + ' gün qalıb'}`) }
    }
    const onChange = () => { d.at = 0; tick() }
    tick(); const id = setInterval(tick, 30000); window.addEventListener('sf-notif-change', onChange)
    return () => { clearInterval(id); window.removeEventListener('sf-notif-change', onChange) }
  }, [])
  return null
}
