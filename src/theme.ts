export type Theme = 'dark' | 'light' | 'system'
const KEY = 'sf-theme'
export const getTheme = (): Theme => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'system' ? v : 'dark' } catch { return 'dark' } }
export function applyTheme(t: Theme) {
  const light = t === 'light' || (t === 'system' && matchMedia('(prefers-color-scheme: light)').matches)
  document.documentElement.classList.toggle('light', light)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#F6F8FA' : '#0D1117')
}
export function setTheme(t: Theme) { try { localStorage.setItem(KEY, t) } catch { /* ignore */ } applyTheme(t) }
