# Claude Prompt — C32 Independent D03 Contract Re-Review

You are acting as an independent, adversarial reviewer for SIERRA Calendar. Perform **C32: focused independent re-review of the exact C31 canonical contract blob**.

## Authoritative target

- Repository: `xvthanhduy/tiengduc`
- Branch: `feature/sierra-calendar-cloud-v1`
- File: `docs/calendar/cloud-data-contract-v1.md`
- Required blob SHA: `fc3408856c5e34ccd484792c9ff03c789272bae3`
- C31 commit: `a6fafea8e6cab7b9081edbe65632f8b333705ba7`
- Previous contract blob for comparison: `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e`
- C30 design report: `docs/calendar/c30-d03-contract-amendment-design-v1.md`, blob `be2e34cc2ef70d1fc7018c8742d91a99cae16dd2`

**First verify the target path and exact blob SHA. If you cannot access or verify this exact blob, STOP and report that limitation. Do not review a different branch, newer version, cached copy, or summary as if it were the target.**

## Owner decisions — already approved

1. **D-OWNER-01:** V1 event timezone is immutable at both Adapter and database layers. Adapter must not offer/send a timezone change. Database must reject an UPDATE changing `calendar_events.timezone`, including direct authenticated API writes. SQL design/review and Development runtime validation are separate future gates.
2. **D-OWNER-02:** Target browser/OS matrix:
   - Chrome: Windows, macOS
   - Edge: Windows
   - Firefox: Windows, macOS
   - Safari: macOS, iOS

Do not reopen these as undecided. Assess whether C31 implements them correctly and identify any technical ambiguity or consequence.

## Your task

Conduct a genuinely independent, skeptical review of C31. Do not assume the amendment is correct because it was owner-approved or because C30 proposed it. Read the complete contract, not just §4. Compare the relevant changes with the previous contract and inspect interactions with the surrounding requirements.

### A. Core timezone semantics

Challenge whether the contract consistently distinguishes:
- authoritative UTC instants (`starts_at`, `ends_at`);
- immutable event zone (`timezone`);
- current viewer zone.

Verify the event zone governs editor display and interpretation, while viewer zone governs grid/list placement. Find any contradictory statements elsewhere in the contract or any ambiguous authority when data crosses UI, Adapter, PostgREST and PostgreSQL.

### B. Wall-time resolver requirements

Assess whether requirements are implementable and testable for:
- unique local times;
- nonexistent DST-gap times;
- ambiguous DST-overlap times;
- explicit occurrence choice for new/changed ambiguous input;
- preservation of the stored occurrence when an existing time field is unchanged;
- changed versus unchanged start/end values;
- start/end ordering after resolution;
- explicit UTC-Z or offset-bearing values on the wire.

Look for overlooked cases: changing only one endpoint, crossing a DST transition, moving from a unique time into an overlap, changing event zone being forbidden, browser/OS timezone changes while an editor is open, and stale form state. Distinguish genuine contract defects from implementation questions that can be safely deferred.

### C. Precision and no-op semantics

Determine whether one-minute editor precision can coexist safely with preservation of seconds/fractional seconds. Test the contract mentally against an event whose stored instant has non-zero seconds and fractional seconds, followed by:
- title-only edit;
- description/category edit;
- start-only edit;
- end-only edit;
- opening and cancelling the editor;
- saving after changing only one wall-time field.

Identify any wording that permits accidental re-resolution, rounding, serialization truncation or accidental update of an unchanged field.

### D. Timezone identifier policy

Assess:
- `Intl.DateTimeFormat().resolvedOptions().timeZone` capture;
- explicit user-selected zone fallback;
- rejection of empty, undefined and `Etc/Unknown`;
- alias retention verbatim;
- exact PostgreSQL catalog membership as final guard;
- SQLSTATE 22023 error handling;
- forbidden pseudo-zones/abbreviations/POSIX strings;
- picker source and freshness;
- no silent canonicalization/substitution;
- whether the client/server compatibility gate is realistically testable.

Do not assume equal offsets or string equality establish timezone equivalence. Do not claim browser/PostgreSQL tzdb parity.

### E. Event-zone immutability — critical

Verify that the contract clearly requires both:
1. Adapter-level immutability; and
2. database-level rejection of a direct authenticated API update that changes `calendar_events.timezone`.

