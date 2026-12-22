# C49 — Independent Read-only Review of C39 Revision 6 (C49 Remediation of C48)

**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** fresh independent read-only PostgreSQL 17 design / security / governance review. Do not rely on earlier conversations, summaries or the C49 author's statements. Do not assume any C49 change is correct. The reviewer must not have authored C39, C41, C43, C45, C47 or C49.

## 1. Inputs

- C48 independent review report: `docs/calendar/c48-independent-review-report-v1.md`, blob `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a`. Verdict on C39 Revision 5: **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM): C48-H-01 (catalog callback mappings not bound into D-17), C48-M-01 (pinned-object reconciliation not explicit).
- C39 Revision 5: `docs/calendar/c39-forward-sql-design-draft-v1.md`, blob `9482e0ce85f7792f86b5bc3f42c050a20897d203`.
- C39 Revision 6 (C49 proposal): `docs/calendar/c39-forward-sql-design-revision-6.md`, blob `87dd816325e2a1b6765f4cd96eda949c3eb09515`.
- C49 remediation record: `docs/calendar/c49-c39-revision-6-remediation-record-v1.md`, blob `6a8a5c3e2d5c728f802fad5a015a65979e7c58f1`.
- C48 review prompt (history): `docs/calendar/c48-claude-independent-review-prompt-v1.md`, blob `248d87174f8203470e2118d7c6a68456b9e3d2ad`.
- Supporting design and governance references remain as recorded in C48's prompt and the Revision 6 baseline table.

## 2. Exact expected artifacts (binding)

Verify every blob at the reviewed branch head before reading content. If any binding blob mismatches, stop and report provenance mismatch.

