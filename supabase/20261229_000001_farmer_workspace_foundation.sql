-- Trimex farmer workspace foundation. Additive and non-destructive.
-- Apply after schema.sql. No existing products, orders, profiles or history are removed.

alter table public.profiles add column if not exists country text not null default 'Kenya';
alter table public.profiles add column if not exists county text;
alter table public.profiles add column if not exists sub_county text;
alter table public.profiles add column if not exists preferred_language text not null default 'English';
alter table public.profiles add column if not exists onboarding_status text not null default 'NOT_STARTED' check (onboarding_status in ('NOT_STARTED','IN_PROGRESS','COMPLETED'));
alter table public.profiles add column if not exists onboarding_step smallint not null default 1 check (onboarding_step between 1 and 5);

-- New public reference data is separate from private farmer records.
create table if not exists public.agricultural_taxonomy (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.agricultural_taxonomy(id) on delete restrict,
  kind text not null check (kind in ('SECTOR','SUBSECTOR','ACTIVITY','SPECIES','VARIETY','BREED','METHOD')),
  name text not null,
  slug text not null unique,
  description text,
  config jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agricultural_taxonomy_parent_idx on public.agricultural_taxonomy(parent_id, is_active, sort_order);
alter table public.agricultural_taxonomy enable row level security;
drop policy if exists "Public can read active agricultural taxonomy" on public.agricultural_taxonomy;
create policy "Public can read active agricultural taxonomy" on public.agricultural_taxonomy for select using (is_active = true);
drop policy if exists "Admins manage agricultural taxonomy" on public.agricultural_taxonomy;
create policy "Admins manage agricultural taxonomy" on public.agricultural_taxonomy for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text,
  country text not null default 'Kenya',
  county text,
  sub_county text,
  location text,
  size numeric(12,3) check (size is null or size >= 0),
  size_unit text check (size_unit is null or size_unit in ('ACRE','HECTARE','SQ_METRE')),
  production_scale text check (production_scale is null or production_scale in ('SUBSISTENCE','SMALL_SCALE','MEDIUM_SCALE','COMMERCIAL','LARGE_SCALE')),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists farms_owner_idx on public.farms(owner_id, is_active, created_at desc);
alter table public.farms enable row level security;
drop policy if exists "Farmers manage their own farms" on public.farms;
create policy "Farmers manage their own farms" on public.farms for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table if not exists public.farm_activities (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  taxonomy_activity_id uuid not null references public.agricultural_taxonomy(id) on delete restrict,
  production_purpose text,
  production_method_id uuid references public.agricultural_taxonomy(id) on delete restrict,
  name text,
  attributes jsonb not null default '{}'::jsonb,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','ARCHIVED')),
  started_on date,
  ended_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, taxonomy_activity_id, name)
);
create index if not exists farm_activities_farm_idx on public.farm_activities(farm_id, status, created_at desc);
alter table public.farm_activities enable row level security;
drop policy if exists "Farmers manage activities on their farms" on public.farm_activities;
create policy "Farmers manage activities on their farms" on public.farm_activities for all using (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid())) with check (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid()));

create table if not exists public.farm_fields (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  name text not null,
  area numeric(12,3) check (area >= 0),
  area_unit text not null check (area_unit in ('ACRE','HECTARE','SQ_METRE')),
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (farm_id, name)
);
alter table public.farm_fields enable row level security;
drop policy if exists "Farmers manage fields on their farms" on public.farm_fields;
create policy "Farmers manage fields on their farms" on public.farm_fields for all using (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid())) with check (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid()));

create table if not exists public.farm_tasks (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  activity_id uuid references public.farm_activities(id) on delete set null,
  title text not null,
  description text,
  due_at timestamptz,
  status text not null default 'OPEN' check (status in ('OPEN','COMPLETED','CANCELLED')),
  source text not null default 'FARMER' check (source in ('FARMER','SYSTEM_SUGGESTION','PROFESSIONAL')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists farm_tasks_due_idx on public.farm_tasks(farm_id, status, due_at);
alter table public.farm_tasks enable row level security;
drop policy if exists "Farmers manage tasks on their farms" on public.farm_tasks;
create policy "Farmers manage tasks on their farms" on public.farm_tasks for all using (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid())) with check (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid()));

create table if not exists public.farm_financial_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  activity_id uuid references public.farm_activities(id) on delete set null,
  record_type text not null check (record_type in ('EXPENSE','INCOME')),
  category text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'KES',
  recorded_on date not null default current_date,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists farm_financial_records_filter_idx on public.farm_financial_records(farm_id, recorded_on desc, record_type);
alter table public.farm_financial_records enable row level security;
drop policy if exists "Farmers manage financial records on their farms" on public.farm_financial_records;
create policy "Farmers manage financial records on their farms" on public.farm_financial_records for all using (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid())) with check (exists (select 1 from public.farms f where f.id = farm_id and f.owner_id = auth.uid()));

-- Never allow a public signup request to self-assign a privileged role.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare requested_role text := upper(coalesce(new.raw_user_meta_data ->> 'role', 'FARMER'));
begin
  if requested_role not in ('FARMER','AGENT','SUPPLIER','BUYER') then requested_role := 'FARMER'; end if;
  insert into public.profiles (id, full_name, phone, role, location)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.raw_user_meta_data ->> 'phone', requested_role::public.user_role, new.raw_user_meta_data ->> 'location');
  return new;
end; $$;
