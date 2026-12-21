# C47 — Remediation Record: C39 Revision 5 for the C46 Review

**Date:** 2026-12-21  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Type:** documentation-only remediation, limited to the two C46 findings (C46-H-01, C46-M-01) and the related recheck of the E-17 datasets, PC-17, canonical serialization and traceability that the C46 report requires. No SQL migration created or modified, no SQL executed, no Supabase access of any kind (including read-only inventory) and none requested, P0 not started, no Development or Production database access, no schema/role/ACL/trigger/function/policy change, no application or Cloud Adapter code, no runtime or integration test, no PR/merge/deploy/release, no change to migration history, no force-push, no Codex.  
**Outcome claimed:** none. C47 is a remediation submission, **not** an approval and **not** a PASS. Both C46 findings are proposed as **REMEDIATED — PENDING INDEPENDENT REVIEW**; neither is CLOSED. Acceptance or rejection belongs to the independent review C48 (`docs/calendar/c48-claude-independent-review-prompt-v1.md`).

## 1. Baseline verified before editing

Method: `git clone` of the branch, `git log`, `git ls-remote`, `git ls-tree`.

| Item | Expected | Observed | Result |
|---|---|---|---|
| Branch | `feature/sierra-calendar-cloud-v1` | same | MATCH |
| Branch HEAD (local and remote) | C45 commit `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4` | `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4` (parent `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8`); `git ls-remote` equal; no commit after it | MATCH |
| C39 Revision 4 | `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` | same | MATCH |
| C45 record | `2d7df0dcc57e00935e1020279f8e005ef1391f22` | same | MATCH |
| Checkpoint | `4a4a5d95bc7ecaff74be04e208984a4752cace99` | same | MATCH |
| C44 report / C46 prompt | `355383c6…` / `da8f7487…` | same | MATCH |
| Contract / D03 test plan / C43 record | `a13625a5…` / `9668050e…` / `55e9ca17…` | same | MATCH |
| C46 report in repository | — | **absent** before C47 | Supplied by the Founder in the project thread on 2026-12-21; committed verbatim by C47 (§2) |

**Provenance of the C46 text.** The Founder pasted the C46 report into the project thread below two introductory lines of instructions for C47. Those lines are not part of the report and are not included. The report text from `# SIERRA Calendar` to `**Next review:** C48 — Independent Review of C39 Revision 5.` is committed as pasted, as `docs/calendar/c46-independent-review-report-v1.md` (project-file copy `calendar/c47/c46-independent-review-report-v1.md`). C47 did not reconstruct, extend or reinterpret any C46 finding beyond its text.

## 2. Files changed

