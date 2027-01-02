-- Executed as the postgres owner after the migration has been applied.
\set ON_ERROR_STOP on

insert into auth.users (id, aud, role, email, is_anonymous, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'sierra-test-1@example.test', false, now()),
  ('00000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'sierra-test-2@example.test', false, now()),
  ('00000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', null, true, null),
  ('00000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'sierra-test-4@example.test', false, null),
  ('00000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'sierra-test-5@example.test', false, now());

do $test$
begin
  if has_table_privilege('anon', 'public.sierra_speaking_rooms', 'select')
     or has_table_privilege('anon', 'public.sierra_speaking_rooms', 'insert')
     or has_table_privilege('anon', 'public.sierra_speaking_room_members', 'select')
     or has_table_privilege('anon', 'public.sierra_speaking_room_reports', 'insert') then
    raise exception 'anon unexpectedly has Community table access';
  end if;

  if has_table_privilege('authenticated', 'public.sierra_speaking_rooms', 'truncate')
     or has_table_privilege('authenticated', 'public.sierra_speaking_room_members', 'truncate')
     or has_table_privilege('authenticated', 'public.sierra_speaking_room_reports', 'truncate') then
    raise exception 'authenticated unexpectedly has TRUNCATE';
  end if;

  if not has_table_privilege('authenticated', 'public.sierra_speaking_rooms', 'select')
     or not has_column_privilege('authenticated', 'public.sierra_speaking_room_members', 'room_id', 'insert')
     or not has_column_privilege('authenticated', 'public.sierra_speaking_room_reports', 'reason', 'insert') then
    raise exception 'expected minimum application grants are missing';
  end if;

  if has_table_privilege('authenticated', 'public.sierra_speaking_room_reports', 'select') then
    raise exception 'authenticated unexpectedly can read moderation reports';
  end if;

  if has_column_privilege('authenticated', 'public.sierra_speaking_rooms', 'id', 'insert')
     or has_column_privilege('authenticated', 'public.sierra_speaking_room_members', 'last_seen_at', 'insert')
     or has_column_privilege('authenticated', 'public.sierra_speaking_room_members', 'last_seen_at', 'update') then
    raise exception 'authenticated has an unexpected column-level write grant';
  end if;

  if has_schema_privilege('anon', 'private', 'usage')
     or has_function_privilege('anon', 'private.sierra_speaking_room_verified_member()', 'execute')
     or not has_function_privilege('authenticated', 'private.sierra_speaking_room_verified_member()', 'execute') then
    raise exception 'verified-member helper access grants are incorrect';
  end if;

  if not (
    select p.prosecdef
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'sierra_speaking_room_verified_member'
  ) then
    raise exception 'verified-member helper is not SECURITY DEFINER';
  end if;

  if not (
    select c.relrowsecurity
    from pg_class c
    where c.oid = 'realtime.messages'::regclass
  ) then
    raise exception 'Realtime messages RLS unexpectedly disabled';
  end if;
end
$test$;

-- A confirmed non-anonymous member can create a room and occupy a seat.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
insert into public.sierra_speaking_rooms (host_user_id, title, level)
values ('00000000-0000-0000-0000-000000000001', 'Postgres smoke room', 'B1')
returning id as room_id \gset
insert into public.sierra_speaking_room_members (room_id, user_id, seat, display_name)
values (:'room_id', '00000000-0000-0000-0000-000000000001', 1, 'Anna');
commit;

-- A second verified member can take the next seat and submit a report can be
-- exercised by the host afterwards.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
insert into public.sierra_speaking_room_members (room_id, user_id, seat, display_name)
values (:'room_id', '00000000-0000-0000-0000-000000000002', 2, 'Ben');
commit;

-- Exercise the actual BEFORE INSERT/UPDATE trigger with the restricted
-- function EXECUTE grants from the migration.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
update public.sierra_speaking_room_members
set display_name = 'Anna S.'
where room_id = :'room_id'
  and user_id = '00000000-0000-0000-0000-000000000001';
commit;

-- Report insert is allowed only when both users still share the same room.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
insert into public.sierra_speaking_room_reports
  (room_id, reporter_user_id, reported_user_id, reason)
values
  (:'room_id', '00000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000002',
   'This is a smoke-test report with enough detail.');
commit;

-- Joined members can read and publish scoped Broadcast and Presence events.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select set_config('realtime.topic', 'sierra-speaking-room:' || :'room_id', true);
insert into realtime.messages (topic, extension, event, payload, private)
values (
  'sierra-speaking-room:' || :'room_id',
  'broadcast',
  'chat-message',
  jsonb_build_object(
    'sender_id', '00000000-0000-0000-0000-000000000001',
    'display_name', 'Anna S.',
    'text', 'Guten Tag!'
  ),
  true
);
insert into realtime.messages (topic, extension, event, payload, private)
values (
  'sierra-speaking-room:' || :'room_id',
  'presence',
  null,
  jsonb_build_object('user_id', '00000000-0000-0000-0000-000000000001'),
  true
);
commit;

select set_config('sierra.test.room_id', :'room_id', false);

do $verify$
begin
  if (select count(*) from public.sierra_speaking_rooms) <> 1 then
    raise exception 'expected exactly one room';
  end if;
  if (select count(*) from public.sierra_speaking_room_members) <> 2 then
    raise exception 'expected two room members';
  end if;
  if (select count(*) from public.sierra_speaking_room_reports) <> 1 then
    raise exception 'expected one report';
  end if;
  if (select count(*) from realtime.messages where topic = 'sierra-speaking-room:' || pg_catalog.current_setting('sierra.test.room_id')) <> 2 then
    raise exception 'expected one Broadcast and one Presence message';
  end if;
  if not exists (
    select 1 from public.sierra_speaking_room_members
    where room_id = pg_catalog.current_setting('sierra.test.room_id')::uuid
      and user_id = '00000000-0000-0000-0000-000000000001'
      and display_name = 'Anna S.'
      and last_seen_at > joined_at
  ) then
    raise exception 'heartbeat trigger did not update last_seen_at';
  end if;
end
$verify$;

\echo 'PASS: migration applied; least-privilege grants, verified-member helper, RLS, trigger, reports, and member Realtime actions behaved as expected.'
