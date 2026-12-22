# C49 — Independent Read-only Review of C39 Revision 6

**Review date:** 22 December 2026
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`
**Reviewed commit:** `5f8f713193ad0113c4a589391cfc8085ca93e507` (remote branch head at review time)
**Intended repository path:** `docs/calendar/c49-independent-review-report-v1.md`
**Reviewer:** Claude (Opus 5.6), fresh session. See the independence statement in §2.4.
**Mode:** READ-ONLY review of documents, Git provenance and PostgreSQL source. No SQL, database, Supabase, runtime or ISO work.

## 1. Verdict

**C49 VERDICT: FAIL. C39 Revision 6 is not accepted for migration drafting.**

| Severity | Count | IDs |
|---|---:|---|
| BLOCKER | 0 | — |
| HIGH | 3 | C49-H-01, C49-H-02, C49-H-03 |
| MEDIUM | 5 | C49-M-01 … C49-M-05 |
| LOW | 5 | C49-L-01 … C49-L-05 |
| INFO | 2 | C49-I-01, C49-I-02 |
| **Total** | **15** | |

What Revision 6 gets right:
- The PostgreSQL 17 pinned-object classifier is correct: the 12000 threshold, all three exceptions, and the absence of PIN rows.
- `CB17` closes the exact example in C48-H-01. A changed operator estimator or type I/O mapping now changes D-17-DB.
- The digest order, dataset version, PC-17 text and governance statuses are consistent.

Why it still fails:
1. **C49-H-01.** Revision 6 replaced a two-way comparison between expressions and `pg_depend` with a one-way check driven by deparsed text. PostgreSQL deliberately omits implicit casts from that text, so a user-defined function can be called without appearing in the closure.
2. **C49-H-02.** `CB17` omits `pg_range`, a core PostgreSQL 17 catalog with two function callbacks. This is the same class of gap as C48-H-01.
3. **C49-H-03.** The effective-user rule for functions in views is wrong for PostgreSQL 17. Revision 6 restates it as the rule for `IM17`.

Each can produce a wrong NOT-A-PATH result. None is a demonstrated bypass in the live project, because no live evidence exists.

## 2. Provenance

### 2.1 Binding artifacts

Every blob was computed with `git rev-parse HEAD:<path>` before technical content was reviewed.

| Artifact | Expected = observed blob | Result |
|---|---|---|
| C39 Revision 6 | `87dd816325e2a1b6765f4cd96eda949c3eb09515` | MATCH |
| C49 remediation record | `6a8a5c3e2d5c728f802fad5a015a65979e7c58f1` | MATCH |
| C48 independent report | `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a` | MATCH |
| C39 Revision 5 | `9482e0ce85f7792f86b5bc3f42c050a20897d203` | MATCH |
| C48 prompt | `248d87174f8203470e2118d7c6a68456b9e3d2ad` | MATCH |
| D03 test plan | `9668050ed4ac9e7800b560674cff9536d1464852` | MATCH |
| Canonical contract | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` | MATCH |
| C17 migration | `d1a8d9a26627675823d914ce098aeb44fe883258` | MATCH |
| D02 migration | `8133f4230cc2d88fca681af1a88700c91e157515` | MATCH |

Also observed: the C49 prompt is blob `e77fe62345a11835d5e4c373fc443092c3a6ec36`, equal to the value in the C49 checkpoint. The checkpoint itself is `b8cd6f10f64852230294139e02e7ec8c95dd566c`.

### 2.2 Ancestry and changed files

| Check | Observed | Result |
|---|---|---|
| Local HEAD = remote branch head | `5f8f713…` | MATCH |
| C47 commit `0f096e7…` is an ancestor | Yes; 54 commits, all single-parent | MATCH |
| C48 report commit `501983e…` to HEAD | 52 commits, 4 files added | MATCH with checkpoint §2 |
| Files under `supabase/` changed since C47 | None | PASS |
| Application code changed since C47 | None | PASS |
| Revision 5, contract, test plan changed | No | PASS |

