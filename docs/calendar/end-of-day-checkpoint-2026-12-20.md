# SIERRA Calendar — End-of-Day Checkpoint

**Date:** 2026-12-20 (reconciled 2026-12-21)  
**Workstream:** SIERRA Calendar — Cloud V1  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Supabase project:** `gzfomoeyeqaeaubwmbmd` (**Development only**)  
**Overall status:** IN PROGRESS — C40 review of C39 revision 1: FAIL; C42 review of C39 revision 2: PASS WITH CONDITIONS (not accepted for drafting); C44 review of C39 revision 3: FAIL (3 HIGH, 2 MEDIUM, 1 LOW); C46 review of C39 revision 4: FAIL (1 HIGH, 1 MEDIUM); C47 documentation remediation committed (C39 revision 5, REMEDIATED — PENDING INDEPENDENT REVIEW); independent review C48 pending; D-C41-01, D-C41-02, D-C43-01 and CA-01 OPEN

## 1. Historical progress (2026-12-20 to C35)

The following sections 1–7 preserve the historical checkpoint narrative. They are not the current state or resume instructions, and no “next action”, “current gates” or “current authorization” line in §§1–7 is current; use §8 for the authoritative current state and resume command.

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


## 6. Historical: Founder decisions recorded on 2026-12-21 (summary; authoritative text is in `docs/calendar/d03-owner-and-technical-decisions-v1.md`)

- **D-OWNER-05:** Ratified D-TECH-04. Gate A creates eligibility to begin scoped Adapter implementation; separate explicit Founder go-ahead is required before work starts. Gate A is not Cloud Sync/merge/release authorization.
- **D-OWNER-06:** Approved latest and previous stable browser major policy for every D-OWNER-02 matrix pair on supported OS releases.
- **D-OWNER-07:** Latest stable must PASS for every pair. Previous stable may be NOT TESTED only with case-specific written Founder exception. FAIL is not NOT TESTED. Evidence freshness: 30 days; rerun after new stable major/material timezone change.
- **D-OWNER-04:** For DST overlaps, show both occurrences with offsets and UTC instants; require explicit user choice; no default. Unchanged event time preserves its original instant.
- Test plan: `docs/calendar/d03-timezone-test-plan-v1.md`; (historical) C35 independent review was to bind exact contract and plan blobs.

**Authorization at that time (historical; see §8):** No Adapter implementation has been authorized to start. Gate A must pass first, then a separate explicit Founder go-ahead is required. D03 remains OPEN; Cloud Adapter remains BLOCKED.


## 7. Historical: C35 and C36 review history — 2026-12-21 (superseded)

- C35 independent review: **PASS WITH CONDITIONS — 0 blocker, 0 high, 4 MEDIUM, 3 LOW, 1 INFO**. The C35 reviewer observed repository blobs; the C35 prompt had not supplied expected blob IDs, so those IDs were observed, not matched against an expected provenance manifest.
- C35 M-01…M-04 and L-01…L-03 are being addressed in C36 documentation-only scope. No runtime PASS is claimed.
- C36 updates: Gate A eligibility wording and current-contract review binding; latest-stable Gate B UTC cutoff, Safari/ESR handling, material-change owner and browser evidence freshness; per-cell mandatory case allocation; expanded TZ-02 overlap cases including Berlin, New York and Lord Howe; decision-record supersession and labels.
- C36 exact contract blob: `468b2dd8db0235f59289fbe01c5cd9405d17a2c9` (final C36 text-hygiene correction).
- C36 exact test-plan blob: `ec225cd1cf36d40515eea7e9d661398a9dfbfe95`.
- C36 exact decision-record blob: `5c478dd17d5a79386b99749a8cead5a7ed82f296`.
- The C36 review prompt will bind these exact blobs. The reviewer must verify branch ancestry and file blobs before assessing content.

**Gates at that time (historical; see §8):** Gate A NOT PASSED; Gate B NOT PASSED; D03 runtime evidence OPEN; Cloud Adapter BLOCKED. Gate A remains eligibility only and still requires a separate explicit Founder go-ahead before Adapter implementation. No SQL/DB, app code, Adapter, Production, PR, merge or deployment work is authorized by C36.

