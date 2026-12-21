# C38 — Independent Review of C37 Finding Remediation

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** Independent, read-only documentation/governance review.

## Source review report and instructions

- C37 independent review report: `c37-independent-c36-remediation-review-v1.md`. Verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 0 MEDIUM, 6 LOW, 5 INFO**, reviewed head `78ab20c969ab8d15dc6300ea990b8101c3348694`.
- C38 remediation instructions: `docs/calendar/c38-remediation-instructions-v1.md`.

Review findings P-01…P-06 and I-01…I-05 against the C37 report and the C38 instructions. Do not assume the C38 fixes are correct.

## Exact expected artifacts

Verify all exact blobs at the reviewed branch head before reading content. If any blob mismatches, stop and report a provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `56899aa5f40c32a6c97cac975065d2b73eecded9` |
| Owner/technical decision record | `docs/calendar/d03-owner-and-technical-decisions-v1.md` | `0fc9edc2137f815bf9a535e1856505de22be90cc` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `f17a6f7433d26414e6e76ce2afb9883ec560332d` |

Provenance to verify:
- The C38 content commit (subject “docs(calendar): C38 remediation of C37 documentation findings”) has parent `49aa14525ba19c8f0672e2c6cb557d781d0d1eda` (adds C38 instructions only), whose parent is the C37-reviewed head `78ab20c969ab8d15dc6300ea990b8101c3348694`. Record the observed C38 content-commit ID and branch head; commit IDs are not pre-bound because the commits may be re-applied from a patch, but the four blob IDs above are binding.
- The C38 content commit touches only the four artifacts above. The commit adding this prompt touches only this prompt.
- The C37 starting blobs were contract `c1bdd2df…`, plan `d5be1698…`, decision record `a9b334b6…`, checkpoint `8faf34e4…`. Diff against them to confirm the changes are limited to C38 scope.

This prompt is not one of the four content blobs under review.

## Review scope

### P-01 — post-enablement majors and exception expiry
- Confirm post-enablement revalidation cadence and post-enablement exception expiry/renewal are stated as outside Gate B V1 scope and require a separate Founder decision before adoption or application.
- Confirm this is attributed to the Technical Lead, creates no Founder decision and implies no Founder approval.
- Confirm “No post-cutoff release is grandfathered” is qualified to the pre-enablement period in every location, and that the rules for a new stable major before the Gate B decision and between Gate B pass and Cloud Sync enablement are unchanged.
- Confirm D-OWNER-07 is not waived, narrowed, grandfathered or altered.

### P-02 — 30-day freshness anchor
- Confirm the window is measured at the actual Gate B decision timestamp, not the cutoff, consistently in the decision record, test plan and contract.
- Confirm attribution as a Technical Lead interpretation, the stricter reading, and that the immutable cutoff and seven-day decision window are unchanged.

### P-03 — §9 allocation table
- Confirm each of the four reference-cell rows lists the core set on both versions, plus the OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) and the reference set TZ-10, TZ-11, TZ-13, TZ-14, TZ-15 on latest stable only. Confirm TZ-12 remains core and is not shown as reference-only.
- Confirm the table and the normative prose agree, and nothing is under-allocated.

### P-04 — Founder freshness wording and technical attribution
- Compare the plan's D-OWNER-07 block byte-for-byte in substance with the decision record's Founder bullet.
- Confirm the plan freshness heading matches the decision record's D-TECH-07/08 allocation and no decision is renumbered.

### P-05 — exception-record path
- Confirm the plan names `docs/calendar/d03-owner-and-technical-decisions-v1.md` (or a versioned ledger linked from it) and that the exception fields and expiry semantics are unchanged.

### P-06 — stale status and checkpoint history
- Confirm contract status lines reflect C38 remediation with independent review pending.
- Confirm checkpoint §§1–7 are historical, the C36 next action is marked superseded, and §8 gives the C38 state, the exact contract/plan/decision-record blobs, and the C38 review as the next action. Confirm nothing claims the C38 review has passed.

### I-01…I-05
- I-01: line-number references replaced by heading/path references; revision headings clarified.
- I-02: new-stable-major identification by the vendor's official stable-channel announcement/release notes, with no change to the cutoff rule and no vendor-specific policy.
- I-03: TZ-02e fixture (Berlin 2026-10-25, start 02:30 earlier → changed to 02:45). Recompute expected instants: earlier +02:00 → `2026-10-25T00:45:00Z`, later +01:00 → `2026-10-25T01:45:00Z`; fixture `ends_at` `2026-10-25T03:00:00Z` = 04:00 +01:00. TZ-02f rejection is before any request with input retained. Confirm all previously pinned TZ-01/TZ-02a…d/f instants are unchanged.
- I-04: contract TZ-14 states missing/unreadable value blocks retry before any Cloud request.
- I-05: TZ-08 overlap explained; D-TECH-07/08 (C36, revised C37) and D-TECH-09 (C37) attribution corrected without changing substance.

### Founder authority and regression check
- D-OWNER-01…07 text is unchanged in substance. D-TECH-07…09 changed only where P-01/P-02/I-02 require a labelled clarification.
- Report any new contradiction, loophole or unlabelled policy change introduced by C38.

## Boundaries

Read-only. No edits, commits, SQL design or execution, Supabase/database access, app code, Cloud Adapter, runtime tests, Production, PR, merge, deployment or Codex. Do not start Gate A or Gate B evidence collection. Do not create or infer Founder approval. Gate A and Gate B remain NOT PASSED, D03 OPEN and Cloud Adapter BLOCKED unless separate evidence and authorization exist; this review cannot pass either gate.

## Required output

1. Provenance table (expected vs observed blobs, head, ancestry, touched paths).
2. Verdict with counts by severity.
3. Disposition of P-01…P-06 and I-01…I-05 (CLOSED / PARTIAL / OPEN) with fact-based evidence.
4. New findings, if any, with location and recommended fix.
5. Founder-authority check and gate status table.
