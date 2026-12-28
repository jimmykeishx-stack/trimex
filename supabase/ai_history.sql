-- For staging review only. Apply after schema.sql and role_security.sql.
-- This stores text results only, never image files or image URLs.
begin;

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'Missing profiles table; inspect schema before applying AI history';
  end if;
  if to_regclass('public.farmer_ai_analyses') is not null and
    obj_description(to_regclass('public.farmer_ai_analyses'), 'pg_class') is distinct from 'trimex_farmer_ai_analyses_v1' then
    raise exception 'Existing farmer_ai_analyses table requires manual review';
  end if;
end $$;

-- Only the fixed set of small text fields can be stored. In particular there is
-- no image, image URL, or arbitrary metadata field in the saved analysis.
create or replace function public.trimex_valid_ai_analysis(p_data jsonb)
returns boolean language sql immutable set search_path = ''
as $$
  select case when jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text) > 30000 then false else
    coalesce((select count(*) = 14 and bool_and(
      field.key = any(array['common_name','scientific_name','variety','description','regions','kenya_regions','climate','soil','water','cultivation','uses','visible_damage','next_steps','uncertainty'])
      and jsonb_typeof(field.value) = 'string' and length(field.value #>> '{}') <= 3000
    ) from jsonb_each(p_data) as field), false) end
$$;

create table if not exists public.farmer_ai_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  result jsonb not null check (public.trimex_valid_ai_analysis(result)),
  created_at timestamptz not null default now()
);
comment on table public.farmer_ai_analyses is 'trimex_farmer_ai_analyses_v1';
create index if not exists trimex_farmer_ai_analyses_owner_date on public.farmer_ai_analyses(user_id, created_at desc);
alter table public.farmer_ai_analyses enable row level security;
revoke all on public.farmer_ai_analyses from public, anon, authenticated;
grant select, delete on public.farmer_ai_analyses to authenticated;
grant insert (user_id, result) on public.farmer_ai_analyses to authenticated;

drop policy if exists "trimex_ai_own_select" on public.farmer_ai_analyses;
create policy "trimex_ai_own_select" on public.farmer_ai_analyses for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "trimex_ai_own_select_limit" on public.farmer_ai_analyses;
create policy "trimex_ai_own_select_limit" on public.farmer_ai_analyses as restrictive for select to public
  using (user_id = (select auth.uid()));
drop policy if exists "trimex_ai_own_insert" on public.farmer_ai_analyses;
create policy "trimex_ai_own_insert" on public.farmer_ai_analyses for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role::text = 'FARMER'));
drop policy if exists "trimex_ai_own_insert_limit" on public.farmer_ai_analyses;
create policy "trimex_ai_own_insert_limit" on public.farmer_ai_analyses as restrictive for insert to public
  with check (user_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role::text = 'FARMER'));
drop policy if exists "trimex_ai_own_delete" on public.farmer_ai_analyses;
create policy "trimex_ai_own_delete" on public.farmer_ai_analyses for delete to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "trimex_ai_own_delete_limit" on public.farmer_ai_analyses;
create policy "trimex_ai_own_delete_limit" on public.farmer_ai_analyses as restrictive for delete to public
  using (user_id = (select auth.uid()));
drop policy if exists "trimex_ai_no_update" on public.farmer_ai_analyses;
create policy "trimex_ai_no_update" on public.farmer_ai_analyses as restrictive for update to public using (false) with check (false);

commit;
