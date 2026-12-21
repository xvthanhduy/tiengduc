# C45 — Remediation Record: C39 Revision 4 for the C44 Review

**Date:** 2026-12-21  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Type:** documentation-only remediation. No SQL migration created or modified, no SQL executed, no Supabase access of any kind (including read-only inventory), no Development or Production database access, no schema/role/ACL/trigger/function/policy change, no application or Cloud Adapter code, no runtime or integration test, no PR/merge/deploy/release, no change to migration history, no force-push, no Codex.  
**Outcome claimed:** none. C45 is a remediation submission, **not** an approval and **not** a PASS. Every C44 finding is proposed as **REMEDIATED — PENDING INDEPENDENT REVIEW**; none is CLOSED. Acceptance or rejection belongs to the independent review C46 (`docs/calendar/c46-claude-independent-review-prompt-v1.md`).

## 1. Baseline verified before editing

Method: `git clone` of the branch, `git log`, `git ls-remote`, `git hash-object`.

| Item | Expected | Observed | Result |
|---|---|---|---|
| Branch | `feature/sierra-calendar-cloud-v1` | same | MATCH |
| Branch HEAD (local and remote) | C43 commit `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` | `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` (parent `6dc0d060499a0e6d3827854d325a788d44d7f244`); no commit after it | MATCH |
| C39 Revision 3 | `6c3431df425d9825d0969771e6d7d6a7f20a97de` | same | MATCH |
| C43 record / checkpoint / test plan | `55e9ca17…` / `06a26603…` / `9668050e…` | same | MATCH |
| C44 report in repository | — | **absent** before C45 (not on the branch, not in project files) | Supplied by the Founder in the project thread on 2026-12-21; committed verbatim by C45 (§2) |

**Provenance of the C44 text.** The Founder pasted the C44 report into the project thread. The Founder's one-line introductory note above the report title was not part of the report and is not included. The report text from `# SIERRA Calendar` to the closing governance principle is committed byte-for-byte as pasted, as `docs/calendar/c44-independent-review-report-v1.md` (project-file copy `calendar/c44-independent-review-report-v1.md`). C45 did not reconstruct, extend or reinterpret any C44 finding beyond its text and the Founder's C45 instructions.

## 2. Files changed

