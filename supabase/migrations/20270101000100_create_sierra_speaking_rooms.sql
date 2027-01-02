-- SIERRA Deutsch — Community Speaking Rooms (Voice + Text Chat)
-- Additive only. This file is committed for review; it is NOT applied to Production here.

create table if not exists public.sierra_speaking_rooms (
  id uuid primary key default gen_random_uuid(),
  host_user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 64),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1')),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '6 hours'),
  constraint sierra_speaking_room_expiry_valid check (expires_at > created_at)
);

create index if not exists sierra_speaking_rooms_open_created_idx
  on public.sierra_speaking_rooms (is_open, created_at desc)
  where is_open = true;

-- A host can publish only one open room at a time, even under concurrent requests.
create unique index if not exists sierra_speaking_rooms_one_open_per_host_idx
  on public.sierra_speaking_rooms (host_user_id)
  where is_open = true;

create table if not exists public.sierra_speaking_room_members (
  room_id uuid not null references public.sierra_speaking_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  seat smallint not null check (seat between 1 and 3),
  display_name text not null check (
    char_length(btrim(display_name)) between 2 and 24
  ),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (room_id, user_id),
  unique (room_id, seat),
  -- A member can occupy only one active speaking room at a time.
  unique (user_id)
);

create index if not exists sierra_speaking_room_members_room_idx
  on public.sierra_speaking_room_members (room_id, seat);

create index if not exists sierra_speaking_room_members_last_seen_idx
  on public.sierra_speaking_room_members (last_seen_at);

-- Keep presence timestamps on the database clock, not the participant's device.
create or replace function public.sierra_touch_speaking_room_member()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog
as $sierra$
begin
  new.last_seen_at := clock_timestamp();
  return new;
end;
$sierra$;

revoke all on function public.sierra_touch_speaking_room_member() from public, anon, authenticated;

drop trigger if exists sierra_touch_speaking_room_member on public.sierra_speaking_room_members;
create trigger sierra_touch_speaking_room_member
  before insert or update on public.sierra_speaking_room_members
  for each row
  execute function public.sierra_touch_speaking_room_member();

create table if not exists public.sierra_speaking_room_reports (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.sierra_speaking_rooms (id) on delete cascade,
  reporter_user_id uuid not null references auth.users (id) on delete cascade,
  reported_user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 10 and 500),
  created_at timestamptz not null default now(),
  constraint sierra_speaking_report_not_self
    check (reporter_user_id <> reported_user_id)
);

create index if not exists sierra_speaking_room_reports_created_idx
  on public.sierra_speaking_room_reports (created_at desc);

-- Require a permanent account with a confirmed email at the database layer.
-- Read current Auth state rather than trusting a potentially stale JWT claim.
create schema if not exists private;

create or replace function private.sierra_speaking_room_verified_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $sierra$
  select exists (
    select 1
    from auth.users as u
    where u.id = (select auth.uid())
      and u.is_anonymous is false
      and u.email_confirmed_at is not null
  );
$sierra$;

revoke all privileges on function private.sierra_speaking_room_verified_member()
  from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.sierra_speaking_room_verified_member()
  to authenticated;

alter table public.sierra_speaking_rooms enable row level security;
alter table public.sierra_speaking_room_members enable row level security;
alter table public.sierra_speaking_room_reports enable row level security;

drop policy if exists "SIERRA members read open speaking rooms" on public.sierra_speaking_rooms;
create policy "SIERRA members read open speaking rooms"
  on public.sierra_speaking_rooms
  for select
  to authenticated
  using (
    (is_open = true and expires_at > now())
    or host_user_id = (select auth.uid())
  );

drop policy if exists "SIERRA members create own speaking rooms" on public.sierra_speaking_rooms;
create policy "SIERRA members create own speaking rooms"
  on public.sierra_speaking_rooms
  for insert
  to authenticated
  with check (
    host_user_id = (select auth.uid())
    and is_open = true
    and expires_at > now()
    and not exists (
      select 1
      from public.sierra_speaking_rooms existing
      where existing.host_user_id = (select auth.uid())
        and existing.is_open = true
        and existing.expires_at > now()
    )
  );

