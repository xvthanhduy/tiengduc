# SIERRA Calendar — End-of-Day Checkpoint

**Date:** 2026-12-20 (reconciled 2026-12-21)  
**Workstream:** SIERRA Calendar — Cloud V1  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Supabase project:** `gzfomoeyeqaeaubwmbmd` (**Development only**)  
**Overall status:** IN PROGRESS — C36 independent review PASS WITH CONDITIONS; C37 documentation remediation committed; C37 independent review pending

## 1. Historical progress (2026-12-20 to C35)

The following sections 1–5 preserve the historical checkpoint narrative. They are not the current resume instructions; use §8 for the authoritative current state and resume command.

### D02 — JSONB schema version constraint
- D02 forward migration was applied to the approved Development project using the verified migration blob `8133f4230cc2d88fca681af1a88700c91e157515`.
- Post-apply checks confirmed exactly one canonical constraint, validated successfully, with the intended `COALESCE(..., FALSE)` guard.
- No invalid rows, persistent test rows, or duplicate `_v2_check` constraint were found.
- Truth-table checks confirmed that only the intended numeric value `1` is accepted; missing, null, strings, other types and other values are rejected.
- Evidence/report: C27, commit `a640e05e2e6f1f19458a9090ece6a3152c50d3fb`, blob `a8375102144a65686310821d777479135adf3946`.

### D03 — Timezone contract
- C28 identified timezone semantics requiring further validation; its verdict was PARTIAL PASS.
- C29 independent review found the C28 contract not ready (FAIL), including cross-zone edit drift, DST overlap ambiguity, precision loss, identifier compatibility and missing gap/overlap policy.
- C30 produced an amendment design; D03 remained open.
- Owner approved two decisions:
  - Event timezone is immutable in V1 at both Adapter and DB layers; DB must reject direct authenticated API changes.
  - Browser/OS test matrix: Chrome on Windows/macOS, Edge on Windows, Firefox on Windows/macOS, Safari on macOS/iOS.
- C31 amended the canonical contract only. Contract blob is `fc3408856c5e34ccd484792c9ff03c789272bae3`; commit `a6fafea8e6cab7b9081edbe65632f8b333705ba7`.
- C32 independent Claude re-review returned **PASS WITH CONDITIONS** for static D03 contract readiness. Exact target blob and repository state were verified. No BLOCKER or HIGH findings were reported; 10 MEDIUM and 6 LOW findings remain.
- C32 confirms the former major C29 contract defects were addressed, but D03 is still OPEN and Cloud Adapter remains BLOCKED.

## 2. Historical open C32 conditions (superseded by later revisions)

1. **C-1 — Contract amendment (C33):** define changed-vs-unchanged editor fields; omit unchanged timestamps from UPDATE payloads to preserve PostgreSQL microseconds; define create-editor timezone switching; require explicit-offset/Z timestamps for Guest import; persist the confirmed import timezone for retries; correct the applied-migration status wording; incorporate applicable LOW clarifications.
2. **C-2 — Owner decision F-09:** decide fallback behavior when the browser-detected timezone is rejected by Development. Assistant recommendation is Option A: require a Timezone Fallback Picker, populated only with identifiers verified against Development; never silently substitute UTC or another zone.
3. **C-3 — Read-side resilience:** define behavior for stored timezone identifiers no longer supported by the runtime, so one event cannot invalidate an entire snapshot.
4. **C-4 — D03 test plan:** create a versioned test plan with named target locations (at least Vietnam, Germany and US Eastern), test IDs, platform selection and timezone database/version evidence policy.
5. **C-5 — DB enforcement:** separately design and independently review a forward-only SQL migration for timezone immutability, INSERT-scoped timezone membership validation, distinct SQLSTATE/message and the exact immutability invariant. Then run Development runtime tests IM-01…IM-12.
6. **C-6 — Runtime evidence:** execute TZ-01…TZ-10 and CDC-12 on the approved browser/OS matrix.

## 3. Historical decisions and boundaries (as of C32)

- D02 is APPLIED and its canonical constraint is VALIDATED on Development.
- D03 static contract review: PASS WITH CONDITIONS; D03 overall remains OPEN.
- Cloud Adapter: BLOCKED pending all required contract, owner-decision, SQL-review and runtime-evidence gates.
- D-OWNER-03 / F-09 was approved by the Founder on 2026-12-21. Per-environment verification remains open.
- No Cloud Adapter implementation, new SQL migration, DB schema/row change, Production access, PR, merge or deployment was performed as part of the C31/C32 review work.
- No `db push` or `migration repair`; do not edit already-applied migration history.
- Preserve Guest LocalStorage separation from Member Cloud data, existing Supabase client reuse, Floating Dock and Sticky Notes.
- Do not claim full schema no-change audit without complete before/after snapshots.
- Do not self-approve owner decisions or claim PASS without evidence.

