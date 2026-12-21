# C44 — Focused Independent Read-only Review of C39 Revision 3 (C43 Remediation of C42)

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** fresh, independent, read-only PostgreSQL design / security / governance review. Do not rely on any earlier conversation, summary or the C43 author's statements. Do not assume any C43 fix is correct. The reviewer must not have authored C39, C41 or C43.

## 1. Inputs

- C42 review report (in the repository): `docs/calendar/c42-independent-c41-remediation-review-v1.md`, blob `f0483bed637f059d29747e8c9c5a6bbde4477486`. Verdict on C39 Revision 2: **PASS WITH CONDITIONS**; new findings N-01…N-11 (0 BLOCKER, 0 HIGH, 3 MEDIUM, 6 LOW, 2 INFO); drafting conditions C-1…C-4.
- C43 instructions: the Founder's C43 prompt ("C39 Revision 3 Documentation Remediation"). If it is not supplied with this prompt, ask for it before judging C43 against it; you may still review technical correctness against the contract and C42.

## 2. Exact expected artifacts (binding)

Verify every blob at the reviewed branch head **before** reading content. If any blob mismatches, stop and report a provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| C39 design, **Revision 3** | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `6c3431df425d9825d0969771e6d7d6a7f20a97de` |
| C43 remediation record | `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` | `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `06a26603ad2c92ca9f64561a8510eebd49c5af5d` |
| D03 test plan (C43 clarifications) | `docs/calendar/d03-timezone-test-plan-v1.md` | `9668050ed4ac9e7800b560674cff9536d1464852` |
| Canonical contract (unchanged) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| C42 report (unchanged) | `docs/calendar/c42-independent-c41-remediation-review-v1.md` | `f0483bed637f059d29747e8c9c5a6bbde4477486` |
| C17 migration (applied; unchanged) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 migration (applied; unchanged) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |

Provenance to verify:
- The C43 commit (subject beginning "docs(calendar): C43") has parent `6dc0d060499a0e6d3827854d325a788d44d7f244` (the C42 report commit, itself a child of `8d4b20d89412a988f5eba6de9db764ddedbd6d6f`) and changes exactly these five files: the C39 design, the D03 test plan, the checkpoint, the C43 record and this prompt. This prompt cannot name its own blob or the commit that adds it; record the observed values.
- Diff the C39 design against Revision 2 blob `9898a8ea348d50d3f504cb4a402249896d9d675b`, the test plan against `56899aa5f40c32a6c97cac975065d2b73eecded9`, and the checkpoint against `5b2732587c9d5017b1ad58c2eb044401c2d4e5ab`, and confirm each change is within C43 scope.
- Confirm no file under `supabase/` and no application code changed since `6dc0d06` (and since `37fa7e3`), and that the contract and decision record are unchanged.

## 3. Review scope (focused)

### A. The three MEDIUM findings
- **N-01 (§4.6 FRI-2/FRI-6, §5.2, §5.4, E-17, PC-17, IM-10h).** Is the inventory scope complete (all schemas, `prosecdef`, `proconfig` setting `session_replication_role`, owner and owner rights, effective EXECUTE for `anon`/`authenticated`/`service_role` including membership and `SET ROLE`, PostgREST exposure, platform/extension schemas, indirect callers)? Is the E-17 design query correct for PostgreSQL 17 (for example `has_parameter_privilege`, `pg_has_role`, `has_function_privilege` semantics) and are its output fields exact and reproducible? Does the document avoid presuming SECURITY DEFINER functions harmless? Are the repository-source observations in §2 accurate?
- **N-02 (FRI-5, §5.5, E-18, PC-14/PC-18/PC-P12, §7, §9.4).** Are all seven table privileges, `relacl`/effective checks, memberships and `SET ROLE` paths, owner/attributes, default privileges and trigger-creation ability captured? Are evidence, technical assessment, Founder decision D-C43-01 and the (unauthorized) privilege change clearly separated? Confirm no revoke was added to the proposed migration. Is the periodic review adequate?
- **N-04 (§5.1, §5.2, §5.3, §5.6, §10, E-19, PC-P11, M-R/M-P, RH-06…RH-09).** Check items 1–6: full restore post-data ordering; data-only behavior and `--disable-triggers`; `ENABLE TRIGGER ALL` → `'O'` downgrade and its consequences for B/C; `set_version` resets; Supabase documented restore paths kept separate from project evidence; logical replication and `tgenabled`. Assess C43's qualification of C42's reading of the Supabase Dashboard restore page (TQ-01). Confirm the implications for D-C41-01 and CA-01 are stated without deciding them.

### B. LOW / INFO findings
N-03 (induction base), N-05 (multi-row precedence; IM-09c/d), N-06 (empty digest; M0-draft/M0-final; PC-15; mechanical PC-P08), N-07 (test-plan classification; no contract change), N-08 (IM-04g/h, IM-09c, IM-10g; plan binding by revision + blob recorded elsewhere), N-09 (`EXCLUDED`, `27000`), N-10 (checkpoint evidence prerequisite), N-11 (future option only).

### C. Status discipline
For every N-01…N-11, decide whether the C43 proposed status (CLOSED, OPEN — EVIDENCE, OPEN — DECISION, OPEN — TECHNICAL, NOT RESOLVED) is justified. A finding must not be CLOSED merely because a query or test case has been written. You may reopen, re-grade or raise new findings.

### D. Test-plan delta
Review the D03 test-plan changes as a Technical Lead clarification: do they conflict with the contract, D-OWNER-03/F-09 or any Founder decision? Do they change any Gate B rule? Is the two-way binding mechanism (plan names C39 by revision; exact blob in the C43 record and this prompt) acceptable for IM execution?

### E. Governance
Confirm: C40 FAIL and C42 PASS WITH CONDITIONS unchanged; D-C41-01, D-C41-02, D-C43-01 and CA-01 OPEN and not decided or implied; no runtime evidence claimed; illustrative SQL clearly not a migration; Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED; no migration drafting, application, database or Adapter authorization.

## 4. Restrictions for the reviewer

Read-only. Do not execute SQL, access Supabase or any database, create or modify migrations or any repository file other than adding your own report, open a PR, merge, deploy or force-push. Do not use Codex. Upstream PostgreSQL/PostgREST/Supabase source and documentation may be consulted read-only; state versions and dates and that nothing is runtime verification.

## 5. Required report

Write the report to a separate file (for example `docs/calendar/c44-independent-c39-revision-3-review-v1.md`) with:
1. Provenance table (expected vs observed for every blob and commit check).
2. Verdict: PASS, PASS WITH CONDITIONS, or FAIL, with severity counts.
3. Per-finding table for N-01…N-11: C43 proposed status, reviewer status, rationale.
4. New findings with severity, location, explanation, consequence, remediation.
5. Whether C42 condition C-1 is now met, and what remains for C-2…C-4 before migration drafting.
6. Assessment of D-C41-01, D-C41-02, D-C43-01 and CA-01 framing (do not decide them).
7. Scope and limitations; governance statuses restated unchanged.
