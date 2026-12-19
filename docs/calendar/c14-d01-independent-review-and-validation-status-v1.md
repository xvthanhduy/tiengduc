# SIERRA Calendar V1 — C14 D01 Independent Review & Validation Status

**Status:** D01 NODE CONFORMANCE PASS (3/3) — LEGACY CALENDAR SUITE FAILS BEFORE ASSERTIONS — POSTGRESQL RUNTIME PARITY NOT VERIFIED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** D01 whitespace contract, SQL expression, shared corpus and CI wiring  
**Database / Supabase access:** NOT USED  
**Migration execution:** NOT RUN  
**Cloud Adapter implementation:** NOT STARTED

## 1. Review scope

C14 independently re-read the current feature-branch versions of:

- `docs/calendar/cloud-data-contract-v1.md`;
- `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`;
- `tests/calendar/d01-whitespace-cases.json`;
- `tests/calendar/d01-whitespace-conformance.test.cjs`;
- `docs/calendar/c13-d01-whitespace-implementation-and-static-review-v1.md`.

The owner-approved D01 decisions are:
- D01-A: exact ECMAScript `String.prototype.trim()` whitespace set.
- D01-B: same canonical edge-trim invariant enforced in adapter and PostgreSQL.

## 2. Independent source review

### C14-01 — Contract policy consistency

**Result: PASS (source review).**

The contract identifies all four affected fields and specifies:
- the exact 25 code points;
- edge-only removal;
- preservation of internal whitespace;
- no case folding, collapsing, or NFC/NFD normalization;
- exclusion of U+0085 and U+180E;
- adapter normalization plus database rejection of non-canonical direct writes.

The Learning Plan `source` field and title mapping wording were aligned to the D01 section during review.

### C14-02 — PostgreSQL trim expression

**Result: SOURCE REVIEW PASS; ENGINE PARSE/BEHAVIOR NOT RUN.**

All four CHECK constraints use PostgreSQL `btrim(value, characters)` with a Unicode-escaped string literal (`U&'...'`) containing the approved 25 code points.

Review observations:
- PostgreSQL's two-argument `btrim` treats the second argument as a set of characters to remove from both edges, matching the intended operation rather than a substring match.
- The escape literal uses four-hex-digit Unicode escapes for the listed Basic Multilingual Plane code points.
- U+0000 is not included; PostgreSQL text cannot contain NUL.
- The expression checks equality against the trimmed result, so it rejects non-canonical input rather than mutating it.
- Existing non-empty and length checks remain in place.

**Limitation:** no PostgreSQL parser, target-version engine, or Development database was used. This review does not establish that the migration parses or that runtime behavior matches the JavaScript engine.

### C14-03 — Shared corpus

**Result: SOURCE STRUCTURE PASS.**

The corpus contains 30 cases and lists all 25 approved code points. It includes mixed edge whitespace, preserved internal NBSP, excluded U+0085/U+180E, and a whitespace-only input expected to trim to empty.

The JavaScript test iterates the corpus with native `String.prototype.trim()`. The SQL assertion checks that the same literal occurs in all four constraints. This SQL assertion is static; it does not execute `btrim`.

### C14-04 — CI wiring

The existing workflow previously ran only `tests/calendar/calendar-logic.test.cjs`. C14 added a second step to run:

```sh
node --test tests/calendar/d01-whitespace-conformance.test.cjs
```

The workflow update committed as `921eb27a6d62970738750d9ffd33396f4e16ccd4`; a follow-up ordering change runs D01 first so its result is not masked by the pre-existing Calendar suite failure.

GitHub Actions run:
- Run ID: `50516006902`
- Run number: `38`
- Follow-up run: **50516082345** (run number 40), commit `8403cc513f15e2b5975f05dcbb1d2adb266532ff`.
- D01 step: **SUCCESS — 3 tests passed, 0 failed**.
- Existing Calendar logic step: **FAILURE before assertions**, with `Error: Unclosed function: escapeHtml` at `tests/calendar/calendar-logic.test.cjs:34`.
- Because the D01 step completed before the legacy suite, the D01 result is independently available.

This confirms the JavaScript corpus and static SQL-source assertions only. It does not execute PostgreSQL.

## 3. Findings and residual risks

| ID | Finding | Status |
|---|---|---|
| C14-01 | Contract and approved D01 set align | PASS — source review |
| C14-02 | Four SQL constraints use the explicit set | PASS — source review only |
| C14-03 | 30-case corpus and JS/static SQL test exist | PASS — source structure |
| C14-04 | CI workflow invokes D01 test | PASS — workflow run executed |
| C14-05 | Node D01 conformance tests | PASS — 3/3, run 50516082345 |
| C14-06 | Existing Calendar logic test suite | FAIL — pre-existing extractor error `Unclosed function: escapeHtml`; separate from D01 |
| C14-07 | PostgreSQL parsing and exact `btrim` runtime parity | NOT RUN |
| C14-08 | Constraint rejection of non-canonical direct writes | NOT RUN |
| C14-09 | Target PostgreSQL major-version compatibility | NOT VERIFIED |
| C14-05 | Node test execution | PENDING — Actions run queued |
| C14-06 | PostgreSQL parsing and exact `btrim` runtime parity | NOT RUN |
| C14-07 | Constraint rejection of non-canonical direct writes | NOT RUN |
| C14-08 | Target PostgreSQL major-version compatibility | NOT VERIFIED |

## 4. Required next validation

1. Investigate the separate existing Calendar logic test extractor failure (`escapeHtml`) in a bounded follow-up; do not attribute it to D01.
2. On an explicitly approved safe Development PostgreSQL target, run a read-only parser/behavior validation or an isolated transaction test using the shared corpus. Confirm the actual PostgreSQL major version first.
3. Verify all four CHECK constraints reject leading/trailing approved whitespace and accept interior approved whitespace. Verify whitespace-only non-null fields fail the existing length bounds.
4. Record exact engine version, SQL executed, results and rollback/transaction outcome. Do not apply the draft migration to Production.
5. Keep Cloud Adapter implementation blocked until the independent review and all required runtime gates are satisfied.

## 5. Explicit non-actions

- No Supabase connection or database access.
- No SQL parser or PostgreSQL runtime execution.
- No migration application.
- No Cloud Adapter implementation.
- No browser QA.
- No PR, merge, deployment, or change to `main`.

**C14 OUTCOME: D01 SOURCE REVIEW COMPLETE / NODE CONFORMANCE PASS 3 OF 3 / EXISTING CALENDAR SUITE HAS A SEPARATE EXTRACTOR FAILURE / POSTGRESQL RUNTIME PARITY AND DATABASE GATES REMAIN OPEN.**
