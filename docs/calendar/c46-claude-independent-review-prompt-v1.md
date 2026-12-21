# C46 — Independent Read-only Review of C39 Revision 4 (C45 Remediation of C44)

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** fresh, independent, read-only PostgreSQL design / security / governance review. Do not rely on any earlier conversation, summary or the C45 author's statements. Do not assume any C45 change is correct. The reviewer must not have authored C39, C41, C43 or C45.

## 1. Inputs

- C44 review report: `docs/calendar/c44-independent-review-report-v1.md` (Founder-supplied; committed verbatim by C45). Verdict on C39 Revision 3: **FAIL** (0 BLOCKER, 3 HIGH, 2 MEDIUM, 1 LOW): C44-H-01, C44-H-02, C44-H-03, C44-M-01, C44-M-02, C44-L-01.
- C45 instructions: the Founder's C45 prompt ("C39 Revision 4 Documentation Remediation"). If it is not supplied with this prompt, ask for it before judging C45 against it; you may still review technical correctness against the contract and C44.
- C45 remediation record: `docs/calendar/c45-c39-revision-4-remediation-record-v1.md`.

## 2. Exact expected artifacts (binding)

Verify every blob at the reviewed branch head **before** reading content. If any blob mismatches, stop and report a provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| C39 design, **Revision 4** | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` |
| C45 remediation record | `docs/calendar/c45-c39-revision-4-remediation-record-v1.md` | `2d7df0dcc57e00935e1020279f8e005ef1391f22` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `4a4a5d95bc7ecaff74be04e208984a4752cace99` |
| C44 report (verbatim) | `docs/calendar/c44-independent-review-report-v1.md` | `355383c68b3e38446f8f3e8bb84383fde30ee60f` |
| C39 design, Revision 3 (history, for diff) | same path at commit `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` | `6c3431df425d9825d0969771e6d7d6a7f20a97de` |
| Checkpoint before C45 (for diff) | same path at `a98c8de` | `06a26603ad2c92ca9f64561a8510eebd49c5af5d` |
| D03 test plan (unchanged) | `docs/calendar/d03-timezone-test-plan-v1.md` | `9668050ed4ac9e7800b560674cff9536d1464852` |
| Canonical contract (unchanged) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| C43 record (unchanged) | `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` | `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb` |
| C42 report (unchanged) | `docs/calendar/c42-independent-c41-remediation-review-v1.md` | `f0483bed637f059d29747e8c9c5a6bbde4477486` |
| C17 migration (applied; unchanged) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 migration (applied; unchanged) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |

Provenance to verify:
- The C45 commit (subject beginning "docs(calendar): C45") has parent `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` (the C43 commit) and changes exactly five files: the C39 design (modified), the checkpoint (modified), the C44 report (added), the C45 record (added) and this prompt (added). This prompt cannot name its own blob or the commit that adds it; record the observed values.
- Confirm the committed C44 report matches the report the Founder supplied (if a copy is provided to you).
- Diff the C39 design against Revision 3 and the checkpoint against `06a26603…`; confirm each change is within C45 scope.
- Confirm no file under `supabase/` and no application code changed since `a98c8de`, and that the contract, decision record and test plan are unchanged.

## 3. Review scope

### A. The three HIGH findings
- **C44-H-01 (§2, §4.6 FRI-2/FRI-6, §5.1, §5.2, §5.4.1…§5.4.8, E-17, IM-10h, RH-11).** Is it now impossible, by the text, to classify a function outside the API boundary because API roles lack direct EXECUTE? Are the invocation mechanisms complete and correctly characterized for PostgreSQL 17 (trigger, event trigger, RI execution context, scheduled jobs, nested calls, implicit expressions, platform services, privileged execution)? Is the §5.4.6 procedure reproducible, and does the §5.4.7 matrix carry every required column? Are UNKNOWN and BYPASS-PATH rows blocking? Are RM-01…RM-04 accurate to repository source?
- **C44-H-02 (§7.1.1…§7.1.3, §8, §8.1, §8.2, §9.1, §13).** Does the operational sequence evaluate PC-01…PC-18 and PC-E, state when PC-17 and PC-18 are computed (#1 M0-draft, #2 M0-final, #3 in-transaction), which evidence each needs, how failures are recorded, how re-evaluation works, and how M0-draft/M0-final relate? Is drafting or application possible anywhere without PC-17/PC-18 passing? Are §§7, 8 and 9 mutually consistent?
- **C44-H-03 (§8.3, §8.1 PC-17/PC-18, PC-P12/PC-P13, §9.2 E-17/E-18, §9.3 item 6, §9.4).** Do the D-17/D-18 canonical datasets cover every item the C45 instructions list? Are ordering, serialization, NULL representation, encoding, hash algorithm, comparison procedure and UNAVAILABLE handling deterministic and correct (for example `COLLATE "C"` ordering, escaping, `has_*_privilege` and `pg_has_role(…, 'SET')` semantics on PostgreSQL 16+/17)? Does the document avoid claiming that a digest proves completeness? Are the limitations L-1…L-8 complete and do they keep PC-17/PC-18 BLOCKED where they should? Is the §9.3 expected delta of D-17 correct?

### B. MEDIUM / LOW findings
C44-M-01 (E-17a…E-17k, trigger attachment map and invoking roles), C44-M-02 (TQ-01 kept OPEN; no claim that general documentation establishes project behavior), C44-L-01 (`pg_dump` section wording in §5.1 and §5.6 item 1).

### C. Status discipline
For every C44 finding, decide whether **REMEDIATED — PENDING INDEPENDENT REVIEW** is justified and assign your own status (CLOSED, OPEN — EVIDENCE, OPEN — DECISION, OPEN — TECHNICAL, NOT RESOLVED). A finding must not be CLOSED merely because text, a query or a test case has been written. You may reopen, re-grade or raise new findings, including on any regression introduced by C45 (for example new inconsistencies, unworkable in-transaction digest computation, or an overly broad scope that makes PC-17 unsatisfiable without saying so).

### D. Traceability
Check the C45 record's traceability matrix and TR-01 (test plan still names Revision 3; re-binding deferred to before IM execution). Is deferring the plan re-binding acceptable?

### E. Governance
Confirm: C40 FAIL, C42 PASS WITH CONDITIONS and C44 FAIL unchanged; D-C41-01, D-C41-02, D-C43-01 and CA-01 OPEN and not decided or implied (in particular no `service_role` revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES`); no runtime evidence claimed; illustrative SQL clearly not a migration; Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED; migration drafting NOT AUTHORIZED; Development DB access NOT AUTHORIZED.

## 4. Restrictions for the reviewer

Read-only. Do not execute SQL, access Supabase or any database (including read-only inventory), create or modify migrations or any repository file other than adding your own report, open a PR, merge, deploy or force-push. Do not use Codex. Upstream PostgreSQL/PostgREST/Supabase/pg_cron source and documentation may be consulted read-only; state versions and dates and that nothing is runtime verification.

## 5. Required report

Write the report to a separate file (for example `docs/calendar/c46-independent-c39-revision-4-review-v1.md`) with:
1. Provenance table (expected vs observed for every blob and commit check).
2. Verdict: PASS, PASS WITH CONDITIONS, or FAIL, with severity counts.
3. Per-finding table for C44-H-01…H-03, M-01, M-02, L-01: C45 proposed status, reviewer status, rationale.
4. New findings with severity, location, explanation, consequence, remediation.
5. Whether C42 condition C-1 (re-targeted to revision 4) is now met, and what remains for C-2…C-4 and P0 before migration drafting.
6. Assessment of D-C41-01, D-C41-02, D-C43-01 and CA-01 framing (do not decide them).
7. Scope and limitations; governance statuses restated unchanged.
