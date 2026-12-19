# SIERRA Calendar V1 — C7 Independent SQL Re-review

**Status:** STATIC RE-REVIEW COMPLETE — NOT APPROVED FOR DATABASE EXECUTION  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** C6 migration re-review against the C3 Cloud Data Contract and C5/C6 findings  
**Database / Supabase access:** NOT USED  
**Migration execution / SQL parser:** NOT RUN

## 1. Executive result

C7 independently re-read the current branch migration, C6 remediation record, C3 contract and C5 review. The four C5 remediations reported by C6 are present in the current SQL source. However, C7 found additional contract-alignment issues and confirms that two earlier areas remain unresolved or only partially addressed.

**Decision: NOT APPROVED for database execution or Cloud Adapter implementation.** This is a source-level review only; it is not evidence of PostgreSQL syntax/runtime correctness, effective privileges, RLS enforcement, trigger behavior or PostgREST concurrency behavior.

## 2. C5/C6 finding re-review

| Finding | C7 result | Evidence / limitation |
|---|---|---|
| C5-SQL-01 — immutable row ID and owner | **REMEDIATED IN SOURCE** | Shared UPDATE trigger rejects changes to `id` and `user_id` using `IS DISTINCT FROM`; negative tests on both tables remain required. |
| C5-SQL-02 — normalize table grants | **REMEDIATED IN SOURCE** | Both tables revoke all direct privileges from `PUBLIC`, `anon` and `authenticated`, then grant CRUD to `authenticated`. Effective inherited/default/owner privileges remain unverified. |
| C5-SQL-03 — blank target | **REMEDIATED IN SOURCE** | Non-null target requires trimmed length 1–80. SQL validates but does not normalize stored whitespace; adapter must trim or reject non-canonical values. |
| C5-SQL-04 — schema discriminator | **PARTIALLY REMEDIATED** | SQL requires JSON number equal to JSONB numeric 1. The contract says integer exactly 1; JSONB numeric equality may treat numerically equal representations such as 1.0 as equal. Confirm intended integer semantics and add a database/adapter test. |
| C5-SQL-05 — canonical timezone policy | **OPEN** | Trigger checks PostgreSQL timezone catalog membership, which the migration itself acknowledges can include aliases. Contract/adapter policy and representative tests are still absent. |
| C5-SQL-06 — cross-layer JSON byte semantics | **PARTIALLY ADDRESSED** | SQL limits UTF-8 bytes of JSONB text; adapter must measure canonical serialized JSON. These are not proven equivalent; boundary and non-ASCII tests plus a conservative policy remain required. |

## 3. Additional C7 findings

### C7-SQL-01 — Learning Plan source permits an empty value
**Severity: MEDIUM — contract mismatch**

The contract defines `source` as 1–80 characters. The SQL constraint is `char_length(source) between 1 and 80`, which rejects an empty string but accepts whitespace-only strings (for example, spaces have positive character length).

**Required action:** Decide whether the database should enforce `char_length(btrim(source)) between 1 and 80`, and ensure the adapter stores a normalized non-empty value. Add whitespace-only negative tests.

### C7-SQL-02 — “Trimmed” field requirements are not fully enforced by SQL
**Severity: MEDIUM — cross-layer invariant**

The contract describes `title` as trimmed and `target` as trimmed. Current SQL checks `char_length(btrim(...))` for non-empty/bounds, but does not rewrite the stored values. Thus values with leading/trailing whitespace can satisfy the constraints while remaining untrimmed in the database. The same distinction applies to the Learning Plan title and Calendar event title.

**Required action:** Make adapter normalization mandatory and test it. If canonical storage is intended to be a database invariant against all authenticated clients, add reviewed SQL enforcement (e.g. reject non-trimmed values); do not assume a CHECK using `btrim` normalizes the column.

### C7-SQL-03 — JSON schema_version integer semantics are not proven
**Severity: MEDIUM — contract precision**

The contract specifies an integer exactly equal to 1. The SQL CHECK confirms JSON type `number` and JSONB equality to `1`. It does not visibly distinguish an integer token from a numerically equivalent decimal representation. Whether that distinction matters must be made explicit and tested at both boundaries.

**Required action:** Define whether `1.0` is accepted. If “integer” is literal, enforce that property in the adapter and, if feasible, in SQL using a tested numeric-integrality check. Add cases for missing, string `"1"`, numeric `1`, decimal `1.0`, and other values.

## 4. Security and schema review

