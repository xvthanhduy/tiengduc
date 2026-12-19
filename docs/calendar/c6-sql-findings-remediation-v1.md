# SIERRA Calendar V1 — C6 SQL Findings Remediation Record

**Status:** PARTIAL REMEDIATION COMPLETE — STATIC SOURCE CHECKS ONLY  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** C5 SQL findings remediation in the draft migration only  
**Database / Supabase access:** NOT USED  
**Migration execution:** NOT RUN

## 1. Executive result

C6 updated only the draft SQL migration to remediate four of the six C5 findings and to make the remaining two limitations explicit. The revised file was fetched again from the feature branch and passed ten targeted static source assertions.

This is not a SQL parse, PostgreSQL execution, Supabase migration, privilege inspection, RLS test, trigger test, or release approval. The migration remains unapplied.

## 2. Remediation results

| C5 finding | C6 result | Change / remaining work |
|---|---|---|
| C5-SQL-01 — mutable row ID and owner | **REMEDIATED IN SOURCE** | Shared BEFORE UPDATE trigger rejects changes to `id` or `user_id` using `IS DISTINCT FROM`; negative DB tests still required |
| C5-SQL-02 — stale authenticated grants | **REMEDIATED IN SOURCE** | Explicitly revokes all table privileges from `PUBLIC`, `anon` and `authenticated`, then grants only SELECT/INSERT/UPDATE/DELETE to `authenticated` |
| C5-SQL-03 — blank target | **REMEDIATED IN SOURCE** | Non-null target now requires trimmed length between 1 and 80 |
| C5-SQL-04 — missing schema discriminator | **REMEDIATED IN SOURCE** | CHECK requires `schema_version` to be a JSON number equal to JSON numeric 1; strings such as `"1"` are rejected |
| C5-SQL-05 — timezone aliases | **OPEN — POLICY DECISION REQUIRED** | Trigger now explicitly documents that PostgreSQL catalog membership accepts recognized names and is not proof of canonical-only IANA identity. Canonical allow-list policy and tests remain unresolved; no unsafe alias heuristic was added |
| C5-SQL-06 — cross-layer JSON byte semantics | **PARTIALLY ADDRESSED — RUNTIME PARITY OPEN** | SQL now explicitly measures UTF-8 bytes of PostgreSQL's JSONB text representation. Adapter must separately enforce canonical JSON UTF-8 size. These are distinct representations and can reject different boundary payloads; actual boundary tests and a conservative adapter policy remain required |

## 3. Exact SQL changes

### 3.1 Immutable identity and owner

The version trigger now rejects UPDATE when either `NEW.id` or `NEW.user_id` differs from `OLD`. The check applies to both `learning_plans` and `calendar_events`, because both tables use the shared trigger.

The trigger still:
- forces version 1 on INSERT;
- increments `OLD.version + 1` on UPDATE;
- preserves `created_at` on UPDATE;
- sets `updated_at` on every write.

### 3.2 Minimum table privileges

The migration now revokes all direct table privileges from `PUBLIC`, `anon` and `authenticated` before granting the four required CRUD operations to `authenticated`. RLS remains enabled with the existing owner policies.

This source statement does not prove effective privileges in the target database; inherited grants, ownership and default privileges still require live inspection.

### 3.3 Learning Plan constraints

- Non-null `target`: trimmed length 1–80.
- `plan_data`: must remain a JSON object.
- `plan_data.schema_version`: must be JSON numeric 1.
- Database-side serialized representation: at most 65,536 UTF-8 bytes using PostgreSQL JSONB text output.

The complete nested schema, field bounds, depth, alias normalization and canonical payload byte calculation remain application responsibilities.

### 3.4 Timezone policy boundary

The timezone trigger still checks `pg_catalog.pg_timezone_names`. Its comment now correctly states that this verifies PostgreSQL recognition, not canonical-only IANA identity. C5-SQL-05 is intentionally not marked fixed. A canonical identifier policy must be decided and tested rather than guessed from string shape.

## 4. Static verification evidence

The revised migration was fetched again from the branch. Ten targeted source assertions returned true:

1. Immutable event/plan ID check exists.
2. Immutable owner check exists.
3. Trimmed target bound is 1–80.
4. JSON schema version is numeric 1.
5. JSONB text size is measured in UTF-8 bytes and capped at 65,536.
6. Existing `PUBLIC`, `anon` and `authenticated` table privileges are revoked.
7. Minimum CRUD grants to `authenticated` remain.
8. Timezone alias limitation is documented.
9. UPDATE version increment remains `OLD.version + 1`.
10. INSERT version remains 1.

These are source-fragment/structure checks only. No SQL parser or database engine was run.

## 5. Outstanding gates

1. Decide whether V1 accepts PostgreSQL-recognized timezone aliases or requires canonical IANA identifiers; update the contract/adapter policy accordingly.
2. Establish a tested JSON size strategy across canonical JavaScript serialization and PostgreSQL JSONB representation, including near-limit and non-ASCII payloads.
3. Run SQL syntax and trigger tests on the actual target PostgreSQL major version in an explicitly approved safe Development database.
4. Verify effective privileges and RLS for anonymous, Member A and Member B.
5. Test immutable ID/owner rejection for both tables.
6. Test version compare-and-swap through the real PostgREST client with concurrent updates/deletes.
7. Confirm both target tables are absent before any first application; `CREATE TABLE IF NOT EXISTS` is not a repair path for partial application.
8. Confirm target support for column-specific `ON DELETE SET NULL (learning_plan_id)`.

## 6. Evidence and boundaries

- Migration path: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
- Migration SHA after C6: `f6e9d5996b619e46ded2db5f463bf28153e9b7d6`
- Static assertions: 10/10 true.
- SQL parser: NOT RUN.
- PostgreSQL execution: NOT RUN.
- Supabase migration: NOT RUN.
- Effective privilege/RLS tests: NOT RUN.
- Trigger/concurrency tests: NOT RUN.
- Production database: not accessed or changed.
- JavaScript, contract, `main`, PR, merge and deployment: unchanged by C6.

**C6 outcome: FOUR FINDINGS REMEDIATED IN SOURCE / TWO REMAIN OPEN OR PARTIAL / DATABASE VALIDATION REQUIRED.**

Next gate: C7 — independent re-review of the revised SQL plus an explicit timezone and JSON-size policy decision. Do not start Cloud Adapter implementation or apply the migration until those gates and the safe Development validation path are approved.
