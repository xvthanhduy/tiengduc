# C50 — C39 Revision 7: change, validation and governance report

**Result:** COMPLETE as a documentation deliverable. This is not a PASS and not an acceptance of the design.
**Revision 7:** `docs/calendar/c39-forward-sql-design-revision-7.md`, blob `f3049e6fec036e630988a77f14ed54485148164c`, 1,501 lines, 284,635 bytes. New file in a local working copy; **not committed, not pushed**.
**Status of every C49 finding:** `REMEDIATED — PENDING INDEPENDENT REVIEW`.

## B. Change report

| C49 finding | Revision 7 section(s) changed | Change made | Remaining limitation |
|---|---|---|---|
| C49-H-01 | §5.4.6 step 6; §5.4.7; §5.4.8; §8.3.2 `IM17`, `PD17`; §8.3.11; §8.3.12; E-17f, E-17j; RH-12(h)…(l), (t), (u); R-28 | `pg_depend` rows are the primary edge set. Reconciliation runs in both directions (BR-1…BR-5); any unmatched entry is UNKNOWN. Calls that neither `pg_depend` nor deparsed text shows are listed as UR-1…UR-8, with a catalog-derived type closure. | The node-tree method (NT) needed for pinned implicit casts and I/O casts is only proposed. It is not validated (L-12, TQ-11). |
| C49-H-02 | §8.3.2 `CB17`; §8.3.9 parts A, C, F; RH-12(m); R-29 | `pg_range` added with both callbacks and its selectors. The hand-written list is replaced by register `CR17`, which accounts for all 43 `pg_proc` references in the 17.12 headers. | Callbacks in C code, hooks and extensions are outside the register (L-3, L-5, L-10, L-11). `canonical` needs a compiled fixture to test. |
| C49-H-03 | §5.1; §5.4.3 (M-IM, M-RI, new M-MT, M-LR); §5.4.6 steps 4–6; new §5.4.9; RH-12(p), (q); R-30 | Relation-permission frame and function-execution frame are separated. Functions in a view run as the querying user; maintenance runs as the table owner. | Source reading only; no runtime proof. |
| C49-M-01 | §8.3.2 `IM17`, `PIN17`; §8.3.4 rules 11–13; §7.1.2; §8.3.12; §8.3.13; RH-12(w); R-31 | Digests contain only rows computable by fixed catalog queries. Parsed references moved to a separate evidence layer. Withdrawn: `EDGE` rows. | Reproducibility by two independent implementations is specified, not shown. |
| C49-M-02 | §8.3.10 (register `ES17`); §8.3.9 part B; E-17j; RH-12(q), (r) | All 16 `pg_node_tree` columns assessed: 15 included, `relpartbound` excluded with a reason. Trigger `WHEN`, partition keys, extended statistics, row filters and constraint operators added. | None beyond review and rehearsal. |
| C49-M-03 | §8.3.2 `CB17`; §8.3.9 parts A, B, E; §5.4.9; §8.3.1; §8.3.4 rule 12; RH-12(a)…(c), (n), (v), (x) | Exact columns, keys, selectors and metadata for each catalog; closed vocabulary `c50-ic1`; rules for temporary and TOAST objects. | None beyond review and rehearsal. |
| C49-M-04 | §8.3.1; §8.3.2 `F17`, `X17`, new `EX17`; L-4, L-11; RH-12(o) | Scope is decided by pin status, not schema, so non-pinned `pg_catalog` functions are bound. Extension inventory added. | The version text does not prove shared-library content (L-11). |
| C49-M-05 | §8.3.2 `PD17`; §8.3.11 (register `DC17`); §7.1.1 P2; §9.3 item 6; §12 RH-12 and §12.3; §13 steps 4 and 9 | Class filter removed. RH-12 is mandatory in P2 and §13, with infeasible cases replaced by feasible PostgreSQL commands. | RH-12 is specified, **not executed**. |
| C49-L-01 | §2 provenance note | Correct Revision 6 blob stated, and the intermediate blob in the C49 record explained. | The historical record was not edited. |
| C49-L-02 | Revision history; §9.2 E-17a; §14 R-24…R-27; §15 | Review statuses aligned; `CB17`/`PIN17` separated from the `F17` columns. | — |
| C49-L-03 | §7.1.2; §7.2; PC-16; §8.3.4 rule 13; RH-02 | The claim "no lock on other user tables" is corrected: deparsers take `ACCESS SHARE`, partly until the transaction ends. | Lock footprint not measured. |
| C49-L-04 | §9.4; L-8; RH-10(d) | Restore rule extended to `IM17` and `CB17` raw digests. | Depends on NT where a source has implicit coercions. |
| C49-L-05 | §8.3.2 `PIN17`; §9.3 item 6; L-13; RH-12(d) | Pinned references in string bodies are explicitly outside `PIN17` TARGET rows. | Found only by body review. |
| C49-I-01 | §5.4.6 step 6d; §8.3.2 `PIN17` | Source tag and file cited for the pin rule. | Upstream source is not evidence about the Supabase build. |
| C49-I-02 | §8.3.2; §8.3.4 rule 1; §8.3.10 | Default (non-pretty) deparser form everywhere in digests. | — |

