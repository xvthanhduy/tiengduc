# C49 — C39 Revision 6 Remediation Record

**Date:** 2026-12-22  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Source design:** `docs/calendar/c39-forward-sql-design-revision-6.md`  
**Source blob:** `22cf6c4ce5d3390ce5bd19ea1fa0e3346725d21f`  
**Prior design:** C39 Revision 5, blob `9482e0ce85f7792f86b5bc3f42c050a20897d203`  
**Prior review:** C48, report blob `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a`, verdict FAIL  
**Status:** REMEDIATION SUBMISSION — PENDING INDEPENDENT REVIEW (C49). No finding is CLOSED. No PASS is claimed. No migration drafting or application is authorized.

## 1. Scope and governing restrictions

C49 is limited to the two findings raised by C48:
- C48-H-01 — type/operator and other catalog callback mappings were not bound into D-17.
- C48-M-01 — reconciliation of ordinary `pg_depend` references did not explicitly account for PostgreSQL pinned objects.

C49 also updates directly dependent D-17/E-17/PC-17 definitions, serialization version, reachability procedure, negative-test requirements, and traceability. It does not resolve C46 evidence findings, any C44 findings, or any Founder decision.

Strict boundaries:
- Documentation and source-reference review only.
- No Supabase or database access, including read-only inventory.
- No SQL execution, migration creation, SQL/schema/ACL/role/trigger/function change.
- No Production, Cloudflare, Cloud Adapter, runtime test, ISO rehearsal, PR, merge, deployment or release.
- No Codex.
- No P0. No Development access authorization is inferred.
- No decision is made or implied for D-C41-01, D-C41-02, D-C43-01 or CA-01.
- No `service_role` privilege change is made or proposed as a decided outcome.

## 2. C48 findings and proposed dispositions

| Finding | C48 severity | C48 disposition | C49 change | Proposed status |
|---|---:|---|---|---|
| C48-H-01 — callback catalog mappings not bound into D-17 | HIGH | OPEN — TECHNICAL | Adds canonical `CB17`, callback-derived reachability edges, explicit catalog callback inventory, D-17 digest binding, and RH-12 negative tests | REMEDIATED — PENDING INDEPENDENT REVIEW |
| C48-M-01 — pinned-object reconciliation not explicit | MEDIUM | OPEN — EVIDENCE | Adds canonical `PIN17` classification dataset using PostgreSQL 17 `IsPinnedObject` semantics (OID threshold 12000 plus explicit exceptions) and a three-way reconciliation rule: ordinary `PD17`, exact pinned-target classification, otherwise UNKNOWN | REMEDIATED — PENDING INDEPENDENT REVIEW |

These are textual design remediations only. Neither finding is CLOSED. RH-12 is specified but unexecuted.

## 3. C48-H-01 remediation — canonical callback registry

### 3.1 New component CB17

C39 Revision 6 adds `CB17` to D-17-DB. It is one row per catalog object × callback slot, including explicit NULL/zero slots. Rows use name-stable identities; no OIDs are serialized.

The PostgreSQL 17 catalog allowlist covers:
- `pg_type`: `typinput`, `typoutput`, `typreceive`, `typsend`, `typmodin`, `typmodout`, `typanalyze`, `typsubscript`, plus `typdefaultbin` raw/deparsed digests; calls in domain-default expressions are separate M-IM edges through IM17/PIN17.
- `pg_operator`: `oprcode`, `oprrest`, `oprjoin`, commutator and negator links, with operator and operand/result type identities.
- `pg_cast`: `castfunc`, `castmethod`, `castcontext`; I/O conversion resolves via source-type output and target-type input callbacks.
- `pg_am` and `pg_amproc`: access-method handler and support-function mappings; `pg_amop`, `pg_opclass`, `pg_opfamily` and `pg_index.indclass` bind operators/indexes to operator families and support procedures.
- `pg_aggregate`: transition, final, combine, serialization/deserialization and moving-aggregate callback mappings.
- `pg_language`: call handler, inline handler and validator.
- `pg_conversion`: conversion procedure.
- `pg_foreign_data_wrapper`: handler and validator.
- `pg_ts_config.cfgparser`, `pg_ts_config_map.mapdict`, `pg_ts_dict.dicttemplate`; `pg_ts_parser`: `prsstart`, `prstoken`, `prsend`, `prsheadline`, `prslextype`; `pg_ts_template`: `tmplinit`, `tmpllexize`.
- `pg_transform` and `pg_proc.prosupport` remain part of the existing transform/planner-support path model and are reconciled with the new callback closure.