drop policy if exists "SIERRA hosts update own speaking rooms" on public.sierra_speaking_rooms;
create policy "SIERRA hosts update own speaking rooms"
  on public.sierra_speaking_rooms
  for update
  to authenticated
  using (host_user_id = (select auth.uid()))
  with check (host_user_id = (select auth.uid()) and is_open = false);

drop policy if exists "SIERRA hosts delete own speaking rooms" on public.sierra_speaking_rooms;
create policy "SIERRA hosts delete own speaking rooms"
  on public.sierra_speaking_rooms
  for delete
  to authenticated
  using (
    host_user_id = (select auth.uid())
    or expires_at <= now()
  );

drop policy if exists "SIERRA members read active room participants" on public.sierra_speaking_room_members;
create policy "SIERRA members read active room participants"
  on public.sierra_speaking_room_members
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.sierra_speaking_rooms r
      where r.id = room_id
        and r.is_open = true
        and r.expires_at > now()
    )
  );

drop policy if exists "SIERRA members join open speaking rooms" on public.sierra_speaking_room_members;
create policy "SIERRA members join open speaking rooms"
  on public.sierra_speaking_room_members
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.sierra_speaking_rooms r
      where r.id = room_id
        and r.is_open = true
        and r.expires_at > now()
    )
  );

drop policy if exists "SIERRA members update own speaking presence" on public.sierra_speaking_room_members;
create policy "SIERRA members update own speaking presence"
  on public.sierra_speaking_room_members
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.sierra_speaking_rooms r
      where r.id = room_id
        and r.is_open = true
        and r.expires_at > now()
    )
  );

drop policy if exists "SIERRA members leave or clean stale speaking seats" on public.sierra_speaking_room_members;
create policy "SIERRA members leave or clean stale speaking seats"
  on public.sierra_speaking_room_members
  for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or last_seen_at < now() - interval '3 minutes'
  );

drop policy if exists "SIERRA members submit speaking room reports" on public.sierra_speaking_room_reports;
create policy "SIERRA members submit speaking room reports"
  on public.sierra_speaking_room_reports
  for insert
  to authenticated
  with check (
    reporter_user_id = (select auth.uid())
    and reporter_user_id <> reported_user_id
    and exists (
      select 1
      from public.sierra_speaking_room_members reporter
      join public.sierra_speaking_room_members reported
        on reported.room_id = reporter.room_id
      where reporter.room_id = sierra_speaking_room_reports.room_id
        and reporter.user_id = (select auth.uid())
        and reported.user_id = sierra_speaking_room_reports.reported_user_id
    )
  );

-- Restrictive policies add a verified-member gate without widening the
-- existing per-operation policies. This applies to all three Community tables.
drop policy if exists "SIERRA verified members only speaking rooms" on public.sierra_speaking_rooms;
create policy "SIERRA verified members only speaking rooms"
  on public.sierra_speaking_rooms
  as restrictive
  for all
  to authenticated
  using ((select private.sierra_speaking_room_verified_member()))
  with check ((select private.sierra_speaking_room_verified_member()));

drop policy if exists "SIERRA verified members only speaking room members" on public.sierra_speaking_room_members;
create policy "SIERRA verified members only speaking room members"
  on public.sierra_speaking_room_members
  as restrictive
  for all
  to authenticated
  using ((select private.sierra_speaking_room_verified_member()))
  with check ((select private.sierra_speaking_room_verified_member()));

drop policy if exists "SIERRA verified members only speaking room reports" on public.sierra_speaking_room_reports;
create policy "SIERRA verified members only speaking room reports"
  on public.sierra_speaking_room_reports
  as restrictive
  for all
  to authenticated
  using ((select private.sierra_speaking_room_verified_member()))
  with check ((select private.sierra_speaking_room_verified_member()));

-- Restrict only Community Speaking topics; unrelated Realtime channels remain
-- governed by their existing policies.
drop policy if exists "SIERRA verified members only community realtime" on realtime.messages;
create policy "SIERRA verified members only community realtime"
  on realtime.messages
  as restrictive
  for all
  to authenticated
  using (
    (select realtime.topic()) not like 'sierra-speaking-room:%'
    or (select private.sierra_speaking_room_verified_member())
  )
  with check (
    (select realtime.topic()) not like 'sierra-speaking-room:%'
    or (select private.sierra_speaking_room_verified_member())
  );

