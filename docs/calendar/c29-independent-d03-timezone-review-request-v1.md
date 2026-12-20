# C29 — Independent Review Request: D03 Timezone Semantics

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Review mode:** Independent, read-only, evidence-led  
**Target environment:** Owner-confirmed Development project only; do not access Production  
**Authorization:** Review and report only. No source edits, SQL, database operations, test-row writes, deployment, PR, merge, or Cloud Adapter implementation.

## 1. Assignment

Perform an independent technical review of the SIERRA Calendar D03 timezone semantics findings and recommendations. Do not merely agree with C28. Reproduce or challenge its reasoning from the source files and identify any missing assumptions, incorrect conclusions, or unhandled edge cases.

The purpose is to establish a precise V1 policy for one-off calendar events before Cloud Adapter work is considered.

## 2. Exact source baseline

Fetch and inspect these exact files from `feature/sierra-calendar-cloud-v1`:

| File | Expected blob SHA |
|---|---|
| `docs/calendar/c28-d03-timezone-semantics-review-v1.md` | `3c8fc029cdae5c7904876400f62faf3c12870283` |
| `docs/calendar/cloud-data-contract-v1.md` | `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e` |
| `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |

If any blob differs, stop and report the mismatch; do not silently review a different revision.

## 3. C28 evidence to independently assess

C28 reports the following Development evidence:

- PostgreSQL 17.12; `pg_timezone_names` contained 1,196 names.
- Sixteen representative identifiers were accepted, including `Asia/Ho_Chi_Minh`, `Europe/Berlin`, `America/New_York`, `Etc/UTC`, `UTC`, aliases such as `US/Eastern`, `Asia/Calcutta`, `Europe/Kiev`, and abbreviations such as `CET` and `EST`.
- Installed trigger `public.validate_sierra_calendar_event_timezone()` checks exact membership in `pg_catalog.pg_timezone_names` and raises SQLSTATE `22023` if absent.
- Node.js reference runtime: 22.16.0, ICU 77.1, tzdb 2025b. This is not asserted to be the user's browser.
- PostgreSQL and Node both normalized tested spring-forward nonexistent wall times forward:
  - Europe/Berlin 2026-03-29 02:30 -> 03:30 local.
  - America/New_York 2026-03-08 02:30 -> 03:30 local.
- They differed for tested fall-back overlaps:
  - Europe/Berlin 2026-10-25 02:30: PostgreSQL -> 01:30Z; Node -> 00:30Z.
  - America/New_York 2026-11-01 01:30: PostgreSQL -> 06:30Z; Node -> 05:30Z.
- C28 therefore recommends that the browser be the sole wall-time interpreter, sending a UTC ISO instant for storage in `timestamptz`; PostgreSQL must not reconstruct the instant from a naive local timestamp.

Do not treat the 16-name sample as exhaustive browser/PostgreSQL timezone catalog parity.

## 4. Required independent review questions

### A. Data model and authority
1. Is `UTC instant + original timezone identifier` sufficient and correct for a V1 one-off event?
2. Is the rule “browser resolves wall time exactly once; send ISO-8601 UTC; database stores instant” technically sound across create, read, edit, and timezone changes?
3. Does the contract clearly distinguish an event's original timezone from the viewer's current timezone?
4. Are there any edge cases where a browser's `datetime-local` value, local Date parsing, and `Intl` formatting can produce inconsistent interpretations?

### B. DST spring-forward gaps
1. Recommend a precise policy for nonexistent local times.
2. Assess whether round-trip validation (wall time -> instant -> same-zone wall time) is sufficient, and describe limitations.
3. Should save be blocked with a clear message and no implicit normalization? Specify testable acceptance criteria.

### C. DST fall-back overlaps
1. Recommend whether V1 should ask the user to choose the earlier/later occurrence or use a deterministic choice.
2. If deterministic, define how the selected UTC offset/instant is surfaced to the user.
3. Ensure JavaScript and PostgreSQL are not independently resolving the same naive wall-time string.
4. Specify acceptance criteria for Berlin and New York overlap cases.

### D. Timezone identifier validation and catalog drift
1. Assess exact string membership in PostgreSQL `pg_timezone_names` as a final DB guard.
2. Should V1 accept aliases, or require canonical IANA identifiers? Discuss compatibility, portability, and data preservation tradeoffs.
3. How should the adapter handle a browser timezone identifier that PostgreSQL rejects?
4. Propose a practical compatibility test that does not falsely claim exhaustive parity. Do not invent a browser catalog or assume identical tzdb versions.
5. Consider the risk of abbreviations such as `EST` being accepted even though they are not equivalent to a geographic zone with DST rules.

### E. Editing from another timezone
1. If an event was created in Europe/Berlin and later edited while the viewer is in Asia/Ho_Chi_Minh, what exact zone should interpret the displayed wall time?
2. Should the UI offer a deliberate “change event timezone” action, or is timezone immutable in V1? Explain implications.
3. Define test cases that prove the event instant and intended wall-time behavior are preserved.

### F. Contract amendments and gate decision
1. Identify exact clauses in `cloud-data-contract-v1.md` that need amendments, if any.
2. Provide proposed normative wording using MUST/MUST NOT/SHOULD.
3. Define CDC-12 acceptance tests and any additional timezone-specific gate IDs.
4. Give a clear verdict: PASS, PASS WITH CONDITIONS, or FAIL for D03 contract readiness.
5. State exactly what remains blocked before Cloud Adapter implementation.

## 5. Required report format

Return a report with:

1. Executive verdict and confidence.
2. Source SHA verification.
3. Findings classified as:
   - Confirmed by source/evidence
   - Independently reproduced
   - Technical inference
   - Unverified / needs runtime evidence
4. Answers to sections A–F.
5. Proposed contract text with exact insertion/replacement locations.
6. Test matrix: zone, wall time, expected behavior, expected UTC instant or explicit user choice, and pass criteria.
7. Risk register with severity and mitigation.
8. D03 gate matrix and final verdict.
9. Explicit statement of all actions not performed.

## 6. Evidence and safety rules

- Distinguish browser behavior from Node.js reference behavior.
- Do not claim exhaustive timezone catalog parity from a representative sample.
- Do not assume PostgreSQL and browser use the same tzdb version.
- Do not claim DST behavior is proven for all browsers without actual browser evidence.
- Do not edit the contract, SQL, code, database, or any project settings.
- Do not create test rows or run mutating SQL.
- Do not access Production.
- Do not implement the Cloud Adapter.
- Do not mark D03 PASS unless every required criterion has evidence.
- If additional browser/runtime testing is needed, specify a safe, reproducible plan and mark it pending rather than fabricating results.

**Return the review report only. Do not make repository changes.**
