# C41 — Remediation Record for the C40 Review of the C39 Forward SQL Design

**Date:** 2026-12-21  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Type:** documentation-only remediation. No SQL migration created, no SQL executed, no database or Supabase access, no application code, no Cloud Adapter, no PR/merge/deploy, no Codex.  
**Outcome claimed:** none. C41 is **not** a PASS. Every status below is the remediator's proposal and must be confirmed or rejected by an independent read-only review (C42).

## 1. Baseline verified before editing

| Item | Expected | Observed | Result |
|---|---|---|---|
| Branch HEAD | `3842a984b0955d6027ae43d41ae7133bd305e5c9` | `3842a984b0955d6027ae43d41ae7133bd305e5c9` | MATCH |
| C39 design blob | `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` | same | MATCH |
| Canonical contract blob | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` | same | MATCH |
| D03 test plan blob | `56899aa5f40c32a6c97cac975065d2b73eecded9` | same | MATCH |
| C40 report | supplied by the Founder; verdict FAIL; C40-H-01…C40-I-06 | project file `c40-independent-c39-forward-sql-design-review-v1.md`: verdict FAIL (0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO); IDs C40-H-01…03, M-01…07, L-01…06, I-01…06 present | MATCH |

## 2. Files changed

| File | Change | Blob after C41 |
|---|---|---|
| `docs/calendar/c39-forward-sql-design-draft-v1.md` | Revised to revision 2 | `9898a8ea348d50d3f504cb4a402249896d9d675b` |
| `docs/calendar/c41-remediation-record-v1.md` | New (this file) | named in the C41 review prompt (a file cannot contain its own blob) |
| `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | §8 updated for C40 and C41 | named in the C41 review prompt |
| `docs/calendar/c41-claude-independent-review-prompt-v1.md` | New, separate commit | — |

Not changed: canonical contract, D03 test plan, decision record, C17 and D02 migrations, any SQL, any application code.

## 3. Status vocabulary

- **CLOSED-DESIGN:** the design text now resolves the defect. Remaining work is ordinary downstream evidence already listed in the IM matrix, rehearsal or manifest, and is not a prerequisite for migration drafting beyond the general sequence in C39 §13. Not a runtime result.
- **OPEN-EVIDENCE:** the design resolution is written, but it depends on evidence not yet gathered that must exist before the named next step.
- **OPEN-DECISION:** a Founder or Founder/Technical Lead decision is required. None has been made or implied.
- **NOT-RESOLVED:** not addressed.

## 4. Finding dispositions

### HIGH

| Finding | Remediation location (C39 rev. 2) | Proposed resolution | Evidence required | Doc-only or needs decision/test | Proposed status |
|---|---|---|---|---|---|
| **C40-H-01** Final-row invariant | §4.1–§4.8, §8 (PC-08, PC-P03), §12 IM-10a…d | Single `AFTER INSERT OR UPDATE FOR EACH ROW` guard (`calendar_events_timezone_guard`, `tgtype` 21, no column list, no `WHEN`, not a constraint trigger). Explains why AFTER ROW sees the stored tuple after all BEFORE triggers and constraints; why raising aborts the statement and discards row/version/`updated_at`; `TG_OP` branching; why `UPDATE OF timezone` is forbidden. Analyses nested/indirect writes: a nested UPDATE fires the guard again, so the invariant holds by induction **only** under preconditions FRI-1…FRI-7. Explicitly does not claim an unconditional invariant; owner DDL, disabled triggers, replica mode and superuser are excluded and routed to H-03. IM-10 restated as final-row tests (catalog shape + ISO rewrite/nested-write/negative-control tests) instead of trigger name order. | ISO IM-10b…d; CAT IM-10a; M0 trigger inventory for PC-08 | Design + isolated test; boundary depends on D-C41-02 | **CLOSED-DESIGN** (for the final-row mechanism; the bypass boundary is carried by H-03, which is OPEN) |
| **C40-H-02** Upsert semantics | §3.1, §3.2, §4.4, §6, §10, §12 IM-01c, IM-02c, IM-03b/c, IM-04a…e, IM-05b | AFTER INSERT fires only for rows actually inserted; the conflict arm of `INSERT … ON CONFLICT DO UPDATE` fires UPDATE triggers, so the guard runs only byte comparison for it. No membership check on proposed INSERT rows. Identical-bytes UPDATE skips the catalog; changed bytes → `PZ001`; rejected writes leave all columns unchanged. Drifted-zone rows stay editable, including via upsert and the learning-plan `ON DELETE SET NULL` path. All five required isolated tests are specified (IM-01c, IM-03c, IM-04c, IM-03b/IM-04b, IM-03a/IM-04a). None executed. | DEV/API IM-01c, IM-03b/c, IM-05b; ISO IM-04a…e | Design + tests | **CLOSED-DESIGN** |
| **C40-H-03** Bypass and enforcement boundary | §5 (5.1–5.3), §4.6 FRI-2/FRI-6/FRI-7, §8 PC-13, §9 E-10/E-12, §12 IM-10e/f | Boundary table for anon, authenticated, service_role, owner, superuser, replica role, disabled triggers, logical replication, restore, physical backup and maintenance. States what the trigger enforces and what relies on governance; does not claim protection against owner/superuser. `ENABLE` vs `ENABLE ALWAYS` evaluated as options A/B/C, including logical replication, restore, drifted historical rows and INSERT membership. Technical Lead analysis given but **no choice made**. Exact evidence items for `tgenabled`, `session_replication_role`, role attributes, parameter ACLs and subscriptions added. | E-07, E-10, E-12 (read-only, separately authorized); ISO IM-10e | Requires decisions D-C41-01 (enable mode) and D-C41-02 (contract §6 boundary reading) | **OPEN-DECISION** |

