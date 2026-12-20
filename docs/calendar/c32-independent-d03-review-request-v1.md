# C32 — Independent D03 Contract Re-Review Request

**Status:** READY TO SEND — REVIEW NOT YET PERFORMED  
**Date:** 2026-12-20  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Review target:** C31 canonical contract revision  
**Target file:** `docs/calendar/cloud-data-contract-v1.md`  
**Exact target blob SHA:** `fc3408856c5e34ccd484792c9ff03c789272bae3`  
**C31 commit:** `a6fafea8e6cab7b9081edbe65632f8b333705ba7`  
**Previous contract blob:** `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e`  
**C31 design basis:** `docs/calendar/c30-d03-contract-amendment-design-v1.md`, blob `be2e34cc2ef70d1fc7018c8742d91a99cae16dd2`

## 1. Purpose

Obtain an independent, adversarial review of the exact C31 contract blob to determine whether the D03 timezone semantics are now sufficiently precise, internally consistent, testable, and safe to use as the basis for a later implementation design.

This is a focused contract review, not implementation approval. The reviewer must inspect the exact target text and its relevant surrounding requirements. Do not rely on this request's summary as a substitute for reading the contract.

## 2. Owner-approved decisions to verify

The owner explicitly approved both C30 decisions:

- **D-OWNER-01:** Event timezone is immutable in V1 at both layers. The Adapter must not offer/send a timezone change, and the database must reject a direct authenticated API update that changes `calendar_events.timezone`. SQL enforcement requires separate design, review, migration authorization, and Development validation.
- **D-OWNER-02:** V1 target browser/OS matrix:
  - Chrome — Windows, macOS
  - Edge — Windows
  - Firefox — Windows, macOS
  - Safari — macOS, iOS

The reviewer should verify that C31 faithfully expresses these decisions and does not imply that the matrix has already passed.

## 3. Review scope

Review the exact C31 blob for:

1. **Instant, event-zone and viewer-zone authority**
   - Correct separation of stored UTC instants, event timezone, and viewer timezone.
   - Consistency across data model, DTO mapping, display, editing, Guest import and database boundary.

2. **Wall-time resolution**
   - Zone-explicit interpretation of changed values.
   - Unique, nonexistent and ambiguous classification.
   - Explicit handling of DST gaps and overlaps.
   - Start/end ordering after changed and preserved fields are combined.
   - No hidden host-local parsing or independent server-side reinterpretation.

3. **No-op preservation and precision**
   - Unchanged fields survive unrelated edits exactly, including seconds and fractional seconds.
   - Minute-only editor precision does not cause silent truncation.
   - Contract distinguishes changed from unchanged fields in a way an implementer can test.

4. **Timezone identity and compatibility**
   - Captured or explicitly selected zone, exact identifier retention, alias behavior, validation failure handling and no silent substitution.
   - Client input policy is narrower than the PostgreSQL catalog.
   - No unsafe assumption that equal offsets or raw string equality prove timezone equivalence.
   - Picker source/freshness obligations are sufficiently bounded.

5. **Event-zone immutability**
   - Adapter and database obligations are explicit and consistent.
   - Direct authenticated API update is covered.
   - The contract does not falsely claim SQL enforcement already exists.
   - Identify the exact SQL-level invariant and minimum negative/positive tests needed later; do not write SQL.

6. **Guest import**
   - Existing UTC instants are not re-resolved.
   - Confirmed timezone is only an associated event zone, not proof of original historical intent.
   - No unintended Guest-to-Member merge or source mutation is introduced.

7. **Browser support and evidence gates**
   - D-OWNER-02 matrix is faithfully recorded.
   - Version-support policy is identified as an unresolved prerequisite if needed.
   - TZ-01 through TZ-10 and CDC-12 are complete, non-contradictory and objectively testable.
   - Evidence requirements are appropriate and do not confuse Node/local-PG probes with browser/Development evidence.

8. **Whole-contract consistency**
   - Check references, section numbers, terms, normative language, duplicated/conflicting rules, implementation boundaries, and interactions with existing identity, RLS, CAS, Guest import, all-day, and iframe requirements.
   - Identify any pre-existing issue made newly material by C31. Do not silently expand this review into approval of unrelated gates.

## 4. Required review method

- Fetch or inspect the exact C31 target blob `fc3408856c5e34ccd484792c9ff03c789272bae3`.
- Confirm the target path and blob SHA before reviewing.
- Compare relevant C31 changes against previous contract blob `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e`.
- Use C30 design blob `be2e34cc2ef70d1fc7018c8742d91a99cae16dd2` as rationale/context, not as authority over the owner-approved decisions or exact C31 text.
- Treat C28/C29 evidence as historical evidence with its stated limits. If the C29 report is supplied separately, verify it directly; do not infer its complete contents from summaries.
- Separate static contract findings from runtime evidence. No browser or Development tests are implied by this request.
- Do not invent evidence, claim a test ran when it did not, or treat a requirement as satisfied merely because it is written in the contract.

## 5. Explicit non-scope and safety boundary

The reviewer is authorized only to inspect and report. Do NOT:

- Edit or commit any repository file.
- Modify JavaScript, TypeScript, HTML, CSS, SQL or migrations.
- Connect to Supabase or query/change any database.
- Access Production or change project settings/resources.
- Run migrations, DDL, DML, `db push`, or `migration repair`.
- Create a PR, merge, deploy, or implement the Cloud Adapter.
- Claim D03 closure or Cloud Adapter readiness without the required independent and runtime evidence.

## 6. Required deliverables

Return one review report with:

1. Exact target path, branch, commit and blob SHA verified.
2. Verdict: **PASS**, **PASS WITH CONDITIONS**, or **FAIL** for *C31 D03 contract readiness only*.
3. Executive summary and scope boundary.
4. Findings table with unique IDs, severity (BLOCKER / HIGH / MEDIUM / LOW), exact section/requirement, evidence/quote, failure mode, and required correction.
5. Explicit assessment of D-OWNER-01 and D-OWNER-02.
6. TZ-01…TZ-10 and CDC-12 gate-by-gate assessment: contract adequacy, testability, evidence still absent.
7. SQL immutability invariant and proposed test cases at the requirements level only; no SQL implementation.
8. Cross-contract consistency and traceability assessment.
9. Unresolved assumptions, limitations, and items that must remain blocked.
10. Exact minimal amendment recommendations, if any.
11. Actions performed and not performed, including confirmation that no files, databases or environments were changed.

A PASS means no blocking contract defect was found in the reviewed scope. It does **not** mean runtime gates passed, SQL was reviewed/applied, D03 is closed, or Cloud Adapter implementation is authorized. A PASS WITH CONDITIONS must list each condition and its evidence/owner. A FAIL must identify the blocking findings.

## 7. Gate after C32

C32 is a decision input only. The owner/technical coordinator will evaluate the report, resolve findings, and decide whether a further contract revision or separate SQL review is required. D03 remains OPEN and Cloud Adapter remains BLOCKED until all applicable independent review and runtime gates are satisfied.

**C32 request status: READY TO SEND. No independent review result is asserted here.**
