-- Backfill the Präteritum and Perfekt fields for legacy user vocabulary verbs.
-- Only known legacy lemmas are targeted, and existing non-empty values are preserved.
-- Präteritum and Perfekt are stored in 3rd-person singular; separable/reflexive
-- forms retain the required particle or reflexive pronoun.

UPDATE public.user_vocabulary AS uv
SET
  praeteritum = CASE
    WHEN NULLIF(BTRIM(uv.praeteritum), '') IS NULL THEN legacy.praeteritum
    ELSE uv.praeteritum
  END,
  perfekt = CASE
    WHEN NULLIF(BTRIM(uv.perfekt), '') IS NULL THEN legacy.perfekt
    ELSE uv.perfekt
  END
FROM (
  VALUES
    ('wehren', 'wehrte sich', 'hat sich gewehrt'),
    ('beziehen', 'bezog', 'hat bezogen'),
    ('vorfinden', 'fand vor', 'hat vorgefunden'),
    ('blättern', 'blätterte', 'hat geblättert'),
    ('zappen', 'zappte', 'hat gezappt'),
    ('einbüßen', 'büßte ein', 'hat eingebüßt'),
    ('leasen', 'leaste', 'hat geleast'),
    ('tippen', 'tippte', 'hat getippt'),
    ('beneiden', 'beneidete', 'hat beneidet'),
    ('schädigen', 'schädigte', 'hat geschädigt'),
    ('beeinträchtigen', 'beeinträchtigte', 'hat beeinträchtigt'),
    ('abschwächen', 'schwächte ab', 'hat abgeschwächt'),
    ('beschildern', 'beschilderte', 'hat beschildert'),
    ('schießen', 'schoss', 'hat geschossen'),
    ('verdrängen', 'verdrängte', 'hat verdrängt'),
    ('verifizieren', 'verifizierte', 'hat verifiziert'),
    ('vervollständigen', 'vervollständigte', 'hat vervollständigt'),
    ('verfeinern', 'verfeinerte', 'hat verfeinert'),
    ('ausstatten', 'stattete aus', 'hat ausgestattet'),
    ('bemängeln', 'bemängelte', 'hat bemängelt'),
    ('gewährleisten', 'gewährleistete', 'hat gewährleistet'),
    ('hemmen', 'hemmte', 'hat gehemmt'),
    ('vorleben', 'lebte vor', 'hat vorgelebt'),
    ('kompromittieren', 'kompromittierte', 'hat kompromittiert'),
    ('genehmigen', 'genehmigte', 'hat genehmigt')
) AS legacy(word, praeteritum, perfekt)
WHERE LOWER(BTRIM(uv.word)) = LOWER(legacy.word)
  AND LOWER(COALESCE(uv.part_of_speech, '')) IN ('động từ', 'verb')
  AND (
    NULLIF(BTRIM(uv.praeteritum), '') IS NULL
    OR NULLIF(BTRIM(uv.perfekt), '') IS NULL
  );
