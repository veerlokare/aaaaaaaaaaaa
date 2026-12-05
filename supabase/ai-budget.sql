-- Optional deployment preparation. Run manually in Supabase SQL Editor before enabling AI.
-- Never callable by anon/authenticated; the Edge Function uses its server-only service role.
begin;
create table if not exists public.ai_budget (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  minute_limit integer not null default 10 check (minute_limit between 1 and 100),
  daily_limit integer not null default 100 check (daily_limit between 1 and 10000),
  minute_start timestamptz not null default now(),
  day_start date not null default (now() at time zone 'UTC')::date,
  minute_used integer not null default 0,
  day_used integer not null default 0
);
insert into public.ai_budget (id) values (true) on conflict do nothing;
alter table public.ai_budget enable row level security;
revoke all on public.ai_budget from public, anon, authenticated, service_role;

create or replace function public.consume_ai_budget() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  stamp timestamptz;
  admitted boolean;
begin
  -- Sample time after acquiring the row lock, including across UTC day boundaries.
  perform 1 from public.ai_budget where id = true for update;
  stamp := pg_catalog.clock_timestamp();
  -- One atomic UPDATE serializes reservations across all Edge Function isolates.
  -- Failed upstream calls still consume a reservation: conservative spend protection.
  update public.ai_budget set
    minute_used = case when minute_start <= stamp - interval '1 minute' then 1 else minute_used + 1 end,
    minute_start = case when minute_start <= stamp - interval '1 minute' then stamp else minute_start end,
    day_used = case when day_start < (stamp at time zone 'UTC')::date then 1 else day_used + 1 end,
    day_start = (stamp at time zone 'UTC')::date
  where id = true and enabled
    and (minute_start <= stamp - interval '1 minute' or minute_used < minute_limit)
    and (day_start < (stamp at time zone 'UTC')::date or day_used < daily_limit)
  returning true into admitted;
  return coalesce(admitted, false);
end;
$$;
revoke all on function public.consume_ai_budget() from public, anon, authenticated;
grant execute on function public.consume_ai_budget() to service_role;
commit;
