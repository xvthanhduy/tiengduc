# SIERRA Calendar Cloud V1 — C17 Development Migration Execution & Catalog Verification

**Status:** DEVELOPMENT MIGRATION APPLIED — CATALOG VERIFICATION PASS — RUNTIME BEHAVIOR VALIDATION INCOMPLETE  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Development project:** `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Region:** `ap-northeast-1`  
**Database:** PostgreSQL 17.12.0 (`server_version_num = 170012`)  
**Production:** NOT ACCESSED  
**Cloud Adapter:** BLOCKED

## 1. Scope and authorization

C17 records the execution and post-migration catalog verification of the SIERRA Calendar Cloud V1 schema migration in the owner-confirmed Development project.

The owner explicitly authorized applying the migration directly to the existing Development project without creating a separate test project. This authorization does not include Production, Cloud Adapter implementation, PR, merge, or deployment.

No new Supabase project, paid provider, or separate paid resource was created. Usage of the existing Supabase project may still count toward the account's current plan limits and quotas; this report does not guarantee that all future usage is cost-free.

## 2. Migration source and execution

- Source file: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
- Source blob SHA: `d1a8d9a26627675823d914ce098aeb44fe883258`
- Migration name: `create_sierra_calendar_cloud_v1`
- Execution mechanism: Supabase migration action against the confirmed Development project.
- Execution result: `success: true`
- Recorded migration version: `20261219172727`

**Execution outcome: SUCCESS.** The exact branch migration source identified above was applied to the Development project.

## 3. Pre-application checks

Before applying the migration:

- Confirmed the target project identity, region and ACTIVE_HEALTHY status.
- Confirmed PostgreSQL 17.12.0 / `server_version_num = 170012`, satisfying the PostgreSQL 15+ requirement for column-specific `ON DELETE SET NULL (learning_plan_id)`.
- Inspected the relevant schemas and confirmed that `public.learning_plans` and `public.calendar_events` did not exist.
- Confirmed that the migration's two trigger-function names did not already exist.
- Confirmed there was no pre-existing target-table schema collision requiring reconciliation.
- Confirmed the Calendar migration was not already present in migration history.

## 4. D01 PostgreSQL expression runtime test

The exact SQL `btrim()` expression was tested against the shared 30-case D01 corpus before migration execution.

| Measure | Result |
|---|---:|
| Test cases | 30 |
| Passed | 30 |
| Failed | 0 |

Coverage included the 25 approved ECMAScript edge-whitespace code points, mixed edge whitespace, preservation of internal NBSP, and explicit preservation of U+0085 and U+180E. The test also included the all-approved-whitespace-to-empty case.

**D01 expression runtime outcome: PASS — 30/30.**

This expression test is not a substitute for testing each persisted table CHECK constraint through actual row writes.

## 5. Post-migration catalog verification

Read-only catalog and information-schema inspection after migration confirmed:

### 5.1 Tables and columns

- `public.learning_plans` exists with the expected migration-defined columns.
- `public.calendar_events` exists with the expected migration-defined columns.

### 5.2 Constraints and indexes

- All expected constraints were present and reported as validated (`convalidated = true`).
- All expected indexes were present and valid (`indisvalid = true`).
- The composite same-owner foreign key was installed with the intended column-specific delete action:
  `ON DELETE SET NULL (learning_plan_id)`.

### 5.3 Triggers

All three expected triggers were present and enabled:

- `learning_plans_set_version`
- `calendar_events_set_version`
- `calendar_events_validate_timezone`

### 5.4 Row-level security and policies

- RLS was enabled on both tables (`relrowsecurity = true`).
- Eight expected authenticated policies were present: SELECT, INSERT, UPDATE and DELETE for each table.
- The policies scope rows through `auth.uid() = user_id` using the relevant `USING` / `WITH CHECK` expressions.

RLS was enabled but not forced (`relforcerowsecurity = false`).

### 5.5 Table privileges

- `authenticated` had SELECT, INSERT, UPDATE and DELETE privileges on both tables.
- The migration's explicit table privilege configuration was visible in the inspected grants.
- Catalog inspection is not proof of end-to-end authorization behavior under real anonymous and authenticated JWT sessions.

**Catalog verification outcome: PASS for presence and inspected definitions of the expected migration objects.**

## 6. Evidence boundary — what has and has not been proven

The evidence above proves that the migration was applied and that the expected schema objects and configuration are present in the Development database.

It does **not** yet prove runtime behavior for:

- actual acceptance/rejection behavior of every table CHECK constraint;
- JSONB numeric text behavior for `schema_version` values `1` versus `1.0` (D02);
- browser timezone catalog versus PostgreSQL timezone catalog compatibility (D03);
- the 65,536-byte JSONB text representation boundary (D04);
- trigger behavior on real INSERT/UPDATE operations, including immutable identity/owner and exact version increments;
- RLS isolation using real authenticated users and anonymous sessions;
- compare-and-swap behavior through the actual Supabase/PostgREST client;
- same-owner foreign-key behavior during real row operations.

No claim of end-to-end runtime PASS is made for these items.

## 7. Gate matrix

| Gate | Status |
|---|---|
| Development project identity | PASS — owner-confirmed target |
| PostgreSQL version compatibility | PASS — PostgreSQL 17.12.0 |
| Pre-migration target schema collision check | PASS — target tables absent |
| D01 SQL expression runtime corpus | PASS — 30/30 |
| Migration execution | SUCCESS |
| Migration history entry | VERIFIED — `20261219172727` |
| Tables and expected columns | PASS — catalog inspection |
| Constraints validated | PASS — catalog inspection |
| Indexes valid | PASS — catalog inspection |
| Three triggers present/enabled | PASS — catalog inspection |
| RLS enabled on both tables | PASS — catalog inspection |
| Eight authenticated policies present | PASS — catalog inspection |
| Authenticated CRUD grants present | PASS — catalog inspection |
| Actual CHECK constraint write behavior | NOT YET TESTED |
| D02 JSONB schema-version runtime behavior | OPEN |
| D03 timezone catalog parity | OPEN |
| D04 JSONB byte-size boundary | OPEN |
| Trigger / RLS / CAS end-to-end behavior | NOT YET TESTED |
| Cloud Adapter | BLOCKED |
| Production access or migration | NOT PERFORMED |
| PR / merge / deployment | NOT PERFORMED |

## 8. Next validation sequence

Proceed with isolated, controlled Development runtime validation, without implementing the Cloud Adapter:

1. **D02:** test the actual CHECK constraint against JSONB `1`, `1.0`, string, missing, null and other invalid schema-version values. Record exact outcomes and SQLSTATEs.
2. **D03:** compare representative browser timezone identifiers with `pg_catalog.pg_timezone_names`; document accepted aliases and any catalog mismatch. Do not silently canonicalize identifiers.
3. **D04:** test the actual JSONB text UTF-8 byte-size CHECK around the 65,536-byte boundary, including PostgreSQL's JSONB representation behavior.
4. Separately plan safe runtime tests for trigger version increments/immutability, RLS isolation, same-owner FK behavior and PostgREST compare-and-swap. Use controlled test identities/data and verify cleanup.

Do not implement the Cloud Adapter until the independent contract/SQL review and required runtime evidence gates are complete.

## 9. Final outcome

**C17: DEVELOPMENT MIGRATION EXECUTION SUCCESSFUL / POST-MIGRATION CATALOG VERIFICATION PASS / D01 EXPRESSION TEST PASS 30/30 / D02–D04 AND END-TO-END BEHAVIOR VALIDATION OPEN / CLOUD ADAPTER BLOCKED.**

Production remains untouched. No PR, merge, or deployment was performed.