**Next action (SUPERSEDED — historical C36 instruction; completed by the C36 review; do not act on it):** obtain an independent, read-only C36 review of the exact blobs above. Resolve any findings before declaring Gate A eligible. Do not collect TZ-09 evidence until the C36 browser-version and per-cell test rules have been independently accepted.


## 8. Current state after C46 review and C47 remediation of the C39 forward SQL design

### C36 independent review (history)

- Verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 4 MEDIUM, 5 LOW, 4 INFO**.
- Provenance: C36 report verified head `7dc1b9b9cceb62273bf9f3605e99f82acf13e810`, direct parent `2c77d836ec1c5b13dcabb4faf292fc0d1c21f386`, and four expected blobs. The report is `c36-independent-documentation-and-gate-review-v1.md` supplied by Founder.
- M-01 CLOSED. Remaining findings N-01…N-04 and L-A…L-E / INFO-D are addressed in C37 documentation proposal, except any matter explicitly identified as requiring separate Founder decision.

### C37 documentation remediation (history)

- N-01: D-TECH-07 removes the post-cutoff grandfathering carve-out. Cutoff is immutable and recorded at Gate B review start; decision due within 7 calendar days; any new stable major before decision invalidates the review; revalidation required if a new major appears after Gate B but before enablement. This preserves D-OWNER-07 without narrowing it.
- N-02: D-TECH-08 and the test plan define fourteen version/OS cells, a core set for latest and previous stable, OS-dependent cases on every latest-stable OS pair, and four named browser-family reference cells.
- N-03: TZ-02a…c require two separate runs per zone, one for each occurrence. TZ-02d and TZ-02f now have pinned fixtures; TZ-02e/f require explicit choices and Save blocking.
- N-04: §§1–5 are marked historical; this §8 is the current state and resume command.
- L-A…L-E and INFO-D are included in the C37 hygiene pass; C37 independent review must verify exact final blobs.

### C37 documentation blobs (history; reviewed by C37)

- Contract: `c1bdd2dfe4140610e68f70968a696d31a38e0e73`; D03 test plan: `d5be16981773bc3bd81067212d4ff0398b073358`; decision record: `a9b334b6558ef0d1c9e7ede896c5fbc6fc485072`; checkpoint: `8faf34e47badfd50df3abb90b752ea3b9b538c8a`. Reviewed head `78ab20c969ab8d15dc6300ea990b8101c3348694`.

### C37 independent review

- Verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 0 MEDIUM, 6 LOW, 5 INFO**. Report: `c37-independent-c36-remediation-review-v1.md`. All C36 MEDIUM findings N-01…N-04 CLOSED; L-A…L-E and INFO-D CLOSED or reduced to residuals P-01…P-06 (LOW) and I-01…I-05 (INFO).

### C38 documentation remediation (documentation-only)

- P-01: Technical Lead scope clarification. Post-enablement revalidation cadence and exception expiry/renewal after Cloud Sync enablement are outside Gate B V1 scope and require a separate Founder decision before adoption. “No post-cutoff release is grandfathered” is qualified to “before Cloud Sync enablement”. D-OWNER-07 and the pre-enablement rules are unchanged; no Founder decision is created or implied.
- P-02: Technical Lead interpretation. The 30-calendar-day freshness window is measured at the actual Gate B decision timestamp, not the cutoff; stale evidence is refreshed before deciding. Recorded in the decision record, test plan and contract. Cutoff and 7-day window unchanged.
- P-03: test plan §9 table lists the OS-dependent set on every latest-stable row and the reference set as TZ-10, TZ-11, TZ-13, TZ-14, TZ-15 (TZ-12 stays core).
- P-04: Founder D-OWNER-07 freshness bullet added verbatim to the plan; plan freshness block relabelled D-TECH-07/08 (Technical Lead).
- P-05: exception record location is `docs/calendar/d03-owner-and-technical-decisions-v1.md` or a versioned ledger linked from it.
- P-06: contract status lines updated to C38; checkpoint §§1–7 marked historical; old C36 next action marked superseded.
- I-01…I-05: line-number references replaced by heading references; revision-labelled headings clarified; stable-major identification by official stable-channel announcement/release notes; TZ-02e pinned fixture (Berlin 02:30 → 02:45, `00:45Z`/`01:45Z`); TZ-02f rejection before any request with input retained; contract TZ-14 aligned; TZ-08 overlap explained; D-TECH-07/08 (C36, revised C37) and D-TECH-09 (C37) attribution corrected.

