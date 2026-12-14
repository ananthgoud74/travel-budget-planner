create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  origin text not null, destination text not null,
  inputs jsonb not null, result jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.trips enable row level security;
create policy "own trips read" on public.trips for select using (auth.uid() = user_id);
create policy "own trips insert" on public.trips for insert with check (auth.uid() = user_id);
create policy "own trips delete" on public.trips for delete using (auth.uid() = user_id);
