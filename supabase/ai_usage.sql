-- Apply in a test project first. This function is accessible only to the server's
-- service role and supplies a shared, atomic budget across serverless instances.
create table if not exists public.trimex_ai_usage_budget (
  id boolean primary key default true check (id),
  minute_start timestamptz not null default now(),
  minute_count integer not null default 0,
  day_start timestamptz not null default now(),
  day_count integer not null default 0
);

alter table public.trimex_ai_usage_budget enable row level security;
revoke all on public.trimex_ai_usage_budget from public, anon, authenticated;

insert into public.trimex_ai_usage_budget (id) values (true) on conflict (id) do nothing;

create or replace function public.consume_trimex_ai_budget()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  budget public.trimex_ai_usage_budget%rowtype;
  usage_now timestamptz := clock_timestamp();
begin
  select * into budget from public.trimex_ai_usage_budget where id = true for update;
  if budget.id is null then return false; end if;
  if usage_now >= budget.minute_start + interval '1 minute' then
    budget.minute_start := usage_now; budget.minute_count := 0;
  end if;
  if usage_now >= budget.day_start + interval '1 day' then
    budget.day_start := usage_now; budget.day_count := 0;
  end if;
  if budget.minute_count >= 10 or budget.day_count >= 100 then return false; end if;
  update public.trimex_ai_usage_budget set minute_start = budget.minute_start,
    minute_count = budget.minute_count + 1, day_start = budget.day_start,
    day_count = budget.day_count + 1 where id = true;
  return true;
end;
$$;

revoke all on function public.consume_trimex_ai_budget() from public, anon, authenticated;
grant execute on function public.consume_trimex_ai_budget() to service_role;
