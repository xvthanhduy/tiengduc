# C37 — Independent Review of C36 Finding Remediation

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** Independent, read-only documentation/governance review.

## Source review report

Founder supplied the C36 independent review report:
`c36-independent-documentation-and-gate-review-v1.md`

C36 verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 4 MEDIUM, 5 LOW, 4 INFO**. Provenance matched. M-01 was CLOSED. Review the C36 report findings N-01…N-04, L-A…L-E and INFO-D; do not assume the proposed C37 fixes are correct.

## Exact expected artifacts

Verify all exact blobs at the reviewed branch head before reading content. If any mismatch, stop and report provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `c1bdd2dfe4140610e68f70968a696d31a38e0e73` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `d5be16981773bc3bd81067212d4ff0398b073358` |
| Owner/technical decision record | `docs/calendar/d03-owner-and-technical-decisions-v1.md` | `a9b334b6558ef0d1c9e7ede896c5fbc6fc485072` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `8faf34e47badfd50df3abb90b752ea3b9b538c8a` |

Verify branch ancestry, prompt commit parent, and exact file blobs. The C37 prompt itself is not part of the four content blobs under review.

## Review scope

### N-01 — cutoff integrity and D-OWNER-07
- Confirm the post-cutoff grandfathering carve-out is removed.
- Confirm D-TECH-07 preserves the unqualified Founder requirement to rerun after a new stable major.
- Verify cutoff is recorded at review start, immutable/non-backdatable, and decision due within seven calendar days.
- Verify a new stable major before Gate B decision invalidates the review; late decision requires a new cutoff; a new major after Gate B but before enablement requires revalidation.
- Check evidence freshness and release timing for loopholes or contradictory language.
- Confirm technical rules are explicitly attributed to D-TECH-07, not presented as Founder approval.

### N-02 — fourteen version/OS cells
- Confirm seven owner-approved browser/OS pairs × latest and previous stable = fourteen cells.
- Confirm exact core set on all fourteen cells.
- Confirm OS-dependent tests are explicitly enumerated and run on every applicable latest-stable OS pair.
- Confirm four exact family reference cells (Chrome/Windows, Edge/Windows, Firefox/Windows, Safari/macOS) and reference-only test set.
- Confirm previous-stable PASS has defined criteria; any required FAIL blocks Gate B; NOT TESTED disposition follows D-OWNER-07.
- Check allocation table headings and cell contents for contradictions.

### N-03 — both DST overlap occurrences
- Confirm TZ-02a…c each require two separate runs/events: earlier occurrence and later occurrence.
- Verify exact UTC instant for each run, no preselection, Save/Enter blocked until choice.
- Confirm TZ-02d pinned fixture and viewer-zone difference.
- Confirm TZ-02e fresh choice after changed ambiguous time.
- Confirm TZ-02f exact start/end fixtures, all four combinations, and invalid ordering rejection.
- Confirm all six offset/UTC pairs remain correct and contract/plan/decision record use UTC instant only, no occurrence column.

### N-04 — checkpoint resume
- Confirm §§1–5 are clearly historical and not operational instructions.
- Confirm active §8 resume command references exact C37 blobs, C36 review result and C37 next action.
- Confirm no active resume instruction still points to C31/C34 or stale blob IDs.

### LOW/INFO remediation and consistency
- L-A: test plan binding and Gate A criterion (1), plan review and separate Founder go-ahead.
- L-B: duplicate/stale contract wording, C35/C36 revision attribution, obsolete C3 note, stale C31 wording.
- L-C: previous-stable NOT TESTED exception record location, fields, expiry, FAIL disposition; preserve that matrix/version changes require Founder decision.
- L-D: distinguish Founder-approved D-OWNER-06/07 text from Technical Lead D-TECH-07/08/09.
- L-E: decision-record headings/supersession pointers and checkpoint C35 provenance wording.
- INFO-D: TZ-14 missing/unreadable manifest value blocks retry before Cloud request.
- Confirm INFO-A…C findings remain handled and no new contradictions were introduced.

## Required output
1. Verdict: PASS / PASS WITH CONDITIONS / FAIL.
2. Severity counts.
3. Provenance table with observed branch head, ancestry and exact blob IDs.
4. Findings with exact file/section/line, impact and concrete remediation.
5. Explicit disposition of N-01…N-04, L-A…L-E and INFO-D.
6. Gate A/Gate B recommendation. Do not claim either gate passed based on documentation review alone.

## Strict boundaries
Read-only only. No edits, commits, SQL, Supabase, DB, app code, Cloud Adapter, Production, PR, merge, deployment or Codex. No runtime PASS claims. Do not create or infer Founder approval. Distinguish facts from recommendations. Do not silently modify D-OWNER-01…07.