-- Supabase default table grants vary by project age and Data API settings.
-- Revoke all inherited privileges (including TRUNCATE) before granting only
-- the operations this client actually needs.
revoke all privileges on table public.sierra_speaking_rooms
  from anon, authenticated;
revoke all privileges on table public.sierra_speaking_room_members
  from anon, authenticated;
revoke all privileges on table public.sierra_speaking_room_reports
  from anon, authenticated;

grant select, delete on public.sierra_speaking_rooms to authenticated;
grant insert (host_user_id, title, level) on public.sierra_speaking_rooms to authenticated;
grant update (is_open) on public.sierra_speaking_rooms to authenticated;

grant select, delete on public.sierra_speaking_room_members to authenticated;
grant insert (room_id, user_id, seat, display_name) on public.sierra_speaking_room_members to authenticated;
grant update (display_name) on public.sierra_speaking_room_members to authenticated;

grant insert (room_id, reporter_user_id, reported_user_id, reason)
  on public.sierra_speaking_room_reports to authenticated;

-- Private Realtime channels: only members of the matching room may receive or
-- send Broadcast (chat/signaling) and Presence events. The channel topic format
-- is sierra-speaking-room:<room-uuid>.
drop policy if exists "SIERRA speaking room members receive private events" on realtime.messages;
create policy "SIERRA speaking room members receive private events"
  on realtime.messages
  for select
  to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and exists (
      select 1
      from public.sierra_speaking_room_members m
      where m.user_id = (select auth.uid())
        and ('sierra-speaking-room:' || m.room_id::text) = (select realtime.topic())
    )
  );

drop policy if exists "SIERRA speaking room members send private events" on realtime.messages;
create policy "SIERRA speaking room members send private events"
  on realtime.messages
  for insert
  to authenticated
  with check (
    (
      realtime.messages.extension = 'presence'
      or (
        realtime.messages.extension = 'broadcast'
        and (
          (
            realtime.messages.event = 'chat-message'
            and realtime.messages.payload ->> 'sender_id' = (select auth.uid())::text
            and exists (
              select 1
              from public.sierra_speaking_room_members m
              where m.user_id = (select auth.uid())
                and ('sierra-speaking-room:' || m.room_id::text) = (select realtime.topic())
                and m.display_name = realtime.messages.payload ->> 'display_name'
            )
          )
          or (
            realtime.messages.event = 'rtc-signal'
            and realtime.messages.payload ->> 'from' = (select auth.uid())::text
            and exists (
              select 1
              from public.sierra_speaking_room_members sender
              join public.sierra_speaking_room_members recipient
                on recipient.room_id = sender.room_id
              where sender.user_id = (select auth.uid())
                and ('sierra-speaking-room:' || sender.room_id::text) = (select realtime.topic())
                and recipient.user_id::text = realtime.messages.payload ->> 'to'
                and recipient.user_id <> sender.user_id
            )
          )
          or (
            realtime.messages.event = 'member-left'
            and exists (
              select 1
              from public.sierra_speaking_room_members m
              where m.user_id = (select auth.uid())
                and ('sierra-speaking-room:' || m.room_id::text) = (select realtime.topic())
                and m.display_name = realtime.messages.payload ->> 'display_name'
            )
          )
          or (
            realtime.messages.event = 'room-closed'
            and exists (
              select 1
              from public.sierra_speaking_rooms r
              where r.host_user_id = (select auth.uid())
                and ('sierra-speaking-room:' || r.id::text) = (select realtime.topic())
            )
          )
        )
      )
    )
    and exists (
      select 1
      from public.sierra_speaking_room_members m
      where m.user_id = (select auth.uid())
        and ('sierra-speaking-room:' || m.room_id::text) = (select realtime.topic())
    )
  );

comment on table public.sierra_speaking_rooms is
  'Short-lived SIERRA Deutsch rooms for member-to-member speaking practice.';
comment on table public.sierra_speaking_room_members is
  'Active room seats. Unique seat values 1..3 enforce the three-person room capacity.';
comment on table public.sierra_speaking_room_reports is
  'User-submitted reports for moderation review; readable only by privileged operators.';
