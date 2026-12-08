-- BEYOND LIMITS — schema iniziale
-- Eseguire una sola volta nel SQL Editor del NUOVO progetto Supabase.
-- Le tabelle hanno RLS: ogni utente vede e modifica esclusivamente i propri dati.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create table if not exists public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'BEYOND LIMITS',
  race_date date not null default '2027-06-13',
  start_date date not null default '2026-12-07',
  target_distance_km numeric(6,2) not null default 43,
  target_elevation_m integer not null default 3000,
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.training_weeks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 60),
  start_date date not null,
  phase text not null,
  focus text,
  target_km numeric(6,2),
  target_elevation_m integer,
  target_long_km numeric(6,2),
  created_at timestamptz not null default now(),
  unique(plan_id, week_number)
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  week_id uuid not null references public.training_weeks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null,
  day_name text not null,
  category text not null check (category in ('run','long','gym','rest')),
  title text not null,
  description text,
  planned_km numeric(7,2),
  planned_elevation_m integer,
  status text not null default 'planned' check (status in ('planned','completed','skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.training_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id uuid not null unique references public.workouts(id) on delete cascade,
  actual_km numeric(7,2) not null default 0,
  duration_minutes integer,
  elevation_m integer not null default 0,
  rpe integer check (rpe between 1 and 10),
  pain_level integer not null default 0 check (pain_level between 0 and 10),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.training_diary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, entry_date)
);

create index if not exists idx_training_plans_user on public.training_plans(user_id, status);
create index if not exists idx_training_weeks_plan on public.training_weeks(plan_id, week_number);
create index if not exists idx_workouts_user_date on public.workouts(user_id, workout_date);
create index if not exists idx_workouts_week on public.workouts(week_id);
create index if not exists idx_training_logs_user on public.training_logs(user_id, created_at desc);
create index if not exists idx_training_diary_user_date on public.training_diary(user_id, entry_date desc);

drop trigger if exists training_plans_updated_at on public.training_plans;
create trigger training_plans_updated_at before update on public.training_plans for each row execute function public.set_updated_at();
drop trigger if exists workouts_updated_at on public.workouts;
create trigger workouts_updated_at before update on public.workouts for each row execute function public.set_updated_at();
drop trigger if exists training_logs_updated_at on public.training_logs;
create trigger training_logs_updated_at before update on public.training_logs for each row execute function public.set_updated_at();
drop trigger if exists training_diary_updated_at on public.training_diary;
create trigger training_diary_updated_at before update on public.training_diary for each row execute function public.set_updated_at();

alter table public.training_plans enable row level security;
alter table public.training_weeks enable row level security;
alter table public.workouts enable row level security;
alter table public.training_logs enable row level security;
alter table public.training_diary enable row level security;

drop policy if exists "Users manage own training plans" on public.training_plans;
create policy "Users manage own training plans" on public.training_plans for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own training weeks" on public.training_weeks;
create policy "Users manage own training weeks" on public.training_weeks for all to authenticated using (auth.uid() = user_id and exists (select 1 from public.training_plans p where p.id = plan_id and p.user_id = auth.uid())) with check (auth.uid() = user_id and exists (select 1 from public.training_plans p where p.id = plan_id and p.user_id = auth.uid()));

drop policy if exists "Users manage own workouts" on public.workouts;
create policy "Users manage own workouts" on public.workouts for all to authenticated using (auth.uid() = user_id and exists (select 1 from public.training_plans p where p.id = plan_id and p.user_id = auth.uid())) with check (auth.uid() = user_id and exists (select 1 from public.training_plans p where p.id = plan_id and p.user_id = auth.uid()));

drop policy if exists "Users manage own logs" on public.training_logs;
create policy "Users manage own logs" on public.training_logs for all to authenticated using (auth.uid() = user_id and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())) with check (auth.uid() = user_id and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

drop policy if exists "Users manage own diary" on public.training_diary;
create policy "Users manage own diary" on public.training_diary for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.training_plans, public.training_weeks, public.workouts, public.training_logs, public.training_diary to authenticated;
