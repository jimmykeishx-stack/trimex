-- Trimex Journal: apply with the Supabase SQL editor as the project owner.
-- This migration deliberately does not trust profiles.role: older deployments of
-- the profile schema may allow users to change their own role. Membership below
-- can only be changed by a trusted database owner or service role.
--
-- After checking the person's identity, an owner can enable an editor with:
--   insert into public.journal_editors (user_id)
--   select id from auth.users where email = 'EDITOR_EMAIL_HERE'
--   on conflict (user_id) do nothing;
-- Verify the selected auth.users row and its email before running that command.
-- To revoke access, an owner can delete the corresponding journal_editors row.

begin;

create table if not exists public.journal_editors (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.journal_editors enable row level security;
revoke all on table public.journal_editors from public, anon, authenticated;

-- Return only whether the current authenticated user is an editor; never
-- expose the membership table itself to client roles.
create or replace function public.is_journal_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.journal_editors as editor
    where editor.user_id = auth.uid()
  );
$$;
revoke all on function public.is_journal_editor() from public;
grant execute on function public.is_journal_editor() to anon, authenticated;

create table if not exists public.journal_authors (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  professional_title text not null check (char_length(btrim(professional_title)) between 1 and 200),
  photo_url text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.journal_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 160),
  headline text not null default '',
  excerpt text not null default '',
  body text not null default '',
  cover_image_url text,
  author_id uuid references public.journal_authors(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_published_post_complete check (
    status <> 'published' or (
      author_id is not null and published_at is not null
      and char_length(btrim(headline)) > 0
      and char_length(btrim(excerpt)) > 0
      and char_length(btrim(body)) > 0
    )
  )
);

create index if not exists journal_posts_published_at_idx
  on public.journal_posts (published_at desc) where status = 'published';
create index if not exists journal_posts_author_id_idx
  on public.journal_posts (author_id);

create or replace function public.set_journal_post_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists journal_posts_updated_at on public.journal_posts;
create trigger journal_posts_updated_at before update on public.journal_posts
for each row execute function public.set_journal_post_updated_at();

alter table public.journal_posts enable row level security;
alter table public.journal_authors enable row level security;

revoke all on table public.journal_posts from public, anon, authenticated;
revoke all on table public.journal_authors from public, anon, authenticated;
grant select on table public.journal_posts, public.journal_authors to anon, authenticated;
grant insert, update, delete on table public.journal_posts, public.journal_authors to authenticated;

-- Permissive policies combine with OR. Refuse to proceed if another migration
-- has already installed a policy we have not reviewed instead of silently
-- allowing that policy to expose drafts or grant writes.
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in ('journal_posts', 'journal_authors')
      and policyname <> all (array[
        'Journal published posts are public',
        'Journal editors can read all posts',
        'Journal editors can create posts',
        'Journal editors can update posts',
        'Journal editors can delete posts',
        'Published journal authors are public',
        'Journal editors can read all authors',
        'Journal editors can create authors',
        'Journal editors can update authors',
        'Journal editors can delete authors'
      ])
  ) then
    raise exception 'Review existing journal RLS policies before applying this migration';
  end if;
end;
$$;

drop policy if exists "Journal published posts are public" on public.journal_posts;
create policy "Journal published posts are public" on public.journal_posts
for select to anon, authenticated using (status = 'published');

drop policy if exists "Journal editors can read all posts" on public.journal_posts;
create policy "Journal editors can read all posts" on public.journal_posts
for select to authenticated using (public.is_journal_editor());

drop policy if exists "Journal editors can create posts" on public.journal_posts;
create policy "Journal editors can create posts" on public.journal_posts
for insert to authenticated with check (public.is_journal_editor());

drop policy if exists "Journal editors can update posts" on public.journal_posts;
create policy "Journal editors can update posts" on public.journal_posts
for update to authenticated using (public.is_journal_editor()) with check (public.is_journal_editor());

drop policy if exists "Journal editors can delete posts" on public.journal_posts;
create policy "Journal editors can delete posts" on public.journal_posts
for delete to authenticated using (public.is_journal_editor());

drop policy if exists "Published journal authors are public" on public.journal_authors;
create policy "Published journal authors are public" on public.journal_authors
for select to anon, authenticated using (
  exists (select 1 from public.journal_posts as post
          where post.author_id = journal_authors.id and post.status = 'published')
);

drop policy if exists "Journal editors can read all authors" on public.journal_authors;
create policy "Journal editors can read all authors" on public.journal_authors
for select to authenticated using (public.is_journal_editor());

drop policy if exists "Journal editors can create authors" on public.journal_authors;
create policy "Journal editors can create authors" on public.journal_authors
for insert to authenticated with check (public.is_journal_editor());

drop policy if exists "Journal editors can update authors" on public.journal_authors;
create policy "Journal editors can update authors" on public.journal_authors
for update to authenticated using (public.is_journal_editor()) with check (public.is_journal_editor());

drop policy if exists "Journal editors can delete authors" on public.journal_authors;
create policy "Journal editors can delete authors" on public.journal_authors
for delete to authenticated using (public.is_journal_editor());

commit;