The four files added after the C48 report are Revision 6, the C49 record, the C49 prompt and the C49 checkpoint. All four are within the two C48 findings and their traceability. The other file added since C47 is the C48 report.

### 2.3 Revision 5 to Revision 6 scope

The diff is 42 insertions and 23 deletions, confined to the header and baseline, §5.4.4, §5.4.6, §5.4.8, PC-17, §8.3.2, §8.3.4, L-9/L-10, E-17, §9.3, RH-12, §13, §14 and §15. §8.3.8 (EXT-C), the guard function, the trigger design and the privilege sections are unchanged.

**Provenance verdict: PASS.** One stale identifier inside the C49 record is C49-L-01. It is not a binding artifact mismatch.

### 2.4 Independence statement

- This session did not author C39, C41, C43, C45, C47, Revision 6 or any C49 material. The Revision 6 and C49 commits are authored as `Sierra`, with no co-author trailer.
- The C45 and C47 commits carry a Claude co-author trailer, and project notes record that other Claude sessions also prepared C41 and C43. Those were separate sessions. If governance reads "the reviewer must not have authored C41…C47" as excluding the same model family, the Founder should decide whether this report satisfies that rule.
- This session read the project's short memory notes, which summarize earlier rounds. No conclusion below relies on them. Findings rest on the blobs in §2.1 and PostgreSQL source.

## 3. Disposition of the C48 findings

| Finding | C49 proposed status | Reviewer status | Reason |
|---|---|---|---|
| C48-H-01 — callback mappings not bound into D-17 | REMEDIATED — PENDING INDEPENDENT REVIEW | **OPEN — TECHNICAL** | The type and operator example is fixed. The allowlist still omits a core callback catalog (H-02), mapping rows are under-specified (M-03), and some callback targets are bound nowhere (M-04). |
| C48-M-01 — pinned-object reconciliation not explicit | REMEDIATED — PENDING INDEPENDENT REVIEW | **OPEN — TECHNICAL** | The classifier is correct and accepted at design level. The reconciliation around it is one-way (H-01), cannot be satisfied for some references (M-05), and depends on unspecified text parsing (M-01). |

"REMEDIATED — PENDING INDEPENDENT REVIEW" was a fair label for the submission. It does not survive this review as a closure.

## 4. New findings

Line numbers refer to Revision 6. PostgreSQL references are to tag `REL_17_12`, commit `702b3dc86d35bcc08c8e23cffa3c4d9fe9d32c85`.

### C49-H-01 — HIGH — One-way, text-driven reconciliation hides implicit calls (regression)

**Sections:** §5.4.6 step 6 (L427, L429), `IM17` (L633), E-17f and E-17j (L803).

**Observation.**
- Revision 5 required references from the deparsed text to *equal* the function's `PD17` edges, with any difference making the closure UNKNOWN. Revision 6 only requires that each reference found *in the text* has a `PD17` or `PIN17` proof. A `PD17` edge with no matching text reference no longer triggers anything.
- Revision 5's `IM17` was the set of recorded `pg_depend` rows. Revision 6 replaces it with edges "extracted from that source", meaning the deparsed text.
- PostgreSQL omits implicit coercions from deparsed text. `get_func_expr` prints only the argument when `funcformat == COERCE_IMPLICIT_CAST` (`ruleutils.c` 10568–10577). Implicit `CoerceViaIO` is dropped the same way (9458–9463). `pg_get_expr` passes `showimplicit = false` (2749).
- `find_expr_references_walker` still records these calls: the function for `FuncExpr`, and only the type for `CoerceViaIO` (`dependency.c`, `FuncExpr` and `CoerceViaIO` branches).
- `IM17` edges cover function references only (`refclassid = pg_proc`). An operator in a CHECK, policy or default is recorded against `pg_operator`, so it has no `IM17` edge and no stated expansion through `CB17`.