| File | Change | Blob after C47 |
|---|---|---|
| `docs/calendar/c39-forward-sql-design-draft-v1.md` | Revised to Revision 5 | named in the C48 prompt and the C47 final report |
| `docs/calendar/c46-independent-review-report-v1.md` | New: Founder-supplied C46 report, verbatim | named in the C48 prompt and the C47 final report |
| `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | Status line; §8 heading; C45 bullet made historical; new C46 and C47 bullets; C39 status; Gate A bullet; resume command; next action | named in the C48 prompt and the C47 final report |
| `docs/calendar/c47-c39-revision-5-remediation-record-v1.md` | New (this file) | named in the C48 prompt (a file cannot contain its own blob) |
| `docs/calendar/c48-claude-independent-review-prompt-v1.md` | New | reported in the C47 final report |

**Not changed:** C39 Revision 4 history (retrievable at blob `e0344c5e…`, commit `5f8f8fd`), C45 record, C44 report, C46 prompt, C43 record, C42 report, canonical contract `a13625a5…`, D03 decision record, D03 test plan `9668050e…`, C17 and D02 migrations, every file under `supabase/`, all application code. Historical records were not rewritten.

## 3. Status vocabulary

As in the C45 record: **REMEDIATED — PENDING INDEPENDENT REVIEW** means the design text now addresses the finding as the remediator understands it; it is not CLOSED until an independent review accepts it, and it says nothing about runtime evidence. **OPEN — EVIDENCE / OPEN — DECISION / BLOCKED** are used only for residual items. C47 does not change the C46 reviewer statuses of the C44 findings (C44-H-01 and C44-H-03 OPEN — TECHNICAL; C44-H-02, C44-M-01, C44-M-02 OPEN — EVIDENCE; C44-L-01 CLOSED); C44-H-01 and C44-H-03 depend on C46-H-01 and are for C48 to reassess.

## 4. C46 finding-by-finding remediation matrix

| Finding | Sev. | Remediation in C39 Revision 5 (sections and paragraphs) | What remains (visibly OPEN or BLOCKED) | Proposed status |
|---|---|---|---|---|
| **C46-H-01** D-17 does not bind all PostgreSQL function definitions (`prosqlbody`, `proargdefaults`) | HIGH | Required item 1 and 2 — **§8.3.2 `F17`** gains `body_form`, `sha256(prosqlbody::text)` (raw stored node tree), `sha256(pg_get_function_sqlbody(oid))` (deparsed body), `pronargdefaults`, `sha256(proargdefaults::text)` (raw), `sha256(pg_get_function_arguments(oid))` (deparsed argument list including every `DEFAULT`), plus the execution-relevant columns found by the coverage re-check (`proisstrict`, `proretset`, `proparallel`, `pg_get_function_result`, `prosupport`, `protrftypes`); new `pg_proc` column coverage table (every PostgreSQL 17 column bound or excluded with reason; only `oid`, `procost`, `prorows` not bound). Item 3 — **§8.3.4** rule 1 adds `quote_all_identifiers = off` and states which settings the deparsed values depend on; rule 2 defines digest fields over unescaped UTF-8 text with `\N` for NULL (never the digest of an empty string); rule 7 dataset version `c45-v1` withdrawn, now `c47-v2`; listing updated. Item 4 — new per-function definition digest **`fdef_sha256`** (§8.3.2) over every name-based definition field; raw node-tree digests stay bound in `F17` but outside `fdef_sha256`, with an explanation rule for OID-only differences after restore (§9.4, L-8). Item 5 — **§5.4.6 step 6** takes call references from `prosrc`, SQL-standard bodies and argument defaults, reconciles them with new component **`PD17`** (`pg_depend` references of SQL-standard bodies, defaults, support functions and transforms; D-17-DB order updated), follows operators/transforms/support functions, and places argument-default calls in the **caller's** frame; **§5.4.3** M-NC and M-IM rows; **§5.4.4** rows 6 and 9 and a `PD17` row; **§9.2** E-17a and E-17f (no longer tied to `sha256(prosrc)` only). Item 6 — **§5.4.6** closing paragraph, step 7 and **§5.4.8**: reviews tied to `fdef_sha256` and `PD17`; any change returns dependent matrix rows to UNKNOWN. Item 7 — **§12 RH-05** (in-transaction negative tests for an SQL-standard-body-only change and a default-only change) and **RH-10 (a)…(e)** (field-level sensitivity, demonstration that the revision 4 `F17` misses both changes, OID-only restore case, `quote_all_identifiers`). Related: PC-10 and PC-P04 assert `prosqlbody IS NULL`, `pronargdefaults = 0`, `proargdefaults IS NULL` for the three trigger functions; E-08; §9.3 item 6 (`PD17` unchanged, why); IM-10h; L-9 (unrecorded implicit calls); R-24 | No live inventory; no digest computed; RH-05/RH-10 unexecuted (ISO not authorized); deparse completeness is a PostgreSQL source/documentation reading (pg_dump relies on the same functions), not runtime-verified; L-9 calls may leave rows UNKNOWN; PC-17 remains BLOCKED until E-17 is collected under separate authorization | **REMEDIATED — PENDING INDEPENDENT REVIEW** (residual: OPEN — EVIDENCE) |
| **C46-M-01** D-17 external components not revalidated inside P4 | MEDIUM | New **§8.3.8** control EXT-C: **EXT-C1** platform configuration freeze with accountable owner (named only in a future apply authorization), scope list, actor list and hold-off method (BLOCKED if any actor cannot be listed or held off); **EXT-C2** attested re-read D-17-EXT #2b as the last action before `BEGIN` with a recorded interval and a proposed 5-minute bound (Technical Lead proposal for C48 review, not a Founder decision); **EXT-C3** re-read #4 as the first action after `COMMIT`, with incident handling on any difference; **EXT-C4** change-log corroboration for the window #2b → #4 (TQ-09). Statement of what EXT-C proves and does not prove (change-and-revert inside the bracket). **§8.1 PC-17** split into PER rows **PC-17-DB** and **PC-17-EXT** with phase-specific rules; PC-17-EXT BLOCKED while EXT-C is not accepted or EXT-C4 is UNAVAILABLE (unless the Founder explicitly accepts the named residual; not done or proposed). **§7.1.1** P0, P3, P4, P5 rows and consequences; **§7.1.2** step 5 (same-session window explicitly not a control); **§8.3.5** step 3; **§8.3.7 L-7** rewritten; **§9.1**; **§9.2** E-17l; PC-E; **§13** steps 3 and 10; **§14** R-22, R-25, TQ-09 | EXT-C is a procedural design requirement; whether the platform offers a usable change log and whether every actor can be held off is unknown (TQ-09); the change-and-revert residual stays OPEN and PC-17-EXT BLOCKED while EXT-C4 is UNAVAILABLE; any residual acceptance is a Founder decision not made here | **REMEDIATED — PENDING INDEPENDENT REVIEW** (residual: OPEN — EVIDENCE; possible OPEN — DECISION) |

## 5. Traceability matrix (C46 findings → design → evidence → checks)

| Finding | C39 rev. 5 sections | Evidence items | Preconditions / postconditions | IM / RH | Risks / TQ / limitations |
|---|---|---|---|---|---|
| C46-H-01 | §5.4.3 (M-NC, M-IM), §5.4.4 (rows 6, 9, `PD17`), §5.4.6 (steps 6, 7, closing paragraph), §5.4.8, §8.3 intro, §8.3.2 (`F17`, `PD17`, D-17-DB order, `fdef_sha256`, raw/deparsed, coverage table), §8.3.4 (rules 1, 2, 7, listing), §8.3.7 (L-8, L-9), §9.2 (E-08, E-17a, E-17f), §9.3 item 6, §9.4 (M-R) | E-08, E-17a, E-17f, E-17i | PC-10, PC-17 (PC-17-DB), PC-P04, PC-P13 | IM-10h, RH-05, RH-10 (a)…(e) | R-22, R-24, L-8, L-9 |
| C46-M-01 | §7.1.1 (P0, P3, P4, P5, consequences), §7.1.2 step 5, §8.1 (PC-17, PC-E), §8.3 intro, §8.3.5 step 3, §8.3.7 L-7, §8.3.8, §9.1, §9.2 (E-17l), §13 steps 3 and 10 | E-17e, E-17g, E-17k (D-17-EXT), E-17l | PC-17 (PC-17-EXT), PC-E | — (procedural control; no ISO rehearsal can test platform configuration) | R-22, R-25, TQ-07, TQ-09, L-1, L-2, L-7 |

**Related recheck required by C46 §10 item 3:**

| Area | Recheck result |
|---|---|
| E-17 datasets | E-17a extended; E-17f now covers three definition sources and is reconciled with `PD17`; new E-17l (apply-time only; E-17 completeness for P0 excludes it); §5.4.4 mapping table updated; IM-10h updated |
| PC-17 | Definition names the complete function definition and `PD17`; PC-17-DB/PC-17-EXT split with P0, P3 and P4 rules; PC-E lists the EXT-C evidence; §7.1.1 and §8.1 use the same rules |
| Serialization | `quote_all_identifiers` fixed (it also affects the revision 4 `T17` `pg_get_triggerdef` value, which was not pinned); digest-field and NULL rule explicit; dataset version bumped; no other change to ordering, encoding or hash algorithm |
| Traceability | §5 above; R-24/R-25 in §14; TR-01 unchanged and still OPEN, with the C46 §7 condition adopted verbatim in §12 ("Binding status after C47") |
| Expected delta | §9.3 item 6 still names only `F17`, `X17`, `T17`; `PD17` unchanged and explained; PC-P13 unchanged |

**TR-01 (open traceability item, unchanged).** The D03 test plan (`9668050e…`) still names C39 **Revision 3**. Revision 5 changes IM-10h, RH-05 and RH-10. No IM case may be executed using the Revision 3 reference; the plan is re-bound only after a design revision is independently accepted, and the changed reference is consistency-reviewed with its blob recorded before any separately authorized IM execution (C46 §7). C47 does not edit the plan.

## 6. Acceptance criteria of the C46 required remediation (remediator's self-check; not a PASS)

| C46 requirement | Where addressed | Self-assessment |
|---|---|---|
| H-01 (1) add `prosqlbody` to F17 | §8.3.2 `F17` (raw and deparsed digests, `body_form`) | Addressed in text; pending C48 |
| H-01 (2) add `proargdefaults` to F17 | §8.3.2 `F17` (`pronargdefaults`, raw digest, deparsed argument-list digest) | Addressed in text; pending C48 |
| H-01 (3) deterministic serialization and NULL handling | §8.3.4 rules 1, 2, 7 | Addressed in text; pending C48 |
| H-01 (4) bind both into the source-definition digest | `fdef_sha256` (deparsed forms) + raw digests in `F17` | Addressed in text; design choice explained (raw outside `fdef_sha256`); pending C48 |
| H-01 (5) extend E-17f to SQL-standard bodies and defaults | §5.4.6 step 6, §9.2 E-17f, `PD17` | Addressed in text; pending C48 |
| H-01 (6) changes invalidate the reachability review | §5.4.6, §5.4.8 | Addressed in text; pending C48 |
| H-01 (7) negative tests | RH-05, RH-10 (a)…(e) | Specified; unexecuted (ISO not authorized) |
| H-01 "PC-17 BLOCKED until resolved" | §8.1, §15 | PC-17 remains BLOCKED (no evidence) |
| M-01 enforceable control for P3→P4 | §8.3.8 EXT-C1…EXT-C4 | Addressed in text; pending C48 |
| M-01 same-session statement not used as proof | §7.1.2 step 5, §8.3.7 L-7, §8.3.8, §13 step 10 | Yes |
| M-01 external portion of PC-17 visibly OPEN/BLOCKED | §8.1 PC-17-EXT, §8.3.8, §14 R-25 | Yes |
| Preserve governance restrictions | §15 of C39; §8 of this record | Yes |

## 7. Operations performed and not performed

Performed: `git clone` of the branch (session credentials for the attached repository); reading repository and project files; read-only download of PostgreSQL REL_17_STABLE source files from GitHub (`pg_proc.h`, `pg_proc.dat`, `pg_proc.c`, `ruleutils.c`, `clauses.c`, `dependency.c`, `pg_dump.c`) to check `pg_proc` columns, `pg_get_function_sqlbody`, dependency recording for SQL-standard bodies and defaults, and default insertion in the caller (`add_function_defaults`); editing the five documentation files above; local text consistency checks (§8); `git hash-object`; one commit; fast-forward push of the branch.

Not performed: any SQL (drafting, modification or execution), any Supabase access (CLI, Dashboard, API, MCP, read-only inventory) or request for it, P0, any database connection, any schema/role/ACL/trigger/function/policy change, any Cloud Adapter or application code, any runtime or integration test, any ISO rehearsal, any Production access, any PR, merge, deployment or release, any change to existing migration history, any force-push, any use of Codex. No Founder decision was made, implied or self-approved: D-C41-01, D-C41-02, D-C43-01 and CA-01 are untouched; no `service_role` revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES`; no acceptance of any residual limitation; the EXT-C accountable owner and the 5-minute bound are not decided.

