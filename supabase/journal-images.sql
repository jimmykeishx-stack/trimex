-- Run after journal.sql. Image URLs are public, including images uploaded for drafts.
-- Only authorised Journal editors can upload, and existing images are never overwritten.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journal-images', 'journal-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Journal editors can upload images" on storage.objects;
create policy "Journal editors can upload images" on storage.objects
for insert to authenticated
with check (bucket_id = 'journal-images' and public.is_journal_editor());
