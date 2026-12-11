-- Username + Email OTP; additive migration. Existing users keep their auth.users IDs.
alter table public.profiles add column if not exists username text;

-- Existing accounts had no username. Give each a case-insensitive alias from the
-- part of its registered email before @; the address itself is never returned.
update public.profiles p
set username = lower(split_part(u.email, '@', 1))
from auth.users u
where p.id = u.id
  and p.username is null
  and lower(split_part(u.email, '@', 1)) ~ '^[a-z0-9][a-z0-9._+-]{0,63}$';

alter table public.profiles
  add constraint profiles_username_format
  check (username is null or username ~ '^[a-z0-9][a-z0-9._+-]{0,63}$')
  not valid;
alter table public.profiles validate constraint profiles_username_format;

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username))
  where username is not null;

create or replace function public.set_auth_username_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_username text;
begin
  v_username := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if v_username !~ '^[a-z0-9][a-z0-9._+-]{0,63}$' then
    return new;
  end if;

  insert into public.profiles (id, username)
  values (new.id, v_username)
  on conflict (id) do update
    set username = excluded.username
    where public.profiles.username is null;
  return new;
end;
$$;

revoke all on function public.set_auth_username_profile() from public, anon, authenticated;
grant execute on function public.set_auth_username_profile() to supabase_auth_admin;

drop trigger if exists on_auth_user_username_profile on auth.users;
create trigger on_auth_user_username_profile
  after insert on auth.users
  for each row execute function public.set_auth_username_profile();

create table if not exists public.sierra_auth_rate_limits (
  scope_hash text not null,
  action text not null check (action in ('request', 'verify')),
  window_started_at timestamptz not null,
  attempt_count integer not null check (attempt_count > 0),
  last_attempt_at timestamptz not null,
  cooldown_until timestamptz not null,
  primary key (scope_hash, action),
  check (scope_hash ~ '^[a-f0-9]{64}$')
);

alter table public.sierra_auth_rate_limits enable row level security;
revoke all on table public.sierra_auth_rate_limits from public, anon, authenticated;
grant all on table public.sierra_auth_rate_limits to service_role;
create index if not exists sierra_auth_rate_limits_last_attempt_idx
  on public.sierra_auth_rate_limits (last_attempt_at);

create or replace function public.consume_sierra_auth_rate_limit(
  p_scope_hash text,
  p_action text,
  p_limit integer,
  p_window_seconds integer,
  p_cooldown_seconds integer
)
returns boolean
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_attempt_count integer;
  v_cooldown_until timestamptz;
begin
  if p_scope_hash !~ '^[a-f0-9]{64}$'
     or p_action not in ('request', 'verify')
     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400
     or p_cooldown_seconds < 0 or p_cooldown_seconds > 3600 then
    raise exception 'Invalid rate limit input';
  end if;

  insert into public.sierra_auth_rate_limits
    (scope_hash, action, window_started_at, attempt_count, last_attempt_at, cooldown_until)
  values
    (p_scope_hash, p_action, v_now, 1, v_now, v_now)
  on conflict (scope_hash, action) do update set
    attempt_count = case
      when public.sierra_auth_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then 1
      else public.sierra_auth_rate_limits.attempt_count + 1
    end,
    window_started_at = case
      when public.sierra_auth_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then v_now
      else public.sierra_auth_rate_limits.window_started_at
    end,
    cooldown_until = case
      when public.sierra_auth_rate_limits.window_started_at <= v_now - make_interval(secs => p_window_seconds)
        or public.sierra_auth_rate_limits.last_attempt_at <= v_now - make_interval(secs => p_cooldown_seconds)
      then v_now
      else public.sierra_auth_rate_limits.cooldown_until
    end,
    last_attempt_at = v_now
  returning attempt_count, cooldown_until
  into v_attempt_count, v_cooldown_until;

  -- Keep the hash-only table bounded without storing usernames, emails, or IPs.
  if mod(extract(epoch from v_now)::bigint, 600) = 0 then
    delete from public.sierra_auth_rate_limits
    where last_attempt_at < v_now - interval '2 days';
  end if;

  return v_attempt_count <= p_limit and v_now >= v_cooldown_until;
end;
$$;

revoke all on function public.consume_sierra_auth_rate_limit(text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_sierra_auth_rate_limit(text, text, integer, integer, integer) to service_role;

notify pgrst, 'reload schema';
