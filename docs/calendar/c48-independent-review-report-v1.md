# C48 — Independent Read-only Review of C39 Revision 5
**Review date:** 22 December 2026  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Reviewed commit:** `0f096e79a362196d35e315cb9dc57bb05509d491`  
**Reviewer:** SIERRA (ChatGPT, GPT-6), independent technical review. The reviewer did not author C39, C41, C43, C45 or C47. This is SIERRA's review, not a report authored by Claude.  
**Mode:** READ-ONLY document, source and provenance review. No SQL, Supabase, database, Production, runtime, ISO or application access.

## 1. Executive verdict

**C48 VERDICT: FAIL — C39 Revision 5 is not accepted for migration drafting.**

| Severity | Count |
|---|---:|
| BLOCKER | 0 |
| HIGH | 1 |
| MEDIUM | 1 |
| LOW | 0 |
| INFO | 0 |
| **Total** | **2** |

C47 materially addresses both C46 findings in the document text. However, Revision 5 still does not bind every implicit call edge identified by its own L-9 analysis into D-17. A change to a type's input/output function mapping or an operator's selectivity-estimator mapping can alter the effective call graph without changing F17, PD17 or D-17. This is a HIGH integrity gap.

A separate reconciliation rule also needs clarification: PostgreSQL does not create pg_depend rows for pinned objects, while §5.4.6 currently requires deparsed references to equal PD17 edges without explicitly excluding those pinned references. This can produce false UNKNOWN classifications and block PC-17 even when the missing edges are expected PostgreSQL behavior.

The external consistency controls EXT-C1…EXT-C4 are materially better and fail closed. They do not remove the evidence dependency: PC-17-EXT remains BLOCKED unless every external source can be frozen and the change-log source covers the full boundary.

**C39 Revision 5 remains NOT ACCEPTED.** This review authorizes no migration drafting, SQL, database access, privilege change, Cloud Adapter work or deployment.

## 2. Provenance verification

### 2.1 Reviewed branch and commit

| Check | Expected | Observed | Result |
|---|---|---|---|
| Repository / branch | xvthanhduy/tiengduc / feature/sierra-calendar-cloud-v1 | Same | MATCH |
| C47 commit | 0f096e79a362196d35e315cb9dc57bb05509d491 | Same | MATCH |
| C45 base commit | 5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4 | Compare base and merge base | MATCH |
| C47 ancestry comparison | One fast-forward commit after C45 | Ahead by 1, behind by 0; total commits 1 | MATCH |
| Current branch HEAD | C47 commit | Branch ref compares IDENTICAL to 0f096e79a362196d35e315cb9dc57bb05509d491 | MATCH |
| Changed-file scope | Exactly five C47 documentation paths | Exactly five paths listed below | MATCH |

Changed paths from C45 to C47:
1. docs/calendar/c39-forward-sql-design-draft-v1.md
2. docs/calendar/c46-independent-review-report-v1.md
3. docs/calendar/c47-c39-revision-5-remediation-record-v1.md
4. docs/calendar/c48-claude-independent-review-prompt-v1.md
5. docs/calendar/end-of-day-checkpoint-2026-12-20.md

No path under supabase/ appears in the C47 comparison. No application-code path appears in the comparison.

### 2.2 Artifact blob verification

