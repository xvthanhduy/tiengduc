# SIERRA Calendar V1 — C9 Approved Contract & SQL Precision Alignment

**Status:** SOURCE ALIGNMENT COMPLETE — INDEPENDENT REVIEW PENDING  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Apply owner-approved C8 decisions D01–D04 to the C3 contract and draft SQL migration  
**Database / Supabase access:** NOT USED  
**Migration execution / SQL parser:** NOT RUN

## 1. Authorization and result

The owner approved all four C8 proposals:
- D01: canonical trimmed text storage, enforced by adapter and database.
- D02: accept integer JSON `schema_version` exactly `1`; reject decimal notation `1.0`.
- D03: Option A — accept exact PostgreSQL timezone catalog entries, including recognized aliases.
- D04: PostgreSQL JSONB text UTF-8 byte count is the authoritative persisted-payload limit; client canonical serialization is preflight only.

C9 applied these policies to the feature branch contract and draft migration. The migration remains **unapplied**. No Cloud Adapter code was implemented.

## 2. Files changed

### 2.1 Cloud Data Contract
Path: `docs/calendar/cloud-data-contract-v1.md`  
Blob SHA: `db6aa04ec0d0225de0563bdec12f4592d7fc7b39`

Changes:
- Clarified adapter trim and canonical stored-value requirements for Learning Plan and Calendar titles, source and target.
- Specified integer `schema_version` semantics and rejection of decimal `1.0`.
- Adopted PostgreSQL-supported timezone identifier policy; aliases are accepted and canonical-only IANA validation is not claimed.
- Clarified that canonical client JSON byte measurement is preflight only; PostgreSQL JSONB text UTF-8 byte count is the final 65,536-byte persisted limit.
- Clarified that database size rejection is a validation failure; no truncation or content mutation retry is allowed.
- Updated SQL alignment and status language.

### 2.2 Draft SQL migration
Path: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`  
Blob SHA: `1e09820298b7dbc7eba5b089dfa5065272be73f6`

Changes:
- Learning Plan title now requires `title = btrim(title)` and length 1–180.
- Learning Plan source now requires `source = btrim(source)` and length 1–80; whitespace-only source is rejected.
- Non-null target now requires canonical `btrim` equality and length 1–80.
- Calendar event title now requires canonical `btrim` equality and length 1–180.
- `schema_version` must be JSON type `number` and text extraction exactly `'1'`; decimal `1.0` is intended to be rejected.
- Timezone trigger comment and policy now explicitly accept PostgreSQL-recognized aliases; it does not claim canonical-only IANA validation.
- Existing JSONB text UTF-8 size check remains the database-side authoritative 65,536-byte limit.

### 2.3 C8 decision record
Path: `docs/calendar/c8-contract-sql-precision-decision-record-v1.md`  
Blob SHA: `246d61e0e3c740a35a39b58e652a47e9bcaf4a76`

Updated to record owner approval and C9 implementation status.

## 3. Static source verification

All 13 targeted source assertions passed after re-fetching the three changed files:

1. Contract status reflects C9 alignment and independent review pending.
2. Contract records canonical trimmed storage.
3. Contract rejects decimal `1.0`.
4. Contract explicitly accepts PostgreSQL timezone aliases.
5. Contract identifies database JSONB text size as final limit.
6. SQL enforces Learning Plan title trim equality and bounds.
7. SQL enforces Learning Plan source trim equality and bounds.
8. SQL enforces non-null target trim equality and bounds.
9. SQL enforces Calendar title trim equality and bounds.
10. SQL checks JSON text extraction exactly equals `1`.
11. SQL documents alias-accepting timezone policy.
12. SQL retains the 65,536-byte UTF-8 JSONB text constraint.
13. C8 decision record records owner approval.

**Static assertions: 13/13 PASS.** These checks confirm source fragments and intended alignment only. They do not prove PostgreSQL parsing or runtime semantics.

## 4. Important validation caveats

- PostgreSQL `btrim(text)` with its default trim character removes ordinary space characters; it is not a proof that every Unicode whitespace code point is rejected. The adapter must apply its defined trim normalization before write. If the database must reject every Unicode whitespace class from every direct client, that needs a separately designed and tested constraint.
- The `schema_version` constraint uses JSONB text extraction and exact string comparison to `'1'`. Whether PostgreSQL JSONB preserves the distinction between numeric token `1` and `1.0` through this extraction must be proven with actual target-version tests. Do not mark D02 runtime-verified from the source assertion.
- The PostgreSQL timezone catalog can vary with engine/tzdb version and may contain aliases. Browser and database catalogs may differ.
- JavaScript canonical JSON byte length and PostgreSQL JSONB text byte length are not guaranteed identical. The database may reject a payload that passed client preflight.
- No PostgreSQL major version has been confirmed; column-specific `ON DELETE SET NULL (learning_plan_id)` compatibility remains unverified.

## 5. Not performed

- No SQL parser or PostgreSQL execution.
- No Supabase migration or database connection.
- No Development or Production database access or mutation.
- No trigger, privilege, RLS, timezone, schema-version, JSON-boundary or PostgREST CAS runtime tests.
- No JavaScript adapter implementation.
- No browser runtime QA for Floating Dock Calendar.
- No changes to `main`; no PR, merge or deployment.

## 6. Next gate

**C10 — Independent review of the C9 contract and SQL diff.** Review must specifically verify:
1. Contract/SQL consistency for all four approved policies.
2. Whether exact JSONB text extraction rejects `1.0` on the target PostgreSQL major version.
3. Whether the chosen trim constraint is sufficient for the agreed canonicalization boundary.
4. Whether JSONB byte-limit behavior is accurately described and testable.
5. Whether timezone alias acceptance and target-version compatibility are correctly bounded.

Do not apply the migration or begin Cloud Adapter implementation until C10 and the separately approved safe-Development validation gates are complete.

**C9 OUTCOME: FOUR OWNER-APPROVED POLICIES APPLIED TO CONTRACT AND DRAFT SQL / 13 OF 13 TARGETED STATIC ASSERTIONS PASS / INDEPENDENT REVIEW PENDING / DATABASE UNTOUCHED.**