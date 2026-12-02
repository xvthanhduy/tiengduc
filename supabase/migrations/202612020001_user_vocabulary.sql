-- SIERRA / Tiếng Đức cùng Sierra
-- Compatible with the existing Personal Vocabulary Cloud Storage table
-- created from the user's earlier SQL. Safe to run against that existing table.
-- Does not drop the table or delete vocabulary rows.

create table if not exists public.user_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  word text not null,
  part_of_speech text default '',
  article text default '',
  plural text default '',
  meaning text default '',
  example text default '',
  example_meaning text default '',
  note text default '',
  created_at timestamptz default now()
);

-- Add a normalized helper column for later duplicate detection.
alter table public.user_vocabulary
  add column if not exists word_normalized text
  generated always as (lower(btrim(word))) stored;

create index if not exists idx_user_vocabulary_user_id
  on public.user_vocabulary (user_id);

create index if not exists idx_user_vocabulary_user_created
  on public.user_vocabulary (user_id, created_at desc);

-- Prevent the same normalized vocabulary item from being saved twice per user.
create unique index if not exists idx_user_vocabulary_user_word_unique
  on public.user_vocabulary (user_id, word_normalized);

alter table public.user_vocabulary enable row level security;

-- Reuse the policy names from the SQL already applied in the project.
drop policy if exists "Users can read own vocabulary" on public.user_vocabulary;
create policy "Users can read own vocabulary"
  on public.user_vocabulary for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own vocabulary" on public.user_vocabulary;
create policy "Users can insert own vocabulary"
  on public.user_vocabulary for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own vocabulary" on public.user_vocabulary;
create policy "Users can update own vocabulary"
  on public.user_vocabulary for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own vocabulary" on public.user_vocabulary;
create policy "Users can delete own vocabulary"
  on public.user_vocabulary for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_vocabulary to authenticated;
revoke all on public.user_vocabulary from anon;