**Consequence.** Take a column default that uses a user-defined `AS IMPLICIT` cast function. The raw expression calls it and `pg_depend` records it. The deparsed text does not show it, so `IM17` has no edge for it and nothing becomes UNKNOWN. A reviewer can then record NOT-A-PATH. The SOURCE digest detects later *changes*, but not the initial omission.

**Remediation.**
1. Restore the two-way rule: an unmatched reference on either side makes the closure UNKNOWN.
2. Make the recorded `pg_depend` rows the primary edge set for `IM17`, across all relevant `refclassid` values. Use text only as a cross-check.
3. Expand operator, type, cast and operator-class references of `IM17` sources through `CB17`.
4. State how implicit casts are found, for example from the stored node tree. Pinned implicit casts have no `pg_depend` row, so they need this too.
5. Add negative tests for an implicit function cast, an implicit I/O cast and a user-defined operator in a CHECK or policy.

### C49-H-02 — HIGH — `CB17` omits `pg_range`

**Sections:** §5.4.6 (L425), `CB17` (L635), L-9/L-10, RH-12.

**Observation.** All `BKI_LOOKUP(pg_proc)` columns in the PostgreSQL 17 catalog headers were compared with Revision 6. After allowing for `pg_proc`, `pg_transform`, `pg_trigger` and `pg_event_trigger`, which are addressed by other components, one catalog is missing: `pg_range`.
- `rngcanonical` and `rngsubdiff` are `pg_proc` references (`pg_range.h` 47, 50). `rngsubopc` selects the comparison support function (44).
- They are called when range values are built and compared (`rangetypes.c`), on GiST page splits (`rangetypes_gist.c` 1792), in ANALYZE (`rangetypes_typanalyze.c` 230) and at planning time (`rangetypes_selfuncs.c` 707–714).
- `findRangeSubtypeDiffFunction` (`typecmds.c` 2405–2445) checks the signature, immutability label and EXECUTE. It does not restrict the language, so the function need not be C.

**Consequence.** If a range type is dropped and recreated under the same name with a different existing `subtype_diff` function, its `pg_type` rows show the same generic range I/O functions. `F17` is unchanged because no function changed. `CB17` therefore stays equal while the called function differs. This is C48-H-01 again for a different catalog.

L-10 does not cure this. Its title mentions PostgreSQL 17 sources outside the allowlist, but its only procedure is to inventory *extension* catalogs. Nothing in the procedure would reveal a missing core catalog.

**Remediation.** Add `pg_range` with range type, subtype, multirange type, collation, `rngsubopc`, `rngcanonical` and `rngsubdiff`. Replace the hand-written allowlist argument with a coverage table derived from every `pg_proc` reference in the PostgreSQL 17 headers, as Revision 5 did for `pg_proc` columns. Add a range case to RH-12.

### C49-H-03 — HIGH — Wrong effective user for functions in views

**Sections:** §5.1 (vi), §5.4.3 M-IM (L371), §5.4.6 M-IM paragraph (L429). The M-IM row predates Revision 6. Revision 6 restates it as the evaluation rule for `IM17`.

**Observation.** The design evaluates calls in a view without `security_invoker` under the **view owner**. The PostgreSQL 17 `CREATE VIEW` page says otherwise (`create_view.sgml` 321–334): functions in a view run with the privileges of the user executing the query, or of the function owner if `SECURITY DEFINER`, and `security_invoker` does not affect this. The source agrees. The rewriter sets `checkAsUser` for *relation* permission checks (`rewriteHandler.c` 3574–3576), while function EXECUTE is checked against `GetUserId()` (`execExpr.c` 2646).

**Consequence.** If a role such as `service_role` queries a view owned by a less privileged role, a `SECURITY INVOKER` function in that view runs as `service_role`. The design tests it with the view owner's privileges and can record a false NOT-A-PATH. In the opposite case it gives a false BYPASS-PATH.

**Related omission.** Index expressions also run as the *table owner* during ANALYZE (`analyze.c` 338), VACUUM (`vacuum.c` 2232) and index builds or REINDEX (`index.c` 1521, 3025, 3361, 3626). `REFRESH MATERIALIZED VIEW` runs as the owner too (`matview.c` 190). The M-IM row lists only the statement user.

