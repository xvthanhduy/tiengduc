# C36 — Independent Documentation and Governance Review

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Review mode:** Independent, read-only. Do not edit files or create commits.

## Exact expected provenance

Review only these exact blobs:

| Artifact | Path | Expected blob |
|---|---|---|
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `ffa83e9a3603567dbd47314bc767c1dea7ea7bf0` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `ec225cd1cf36d40515eea7e9d661398a9dfbfe95` |
| Owner/technical decision record | `docs/calendar/d03-owner-and-technical-decisions-v1.md` | `5c478dd17d5a79386b99749a8cead5a7ed82f296` |
| End-of-day checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `700fb008c9904d60deb4854a2689643c4a2eaea6` |

The branch head immediately before this prompt update was committed: `9f219792bc58691260163134008b64eb74631823`. Verify that the prompt commit is a descendant of this head. Verify that all four blobs are present at the reviewed branch head and that the prompt commit is a descendant. If any blob differs, stop and report provenance mismatch; do not review a substitute version.

## Scope

Independently review the C36 response to C35 findings M-01…M-04 and L-01…L-03. Verify cross-document consistency and whether the amendments are precise, testable and compatible with the already Founder-approved D-OWNER-04…07 decisions.

### 1. M-01 — Gate A wording and review binding
- No remaining normative statement says Gate A “permits” implementation.
- Gate A makes implementation eligible only; separate explicit Founder go-ahead remains required.
- Gate A criterion (1) requires independent review, with no blocking finding, of the contract blob current when Gate A is assessed—not the C34 blob.
- Contract, D-TECH-04, decision record, test plan and checkpoint agree.
- No text implies C36 authorizes Adapter work, SQL/DB changes, merge, deployment or Production.

### 2. M-02 — browser version policy
- Latest stable reference point is unambiguous and consistent: vendor official stable channel at Gate B review cutoff (UTC).
- Release-after-cutoff handling is clear and does not undermine freshness.
- Firefox ESR treatment is explicit.
- Safari major/OS compatibility and previous-major exception handling are internally consistent and preserve D-OWNER-07 Founder exception requirements.
- Material timezone implementation change has a named decision owner and objective evidence criteria.
- Check the practical interaction between the 30-day evidence window, release cutoff and rerun triggers.

### 3. M-03 — per-cell test allocation and freshness
- Every browser/OS cell has a defined mandatory core set.
- Reference-cell allocation for remaining cases is explicit and OS-dependent behavior is not under-tested.
- The evidence ledger can demonstrate exact test IDs per cell.
- Freshness applies to all browser-executed evidence relied upon for Gate B, not only TZ-09.
- Confirm no contradiction with Gate B's requirement to complete TZ-01…TZ-17.

### 4. M-04 — TZ-02 DST overlap assertions
- Verify pinned Berlin, New York and Lord Howe dates, offsets and UTC instants.
- No preselection; Save/Enter blocked until explicit choice.
- Both choices are persisted and verified.
- Existing event stored at second occurrence remains unchanged without prompt/re-resolution.
- A changed ambiguous value requires a fresh choice.
- Start and end choices are independent.
- Confirm contract, plan and decision record describe the same storage semantics (UTC instant; no separate occurrence field).

### 5. C35 LOW findings and document hygiene
- L-01: Founder exception storage/expiry and previous-stable FAIL disposition. Identify any remaining ambiguity without inventing Founder approval.
- L-02: superseded authority statement, Founder-approved labels, C34/C35 provenance labels.
- L-03: stale/superseded text, old C31/C34 references, duplicate wording and obsolete statements.
- Verify the checkpoint accurately describes C35 result, C36 scope and current blocked state.

## Required review output

1. Verdict: PASS / PASS WITH CONDITIONS / FAIL.
2. Counts by severity: BLOCKER, HIGH, MEDIUM, LOW, INFO.
3. Provenance table with exact observed blobs and reviewed branch head.
4. Findings with exact file/section/line references, impact and concrete fix.
5. Explicit confirmation whether M-01 is closed and whether the C36 documents are internally consistent.
6. Gate status recommendation. Do not claim Gate A or Gate B passed based on documentation review alone.

## Strict boundaries

Read-only review only. No edits, commits, SQL, Supabase, DB, app code, Cloud Adapter, Production, PR, merge, deployment or Codex. Do not claim runtime evidence or PASS for any unexecuted test. Do not reinterpret or silently change Founder-approved decisions. Distinguish confirmed document facts from recommendations.
