-- VI Map Tracker: one cloud save per account (js/cloud.js).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
create table if not exists public.vi_map_saves (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.vi_map_saves enable row level security;

-- every account can only see and change its own row
create policy "own save: read"   on public.vi_map_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "own save: create" on public.vi_map_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own save: update" on public.vi_map_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own save: delete" on public.vi_map_saves for delete to authenticated using ((select auth.uid()) = user_id);

-- size cap (applied 2026-12-11): a save is ~30 KB; one account cannot fill the database
alter table public.vi_map_saves add constraint vi_map_saves_size check (octet_length(data::text) < 2000000);