### MEDIUM

| Finding | Location | Proposed resolution | Evidence required | Doc-only or decision/test | Proposed status |
|---|---|---|---|---|---|
| **C40-M-01** Error contract | §3.4 | `PZ001` / `Calendar event timezone is immutable` adopted as the design value; `22023` / `Unsupported PostgreSQL timezone identifier` kept distinct; `23514` and defensive `23502` listed. SQLSTATE vs HTTP status distinction recorded; deployed PostgREST/supabase-js propagation explicitly **not** verified and kept as separate evidence (IM-07, R-07). Per contract §13.2 the values become final on independent review acceptance; no Founder decision claimed. | IM-05a…c, IM-07a…c (separately authorized) | Doc + downstream tests | **CLOSED-DESIGN** |
| **C40-M-02** Lock and replacement | §7 | Full single-transaction sequence: `BEGIN`; `lock_timeout 5s`; `statement_timeout 30s`; ACCESS EXCLUSIVE lock first; preconditions; `CREATE FUNCTION` (not `OR REPLACE`); revokes; `CREATE TRIGGER`; optional `ENABLE ALWAYS` per D-C41-01; `DROP TRIGGER` old before `DROP FUNCTION` old, no `IF EXISTS`/`CASCADE`; postconditions; `COMMIT`. Upgrade-deadlock avoidance explained. Lock duration and timeout-abort marked as requiring isolated rehearsal. No migration generated. | RH-01, RH-02; E-13 apply-path transaction behavior | Design + isolated rehearsal | **OPEN-EVIDENCE** (rehearsal before application) |
| **C40-M-03** Exact preconditions | §8.1, §8.2 | 16 preconditions and 10 postconditions with exact expected values, classed IN-TXN vs PRE-EV: `server_version_num`, encoding, collation/provider, column collation, `relkind`/`relpersistence`/`relispartition`, `pg_inherits`, `pg_rewrite`, full trigger set incl. internal FK triggers (`tgtype`, `tgenabled`, `tgfoid`, `tgattr`, `tgqual`), function `md5(prosrc)` (source-derived candidates `417e4d82…`, `ea76348e…`), `prosecdef`, `proconfig`, `provolatile`, `proowner`, `proacl`, new-name absence, ownership, `session_replication_role`, RLS/ACL state. Fail closed on any drift. | M0 manifest to bind literal owner/ACL/collation/FK-trigger values | Design + read-only evidence | **OPEN-EVIDENCE** (M0 before drafting literal values) |
| **C40-M-04** Function security | §4.9 | `LANGUAGE plpgsql`, explicit `SECURITY INVOKER`, `VOLATILE`, `SET search_path = ''`, schema-qualified catalog references, owner = owner of existing C17 functions (asserted), `REVOKE ALL … FROM PUBLIC, anon, authenticated, service_role`, final `proacl` asserted owner-only regardless of default privileges; `pg_default_acl` captured, not assumed. | E-08, E-09, E-10 | Design + read-only evidence | **OPEN-EVIDENCE** (owner and default-privilege evidence) |
| **C40-M-05** Test coverage | §12, §12.1, §12.2 | IM-01…IM-12 extended with lettered sub-cases (no new top-level IDs, so contract Gate A wording still covers all): no-op (IM-12f, with TZ-17 split), distinct SQLSTATE/message (IM-05c), all columns and `updated_at` unchanged (IM-08a/c), multi-row atomicity (IM-08b, IM-09b), identical-zone PATCH (IM-03b, IM-04b), upsert insert and conflict paths (IM-01c, IM-02c, IM-03c, IM-04c, IM-05b, IM-07b), mixed identity+zone (IM-12e), alias verbatim (IM-01b), NULL/empty/over-length (IM-02d…f), case/Unicode/space variants (IM-02b, IM-06), enforcement boundary (IM-10e/f), API propagation as separately authorized (IM-07). Every case bound to test plan blob `56899aa5…` §6 items TP6-a…l. Rehearsal items RH-01…05 added. | Execution after authorization | Tests | **CLOSED-DESIGN** (no case executed) |
| **C40-M-06** Manifest | §9 | 16 evidence items E-01…E-16 covering every category required by C41 §4.I, with fixed session settings for reproducible digests, a content-free row digest (id/timezone hex/version/created_at/updated_at in UTC) and whole-row digest, catalog digest, stored-identifier drift count, full migration history. Exact expected delta (+function, +trigger, −trigger, −function, +1 history row); any other difference fails. No no-change claim without M0 and M1. | M0 and M1 collection (separately authorized) | Design + evidence | **CLOSED-DESIGN** (collection is downstream) |
| **C40-M-07** Recovery and history | §11 | Reverse-forward migration strategy defined (incident-only, separately reviewed and authorized, drafted alongside the forward file); why editing committed source does not roll back; ambiguous-result classification (a)–(d) with mandatory read-back of history, trigger and function catalogs; no automatic retry; no `db push` / `migration repair`; local filename vs remote version mapping recorded per apply. No SQL created. | Reverse-forward migration draft + review; RH-04 | Design + future reviewed artifact | **OPEN-EVIDENCE** (reverse-forward migration must exist and be reviewed before application) |