**Remediation.** Use two separate rules for views: relation access is checked as the view owner unless `security_invoker`, and functions run as the current user or as the `SECURITY DEFINER` owner. Add a maintenance frame for index, statistics and type-analyze callbacks. Correct §5.1, §5.4.3 and §5.4.6 together, and add an ISO test using `current_user` inside a view.

### C49-M-01 — MEDIUM, blocking — D-17-DB now contains rows that the P4 transaction cannot reproducibly compute

**Sections:** `IM17` EDGE rows, `PIN17` TARGET rows, §7.1.2 step 5, §8.3.5, PC-17 IN-TXN.

**Observation.** PC-17 #3 requires D-17-DB to be recomputed inside one `DO` block. Revision 6 adds rows that depend on *parsing* expression text: `IM17` EDGE ("extracted from that source") and `PIN17` TARGET ("referenced by parsed body/default text"). No extraction algorithm is defined. Text alone does not resolve an overloaded function, because the argument types are not visible. In Revision 5 this extraction was E-17f evidence outside the digest, and D-17-DB was catalog reads only.

**Consequence.** Two correct implementations can produce different digests, and the in-transaction check cannot be written from this specification. The failure is closed, but it blocks PC-17.

**Remediation.** Keep D-17-DB to values computed directly from catalogs. Classify pin status for all catalog-derived referenced objects, and leave text-derived edges in E-17f and the matrix. Alternatively, specify a deterministic node-tree extraction and have it reviewed.

### C49-M-02 — MEDIUM — Implicit expression sources are incomplete

**Sections:** `IM17`, E-17j, M-IM.

A check of every `pg_node_tree` column in the PostgreSQL 17 headers shows these sources are not handled:

| Source | When it runs | Current coverage |
|---|---|---|
| `pg_trigger.tgqual` (`WHEN`) | DML | Digest of the trigger definition only. Its calls are not edges, yet `IM17` defers trigger edges to `T17`, which holds only the trigger function |
| `pg_partitioned_table.partexprs` | Row routing on DML | None |
| `pg_statistic_ext.stxexprs` | ANALYZE, as table owner | None |
| `pg_publication_rel.prqual` | Logical decoding | None. Low risk, since user-defined functions are not allowed there (`publicationcmds.c` 465–478) |

Operator references in `pg_constraint` (`conpfeqop`, `conppeqop`, `conffeqop`, `conexclop`) are also unbound. The first three drive the M-RI queries.

**Remediation.** Add the sources, or list each exclusion with its reason. `pg_class.relpartbound` can be excluded as constants.

### C49-M-03 — MEDIUM — `CB17` rows are not fully specified

**Section:** `CB17` (L635).

- **`pg_ts_config_map`:** `maptokentype` and `mapseqno` are not named. Without them, several dictionaries for one configuration have no unambiguous row identity, and their order is lost.
- **`pg_opclass`:** `opcdefault`, `opcintype` and `opckeytype` are not named. `opcdefault` decides which operator class is chosen when none is stated.
- **`pg_operator`:** `oprcanhash` and `oprcanmerge` are missing. PostgreSQL 17 `ALTER OPERATOR … SET` can now change `HASHES`, `MERGES`, `COMMUTATOR` and `NEGATOR`, which affects the support functions the planner may use.
- **`pg_aggregate.aggsortop`** and **`pg_ts_dict.dictinitoption`** are missing. The first redirects MIN/MAX planning to an operator. The second is input to the template's init function.
- **Relation routing:** `pg_class.relam`, `pg_foreign_table.ftserver` and `pg_foreign_server.srvfdw` are missing. Handlers are bound, but not which relation uses them.
- **Transforms:** §5.4.6 says `pg_transform` and `prosupport` are expanded using `CB17`, but the `CB17` definition lists neither. `PD17` holds transform function identities only "where applicable".
- **Invocation class** is a digest column with no defined list of values, so the canonical value is undefined and the runtime/planner/DDL question cannot be verified.
- **Scope** does not say whether temporary or TOAST objects are included. Temporary objects of other sessions would cause false differences.

