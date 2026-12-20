-- Store structured German noun declension forms for Singular and Plural.
-- Existing vocabulary rows remain NULL and are enriched on demand by the application.
ALTER TABLE public.user_vocabulary
  ADD COLUMN IF NOT EXISTS noun_declension JSONB;

COMMENT ON COLUMN public.user_vocabulary.noun_declension IS
  'German noun case forms: { singular: { nominativ, genitiv, dativ, akkusativ }, plural: { nominativ, genitiv, dativ, akkusativ } | null }.';
