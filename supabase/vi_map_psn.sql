-- VI Map Tracker: PlayStation trophy sync for the hosted version (supabase/functions/psn).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Holds each account's Sony access/refresh tokens and the last trophy list.
-- Row Level Security is ON with NO policies: the page (anon/authenticated keys) can never
-- read or write this table. Only the psn Edge Function (service role) touches it.
create table if not exists public.vi_map_psn (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  tokens     jsonb,
  state      jsonb,
  updated_at timestamptz not null default now()
);

alter table public.vi_map_psn enable row level security;
revoke all on public.vi_map_psn from anon, authenticated;