The canonical row binds the catalog object, callback slot, invocation class, target function identity, and the metadata needed to resolve the invocation. Callback targets are followed as reachability edges. A callback mapping change changes `CB17` and invalidates dependent path reviews even if the caller's F17 row and PD17 operator reference remain unchanged.

### 3.2 Extension-defined callback catalogs

The PostgreSQL 17 allowlist is not asserted to cover arbitrary extension-defined callback registries. New limitation L-10 requires installed extensions to be inventoried and their callback catalog semantics assessed from the authorized snapshot. Any extension callback registry not understood or not completely enumerable makes affected paths UNKNOWN and PC-17 BLOCKED. TQ-10 records this dependency. The allowlist is therefore not treated as an unconditional proof of global completeness.

### 3.3 Digest and reachability changes

D-17-DB component order is now:
`F17, X17, T17, TP17, ET17, IM17, PD17, CB17, PIN17, RA, MG, RC, PA`.

The dataset-definition version advances to `c49-v3` for every D-17 component. No C47 digest is carried forward as a C49 baseline. PC-17, E-17a, E-17f, §5.4.6, §5.4.8 and the M-R comparison rule explicitly depend on `CB17`.

## 4. C48-M-01 remediation — pinned-object reconciliation

### 4.1 New component PIN17

C39 Revision 6 adds `PIN17`, but **not** from `pg_depend` marker rows. PostgreSQL 17 removed the former explicit PIN-row approach; its `IsPinnedObject` implementation uses the version-bound OID threshold `FirstUnpinnedObjectId = 12000` and explicit exceptions. An object is pinned when its OID is below 12000, except:
- the `pg_largeobject` object class (large objects are never pinned);
- the `pg_namespace` object `public` (not pinned);
- all `pg_database` objects (not pinned).

`PIN17` records POLICY, EXCEPTION and TARGET rows. POLICY rows bind PostgreSQL major version 17 and `FirstUnpinnedObjectId = 12000`; EXCEPTION rows bind `pg_largeobject`, `pg_namespace.public` and `pg_database`; TARGET rows bind the resolved target's catalog class, name-stable identity, `PINNED`/`NOT-PINNED` classification and reason code. These rows make the threshold and exception policy part of the canonical digest. OIDs are used only for the classification predicate and are not serialized. Unsupported object classes or unresolved exceptions are UNKNOWN. No `deptype = 'p'` query is used; an unavailable classification source is UNAVAILABLE, never inferred from a namespace name alone.

### 4.2 Three-way reference reconciliation

For every parsed SQL-standard body or argument-default reference, and every M-IM expression reference captured by IM17:
1. If the target is classified `NOT-PINNED`, require the corresponding ordinary `PD17` edge.
2. If the exact resolved target is classified `PINNED` by `PIN17`, record a derived `PINNED-REFERENCE` edge and do not require an ordinary `PD17` edge.
3. If neither proof exists, the catalog class is unsupported, an exception cannot be resolved, or identity is ambiguous, classify the closure UNKNOWN.

A pinned target is still followed as a call edge. Pinning explains why an ordinary dependency row is absent; it does not establish that the target is safe. A broad “all pg_catalog is pinned” shortcut is prohibited.

### 4.3 Digest and reachability changes

