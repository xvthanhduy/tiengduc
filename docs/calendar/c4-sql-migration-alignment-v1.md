# SIERRA Calendar V1 — C4 SQL Migration Alignment Record

**Status:** DRAFT ALIGNMENT COMPLETE — STATIC REVIEW ONLY / DATABASE VALIDATION PENDING  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** align the draft migration with the revised Cloud Data Contract  
**Production database:** not accessed or changed  
**Migration execution:** NOT RUN

## 1. Result

The draft migration `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` was revised to reflect the C3 contract. A static cross-check against `docs/calendar/cloud-data-contract-v1.md` confirmed all 12 scripted contract-alignment assertions.

This is not a SQL parser result, PostgreSQL execution result, Supabase migration result, security test, or release approval. The migration remains unapplied.

## 2. Changes made to the draft

1. Event description constraint reduced from 5,000 to 2,000 characters.
2. Removed unsupported `health` event category; allowed values now match the five frontend categories.
3. Added `version bigint not null default 1` to both tables, with positive-value checks.
4. Replaced the timestamp-only trigger with a server-owned version trigger:
   - INSERT forces version to 1.
   - UPDATE ignores client-supplied version and sets `OLD.version + 1`.
   - `created_at` is preserved on update.
   - `updated_at` is server-maintained.
5. Added Learning Plan target maximum of 80 characters.
6. Added `plan_data` JSON object and serialized byte-size maximum of 65,536 bytes.
7. Added database-side event timezone lookup against `pg_catalog.pg_timezone_names` on every event insert/update.
8. Added a false-only V1 constraint for `all_day`.
9. Added explicit table privilege revokes from `PUBLIC` and `anon`, followed by CRUD grants to `authenticated`.
10. Preserved the four RLS operations on both tables and the same-owner composite foreign key.
11. Preserved restricted execution privileges on trigger functions.

## 3. Static cross-check evidence

The updated migration was fetched again from the feature branch and checked for:

| Check | Result |
|---|---|
| Description limit = 2,000 | PASS — static assertion |
| Category allow-list matches UI | PASS — static assertion |
| Version columns on both tables | PASS — static assertion |
| INSERT version = 1 / UPDATE increments old version | PASS — static assertion |
| Learning Plan target bound | PASS — static assertion |
| Plan JSON byte-size bound | PASS — static assertion |
| PostgreSQL timezone catalog lookup | PASS — static assertion |
| All-day false-only | PASS — static assertion |
| PUBLIC/anon table privilege revokes | PASS — static assertion |
| RLS SELECT/INSERT/UPDATE/DELETE policies | PASS — static assertion |
| Same-owner composite plan FK | PASS — static assertion |
| Event timezone trigger on insert/update | PASS — static assertion |

These PASS labels mean only that the expected source fragments and structural conditions were present. They do not certify SQL syntax, effective privileges, trigger behaviour, RLS behaviour, or runtime concurrency.

## 4. Important limitations requiring independent review

### C4-L01 — Migration is a draft, not a repeatable upgrade path

The migration uses `CREATE TABLE IF NOT EXISTS`. If either table already exists from a partial or earlier application, this statement does not add missing columns or replace existing constraints. Before any execution, verify the target database has neither table, or design a separately reviewed forward migration with explicit `ALTER TABLE` operations and safe constraint replacement. Do not assume rerunning this file repairs a partial schema.

### C4-L02 — Timezone catalog check is not proof of canonical IANA-only names

The trigger checks membership in PostgreSQL's `pg_timezone_names`. This establishes that the database recognizes the submitted timezone name, but PostgreSQL may expose aliases or abbreviations in that catalog. The browser/application must still validate against its supported IANA identifier set and the independent SQL review must decide whether stricter canonical-name enforcement is required.

### C4-L03 — Plan JSON schema remains application-enforced

SQL checks that `plan_data` is a JSON object and within the byte limit. It does not validate every nested `schema_version=1` property, array bound, depth or field type. The Cloud adapter must enforce the full contract before write; consider a database validator only if it can be implemented safely and maintained without duplicating fragile schema logic.

### C4-L04 — Version compare-and-swap remains unproven

The trigger makes version server-owned and monotonic. It does not, by itself, prove that the client request filters on the old version and detects a zero-row update/delete through PostgREST. That requires a safe database integration test with concurrent clients. If PostgREST representation/affected-row semantics are insufficient, a narrowly scoped RPC may be required and must receive a separate security review.

### C4-L05 — PostgreSQL compatibility remains unverified

The column-specific `ON DELETE SET NULL (learning_plan_id)` syntax and all trigger/function behaviour have not been tested against the actual target Supabase PostgreSQL version. Confirm engine version and execute in a safe development database before approval.

## 5. Security and operational notes

- RLS remains enabled and the four ownership policies remain tied to `auth.uid() = user_id`.
- Explicit table revokes are included, but effective privileges can only be confirmed in the target database, including inherited role grants and default privileges.
- Trigger functions use an empty `search_path` and schema-qualified catalog/function references.
- The migration contains no service-role secret.
- No migration was run and no database state was inspected or changed.

## 6. Evidence and boundaries

- Revised contract fetched from feature branch.
- Revised SQL fetched after write and statically cross-checked.
- SQL file SHA: `ad8e8bd44b3c1c43b094a5a88ace5eede369d4e9`.
- Contract file SHA: `b87b04be966c1813b284c5da95ebb02d7c0af268`.
- PostgreSQL parser/engine: not run.
- Supabase migration: not run.
- RLS/privilege integration tests: not run.
- Concurrent-client version test: not run.
- Browser Runtime QA: not run.
- Production DB, `main`, PR, merge and deployment: unchanged/not performed.

**C4 outcome: DRAFT ALIGNMENT COMPLETE / INDEPENDENT SQL REVIEW AND SAFE DATABASE VALIDATION REQUIRED.**  
Do not mark migration PASS or release-ready based on static assertions alone. Cloud Adapter implementation remains gated on the independent contract+SQL review and safe development database evidence.
