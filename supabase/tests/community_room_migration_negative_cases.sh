#!/usr/bin/env bash
set -euo pipefail

export PGPASSWORD="${PGPASSWORD:-postgres}"
PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-sierra_test}"

ROOM_ID="$(psql -X -qAt -v ON_ERROR_STOP=1 -c 'select id from public.sierra_speaking_rooms limit 1')"
if [[ -z "$ROOM_ID" ]]; then
  echo "FAIL: smoke room was not created"
  exit 1
fi

expect_denied() {
  local label="$1"
  local output
  if output="$(psql -X -v ON_ERROR_STOP=1 -f - 2>&1)"; then
    echo "FAIL: $label unexpectedly succeeded"
    exit 1
  fi
  if ! grep -Eqi 'row-level security|permission denied' <<<"$output"; then
    echo "FAIL: $label failed for an unexpected reason:"
    echo "$output"
    exit 1
  fi
  echo "PASS: $label was rejected"
}

expect_denied "anonymous Auth user room creation" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
insert into public.sierra_speaking_rooms (host_user_id, title, level)
values ('00000000-0000-0000-0000-000000000003', 'Anonymous must fail', 'A1');
commit;
SQL

expect_denied "unconfirmed Auth user room creation" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
insert into public.sierra_speaking_rooms (host_user_id, title, level)
values ('00000000-0000-0000-0000-000000000004', 'Unconfirmed must fail', 'A1');
commit;
SQL

expect_denied "verified non-member Broadcast send" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
select set_config('realtime.topic', 'sierra-speaking-room:$ROOM_ID', true);
insert into realtime.messages (topic, extension, event, payload, private)
values (
  'sierra-speaking-room:$ROOM_ID',
  'broadcast',
  'chat-message',
  jsonb_build_object(
    'sender_id', '00000000-0000-0000-0000-000000000005',
    'display_name', 'Mallory',
    'text', 'Unauthorized'
  ),
  true
);
commit;
SQL

expect_denied "member spoofing another sender_id" <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select set_config('realtime.topic', 'sierra-speaking-room:$ROOM_ID', true);
insert into realtime.messages (topic, extension, event, payload, private)
values (
  'sierra-speaking-room:$ROOM_ID',
  'broadcast',
  'chat-message',
  jsonb_build_object(
    'sender_id', '00000000-0000-0000-0000-000000000002',
    'display_name', 'Ben',
    'text', 'Spoofed'
  ),
  true
);
commit;
SQL

visible_count="$(psql -X -qAt -v ON_ERROR_STOP=1 -c "
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
select set_config('realtime.topic', 'sierra-speaking-room:$ROOM_ID', true);
select count(*) from realtime.messages;
rollback;
" | tail -n 1)"
if [[ "$visible_count" != "0" ]]; then
  echo "FAIL: non-member could read $visible_count Realtime messages"
  exit 1
fi
echo "PASS: verified non-member cannot read room Realtime messages"
