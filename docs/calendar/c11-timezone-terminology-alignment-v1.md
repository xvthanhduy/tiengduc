# SIERRA Calendar V1 — C11 Timezone Terminology Alignment & Validation Gate

**Status:** TERMINOLOGY ALIGNMENT COMPLETE — INDEPENDENT REVIEW / RUNTIME GATES OPEN  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Database access:** NOT USED  
**Migration execution:** NOT RUN  
**Browser runtime:** NOT RUN

## 1. Purpose

C11 addresses the bounded terminology mismatch identified in C10-SQL-02. The approved D03 policy accepts exact entries in PostgreSQL's `pg_timezone_names` catalog, including aliases. Calling the stored value an “IANA name” could imply a canonical-only IANA set, which is not the adopted policy.

C11 makes wording consistent without changing the accepted values, validation algorithm, schema shape, or database state.

## 2. Changes applied

### Cloud Data Contract
Path: `docs/calendar/cloud-data-contract-v1.md`

- The Calendar event DTO now describes `timezone` as a **PostgreSQL-supported timezone identifier**, rather than simply “IANA name”.
- The timezone display/edit policy now says the validated timezone identifier is preserved.
- The policy continues to accept exact PostgreSQL catalog entries, including aliases.
- Browser and PostgreSQL timezone catalog/tzdb differences remain an explicit write-validation boundary.

### Draft SQL migration
Path: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`

- The timezone validation exception now says “Unsupported PostgreSQL timezone identifier”, matching the catalog-membership check.
- No SQL constraint, trigger, table, policy, grant, or accepted timezone set was changed.

## 3. C10 findings disposition

| Finding | C11 disposition |
|---|---|
| C10-SQL-01 — exact trim/Unicode whitespace semantics | **OPEN**. C11 does not choose an unapproved character set. JavaScript and PostgreSQL must share an explicitly defined normalization set before adapter approval. |
| C10-SQL-02 — timezone terminology mismatch | **SOURCE WORDING ALIGNED**. Runtime timezone catalog and browser compatibility tests remain open. |
| C10-SQL-03 — PostgreSQL 15+ column-list FK compatibility | **OPEN**. Target PostgreSQL major version not verified. |
| C10-SQL-04 — CREATE TABLE IF NOT EXISTS is not a drift repair path | **OPEN / PRE-EXECUTION CHECK**. Existing target tables must be checked before any first migration execution. |
| C10-SQL-05 — RLS, grants, triggers, CAS runtime evidence | **OPEN**. No database validation performed. |
| D02 — numeric 1 vs 1.0 JSONB text behavior | **OPEN**. Requires actual target-version test. |
| D04 — JSONB UTF-8 boundary behavior | **OPEN**. Requires target-engine boundary tests. |

## 4. Explicitly not performed

- No change to whitespace normalization semantics.
- No change to `schema_version` constraint or JSONB size constraint.
- No PostgreSQL parser or runtime test.
- No Supabase connection or migration execution.
- No Development or Production database read/write.
- No Cloud Adapter implementation.
- No browser runtime QA; CAL-RT-001, CAL-RT-035 and CAL-RT-036 remain pending.
- No deployment, PR, merge, or change to `main`.

## 5. Next validation gates

1. Obtain an owner-approved exact whitespace set for D01, then implement the same behavior in adapter and SQL and test a shared corpus.
2. Confirm the target PostgreSQL major version; validate the migration and column-list FK on an approved safe Development target.
3. Test JSONB numeric extraction for `1` and `1.0`, and test the 65,536-byte boundary including non-ASCII and escaped content.
4. Run RLS isolation, effective privilege, trigger/version, and PostgREST CAS tests.
5. Run browser QA CAL-RT-001, CAL-RT-035, CAL-RT-036 against the updated branch and record browser evidence.

**C11 OUTCOME: TIMEZONE TERMINOLOGY ALIGNED WITH OWNER-APPROVED D03 POLICY / NO DATABASE OR RUNTIME CLAIMS / D01, D02 AND DATABASE VALIDATION GATES REMAIN OPEN.**