### 4.1 Trigger functions and privileges
- Both trigger functions use `SET search_path = ''` and do not declare `SECURITY DEFINER`; this is a sound hardening baseline.
- Function EXECUTE privileges are revoked from `PUBLIC`, `anon` and `authenticated`.
- Static review cannot establish the migration executor/owner role, trigger creation privileges, or actual runtime behavior after revocation. Verify trigger execution under the target Supabase roles in Development before approval.
- Built-in function resolution, trigger ordering and privilege behavior have not been exercised on the target engine.

### 4.2 RLS and table privileges
- RLS is enabled on both tables.
- SELECT/INSERT/UPDATE/DELETE policies are scoped to `authenticated` and `auth.uid() = user_id`; UPDATE has both `USING` and `WITH CHECK`.
- Table revokes and minimum CRUD grants are present.
- These are source observations, not proof of effective privileges or tenant isolation. Anonymous, Member A and Member B tests remain mandatory.

### 4.3 Composite foreign key and PostgreSQL compatibility
- The composite same-owner FK is structurally consistent with the contract.
- Column-specific `ON DELETE SET NULL (learning_plan_id)` is a PostgreSQL 15 feature; the actual Supabase PostgreSQL major version has not been checked. Compatibility remains **NOT VERIFIED**.
- Do not apply this draft until the target engine version is confirmed.

### 4.4 Version and compare-and-swap
- INSERT forces version 1; UPDATE assigns `OLD.version + 1`.
- The trigger does **not** implement compare-and-swap by itself. The adapter must filter update/delete by both ID and prior version and prove zero-row detection and returned-row behavior using the actual PostgREST client.
- No concurrency test has been run.

### 4.5 Migration repeatability
- `CREATE TABLE IF NOT EXISTS` does not reconcile a partially existing or drifted table. Before any first application, verify both target tables are absent, or prepare a separately reviewed forward migration.
- No catalog inspection has been performed.

## 5. C7 acceptance status

| Gate | Result |
|---|---|
| Four C5 remediations present in source | **CONFIRMED — STATIC ONLY** |
| Canonical timezone policy | **OPEN** |
| JSON canonical-size parity | **PARTIAL / OPEN** |
| Non-empty Learning Plan source | **OPEN** |
| Trimmed-value storage invariant | **OPEN — adapter/SQL decision** |
| Integer-only schema_version semantics | **OPEN — policy/test required** |
| Trigger execution under target roles | **NOT VERIFIED** |
| Effective table privileges | **NOT VERIFIED** |
| Anonymous / two-member RLS isolation | **NOT RUN** |
| Target PostgreSQL version and column-list FK support | **NOT VERIFIED** |
| SQL parse and PostgreSQL execution | **NOT RUN** |
| PostgREST CAS and concurrent update/delete | **NOT RUN** |
| Production database unchanged | **No access performed in C7** |
| Browser Dock QA | **Still pending; C7 did not test browser UI** |

## 6. Source identity and review basis

Files re-fetched from `feature/sierra-calendar-cloud-v1` before review:

- Migration: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
  - Blob SHA: `f6e9d5996b619e46ded2db5f463bf28153e9b7d6`
- C6 remediation record: `docs/calendar/c6-sql-findings-remediation-v1.md`
  - Blob SHA: `4f93ed8e49a7a1aebff127f1ede1f4068a820f03`
- C3 contract: `docs/calendar/cloud-data-contract-v1.md`
  - Blob SHA: `b87b04be966c1813b284c5da95ebb02d7c0af268`
- C5 review: `docs/calendar/c5-independent-sql-review-and-dock-fix-v1.md`
  - Blob SHA: `c37e70cdc0ff2d6e4a94a4f2c654d7ad835e95f2`

## 7. Controlled next steps

1. Resolve the three C7 contract-alignment items: source whitespace, trimmed-value canonicalization, and integer-only `schema_version` semantics.
2. Make an explicit timezone identifier policy decision; do not infer canonicality from PostgreSQL catalog membership.
3. Define canonical JSON byte measurement and a tested boundary policy across JavaScript and JSONB.
4. Only after those source decisions, perform a narrowly scoped SQL revision and another independent review.
5. Separately establish an explicitly approved safe Development validation path, verify target PostgreSQL version, and obtain runtime evidence for SQL, privileges, RLS, triggers and PostgREST CAS.

**C7 outcome: FOUR C5 FIXES CONFIRMED IN SOURCE / TWO C5 FINDINGS STILL OPEN OR PARTIAL / THREE ADDITIONAL CONTRACT-ALIGNMENT FINDINGS / NOT APPROVED FOR DATABASE EXECUTION.**

No SQL, JavaScript, contract, database, `main`, PR, merge or deployment changes were made by this C7 review.