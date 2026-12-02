import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { LayoutDashboard, ListChecks, BookOpen, LogOut, CalendarDays, Wand2, Timer, GraduationCap, Settings as SettingsIcon, Calendar as CalIcon, ClipboardCheck } from 'lucide-react'
import { useAuth, AuthScreen } from './auth'
import { Logo, LogoMark, LoadingScreen } from './Logo'
import { today } from './lib/time'
import Timetable from './pages/Timetable'
import Planner from './pages/Planner'
import Focus from './pages/Focus'
import Exams from './pages/Exams'
import SettingsPage from './pages/Settings'
import Tasks from './pages/Tasks'
import Calendar from './pages/Calendar'
import Dashboard from './pages/Dashboard'
import Subjects from './pages/Subjects'
import DailyPanel from './DailyPanel'
import { getTheme, setTheme } from './theme'
import Review from './pages/Review'
import { Notifier } from './Notifier'
import { supabase, configured, type Subject, type Task } from './lib/supabase'


function useData(uid?: string) {
  const [subjects, setSubjects] = useState<Subject[]>([]); const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const load = useCallback(async () => {
    const [s, t] = await Promise.all([supabase.from('subjects').select('*').order('name'), supabase.from('tasks').select('*').order('deadline', { nullsFirst: false })])
    if (s.error || t.error) setError((s.error || t.error)!.message); else { setSubjects(s.data as Subject[]); setTasks(t.data as Task[]); setError('') }
    setLoading(false)
  }, [])
  useEffect(() => { if (uid) { setLoading(true); load() } }, [load, uid])
  return { subjects, tasks, loading, error, reload: load }
}
type D = ReturnType<typeof useData>

const nav = [['/', 'Panel', LayoutDashboard], ['/tasks', 'Tapşırıqlar', ListChecks], ['/subjects', 'Fənlər', BookOpen], ['/timetable', 'Cədvəl', CalendarDays], ['/planner', 'Planlayıcı', Wand2], ['/focus', 'Fokus', Timer], ['/calendar', 'Təqvim', CalIcon], ['/review', 'Günlük icmal', ClipboardCheck], ['/exams', 'İmtahanlar', GraduationCap], ['/settings', 'Ayarlar', SettingsIcon]] as const

export default function App() {
  const { session, loading } = useAuth(); const d = useData(session?.user.id)
  useEffect(() => { if (!session) return; supabase.from('user_settings').select('theme').maybeSingle().then(r => { const t = r.data?.theme as 'dark' | 'light' | 'system' | undefined; if (t && t !== getTheme()) setTheme(t) }) }, [session])
  if (!configured) return <div className="min-h-screen grid place-items-center p-6"><div className="card max-w-md"><div className="mb-3"><Logo size={36} /></div><h1 className="font-semibold mb-2">Quraşdırma lazımdır</h1><p className="text-sm">Supabase hələ konfiqurasiya olunmayıb. <code>.env.example</code> faylını <code>.env</code> kimi kopyalayın və README-dəki addımları izləyin. Bulud sinxronizasiyası o vaxta qədər aktiv deyil.</p></div></div>
  if (loading) return <LoadingScreen />
  if (!session) return <AuthScreen />
  const link = (to: string, l: string, I: typeof LogOut, compact = false) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (compact ? 'flex items-center rounded-lg px-2 py-2 text-sm ' : 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm ') + (isActive ? 'bg-accent/10 text-accent' : 'text-slate-400 hover:text-slate-200')}><I size={18} /><span className={compact ? 'sr-only' : ''}>{l}</span></NavLink>
  return <div className="md:flex min-h-screen"><Notifier />
    <aside className="hidden md:flex w-56 shrink-0 flex-col gap-1 border-r border-line p-4 fixed inset-y-0"><div className="mb-6 px-1"><Logo size={34} /></div>{nav.map(([t, l, I]) => link(t, l, I))}
      <button onClick={() => supabase.auth.signOut()} className="mt-auto flex items-center gap-2 px-3 py-2 text-sm text-slate-400"><LogOut size={18} />Çıxış</button></aside>
    <main className="flex-1 md:ml-56 xl:mr-72 p-4 pb-24 md:p-8 max-w-4xl w-full">
      {d.error && <p className="card mb-4 text-amber-300 text-sm" role="alert">Xəta: {d.error}</p>}
      {d.loading ? <LoadingScreen /> : <Routes><Route path="/" element={<Dashboard subjects={d.subjects} tasks={d.tasks} reload={d.reload} />} /><Route path="/tasks" element={<Tasks subjects={d.subjects} tasks={d.tasks} reload={d.reload} />} /><Route path="/subjects" element={<Subjects subjects={d.subjects} tasks={d.tasks} reload={d.reload} />} /><Route path="/timetable" element={<Timetable subjects={d.subjects} />} /><Route path="/planner" element={<Planner subjects={d.subjects} />} /><Route path="/focus" element={<Focus subjects={d.subjects} />} /><Route path="/exams" element={<Exams subjects={d.subjects} />} /><Route path="/settings" element={<SettingsPage />} /><Route path="/calendar" element={<Calendar subjects={d.subjects} />} /><Route path="/review" element={<Review subjects={d.subjects} />} /><Route path="*" element={<Navigate to="/" />} /></Routes>}</main>
    <DailyPanel tasks={d.tasks} />
    <nav className="md:hidden fixed bottom-0 inset-x-0 overflow-x-auto flex items-center justify-around bg-card border-t border-line py-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}><NavLink to="/" aria-label="Ana səhifə" className="px-2"><LogoMark size={26} /></NavLink>{nav.map(([t, l, I]) => link(t, l, I, true))}
      </nav></div>
}