| Artifact | Expected blob | Observed blob | Result |
|---|---|---|---|
| C39 Revision 5 | 9482e0ce85f7792f86b5bc3f42c050a20897d203 | Same | MATCH |
| C47 remediation record | e2bb62aec74f0e68ad22dafad2f554de551c4efb | Same | MATCH |
| Checkpoint at C47 | ea2a5c06ead69268fb042c02327e2fde07d97b7b | Same | MATCH |
| C46 report | 70ecc6d89f7a6bf33ef060270af0a03c7aa28598 | Same | MATCH |
| C39 Revision 4 at C45 | e0344c5ec31c15144fc885ac3e846bb56e5ca8a5 | Same | MATCH |
| Checkpoint before C47 | 4a4a5d95bc7ecaff74be04e208984a4752cace99 | Same | MATCH |
| C45 remediation record | 2d7df0dcc57e00935e1020279f8e005ef1391f22 | Same | MATCH |
| C44 report | 355383c68b3e38446f8f3e8bb84383fde30ee60f | Same | MATCH |
| C46 prompt | da8f748775df27464fe8f2ba9908efbc19aff80f | Same | MATCH |
| D03 test plan | 9668050ed4ac9e7800b560674cff9536d1464852 | Same | MATCH |
| Canonical contract | a13625a5e42b992f337ddc81c14ed5e7f89a0766 | Same | MATCH |
| C43 remediation record | 55e9ca175b0d3ea3b0d0d532cd72add51e5568cb | Same | MATCH |
| C42 review report | f0483bed637f059d29747e8c9c5a6bbde4477486 | Same | MATCH |
| C17 migration | d1a8d9a26627675823d914ce098aeb44fe883258 | Same | MATCH |
| D02 migration | 8133f4230cc2d88fca681af1a88700c91e157515 | Same | MATCH |
| C48 prompt (self-blob recorded by C47 final report) | 248d87174f8203470e2118d7c6a68456b9e3d2ad | Same | MATCH |

**Provenance verdict: PASS.** The exact C47 baseline and all expected artifacts match. The branch HEAD is unchanged from the reviewed C47 commit at the time of review. Provenance does not establish live Development state.

### 2.3 C39 Revision 4 → Revision 5 scope

The C39 diff contains 151 changed lines (101 additions, 50 deletions). The substantive changes are confined to:
- F17 function-definition coverage, fdef_sha256 and PD17;
- the related M-NC / M-IM / E-17f reachability procedure;
- canonical serialization settings and dataset version c47-v2;
- the P3→P4 external controls EXT-C1…EXT-C4 and PC-17-DB / PC-17-EXT;
- associated evidence, test, risk, traceability and governance text.

The C47 remediation record, C47 final report and C48 prompt identify the same scope. No unrelated migration or application change was found.

## 3. Finding C48-H-01 — HIGH
**Title:** Implicit type/operator callback mappings are not bound into D-17.

**Affected sections:** C39 §5.4.6 step 6; §8.3.2 F17 / PD17 / D-17-DB; §8.3.7 L-9; E-17f; §5.4.8.

### Observation

Revision 5 correctly recognizes in L-9 that some calls are not recorded as ordinary function references:
- type input/output functions invoked by I/O-conversion casts, recorded only as a dependency on the type;
- operator selectivity estimators, oprrest and oprjoin;
- other planner-time calls.

L-9 says E-17f maps casts to pg_type.typinput / typoutput and operators to oprcode / oprrest / oprjoin. However, the canonical digest does not bind all of those mappings:

1. PD17 only admits refclassid values pg_proc, pg_operator, pg_class and pg_transform. It excludes pg_type, so the type dependency that represents an I/O-conversion cast is not in PD17.
2. F17 binds function definitions, but does not bind the pg_type mapping from a type identity to typinput / typoutput.
3. For pg_operator references, PD17 records the operator description and the implementing function oprcode. Its specified row does not record oprrest or oprjoin. PostgreSQL 17 explicitly permits an operator owner to change those mappings using ALTER OPERATOR ... SET (RESTRICT = ..., JOIN = ...), without changing the operator's identity.
4. E-17f is a derived extraction/reconciliation item, not a canonical D-17 component. No separate canonical component binds these type/operator callback mappings.
5. fdef_sha256 binds the caller function definition, not the catalog mapping that selects the callback.

PostgreSQL 17 documents typinput and typoutput as function references in pg_type, and oprcode, oprrest and oprjoin as function references in pg_operator. The latter two are explicitly the restriction and join selectivity estimation functions. These catalog mappings can therefore determine which function is invoked even when the caller's SQL-standard body, argument defaults and function definition are unchanged.

### Consequence

