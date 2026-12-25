-- Run once in the Supabase SQL Editor to share board posts between devices.
-- No login exists yet, so anyone with the publishable key can read, add and edit posts (no deletes).
-- Chats and claims are NOT synced: they need Supabase Auth plus per-user policies first.
begin;
create table if not exists public.records (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.records enable row level security;
drop policy if exists records_read on public.records;
drop policy if exists records_add on public.records;
drop policy if exists records_edit on public.records;
create policy records_read on public.records for select to anon using (true);
create policy records_add on public.records for insert to anon with check (true);
create policy records_edit on public.records for update to anon using (true) with check (true);
grant select, insert, update on public.records to anon;
commit;