`PIN17` is part of D-17-DB and E-17f. The exact PG17 pin classification, its target identity, reason code and component digest are retained in the reachability evidence. PD17 includes function-to-type dependencies (`refclassid = pg_type`). IM17 contains canonical `SOURCE` rows (raw/deparsed expression digests) and `EDGE` rows (function target plus NORMAL/PINNED-REFERENCE classification) for defaults, generated expressions, CHECK/domain constraints, policies, index expressions/predicates, view/rule expressions and `pg_type.typdefaultbin` domain defaults; pinned targets use PIN17, ordinary targets reconcile to pg_depend. The design fixes deparsers per source class (`pg_get_expr`, `pg_get_constraintdef`, `pg_get_ruledef`, `pg_get_indexdef`) under the canonical session settings. Any change to a relevant target classification or identity invalidates dependent rows. PC-17 is BLOCKED if PIN17 cannot be collected completely.

## 5. Negative tests added

C39 Revision 6 adds RH-12. All RH-12 cases are proposed ISO-only tests, separately authorized; none has been run.

- Type callback mapping only: change `typinput`/`typoutput` and applicable binary/typmod/subscript/analyze mappings; CB17 and D-17-DB must change.
- Operator estimator only: change `oprrest` or `oprjoin` with `ALTER OPERATOR … SET`; CB17 must change even when operator identity, caller F17 and the ordinary PD17 operator edge do not.
- Additional callback classes: change one `pg_amproc.amproc`, `pg_cast.castfunc/castmethod`, language handler, aggregate callback, conversion procedure, FDW handler, and text-search parser/template callback; each must change CB17 and invalidate dependent paths.
- Pinned references: SQL-standard body, argument-default and M-IM implicit-expression references (defaults, checks, policies, indexes, views/rules and domain defaults) to pinned pg_catalog functions/operators produce PINNED-REFERENCE under the PG17 OID-threshold classifier, without requiring a normal PD17 edge.
- Non-pinned references: must reconcile to PD17.
- Exception cases: `pg_largeobject`, `pg_namespace.public` and `pg_database` must be NOT-PINNED even where the OID would otherwise fall below the threshold.
- Unresolved references: with neither a normal dependency nor an exact PIN17 classification, must remain UNKNOWN.
- Classifier coverage: compare the implemented predicate and exception handling with PG17 `IsPinnedObject`; unsupported object classes/exceptions must remain UNKNOWN. Do not attempt to mutate system OIDs or fabricate PIN marker rows.

RH-05 is extended by the design's component-level negative tests; RH-10 retains its C47 F17 determinism/sensitivity cases. RH-12 does not authorize testing in Development.

## 6. Traceability recheck

| C48 issue | Design sections | Evidence / precondition | Negative test | Risk |
|---|---|---|---|---|
| Callback catalog mappings missing from D-17 | §5.4.4, §5.4.6, §8.3.2, §8.3.4, §8.3.7 L-9/L-10 | E-17a, E-17f, D-17-DB, PC-17 | RH-12(a)…(c) | R-26 |
| Pinned references not reconciled | §5.4.6, §8.3.2, §8.3.4, §8.3.7 | PIN17, PD17, IM17, E-17f/E-17j, PC-17 | RH-12(d)…(g) | R-27 |

PC-17 requires every D-17 component, including CB17, PIN17 and IM17, to be available. PD17 includes function-to-type dependencies (`refclassid = pg_type`); IM17 binds both expression-source digests and ordinary/pinned function-reference edges, including domain defaults (`classid = pg_type`). The reachability matrix cannot classify a path NOT-A-PATH or OUT-OF-BOUNDARY if its callback registry is unresolved, its pinned target lacks an exact OID-policy classification, an M-IM expression source/edge is unresolved, or its ordinary dependency is missing.

The M1 expected-delta statement adds CB17 and PIN17 to the unchanged component list for the proposed C41 migration, subject to independent review. The new guard function and trigger are not expected to change catalog callback registries or the global pin set.

