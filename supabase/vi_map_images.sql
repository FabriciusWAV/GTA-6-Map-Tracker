-- VI Map Tracker: screenshot notes on your account (js/gallery.js + js/cloud.js).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- A private bucket; every account has its own folder (<user id>/img_….jpg, thumb_….jpg)
-- and can only see and change the files in it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vi-map-images', 'vi-map-images', false, 10485760, array['image/jpeg'])
on conflict (id) do nothing;

create policy "vi-map images: read own"   on storage.objects for select to authenticated
  using (bucket_id = 'vi-map-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vi-map images: add own"    on storage.objects for insert to authenticated
  with check (bucket_id = 'vi-map-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vi-map images: change own" on storage.objects for update to authenticated
  using (bucket_id = 'vi-map-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'vi-map-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "vi-map images: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'vi-map-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- quota (applied 2026-12-11): at most 200 files = 100 pictures (full size + thumbnail) per account.
-- The count only ever looks at the caller's own folder.
create or replace function public.vi_map_image_count()
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from storage.objects o
  where o.bucket_id = 'vi-map-images' and (storage.foldername(o.name))[1] = (select auth.uid())::text
$$;
revoke all on function public.vi_map_image_count() from public, anon;
grant execute on function public.vi_map_image_count() to authenticated;
drop policy if exists "vi-map images: add own" on storage.objects;
create policy "vi-map images: add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'vi-map-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.vi_map_image_count() < 200);
