# SIERRA Calendar — C39 Forward SQL Design (Draft)

**Status:** DESIGN DRAFT — NOT INDEPENDENTLY REVIEWED; NOT AUTHORIZED FOR APPLICATION  
**Date:** 2026-12-21  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Design-only specification for a separate forward migration enforcing INSERT-only timezone catalog membership and byte-exact timezone immutability on `public.calendar_events`.  
**Out of scope:** SQL migration file creation, SQL execution, Supabase/database access, schema changes, runtime tests, app/Adapter work, Production, PR, merge, deployment, Gate A/B evidence collection.

## 1. Purpose and governing contract

The current canonical contract, §13.2 and §13.5, requires:

1. On INSERT, `calendar_events.timezone` must be a member of the target PostgreSQL environment's `pg_catalog.pg_timezone_names` catalog.
2. On UPDATE, if the new timezone bytes are identical to the old timezone bytes, catalog membership validation is skipped. This preserves existing rows if a later PostgreSQL/tzdata catalog no longer lists the stored identifier.
3. Any byte-level timezone change on UPDATE is rejected, including direct authenticated API writes.
4. An INSERT with an unsupported identifier raises SQLSTATE `22023`, allowing the approved fallback-picker flow.
5. An UPDATE attempting to change timezone raises a stable SQLSTATE distinct from `22023` and a distinct stable message. The client must treat it as an invariant failure, not as a fallback-picker retry.
6. Rejected writes must leave the row and its server-managed `version` unchanged.

This document is a design proposal only. It does not approve a migration, select a final error code, or authorize Development application.

## 2. Verified source baseline

The branch was verified at `37fa7e35225e552c0ff8019c2decbba16a3cdce6` before this document was prepared.

| Artifact | Path | Blob |
|---|---|---|
| Initial Calendar migration (already applied; immutable history) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 correction (already applied; immutable history) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `56899aa5f40c32a6c97cac975065d2b73eecded9` |

The initial migration currently creates:

- `public.calendar_events` with non-null `timezone text`.
- `public.set_sierra_calendar_version()`, attached as `calendar_events_set_version` for BEFORE INSERT OR UPDATE.
- `public.validate_sierra_calendar_event_timezone()`, attached as `calendar_events_validate_timezone` for BEFORE INSERT OR UPDATE.
- The current validator checks `pg_catalog.pg_timezone_names` on both INSERT and UPDATE.
- PostgreSQL fires same-kind BEFORE triggers alphabetically by trigger name. On the current names, `calendar_events_set_version` sorts before `calendar_events_validate_timezone`.

D02 changes only the learning-plan schema-version constraint and is unrelated to this timezone migration. Neither applied migration may be edited or replayed.

**Baseline limitation:** these are source-file observations, not a fresh live Development catalog inspection. Before migration finalization, obtain an approved, read-only Development schema/trigger/function/RLS/privilege snapshot and reconcile it against the migration history. No such live inspection was performed for C39.

## 3. Proposed database behavior

### 3.1 INSERT

For every new `calendar_events` row:

1. Require a non-null timezone through the existing column constraint.
2. Check exact identifier membership using `pg_catalog.pg_timezone_names`.
3. If no exact match exists, raise SQLSTATE `22023` with the existing stable message:
   `Unsupported PostgreSQL timezone identifier`.
4. Do not silently canonicalize, alias, replace or substitute the identifier.
5. If accepted, preserve the supplied identifier verbatim.

The lookup is against the actual target database environment. It is not a claim that browser and PostgreSQL timezone catalogs are identical.

### 3.2 UPDATE

For every update to an existing event:

1. Compare the UTF-8 byte representation of `NEW.timezone` and `OLD.timezone`, not a normalized, trimmed, case-folded, alias-resolved or timezone-canonicalized form.
2. If the byte sequences are identical, permit the update and do not query `pg_timezone_names` for this row.
3. If the byte sequences differ, reject the update with a stable immutability SQLSTATE distinct from `22023` and a distinct stable message.
4. Do not silently restore OLD.timezone and continue. Rejection must be explicit and observable.
5. The guard applies to every UPDATE, including direct authenticated PostgREST/API writes, not merely Adapter-generated requests.

**Candidate comparison expression for SQL review:** compare `pg_catalog.convert_to(NEW.timezone, 'UTF8')` and `pg_catalog.convert_to(OLD.timezone, 'UTF8')` using bytea equality / `IS DISTINCT FROM`. This is a design candidate, not yet approved SQL. The SQL reviewer must confirm null behavior, encoding assumptions, operator semantics and exact implementation.

### 3.3 Error contract

| Condition | SQLSTATE | Message | Client interpretation |
|---|---|---|---|
| INSERT timezone absent from target catalog | `22023` | `Unsupported PostgreSQL timezone identifier` | Stop; invoke mandatory fallback picker; never silently substitute |
| UPDATE changes timezone bytes | Candidate: `PZ001` | Candidate: `Calendar event timezone is immutable` | Invariant violation; no picker retry |