| File | Change | Blob after C45 |
|---|---|---|
| `docs/calendar/c39-forward-sql-design-draft-v1.md` | Revised to Revision 4 | `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` |
| `docs/calendar/c44-independent-review-report-v1.md` | New: Founder-supplied C44 report, verbatim | `355383c68b3e38446f8f3e8bb84383fde30ee60f` |
| `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | Status line; §8 heading; C43 bullet made historical; new C44 and C45 bullets; C39 status; Gate A bullet; resume command; next action | `4a4a5d95bc7ecaff74be04e208984a4752cace99` |
| `docs/calendar/c45-c39-revision-4-remediation-record-v1.md` | New (this file) | named in the C46 prompt (a file cannot contain its own blob) |
| `docs/calendar/c46-claude-independent-review-prompt-v1.md` | New | reported in the C45 final report |

**Not changed:** C39 Revision 3 history (retrievable at blob `6c3431df…`, commit `a98c8de`), C43 record, C42 report, canonical contract `a13625a5…`, D03 decision record, D03 test plan `9668050e…`, C17 and D02 migrations, every file under `supabase/`, all application code. Historical records were not rewritten.

## 3. Status vocabulary

- **REMEDIATED — PENDING INDEPENDENT REVIEW:** the design text now addresses the finding as the remediator understands it. It is not CLOSED until an independent review accepts it, and it says nothing about runtime evidence.
- **OPEN — EVIDENCE / OPEN — DECISION:** as in the C43 record. Used here only for residual items inside a finding.
- **BLOCKED:** a precondition or evidence item that cannot pass with the information or access currently possible.

## 4. C44 finding-by-finding remediation matrix

| Finding | Sev. | Remediation in C39 Revision 4 (sections and paragraphs) | What remains (visibly OPEN or BLOCKED) | Proposed status |
|---|---|---|---|---|
| **C44-H-01** Indirect SECURITY DEFINER trigger reachability | HIGH | §2 note under `set_auth_username_profile` (EXECUTE revoke does not remove it from the boundary; RM-03); §4.6 FRI-2 and FRI-6 extended to every invocation mechanism, FRI summary "not yet classified" bullet; §5.1 new bullets "Invocation without EXECUTE" (trigger, event trigger, RI, scheduled job, nested, implicit) and "Role membership options"; §5.2 SECURITY DEFINER row rewritten (reachable by any mechanism) and new platform-service row; **§5.4 rewritten**: 5.4.1 question, 5.4.2 why direct EXECUTE is not the boundary (rule: no classification from absent EXECUTE alone), 5.4.3 mechanisms M-DX, M-TR, M-ET, M-SJ, M-NC, M-RI, M-IM, M-PS, M-PO with required privilege and effective execution user, 5.4.4 inventory datasets mapping the twelve required items to E-17 sub-items, 5.4.5 protected operations PO-1…PO-7, 5.4.6 eight-step reproducible procedure, 5.4.7 classification (OUT-OF-BOUNDARY, NOT-A-PATH, BYPASS-PATH, UNKNOWN; last two BLOCKING) and the reachability matrix with all ten required columns, rows RM-01…RM-04 (all UNKNOWN), 5.4.8 assessment rule replacing (a)/(b)/(c); §9.2 E-17 restructured; §12 IM-10h revised, RH-11 added; §14 R-21 | No live inventory; every matrix row UNKNOWN; PC-17 cannot pass until E-17 is collected under separate authorization and every row is classified; nested-path closure for dynamic-SQL/C functions may stay UNKNOWN (L-3) | **REMEDIATED — PENDING INDEPENDENT REVIEW** (residual: OPEN — EVIDENCE) |
| **C44-H-02** PC-17/PC-18 missing from operational sequence | HIGH | **§7.1 rewritten**: 7.1.1 phases P0 (M0-draft) … P5 with the evaluation and exit rule of each phase, three evaluations #1/#2/#3 of PC-17/PC-18, rule that neither drafting nor application starts unless PC-17/PC-18 passed on the preceding snapshot; 7.1.2 transaction step 5 now evaluates PC-01…PC-15, PC-17, PC-18 in a fixed order (PC-16 at review, PC-E PRE-EV at P0/P3), failure message format; 7.1.3 PASS/FAIL/BLOCKED, Precondition Evaluation Record, re-evaluation on a new snapshot; §8 class timing paragraph; §8.1 PC-17, PC-18 redefined with PRE-EV and IN-TXN parts; PC-E lists evidence dependencies per PC; §8.2 PC-P12 extended, PC-P13 added; §9.1 digest recording per snapshot; §13 steps renumbered to phases (C-1 re-targeted to revision 4); §14 R-23 | Phases are design only; P0 is not authorized; no PER exists | **REMEDIATED — PENDING INDEPENDENT REVIEW** |
| **C44-H-03** Integrity digest completeness | HIGH | **New §8.3**: limits of what a digest proves; 8.3.1 role set *R* = all roles + `PUBLIC`, function and relation scope, name-based identity; 8.3.2 D-17 components `F17`, `X17`, `T17`, `TP17`, `ET17`, `IM17`, `RA`, `MG`, `RC`, `PA` (DB) and `J17`, `PX17`, `PS17` (EXT) covering identity, owner, SECURITY DEFINER, configuration, ACL, source digest, effective EXECUTE, role attributes, membership graph with INHERIT/SET/ADMIN, SET ROLE reachability, parameter ACL, PostgREST exposure, trigger attachments and triggering privileges, nested paths (bound through all function sources); 8.3.3 D-18 components `A18`, `CA18`, `EP18`, `EC18`, `O18`, `RA`, `MG`, `RC`, `SO18`, `DA18`, `TC18`, `SP18`, `DB18` covering table/column ACLs, effective table and column privileges incl. TRIGGER/TRUNCATE/REFERENCES, ownership, role attributes, membership options, SET-only paths, default privileges, trigger create/alter capability, schema and database privileges; 8.3.4 serialization (session settings, field rendering, `\N` NULL marker, ACL rendering, row format, `COLLATE "C"` ordering, header with definition version `c45-v1`, UTF-8, SHA-256, aggregate digest) with a design listing; 8.3.5 comparison procedure; 8.3.6 UNAVAILABLE vs ABSENT, failure behavior; 8.3.7 limitations L-1…L-8 that keep PC-17 BLOCKED; §9.2 E-18 row; §9.3 item 6 corrected expected delta; §9.4 M-R recomputation; §12 IM-10i revised, RH-05 extended, RH-10 added, RH-02 extended; §14 R-22, TQ-06…TQ-08 | Digests never computed; completeness limited by L-1…L-8; `cron.job` visibility, platform configuration and preload-library readability unknown (TQ-06…TQ-08); acceptance of any residual limitation would be a Founder decision (none made) | **REMEDIATED — PENDING INDEPENDENT REVIEW** (residual: OPEN — EVIDENCE; PC-17 may remain BLOCKED) |
| **C44-M-01** E-17 trigger attachment mapping | MEDIUM | §9.2 E-17 split into E-17a…E-17k; E-17b is an explicit trigger → triggered relation → timing/events/`tgenabled` → function → owner → `prosecdef`/`proconfig` map; E-17c gives invoking roles (table- and column-level DML/TRUNCATE) per triggering relation; E-17i is the reachability matrix with indirect paths; §5.4.4 table maps them to the required content | Not collected | **REMEDIATED — PENDING INDEPENDENT REVIEW** |
| **C44-M-02** TQ-01 project-specific restore evidence | MEDIUM | §5.6 item 5 new paragraph; §14 TQ-01 restated: **OPEN**; general PostgreSQL/Supabase documentation does not establish this project's behavior; closure requires E-19 plus a separately authorized restore of this project's artifact form into a disposable target; ISO RH-08/RH-09 cannot close it | TQ-01 OPEN — EVIDENCE | **REMEDIATED — PENDING INDEPENDENT REVIEW** (TQ-01 itself remains OPEN) |
| **C44-L-01** `pg_dump` post-data wording | LOW | §5.1 "Dump/restore ordering" bullet and §5.6 item 1 rewritten from the PostgreSQL 17 `pg_dump --section` definition: table with `NOT NULL` and validated `CHECK` constraints in pre-data; data; then indexes, PK/UNIQUE/EXCLUDE/FK and `NOT VALID` check constraints, rules and triggers in post-data; FKs not checked during load | Confirmation by RH-08 (ISO) remains part of TQ-04 | **REMEDIATED — PENDING INDEPENDENT REVIEW** |

Counts (proposed): REMEDIATED — PENDING INDEPENDENT REVIEW 6 of 6; CLOSED 0.

## 5. Traceability matrix (C44 findings → design → evidence → checks)

| Finding | C39 rev. 4 sections | Evidence items | Preconditions / postconditions | IM / RH | Risks / TQ |
|---|---|---|---|---|---|
| C44-H-01 | §2, §4.6 (FRI-2, FRI-6), §5.1, §5.2, §5.4.1…§5.4.8 | E-10, E-11, E-17a…k, E-18 role datasets | PC-17 (matrix part), PC-E | IM-10h, RH-11 | R-15, R-21, TQ-03, TQ-05, TQ-07 |
| C44-H-02 | §7.1.1…§7.1.3, §8 (class timing), §8.1, §8.2, §9.1, §13 | all of E-01…E-19 (PC-E dependency list) | PC-01…PC-18, PC-E, PC-P01…PC-P13 | RH-05 | R-23 |
| C44-H-03 | §8.1, §8.2, §8.3.1…§8.3.7, §9.2 (E-18), §9.3 item 6, §9.4 | E-17 (D-17 datasets), E-18 (D-18 datasets), E-09, E-10 | PC-17, PC-18, PC-P12, PC-P13 | IM-10i, RH-02, RH-05, RH-10 | R-22, TQ-06, TQ-07, TQ-08 |
| C44-M-01 | §5.4.4, §5.4.7, §9.2 (E-17) | E-17b, E-17c, E-17i | PC-17 | IM-10h | R-21 |
| C44-M-02 | §5.6 item 5, §14 TQ-01 | E-19 | PC-E | RH-08, RH-09 (mechanics only) | R-13, R-18, TQ-01 |
| C44-L-01 | §5.1, §5.6 item 1 | — | — | RH-08 | TQ-04 |

**TR-01 (open traceability item).** The D03 test plan (`9668050e…`) names C39 **Revision 3** §12 as the authoritative IM sub-case matrix. Revision 4 changes IM-10h/IM-10i and adds RH-10/RH-11. The plan's own rule requires re-binding to the new revision before any IM case is executed. C45 does not edit the plan (keeping its reviewed state); the re-binding is a Technical Lead clarification to be made and reviewed before IM execution.

## 6. Acceptance criteria of the C45 instructions (remediator's self-check; not a PASS)

| Criterion | Where addressed | Self-assessment |
|---|---|---|
| H-01 explicit, reproducible indirect-reachability methodology | §5.4.3…§5.4.7 | Addressed in text; pending C46 |
| H-02 consistent across operational sequence and definitions | §7.1, §8, §9.1, §13 | Addressed in text; pending C46 |
| H-03 complete deterministic digest specification or documented blocking limitations | §8.3 | Both: specification plus L-1…L-8 keeping PC-17 BLOCKED where applicable; pending C46 |
| E-17/E-18 consistent with PC-17/PC-18 | §8.1, §8.3.2/§8.3.3, §9.2 | E-17 = D-17 datasets + matrix; E-18 = D-18 datasets; pending C46 |
| M-01, M-02, L-01 addressed | §9.2/§5.4.4; §5.6/§14; §5.1/§5.6 | Addressed in text; pending C46 |
| Unresolved evidence dependencies visibly OPEN or BLOCKED | §5.4.7 (all UNKNOWN), §7.1.3, §8.3.6/§8.3.7, §14, §15 | Yes |
| No prohibited operation | §7 of this record | Yes |
| References, section numbers and cross-references consistent | §8 of this record | Checks listed; pending C46 |

## 7. Operations performed and not performed

Performed: anonymous `git clone` of the public repository; reading repository files and project files; editing the five documentation files above; local text consistency checks (§8); `git hash-object`; one commit; fast-forward push of the branch. A read-only search of the Founder's local folder for the C44 report found nothing; at the Founder's request the ChatGPT desktop app was opened to look for it; one screenshot of its window (showing an unrelated conversation) was taken before the Founder stopped the attempt, and the Founder then supplied the report text directly. Nothing was typed or sent in that app.

Not performed: any SQL (drafting, modification or execution), any Supabase access (CLI, Dashboard, API, MCP, read-only inventory), any database connection, any schema/role/ACL/trigger/function/policy change, any Cloud Adapter or application code, any runtime or integration test, any Production access, any PR, merge, deployment or release, any change to existing migration history, any force-push, any use of Codex. No Founder decision was made, implied or self-approved; in particular nothing decides or implies the D-C43-01 revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES` from `service_role`.