### Exact C38 document blobs (checkpoint cannot name its own blob; see the C38 review prompt)

- Contract `docs/calendar/cloud-data-contract-v1.md`: `a13625a5e42b992f337ddc81c14ed5e7f89a0766`.
- D03 test plan `docs/calendar/d03-timezone-test-plan-v1.md`: `56899aa5f40c32a6c97cac975065d2b73eecded9`.
- Decision record `docs/calendar/d03-owner-and-technical-decisions-v1.md`: `0fc9edc2137f815bf9a535e1856505de22be90cc`.

### Current gates and authority

- C38 independent review: **PASS — C38 documentation remediation accepted**. Provenance verified at head `37fa7e35225e552c0ff8019c2decbba16a3cdce6`; all five expected blobs matched; P-01…P-06 and I-01…I-05 closed.
- C39 forward SQL design revision 1: blob `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0`, commit `24c60b9ef5f00bd8d701094384f358bcab315c40`.
- C40 independent read-only review of C39 revision 1 (reviewed head `3842a984b0955d6027ae43d41ae7133bd305e5c9`; C39, contract, test plan, C17 and D02 blobs matched): **FAIL — 0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO**. Report `c40-independent-c39-forward-sql-design-review-v1.md`, supplied by the Founder. HIGH: H-01 guard not on the final row; H-02 upsert runs INSERT membership on rows that resolve to UPDATE; H-03 trigger bypass / enforcement boundary unaddressed. The verdict stands; C41 does not change it.
- C41 documentation remediation (commits `e010e9c`, `8d4b20d`; history): C39 revised to revision 2, blob `9898a8ea348d50d3f504cb4a402249896d9d675b` — one `AFTER INSERT OR UPDATE FOR EACH ROW` guard (`calendar_events_timezone_guard`), conditional final-row invariant with explicit preconditions, enforcement-boundary section, `PZ001` / `Calendar event timezone is immutable` adopted as design value, lock-first replacement sequence, exact pre/postconditions, function security/ACL, extended IM-01…IM-12 sub-cases bound to test plan blob `56899aa5…` §6, manifest E-01…E-16 with exact delta, recovery/ambiguity/history rules. Record: `docs/calendar/c41-remediation-record-v1.md` (blob named in the C41 review prompt). Proposed statuses (superseded by C42, see next bullet): H-01, H-02 CLOSED-DESIGN; H-03 OPEN-DECISION; M-01, M-05, M-06 CLOSED-DESIGN; M-02, M-03, M-04, M-07 OPEN-EVIDENCE; L-01, L-03, L-04, L-05 CLOSED-DESIGN; L-02 OPEN-EVIDENCE; L-06 OPEN-DECISION. No runtime test executed; no SQL migration created.
- Open decisions (none made): **D-C41-01** guard enable mode (`ENABLE` / `ENABLE ALWAYS` / `ENABLE ALWAYS` with replica-mode INSERT exemption) — Founder/Technical Lead; **D-C41-02** acceptance of the contract §6 enforcement-boundary reading — Founder; **D-C43-01** whether to revoke `TRIGGER`, `TRUNCATE` and/or `REFERENCES` on `calendar_events` from `service_role` (and in which migration) — Founder; **CA-01** contract vs DR-runbook statement of drifted-identifier re-insert/restore consequences, using the corrected C39 rev. 3 §5.6/§10 content — Founder.
- **Evidence prerequisite for D-C41-01 (C43, C42 N-10):** D-C41-01 may be recorded only after read-only Development evidence E-07, E-10, E-12 and the N-01/N-02/N-04 evidence (E-17, E-18, E-19 in C39 rev. 3 §9.2) has been collected under separate Founder authorization and assessed, unless the Founder explicitly waives a named item in writing. The same evidence informs D-C41-02 and D-C43-01. Collecting that evidence is **not** authorized by this checkpoint.
- C42 independent read-only review of C39 revision 2 / C41 (reviewed head `8d4b20d89412a988f5eba6de9db764ddedbd6d6f`; all expected blobs matched): **PASS WITH CONDITIONS — new findings 0 BLOCKER, 0 HIGH, 3 MEDIUM (N-01 SECURITY DEFINER paths, N-02 `TRIGGER` privilege / `service_role` grants, N-04 restore and replication semantics), 6 LOW, 2 INFO**. Report `docs/calendar/c42-independent-c41-remediation-review-v1.md`, blob `f0483bed637f059d29747e8c9c5a6bbde4477486`, committed as `6dc0d060499a0e6d3827854d325a788d44d7f244` (parent `8d4b20d`). C40 findings after C42: 15 CLOSED; H-03, L-06 OPEN — DECISION; M-02, M-03, M-04, M-07, L-02 OPEN — EVIDENCE. Revision 2 not accepted for migration drafting until conditions C-1…C-4 are met.
- C43 documentation remediation (commit `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8`, parent `6dc0d06`; history): C39 revised to **revision 3**, blob `6c3431df425d9825d0969771e6d7d6a7f20a97de` — SECURITY DEFINER / `proconfig` escalation analysis across all schemas with new evidence E-17 and PC-17 (N-01); seven-privilege table-privilege matrix, memberships, `SET ROLE` paths, default privileges and trigger-creation ability with new evidence E-18, PC-18, PC-P12, and a separate Founder decision D-C43-01 on revoking `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role` (no revoke added to the migration) (N-02); corrected restore and replication semantics (full vs data-only restore, `ENABLE TRIGGER ALL` downgrade of `ENABLE ALWAYS`, `set_version` resets on trigger-enabled loads, Supabase documented restore paths vs project evidence, logical replication) with E-19, PC-P11, post-restore M-R and periodic M-P verification, RH-06…RH-09 (N-04); LOW/INFO corrections N-03, N-05, N-06, N-09, N-11; IM-04g/h, IM-09c/d, IM-10g…i (N-05, N-08). D03 test plan clarified for N-07 and N-08e, blob `9668050ed4ac9e7800b560674cff9536d1464852` (canonical contract unchanged). Record: `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` (blob `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb`); focused review prompt: `docs/calendar/c43-claude-independent-review-prompt-v1.md`. No runtime evidence exists; no finding is CLOSED on the basis of an unexecuted query or test.
- C44 independent review of C39 revision 3 (produced outside this repository and supplied by the Founder; committed verbatim by C45 as `docs/calendar/c44-independent-review-report-v1.md`, blob `355383c68b3e38446f8f3e8bb84383fde30ee60f`): **FAIL — 0 BLOCKER, 3 HIGH, 2 MEDIUM, 1 LOW**. C44-H-01 indirect (trigger-mediated) SECURITY DEFINER reachability not covered by the classification rule; C44-H-02 PC-17/PC-18 missing from the operational precondition sequence (§7.1 step 5); C44-H-03 PC-17/PC-18 digests do not bind the effective security boundary; C44-M-01 E-17 trigger attachment mapping; C44-M-02 TQ-01 needs project-specific restore evidence; C44-L-01 `pg_dump` post-data wording. Revision 3 not accepted for migration drafting. No Founder decision was made in C44; in particular no revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES` from `service_role` was approved.
- C45 documentation remediation (commit `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4`, parent `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8`; history): C39 revised to **revision 4**, blob `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` — §5.4 rewritten as a reproducible reachability methodology across direct EXECUTE, trigger-mediated, event-trigger, scheduled-job, nested, RI, implicit-expression, platform-service and privileged execution, with protected operations PO-1…PO-7, classification OUT-OF-BOUNDARY / NOT-A-PATH / BYPASS-PATH / UNKNOWN (UNKNOWN and BYPASS-PATH blocking; nothing classified outside the boundary on absent EXECUTE alone) and the reachability matrix (rows RM-01…RM-04 from source, all UNKNOWN) (C44-H-01); E-17 restructured into sub-items E-17a…E-17k with an explicit trigger → table → function → owner → invoking-role map (C44-M-01); §7.1 rewritten as phases P0…P5 evaluating PC-01…PC-18 and PC-E three times (M0-draft, M0-final, in-transaction), with PASS/FAIL/BLOCKED recording and re-evaluation rules (C44-H-02); new §8.3 digests D-17 and D-18 with canonical datasets over all roles, deterministic ordering, serialization, NULL marker, UTF-8, SHA-256, comparison procedure, UNAVAILABLE handling and limitations L-1…L-8, new PC-P13 (C44-H-03); TQ-01 kept OPEN pending project-specific restore evidence (C44-M-02); §5.1/§5.6 `pg_dump` section wording corrected (C44-L-01). Record: `docs/calendar/c45-c39-revision-4-remediation-record-v1.md`; review prompt: `docs/calendar/c46-claude-independent-review-prompt-v1.md` (both blobs named in the prompt and the C45 final report). All C44 findings: **REMEDIATED — PENDING INDEPENDENT REVIEW**; none CLOSED. D03 test plan unchanged (still names C39 revision 3; must be re-bound to the accepted revision before any IM case, TR-01). C45 record blob `2d7df0dcc57e00935e1020279f8e005ef1391f22`; C46 prompt blob `da8f748775df27464fe8f2ba9908efbc19aff80f`.
- C46 independent review of C39 revision 4 (produced outside this repository and supplied by the Founder; committed verbatim by C47 as `docs/calendar/c46-independent-review-report-v1.md`; reviewed commit `5f8f8fd`, provenance PASS): **FAIL — 0 BLOCKER, 1 HIGH, 1 MEDIUM, 0 LOW, 0 INFO**. C46-H-01: D-17 `F17` does not bind `pg_proc.prosqlbody` (SQL-standard bodies) or `pg_proc.proargdefaults` (argument defaults), and E-17f ties call extraction to `sha256(prosrc)` only; PC-17 must remain BLOCKED. C46-M-01: D-17 external components (`J17`, `PX17`, `PS17`) are compared at P3 but not revalidated for P3→P4; the same-session-window rule is not a control. C46 reviewer statuses of the C44 findings: C44-H-01 and C44-H-03 OPEN — TECHNICAL; C44-H-02, C44-M-01, C44-M-02 OPEN — EVIDENCE; C44-L-01 CLOSED. TR-01 deferral accepted only on the condition that no IM case is executed against the Revision 3 reference. Revision 4 not accepted for migration drafting. No Founder decision made.
- C47 documentation remediation (this commit, parent `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4`): C39 revised to **revision 5** (blob named in the C48 prompt and the C47 final report; this checkpoint is committed in the same commit) — limited to C46-H-01 and C46-M-01 and the related recheck. `F17` binds raw and deparsed digests of `prosqlbody` and `proargdefaults`, `pronargdefaults`, `body_form` and the other execution-relevant `pg_proc` columns (column coverage table); per-function definition digest `fdef_sha256`; new reference component `PD17` (`pg_depend` edges of SQL-standard bodies, defaults, support functions, transforms); argument-default calls placed in the caller's frame; E-17f extracts call references from string bodies, SQL-standard bodies and defaults; body reviews tied to `fdef_sha256`; `quote_all_identifiers = off` pinned; dataset version `c47-v2`; RH-05/RH-10 negative tests; L-9 (C46-H-01). New §8.3.8 control EXT-C for P3→P4: freeze EXT-C1, re-read #2b immediately before `BEGIN`, re-read #4 immediately after `COMMIT`, change-log corroboration EXT-C4; PC-17 recorded as PC-17-DB and PC-17-EXT, PC-17-EXT BLOCKED while EXT-C is not accepted or EXT-C4 is unavailable; TQ-09 (C46-M-01). Record: `docs/calendar/c47-c39-revision-5-remediation-record-v1.md`; review prompt: `docs/calendar/c48-claude-independent-review-prompt-v1.md`. Both C46 findings: **REMEDIATED — PENDING INDEPENDENT REVIEW**; none CLOSED; C44 statuses not upgraded. D03 test plan unchanged (TR-01 OPEN). No Supabase access requested; P0 not started.
- C39 forward SQL design status: **DRAFT REVISION 5 — REMEDIATED, PENDING INDEPENDENT REVIEW (C48); NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION**.
- Gate A: **NOT PASSED**. Forward SQL design revision 1 failed independent review (C40); revision 2 passed only with conditions (C42); revision 3 failed independent review (C44); revision 4 failed independent review (C46); revision 5 is not yet reviewed; no forward migration has been created, reviewed or applied; IM-01…IM-12 have not been executed with evidence. Gate A criterion (1) must be satisfied for the exact current contract blob (now `a13625a5e42b992f337ddc81c14ed5e7f89a0766`).
- Gate B: **NOT PASSED**. No TZ-01…TZ-17, CDC-01…CDC-14, browser matrix, catalog/fallback, security/RLS/CAS or regression evidence. No Gate A or Gate B evidence collection was started in C38.
- D03: OPEN. Cloud Adapter: BLOCKED. Even after Gate A, a separate explicit Founder go-ahead is required before Adapter implementation.
- No Adapter implementation, SQL migration, SQL/DB change, Development database operation, Production access, PR, merge or deployment is authorized. Development only after separate authorization; no db push/migration repair; do not edit applied migration history; no Codex unless newly authorized.

### Current resume command

```text
SIERRA CALENDAR — RESUME AFTER C46 REVIEW / C47 REMEDIATION

