# SIERRA Calendar V1 — C5 Independent SQL Review & Dock Access Fix

**Status:** STATIC REVIEW COMPLETE WITH REMEDIATION FINDINGS — NOT DATABASE-VALIDATED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Review scope:** C4 draft SQL, C3 Cloud Data Contract, Floating Dock → Calendar access path  
**Database execution:** NOT RUN  
**Browser runtime QA:** NOT RUN

## 1. Executive result

C5 reviewed the current migration against the C3 contract and PostgreSQL/Supabase security semantics. The review confirms several sound design choices, but does **not** approve the migration for execution yet. Six findings require a focused SQL remediation/review pass, and runtime PostgreSQL/PostgREST evidence remains outstanding.

Separately, the Calendar Dock access path was hardened in the feature branch. The Calendar button now uses capture-phase delegated click handling, and the Dock no longer schedules collapse while the pointer is entering one of its absolutely positioned child tools. A new browser regression case was added. This source fix is **not yet browser-runtime verified**.

## 2. Independent SQL review — positive observations

| Area | Review result | Basis |
|---|---|---|
| RLS ownership | Structurally sound | Policies target `authenticated` and use `auth.uid() = user_id`; UPDATE has both `USING` and `WITH CHECK` |
| RLS vs table privileges | Correctly treated as separate controls | Explicit table grants/revokes coexist with RLS |
| Foreign-key ownership | Correct composite ownership shape | `(learning_plan_id,user_id)` references unique `(id,user_id)` |
| Partial FK nulling | Syntax is supported by PostgreSQL 15 documentation | Column-list `ON DELETE SET NULL (learning_plan_id)` is documented for PostgreSQL 15 |
| Version trigger | Monotonic on ordinary UPDATE | Uses `OLD.version + 1`; INSERT forces 1 |
| Audit timestamps | Server-managed | INSERT/UPDATE trigger overwrites client timestamps |
| Trigger function hardening | Good baseline | Empty `search_path`, schema-qualified timezone catalog reference, no `SECURITY DEFINER` |
| All-day V1 boundary | Enforced | CHECK requires `all_day = false` |

References consulted:
- PostgreSQL 15 CREATE TABLE: https://www.postgresql.org/docs/15/sql-createtable.html
- PostgreSQL 15 Privileges: https://www.postgresql.org/docs/15/ddl-priv.html
- PostgreSQL 15 Row Security: https://www.postgresql.org/docs/15/ddl-rowsecurity.html
- PostgreSQL Trigger Behavior: https://www.postgresql.org/docs/current/trigger-definition.html
- Supabase RLS/security guidance: https://supabase.com/docs/guides/database/postgres/row-level-security

The PostgreSQL 15 documentation establishes that the column-list form of `ON DELETE SET NULL` is valid on PostgreSQL 15. The actual Supabase project's engine version was not queried, so compatibility with the target remains unverified.

## 3. Findings requiring remediation

### C5-SQL-01 — Cloud row IDs are not immutable
**Severity: HIGH**

The contract describes Cloud IDs as immutable, but the shared version trigger does not reject changes to `NEW.id`. A user with UPDATE access can change an event ID while retaining ownership. Learning Plan ID changes may be blocked by the composite FK when linked, but unreferenced plans and event IDs remain mutable.

**Required remediation:** In the UPDATE branch, reject changes to `id` and `user_id` (for example, compare each with `OLD` using `IS DISTINCT FROM` and raise a stable integrity error). Keep server-owned `created_at` and `version` handling. Add negative tests for both tables.

### C5-SQL-02 — Existing authenticated grants are not normalized to minimum CRUD
**Severity: MEDIUM**

The migration revokes from `PUBLIC` and `anon`, then grants CRUD to `authenticated`, but it does not first revoke all table privileges from `authenticated`. On a pre-existing/partially created table, an older direct grant such as TRUNCATE, REFERENCES or TRIGGER could survive. This intersects with the already documented non-repeatable `CREATE TABLE IF NOT EXISTS` limitation.

**Required remediation:** Before the four CRUD grants, explicitly `REVOKE ALL ON TABLE ... FROM authenticated` for both tables. This does not remove owner privileges. Continue to verify effective grants in the target database.

### C5-SQL-03 — Non-null Learning Plan target can be empty after trimming
**Severity: MEDIUM**

The current check permits a non-null value consisting only of whitespace because it tests only `char_length(btrim(target)) <= 80`. The contract describes a trimmed string or null.

**Required remediation:** Require `target IS NULL OR char_length(btrim(target)) BETWEEN 1 AND 80`. Normalize empty source values to NULL in the adapter.

### C5-SQL-04 — Database does not enforce the plan schema version discriminator
**Severity: MEDIUM**

