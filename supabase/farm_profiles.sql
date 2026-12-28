-- Proposed staging migration. Review the live schema and test before production.
-- Requires public.profiles as defined in schema.sql and the reviewed role model.
begin;
do $$
begin
  if to_regclass('public.profiles') is null then raise exception 'Missing profiles table'; end if;
  if to_regclass('public.farm_profiles') is not null and
     obj_description(to_regclass('public.farm_profiles'), 'pg_class') is distinct from 'trimex_farm_profiles_v1' then
    raise exception 'An existing farm_profiles table requires manual review';
  end if;
end $$;

create table if not exists public.farm_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 140),
  location text not null check (location = btrim(location) and char_length(location) between 1 and 200),
  created_at timestamptz not null default now()
);
comment on table public.farm_profiles is 'trimex_farm_profiles_v1';
create index if not exists trimex_farms_owner_created on public.farm_profiles (owner_id, created_at desc);
alter table public.farm_profiles enable row level security;
revoke all on public.farm_profiles from public, anon, authenticated;
grant select on public.farm_profiles to authenticated;
grant insert (name, location) on public.farm_profiles to authenticated;

drop policy if exists "trimex_farm_select" on public.farm_profiles;
create policy "trimex_farm_select" on public.farm_profiles for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "trimex_farm_select_limit" on public.farm_profiles;
create policy "trimex_farm_select_limit" on public.farm_profiles as restrictive for select to public using (owner_id = (select auth.uid()));
drop policy if exists "trimex_farm_create" on public.farm_profiles;
create policy "trimex_farm_create" on public.farm_profiles for insert to authenticated with check (
  owner_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role::text = 'FARMER')
);
drop policy if exists "trimex_farm_create_limit" on public.farm_profiles;
create policy "trimex_farm_create_limit" on public.farm_profiles as restrictive for insert to public with check (
  owner_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role::text = 'FARMER')
);
drop policy if exists "trimex_farm_no_update" on public.farm_profiles;
create policy "trimex_farm_no_update" on public.farm_profiles as restrictive for update to public using (false) with check (false);
drop policy if exists "trimex_farm_no_delete" on public.farm_profiles;
create policy "trimex_farm_no_delete" on public.farm_profiles as restrictive for delete to public using (false);
commit;