Repository: xvthanhduy/tiengduc
Branch: feature/sierra-calendar-cloud-v1

C40: C39 revision 1 FAIL. C42: C39 revision 2 PASS WITH CONDITIONS (conditions C-1..C-4). C44: C39 revision 3 FAIL (0 BLOCKER, 3 HIGH, 2 MEDIUM, 1 LOW), report blob 355383c68b3e38446f8f3e8bb84383fde30ee60f. C46: C39 revision 4 (blob e0344c5ec31c15144fc885ac3e846bb56e5ca8a5, commit 5f8f8fd) FAIL (0 BLOCKER, 1 HIGH, 1 MEDIUM): C46-H-01 prosqlbody/proargdefaults missing from D-17; C46-M-01 D-17-EXT not revalidated between P3 and P4.

C47 documentation remediation revised C39 to revision 5. Review the C47 blobs:
- C39 design revision 5, C46 report (Founder-supplied, committed verbatim), C47 remediation record and this checkpoint: see docs/calendar/c48-claude-independent-review-prompt-v1.md
- C39 design revision 4 (history): e0344c5ec31c15144fc885ac3e846bb56e5ca8a5
- D03 test plan (unchanged): 9668050ed4ac9e7800b560674cff9536d1464852
- Contract (unchanged): a13625a5e42b992f337ddc81c14ed5e7f89a0766

