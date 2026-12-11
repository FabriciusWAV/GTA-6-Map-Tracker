-- VI Map Tracker: OBS overlay on the website (js/live.js -> overlay.html?key=…).
-- The tracker writes a small progress summary (and trophy popups) to your row;
-- OBS reads it with the secret key in the overlay URL, via vi_map_overlay().
create table if not exists public.vi_map_live (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  key        uuid not null unique default gen_random_uuid(),
  summary    jsonb,
  alert      jsonb,
  updated_at timestamptz not null default now()
);
alter table public.vi_map_live enable row level security;
create policy "own live: read"   on public.vi_map_live for select to authenticated using ((select auth.uid()) = user_id);
create policy "own live: create" on public.vi_map_live for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own live: update" on public.vi_map_live for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- OBS has no login: it asks with the key from the overlay URL and gets only the summary + last popup.
create or replace function public.vi_map_overlay(k uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('summary', l.summary, 'alert', l.alert) from public.vi_map_live l where l.key = k
$$;
revoke all on function public.vi_map_overlay(uuid) from public;
grant execute on function public.vi_map_overlay(uuid) to anon, authenticated;

-- size caps (applied 2026-12-11)
alter table public.vi_map_live add constraint vi_map_live_size check (octet_length(coalesce(summary::text, '')) < 300000 and octet_length(coalesce(alert::text, '')) < 20000);