| Artifact | Path | Expected blob |
|---|---|---|
| C39 Revision 6 | `docs/calendar/c39-forward-sql-design-revision-6.md` | `87dd816325e2a1b6765f4cd96eda949c3eb09515` |
| C49 remediation record | `docs/calendar/c49-c39-revision-6-remediation-record-v1.md` | `6a8a5c3e2d5c728f802fad5a015a65979e7c58f1` |
| C48 independent report | `docs/calendar/c48-independent-review-report-v1.md` | `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a` |
| C39 Revision 5 | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9482e0ce85f7792f86b5bc3f42c050a20897d203` |
| C48 prompt | `docs/calendar/c48-claude-independent-review-prompt-v1.md` | `248d87174f8203470e2118d7c6a68456b9e3d2ad` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `9668050ed4ac9e7800b560674cff9536d1464852` |
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| C17 migration (applied; immutable) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` |
| D02 migration (applied; immutable) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515` |

Verify C49 commit ancestry and exact changed-file scope. The Revision 5 source must remain retrievable unchanged. Confirm no file under `supabase/` or application code changed as part of C49. If additional files changed, classify whether they are within the two C48 findings and related traceability; do not assume.

## 3. Review scope

### A. C48-H-01 — catalog callback mappings

Review C39 Revision 6:
- §5.4.4 callback evidence row;
- §5.4.6 nested call closure and callback edge expansion;
- §5.4.8 invalidation dependencies;
- §8.3.2 `CB17`, `PIN17`, `PD17`, D-17-DB order;
- §8.3.4 `c49-v3` canonical serialization;
- §8.3.7 L-9/L-10;
- §8.1 PC-17;
- §9.2 E-17a/E-17f;
- §9.3 expected delta;
- §12 RH-12;
- §14 R-26/TQ-10.

Questions:
1. Is the PostgreSQL 17 callback catalog allowlist technically correct and sufficiently complete for the asserted scope? Specifically assess `pg_type` callback slots, `pg_operator` (`oprcode`, `oprrest`, `oprjoin`, commutator/negator), `pg_cast`, `pg_am`, `pg_amproc`, `pg_aggregate`, `pg_language`, `pg_conversion`, `pg_foreign_data_wrapper`, `pg_ts_config`, `pg_ts_config_map`, `pg_ts_dict`, `pg_ts_parser`, `pg_ts_template`, `pg_opclass`, `pg_opfamily`, `pg_amop`, `pg_index.indclass`, `pg_transform`, and `pg_proc.prosupport`.
2. Are callback slot names and semantics correct for PostgreSQL 17? Are any callback-bearing catalogs or callable mapping fields omitted (including aggregate moving-final callbacks, type subscripting handlers, domain defaults, or extension-owned registries)?
3. Does the canonical CB17 row bind enough stable identity and metadata to detect a mapping change without serializing OIDs? Are explicit NULL/zero slots and catalog row additions/removals unambiguous?
4. Are callback invocations classified correctly (runtime, planner-time, DDL-time, or analysis-time)? Does the effective-user model follow each callback in the correct frame?
5. Are all callback targets followed to F17/X17 where in scope, and to the pinned/version boundary where in pg_catalog? Is PC-01 plus PIN17 sufficient for system function definitions, or is further explicit limitation needed?
6. Is the new L-10 fail-closed rule adequate for extension-defined callback catalogs, or does it leave a hidden route to NOT-A-PATH?
7. Does D-17-DB include CB17 in every required digest, snapshot, comparison, PC-17 and M-R path? Are the component order and dataset-version bump consistent?
8. Does §9.3 correctly state CB17 and PIN17 as unchanged by the C41 migration while F17/X17/T17 take only the expected delta?
9. Are RH-12(a)…(c) adequate to prove sensitivity to mapping-only changes? Do they avoid implying any Development test?
10. Is adding `pg_type` to PD17's `refclassid` set correct for function-to-type dependencies? Does IM17 correctly include `classid = pg_type` for domain-default expression references?
11. Are domain-default calls from `pg_type.typdefaultbin` correctly modelled as M-IM under the statement's effective user? Does the design bound every statement path that can apply a domain default and other M-IM expression? Are those calls evaluated under the right effective-user frame, or should unresolved contexts remain UNKNOWN?
12. Does PIN17's POLICY/EXCEPTION/TARGET row schema actually bind `FirstUnpinnedObjectId`, PostgreSQL major version and every exception in the canonical digest?
13. Is IM17's two-row-kind design (`SOURCE` and `EDGE`) sufficiently canonical and complete? Can every source expression be deparsed and parsed deterministically under the pinned session settings? Are pinned function calls inside each source expression discoverable without relying on absent pg_depend rows?
14. Are the exact deparser choices correct and complete for each source class (`pg_get_expr`, `pg_get_constraintdef`, `pg_get_ruledef`, `pg_get_indexdef`)? Are raw and deparsed digests stable with `search_path = ''` and `quote_all_identifiers = off`?

### B. C48-M-01 — pinned-object reconciliation

Review `PIN17` and §5.4.6's three-way rule against PostgreSQL 17 documentation and source:
1. Does PostgreSQL 17 actually store PIN marker rows in `pg_depend`, or does `IsPinnedObject` use another mechanism? Verify this rather than assuming an older-version design.
2. Is `FirstUnpinnedObjectId = 12000` correct for PostgreSQL 17, and are the hard-coded exceptions complete and correctly represented: `pg_largeobject`, `pg_namespace.public`, and `pg_database` objects?
3. Does the OID-based classifier distinguish pinned from unpinned objects correctly for every catalog class used by `PD17` and `CB17`? Are there additional exceptions or object classes where the rule cannot be applied?
4. Does `PIN17` bind enough name-stable identity and policy metadata to detect a change in classification without serializing OIDs? Is it correct to use OIDs only as a predicate while hashing target identity plus classification/reason?
5. Does the reconciliation correctly distinguish: ordinary `PD17` edge for a NOT-PINNED target; `PINNED-REFERENCE` for a target classified PINNED by `PIN17`; unresolved/unsupported target = UNKNOWN?
6. Does it avoid the unsafe shortcut “all pg_catalog objects are pinned”? Does it follow a pinned target as a call edge rather than treating it as harmless?
7. Is the classifier complete and included in D-17-DB, PC-17, E-17f, M-R and snapshot artifacts? Does unsupported class or unresolved exception fail closed?
8. Are RH-12(d)…(g) sufficient and feasible without attempting to mutate system OIDs or fabricate obsolete PIN marker rows?

### C. Canonicalization and traceability

- Verify `c49-v3` replaces the old dataset version consistently for all D-17 components, including unchanged components.
- Confirm no old `c47-v2` string was accidentally replaced in historical text or vice versa.
- Verify the D-17-DB component list/order exactly matches the canonical dataset table.
- Verify CB17 and PIN17 are included in PC-17, E-17, E-17f, reachability invalidation and the expected-delta statement.
- Verify no duplicated or contradictory PC-17 component description.
- Verify the C49 record's finding matrix, traceability, risk register, RH-12 references and governance status. Confirm it no longer claims PostgreSQL 17 PIN rows exist.
- Review whether adding type domain-default expression digests to CB17 is correctly defined and whether those expressions need their own effective-user/path mechanism.

### D. Status discipline

For C48-H-01 and C48-M-01 decide whether **REMEDIATED — PENDING INDEPENDENT REVIEW** is justified and assign your own status: CLOSED, OPEN — EVIDENCE, OPEN — DECISION, OPEN — TECHNICAL, or NOT RESOLVED. Do not close a finding merely because a dataset or test has been specified.

Reassess C46-H-01/C46-M-01 and the C44 findings. C49 has not executed RH-05/RH-10/RH-12, collected M0-draft, resolved TQ-09/TQ-10, or produced live Development evidence.

### E. Governance

Confirm all remain unchanged:
- C40 FAIL; C42 PASS WITH CONDITIONS; C44 FAIL; C46 FAIL; C48 FAIL.
- D-C41-01, D-C41-02, D-C43-01, CA-01 OPEN and undecided.
- No `service_role` privilege revocation or other privilege change.
- Gate A NOT PASSED; Gate B NOT PASSED; D03 OPEN; Cloud Adapter BLOCKED.
- P0 NOT STARTED; Development DB access NOT AUTHORIZED.
- Migration drafting NOT AUTHORIZED; no SQL or runtime evidence claimed.
- TR-01 OPEN; no IM case against the Revision 3 reference.
- No Production, Cloudflare, Codex, PR, merge, deployment or release action.

## 4. Reviewer restrictions

Read-only. Do not execute SQL, access Supabase or any database (including read-only inventory), create or modify migrations or application files, open a PR, merge, deploy or force-push. Do not use Codex. Upstream PostgreSQL 17 documentation/source may be consulted read-only; state exact version and clearly distinguish source/documentation semantics from runtime verification.

## 5. Required report

Write a separate report, for example `docs/calendar/c49-independent-review-report-v1.md`, containing:
1. Provenance table and commit/changed-file verification.
2. Verdict PASS, PASS WITH CONDITIONS or FAIL, with severity counts.
3. Finding-by-finding disposition of C48-H-01 and C48-M-01.
4. New findings or regressions with severity, section, consequence and remediation.
5. Reassessment of C46 and C44 findings.
6. Assessment of C42 C-1 and remaining C-2…C-4/P0 requirements.
7. Founder-decision and governance statuses, without deciding them.
8. Scope, limitations, upstream references and explicit statement that no runtime evidence was produced.
