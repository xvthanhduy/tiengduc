-- Fix recursive RLS evaluation in the room creation policy.
-- The unique partial index sierra_speaking_rooms_one_open_per_host_idx
-- already enforces one open room per host, including concurrent requests.
-- The client removes expired rooms before creating a new one.

drop policy if exists "SIERRA members create own speaking rooms"
  on public.sierra_speaking_rooms;

create policy "SIERRA members create own speaking rooms"
  on public.sierra_speaking_rooms
  for insert
  to authenticated
  with check (
    host_user_id = (select auth.uid())
    and is_open = true
    and expires_at > now()
  );