## 7. Upstream PostgreSQL 17 semantics reviewed

- `pg_type` lists text/binary input/output, typmod, analyze and subscripting handlers as references to `pg_proc`.
- `pg_operator` lists implementation, restriction-estimator and join-estimator function mappings.
- `ALTER OPERATOR ... SET (RESTRICT = ..., JOIN = ...)` changes estimator callbacks.
- `pg_amproc` stores access-method operator-family support functions.
- `pg_cast` distinguishes function-based, I/O-based and binary-coercible casts.
- `pg_language` stores language call, inline and validator function references.
- `pg_depend` documents that pinned referenced objects do not receive ordinary dependency entries. The version-bound OID predicate and explicit exception policy are the proof mechanism; PostgreSQL 17 does not expose explicit PIN marker rows in `pg_depend`.

Sources:
- PostgreSQL 17 `pg_type`: https://www.postgresql.org/docs/17/catalog-pg-type.html
- PostgreSQL 17 `pg_operator`: https://www.postgresql.org/docs/17/catalog-pg-operator.html
- PostgreSQL 17 `ALTER OPERATOR`: https://www.postgresql.org/docs/17/sql-alteroperator.html
- PostgreSQL 17 `pg_amproc`: https://www.postgresql.org/docs/17/catalog-pg-amproc.html
- PostgreSQL 17 `pg_cast`: https://www.postgresql.org/docs/17/catalog-pg-cast.html
- PostgreSQL 17 `pg_language`: https://www.postgresql.org/docs/17/catalog-pg-language.html
- PostgreSQL 17 `pg_depend`: https://www.postgresql.org/docs/17/catalog-pg-depend.html
- PostgreSQL 17 System Catalog Initial Data (FirstUnpinnedObjectId = 12000): https://www.postgresql.org/docs/17/system-catalog-initial-data.html
- PostgreSQL source `IsPinnedObject` implementation (OID-range test and exceptions): https://doxygen.postgresql.org/catalog_8c_source.html

These are PostgreSQL documentation semantics, not runtime evidence for SIERRA's Development project.

## 8. Remaining findings and evidence blockers

- C48-H-01 and C48-M-01 are proposed REMEDIATED — PENDING INDEPENDENT REVIEW (C49), not CLOSED.
- C46-H-01 and C46-M-01 remain OPEN — EVIDENCE. C49 does not execute RH-05/RH-10/RH-12 or EXT-C.
- C44-H-01 and C44-H-03 remain OPEN — TECHNICAL. C44-H-02, C44-M-01 and C44-M-02 remain OPEN — EVIDENCE. C44-L-01 remains CLOSED.
- TQ-10 remains OPEN until installed extension callback registries are assessed from an authorized snapshot.
- PC-17, PC-E, P0, M0-draft, M0-final, D-17, D-18, reachability matrix and all PERs remain unexecuted.
- EXT-C4 / TQ-09 remains an evidence dependency for PC-17-EXT.
- TR-01 remains OPEN; no IM case may be executed against the Revision 3 reference.
- D-C41-01, D-C41-02, D-C43-01 and CA-01 remain OPEN and undecided.

## 9. Governance state

- C40: FAIL.
- C42: PASS WITH CONDITIONS.
- C44: FAIL.
- C46: FAIL.
- C48: FAIL.
- C49: remediation submission only; pending independent review.
- Gate A: NOT PASSED.
- Gate B: NOT PASSED.
- D03: OPEN.
- Cloud Adapter: BLOCKED.
- Migration drafting: NOT AUTHORIZED.
- Development DB access: NOT AUTHORIZED.
- Production: not accessed.
- No SQL migration created or applied; no SQL executed; no Supabase/database access; no role, grant, ACL, policy, trigger or function changes; no application code change; no PR, merge, deployment or Codex.

**C49 proposed disposition:** Revision 6 is ready for fresh independent read-only review against the C48 report. It is not accepted for migration drafting or application.
