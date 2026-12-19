# SIERRA Calendar V1 — C10 Independent Review & Floating Dock Calendar Re-investigation

**Status:** C10 STATIC REVIEW COMPLETE — DATABASE EXECUTION NOT APPROVED  
**Dock source mitigation:** APPLIED — BROWSER RUNTIME CONFIRMATION PENDING  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Database / Supabase access:** NOT USED  
**SQL parser / PostgreSQL execution:** NOT RUN

## 1. Executive result

C10 independently reviewed the C9 contract and SQL draft. The four approved policy decisions are reflected in the source, but important runtime and precision questions remain. C10 therefore does **not** approve applying the migration or starting Cloud Adapter implementation.

Separately, the user reported that the Floating Dock's “Lịch cá nhân của tôi” button remained unclickable. A source-level investigation found a plausible interaction defect in the vertical pointer path and applied a targeted CSS hit-area mitigation. This is not yet a browser-verified fix.

## 2. C9 policy review

| Policy | C10 result | Notes |
|---|---|---|
| D01 — canonical trimmed text | **PARTIAL / NEEDS DEFINITION** | SQL `btrim(text)` with default trim character handles ordinary spaces, not every Unicode whitespace code point. JavaScript `String.prototype.trim()` has a broader whitespace set. Contract must define the exact normalization set and decide whether direct SQL clients must be blocked for all Unicode whitespace. |
| D02 — integer `schema_version` exactly 1 | **SOURCE INTENT PRESENT / RUNTIME NOT VERIFIED** | SQL checks JSON type `number` and `plan_data ->> 'schema_version' = '1'`. Whether JSONB text extraction preserves the distinction between input tokens `1` and `1.0` must be tested on the actual target PostgreSQL version. Static source inspection is not sufficient to close this requirement. |
| D03 — PostgreSQL timezone catalog incl. aliases | **SQL POLICY PRESENT / CONTRACT TERMINOLOGY MISMATCH** | SQL accepts exact entries in `pg_catalog.pg_timezone_names`, including aliases. Contract still labels the field “IANA name” and later refers to preserving the IANA name. Rename the normative concept to “PostgreSQL-supported timezone identifier” or explicitly distinguish browser-originated IANA values from the broader stored identifier set. |
| D04 — JSONB text UTF-8 limit authoritative | **DOCUMENTED / RUNTIME NOT VERIFIED** | Contract and SQL identify PostgreSQL JSONB text UTF-8 bytes as final persisted limit. JavaScript canonical JSON byte count is only preflight. Boundary behavior, non-ASCII, escaping and near-limit values remain untested against the target engine. |

## 3. Additional schema/security review

### C10-SQL-01 — Trim semantics are not a fully specified cross-layer invariant
**Severity: MEDIUM**

The current SQL checks equality with `btrim(column)`, which rejects leading/trailing ordinary spaces. The contract describes trimming more generally and the adapter is expected to normalize its input. Without an explicit shared whitespace definition, the adapter and database can disagree on tabs, line breaks, non-breaking spaces and other Unicode whitespace.

**Required before adapter approval:** Define the canonical trim algorithm and test the same corpus in JavaScript and PostgreSQL. If all direct authenticated SQL writes must obey the invariant, add a tested database-side rule for the agreed character set.

### C10-SQL-02 — Timezone field terminology does not match the accepted identifier set
**Severity: MEDIUM**

The database accepts all exact timezone catalog names, including aliases, while the Contract still uses “IANA name” as the field type. This could mislead downstream consumers into assuming aliases are rejected or canonicalized.

**Required before adapter approval:** Align the contract wording and DTO documentation. Do not silently canonicalize aliases unless a deterministic mapping and version policy are separately approved.

### C10-SQL-03 — PostgreSQL version and column-list FK remain unverified
**Severity: HIGH — execution gate**

The migration uses column-specific `ON DELETE SET NULL (learning_plan_id)`, identified in prior review as requiring PostgreSQL 15 or later. The actual Supabase database major version has not been verified.

**Required before execution:** Confirm the target engine version and validate the migration syntax on a matching safe Development database.

### C10-SQL-04 — Migration is not a drift-repair path
**Severity: MEDIUM**

`CREATE TABLE IF NOT EXISTS` will not reconcile an existing table whose columns, constraints or policies differ. Before first application, confirm both target tables are absent or design a separately reviewed forward migration.

### C10-SQL-05 — Runtime security and concurrency evidence absent
**Severity: HIGH — execution gate**

RLS policies, grants/revokes, trigger behavior, immutable owner checks, version increment, and PostgREST compare-and-swap remain source-only. No two-user isolation, anonymous denial, trigger role, effective privilege or concurrent mutation test has been executed.

