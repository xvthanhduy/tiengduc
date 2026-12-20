# C27 — D02 Migration Application & Post-Apply Verification

**Outcome:** APPLIED — CORE POSTCONDITIONS VERIFIED  
**Date:** 2026-12-20  
**Project:** `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Region:** `ap-northeast-1`  
**Database:** PostgreSQL 17.12  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Migration blob:** `8133f4230cc2d88fca681af1a88700c91e157515`

## 1. Authorization and scope

The owner confirmed the target project as Development and authorized application of this exact migration after final review. C26 returned **PASS WITH CONDITIONS** on the exact committed blob.

Only the named D02 migration was applied through the Supabase `apply_migration` action. No `db push`, `migration repair`, raw SQL DDL, manual migration-history insertion, Production access, unrelated resource change, PR, merge, or deployment was performed.

## 2. Pre-apply read-only checks

Immediately before application, read-only queries confirmed:

- Existing `learning_plans_schema_version` constraint exists, type `c`, validated.
- Its `pg_get_constraintdef` exactly matched the migration's reviewed baseline:
  `CHECK (((jsonb_typeof((plan_data -> 'schema_version'::text)) = 'number'::text) AND ((plan_data ->> 'schema_version'::text) = '1'::text)))`
- No `learning_plans_schema_version_v2_check` existed.
- `public.learning_plans` row count: 0.
- Rows violating the corrected predicate: 0.

The exact migration file was fetched from the branch immediately before apply. Its blob SHA matched `8133f4230cc2d88fca681af1a88700c91e157515`.

## 3. Application result

Supabase `apply_migration` returned:

`{"success":true}`

Migration name:
`fix_learning_plans_schema_version_check`

Supabase-assigned migration version:
`20261220090627`

A read-only query of `supabase_migrations.schema_migrations` returned exactly one row for this migration name. Its recorded `statements` content matched the submitted migration SQL, including the `SET LOCAL lock_timeout = '5s'` addition.

The version is server-assigned; it is not the local filename timestamp `20261220041200`.

## 4. Post-apply catalog verification

Read-only catalog inspection returned exactly one matching constraint:

- `conname = learning_plans_schema_version`
- `contype = c`
- `convalidated = true`
- Definition:
  `CHECK (COALESCE(((plan_data ? 'schema_version'::text) AND (jsonb_typeof((plan_data -> 'schema_version'::text)) = 'number'::text) AND ((plan_data ->> 'schema_version'::text) = '1'::text)), false))`

The old replacement name `learning_plans_schema_version_v2_check` returned 0 rows.

Post-apply row count remained 0; rows violating the corrected predicate remained 0.

## 5. Non-persistent expression validation

The corrected predicate was evaluated directly against JSONB literals without inserting or changing rows:

| Case | Result |
|---|---|
| JSON number `1` | ACCEPT |
| JSON number `1.0` | REJECT |
| JSON string `"1"` | REJECT |
| Missing key | REJECT |
| JSON null | REJECT |
| Number `2` | REJECT |
| Boolean | REJECT |
| Array | REJECT |
| Object | REJECT |
| `1e0`, `1E0`, `0.1e1` | ACCEPT |

Exponent forms normalize to JSONB numeric representation `1`; this is the known lexical-representation limitation described in C22/C26, not a new regression. If strict rejection of exponent-form input is required, it must be enforced at the Cloud Adapter boundary before JSONB storage.

## 6. Evidence limits and remaining work

Verified:
- Exact source blob immediately before application.
- Successful apply response.
- One migration-history row with server-assigned version and submitted statements.
- Correct, validated canonical CHECK constraint.
- No leftover `_v2_check` constraint.
- Corrected predicate expression cases.
- Zero rows before and after application.

Not established by this report:
- A complete before/after snapshot of every column, index, trigger, RLS policy, grant, and unrelated schema object. Therefore this report does not claim a full-database no-unexpected-change audit.
- Trigger, RLS isolation, same-owner FK, PostgREST compare-and-swap, browser QA, D03, or D04 runtime validation.
- Cloud Adapter readiness.

## 7. Final status

- D02 migration: **APPLIED**
- D02 canonical constraint: **VALIDATED**
- Migration history: **RECORDED**
- Corrected expression cases: **VERIFIED**
- Data rows modified by migration: **NONE** (table had 0 rows before and after; migration contains no DML)
- Cloud Adapter: **REMAINS BLOCKED** pending remaining contract and runtime gates.
- `supabase db push` / `supabase migration repair`: **NOT USED**

This report records the D02 application and the checks listed above. It does not certify the remaining SIERRA Calendar runtime gates.
