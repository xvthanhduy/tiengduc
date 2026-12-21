# C33 — Claude Independent Review Prompt

## Assignment
Perform an independent, read-only review of the exact C33 canonical SIERRA Calendar Cloud Data Contract revision. This is a focused contract review, not an implementation task.

Repository: `xvthanhduy/tiengduc`  
Branch: `feature/sierra-calendar-cloud-v1`  
Target file: `docs/calendar/cloud-data-contract-v1.md`  
Target blob SHA-256 is NOT the Git blob identifier; verify the exact Git blob SHA below using repository data:  
`312718fdfff096aa3c5b4d4610e664f70be5f037`  
C33 commit: `0932369115bf87339ebb6591de4a5fe947158ecb`  
Prior C31 blob: `fc3408856c5e34ccd484792c9ff03c789272bae3`

## Required first step — provenance
1. Verify repository, branch, commit and exact target blob.
2. Confirm the reviewed content is byte-for-byte the target blob.
3. Stop and report BLOCKED if any identity or blob check fails. Do not review a different branch/head silently.

## Review scope
Review the whole contract for internal consistency, implementability, omissions, contradictions and security implications, with focused attention to all C32 findings:

- F-01: precise changed/unchanged editor field definition and behavior.
- F-02: unchanged timestamp omission from UPDATE payloads; exact PostgreSQL microsecond preservation; no JavaScript Date round-trip.
- F-03: timezone membership validation on INSERT only; byte-identical timezone on UPDATE must not fail if catalog membership later changes.
- F-04: unsupported stored event-zone identifier must not invalidate a whole snapshot; event still placed by instant in viewer zone; stored identifier visible; unsafe edit blocked.
- F-05: create-editor timezone switch discards prior resolutions/overlap choices and re-resolves current wall values in new zone.
- F-06: Guest import accepts only explicit Z/offset timestamps; naive timestamps rejected with stable reason.
- F-07: confirmed Guest-import timezone persisted before Cloud request and reused on retry.
- F-08: D03 test plan requirements, target locations, browser/OS coverage and timezone database/version policy. Identify anything still insufficiently specified.
- F-09: owner-approved mandatory Timezone Fallback Picker when browser-detected zone is rejected by Development; exact identifiers verified against Development; no silent substitution; blocked if no verified choice.
- F-10: correct distinction between already-applied initial/D02 Development migrations and the still-pending forward migration for timezone enforcement.
- F-11…F-16: UTC-Z wire format, naive timestamp enforcement scope, distinct SQLSTATE/message, exact immutability invariant, no-op edit behavior, and viewer-zone refresh/identifier display.

Also review whole-contract consistency across §§2–12, Guest import, account state, CAS, SQL alignment, CDC-12 and TZ-01…TZ-10. Identify duplicate or contradictory normative rules, including any rule that may make a compliant adapter or SQL implementation impossible.

## Governance and limits
- Read-only only. Do not edit repository files or create commits.
- Do not write, execute or propose applying SQL as part of this review.
- Do not access or change Supabase, Development or Production.
- Do not implement application code or Cloud Adapter.
- No Codex.
- Do not claim runtime/browser/database validation unless actual evidence is supplied.
- Distinguish static contract findings from runtime evidence.
- Do not mark a requirement PASS merely because the text states it.

## Required report
Return a structured report containing:
1. Provenance verification with exact branch, commit and blob.
2. Verdict: PASS / PASS WITH CONDITIONS / FAIL / BLOCKED.
3. Findings table: ID, severity, exact section, evidence/quoted short excerpt, impact, required correction.
4. Explicit disposition of each C32 finding F-01…F-16.
5. New findings, including cross-section contradictions.
6. Remaining owner decisions, if any.
7. Required test-plan/runtime evidence not established by this static review.
8. Clear statement of what was and was not changed or executed.

A PASS WITH CONDITIONS must list every condition and explain whether any condition blocks Cloud Adapter. A static contract review cannot close TZ-01…TZ-10, CDC-12, SQL review, IM-01…IM-12 or browser runtime gates.
