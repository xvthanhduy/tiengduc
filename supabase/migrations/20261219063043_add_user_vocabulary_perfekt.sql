-- SIERRA / My Vocabulary: store the German Perfekt form for verbs.
-- Safe additive migration: existing vocabulary rows remain unchanged.
-- Old rows receive an empty value until the learner re-adds or updates that verb.

alter table public.user_vocabulary
  add column if not exists perfekt text not null default '';

comment on column public.user_vocabulary.perfekt is
  'German Perfekt form including auxiliary and Partizip II, e.g. ist gegangen or hat gegessen.';
