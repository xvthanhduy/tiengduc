-- SIERRA / My Vocabulary: store German Präteritum forms for verbs.
-- Safe additive migration. Existing vocabulary rows remain unchanged.

alter table public.user_vocabulary
  add column if not exists praeteritum text not null default '';

comment on column public.user_vocabulary.praeteritum is
  'German Präteritum form, normally third-person singular, e.g. ging or aß; separable/reflexive verbs may contain multiple words.';
