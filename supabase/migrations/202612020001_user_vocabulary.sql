-- SIERRA / Tiếng Đức cùng Sierra
-- Cloud vocabulary table. Apply this migration in Supabase SQL Editor before deploying
-- the matching frontend change. RLS ensures each authenticated user sees only their rows.

create table if not exists public.user_vocabulary (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  word text not null check (char_length(btrim(word)) between 1 and 100),
  word_normalized text generated always as (lower(btrim(word))) stored,
  part_of_speech text not null default '',
  article text not null default '',
  plural text not null default '',
  meaning text not null default '',
  example text not null default '',
  example_meaning text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint user_vocabulary_pkey primary key (user_id, id),
  constraint user_vocabulary_user_word_unique unique (user_id, word_normalized)
);

create index if not exists user_vocabulary_user_created_idx
  on public.user_vocabulary (user_id, created_at desc);

alter table public.user_vocabulary enable row level security;

drop policy if exists "Users can read their own vocabulary" on public.user_vocabulary;
create policy "Users can read their own vocabulary"
  on public.user_vocabulary for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own vocabulary" on public.user_vocabulary;
create policy "Users can insert their own vocabulary"
  on public.user_vocabulary for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own vocabulary" on public.user_vocabulary;
create policy "Users can delete their own vocabulary"
  on public.user_vocabulary for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.user_vocabulary to authenticated;
revoke all on public.user_vocabulary from anon;
