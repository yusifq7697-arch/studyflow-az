export function LogoMark({ size = 32 }: { size?: number }) {
  return <span className="logo-mark inline-flex shrink-0" style={{ width: size, height: size }}><img src="/logo-icon.svg" className="w-full h-full" alt="" aria-hidden="true" /></span>
}
export function Logo({ size = 32 }: { size?: number }) {
  return <div className="flex items-center gap-2" role="img" aria-label="STUDYFLOW AZ">
    <LogoMark size={size} /><span className="font-bold tracking-[0.12em] text-fg" style={{ fontSize: size * 0.4 }}>STUDYFLOW <span className="text-accent">AZ</span></span></div>
}
export function LoadingScreen() {
  return <div className="min-h-screen grid place-items-center"><div className="flex flex-col items-center gap-3 animate-pulse"><LogoMark size={72} /><span className="text-sm text-slate-400">Yüklənir…</span></div></div>
}
