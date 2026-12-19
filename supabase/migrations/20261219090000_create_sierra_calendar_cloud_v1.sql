-- SIERRA Calendar Cloud V1
-- Draft aligned to docs/calendar/cloud-data-contract-v1.md (C9 precision alignment).
-- Documentation/source change only: do NOT apply to Production.
-- Validate PostgreSQL version and execute only in an explicitly approved safe
-- development database after independent review.

begin;

create table if not exists public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source text not null default 'Einstufungstest',
  starting_level text,
  target text,
  plan_data jsonb not null,
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint learning_plans_title_length check (title = btrim(title, U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') and char_length(title) between 1 and 180),
  constraint learning_plans_source_length check (source = btrim(source, U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') and char_length(source) between 1 and 80),
  constraint learning_plans_target_length check (
    target is null or (target = btrim(target, U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') and char_length(target) between 1 and 80)
  ),
  constraint learning_plans_data_object check (jsonb_typeof(plan_data) = 'object'),
  constraint learning_plans_schema_version check (
    jsonb_typeof(plan_data -> 'schema_version') = 'number'
    and plan_data ->> 'schema_version' = '1'
  ),
  -- Defensive limit over PostgreSQL's UTF-8 JSONB text representation.
  -- The adapter must separately enforce its canonical UTF-8 JSON payload limit.
  constraint learning_plans_data_size check (
    octet_length(pg_catalog.convert_to(plan_data::text, 'UTF8')) <= 65536
  ),
  constraint learning_plans_version_positive check (version >= 1),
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
  timezone text not null,
  category text not null default 'personal',
  color text not null default 'blue',
  learning_plan_id uuid,
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_events_title_length check (title = btrim(title, U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') and char_length(title) between 1 and 180),
  constraint calendar_events_description_length check (char_length(description) <= 2000),
  constraint calendar_events_valid_range check (ends_at > starts_at),
  constraint calendar_events_all_day_v1 check (all_day = false),
  constraint calendar_events_timezone_length check (char_length(timezone) between 1 and 64),
  constraint calendar_events_category check (
    category in ('personal','study','exam','work','other')
  ),
  constraint calendar_events_color check (
    color in ('blue','green','violet','amber','rose','slate')
  ),
  constraint calendar_events_version_positive check (version >= 1),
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

-- Server-owned version and updated_at. Client-supplied values are ignored:
-- INSERT always starts at 1; UPDATE always increments OLD.version exactly once.
create or replace function public.set_sierra_calendar_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
    new.created_at := now();
  else
    -- Primary identity and ownership are immutable after insertion.
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id then
      raise exception 'Calendar row identity and owner are immutable'
        using errcode = '23514';
    end if;
    new.version := old.version + 1;
    new.created_at := old.created_at;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

-- Validate exact membership in PostgreSQL's supported timezone catalog.
-- V1 intentionally accepts recognized aliases; canonical-only IANA identity
-- is not claimed. Browser and database timezone catalogs may differ.
create or replace function public.validate_sierra_calendar_event_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_timezone_names tz
    where tz.name = new.timezone
  ) then
    raise exception 'Unsupported PostgreSQL timezone identifier'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke all on function public.set_sierra_calendar_version() from public, anon, authenticated;
revoke all on function public.validate_sierra_calendar_event_timezone() from public, anon, authenticated;

drop trigger if exists learning_plans_set_version on public.learning_plans;
create trigger learning_plans_set_version
  before insert or update on public.learning_plans
  for each row execute function public.set_sierra_calendar_version();

drop trigger if exists calendar_events_set_version on public.calendar_events;
create trigger calendar_events_set_version
  before insert or update on public.calendar_events
  for each row execute function public.set_sierra_calendar_version();

drop trigger if exists calendar_events_validate_timezone on public.calendar_events;
create trigger calendar_events_validate_timezone
  before insert or update on public.calendar_events
  for each row execute function public.validate_sierra_calendar_event_timezone();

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

-- Table privileges are separate from RLS. Remove inherited broad access first.
revoke all on table public.learning_plans from public, anon, authenticated;
revoke all on table public.calendar_events from public, anon, authenticated;
grant select, insert, update, delete on table public.learning_plans to authenticated;
grant select, insert, update, delete on table public.calendar_events to authenticated;

commit;
