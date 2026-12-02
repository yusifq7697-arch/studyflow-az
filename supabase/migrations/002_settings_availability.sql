-- Artıq schema.sql işlətmisinizsə, bunu SQL Editor-da işə salın.
alter table public.user_settings add column if not exists available_days int[] default '{0,1,2,3,4,5,6}';