An ALTER OPERATOR ... SET (RESTRICT = ..., JOIN = ...) change can replace an operator's estimator callbacks while leaving the referenced operator identity, caller body, F17 and the currently specified PD17 row unchanged. Likewise, the type-to-I/O-function mapping is not represented in D-17. A reachability/body-review result could consequently remain associated with an unchanged D-17 digest even though an implicit callback path changed.

This contradicts the completeness claim needed by §5.4.6 and the invalidation rule in §5.4.8. It leaves the C44-H-01 / C44-H-03 execution-boundary assurance incomplete.

**Classification: HIGH; BLOCKING for PC-17 and acceptance of Revision 5.**

### Required remediation

- Add canonical, name-stable and deterministically serialized mappings for relevant pg_type callbacks (at minimum typinput and typoutput for types reachable from reviewed paths).
- Add canonical operator mappings including operator identity, operand/result types, oprcode, oprrest and oprjoin for operators reachable from reviewed paths.
- Include these mappings in D-17-DB and the relevant reachability evidence, or define an equally complete reviewed alternative.
- Expand E-17f to include every mapped callback as a path edge and bind the review to the callback mapping digest as well as the function definition digest.
- Add negative tests that change only a type callback mapping and only an operator estimator mapping. Each change must alter the relevant canonical digest and invalidate dependent matrix rows.
- Reassess the scope of “other planner-time calls” in L-9 so it is either covered by a canonical component or explicitly classified UNKNOWN / BLOCKING.

## 4. Finding C48-M-01 — MEDIUM
**Title:** PD17 reconciliation does not explicitly account for PostgreSQL pinned objects.

**Affected sections:** C39 §5.4.6 step 6; §8.3.1; §8.3.2 PD17; §8.3.7 L-4 / L-9.

### Observation

Section 5.4.6 says references extracted from SQL-standard bodies and argument defaults must equal that function's PD17 edges, and any difference makes closure UNKNOWN.

PostgreSQL's pg_depend documentation explains that objects pinned during initdb are not represented by pg_depend entries. Built-in pg_catalog functions and operators are examples of the system objects covered by the pinned-object rule. Yet a deparsed SQL-standard body or default expression can still contain references to such objects.

Section 8.3.1 says pg_catalog functions are bound through server_version_num, but §5.4.6 does not state that pinned references are excluded from the equality comparison or how they are separately accounted for.

### Consequence

A valid body/default that calls a pinned pg_catalog function or operator can produce a deparsed reference with no corresponding PD17 row. Under the literal equality rule, the closure becomes UNKNOWN. This is fail-closed rather than a demonstrated bypass, but it can make PC-17 unnecessarily or permanently BLOCKED for ordinary SQL-standard bodies and defaults.

### Required remediation

- Define the exact reconciliation set: distinguish dependencies expected to appear in pg_depend from pinned objects for which PostgreSQL intentionally stores no row.
- Bind the pinned-object baseline to the documented server-version boundary and record the resolved identity separately; do not silently treat a missing edge as safe.
- Add RH tests for SQL-standard bodies and argument defaults that call representative pinned pg_catalog functions/operators. The expected result should be a complete, non-false-UNKNOWN closure while preserving UNKNOWN for genuinely unexplained missing edges.

**Classification: MEDIUM; BLOCKING until the reconciliation rule is made reproducible.**

## 5. C46 finding dispositions

| Finding | C47 proposed status | C48 reviewer status | Rationale |
|---|---|---|---|
| C46-H-01 — missing prosqlbody / proargdefaults coverage | REMEDIATED — PENDING INDEPENDENT REVIEW | **OPEN — EVIDENCE** | F17 now binds raw and deparsed SQL-standard bodies and argument defaults; fdef_sha256, PD17 and review invalidation are specified. RH-05 / RH-10 remain unexecuted, and C48-H-01 shows that the broader implicit-call closure is still incomplete. |
| C46-M-01 — external components not revalidated between P3 and P4 | REMEDIATED — PENDING INDEPENDENT REVIEW | **OPEN — EVIDENCE** | EXT-C1…EXT-C4 are a materially improved, fail-closed design. Whether all actors can be held off and whether a log covers every external source remain unverified; PC-17-EXT remains BLOCKED if EXT-C4 is unavailable. |