## 8. Documentation consistency checks performed

Scripted text checks run locally on the edited files (no database involved):

| # | Check | Result |
|---|---|---|
| 1 | Every `§n.n` reference in C39 Revision 4 resolves to a heading, except contract references (`§2.1`, `§13.2`, `§13.3`, `§13.5`, `§13.6`) and the pre-existing `§10.3` (= §10 item 3) | PASS |
| 2 | Every `PC-xx`, `PC-Pxx`, `PC-E`, `E-xx`, `E-17a…k`, `RH-xx`, `IM-xxx`, `RM-xx`, `R-xx`, `TQ-xx` used in C39 is defined in C39 (32 PC/PC-P/PC-E rows; E-17 sub-items a…k all defined; RH-01…RH-11; RM-01…RM-04; R-01…R-23; TQ-01…TQ-08) | PASS |
| 3 | Every D-17/D-18 component id used is defined in §8.3.2/§8.3.3; §9.3 item 6 and PC-P13 name the same delta components (`F17`, `X17`, `T17`) | PASS |
| 4 | Markdown tables: every row has the same column count as its header (two defects found during C45 editing and fixed: an unescaped pipe in PO-3 and a missing cell in the E-17 row) | PASS after fix |
| 5 | `PC-01…PC-16` appears only in the §7.1 sentence describing the revision 3 defect; the operational sequence names PC-01…PC-18 and PC-E | PASS |
| 6 | Section references and ids used in this record, the checkpoint's C45 bullet and the C46 prompt all exist in C39 Revision 4 | PASS |
| 7 | Governance terms (Gate A/B NOT PASSED, D03, D-C41-01, D-C41-02, D-C43-01, CA-01 OPEN, Cloud Adapter BLOCKED, drafting and Development DB access NOT AUTHORIZED) present in all four C45-authored or edited documents; no C44 finding is marked CLOSED anywhere | PASS |
| 8 | Committed C44 report byte-identical to the project-file copy of the Founder-supplied text (`cmp`) | PASS |
| 9 | Diff scope: only the five files of §2 changed; nothing under `supabase/` or application code; contract, decision record and test plan blobs unchanged | PASS (re-verified on the commit, see final report) |
| 10 | Blob cross-references: checkpoint names C39 rev. 4 and C44 blobs; this record names C39, C44 and checkpoint blobs; the C46 prompt names all four plus this record | PASS (computed with `git hash-object` after the last edit of each file) |