**Remediation.** Publish a table per catalog: key columns, slots, metadata, allowed invocation class and effective-user frame.

### C49-M-04 — MEDIUM — Non-pinned functions in `pg_catalog` are bound nowhere

**Sections:** §8.3.1, §5.4.6 (L425), L-4, PC-01.

**Observation.** The design says callback targets in `pg_catalog` "remain version-bound by PC-01". *F* excludes the whole `pg_catalog` schema, so these targets have no `F17` or `X17` row. But initdb stops creating pinned objects before it loads the text-search dictionaries and PL/pgSQL (`initdb.c` 3108–3127). `plpgsql.control` sets `schema = pg_catalog`, and `snowball_func.sql.in` creates its functions there. An extension may also place functions in `pg_catalog`. These objects are NOT-PINNED, and an extension's content is not fixed by the server version number.

**Consequence.** `CB17` records a target name such as the PL/pgSQL handler, `PIN17` marks it NOT-PINNED, and no component binds its definition or privileges. The rows look complete although the definition is unbound.

**Remediation.** Extend *F* to every function classified NOT-PINNED, whatever its schema. Record installed extensions and their versions in a component. Keep PC-01 as the boundary for pinned functions only, and state that a superuser replacing a pinned function is undetected (L-4).

### C49-M-05 — MEDIUM — `PD17` cannot satisfy the new rule for some ordinary references, and RH-12 does not cover the design

**Sections:** `PD17` (L634), §5.4.6 (L427), RH-12 (L998), §7.1.1 P2 (L516), §13 step 9 (L1012).

1. **Class filter.** `PD17` admits `pg_proc`, `pg_operator`, `pg_class`, `pg_type` and `pg_transform`. PostgreSQL also records dependencies on `pg_ts_config`, `pg_ts_dict`, `pg_collation`, `pg_namespace`, `pg_opfamily` and `pg_constraint` from expressions. For example, the built-in `english` text-search configuration is created after pinning stops. A SQL-standard body containing `'english'::regconfig` therefore has a NOT-PINNED reference whose `pg_depend` row `PD17` filters out. Rule (a) can never be met, and the path is UNKNOWN permanently.
2. **RH-12 is not required.** P2 and §13 step 9 still require only RH-01…RH-11, so application could be requested without RH-12.
3. **RH-12(a) is partly not feasible as written.** `ALTER TYPE … SET` can change receive, send, typmod, analyze and subscript functions. It cannot change `typinput` or `typoutput`. That needs a drop and recreate, or a superuser catalog update, and the test must say which.
4. **Missing cases:** range callbacks, implicit casts, operators inside `IM17` sources, `ALTER OPERATOR … SET (HASHES/MERGES)`, a non-pinned `pg_catalog` function, and the effective user inside a view.

**Remediation.** Remove the class filter, or list the classes from the dependency walker. Add RH-12 to P2 and §13. Correct (a) and add the missing cases.

### LOW findings

| ID | Finding | Remediation |
|---|---|---|
| C49-L-01 | The C49 record header gives the Revision 6 source blob as `22cf6c4c…`. That is an early version from commit `6f1e1c2`. The final blob is `87dd8163…`. The prompt and checkpoint are correct. | Correct the record. |
| C49-L-02 | Status and reference drift. Revision 6 §15 calls C48-H-01 "OPEN — EVIDENCE" while the record calls it "OPEN — TECHNICAL". C48 itself assigned neither label. R-22 still cites L-1…L-9, and the E-17a text attaches the C47 function columns to `F17, CB17, PIN17` together. | Align the text. |
| C49-L-03 | §7.2 says the precondition block takes no lock on any user table except `calendar_events`. `IM17` now calls `pg_get_expr(…, relid, …)` in P4, which takes `AccessShareLock` on each relation (`ruleutils.c` 2740). It conflicts only with `ACCESS EXCLUSIVE`, but the claim and PC-16 are no longer accurate, and it affects lock-order analysis. | Correct §7.2 and PC-16, and measure it in RH-02. |
| C49-L-04 | §9.4 explains raw node-tree differences after a restore for `F17` only. `IM17` SOURCE and `CB17` `typdefaultbin` rows now also contain raw digests, which embed OIDs. After a legitimate restore they would be treated as an incident. L-8 has the same omission. | Extend the restore rule and L-8. |
| C49-L-05 | §9.3 says `PIN17` is unchanged by the migration. The guard's PL/pgSQL body calls `pg_catalog.convert_to`; the validator's does not. If "parsed body" includes string bodies, the TARGET set may change. | State that string bodies are excluded from TARGET rows, or adjust the delta. |

