# SIERRA Calendar V1 — C13 D01 Implementation & Static Review

**Status:** D01 SOURCE ALIGNMENT APPLIED — STATIC CHECKS RECORDED — POSTGRESQL RUNTIME PARITY PENDING  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Owner decision:** D01-A APPROVED; D01-B APPROVED  
**Database / Supabase access:** NOT USED  
**SQL execution / migration application:** NOT RUN  
**Cloud Adapter implementation:** NOT STARTED

## 1. Approved decision

The owner approved both parts of D01:

- **D01-A:** exact ECMAScript `String.prototype.trim()` whitespace code-point set.
- **D01-B:** enforce the same canonical edge-trim invariant in the adapter and PostgreSQL, including direct authenticated writes.

This C13 source pass implements the contract and draft SQL side only. It does not implement the Cloud Adapter.

## 2. Source changes

### Cloud Data Contract

`docs/calendar/cloud-data-contract-v1.md` now:
- defines the exact 25 code points;
- states that only contiguous leading/trailing occurrences are removed;
- preserves internal whitespace;
- explicitly excludes U+0085 and U+180E;
- prohibits case folding, whitespace collapsing, and NFC/NFD normalization;
- requires adapter normalization and independent database rejection of non-canonical direct writes;
- points to the shared corpus.

### Draft SQL migration

`supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` now supplies the exact Unicode escape character set as the second argument to PostgreSQL `btrim(text, characters)` in all four constraints:

- `learning_plans_title_length`;
- `learning_plans_source_length`;
- `learning_plans_target_length`;
- `calendar_events_title_length`.

The SQL remains a draft. Constraints reject non-canonical values; no trigger silently rewrites them. Existing non-empty and length bounds remain unchanged.

## 3. Shared conformance corpus

Added:
- `tests/calendar/d01-whitespace-cases.json`
- `tests/calendar/d01-whitespace-conformance.test.cjs`

The corpus covers every approved code point individually at both edges, mixed edge characters, preserved internal NBSP, excluded U+0085/U+180E, and input that becomes empty after trimming.

The Node test:
- executes the shared corpus against JavaScript `String.prototype.trim()`;
- verifies the corpus's exact approved code-point list;
- statically verifies that all four SQL constraints use the explicit Unicode set.

**Important:** the SQL portion is a source assertion, not a PostgreSQL execution. Cross-engine runtime parity remains unproven until the same corpus is executed against the approved target PostgreSQL version.

## 4. Validation and limitations

- Source edits were committed to the feature branch and fetched back for review.
- No local Node test run is claimed in this report.
- No PostgreSQL parser, SQL runtime, Supabase access, or database migration was used.
- No browser runtime QA was performed.
- No Cloud Adapter implementation was started.
- No PR, merge, deployment, or change to `main`.

## 5. Remaining gates

1. Run `node --test tests/calendar/d01-whitespace-conformance.test.cjs` in a checkout and record actual output.
2. Execute the shared corpus against the exact approved Development PostgreSQL major version; verify `btrim(text, text)` behavior and the four CHECK constraints.
3. Obtain independent SQL review of the Unicode escape literal and target-engine compatibility.
4. Only after these gates, consider D01 closed for implementation readiness. Cloud Adapter remains separately gated by C10/C11 open items and runtime evidence.

**C13 OUTCOME: OWNER-APPROVED D01 RULE APPLIED TO CONTRACT AND DRAFT SQL / SHARED CORPUS ADDED / NO RUNTIME OR DATABASE CLAIM / CLOUD ADAPTER STILL BLOCKED.**