`PZ001` is proposed only as a candidate five-character application SQLSTATE. It is not a Founder-approved decision and must be checked by the independent SQL reviewer for PostgreSQL/Supabase compatibility, collision risk and observability. If rejected, the reviewer should recommend another valid stable five-character code distinct from `22023`. Do not change the user-facing error contract without documenting the decision and updating the relevant tests.

The message and SQLSTATE must be asserted independently in tests. Do not depend on parsing a PostgreSQL detail string or localized client text.

## 4. Trigger architecture proposal

### Preferred design candidate: one timezone guard trigger

Replace the current timezone-validation trigger/function behavior with one guard function attached to a single BEFORE INSERT OR UPDATE trigger:

- INSERT branch: perform exact catalog membership validation; raise `22023` if absent.
- UPDATE branch: compare timezone bytes; raise the immutability error if different; otherwise return NEW without querying the timezone catalog.
- No other branch performs timezone catalog membership validation.

Proposed trigger name: `calendar_events_00_timezone_guard`. The `00` prefix is intended to make its alphabetical order before `calendar_events_set_version`. The reviewer must verify PostgreSQL trigger ordering and exact trigger-name ordering rather than relying on this note alone.

**Reason for one guard:** it makes the membership and immutability rules mutually exclusive by operation and reduces ambiguity about which timezone check runs. It also gives a deterministic place to reject a changed timezone before the version trigger executes.

### Existing version trigger interaction

The existing `calendar_events_set_version` trigger sets INSERT version to 1 and increments OLD.version on UPDATE. The timezone guard should run before it. If the guard raises an exception, the statement/transaction aborts; neither the row nor the version increment can commit.

The migration must not alter the version function's semantics, CAS behavior, RLS policies, ownership rules or grants. The reviewer must verify that the new guard does not bypass or weaken any of them.

### Alternative not preferred

Two separate BEFORE triggers (one INSERT membership trigger and one UPDATE immutability trigger) are possible, but create more ordering and drift surface. If chosen, their names and event scopes must be explicit, and the independent reviewer must prove no path allows an UPDATE to invoke catalog membership validation or bypass immutability.

## 5. Forward migration requirements

The eventual migration must be a new, forward-only file. It must not modify either applied migration.

Before any DDL, the migration should fail closed unless all expected preconditions are true. At minimum, independently verify:

1. The target relation exists and is exactly `public.calendar_events`.
2. The `timezone` column exists, is `text`, and is NOT NULL.
3. The expected current validator trigger exists exactly once with the expected timing, events, row-level setting and function target.
4. The expected current version trigger exists exactly once with the expected timing, events, row-level setting and function target.
5. The current validator function definition matches the reviewed baseline, or the migration stops for manual reconciliation.
6. The proposed new trigger/function names do not already exist unexpectedly.
7. No unexpected additional BEFORE ROW INSERT/UPDATE trigger can change `timezone`, `id`, `user_id` or `version` in a conflicting way.
8. The existing version trigger/function, RLS policies, grants and table constraints are captured for before/after comparison.
9. Existing data is not rewritten, normalized or revalidated against the current timezone catalog.
10. The migration history and live Development schema have been reconciled before application.

Use a bounded lock wait and fail closed on timeout. The SQL reviewer must choose the least restrictive lock mode that safely serializes the trigger/function replacement with concurrent writes. Do not assume a lock mode without analyzing PostgreSQL DDL lock requirements. All DDL must be transactional where PostgreSQL supports it. No `CASCADE`, no table rewrite, no row update/backfill, no constraint rewrite, no changes to applied migration history.

The migration must remove/replace only the exact obsolete timezone validator trigger/function after verifying their definitions. It must preserve `calendar_events_set_version` and its function. If any precondition differs, abort without partial changes.

## 6. Before/after invariants

The independent SQL review must require a comparison manifest for the Development schema before and after application. The manifest must cover at least:

- `calendar_events` columns, types, nullability and defaults.
- Primary/foreign keys, unique/check constraints and indexes.
- RLS enabled state and every policy definition.
- Table grants and relevant function privileges.
- All triggers on `calendar_events`: name, timing, event set, row/statement level, enabled state and function target.
- Function definitions, language, volatility, security mode and search_path.
- Owner and relevant role privileges.
- Row counts and a stable sample/hash of existing timezone values, without exposing personal event content.
- Migration history before and after.

Expected functional delta is limited to the timezone guard function/trigger behavior. No table, column, row, RLS, grant, index, FK, CAS or version-function change is intended. If a full before/after manifest cannot be captured, do not claim schema-wide no-change.

## 7. IM-01…IM-12 acceptance mapping

These are required runtime assertions, not results. All tests must run only after separate Founder authorization, against the approved Development project, with disposable fixtures and cleanup evidence.