Obtain a fresh independent read-only review (C48) of C39 revision 5 against C46 using docs/calendar/c48-claude-independent-review-prompt-v1.md. Verify branch ancestry and blob IDs before content review. C46-H-01 and C46-M-01 are REMEDIATED — PENDING INDEPENDENT REVIEW, not CLOSED; C46 statuses of the C44 findings stand until C48 reassesses them. TR-01 OPEN: no IM case against the Revision 3 reference. D-C41-01, D-C41-02, D-C43-01 and CA-01 remain OPEN; do not invent them. D-C41-01 requires E-07, E-10, E-12, E-17, E-18, E-19 evidence first unless the Founder explicitly waives a named item. PC-17/PC-18 must pass at P0 (M0-draft) before any migration drafting.

Current gates: Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED; migration drafting NOT AUTHORIZED; Development DB access NOT AUTHORIZED. No migration drafting until C42 conditions C-1..C-4 are met (C-1 now requires acceptance of revision 5 by C48). Gate A still requires an independently reviewed forward SQL design, separate authorization for Development application, and IM-01…IM-12 runtime evidence. Passing Gate A creates eligibility only; separate explicit Founder go-ahead is required before Adapter implementation.

Strict boundaries: no SQL migration; no SQL execution; no Supabase/database access (including read-only inventory); no role, grant, ACL, policy, trigger or function change; no Adapter implementation; no Production; no db push or migration repair; no PR/merge/deploy; no force-push; no Codex unless newly authorized. Preserve Guest/Member separation, reuse existing Supabase client, Floating Dock and Sticky Notes. Do not edit applied migrations. No runtime PASS without evidence.
```

**Next action:** fresh independent read-only review C48 of C39 revision 5 against C46, using `docs/calendar/c48-claude-independent-review-prompt-v1.md`. Only after C48 accepts the design, and only under separate Founder authorization, read-only Development evidence M0-draft (C39 rev. 5 phase P0: E-01…E-19, D-17/D-18, reachability matrix). Supabase access is not requested by C47. Founder/Technical Lead decisions D-C41-01, D-C41-02, D-C43-01 and CA-01 remain OPEN; D-C41-01 must not be recorded before its evidence prerequisites are met unless the Founder explicitly waives them. No SQL migration creation/application, SQL execution, database access, role/grant/trigger change, Adapter work or Gate B evidence collection is authorized by C45 or C47.