### INFO

- **C49-I-01.** The record cites the PostgreSQL development-branch Doxygen page for `IsPinnedObject`. The same logic was confirmed in the 17.12 source. Future documents should cite the 17 branch or tag.
- **C49-I-02.** `pretty = true` is deterministic under the fixed settings. However, the PostgreSQL manual recommends the default form for exact reproduction. Using `false` would be the more conservative choice for digests.

## 5. Answers to the 14 technical questions (prompt §3.A)

| # | Answer |
|---|---|
| 1 | **Partly.** The listed catalogs are real and relevant. The list is not complete for its scope: `pg_range` is missing (H-02), and routing fields are missing (M-03). `pg_transform` and `prosupport` are claimed under `CB17` but not defined there. |
| 2 | **Names are correct.** Every listed slot name matches the 17.12 headers, including the moving-aggregate callbacks and `typsubscript`. Omitted: `rngcanonical`, `rngsubdiff`, `rngsubopc`, `aggsortop`. Domain defaults are included. Extension registries are handled by L-10. |
| 3 | **Not fully.** NULL slots and row additions or removals are clear in principle. Row identity is incomplete for `pg_ts_config_map`, and relevant metadata is missing (M-03). Raw digests embed OIDs indirectly (L-04). |
| 4 | **No.** No invocation-class values are defined, and maintenance work that runs as the table owner is not modelled (H-03, M-03). |
| 5 | **No.** PC-01 plus `PIN17` is a reasonable boundary for *pinned* functions, subject to L-4. Non-pinned `pg_catalog` functions are bound nowhere (M-04). |
| 6 | **Adequate for extensions, not for core.** L-10 fails closed once an extension registry is identified. It has no step to detect a missing core catalog (H-02). |
| 7 | **Inclusion is consistent.** `CB17` is in D-17-DB, PC-17, E-17 and, through D-17, the snapshots and M-R. The order and `c49-v3` agree. The in-transaction computation is not reproducible for `IM17` and `PIN17` (M-01). |
| 8 | **`CB17`: yes.** The migration creates no type, operator, cast, index or language. **`PIN17`: only if string bodies are excluded** (L-05). The `F17`, `X17` and `T17` deltas are correct. |
| 9 | **No.** They do not imply Development testing, which is correct. Coverage and feasibility are insufficient and RH-12 is not a gate (M-05). |
| 10 | **Yes, both.** `ProcedureCreate` records type dependencies, and `GenerateTypeDependencies` records the default expression with `classid = pg_type` (`pg_type.c` 715–717). The same `classid` also carries I/O-function dependencies of base types, so `IM17` must keep the two apart. |
| 11 | **Mostly.** The statement's effective user is right for INSERT, UPDATE and COPY. `ALTER TABLE … ADD COLUMN` and logical-replication apply also use the default (`tablecmds.c` 7868, `worker.c` 777) and are not listed. The UNKNOWN fallback is right. The wider M-IM rule is wrong for views (H-03). |
| 12 | **Yes, as a definition.** POLICY and EXCEPTION rows bind the version, the threshold and all three exceptions. They are constants written by the design, not values read from the server. They detect a changed definition, not a modified server build. |
| 13 | **No.** SOURCE rows are sound for the listed sources. EDGE rows are not canonical, and implicit calls are not discoverable from deparsed text (H-01, M-01). Pinned implicit casts appear in neither the text nor `pg_depend`. |
| 14 | **The function choices are correct** for each listed source, and `relid = 0` is valid for domain defaults because they contain no column references. Output is stable under the fixed settings. The set of sources is incomplete (M-02). |