### Author observations that are not C49 findings (§16)

1. The expected migration delta now includes `PD17`: +2 and −2 rows.
2. PostgreSQL 17's `MAINTAIN` privilege is not in `EP18`; left open as TQ-12.
3. Internal foreign-key trigger names contain an OID; a restore rule was added.
4. System views, including `pg_timezone_names`, are not pinned and are now in scope.

## C. Validation report

| Check | Result |
|---|---|
| Revision 6 source blob | `87dd816325e2a1b6765f4cd96eda949c3eb09515`; matches, unchanged after the work |
| Branch and HEAD | `feature/sierra-calendar-cloud-v1`, `5f8f713193ad0113c4a589391cfc8085ca93e507`; local and remote equal at start and at the end; no drift |
| Revision 7 path | `docs/calendar/c39-forward-sql-design-revision-7.md` |
| Section coverage | All Revision 6 sections are present (the title and the §8.3.7 heading text were updated). Of 1,075 text segments split at line breaks (1,074 lines), 1,000 are kept byte for byte and 75 were edited; each edited segment was compared with its Revision 6 text. New: §5.4.9, §8.3.9–§8.3.13, §12.3, §16 |
| Cross-references | All internal §, RH, R, L, TQ, BR, UR, ST, IC and EF references resolve. §2.1, §10.3, §13.2, §13.3, §13.5 and §13.6 point to other documents, as in Revision 6 |
| Component consistency | One order of 14 components: `F17, X17, T17, TP17, ET17, IM17, PD17, CB17, PIN17, EX17, RA, MG, RC, PA`. Dataset version `c50-v4`; older versions appear only as history |
| Registers against source | 43 `pg_proc` references in 16 headers and 16 `pg_node_tree` columns in 12 headers, recounted in the PostgreSQL 17.12 source; every one of these columns is named in Revision 7 |
| SQL listings | Parsed only, with a PostgreSQL 18 grammar and no database: four of five blocks parse. The fifth is an unchanged Revision 6 PL/pgSQL fragment that a SQL parser cannot read on its own; it was not checked |
| Quality gate §9 | All items met on the author's own check. This is not independent review |

**Unresolved technical questions:** TQ-01…TQ-10 where still open, plus TQ-11 (node-tree method) and TQ-12 (`MAINTAIN`). Consequence of TQ-11: **PC-17 at P0 is expected to stay BLOCKED until RH-12(u) has run in an isolated instance and been independently accepted.** That run needs its own Founder authorization.

**Tests specified but not executed:** RH-01…RH-12, including RH-12(a)…(x), and every IM case. PostgreSQL statements come from upstream source reading and prove nothing about the deployed Supabase build.

**Files changed:** Revision 7 only (new, uncommitted). This report and a copy of Revision 7 are in the project files.

**Files explicitly not changed:** Revision 6 and all earlier revisions; the C49 remediation record; the C49 report; the test plan (`9668050e…`, TR-01 stays OPEN); the contract; the checkpoint; all application code, SQL, migrations and configuration.

## D. Governance status

- C49 verdict on Revision 6 stays **FAIL**. No C49 finding is closed.
- Revision 7 is pending a fresh independent review.
- Gate A: NOT PASSED. Gate B: NOT PASSED. D03: OPEN. Cloud Adapter: BLOCKED.
- P0: NOT AUTHORIZED. Migration drafting: NOT AUTHORIZED. Development and Production database access: NOT AUTHORIZED.
- Founder decisions D-C41-01, D-C41-02, D-C43-01 and CA-01: unchanged and OPEN.

**Confirmation.** No application code, SQL, migration, database, Supabase, Cloudflare or Production operation, no runtime test, and no commit, push, PR, merge or deployment was performed.

**Next step:** fresh independent review of the exact Revision 7 blob above, by a reviewer who did not author it.
