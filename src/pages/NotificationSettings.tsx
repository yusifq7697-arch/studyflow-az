import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { showNotification } from '../lib/notify'

export default function NotificationSettings() {
  const { session } = useAuth(); const supported = typeof window !== 'undefined' && 'Notification' in window
  const [on, setOn] = useState(false); const [err, setErr] = useState(''); const [perm, setPerm] = useState(supported ? Notification.permission : 'denied')
  useEffect(() => { supabase.from('user_settings').select('notifications').maybeSingle().then(r => setOn(Boolean(r.data?.notifications))) }, [])
  async function toggle(v: boolean) {
    setErr('')
    if (v) { if (!supported) return setErr('Bu brauzer bildirişləri dəstəkləmir.')
      const p = await Notification.requestPermission(); setPerm(p)
      if (p !== 'granted') return setErr('Brauzer icazə vermədi. Brauzer ayarlarından bu sayt üçün bildirişlərə icazə verin.') }
    const { error } = await supabase.from('user_settings').upsert({ user_id: session!.user.id, notifications: v })
    if (error) return setErr(error.message); setOn(v); window.dispatchEvent(new Event('sf-notif-change'))
  }
  return <section className="card space-y-2"><h2 className="font-medium">Bildirişlər</h2>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#8BDBA5] h-5 w-5" checked={on} disabled={!supported} onChange={e => toggle(e.target.checked)} />Tapşırıq, son tarix, imtahan və planlaşdırılmış dərs xatırlatmaları</label>
    <p className="text-xs text-slate-400">Brauzer icazəsi: {perm === 'granted' ? 'verilib' : perm === 'denied' ? 'verilməyib / bloklanıb' : 'hələ soruşulmayıb'}. Bildirişlər yalnız tətbiq açıq və ya arxa planda işləyərkən gəlir. iPhone-da iOS 16.4+ lazımdır və tətbiq əvvəlcə Safari-dən “Ana ekrana əlavə et” ilə quraşdırılmalıdır.</p>
    {on && perm === 'granted' && <button type="button" className="inp !w-auto" onClick={() => showNotification('STUDYFLOW AZ', 'Bildirişlər işləyir.')}>Test bildirişi göndər</button>}
    {err && <p className="text-sm text-amber-300" role="alert">{err}</p>}</section>
}
