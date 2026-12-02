import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const configured = Boolean(url && key)
export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')
export type Subject = {id:string;name:string;color:string;weekly_target_min:number;difficulty:number}
export type Task = {id:string;title:string;description:string|null;subject_id:string|null;deadline:string|null;estimated_min:number;priority:number;difficulty:number;completed:boolean;completed_at?:string|null}
export type Block = {id:string;subject_id:string|null;task_id:string|null;title:string|null;day:string;start_min:number;end_min:number;manual:boolean}