| ID | Required assertion | Expected result |
|---|---|---|
| IM-01 | INSERT with exact identifier present in target catalog | Accepted; identifier stored byte-for-byte |
| IM-02 | INSERT with absent/invalid identifier | Rejected with SQLSTATE `22023` and exact stable membership message |
| IM-03 | UPDATE unrelated field while stored timezone is still in catalog | Accepted; timezone bytes unchanged |
| IM-04 | UPDATE unrelated field after a test fixture's timezone identifier is no longer in the catalog (simulate only if safely possible; otherwise use an isolated test harness) | Membership check is not invoked; update succeeds subject to other constraints |
| IM-05 | UPDATE timezone with a different identifier | Rejected with selected immutability SQLSTATE/message |
| IM-06 | UPDATE timezone with a byte-different alias/case/Unicode value | Rejected; no canonicalization or alias equivalence |
| IM-07 | Direct authenticated API attempt to change timezone | Same rejection; no reliance on UI/Adapter validation |
| IM-08 | Rejected timezone UPDATE | Row timezone and all other row values remain unchanged; version remains unchanged |
| IM-09 | Rejected INSERT | No row is created; no persistent fixture remains |
| IM-10 | Trigger inventory/order inspection | Guard precedes version trigger; no conflicting trigger path |
| IM-11 | INSERT membership and UPDATE immutability are operation-scoped | INSERT checks catalog; unchanged UPDATE does not; changed UPDATE rejects |
| IM-12 | Regression of ownership, RLS, grants and CAS/version behavior | Existing behavior unchanged; authorized owner can update permitted fields; non-owner remains blocked; successful update increments version exactly once |

**Important testability note:** PostgreSQL's timezone catalog is system-managed. Do not mutate system catalogs or simulate a missing timezone by changing global timezone data in the shared Development project. IM-04 must use a disposable isolated PostgreSQL test instance with a controlled catalog fixture or an instrumented test harness that proves the lookup was skipped. If that cannot be done safely, record IM-04 as NOT TESTED and keep Gate A blocked; do not weaken the assertion.

## 8. Risks and unresolved design decisions

| ID | Question / risk | Required resolution before migration finalization |
|---|---|---|
| R-01 | Is `PZ001` accepted as the stable immutability SQLSTATE in the target PostgreSQL/Supabase environment? | Independent SQL reviewer validates code and recommends final code; update test plan if changed |
| R-02 | Does the target database use UTF-8, and is the proposed `convert_to(..., 'UTF8')` comparison valid for the exact byte invariant? | Read-only environment evidence and SQL reviewer confirmation |
| R-03 | What exact lock mode safely protects trigger replacement without excessive blocking? | Lock analysis, bounded timeout, rollback test in isolated environment |
| R-04 | Does the live Development trigger/function inventory exactly match the source migration baseline? | Approved read-only Development catalog snapshot and reconciliation |
| R-05 | Can IM-04 prove catalog lookup is skipped without mutating shared system catalogs? | Isolated test harness or explicit NOT TESTED/blocking disposition |
| R-06 | Are there additional triggers or privileges not represented in source migrations? | Full before/after manifest and independent review |
| R-07 | Does the current Supabase/PostgREST error response preserve custom SQLSTATE and stable message sufficiently for the client contract? | Isolated authenticated API test; no app changes in this work package |

## 9. Review and authorization sequence

1. Founder/Technical Lead confirms this document is a design candidate, not executable SQL.
2. Obtain approved, read-only Development schema/trigger/function/RLS/grant snapshots and reconcile them with the migration history. This requires separate authorization for any Development access if not already granted.
3. Resolve R-01…R-07 through evidence and independent review; do not guess.
4. Produce a separate proposed forward migration file only after the design is stable. The migration file remains unapplied.
5. Run independent read-only SQL review against the exact migration blob and this design.
6. Obtain explicit Founder authorization before applying anything to Development.
7. Apply only to the approved Development project using the approved migration procedure; no `db push`, no `migration repair`, no Production.
8. Execute IM-01…IM-12 with reproducible evidence and cleanup verification.
9. Reconcile before/after manifests. Gate A remains NOT PASSED until every required criterion is satisfied and reviewed.
10. Even after Gate A, a separate explicit Founder go-ahead is required before Cloud Adapter implementation begins.

## 10. Current governance state

- C38 documentation review: PASS; C39 SQL design preparation is now in progress.
- Gate A: NOT PASSED.
- Gate B: NOT PASSED.
- D03: OPEN.
- Cloud Adapter: BLOCKED.
- No SQL migration has been created by this document.
- No SQL has been executed; no Supabase/database access or change occurred.
- No application code, Cloud Adapter, runtime test, Production, PR, merge or deployment work occurred.
- Applied migrations C17 and D02 remain untouched.

**Next action:** obtain the separately authorized read-only Development schema inventory needed to reconcile the source baseline before finalizing the migration design.