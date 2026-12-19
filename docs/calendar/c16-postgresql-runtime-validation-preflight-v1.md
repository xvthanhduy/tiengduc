# SIERRA Calendar V1 — C16 PostgreSQL Runtime Validation Preflight

**Status:** STATIC PREFLIGHT COMPLETE — DATABASE EXECUTION BLOCKED PENDING OWNER AUTHORIZATION AND DEVELOPMENT TARGET  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Review the D01 SQL expression and define safe PostgreSQL runtime validation prerequisites.  
**Supabase / PostgreSQL connection:** NOT USED  
**SQL execution:** NOT RUN  
**Migration application:** NOT RUN  
**Production:** MUST NOT BE USED  
**Cloud Adapter:** BLOCKED

## 1. Inputs reviewed

- `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
- `tests/calendar/d01-whitespace-cases.json`
- `docs/calendar/cloud-data-contract-v1.md`
- `docs/calendar/c15-test-extractor-repair-and-postgres-validation-preparation-v1.md`

The migration defines four D01 CHECK constraints:
- `learning_plans.title`
- `learning_plans.source`
- `learning_plans.target` when non-null
- `calendar_events.title`

Each compares the stored value with `btrim(value, U&'<25-code-point-set>')`, alongside its existing length/non-empty rule.

## 2. Static preflight findings

### C16-01 — D01 SQL coverage

**Result: PASS — static source review only.**

All four intended text fields contain the same explicit 25-code-point Unicode escape literal. The constraint compares the original value to the trimmed result; it rejects non-canonical direct writes rather than silently rewriting them.

### C16-02 — Migration compatibility gate

**Result: BLOCKED — target engine version unknown.**

The migration uses column-specific `ON DELETE SET NULL (learning_plan_id)` on a composite foreign key. This syntax requires PostgreSQL 15 or later. The actual Supabase Development PostgreSQL major version has not been established. The target version must be read from the exact Development database before any migration or constraint test.

### C16-03 — Schema state and idempotency

**Result: BLOCKED — target schema state unknown.**

The migration uses `CREATE TABLE IF NOT EXISTS`. That does not reconcile an existing table whose columns or constraints differ from this draft. Before applying anything, inspect whether either target table already exists and compare its full schema, constraints, indexes, triggers, RLS policies and grants against the migration. Do not treat a successful no-op table creation as proof of migration correctness.

### C16-04 — Scope boundary

**Result: PASS — no database access performed.**

No Supabase connection, database query, SQL parser, migration, or schema change was performed. No Production resource was accessed.

## 3. Required runtime validation sequence

This sequence is intentionally gated. It must not begin until the owner explicitly approves the exact Development target.

1. Identify the Supabase project and explicitly confirm that it is the Development environment, not Production.
2. Connect with read-only permissions first and record `version()`, `server_version_num`, database identity, and current schema state.
3. Confirm PostgreSQL 15+ before attempting to parse the migration because of the column-specific foreign-key action.
4. Inspect the four existing target constraints and all relevant table metadata. If tables already exist, stop and perform a drift comparison; do not run the draft migration blindly.
5. Run a transaction-scoped expression test for all 30 corpus cases against the exact D01 `btrim` expression. Confirm edge removal, internal preservation, and U+0085/U+180E exclusion.
6. Test the four actual CHECK constraints against canonical and non-canonical values in a disposable Development database or isolated scratch schema whose definitions have been reviewed.
7. Test whitespace-only values against the combined canonical and length checks.
8. Capture exact SQL, server version, inputs, outputs, SQLSTATEs and rollback/cleanup evidence.
9. Verify the transaction rolled back and no persistent objects or rows remain.

A transaction test on a temporary expression fixture alone is not sufficient evidence that the migration applies or that all four actual table constraints behave correctly.

## 4. Stop conditions

Stop without applying SQL if:
- the environment cannot be positively identified as Development;
- the server is below PostgreSQL 15;
- the schema already contains conflicting objects or drift;
- the available role cannot guarantee a disposable/rollback-safe test;
- the test requires changing Production or persistent shared data;
- the target's backup/restore and cleanup guarantees are unclear.

No credentials, service-role key, database password, or connection string should be pasted into chat. Use the approved secure connection mechanism and least-privilege access.

## 5. Gate matrix

| Gate | Status |
|---|---|
| D01 contract and owner decision | APPROVED |
| Four SQL expressions | PASS — static review |
| Shared 30-case corpus | AVAILABLE |
| PostgreSQL minimum version | REQUIREMENT IDENTIFIED: 15+ |
| Actual Development server version | UNKNOWN |
| Development project identity | NOT PROVIDED / NOT VERIFIED |
| Existing schema drift | NOT INSPECTED |
| PostgreSQL expression runtime parity | NOT RUN |
| Actual CHECK constraint behavior | NOT RUN |
| Migration application | NOT RUN |
| Cloud Adapter | BLOCKED |

## 6. Owner authorization required

To proceed with C16 runtime validation, the owner must explicitly authorize database access and identify the exact Supabase Development project/environment. The approval must cover read-only version/schema inspection and, separately, any transaction-scoped test that creates temporary or disposable test objects. No Production access or migration application is included in this request.

**C16 OUTCOME: STATIC PREFLIGHT COMPLETE / POSTGRESQL 15+ REQUIREMENT IDENTIFIED / RUNTIME VALIDATION BLOCKED UNTIL DEVELOPMENT TARGET AND EXPLICIT AUTHORIZATION ARE PROVIDED.**
