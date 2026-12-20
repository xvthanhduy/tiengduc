-- SIERRA Calendar D02 remediation
-- Forward-only correction: make missing schema_version explicitly fail.
-- Target: existing SIERRA Calendar Supabase project only.
-- Do not apply until independent SQL review and owner approval.

begin;

-- Bound the wait for the ACCESS EXCLUSIVE lock below. On timeout the
-- transaction aborts (SQLSTATE 55P03) and no change is committed.
set local lock_timeout = '5s';

lock table public.learning_plans in access exclusive mode;

do $$
declare
  current_definition text;
  invalid_rows bigint;
begin
  select pg_catalog.pg_get_constraintdef(c.oid)
    into current_definition
  from pg_catalog.pg_constraint c
  where c.conrelid = 'public.learning_plans'::regclass
    and c.conname = 'learning_plans_schema_version';

  if current_definition is null then
    raise exception 'D02 precondition failed: expected existing learning_plans_schema_version constraint was not found';
  end if;

  if current_definition <>
    'CHECK (((jsonb_typeof((plan_data -> ''schema_version''::text)) = ''number''::text) AND ((plan_data ->> ''schema_version''::text) = ''1''::text)))'
  then
    raise exception 'D02 precondition failed: existing schema-version constraint differs from the reviewed baseline';
  end if;

  if exists (
    select 1
    from pg_catalog.pg_constraint c
    where c.conrelid = 'public.learning_plans'::regclass
      and c.conname = 'learning_plans_schema_version_v2_check'
  ) then
    raise exception 'D02 precondition failed: replacement constraint name already exists';
  end if;

  select count(*)
    into invalid_rows
  from public.learning_plans p
  where not coalesce(
    p.plan_data ? 'schema_version'
    and jsonb_typeof(p.plan_data -> 'schema_version') = 'number'
    and p.plan_data ->> 'schema_version' = '1',
    false
  );

  if invalid_rows <> 0 then
    raise exception 'D02 precondition failed: % existing learning plan row(s) violate the corrected schema-version rule; resolve them through an explicitly reviewed data-repair decision before applying this migration', invalid_rows;
  end if;
end;
$$;

alter table public.learning_plans
  add constraint learning_plans_schema_version_v2_check
  check (
    coalesce(
      plan_data ? 'schema_version'
      and jsonb_typeof(plan_data -> 'schema_version') = 'number'
      and plan_data ->> 'schema_version' = '1',
      false
    )
  ) not valid;

alter table public.learning_plans
  validate constraint learning_plans_schema_version_v2_check;

alter table public.learning_plans
  drop constraint learning_plans_schema_version;

alter table public.learning_plans
  rename constraint learning_plans_schema_version_v2_check
  to learning_plans_schema_version;

commit;