## 6. Answers on pinned-object reconciliation (prompt §3.B)

| # | Answer |
|---|---|
| 1 | PostgreSQL 17 stores **no** PIN rows. `dependency.h` has no `DEPENDENCY_PIN`, and `recordMultipleDependencies` skips pinned referenced objects (`pg_depend.c` 113). Revision 6 is correct. |
| 2 | **Correct and complete.** `FirstUnpinnedObjectId` is 12000 (`transam.h` 196). `IsPinnedObject` (`catalog.c` 384–435) has exactly the three stated exceptions. |
| 3 | **Yes.** The function accepts any catalog class, and there are no further exceptions. Catalogs without their own OID, such as `pg_range`, `pg_index` and `pg_ts_config_map`, are classified through the object they reference. |
| 4 | **Yes** for a change of classification. Using OIDs only as a predicate is correct. |
| 5 | **The three outcomes are right, but the rule is one-way** (H-01), and `PD17`'s class filter makes outcome (a) impossible for some references (M-05). |
| 6 | **Yes.** It rejects the "all of `pg_catalog` is pinned" shortcut and still follows pinned targets as calls. The remaining gap is the definition of non-pinned targets (M-04). |
| 7 | **Included everywhere required, and fails closed.** The TARGET set is not reproducibly defined (M-01). |
| 8 | **(d), (e) and (g) are feasible. (f) is feasible as a test of the predicate.** They do not alter system OIDs. They do not test the reverse direction of the reconciliation, which is where H-01 lies. |

## 7. Canonicalization and traceability (prompt §3.C)

| Check | Result |
|---|---|
| `c49-v3` used for all D-17 components, rule 7 and the listing | PASS |
| `c47-v2` and `c45-v1` survive only as history | PASS |
| D-17-DB order equals the component table order | PASS |
| `CB17` and `PIN17` in PC-17, E-17, E-17f, §5.4.8 and §9.3 | PASS |
| PC-17 free of duplicated or contradictory component text | PASS |
| Record no longer claims PostgreSQL 17 has PIN rows | PASS |
| Record's source blob | FAIL (L-01) |
| RH-12 linked to the operational gates | FAIL (M-05) |
| Restore rule extended to the new raw digests | FAIL (L-04) |
| Domain-default digests in `CB17` and calls in `IM17` | Defined, with a duplicate digest in both. Acceptable |

## 8. Reassessment of C46 and C44 findings

| Finding | C48 status | C49 reviewer status | Reason |
|---|---|---|---|
| C46-H-01 | OPEN — EVIDENCE | **OPEN — TECHNICAL** | `F17` and `fdef_sha256` are intact. Its reference closure depended on the equality rule that Revision 6 removed (H-01). |
| C46-M-01 | OPEN — EVIDENCE | **OPEN — EVIDENCE** | §8.3.8 is unchanged. TQ-09 and EXT-C evidence are absent. |
| C44-H-01 | OPEN — TECHNICAL | **OPEN — TECHNICAL** | Reachability is affected by H-01, H-02 and H-03. |
| C44-H-02 | OPEN — EVIDENCE | **OPEN — EVIDENCE** | The phase sequence is unchanged and there is no PER. M-01 must also be fixed before PC-17 #3 can run. |
| C44-H-03 | OPEN — TECHNICAL | **OPEN — TECHNICAL** | Digest completeness and canonical form are affected by H-02, M-01, M-03 and M-04. |
| C44-M-01 | OPEN — EVIDENCE | **OPEN — EVIDENCE** | No live inventory. `WHEN` clause calls also need mapping (M-02). |
| C44-M-02 | OPEN — EVIDENCE | **OPEN — EVIDENCE** | No project-specific restore evidence. |
| C44-L-01 | CLOSED | **CLOSED** | Unchanged. |

