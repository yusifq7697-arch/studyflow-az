import { createContext, useContext, useEffect, useState, type ReactNode, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configured } from './lib/supabase'
import { Logo } from './Logo'
const Ctx = createContext<{session:Session|null;loading:boolean}>({session:null,loading:true})
export const useAuth=()=>useContext(Ctx)
export function AuthProvider({children}:{children:ReactNode}){
  const [session,setSession]=useState<Session|null>(null);const [loading,setLoading]=useState(configured)
  useEffect(()=>{if(!configured)return
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)})
    const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>sub.subscription.unsubscribe()},[])
  return <Ctx.Provider value={{session,loading}}>{children}</Ctx.Provider>
}
export function AuthScreen(){
  const [mode,setMode]=useState<'in'|'up'|'reset'>('in');const [email,setEmail]=useState('');const [pw,setPw]=useState('')
  const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false)
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMsg('')
    const r=mode==='in'?await supabase.auth.signInWithPassword({email,password:pw})
      :mode==='up'?await supabase.auth.signUp({email,password:pw})
      :await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin})
    setBusy(false)
    if(r.error)setMsg(r.error.message);else if(mode==='up')setMsg('Qeydiyyat uğurludur. E-poçtunuzu təsdiqləyin (aktivdirsə).');else if(mode==='reset')setMsg('Bərpa linki göndərildi.')}
  return <div className="min-h-screen grid place-items-center p-4"><form onSubmit={submit} className="card w-full max-w-sm space-y-3">
    <div className="flex justify-center pb-2"><Logo size={44} /></div><h1 className="sr-only">{mode==='up'?'Qeydiyyat':'Giriş'}</h1>
    <input className="inp" type="email" required placeholder="E-poçt" value={email} onChange={e=>setEmail(e.target.value)} aria-label="E-poçt"/>
    {mode!=='reset'&&<input className="inp" type="password" required minLength={6} placeholder="Şifrə (min. 6 simvol)" value={pw} onChange={e=>setPw(e.target.value)} aria-label="Şifrə"/>}
    {msg&&<p className="text-sm text-amber-300" role="alert">{msg}</p>}
    <button className="btn w-full" disabled={busy}>{busy?'Gözləyin…':mode==='in'?'Daxil ol':mode==='up'?'Qeydiyyat':'Bərpa linki göndər'}</button>
    <div className="flex justify-between text-xs text-slate-400">
      <button type="button" onClick={()=>setMode(mode==='in'?'up':'in')}>{mode==='in'?'Hesab yarat':'Girişə qayıt'}</button>
      <button type="button" onClick={()=>setMode('reset')}>Şifrəni unutdum</button></div></form></div>
}
