import { isoLocal as iso } from './time'
// Lokal qaydaya əsaslanan planlayıcı (AI API istifadə etmir).
export type Win = {start:number;end:number}
export type PlanTask = {id:string;title:string;estimated_min:number;priority:number;difficulty:number;deadline:string|null}
export type Settings = {studyStart:number;studyEnd:number;sleepStart:number;sleepEnd:number;school:Win|null;breakMin:number;maxChunk:number;availableDays:number[]}
export type Slot = {taskId:string;date:string;start:number;end:number}
function subtract(wins:Win[],cut:Win):Win[]{const r:Win[]=[];for(const w of wins){if(cut.end<=w.start||cut.start>=w.end){r.push(w);continue}if(cut.start>w.start)r.push({start:w.start,end:cut.start});if(cut.end<w.end)r.push({start:cut.end,end:w.end})}return r}
/** existing: əl ilə yaradılmış bloklar (qorunur, üstünə yazılmır). Nəticə yalnız önizləmədir. */
export function plan(tasks:PlanTask[],existing:Slot[],s:Settings,from:Date,days:number):Slot[]{
  const out:Slot[]=[]
  const score=(t:PlanTask)=>{const dl=t.deadline?Math.max(0,(+new Date(t.deadline)-+from)/864e5):30;return (1/(dl+1))*10+t.priority*2+t.difficulty}
  const left=new Map(tasks.map(t=>[t.id,t.estimated_min]))
  const order=[...tasks].sort((a,b)=>score(b)-score(a))
  for(let i=0;i<days;i++){
    const d=new Date(from);d.setDate(d.getDate()+i);const date=iso(d)
    if(!s.availableDays.includes(d.getDay()))continue
    let free:Win[]=[{start:s.studyStart,end:s.studyEnd}]
    free=subtract(free,{start:0,end:s.sleepEnd});free=subtract(free,{start:s.sleepStart,end:1440})
    if(s.school&&d.getDay()%6!==0)free=subtract(free,s.school)
    for(const b of existing.filter(b=>b.date===date))free=subtract(free,{start:b.start,end:b.end})
    for(const t of order){
      if(t.deadline&&date>t.deadline.slice(0,10))continue
      for(const w of free){
        let cur=w.start
        while((left.get(t.id)??0)>0&&w.end-cur>=15){
          const len=Math.min(left.get(t.id)!,s.maxChunk,w.end-cur)
          out.push({taskId:t.id,date,start:cur,end:cur+len});left.set(t.id,left.get(t.id)!-len);cur+=len+s.breakMin
        }
        w.start=Math.min(cur,w.end)
      }
    }
  }
  return out
}
