# C48 — Independent Read-only Review of C39 Revision 5 (C47 Remediation of C46)

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** fresh, independent, read-only PostgreSQL design / security / governance review. Do not rely on any earlier conversation, summary or the C47 author's statements. Do not assume any C47 change is correct. The reviewer must not have authored C39, C41, C43, C45 or C47.

## 1. Inputs

- C46 review report: `docs/calendar/c46-independent-review-report-v1.md` (Founder-supplied; committed verbatim by C47). Verdict on C39 Revision 4: **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM, 0 LOW, 0 INFO): C46-H-01 (D-17 omits `prosqlbody` and `proargdefaults`), C46-M-01 (D-17 external components not revalidated between P3 and P4).
- C47 instructions: the Founder's request for "C47 — Revision 5, only the two new findings", with the rules that no Supabase access is requested, P0 is not started, and no migration drafting occurs until C48 accepts the design and the Founder records the required decisions. C46 §10 limits C47 to C46-H-01, C46-M-01, a recheck of the related E-17 datasets, PC-17, serialization and traceability, and preservation of all governance restrictions.
- C47 remediation record: `docs/calendar/c47-c39-revision-5-remediation-record-v1.md`.

## 2. Exact expected artifacts (binding)

Verify every blob at the reviewed branch head **before** reading content. If any blob mismatches, stop and report a provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| C39 design, **Revision 5** | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9482e0ce85f7792f86b5bc3f42c050a20897d203` |
| C47 remediation record | `docs/calendar/c47-c39-revision-5-remediation-record-v1.md` | `e2bb62aec74f0e68ad22dafad2f554de551c4efb` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `ea2a5c06ead69268fb042c02327e2fde07d97b7b` |
| C46 report (verbatim) | `docs/calendar/c46-independent-review-report-v1.md` | `70ecc6d89f7a6bf33ef060270af0a03c7aa28598` |
| C39 design, Revision 4 (history, for diff) | same path at commit `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4` | `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` |
| Checkpoint before C47 (for diff) | same path at `5f8f8fd` | `4a4a5d95bc7ecaff74be04e208984a4752cace99` |
| C45 record (unchanged) | `docs/calendar/c45-c39-revision-4-remediation-record-v1.md` | `2d7df0dcc57e00935e1020279f8e005ef1391f22` |
| C44 report (unchanged) | `docs/calendar/c44-independent-review-report-v1.md` | `355383c68b3e38446f8f3e8bb84383fde30ee60f` |
| C46 prompt (unchanged) | `docs/calendar/c46-claude-independent-review-prompt-v1.md` | `da8f748775df27464fe8f2ba9908efbc19aff80f` |
| D03 test plan (unchanged) | `docs/calendar/d03-timezone-test-plan-v1.md` | `9668050ed4ac9e7800b560674cff9536d1464852` |
| Canonical contract (unchanged) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| C43 record (unchanged) | `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` | `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb` |
| C42 report (unchanged) | `docs/calendar/c42-independent-c41-remediation-review-v1.md` | `f0483bed637f059d29747e8c9c5a6bbde4477486` |
| C17 migration (applied; unchanged) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 migration (applied; unchanged) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |

Provenance to verify:
- The C47 commit (subject beginning "docs(calendar): C47") has parent `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4` (the C45 commit) and changes exactly five files: the C39 design (modified), the checkpoint (modified), the C46 report (added), the C47 record (added) and this prompt (added). This prompt cannot name its own blob or the commit that adds it; record the observed values.
- Confirm the committed C46 report matches the report the Founder supplied (if a copy is provided to you).
- Diff the C39 design against Revision 4 and the checkpoint against `4a4a5d95…`; confirm each change is within C47 scope (the two C46 findings and the related recheck only).
- Confirm no file under `supabase/` and no application code changed since `5f8f8fd`, and that the contract, decision record, test plan and earlier review records are unchanged.

## 3. Review scope

### A. C46-H-01 — function-definition coverage of D-17
Sections: §5.4.3 (M-NC, M-IM), §5.4.4, §5.4.6 (step 6, step 7, closing paragraph), §5.4.8, §8.3 intro, §8.3.2 (`F17`, `PD17`, D-17-DB order, `fdef_sha256`, raw and deparsed forms, `pg_proc` column coverage table), §8.3.4 (rules 1, 2, 7, listing), §8.3.7 (L-8, L-9), §8.1 (PC-10, PC-17), §8.2 (PC-P04), §9.2 (E-08, E-17a, E-17f), §9.3 item 6, §9.4 (M-R), §12 (IM-10h, RH-05, RH-10), §14 (R-24).
- Are `prosqlbody` and `proargdefaults` bound, with deterministic serialization and NULL handling (C46 required items 1–4)? Is binding both the raw stored `pg_node_tree` and the deparsed forms (`pg_get_function_sqlbody`, `pg_get_function_arguments`) correct for PostgreSQL 17, and is excluding the raw digests from `fdef_sha256` (with the §9.4 OID-only explanation rule) sound or a weakening?
- Is the `pg_proc` column coverage table complete and correct for PostgreSQL 17, including the exclusion of `procost` and `prorows`?
- Does E-17f now extract call references from SQL-standard bodies and argument defaults (item 5)? Is `PD17` (`pg_depend` with `classid = pg_proc`, `refclassid` in `pg_proc`, `pg_operator`, `pg_class`, `pg_transform`) a correct reconciliation source? Is the statement that argument defaults are evaluated in the caller's frame correct, and is its use in the closure procedure right?
- Do changes to either field invalidate the reachability review (item 6)? Are RH-05 and RH-10 (a)…(e) adequate negative tests (item 7)?
- Is `quote_all_identifiers` correctly identified as a determinism gap, and are any other session settings that affect the deparsed text still unpinned?
- Is L-9 (unrecorded implicit calls) correct and sufficiently blocking?

### B. C46-M-01 — external components between P3 and P4
Sections: §7.1.1 (P0, P3, P4, P5, consequences), §7.1.2 step 5, §8.1 (PC-17 split into PC-17-DB / PC-17-EXT, PC-E), §8.3.5 step 3, §8.3.7 L-7, §8.3.8 (EXT-C1…EXT-C4), §9.1, §9.2 E-17l, §13 steps 3 and 10, §14 (R-22, R-25, TQ-09).
- Is EXT-C an enforceable control in the sense of C46 (freeze with accountable owner and evidence; attestation immediately before P4; post-commit check)? Are its result rules fail-closed? Is the residual (change and revert inside the bracket) stated honestly and kept visibly OPEN/BLOCKED? Is the proposed 5-minute bound reasonable as a proposal?
- Is it now impossible, by the text, to treat the same-session-window rule as a control?
- Are the PC-17-EXT rules consistent across §7.1.1, §8.1 and §8.3.8, including at P0 (before drafting)?

### C. Status discipline
For C46-H-01 and C46-M-01 decide whether **REMEDIATED — PENDING INDEPENDENT REVIEW** is justified and assign your own status (CLOSED, OPEN — EVIDENCE, OPEN — DECISION, OPEN — TECHNICAL, NOT RESOLVED). Reassess C44-H-01 and C44-H-03 (OPEN — TECHNICAL in C46, partly because of C46-H-01). A finding must not be CLOSED merely because text, a query or a test case has been written. You may raise new findings, including regressions introduced by C47 (for example scope creep beyond the two findings, an unsatisfiable PC-17-EXT, or a new inconsistency).

### D. Traceability
Check the C47 record's remediation matrix, traceability matrix and related-recheck table, and that TR-01 still carries the C46 §7 condition (no IM case against the Revision 3 reference; re-binding only after acceptance and consistency review).

### E. Governance
Confirm: C40 FAIL, C42 PASS WITH CONDITIONS, C44 FAIL and C46 FAIL unchanged; D-C41-01, D-C41-02, D-C43-01 and CA-01 OPEN and not decided or implied (in particular no `service_role` revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES`, no acceptance of any residual limitation, no EXT-C accountable owner chosen); no runtime evidence claimed; illustrative SQL clearly not a migration; no Supabase access requested; P0 not started; Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED; migration drafting NOT AUTHORIZED; Development DB access NOT AUTHORIZED.

## 4. Restrictions for the reviewer

Read-only. Do not execute SQL, access Supabase or any database (including read-only inventory), create or modify migrations or any repository file other than adding your own report, open a PR, merge, deploy or force-push. Do not use Codex. Upstream PostgreSQL/PostgREST/Supabase/pg_cron source and documentation may be consulted read-only; state versions and dates and that nothing is runtime verification.

## 5. Required report

Write the report to a separate file (for example `docs/calendar/c48-independent-review-report-v1.md`) with:
1. Provenance table (expected vs observed for every blob and commit check).
2. Verdict: PASS, PASS WITH CONDITIONS, or FAIL, with severity counts.
3. Per-finding table for C46-H-01 and C46-M-01 (C47 proposed status, reviewer status, rationale), and reassessment of the C44 findings.
4. New findings with severity, location, explanation, consequence, remediation.
5. Whether C42 condition C-1 (re-targeted to revision 5) is now met, and what remains for C-2…C-4 and P0 before migration drafting.
6. Assessment of D-C41-01, D-C41-02, D-C43-01 and CA-01 framing (do not decide them).
7. Scope and limitations; governance statuses restated unchanged.
