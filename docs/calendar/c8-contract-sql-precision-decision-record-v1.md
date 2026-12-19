# SIERRA Calendar V1 — C8 Contract & SQL Precision Decision Record

**Status:** OWNER APPROVED — C9 IMPLEMENTATION AUTHORIZED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Resolve C7 precision questions before changing the C3 contract or SQL draft  
**Database / Supabase access:** NOT USED  
**SQL / JavaScript changes:** NOT MADE

## 1. Executive result

C8 reviewed the exact C7 findings against the current C3 Cloud Data Contract and C6 SQL draft. The technical consequences are now stated as explicit decision proposals. Four decisions affect externally observable data acceptance or cross-layer invariants and should not be silently selected by an implementation pass.

**C8 does not approve or apply any policy on the owner's behalf.** The migration remains unchanged and unapplied. Cloud Adapter implementation remains blocked.

## 2. Decision proposals

### C8-D01 — Canonical text storage
**Affected fields:** `learning_plans.title`, `learning_plans.source`, `learning_plans.target`, `calendar_events.title`.

**Proposed rule:**
- Adapter trims leading/trailing whitespace before validation and write.
- Database rejects non-canonical values where a trimmed form differs from the stored value.
- Non-null `source` and `target` must have 1–80 characters after trimming; null target remains allowed.
- Titles must have 1–180 characters after trimming and be stored in trimmed form.

**Reason:** A CHECK based on `btrim(value)` can enforce non-empty/bounds but does not transform the stored value. Adapter-only normalization is easier to implement but does not protect against other authenticated clients writing directly.

**Owner decision:** APPROVED — canonical trimmed storage is a database invariant and adapter normalization is mandatory.

### C8-D02 — `schema_version` numeric semantics
**Proposed rule:** Accept JSON numeric integer 1 only; reject missing, null, string `"1"`, decimal `1.0`, negative, and other numbers.

**Reason:** The contract says “integer exactly 1”. JSONB equality to numeric 1 may treat numerically equal decimal notation as equal. The adapter can enforce integer semantics, but SQL should independently enforce the same invariant if practical.

**Owner decision:** APPROVED — decimal notation `1.0` is rejected.

### C8-D03 — Timezone identifier policy
Two defensible options exist:

**Option A — PostgreSQL-supported identifiers (lower maintenance):**
- Accept any exact name present in `pg_catalog.pg_timezone_names`.
- Explicitly allow recognized aliases.
- Describe the stored field as a PostgreSQL-supported timezone identifier, not a canonical-only IANA identifier.
- Validate browser-provided names against the same supported set where feasible.

**Option B — Canonical IANA identifiers only (stricter):**
- Maintain a versioned canonical allow-list sourced from an authoritative IANA tzdb distribution.
- Reject aliases and names not in that exact allow-list.
- Define update cadence and behavior when browser and database tzdb versions differ.
- PostgreSQL catalog membership alone is insufficient to implement this policy.

**Recommendation:** Option A for V1 unless canonical-only storage is a product requirement. It avoids inventing alias heuristics or shipping a second independently maintained timezone database. The UI may still capture normal IANA identifiers from the browser; the policy simply does not claim to reject every alias.

**Owner decision:** APPROVED — Option A. V1 accepts exact PostgreSQL timezone catalog entries, including recognized aliases; do not claim canonical-only IANA validation.

### C8-D04 — JSON size authority
**Current state:** Contract describes a 65,536-byte canonical serialized JSON limit; SQL measures UTF-8 bytes of PostgreSQL JSONB text. Those representations are not guaranteed identical.

**Proposed rule for V1:**
- Treat the database's JSONB text UTF-8 byte count as the authoritative persisted-payload limit: at most 65,536 bytes.
- Adapter performs deterministic canonical serialization and UTF-8 byte measurement before sending, but must not claim that this alone proves the JSONB representation will fit.
- If the database rejects the row at the size boundary, show a validation error; do not retry with altered/truncated content.
- Add a Development integration test corpus covering near-limit values, non-ASCII, quotes, backslashes, control characters, arrays and nested objects.
- If the product requires a deterministic client-side guarantee with no database rejection at the boundary, use a separately reviewed server-side validation path or a conservative measured margin derived from the actual test corpus. Do not invent an arbitrary margin now.

**Reason:** Exact parity cannot be assumed between JavaScript canonical JSON and PostgreSQL JSONB output. A true cross-layer guarantee requires tests against the target PostgreSQL version.

**Owner decision:** APPROVED — PostgreSQL JSONB text UTF-8 byte limit is authoritative; adapter canonical serialization is preflight only and does not guarantee exact byte parity.

## 3. C7 finding disposition proposal

| C7 finding | Proposed resolution | State |
|---|---|---|
| C7-SQL-01 — whitespace-only source | Trim in adapter; reject empty/whitespace-only source in SQL | APPROVED — C9 implementation |
| C7-SQL-02 — trimmed-value invariant | Enforce canonical trimmed storage in SQL and adapter | Pending D01 |
| C7-SQL-03 — integer schema version | Reject decimal 1.0 as non-integer | APPROVED — C9 implementation |
| C5-SQL-05 — timezone aliases | Select Option A or B; revise terminology and enforcement accordingly | APPROVED — C9 implementation |
| C5-SQL-06 — JSON byte semantics | DB JSONB UTF-8 byte count authoritative, adapter preflight, tested boundary corpus | APPROVED — C9 implementation |

## 4. What must not happen yet

After D01–D04 approval, C9 may make the following bounded source changes. The following remain prohibited:
- Do not modify the migration to encode an unapproved policy.
- Do not revise the normative C3 contract as if a proposal were already approved.
- Do not implement the Cloud Adapter.
- Do not run or apply the migration.
- Do not access Production or Development databases.
- Do not claim timezone canonicality, exact JSON byte parity, SQL validity, or runtime security validation.

## 5. Source identity

The following current-branch files were re-fetched before this decision analysis:

- C7 review: `docs/calendar/c7-independent-sql-re-review-v1.md`
  - Blob SHA: `948c629c5a54cf2057167af2b2208e56d5675071`
- C3 contract: `docs/calendar/cloud-data-contract-v1.md`
  - Blob SHA: `b87b04be966c1813b284c5da95ebb02d7c0af268`
- Draft migration: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
  - Blob SHA: `f6e9d5996b619e46ded2db5f463bf28153e9b7d6`

## 6. C8 outcome

**C8 DECISIONS APPROVED / C9 CONTRACT AND SQL SOURCE ALIGNMENT APPLIED / INDEPENDENT REVIEW AND DATABASE VALIDATION PENDING.**

C9 applied only the approved contract and SQL precision changes on the feature branch. Next gate: independent review of the diff; do not apply the migration or begin Cloud Adapter work yet.