-- BEYOND LIMITS — questionario iniziale atleta
-- Migrazione incrementale: non elimina e non modifica le tabelle esistenti.

create table if not exists public.athlete_intake (
  user_id uuid primary key references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.athlete_intake enable row level security;

drop policy if exists "Users manage own athlete intake" on public.athlete_intake;
create policy "Users manage own athlete intake"
  on public.athlete_intake
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.athlete_intake to authenticated;