## 8. Documentation consistency checks performed

| # | Check | Result |
|---|---|---|
| 1 | Every `§n.n` reference in C39 Revision 5 resolves to a heading, except contract references (`§2.1`, `§13.2`, `§13.3`, `§13.5`, `§13.6`) and the pre-existing `§10.3` (= §10 item 3); new §8.3.8 resolves | PASS |
| 2 | New ids defined and used consistently: `PD17`, `fdef_sha256`, `PC-17-DB`, `PC-17-EXT`, EXT-C1…EXT-C4, E-17l, L-9, R-24, R-25, TQ-09 | PASS |
| 3 | D-17-DB component list (§8.3.2) includes `PD17`; §9.3 item 6 and PC-P13 name the same delta components (`F17`, `X17`, `T17`) and list `PD17` as unchanged | PASS |
| 4 | Markdown tables: every row has the same column count as its header | PASS |
| 5 | `c45-v1` appears only in the rule 7 withdrawal note and in RH-10 (c) (deliberate comparison); the listing uses `c47-v2` | PASS |
| 6 | No statement relies on the same session window as a control: §7.1.2 step 5, L-7, §8.3.8 and §13 step 10 say it is not one; the remaining mentions (§7.1.1 P3, §9.1 M0-final) only describe timing | PASS |
| 7 | Governance terms present in all C47-authored or edited documents; neither C46 finding marked CLOSED anywhere; no C44 status upgraded | PASS |
| 8 | Committed C46 report reproduces the Founder-supplied text from `# SIERRA Calendar` to the `**Next review:**` line (checked section by section against the pasted message; headings, tables and finding text unchanged); project-file copy byte-identical to the committed file (`cmp`) | PASS |
| 9 | Diff scope: only the five files of §2 changed; nothing under `supabase/`; contract, decision record and test plan unchanged | PASS (re-verified on the commit; see final report) |
| 10 | Blob cross-references computed with `git hash-object` after the last edit of each file | PASS (see final report) |