The contract requires `plan_data.schema_version = 1`, but SQL currently checks only that `plan_data` is an object and within the byte bound. The full nested schema can remain application-enforced, but the top-level version discriminator is inexpensive to enforce in SQL.

**Required remediation:** Add a CHECK requiring the `schema_version` key and JSON numeric value exactly 1. Preserve full shape, depth, and nested bounds validation in the adapter.

### C5-SQL-05 — Timezone catalog membership is weaker than canonical IANA validation
**Severity: MEDIUM**

The trigger accepts any matching entry in PostgreSQL's timezone catalog. Catalog membership alone does not establish that a value is in the application's intended canonical IANA allow-list; aliases may be accepted.

**Required remediation:** Define the exact supported identifier policy in the contract/adapter and test representative canonical names, aliases, invalid names and case variants. Do not claim canonical-only validation from the current trigger.

### C5-SQL-06 — JSON byte-size semantics are not fully defined across layers
**Severity: MEDIUM**

The SQL constraint measures `octet_length(plan_data::text)` on PostgreSQL's JSONB textual representation. The browser naturally measures a serialized JavaScript representation. These representations need not be byte-for-byte identical.

**Required remediation:** Define the authoritative size metric. Prefer an explicit adapter canonicalization/UTF-8 byte calculation and retain the DB bound as a defensive storage limit; test boundary payloads against the actual JSONB representation. Document any conservative rejection margin if exact parity is not practical.

## 4. Concurrency and runtime gates still open

- The trigger increments version but does not itself implement compare-and-swap. The adapter must filter UPDATE/DELETE by both row ID and prior version and prove zero-row detection through PostgREST.
- No two-client concurrent update/delete test has been run.
- No RLS two-user/anonymous test has been run.
- No effective privilege inspection has been run.
- No SQL parser or target PostgreSQL execution has been run.
- The migration's `CREATE TABLE IF NOT EXISTS` structure is not a repair/upgrade path for a partially existing schema. Confirm both tables are absent before any first application, or prepare a separate reviewed forward migration.
- Confirm the actual Supabase PostgreSQL version before relying on PostgreSQL 15 column-list `ON DELETE SET NULL` syntax.

## 5. Floating Dock → Calendar access fix

### Source changes

1. `assets/js/sierra-calendar-v1.js`
   - Replaced the button's direct click listener with a document-level capture-phase delegated listener.
   - Resolves clicks from the button, SVG icon or SVG child through `closest("#personalCalendarToggle")`.
   - Opens/closes the Calendar panel, updates `aria-expanded`, and closes the Dock after activation.

2. `index.html`
   - Dock pointer-leave handling now checks whether the pointer is moving into a descendant control.
   - Entering an absolutely positioned Dock child cancels the pending auto-close timer, preventing the menu from collapsing while the user moves toward an extended tool.

3. `docs/calendar/runtime-qa-v1.md`
   - Added CAL-RT-035 to test pointer travel from the main Dock button to the Calendar tool, panel opening, and accessibility state.

### Static source checks

| Check | Result |
|---|---|
| Exactly one Calendar toggle and panel in wrapper | PASS — static source check |
| Calendar script loaded with `defer` | PASS — static source check |
| Capture-phase delegated Calendar click handler | PASS — static source check |
| Dock close invoked after Calendar activation | PASS — static source check |
| Pointer-leave descendant guard | PASS — static source check |
| Pointer entering extended Dock tools cancels close timer | PASS — static source check |
| Old direct Calendar click listener removed | PASS — static source check |

These checks confirm source structure only. CAL-RT-001 and CAL-RT-035 remain pending until the website is opened in a real browser and the interaction is observed.

## 6. Files and evidence

- `index.html` SHA: `e6b9629af9fcb3f5214a55b921cb0bc5ee8f845b`
- `assets/js/sierra-calendar-v1.js` SHA: `1c2ff62ab70ff8c5e206bb67cc8c100cc239ae98`
- `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` SHA: `ad8e8bd44b3c1c43b094a5a88ace5eede369d4e9`
- `docs/calendar/runtime-qa-v1.md`: CAL-RT-035 added; pending execution
- Migration remains draft and unapplied.
- No Supabase project/database was accessed or modified.
- No Node test or browser runtime QA was run.
- `main`, PR, merge and deployment remain untouched.

**C5 outcome: STATIC REVIEW COMPLETE WITH FINDINGS / NOT APPROVED FOR DATABASE EXECUTION.**  
**Dock fix outcome: SOURCE PATCH COMPLETE / BROWSER VERIFICATION PENDING.**

Next controlled step: C6 — remediate C5-SQL-01 through C5-SQL-06 in the draft migration only, then perform a second independent static review. Keep the migration unapplied until the target PostgreSQL version and safe Development validation path are explicitly established.
