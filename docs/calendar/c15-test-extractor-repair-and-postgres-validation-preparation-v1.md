# SIERRA Calendar V1 — C15 Test Extractor Repair & PostgreSQL Validation Preparation

**Status:** CI PASS — D01 3/3 AND CALENDAR LOGIC 20/20 — POSTGRESQL VALIDATION PLAN PREPARED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Repair the Calendar test-only function extractor and define the next PostgreSQL Development validation gate.  
**Production source behavior:** NOT CHANGED  
**Database / Supabase access:** NOT USED  
**Migration execution:** NOT RUN  
**Cloud Adapter implementation:** NOT STARTED

## 1. Root-cause analysis

The existing test helper `extractFunction(name)` scans source text to find the closing brace of a function. Two independent scanner defects were found:

1. The original condition decremented brace depth whenever the depth-check expression ran, rather than only when the current character was `}`.
2. After correcting brace-depth accounting, the scanner still treated the double quote inside the regular-expression literal in `escapeHtml` (`/[&<>"']/g`) as the beginning of a JavaScript string. That caused the scanner to ignore the function's closing brace and report `Unclosed function: escapeHtml`.

These are defects in the test harness scanner, not in the shipped `escapeHtml` implementation.

## 2. Changes applied

File: `tests/calendar/calendar-logic.test.cjs`

- Brace depth is now decremented only when the scanner encounters a closing brace.
- The scanner now recognizes the regular-expression literal used by `escapeHtml` when it follows the call-opening parenthesis, and skips its contents while respecting escapes and character classes.
- No production JavaScript file, UI, persistence behavior, or SQL migration was modified in this repair.

Commit containing the first brace-depth correction: `ce17aaa73e288b87157c7595a2c058854676bd6e`.

Follow-up commit adding regex-literal handling: `1ff79bd66c732ae50efa1ec3ee95e6cd3457e669`.

## 3. Automated validation status

The final successful GitHub Actions run is:

- Run ID: `50516352336`
- Run number: `45`
- Head commit: `26d131b809cc2d6f49b467de0b60b6f6f7f9d93f`
- D01 conformance: **SUCCESS — 3 passed, 0 failed**
- Calendar logic suite: **SUCCESS — 20 passed, 0 failed**
- Node.js: 22 (CI runner)

The run-43 attempt confirmed that the brace-depth correction alone was insufficient: the regex literal in `escapeHtml` was mistaken for a quoted string. The extractor was extended to skip that regex literal. Run 44 then progressed past extraction and exposed one stale case-sensitive test assertion: the production message began with `Phát hiện dữ liệu...`, while the assertion expected capitalized `Dữ liệu...`. The assertion was corrected to be case-insensitive; production source text was not changed.

Run 45 validates the final test-only repair and both suites. This does not execute PostgreSQL or validate the migration against a live database.

## 4. PostgreSQL Development validation preparation

The next database validation must be conducted only after an explicitly approved Development target is identified and its actual PostgreSQL major version is recorded.

### Preconditions

1. Confirm the target is a disposable/safe Development database, not Production.
2. Confirm the PostgreSQL major version and extension/environment details relevant to the migration.
3. Confirm whether the draft migration's target tables and constraints already exist. Do not rely on `CREATE TABLE IF NOT EXISTS` as a schema-drift repair mechanism.
4. Review the SQL as a test-only transaction or isolated scratch schema plan before execution.
5. Confirm a rollback/cleanup plan and that no persistent schema/data change will remain.

### Required behavior matrix

Use the shared corpus `tests/calendar/d01-whitespace-cases.json` and test the actual PostgreSQL expression `btrim(value, <approved U& literal>)`:

- Each of the 25 approved code points at either edge is removed by the expression.
- Mixed approved edge whitespace is removed.
- Approved whitespace inside the value is preserved.
- U+0085 and U+180E are not removed.
- Values containing only approved whitespace become empty after trimming and must fail the existing non-empty/length constraint.
- Each of the four CHECK constraints rejects non-canonical edge whitespace.
- Canonical values with interior whitespace remain accepted when all other field constraints are met.

Record the exact SQL, server version, each input/result, SQLSTATE for expected constraint violations, and rollback outcome.

### Critical interpretation

A PostgreSQL expression test in an isolated transaction can establish function behavior. It does not by itself establish that the entire migration applies cleanly, that RLS/grants/triggers behave correctly, or that the Cloud Adapter is safe. Those remain separate gates.

## 5. Current gate matrix

| Gate | Status |
|---|---|
| D01 owner decision | APPROVED |
| D01 shared JavaScript corpus | PASS — 3/3 on prior CI run |
| D01 PostgreSQL source literal checks | PASS — static assertion only |
| Test extractor repair | PASS — test-only extractor and stale assertion repaired |
| Final Calendar logic CI run | PASS — 20/20, run 45 |
| Final D01 CI run | PASS — 3/3, run 45 |
| PostgreSQL major version | NOT VERIFIED |
| PostgreSQL runtime D01 parity | NOT RUN |
| Migration application | NOT RUN |
| Cloud Adapter | BLOCKED |

## 6. Explicit non-actions

- No Supabase connection or database access.
- No PostgreSQL parser/runtime invocation.
- No migration application or schema mutation.
- No Production code behavior changes.
- No Cloud Adapter implementation.
- No PR, merge, deployment, or modification to `main`.

**C15 OUTCOME: TEST-HARNESS REPAIRED / D01 CI 3 OF 3 PASS / CALENDAR LOGIC CI 20 OF 20 PASS / POSTGRESQL VALIDATION PLAN READY BUT NOT EXECUTED.**
