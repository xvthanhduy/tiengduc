-- SIERRA: adaptive Quiz A/B mastery progress
-- Stores the latest 20 answers per vocabulary item, isolated per authenticated user.
create table if not exists public.user_vocabulary_quiz_stats (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.user_vocabulary (id) on delete cascade,
  recent_results jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id),
  constraint user_vocabulary_quiz_stats_recent_results_array
    check (jsonb_typeof(recent_results) = 'array')
);

create index if not exists idx_user_vocabulary_quiz_stats_user
  on public.user_vocabulary_quiz_stats (user_id);

alter table public.user_vocabulary_quiz_stats enable row level security;

drop policy if exists "Users can read own vocabulary quiz stats" on public.user_vocabulary_quiz_stats;
create policy "Users can read own vocabulary quiz stats"
  on public.user_vocabulary_quiz_stats for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own vocabulary quiz stats" on public.user_vocabulary_quiz_stats;
create policy "Users can insert own vocabulary quiz stats"
  on public.user_vocabulary_quiz_stats for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own vocabulary quiz stats" on public.user_vocabulary_quiz_stats;
create policy "Users can update own vocabulary quiz stats"
  on public.user_vocabulary_quiz_stats for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own vocabulary quiz stats" on public.user_vocabulary_quiz_stats;
create policy "Users can delete own vocabulary quiz stats"
  on public.user_vocabulary_quiz_stats for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_vocabulary_quiz_stats to authenticated;
revoke all on public.user_vocabulary_quiz_stats from anon;