The C47 wording “REMEDIATED — PENDING INDEPENDENT REVIEW” is justified as a description of the textual remediation. It is not equivalent to CLOSED and does not establish runtime or platform evidence.

## 6. Reassessment of C44 findings

| Finding | C46 status | C48 status | Rationale |
|---|---|---|---|
| C44-H-01 — indirect SECURITY DEFINER reachability | OPEN — TECHNICAL | **OPEN — TECHNICAL** | The reachability model is substantially improved, but C48-H-01 leaves implicit callback mappings outside D-17. |
| C44-H-02 — PC-17 / PC-18 operational sequence | OPEN — EVIDENCE | **OPEN — EVIDENCE** | The phase sequence is clearer, but no complete PER, M0-draft evidence set or authorized application evidence has been produced in C48. |
| C44-H-03 — D-17 / D-18 integrity digest completeness | OPEN — TECHNICAL | **OPEN — TECHNICAL** | C48-H-01 identifies a further D-17 mapping gap; C48-M-01 also needs reconciliation clarification. |
| C44-M-01 — E-17 trigger attachment mapping | OPEN — EVIDENCE | **OPEN — EVIDENCE** | The canonical dataset design is improved; the live E-17 inventory and complete matrix remain uncollected. |
| C44-M-02 — TQ-01 restore evidence | OPEN — EVIDENCE | **OPEN — EVIDENCE** | Project-specific backup type and separately authorized restore evidence remain absent. |
| C44-L-01 — pg_dump post-data wording | CLOSED | **CLOSED** | The corrected distinction between pre-data table constraints and post-data triggers/indexes remains sound. |

## 7. C46-M-01 / EXT-C assessment

- EXT-C1 names an accountable owner only in a future apply authorization, requires a complete actor/automation list and a hold-off method for each, and blocks if any actor cannot be listed or held off.
- EXT-C2 requires an attested external re-read immediately before BEGIN, compares #2b to #1, records the interval and proposes a five-minute maximum.
- EXT-C3 requires the first post-COMMIT action to re-read the external components and treats any difference or unavailable component as an incident.
- EXT-C4 requires change-log corroboration over the #2b→#4 interval and explicitly classifies absent/incomplete logs as UNAVAILABLE.
- The document correctly states that equal before/after reads do not exclude a change-and-revert inside the bracket; EXT-C1 and EXT-C4 are the preventive and detective controls for that residual.
- The same-session-window rule is explicitly withdrawn as a control.
- The five-minute value is a reasonable proposal for review, not a control by itself and not a Founder decision. It must be checked against the real collection time and operator workflow before adoption.
- PC-17-EXT is correctly fail-closed: P0 requires the control design to be accepted and the EXT-C4 source/coverage identified; P3 additionally requires EXT-C1 and EXT-C2; post-application acceptance requires EXT-C3 and EXT-C4 PASS.

**Conclusion:** C46-M-01 is remediated at the design-text level, but remains OPEN — EVIDENCE. The document does not claim that the platform currently supports the freeze or log requirements.

## 8. Traceability and TR-01

The C47 remediation record contains:
- a C46 finding-by-finding remediation matrix;
- a C46 finding → C39 sections → evidence → preconditions/postconditions → IM/RH → risk/TQ traceability matrix;
- a related-recheck table for E-17, PC-17, serialization and traceability;
- a self-check against all seven C46-H-01 remediation requirements and the C46-M-01 control requirements.

TR-01 remains OPEN and preserves the C46 §7 condition: no IM case may be executed using the Revision 3 reference; re-binding occurs only after the design revision is independently accepted, the plan is re-bound to that accepted revision, the changed reference receives consistency review, the exact plan blob is recorded, and IM execution is separately authorized.