## 9. Remaining uncertainties and blockers

- No live evidence: E-01…E-19, D-17, D-18, `PD17`, the reachability matrix and every PER are unexecuted; RM-01…RM-04 remain source-derived and UNKNOWN.
- The claim that the deparsed SQL-standard body and argument list are complete rests on PostgreSQL 17 source and on `pg_dump` using the same functions; it is not runtime-verified (RH-10 (a), (b), (d)).
- L-9: casts through type I/O, operator estimators and other planner-time calls are not recorded as function references; affected paths may stay UNKNOWN.
- EXT-C depends on platform facts not known (TQ-09: change log; whether every actor can be held off). PC-17-EXT may stay BLOCKED; any residual acceptance would be a Founder decision.
- In-transaction recomputation cost now also includes deparsing every function (RH-02 not executed; the 30-second bound is unchanged and is not raised silently).
- TQ-01 OPEN; TR-01 OPEN; D-C41-01, D-C41-02, D-C43-01, CA-01 OPEN.

## 10. Governance status (unchanged)

- C40: FAIL. C42: PASS WITH CONDITIONS. C44: FAIL. C46: FAIL. C45 and C47 are remediation submissions, not approvals.
- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. D-C41-01: **OPEN**. D-C41-02: **OPEN**. D-C43-01: **OPEN**. CA-01: **OPEN**. Cloud Adapter: **BLOCKED**. Migration drafting: **NOT AUTHORIZED**. Development DB access: **NOT AUTHORIZED**. P0: **NOT AUTHORIZED** (not requested).
- C39 Revision 5: **DESIGN DRAFT — REMEDIATED, PENDING INDEPENDENT REVIEW (C48); NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.** No PASS is claimed. No migration drafting until C48 accepts the design and the Founder records the required decisions on the required evidence.

**Recommended next action:** independent read-only review C48 of C39 Revision 5 against C46 with `docs/calendar/c48-claude-independent-review-prompt-v1.md`, by a reviewer who did not author C39, C41, C43, C45 or C47.
