alter table public.user_settings add column if not exists theme text default 'dark' check (theme in ('dark','light','system'));