State the exact invariant in plain language. Identify the minimum requirements-level tests for:
- insert with a valid zone;
- update of unrelated event fields with unchanged zone;
- update changing zone (must fail);
- update attempting case/alias substitution (must fail if value differs);
- privileged/service path assumptions, if relevant to contract scope;
- ensuring trigger ordering does not permit a later trigger to rewrite the value.

Do not write SQL, migration files, functions, or code. Do not connect to any database. Explicitly distinguish the requirement from the still-unimplemented SQL enforcement.

### F. Browser/OS matrix and evidence

Check the exact D-OWNER-02 matrix. Assess whether the contract adequately defines browser/OS version policy and test evidence. Do not claim the matrix has passed. Identify what evidence must be captured for TZ-09 and how tests should be selected across platforms.

### G. TZ-01…TZ-10 and CDC-12

For every gate, provide:
- whether the contract requirement is adequate;
- whether pass/fail is objectively testable;
- exact evidence required;
- what remains unproven today.

Check for missing dependencies or circular criteria. In particular:
- TZ-08 needs actual browser-emitted identifiers and a read-only Development catalog comparison;
- TZ-09 needs real supported-browser/OS evidence, not Node-only probes;
- TZ-10 needs before/after UTC instant comparison during Guest import;
- CDC-12 must not imply future wall-clock preservation after timezone-rule updates.

### H. Whole-contract consistency

Review relevant interactions with:
- DTO mapping and canonical row fields;
- Guest import and import manifest;
- RLS, user ownership and direct authenticated API writes;
- optimistic concurrency/CAS;
- all-day deferral;
- account state and shared Supabase client;
- iframe boundary;
- existing SQL draft status and migration gate.

Do not expand the verdict into blanket approval of C9, D01, D02, D04, RLS, CAS, iframe or other unrelated workstreams. Flag only direct dependencies or contradictions material to D03 readiness.

## Required output

Return a complete independent report with these sections:

1. **Review identity and verification** — exact path, branch, commit and blob SHA, plus comparison baseline.
2. **Verdict** — choose exactly one: PASS / PASS WITH CONDITIONS / FAIL, limited to C31 D03 contract readiness.
3. **Executive summary** — what is now sound and what remains unsafe/unclear.
4. **Findings table** — unique IDs; severity BLOCKER/HIGH/MEDIUM/LOW; exact section; evidence; failure mode; correction.
5. **Owner decision verification** — D-OWNER-01 and D-OWNER-02.
6. **Timezone semantics and resolver review**.
7. **Precision/no-op review**.
8. **Identifier and compatibility review**.
9. **Database immutability invariant and required tests** — requirements only, no SQL.
10. **Browser matrix and TZ-01…TZ-10 / CDC-12 assessment table**.
11. **Whole-contract consistency**.
12. **Open assumptions, evidence gaps and remaining blockers**.
13. **Minimal amendment recommendations**, if any.
14. **Actions performed / not performed**.

For each TZ gate, explicitly distinguish:
- contract wording adequate or inadequate;
- test design sufficient or insufficient;
- runtime evidence present or absent.

## Verdict rules

- **PASS:** no blocking or high-severity contract defect remains in C31's D03 scope. This is only a static contract-readiness verdict.
- **PASS WITH CONDITIONS:** no unresolved blocker, but bounded conditions remain. List each condition, owner, and evidence needed.
- **FAIL:** at least one blocker/high-severity defect prevents reliable implementation or testability.

Do not soften a real defect to achieve PASS. Do not use PASS WITH CONDITIONS as a substitute for identifying a blocker.

## Evidence and safety constraints

- Never fabricate test execution, browser results, database queries, SQL review, or runtime evidence.
- Treat C28/C29 findings according to their original evidence limits. If the original C29 report or patch is unavailable, state that and do not pretend to have re-read it.
- You may inspect repository text and compare blobs. You may not modify or commit any file.
- No Supabase connection, database query/change, migration, DDL, DML, Production access, project-setting change, PR, merge, deployment, or Cloud Adapter implementation.
- No claim that D03 is closed or that Cloud Adapter is authorized.
- Clearly separate static contract findings from runtime validation still required.

## Final instruction

Be strict, precise and evidence-led. The owner needs an honest independent assessment, not reassurance. Return the report as a standalone artifact that can be pasted back for cross-review.