## 4. Historical resume plan (superseded)

**First action:** independently review C34 and the versioned D03 test plan. F-09 policy was approved 2026-12-21; target-environment catalog/runtime verification remains open.

After that decision:
1. Prepare C33 contract amendment only; do not implement SQL or Cloud Adapter in the same step.
2. Verify the exact amended contract blob and perform an independent review.
3. Address the remaining C32 conditions in separately scoped, evidence-backed work packages.
4. Keep D03 OPEN and Cloud Adapter BLOCKED until all required gates are satisfied.

## 5. Historical resume command (superseded; do not reuse)

```text
SIERRA CALENDAR — RESUME FROM EOD CHECKPOINT 2026-12-20

Resume the SIERRA Calendar Cloud V1 work from the End-of-Day Checkpoint dated 2026-12-20 on branch feature/sierra-calendar-cloud-v1.

First, restate the current verified state and open gates:
- D02 is applied and verified on Development.
- C31 canonical timezone contract blob: fc3408856c5e34ccd484792c9ff03c789272bae3.
- C32 independent review: PASS WITH CONDITIONS; D03 remains OPEN.
- Cloud Adapter remains BLOCKED.
- D-OWNER-03 / F-09 approved 2026-12-21; per-environment verification remains pending.

F-09 was approved by the Founder on 2026-12-21 (D-OWNER-03): mandatory fallback picker for a target-database rejection; verify against each target catalog; never silently substitute.

Continue with C34 independent review and D03 test-plan review. No SQL or Adapter implementation is authorized. Preserve all SIERRA Calendar governance boundaries: Development only; no Production access; no Cloud Adapter implementation; no SQL/DB changes; no db push or migration repair; no PR/merge/deploy; no Codex unless newly authorized. Do not edit applied migration history. Do not claim PASS without evidence.
```

**Checkpoint state:** IN PROGRESS — F-09 approved; C34 review, test-plan approval, SQL design/review and runtime evidence remain open.


## 6. Founder decisions recorded on 2026-12-21

- **D-OWNER-05:** Ratified D-TECH-04. Gate A creates eligibility to begin scoped Adapter implementation; separate explicit Founder go-ahead is required before work starts. Gate A is not Cloud Sync/merge/release authorization.
- **D-OWNER-06:** Approved latest and previous stable browser major policy for every D-OWNER-02 matrix pair on supported OS releases.
- **D-OWNER-07:** Latest stable must PASS for every pair. Previous stable may be NOT TESTED only with case-specific written Founder exception. FAIL is not NOT TESTED. Evidence freshness: 30 days; rerun after new stable major/material timezone change.
- **D-OWNER-04:** For DST overlaps, show both occurrences with offsets and UTC instants; require explicit user choice; no default. Unchanged event time preserves its original instant.
- Test plan: `docs/calendar/d03-timezone-test-plan-v1.md`; C35 independent review must bind exact contract and plan blobs.

**Current authorization:** No Adapter implementation has been authorized to start. Gate A must pass first, then a separate explicit Founder go-ahead is required. D03 remains OPEN; Cloud Adapter remains BLOCKED.


## 7. C35 and C36 review history — 2026-12-21

- C35 independent review: **PASS WITH CONDITIONS — 0 blocker, 0 high, 4 MEDIUM, 3 LOW, 1 INFO**. The C35 reviewer observed repository blobs; the C35 prompt had not supplied expected blob IDs, so those IDs were observed, not matched against an expected provenance manifest.
- C35 M-01…M-04 and L-01…L-03 are being addressed in C36 documentation-only scope. No runtime PASS is claimed.
- C36 updates: Gate A eligibility wording and current-contract review binding; latest-stable Gate B UTC cutoff, Safari/ESR handling, material-change owner and browser evidence freshness; per-cell mandatory case allocation; expanded TZ-02 overlap cases including Berlin, New York and Lord Howe; decision-record supersession and labels.
- C36 exact contract blob: `468b2dd8db0235f59289fbe01c5cd9405d17a2c9` (final C36 text-hygiene correction).
- C36 exact test-plan blob: `ec225cd1cf36d40515eea7e9d661398a9dfbfe95`.
- C36 exact decision-record blob: `5c478dd17d5a79386b99749a8cead5a7ed82f296`.
- The C36 review prompt will bind these exact blobs. The reviewer must verify branch ancestry and file blobs before assessing content.

**Current gates:** Gate A NOT PASSED; Gate B NOT PASSED; D03 runtime evidence OPEN; Cloud Adapter BLOCKED. Gate A remains eligibility only and still requires a separate explicit Founder go-ahead before Adapter implementation. No SQL/DB, app code, Adapter, Production, PR, merge or deployment work is authorized by C36.