## 9. C-1…C-4 and P0

- **C-1: NOT MET.** Revision 6 is not accepted. A further revision and a fresh independent review are needed.
- **C-2 / P0: NOT STARTED.** It needs separate Founder authorization, complete E-01…E-19, D-17, D-18, the reachability matrix and a PER.
- **C-3: NOT MET.** D-C41-01 and D-C41-02 must be decided on that evidence.
- **C-4: NOT MET.** D-C43-01 is undecided.

## 10. Founder decisions and governance

No decision is made or implied here.

| Item | Status |
|---|---|
| C40 / C42 / C44 / C46 / C48 | FAIL / PASS WITH CONDITIONS / FAIL / FAIL / FAIL (unchanged) |
| **C49** | **FAIL** |
| D-C41-01, D-C41-02, D-C43-01, CA-01 | OPEN |
| `service_role` privileges | No revocation or change |
| Gate A, Gate B | NOT PASSED |
| D03 | OPEN |
| Cloud Adapter | BLOCKED |
| Migration drafting | NOT AUTHORIZED |
| Development database access | NOT AUTHORIZED |
| TR-01 | OPEN; no IM case against the Revision 3 reference |
| TQ-09, TQ-10 | OPEN |

Revision 6, the C49 record and the checkpoint state these consistently. The one exception is the C48-H-01 label in C49-L-02.

## 11. Scope, limitations and sources

**No runtime evidence was produced.** This review ran no SQL, contacted no database and accessed no Supabase service. It created no migration, changed no application file and opened no PR. It did not merge, deploy or use Codex. RH-05, RH-10 and RH-12 remain unexecuted. The consequences in §4 come from reading source and documentation; they were not reproduced on a server.

Other limits:
- Whether the live project has any range type, implicit cast, custom operator or affected view is unknown. The severities concern the completeness of the design's proof, not a known exposure.
- A text search of the repository's migration files found no custom type, domain, cast, operator, aggregate or extension creation. That says nothing about objects present only in the live database.
- Coverage was checked by listing `pg_proc` references and `pg_node_tree` columns in the catalog headers. Callbacks held only in C code, hooks or extensions cannot be found this way.
- Supabase may ship a modified PostgreSQL build. The source reviewed is upstream 17.12, matching the version recorded in C17.

**Sources read at tag `REL_17_12`** (https://github.com/postgres/postgres/tree/REL_17_12):
- `src/backend/catalog/`: `catalog.c`, `dependency.c`, `pg_depend.c`, `pg_type.c`, `pg_proc.c`, `pg_range.c`, `index.c`
- `src/include/catalog/pg_*.h`, `src/include/catalog/dependency.h`, `src/include/access/transam.h`
- `src/backend/utils/adt/`: `ruleutils.c`, `rangetypes.c`, `rangetypes_gist.c`, `rangetypes_typanalyze.c`, `rangetypes_selfuncs.c`, `ri_triggers.c`
- `src/backend/commands/`: `typecmds.c`, `analyze.c`, `vacuum.c`, `matview.c`, `publicationcmds.c`, `tablecmds.c`
- `src/backend/executor/execExpr.c`, `src/backend/rewrite/rewriteHandler.c`, `src/backend/replication/logical/worker.c`
- `src/bin/initdb/initdb.c`, `src/pl/plpgsql/src/plpgsql.control`, `src/backend/snowball/snowball_func.sql.in`
- `doc/src/sgml/`: `bki.sgml`, `catalogs.sgml`, `ref/create_view.sgml`, `ref/alter_type.sgml`, `ref/alter_operator.sgml`, `ref/create_type.sgml`, `ref/create_cast.sgml`

---

**C49 reviewer decision: FAIL.**
**Next action:** prepare a documentation-only Revision 7 for the three HIGH and five MEDIUM findings, then obtain another independent review. Do not start P0 or migration drafting on this report.
