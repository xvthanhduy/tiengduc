# SIERRA Calendar — End-of-Day Checkpoint C49

**Checkpoint:** SC-EOD-2026-12-22-C49  
**Date:** 22 December 2026  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Branch HEAD before checkpoint refresh:** `94c01bc4dc42cd8fee9901567e36526633fa57c8`  
**Workstream:** C49 — C39 Revision 6 documentation remediation of C48 findings  
**Status:** REMEDIATION SUBMITTED — PENDING INDEPENDENT REVIEW. No PASS is claimed.

## 1. Current state

C48 independently reviewed C39 Revision 5 and returned **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM):
- C48-H-01 HIGH — catalog callback mappings were not bound into D-17.
- C48-M-01 MEDIUM — pinned-object reconciliation was not explicit.

C49 prepared a new, separate C39 Revision 6 document, preserving Revision 5 unchanged:
- Revision 5: `docs/calendar/c39-forward-sql-design-draft-v1.md`, blob `9482e0ce85f7792f86b5bc3f42c050a20897d203`.
- Revision 6: `docs/calendar/c39-forward-sql-design-revision-6.md`, blob `87dd816325e2a1b6765f4cd96eda949c3eb09515`.
- C49 remediation record: `docs/calendar/c49-c39-revision-6-remediation-record-v1.md`, blob `6a8a5c3e2d5c728f802fad5a015a65979e7c58f1`.
- C49 independent review prompt: `docs/calendar/c49-independent-review-prompt-v1.md`, blob `e77fe62345a11835d5e4c373fc443092c3a6ec36`.
- C48 report: `docs/calendar/c48-independent-review-report-v1.md`, blob `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a`.

C49 proposed changes:
1. Adds canonical `CB17` callback-registry component covering PostgreSQL 17 callback mappings from type, operator, cast, access-method/operator-family/index, aggregate, language, conversion, FDW and text-search configuration/parser/dictionary/template catalogs.
2. Adds `PIN17` canonical pinned-object classification component using PostgreSQL 17 `IsPinnedObject` semantics: `FirstUnpinnedObjectId = 12000`, with the `pg_largeobject`, `pg_namespace.public` and `pg_database` exceptions. PostgreSQL 17 does not use explicit PIN marker rows in `pg_depend`.
3. Revises §5.4.6 to follow callback-derived paths and reconcile each parsed reference as ordinary `PD17`, exact PG17 OID-based `PIN17` classification, or UNKNOWN.
4. Extends `IM17` to canonical SOURCE/EDGE rows for defaults, generated expressions, constraints, policies, indexes, views/rules and domain defaults, with fixed deparsers and M-IM effective-user analysis.
5. Adds extension callback registry limitation L-10 / TQ-10; unenumerated or unreviewable extension registries keep affected paths UNKNOWN.
6. Advances D-17 dataset definition to `c49-v3`; no C47 digest is carried forward.
7. Adds RH-12 proposed ISO-only negative tests and updates PC-17, E-17, M-R, expected-delta, risk and traceability text.

## 2. Git provenance and scope

Comparison from C48 report commit `501983e7066626383719b39073af5f712abbc684` to current branch:
- The current branch is a descendant of the C48 report commit; the comparison lists exactly four added documentation paths:
  - `docs/calendar/c39-forward-sql-design-revision-6.md` (added)
  - `docs/calendar/c49-c39-revision-6-remediation-record-v1.md` (added)
  - `docs/calendar/c49-independent-review-prompt-v1.md` (added)
  - `docs/calendar/end-of-day-checkpoint-2026-12-22-c49.md` (added/refreshed checkpoint)
- No `supabase/` path changed.
- No application-code path changed.
- Revision 5 and the C48 report remain unchanged.

## 3. Provenance correction

The C49 review prompt's Section 1 input list already contained the correct Revision 6 and remediation-record blob IDs, but its Section 2 binding table retained two stale IDs. The table has now been corrected to match the verified branch files. The prompt's resulting blob is `e77fe62345a11835d5e4c373fc443092c3a6ec36`. The checkpoint was refreshed after prompt update; branch HEAD immediately before this checkpoint refresh was `94c01bc4dc42cd8fee9901567e36526633fa57c8`.

## 4. Review statuses

| Item | Current status |
|---|---|
| C40 | FAIL |
| C42 | PASS WITH CONDITIONS |
| C44 | FAIL |
| C46 | FAIL |
| C48 | FAIL |
| C49 | REMEDIATION SUBMISSION — PENDING INDEPENDENT REVIEW |
| C48-H-01 | Proposed REMEDIATED — PENDING INDEPENDENT REVIEW; not CLOSED |
| C48-M-01 | Proposed REMEDIATED — PENDING INDEPENDENT REVIEW; not CLOSED |
| C46-H-01 / C46-M-01 | OPEN — EVIDENCE |
| C44-H-01 / C44-H-03 | OPEN — TECHNICAL |
| C44-H-02 / C44-M-01 / C44-M-02 | OPEN — EVIDENCE |
| C44-L-01 | CLOSED |
| TR-01 | OPEN; no IM case against Revision 3 reference |

C49 has not executed RH-05, RH-10 or RH-12. No M0-draft, M0-final, D-17, D-18, reachability matrix or PER has been produced.

## 5. Governance and authorization

Unchanged:
- Gate A: NOT PASSED.
- Gate B: NOT PASSED.
- D03: OPEN.
- Cloud Adapter: BLOCKED.
- Migration drafting: NOT AUTHORIZED.
- Development DB access: NOT AUTHORIZED.
- D-C41-01, D-C41-02, D-C43-01 and CA-01: OPEN and undecided.
- No `service_role` privilege changes.
- No residual limitation accepted by Founder.
- No EXT-C accountable owner selected.

No Supabase or database access occurred. No SQL was executed. No migration was created or applied. No role, grant, ACL, policy, trigger or function changed. No Production, Cloudflare, runtime, ISO, PR, merge, deployment or Codex work occurred.

## 6. Next authorized action

Obtain a fresh independent read-only review of C39 Revision 6 against C48 using `docs/calendar/c49-independent-review-prompt-v1.md`. Reviewer must not have authored C39, C41, C43, C45, C47 or C49. Verify all expected blobs and branch scope before content review.

If C49 returns FAIL, preserve all findings and prepare another documentation remediation only. If C49 accepts the design, that alone does not authorize P0 or migration drafting: separate Founder authorization is still required for read-only Development evidence, and C-2…C-4 plus PC-17/PC-18 evidence conditions remain outstanding.

**Do not start P0, migration drafting, SQL, Supabase access or Cloud Adapter work from this checkpoint.**