## 4. C10 acceptance matrix

| Gate | Result |
|---|---|
| D01 policy represented in contract and SQL | **PARTIAL — whitespace definition incomplete** |
| D02 policy represented in SQL | **SOURCE ONLY — runtime distinction unverified** |
| D03 alias acceptance represented in SQL | **YES — contract wording mismatch remains** |
| D04 database-side JSONB byte cap represented | **YES — boundary runtime tests pending** |
| Target PostgreSQL major version | **NOT VERIFIED** |
| SQL parse / migration execution | **NOT RUN** |
| Effective grants and trigger runtime | **NOT RUN** |
| Anonymous and two-member RLS isolation | **NOT RUN** |
| PostgREST CAS/concurrency | **NOT RUN** |
| Production database unchanged | **No access performed** |
| Cloud Adapter implementation | **NOT STARTED** |

**C10 decision: NOT APPROVED for database execution or Cloud Adapter implementation.** The C9 draft is improved but must pass the listed source precision and safe-Development evidence gates first.

## 5. Floating Dock Calendar — root-cause investigation

### Observed source geometry and behavior

- The Calendar button is a child of `#floatingDock`, but is positioned at `bottom: 354px`.
- The Dock root itself is only 60px tall.
- The previous pointerleave handler scheduled auto-close after 650ms.
- The previous fix cancelled that timer only when the pointer reached an actual child tool.
- There is therefore a long empty vertical travel gap between the main Dock icon and Calendar. A slower pointer movement can allow the close timer to fire before the pointer reaches the Calendar button.
- The delegated Calendar click handler is already registered in capture phase, and the Calendar button is a real `type="button"`. Static inspection did not find a missing click target or duplicate Calendar ID.

This is a plausible root cause supported by source geometry and event logic, not a reproduction captured from a live browser session.

### Source mitigation applied

In `index.html`, an invisible `#floatingDock::after` hover corridor was added:
- width: 60px
- height: 414px, covering the main icon-to-Calendar vertical travel path
- opacity: 0
- pointer-events: auto
- z-index: 1

The existing Dock child tools use z-index 2 and the main toggle z-index 5, so the corridor is intended to preserve parent hover without covering the controls.

The runtime QA protocol now includes **CAL-RT-036 — Calendar Dock slow pointer traversal**, in addition to CAL-RT-035.

### Dock verification status

Static source checks confirmed:
- invisible corridor CSS exists;
- corridor height covers the 354px Calendar offset plus the 52px tool height;
- Calendar control is a native button;
- prior pointerleave timer guard remains;
- CAL-RT-036 exists.

**Browser test status: NOT RUN.** Do not yet tell the user the Dock button is fixed. The page may also require a hard refresh after the updated branch is deployed; no deployment was performed by this task.

## 6. Files changed during this task

1. `index.html`
   - Blob SHA: `50e4ba51a9e4e4e892dedb89d8fe1014cc9585df`
   - Added invisible hover corridor for the tall Dock stack.
2. `docs/calendar/runtime-qa-v1.md`
   - Blob SHA: `c0f39edd181b5728d470214c766dfc6f8782449c`
   - Added CAL-RT-036 slow pointer traversal test.

Files reviewed:
- C9 report: `docs/calendar/c9-approved-contract-sql-precision-alignment-v1.md` — `2cf0cd7fb0e0005f432c7177b5c8f19a28d3e38b`
- Cloud Contract: `docs/calendar/cloud-data-contract-v1.md` — `db6aa04ec0d0225de0563bdec12f4592d7fc7b39`
- SQL draft: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` — `1e09820298b7dbc7eba5b089dfa5065272be73f6`

## 7. Next controlled steps

1. Run CAL-RT-001, CAL-RT-035 and CAL-RT-036 in a real browser against the updated branch; record browser/version, viewport, exact result and any console errors.
2. If the Calendar control is still not clickable, capture computed styles and `document.elementFromPoint()` at the Calendar button center to identify the actual hit-test obstruction.
3. Resolve C10-SQL-01 by defining one whitespace normalization set for JS and SQL.
4. Resolve C10-SQL-02 by aligning timezone terminology in the Contract.
5. Obtain approved safe-Development validation, confirm PostgreSQL version, and run the SQL/RLS/trigger/PostgREST test matrix.
6. Only after those gates, perform another independent review. Keep the migration unapplied until separately authorized.

**C10 OUTCOME: FOUR C8 POLICIES RE-REVIEWED / THREE PRECISION AND RUNTIME GATES REMAIN / DATABASE EXECUTION NOT APPROVED / DOCK HOVER-CORRIDOR SOURCE MITIGATION APPLIED / BROWSER RUNTIME QA PENDING.**