-- SIERRA Calendar Cloud V1
-- Adds member-owned learning plans and personal calendar events.
-- Apply only to a Supabase development branch first; do not run directly in production.

begin;

create table if not exists public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source text not null default 'Einstufungstest',
  starting_level text,
  target text,
  plan_data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint learning_plans_title_length check (char_length(btrim(title)) between 1 and 180),
  constraint learning_plans_source_length check (char_length(source) between 1 and 80),
  constraint learning_plans_data_object check (jsonb_typeof(plan_data) = 'object'),
  constraint learning_plans_starting_level check (
    starting_level is null or starting_level in ('A1','A2','B1','B2','C1','C2')
  ),
  constraint learning_plans_id_user_unique unique (id, user_id)
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  category text not null default 'personal',
  color text not null default 'blue',
  learning_plan_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_events_title_length check (char_length(btrim(title)) between 1 and 180),
  constraint calendar_events_description_length check (char_length(description) <= 5000),
  constraint calendar_events_valid_range check (ends_at > starts_at),
  constraint calendar_events_timezone_length check (char_length(timezone) between 1 and 64),
  constraint calendar_events_category check (
    category in ('personal','study','exam','work','health','other')
  ),
  constraint calendar_events_color check (
    color in ('blue','green','violet','amber','rose','slate')
  ),
  constraint calendar_events_learning_plan_owner_fk
    foreign key (learning_plan_id, user_id)
    references public.learning_plans (id, user_id)
    on delete set null (learning_plan_id)
);

create index if not exists learning_plans_user_created_idx
  on public.learning_plans (user_id, created_at desc);

create index if not exists calendar_events_user_start_idx
  on public.calendar_events (user_id, starts_at);

create index if not exists calendar_events_learning_plan_idx
  on public.calendar_events (learning_plan_id)
  where learning_plan_id is not null;

create or replace function public.set_sierra_calendar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_sierra_calendar_updated_at() from public, anon, authenticated;

drop trigger if exists learning_plans_set_updated_at on public.learning_plans;
create trigger learning_plans_set_updated_at
  before update on public.learning_plans
  for each row execute function public.set_sierra_calendar_updated_at();

drop trigger if exists calendar_events_set_updated_at on public.calendar_events;
create trigger calendar_events_set_updated_at
  before update on public.calendar_events
  for each row execute function public.set_sierra_calendar_updated_at();

alter table public.learning_plans enable row level security;
alter table public.calendar_events enable row level security;

drop policy if exists "Members can read own learning plans" on public.learning_plans;
create policy "Members can read own learning plans"
  on public.learning_plans for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Members can insert own learning plans" on public.learning_plans;
create policy "Members can insert own learning plans"
  on public.learning_plans for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Members can update own learning plans" on public.learning_plans;
create policy "Members can update own learning plans"
  on public.learning_plans for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members can delete own learning plans" on public.learning_plans;
create policy "Members can delete own learning plans"
  on public.learning_plans for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Members can read own calendar events" on public.calendar_events;
create policy "Members can read own calendar events"
  on public.calendar_events for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Members can insert own calendar events" on public.calendar_events;
create policy "Members can insert own calendar events"
  on public.calendar_events for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Members can update own calendar events" on public.calendar_events;
create policy "Members can update own calendar events"
  on public.calendar_events for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members can delete own calendar events" on public.calendar_events;
create policy "Members can delete own calendar events"
  on public.calendar_events for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.learning_plans to authenticated;
grant select, insert, update, delete on public.calendar_events to authenticated;

commit;