**Next action:** obtain an independent, read-only C36 review of the exact blobs above. Resolve any findings before declaring Gate A eligible. Do not collect TZ-09 evidence until the C36 browser-version and per-cell test rules have been independently accepted.


## 8. Current state after C36 independent review and C37 remediation

### C36 independent review

- Verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 4 MEDIUM, 5 LOW, 4 INFO**.
- Provenance: C36 report verified head `7dc1b9b9cceb62273bf9f3605e99f82acf13e810`, direct parent `2c77d836ec1c5b13dcabb4faf292fc0d1c21f386`, and four expected blobs. The report is `c36-independent-documentation-and-gate-review-v1.md` supplied by Founder.
- M-01 CLOSED. Remaining findings N-01…N-04 and L-A…L-E / INFO-D are addressed in C37 documentation proposal, except any matter explicitly identified as requiring separate Founder decision.

### C37 documentation remediation

- N-01: D-TECH-07 removes the post-cutoff grandfathering carve-out. Cutoff is immutable and recorded at Gate B review start; decision due within 7 calendar days; any new stable major before decision invalidates the review; revalidation required if a new major appears after Gate B but before enablement. This preserves D-OWNER-07 without narrowing it.
- N-02: D-TECH-08 and the test plan define fourteen version/OS cells, a core set for latest and previous stable, OS-dependent cases on every latest-stable OS pair, and four named browser-family reference cells.
- N-03: TZ-02a…c require two separate runs per zone, one for each occurrence. TZ-02d and TZ-02f now have pinned fixtures; TZ-02e/f require explicit choices and Save blocking.
- N-04: §§1–5 are marked historical; this §8 is the current state and resume command.
- L-A…L-E and INFO-D are included in the C37 hygiene pass; C37 independent review must verify exact final blobs.

### Exact C37 document blobs (before checkpoint/prompt final binding)

- Contract: `b6cac8d7c2ce38ca6ae423e7767a034ec35150e1`.
- D03 test plan: `d5be16981773bc3bd81067212d4ff0398b073358`.
- Decision record: `a9b334b6558ef0d1c9e7ede896c5fbc6fc485072`.

### Current gates and authority

- Gate A: **NOT PASSED**. Forward SQL migration is not designed/reviewed/applied; IM-01…IM-12 have not been executed with evidence. Gate A contract review and plan review must apply to exact current blobs.
- Gate B: **NOT PASSED**. No complete TZ-01…TZ-17, CDC-01…CDC-14, browser matrix, catalog/fallback, security/RLS/CAS or regression evidence.
- D03: OPEN. Cloud Adapter: BLOCKED.
- No Adapter implementation, SQL/DB change, Production access, PR, merge or deployment is authorized. Development only after separate authorization; no db push/migration repair; do not edit applied migration history; no Codex unless newly authorized.

### Current resume command

```text
SIERRA CALENDAR — RESUME AFTER C36 REVIEW / C37 REMEDIATION

Repository: xvthanhduy/tiengduc
Branch: feature/sierra-calendar-cloud-v1

C36 independent review: PASS WITH CONDITIONS (0 blocker, 0 high, 4 MEDIUM, 5 LOW, 4 INFO). Provenance verified at head 7dc1b9b9cceb62273bf9f3605e99f82acf13e810. M-01 closed. Review report: c36-independent-documentation-and-gate-review-v1.md.

Review the current C37 documentation blobs, not C31/C34 or earlier versions:
- Contract: ceaf404141f84db425d6c2cb0a8e87c2b512797e
- D03 test plan: 164787083183a8b23d21905cf6c5e56b89cda220
- Decision record: b9d7e6d46bcbc3b31ba98d683a5383c93777d360

C37 addresses N-01…N-04 and L-A…L-E/INFO-D. Obtain an independent read-only review of the exact current contract, plan, decision record and checkpoint blobs. Verify branch ancestry and blob IDs before content review. Do not claim PASS without evidence.

Current gates: Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED. Gate A still requires an independently reviewed forward SQL design, separate authorization for Development application, and IM-01…IM-12 runtime evidence. Passing Gate A creates eligibility only; separate explicit Founder go-ahead is required before Adapter implementation.

Strict boundaries: no Adapter implementation; no SQL/DB/Supabase changes; no Production; no db push or migration repair; no PR/merge/deploy; no Codex unless newly authorized. Preserve Guest/Member separation, reuse existing Supabase client, Floating Dock and Sticky Notes. Do not edit applied migrations. No runtime PASS without evidence.
```

**Next action:** complete a C37 independent read-only review of exact blobs; do not begin Gate A SQL or browser evidence work until the documentation review is resolved and separately authorized.