### LOW

| Finding | Location | Proposed resolution | Evidence required | Doc-only or decision/test | Proposed status |
|---|---|---|---|---|---|
| **C40-L-01** NULL on INSERT | §3.3, §4.9 | Under AFTER placement NOT NULL fires first (`23502`); defensive guard branch raises `23502`, never `22023`/`PZ001`. Classification change for `''` and over-length (now `23514`) disclosed as R-14 for reviewer confirmation. | IM-02d…f | Design + tests | **CLOSED-DESIGN** |
| **C40-L-02** Membership performance | §4.10, RH-03 | Per-row scan cost and AFTER-queue memory to be measured in ISO with Guest-import-sized batches; probe-based substitutes forbidden. | RH-03 | Isolated measurement | **OPEN-EVIDENCE** (before application) |
| **C40-L-03** Catalog breadth | §3.1 item 5, §9 E-15 | Explicit statement that membership may include aliases and special entries outside V1 picker policy; picker policy is client-side; catalog digest captured. | E-15 | Doc-only | **CLOSED-DESIGN** |
| **C40-L-04** Collation | §3.1 item 2, §3.2 item 1, PC-03/PC-04 | Membership uses `COLLATE pg_catalog."C"`; immutability uses `convert_to(…,'UTF8')` bytea `IS DISTINCT FROM` with a UTF8 precondition; collation evidence captured. | E-01, E-02 | Doc + evidence | **CLOSED-DESIGN** |
| **C40-L-05** Error precedence | §3.5, IM-12e | Precedence order documented: BEFORE `set_version` (`23514`) → RLS/constraints → AFTER FK checks → guard. Identity+zone change returns `23514`. | IM-12e | Design + test | **CLOSED-DESIGN** |
| **C40-L-06** Re-insert / restore of drifted identifiers | §10, §5.3 | Delete/recreate, Guest re-import and logical restore consequences stated, including interaction with `ENABLE ALWAYS`. Whether to add them to the contract or only a DR runbook is identified as **CA-01** for Founder decision; contract not changed. | IM-04e | Requires Founder decision (CA-01) | **OPEN-DECISION** |

