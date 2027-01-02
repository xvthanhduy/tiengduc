-- Minimal PostgreSQL stand-ins for the Supabase Auth and Realtime objects
-- referenced by the Community Speaking Rooms migration.
-- This is a compatibility smoke-test fixture, not a Supabase runtime emulator.

create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (
  id uuid primary key,
  is_anonymous boolean not null default false,
  email_confirmed_at timestamptz
);

create function auth.uid()
returns uuid
language sql
stable
set search_path = ''
as $function$
  select nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid
$function$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create schema realtime;
create table realtime.messages (
  topic text not null,
  extension text not null,
  payload jsonb,
  event text,
  private boolean default false
);
alter table realtime.messages enable row level security;
grant usage on schema realtime to authenticated;
grant select, insert on realtime.messages to authenticated;

create function realtime.topic()
returns text
language sql
stable
set search_path = ''
as $function$
  select nullif(pg_catalog.current_setting('realtime.topic', true), '')
$function$;

grant execute on function realtime.topic() to authenticated;

-- Simulate older/default Supabase grants so the migration's full revokes
-- are actually exercised, including the TRUNCATE privilege.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated;