This is consistent with the unchanged D03 test-plan blob. No IM case is authorized or claimed as executed by C48.

## 9. C42 C-1 and remaining sequence

**C-1 (re-targeted to Revision 5): NOT MET.** C48 returns FAIL; C39 Revision 5 is not accepted.

Remaining requirements:
- **C-2 / P0:** a separately authorized read-only evidence task, complete E-01…E-19, M0-draft, D-17/D-18 canonical datasets and digests, the reachability matrix, PC-01…PC-18 / PC-E PRE-EV assessments and a PER. C48 did not perform P0.
- **C-3:** D-C41-01 and D-C41-02 remain OPEN and must be based on complete evidence; UNKNOWN or BYPASS-PATH rows prevent a pass unless the Founder explicitly decides on a named row.
- **C-4:** D-C43-01 remains OPEN. No revocation of TRIGGER, TRUNCATE or REFERENCES from service_role is made, proposed as decided, or implied by this review.
- **CA-01:** remains OPEN for the Founder.
- Any C48-H-01 remediation requires a further revision and fresh independent review before C-1 can pass.

## 10. Founder decisions and governance status

No decision is made or implied:
- D-C41-01 — OPEN.
- D-C41-02 — OPEN.
- D-C43-01 — OPEN; no service_role privilege changes.
- CA-01 — OPEN.
- No EXT-C accountable owner is selected.
- No residual limitation is accepted.
- No five-minute bound is adopted as a Founder decision.

Governance status remains:
- C40: FAIL.
- C42: PASS WITH CONDITIONS.
- C44: FAIL.
- C46: FAIL.
- C48: **FAIL**.
- Gate A: NOT PASSED.
- Gate B: NOT PASSED.
- D03: OPEN.
- Cloud Adapter: BLOCKED.
- Migration drafting: NOT AUTHORIZED.
- No SQL migration created or applied by this review.
- No Supabase, Development or Production database accessed.
- No SQL executed, no schema/role/ACL/trigger/function/policy change, no application code change, no PR, merge, deployment, release or Codex use.

## 11. Scope, limitations and sources

This was a document, Git provenance and upstream PostgreSQL 17 source/documentation review only. No live database behavior, project platform setting, API behavior, runtime test, ISO rehearsal, audit log, backup/restore path or Development evidence was verified.

The reviewer is SIERRA (ChatGPT), not Claude. The reviewer did not author C39, C41, C43, C45 or C47. If project governance requires a Claude-authored attestation specifically, this report must be treated as SIERRA's independent technical review and Claude must provide a separate review before the C48 gate is considered satisfied.

Upstream references reviewed:
- PostgreSQL 17, pg_depend: https://www.postgresql.org/docs/17/catalog-pg-depend.html — pinned objects are not represented by pg_depend entries.
- PostgreSQL 17, pg_operator: https://www.postgresql.org/docs/17/catalog-pg-operator.html — documents oprcode, oprrest and oprjoin mappings to pg_proc.
- PostgreSQL 17, ALTER OPERATOR: https://www.postgresql.org/docs/17/sql-alteroperator.html — confirms an operator owner can change RESTRICT and JOIN estimator mappings with ALTER OPERATOR SET.
- PostgreSQL 17, pg_type: https://www.postgresql.org/docs/17/catalog-pg-type.html — documents typinput and typoutput as pg_proc references.
- PostgreSQL 17, pg_proc: https://www.postgresql.org/docs/17/catalog-pg-proc.html — documents proargdefaults as expression trees.
- PostgreSQL 17, dependency tracking: https://www.postgresql.org/docs/17/ddl-depend.html — distinguishes dependencies tracked for SQL-standard function bodies from string-literal function bodies.

These references establish PostgreSQL documentation semantics, not project runtime evidence.

---

**C48 reviewer decision: FAIL**  
**Next action:** remediate C48-H-01 and C48-M-01, preserve all governance restrictions, then request a fresh independent review. Do not start migration drafting on this report.
