# C42 — Independent Read-only Review of the C41 Remediation of the C39 Forward SQL Design

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** fresh, independent, read-only PostgreSQL design / security / governance review. Do not rely on any earlier conversation, summary or the C41 author's statements. Do not assume any C41 fix is correct.

## 1. Inputs

- C40 review report (supplied by the Founder): `c40-independent-c39-forward-sql-design-review-v1.md`. Verdict **FAIL — 0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO**, findings C40-H-01…03, C40-M-01…07, C40-L-01…06, C40-I-01…06, reviewed head `3842a984b0955d6027ae43d41ae7133bd305e5c9`.
- C41 instructions: the Founder's C41 prompt (remediation requirements A–K, governance requirements and acceptance criteria). If it is not supplied with this prompt, ask for it before judging C41 against it; you may still review technical correctness against the contract and C40.

## 2. Exact expected artifacts (binding)

Verify every blob at the reviewed branch head **before** reading content. If any blob mismatches, stop and report a provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| C39 design, revision 2 | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9898a8ea348d50d3f504cb4a402249896d9d675b` |
| C41 remediation record | `docs/calendar/c41-remediation-record-v1.md` | `9123267a6b139721d90caa8522e3867b310f656a` |
| Checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `5b2732587c9d5017b1ad58c2eb044401c2d4e5ab` |
| Canonical contract (unchanged) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan (unchanged) | `docs/calendar/d03-timezone-test-plan-v1.md` | `56899aa5f40c32a6c97cac975065d2b73eecded9` |
| C17 migration (applied; unchanged) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 migration (applied; unchanged) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |

Provenance to verify:
- C41 content commit `e010e9cc6c4f55d0837069b828e1660f1bc494bb` (subject "docs(calendar): C41 remediation of C40 findings on C39 forward SQL design") has parent `3842a984b0955d6027ae43d41ae7133bd305e5c9`, and touches only the C39 design, the C41 record and the checkpoint.
- The commit adding this prompt is a child of `e010e9c…` and touches only this prompt. Record the observed branch head; this prompt cannot name the commit that adds it.
- Diff the C39 design against revision 1 blob `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` and the checkpoint against its parent version to confirm the change is limited to C41 scope.
- Confirm no file under `supabase/migrations/` and no application code changed since `3842a98`.

This prompt is not one of the content blobs under review.

## 3. Review scope

Assess the C39 revision 2 design against the contract, the C40 findings and the C41 instructions. For every C40 finding, decide whether the C41 proposed status (CLOSED-DESIGN, OPEN-DECISION, OPEN-EVIDENCE, NOT-RESOLVED) is justified; you may reopen or re-grade any finding and may raise new findings.

### H-01 — final-row invariant
- Is the AFTER INSERT OR UPDATE FOR EACH ROW reasoning correct for PostgreSQL 17 (input `NEW` after all BEFORE triggers; constraints before AFTER events; abort discards row/version/`updated_at`; `TG_OP` branching; prohibition of `UPDATE OF timezone` and `WHEN`)?
- Is the nested/indirect-write analysis (§4.6) correct, including the induction argument, the same-row BEFORE-trigger update behavior (`27000`), and the FRI-1…FRI-7 preconditions? Does the document avoid claiming an unconditional invariant?
- Does IM-10 now test the final-row property rather than name order, and are IM-10b…d adequate and safely isolated?

### H-02 — upsert
- Verify `INSERT … ON CONFLICT DO UPDATE` trigger firing as described (§4.4), including that AFTER INSERT fires only for inserted rows and that no membership check runs for the conflict arm.
- Check that the five required isolated tests exist (upsert new row; upsert existing supported; upsert existing drifted; identical PATCH; UPDATE omitting timezone) and that none is claimed executed.
- Check the `ON DELETE SET NULL` referential-update path analysis.

### H-03 — enforcement boundary
- Is the boundary table (§5.2) technically correct for anon, authenticated, service_role, owner, superuser, replica role, disabled triggers, logical replication, restore and maintenance? Does it avoid claiming protection against owner/superuser?
- Is the `ENABLE` / `ENABLE ALWAYS` / option C analysis (§5.3) correct and complete, including logical replication, restore, drifted historical rows and INSERT membership? Confirm no choice was made and D-C41-01 is OPEN.
- Is routing the contract §6 privileged-path gap to D-C41-02 a faithful disclosure rather than a silent weakening?

### M-01…M-07
- M-01: `PZ001` / `Calendar event timezone is immutable` adopted as design value; `22023` message unchanged; SQLSTATE vs HTTP distinction; API propagation explicitly unverified.
- M-02: completeness and correctness of the §7 sequence and lock analysis (lock-first, timeouts, create-before-drop, drop trigger before function, postconditions; upgrade-deadlock argument); rehearsal requirement.
- M-03: §8 pre/postconditions are exact, mechanically checkable and fail closed; IN-TXN vs PRE-EV split is sound; verify the source-derived `md5(prosrc)` candidates against blob `d1a8d9a2` (bytes strictly between the `$$` delimiters).
- M-04: function attributes, owner assertion, explicit revokes including `service_role`, `pg_default_acl` evidence, and the claim that trigger firing does not require caller EXECUTE.
- M-05: IM sub-cases cover every C41 item; each binds to test plan blob `56899aa5…` §6; nothing claimed executed; whether keeping sub-cases under IM-01…IM-12 is consistent with contract §13.6 and test plan §6.
- M-06: manifest E-01…E-16, digest reproducibility (session settings, UTC rendering), exact expected delta, and no no-change claim without M0 and M1.
- M-07: reverse-forward strategy, ambiguous-result procedure, no automatic retry, filename vs remote-version rule.

### L-01…L-06 and INFO
- L-01 and the R-14 classification change (`NULL` → `23502`, `''`/over-length → `23514` instead of `22023`): is it correct, and does it conflict with contract §4.3/§6/F-09?
- L-02 performance measurement; L-03 catalog breadth statement; L-04 `COLLATE pg_catalog."C"` and `convert_to` policy; L-05 precedence order (§3.5) including FK internal triggers sorting before the guard; L-06 lifecycle consequences and CA-01.
- I-01…I-06 dispositions.

### Governance
- Confirm unchanged: C40 verdict FAIL; Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED; no SQL migration authorized; no Development or Production operation authorized.
- Confirm no Founder decision was invented or self-approved, no contract or test-plan text was changed, no runtime result is claimed, and illustrative SQL listings are clearly not migrations.
- Confirm checkpoint §8 records C40 and C41 accurately and names this review as the next action.

## 4. Restrictions for the reviewer

Read-only. Do not execute SQL, access Supabase or any database, create or modify migrations or any repository file, commit, push, open a PR, merge or deploy. Do not use Codex. Upstream PostgreSQL/PostgREST source and documentation may be consulted read-only; state the version consulted and that nothing is runtime verification.

## 5. Required report

Write the report to a separate file (for example `c42-independent-c41-remediation-review-v1.md`) with:
1. Provenance table (expected vs observed for every blob and commit check).
2. Verdict: PASS, PASS WITH CONDITIONS, or FAIL, with severity counts.
3. Per-finding table for all 22 C40 findings: C41 proposed status, reviewer status, rationale.
4. New findings with severity, location, explanation, consequence, remediation.
5. Assessment of D-C41-01, D-C41-02 and CA-01 framing (do not decide them).
6. Whether migration drafting may begin once the open decisions are recorded, and what evidence must precede it.
7. Explicit scope and limitations statement; governance statuses restated unchanged.
