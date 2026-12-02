-- Supabase SQL Editor-da işə salın.
create table public.profiles(id uuid primary key references auth.users on delete cascade, full_name text, created_at timestamptz default now());
create table public.user_settings(user_id uuid primary key references auth.users on delete cascade, study_start int default 480, study_end int default 1320, sleep_start int default 1410, sleep_end int default 420, school_start int, school_end int, break_min int default 10, pomodoro_min int default 25, notifications boolean default false, available_days int[] default '{0,1,2,3,4,5,6}', theme text default 'dark' check (theme in ('dark','light','system')));
create table public.subjects(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), name text not null, color text not null default '#8BDBA5', weekly_target_min int default 180, difficulty int default 3 check(difficulty between 1 and 5), created_at timestamptz default now());
create table public.tasks(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), subject_id uuid references public.subjects on delete set null, title text not null, description text, deadline date, estimated_min int default 45, priority int default 2 check(priority between 1 and 3), difficulty int default 3 check(difficulty between 1 and 5), completed boolean default false, completed_at timestamptz, created_at timestamptz default now());
create table public.study_sessions(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), task_id uuid references public.tasks on delete set null, subject_id uuid references public.subjects on delete set null, started_at timestamptz not null, duration_min int not null, kind text default 'focus');
create table public.schedule_blocks(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), subject_id uuid references public.subjects on delete set null, task_id uuid references public.tasks on delete set null, title text, day date not null, start_min int not null, end_min int not null check(end_min>start_min), manual boolean default true);
create table public.exams(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), subject_id uuid references public.subjects on delete set null, title text not null, exam_date date not null, goal text, progress int default 0 check(progress between 0 and 100));
create table public.daily_reviews(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade default auth.uid(), day date not null, notes text, unique(user_id, day));
do $$ declare t text; begin
 foreach t in array array['profiles','user_settings','subjects','tasks','study_sessions','schedule_blocks','exams','daily_reviews'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('create policy "own rows" on public.%I for all using (%s = auth.uid()) with check (%s = auth.uid())', t, case when t='profiles' then 'id' else 'user_id' end, case when t='profiles' then 'id' else 'user_id' end);
 end loop; end $$;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(id) values(new.id); insert into user_settings(user_id) values(new.id);
 insert into subjects(user_id,name,color) values (new.id,'Riyaziyyat','#8BDBA5'),(new.id,'Fizika','#7CB7FF'),(new.id,'İnformatika','#C79BFF'),(new.id,'İngilis dili','#FFB86B');
 return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