## 9. Remaining uncertainties and blockers

- No live evidence: E-01…E-19, D-17, D-18, the reachability matrix and every PER are unexecuted; RM-01…RM-04 are source-derived and UNKNOWN.
- PC-17 may remain BLOCKED even after evidence collection because of L-1 (platform configuration), L-2 (`cron.job` visibility), L-3 (unreviewable bodies) and L-5 (preload libraries); TQ-06…TQ-08 open.
- The in-transaction recomputation of D-17-DB/D-18 has not been timed (RH-02) and could exceed the 30-second statement bound on a large catalog; if so the design must be revised.
- The design listing in §8.3.4 shows one component only; the exact query text for every component is fixed only when the evidence task is separately authorized and reviewed.
- PostgreSQL behaviors cited for invocation without EXECUTE, RI execution context, `pg_has_role(…, 'SET')` and `pg_dump` sections are documentation/source readings, not runtime-verified for this project (RH-10, RH-11 and RH-08 are ISO rehearsals, not authorized).
- TQ-01 OPEN (project-specific restore evidence). TR-01 test-plan re-binding OPEN.
- Decisions D-C41-01, D-C41-02, D-C43-01, CA-01 OPEN.

## 10. Governance status (unchanged)

- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. D-C41-01: **OPEN**. D-C41-02: **OPEN**. D-C43-01: **OPEN**. CA-01: **OPEN**. Cloud Adapter: **BLOCKED**. Migration drafting: **NOT AUTHORIZED**. Development DB access: **NOT AUTHORIZED**.
- C39 Revision 4: **DESIGN DRAFT — REMEDIATED, PENDING INDEPENDENT REVIEW; NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.** No PASS is claimed. Documentation remediation does not constitute Founder approval, Gate A approval, database authorization or implementation authorization.

**Recommended next action:** independent read-only review C46 of C39 Revision 4 against C44 with `docs/calendar/c46-claude-independent-review-prompt-v1.md`, by a reviewer who did not author C39, C41, C43 or C45.