### INFO

| Finding | Disposition |
|---|---|
| C40-I-01 (`convert_to` correct under UTF8) | Retained for immutability; UTF8 now an IN-TXN precondition (PC-03). |
| C40-I-02 (`00` sorts first) | No longer relied on; `00` prefix withdrawn (§4.1). |
| C40-I-03 (`PZ001` static validity) | Used as the basis of the M-01 adoption (§3.4). |
| C40-I-04 (`set_version` does not touch `timezone`) | Used for FRI-5 and verbatim storage (§4.7); shared-function protection added (PC-10, PC-P05). |
| C40-I-05 (baseline at `37fa7e3`) | Baseline updated to `3842a98` (§2). |
| C40-I-06 (remote versions omitted) | Remote versions `20261219172727` / `20261220090627` added (§2, §11.3). |

## 5. Summary counts (proposed, pending C42)

- HIGH: H-01 CLOSED-DESIGN, H-02 CLOSED-DESIGN, H-03 OPEN-DECISION.
- MEDIUM: M-01, M-05, M-06 CLOSED-DESIGN; M-02, M-03, M-04, M-07 OPEN-EVIDENCE.
- LOW: L-01, L-03, L-04, L-05 CLOSED-DESIGN; L-02 OPEN-EVIDENCE; L-06 OPEN-DECISION.
- NOT-RESOLVED: none.

CLOSED-DESIGN is not "closed" in the governance sense. Only an independent review can accept a design resolution, and no IM case, rehearsal or manifest has been executed.

## 6. Decisions required (none made here)

| ID | Question | Owner | Blocks |
|---|---|---|---|
| D-C41-01 | Guard enable mode: A `ENABLE` / B `ENABLE ALWAYS` / C `ENABLE ALWAYS` with replica-mode INSERT membership skipped (C39 §5.3). Should be informed by evidence E-07, E-10, E-12. | Founder / Technical Lead | Migration drafting |
| D-C41-02 | Accept the enforcement-boundary reading of contract §6 (database-enforced for ordinary application roles; governance for owner, superuser, replica, restore, maintenance), or require a contract amendment / extra controls (C39 §5.2). | Founder | Migration drafting |
| CA-01 | Record the drifted-identifier lifecycle consequences in the contract (§4.3/§13.2) or only in a DR runbook (C39 §10). | Founder | Application (not drafting) |

## 7. Contract and governance check

- No contract requirement was weakened. The one place where a trigger cannot meet contract §6 by itself (owner/superuser/replica paths) is disclosed as a limitation and routed to D-C41-02, not reinterpreted.
- The classification change for NULL/empty/over-length INSERT (R-14) rejects every such write; it is disclosed for reviewer confirmation.
- No Founder decision was invented or self-approved. `PZ001` is a design value under contract §13.2, not a Founder decision.
- Unchanged: C40 verdict **FAIL**; Gate A **NOT PASSED**; Gate B **NOT PASSED**; D03 **OPEN**; Cloud Adapter **BLOCKED**; no SQL migration authorized; no Development operation authorized; no Production access authorized.

## 8. Acceptance self-check (not a PASS)

| C41 criterion | Assessment |
|---|---|
| All three HIGH have a coherent resolution or explicit unresolved decision | H-01/H-02 resolved in design; H-03 explicit OPEN decisions D-C41-01/02 |
| All seven MEDIUM resolved or with named evidence dependency | Yes; four carry named evidence dependencies |
| All six LOW addressed or carried forward with rationale | Yes; L-02 evidence, L-06 decision CA-01 |
| No contract requirement silently weakened | Yes (see §7) |
| No SQL migration created | Yes; only illustrative listings inside the design document |
| No database accessed or changed | Yes |
| Governance statuses unchanged | Yes |

C41 is complete only if the C42 independent review agrees.

## 9. Next action required from the Founder

1. Run the independent read-only C42 review using `docs/calendar/c41-claude-independent-review-prompt-v1.md`.
2. Decide D-C41-01 and D-C41-02 (and CA-01), ideally after authorizing the read-only Development evidence E-07, E-10 and E-12 that inform them.
3. No migration drafting until C42 accepts the design and D-C41-01/D-C41-02 are recorded.
