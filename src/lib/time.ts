const p = (n: number) => String(n).padStart(2, '0')
export const isoLocal = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export const today = () => isoLocal(new Date())
export const toHM = (m: number) => `${p(Math.floor(m / 60))}:${p(m % 60)}`
export const fromHM = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const weekStart = (d: Date) => { const x = addDays(d, -((d.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x }
