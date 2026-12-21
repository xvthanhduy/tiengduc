# C42 — Independent Read-only Review of the C41 Remediation (C39 Forward SQL Design, Revision 2)

**Date:** 2026-12-21  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Reviewed branch head (observed):** `8d4b20d89412a988f5eba6de9db764ddedbd6d6f`  
**Reviewer role:** independent PostgreSQL design, security and governance reviewer (Claude). Fresh read-only review. The reviewer did not author C39 or C41 and did not rely on C41's conclusions.  
**Mode:** READ-ONLY. No SQL executed, no database or Supabase access, no migration created or changed, no other repository file changed. The only repository change is the addition of this report file.

---

## 1. Executive summary

C41 replaces the revision-1 BEFORE guard with a single `AFTER INSERT OR UPDATE FOR EACH ROW` guard and adds an enforcement-boundary analysis, an adopted error contract, a lock-first replacement sequence, exact preconditions, a manifest, recovery rules and an extended IM matrix.

The core PostgreSQL reasoning is correct. Checked against PostgreSQL 17 source, an AFTER ROW trigger receives the stored tuple after all BEFORE triggers, RLS `WITH CHECK` and constraints. AFTER INSERT row events are queued only for rows that are actually inserted, so the conflict arm of `INSERT … ON CONFLICT DO UPDATE` reaches only the UPDATE branch. A nested UPDATE fires the guard again. This removes the two C40 HIGH defects in the mechanism (H-01, H-02). The document correctly says that the final-row invariant is **conditional**. It does not claim an unconditional database guarantee.

C41 does not yet give enough to decide the enforcement boundary and the enable mode, and three new MEDIUM findings feed directly into those open decisions:

- **N-01.** The boundary ignores `SECURITY DEFINER` functions, in any schema, that API roles can execute.
- **N-02.** The boundary ignores the table `TRIGGER` privilege, and `service_role` table grants were never revoked by C17.
- **N-04.** The analysis of restore and replication semantics behind D-C41-01 and CA-01 is materially incomplete. For example, `pg_restore --data-only --disable-triggers` re-enables triggers with `ENABLE TRIGGER ALL`, which silently turns an `ENABLE ALWAYS` guard back into an ordinary one.

**Verdict: PASS WITH CONDITIONS.** The design is technically defensible as a conditional invariant. It is **not** accepted for migration drafting until the conditions in §8 are met. This verdict authorizes nothing: no SQL, no database access, no migration drafting.

---

## 2. Provenance verification

Method: anonymous `git clone` of the branch on 2026-12-21 (UTC), then `git rev-parse <commit>:<path>`, `git log`, `git show --stat` and `git diff`.

| Check | Expected | Observed | Result |
|---|---|---|---|
| Branch head | independently observed (C41 memo: `8d4b20d`) | `8d4b20d89412a988f5eba6de9db764ddedbd6d6f` | OBSERVED |
| C41 content commit | `e010e9cc6c4f55d0837069b828e1660f1bc494bb` | present; subject "docs(calendar): C41 remediation of C40 findings on C39 forward SQL design" | MATCH |
| C41 content commit parent | `3842a984b0955d6027ae43d41ae7133bd305e5c9` | `3842a984b0955d6027ae43d41ae7133bd305e5c9` | MATCH |
| C41 content commit files | C39 design, C41 record, checkpoint only | exactly those 3 files (644+/159−) | MATCH |
| Prompt commit | child of `e010e9c`, prompt file only | `8d4b20d…`, parent `e010e9c…`, changes only `docs/calendar/c41-claude-independent-review-prompt-v1.md` (+85) | MATCH |
| C39 revision 2 | `9898a8ea348d50d3f504cb4a402249896d9d675b` | `9898a8ea348d50d3f504cb4a402249896d9d675b` | MATCH |
| C41 remediation record | `9123267a6b139721d90caa8522e3867b310f656a` | same | MATCH |
| C41 review prompt | `48e4625d9292a2e6296ccc26e9a41c2a6e9bcf08` (C42 memo) | same | MATCH |
| Checkpoint | `5b2732587c9d5017b1ad58c2eb044401c2d4e5ab` | same | MATCH |
| Canonical contract | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` | same | MATCH |
| D03 test plan | `56899aa5f40c32a6c97cac975065d2b73eecded9` | same | MATCH |
| C17 migration | `d1a8d9a26627675823d914ce098aeb44fe883258` | same | MATCH |
| D02 migration | `8133f4230cc2d88fca681af1a88700c91e157515` | same | MATCH |
| C39 revision 1 | `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` at `24c60b9` and `3842a98` | same at both | MATCH (diffed against revision 2) |
| Files changed `3842a98..8d4b20d` | docs only | 4 files, all under `docs/calendar/` | MATCH |
| SQL / application changes since C38 baseline `37fa7e3` | none | `git diff --name-only 37fa7e3 HEAD` lists only the 4 C39/C41 docs; last commit touching `supabase/migrations/` is `3ba7985` (D02) | MATCH |
| C17 / D02 untouched | unchanged | blobs match; no commit since `3ba7985` touches `supabase/migrations/` | MATCH |
| Source-derived `md5(prosrc)` candidates (C39 §2) | `417e4d82…` (512 B), `ea76348e…` (246 B) | recomputed from blob `d1a8d9a2`, bytes strictly between the `$$` delimiters, no CR bytes: `417e4d8265719d1ba9a6cc4d5859570f` / 512, `ea76348eac8760901cd55d60627ace7f` / 246 | MATCH (source only; live `prosrc` still needs M0) |
| C40 report | Founder-supplied, FAIL, H-01…I-06 | project file `c40-independent-c39-forward-sql-design-review-v1.md`, 45,730 bytes, SHA-1 `2578094b56c72d5bba725af572244f2330c1f92c`; verdict FAIL 0/3/7/6/6; IDs present | AVAILABLE (not a repository blob) |
| Original C41 instructions | Founder-supplied | supplied in the project thread (Founder message, 2026-12-21 14:59 UTC) | AVAILABLE |

**Checkpoint diff (`3842a98` → `e010e9c`):** limited to the status line, the §8 heading, the gates/authority bullets (adding C40 FAIL, C41 summary, D-C41-01/02 and CA-01 OPEN) and the resume command. Gate statuses are unchanged. One wording issue is recorded as N-10.

**C39 revision diff:** full rewrite of §1–§15 within C41 scope. No contract or test-plan text was modified.

Provenance: **all checks pass.** The substantive review proceeded.

---

## 3. Overall verdict and severity counts

**Verdict: PASS WITH CONDITIONS** (design-level only; not migration, application or gate authorization).

New findings raised by C42:

| Severity | Count |
|---|---:|
| BLOCKER | 0 |
| HIGH | 0 |
| MEDIUM | 3 (N-01, N-02, N-04) |
| LOW | 6 (N-03, N-05, N-06, N-07, N-08, N-10) |
| INFO | 2 (N-09, N-11) |

Status of the 22 C40 findings after C42: **CLOSED 15** (H-01, H-02, M-01, M-05, M-06, L-01, L-03, L-04, L-05, I-01…I-06), **OPEN — DECISION 2** (H-03, L-06), **OPEN — EVIDENCE 5** (M-02, M-03, M-04, M-07, L-02), **OPEN — TECHNICAL 0**, **NOT RESOLVED 0**.

"CLOSED" here means only that the design defect C40 identified is resolved in the design text and that C42 verified the reasoning statically. It is **not** runtime evidence. Every IM case, rehearsal and manifest is still unexecuted, and the related Gate A criteria stay unmet.

---

## 4. Finding-by-finding assessment of all C40 findings

| Finding | C41 proposed disposition | Independent verdict | Evidence | Rationale |
|---|---|---|---|---|
| **C40-H-01** Final-row invariant | CLOSED-DESIGN | **CLOSED** (design mechanism). Preconditions FRI-2/FRI-5/FRI-6 depend on H-03, N-01 and N-02 | PG17 `nodeModifyTable.c` L1020/L1026 (WCO and `ExecConstraints` before insertion), L1210 (`ExecARInsertTriggers` after insertion); `trigger.c` `TriggerEnabled` L3547; C39 §4.2–§4.6 | AFTER ROW receives the stored tuple version after every BEFORE trigger and constraint. A raise discards the statement's tuple versions, including `version` and `updated_at`. `TG_OP` branching is correct. Column lists and `WHEN` are correctly forbidden. The nested-write analysis is correct: any nested UPDATE is its own statement and re-fires the guard. The document explicitly declines to claim an unconditional invariant. Corrections: the induction base is wrong for pre-existing rows (N-03), and the `27000` statement is not unconditional (N-09). IM-10b…d test final-row behavior rather than name order and are ISO-only. Runtime proof is still owed (Gate A). |
| **C40-H-02** Upsert semantics | CLOSED-DESIGN | **CLOSED** (design) | `nodeModifyTable.c` L1015–L1085: BEFORE INSERT, WCO and constraints run on the proposed row; on conflict, `ExecOnConflictUpdate` (L1079) takes the UPDATE path and returns before `ExecARInsertTriggers` (L1210). PG17 docs, "Overview of Trigger Behavior" | The guard never runs membership on the proposed row of a conflicting tuple. The conflict arm runs only the byte comparison, so drifted rows remain editable. All five required isolated tests exist (IM-01c, IM-03c, IM-04c, IM-03b/IM-04b, IM-03a/IM-04a), and none is claimed executed. The analysis of the `ON DELETE SET NULL (learning_plan_id)` path is correct (the RI action issues an UPDATE that fires the user triggers; IM-04d). One precision note on the side effects of `set_version` via `EXCLUDED` is recorded as N-09. |
| **C40-H-03** Enforcement boundary | OPEN-DECISION | **OPEN — DECISION** (D-C41-01, D-C41-02), with technical gaps N-01, N-02 and N-04 to fix before either decision is taken | C39 §5; `trigger.c` L3547 (replica role versus `tgenabled`); `tablecmds.c` L4582, L5461; `pg_backup_archiver.c` L1110–L1155 | The boundary correctly separates database enforcement (authenticated, and service_role subject to evidence) from governance (owner, superuser, replica, disabled trigger, restore, maintenance). It does not claim protection against owner or superuser. No enable mode was chosen. Gaps: SECURITY DEFINER escalation paths (N-01), the `TRIGGER` privilege (N-02), and restore/replication facts that change the A/B/C trade-off (N-04). |
| **C40-M-01** Error contract | CLOSED-DESIGN | **CLOSED** (design value technically accepted by C42) | C39 §3.4; contract §6 L258, §13.2 L427 | `PZ001` is five characters from `[0-9A-Z]`, is not a class code, collides with no PG17 class, lies outside `P0` and `PT`, and is distinct from `22023` and `23514`. The message is stable ASCII. SQLSTATE and HTTP status are clearly separated, and deployed PostgREST/supabase-js propagation stays as separate evidence (IM-07, R-07). C40 also asked that the test plan record the value. That was outside C41 scope and is carried as N-08(e). Under contract §13.2 the value becomes final with the accepted design, so it takes effect only once the §8 conditions are closed. |
| **C40-M-02** Lock and replacement | OPEN-EVIDENCE | **OPEN — EVIDENCE** (RH-01, RH-02, E-13) | `trigger.c` L1301 (`RemoveTriggerById`, ACCESS EXCLUSIVE at L1332) and L205–L215 (CREATE TRIGGER, SHARE ROW EXCLUSIVE); `tablecmds.c` L4582 (ENABLE/DISABLE TRIGGER, SHARE ROW EXCLUSIVE) | The sequence is complete and correctly ordered: lock first, timeouts, plain `CREATE FUNCTION`, revoke, create the new trigger before dropping the old one, drop the trigger before its function, no `IF EXISTS`/`CASCADE`, postconditions. The upgrade-deadlock argument is correct. Hold time, timeout abort and the apply path's transaction wrapping are unmeasured, as the document itself says. |
| **C40-M-03** Exact preconditions | OPEN-EVIDENCE | **OPEN — EVIDENCE** (M0 literal binding) | C39 §8; md5 recomputation (§2 above) | The checklist covers every item C41 required and fails closed. The IN-TXN / PRE-EV split is sound. `tgtype` values 23 and 21 are correct. PC-15 and PC-P08 are imprecise (N-06). Coverage of `TRIGGER` grants and SECURITY DEFINER functions is missing (N-01, N-02). |
| **C40-M-04** Function security | OPEN-EVIDENCE | **OPEN — EVIDENCE** (owner, `pg_default_acl`) | C39 §4.9, §7 step 7, PC-P06; PG17 CREATE TRIGGER docs (EXECUTE is checked at creation, not at firing) | The attributes are correct. An explicit revoke from `PUBLIC, anon, authenticated, service_role` followed by an exact `proacl` postcondition holds whatever the default privileges are, and fails closed if the defaults grant to other roles. The owner keeps EXECUTE, so step 8 succeeds after step 7. Live owner and default ACLs are unknown. |
| **C40-M-05** Test coverage | CLOSED-DESIGN | **CLOSED** (design coverage of every C40/C41 item; nothing executed) | C39 §12; plan §6 L86 (12 items correctly labelled TP6-a…l) | Every required item has a sub-case bound to plan blob `56899aa5`. Lettered sub-cases under IM-01…IM-12 fit contract §13.6/§13.7 and plan §7, which name IM-01…12 without defining them. Additional cases found by C42 are carried as N-08. Execution remains Gate A evidence. |
| **C40-M-06** Manifest | CLOSED-DESIGN | **CLOSED** (category coverage and exact delta); digest and timing defects carried as N-06 | C39 §9 | E-01…E-16 cover every required category with fixed rendering settings and an exact expected delta, and no no-change claim is made without M0 and M1. Residual defects are a NULL digest for an empty table, the reuse of a single M0 across drafting and application, and missing N-01/N-02 inventory items. |
| **C40-M-07** Recovery and history | OPEN-EVIDENCE | **OPEN — EVIDENCE** (reverse-forward migration must be drafted and reviewed; RH-04) | C39 §11 | The reverse-forward strategy, the reason committed migrations are not rolled back by editing source, the ambiguity classes (a)–(d) with read-back, no automatic retry, and the filename-versus-remote-version mapping are all correct and consistent with C24/C26. |
| **C40-L-01** NULL on INSERT | CLOSED-DESIGN | **CLOSED** (design); classification side-effect carried as N-07 | `nodeModifyTable.c` L1026 (`ExecConstraints` before AFTER events) | NULL gives `23502`, while `''` and over-length values give `23514`. None reaches the picker. The defensive branch is harmless. |
| **C40-L-02** Performance | OPEN-EVIDENCE | **OPEN — EVIDENCE** (RH-03) | `pgtz.c` L426–L490 (enumerates and `tzload`s every file per scan) | Correctly scoped to ISO measurement. An alternative is noted as N-11. |
| **C40-L-03** Catalog breadth | CLOSED-DESIGN | **CLOSED** | `pgtz.c` L444 (skips dotfiles only), L476–L485 (unloadable and leap-second zones skipped) | The statement is accurate, including `posixrules` and `posix/…` when present. The picker policy is correctly treated as client-side. |
| **C40-L-04** Collation | CLOSED-DESIGN | **CLOSED** (design); E-01/E-02 evidence is tracked under M-03 | C39 §3.1–§3.2, PC-03/PC-04 | `COLLATE pg_catalog."C"` on the membership comparison and `convert_to(…,'UTF8') IS DISTINCT FROM` under a UTF8 precondition are both byte-exact. |
| **C40-L-05** Error precedence | CLOSED-DESIGN | **CLOSED** for the single-row identity+zone case; the multi-row statement is inaccurate (N-05) | Internal `RI_ConstraintTrigger_c_*` names sort before lower-case names; BEFORE `set_version` raises before WCO | An identity+zone change returns `23514`, unchanged from C17 (IM-12e). |
| **C40-L-06** Drifted re-insert/restore | OPEN-DECISION | **OPEN — DECISION** (CA-01); the lifecycle facts must first be corrected per N-04 | C39 §10 | The consequences are stated and the contract is unchanged. The restore statements are incomplete (N-04). |
| **C40-I-01** `convert_to` under UTF8 | Retained; PC-03 | **CLOSED** | — | Correct. |
| **C40-I-02** `00` sorts first | Withdrawn | **CLOSED** | — | Ordering among BEFORE triggers is no longer relied on. |
| **C40-I-03** PZ001 static validity | Basis of M-01 | **CLOSED** | — | Consistent. |
| **C40-I-04** `set_version` ignores timezone | FRI-5, PC-10, PC-P05 | **CLOSED** | C17 L87–L109 | Verified. Protection of the shared function was added. |
| **C40-I-05** Baseline | Updated to `3842a98` | **CLOSED** | §2 above | Verified. |
| **C40-I-06** Remote versions | Added | **CLOSED** | contract §13.5 L445 | `20261219172727` / `20261220090627` verified against the contract. |

---

## 5. New findings

### N-01 — MEDIUM — SECURITY DEFINER escalation paths missing from the enforcement boundary

- **Location:** C39 §4.6 FRI-2 and FRI-6; §5.2 rows "authenticated" and "service_role"; §9.2 E-08/E-10.
- **Explanation:** FRI-6 limits the SECURITY DEFINER exclusion to trigger functions *on `calendar_events`*. The real exposure is any `SECURITY DEFINER` function, in **any** schema (including PostgREST-exposed RPCs and platform or extension schemas), that `anon`, `authenticated` or `service_role` can EXECUTE and whose owner can set `session_replication_role`, alter the table's triggers, or own the table. A function can also carry `proconfig` with `session_replication_role=replica`. When such a function writes `calendar_events`, the guard does not fire under `tgenabled = 'O'`. For a SECURITY DEFINER function the effective user is switched to the owner before the `proconfig` GUCs are applied (PG17 `fmgr.c`, `fmgr_security_definer`), so the owner's right to set the parameter is what counts. E-10 inventories role attributes and parameter ACLs but not these functions.
- **Consequence:** An ordinary application role could reach a governance-only path through RPC. This is exactly the "ordinary application roles" bypass that contract §6 forbids. The Technical Lead analysis in §5.3 ("replica mode is reachable only by owner/superuser-class roles") is then incomplete.
- **Remediation:** Add an evidence item (for example E-17) listing every function with `prosecdef = true` or a `proconfig` entry that sets `session_replication_role`, its owner, and `has_function_privilege` for `anon`, `authenticated` and `service_role`. Extend FRI-2/FRI-6 and the boundary table. Make the absence or justification of such functions an input to D-C41-01 and D-C41-02.
- **Blocks migration drafting:** yes, as evidence and text that must exist before D-C41-01 and D-C41-02 are recorded. **Blocks Gate A:** yes (part of FRI evidence). **Gate B:** not directly.

### N-02 — MEDIUM — Table `TRIGGER` privilege and `service_role` table grants not addressed

- **Location:** C39 §2 ("grants to `service_role` … unknown"), §4.6 FRI-5, §5.2, §8 PC-14, §9 E-10.
- **Explanation:** `CREATE TRIGGER` needs only the `TRIGGER` privilege on the table (plus EXECUTE on the function), not ownership. C17 revoked table privileges from `public, anon, authenticated` but not from `service_role`. Supabase projects commonly carry default privileges that grant `ALL` on new `public` tables to `service_role` (unverified for this project). A role with `TRIGGER` could add triggers after the migration and break FRI-5. A later BEFORE INSERT trigger that rewrites `timezone` would break verbatim storage (contract §2.1, C39 §4.7), even though the AFTER guard still validates the final value and still rejects UPDATE changes. `TRUNCATE` is also outside the guard's scope, although it is a delete and not a timezone change. FRI-5 is checked only at apply time and by later manifests.
- **Consequence:** After application, the FRI preconditions can be invalidated by a non-owner role with no DDL review, and C39 does not name this path.
- **Remediation:** Require E-10 to list per-privilege table grants (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`) for every grantee in `relacl`, and roles that can `SET ROLE` to a grantee. Add the `TRIGGER` path to §5.2 and FRI-5. Raise, for Founder decision, whether the forward migration (or a separate one) should revoke `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role`. That revoke would extend migration scope, so C42 does not choose it. Add a periodic trigger-set check to the manifest procedure.
- **Blocks migration drafting:** yes (evidence plus a scope decision). **Blocks Gate A:** yes. **Gate B:** not directly.

### N-03 — LOW — The FRI induction base is wrong for pre-existing rows

- **Location:** C39 §4.6 item 3 ("the committed final value equals the value first inserted").
- **Explanation:** The C17 BEFORE validator allowed an UPDATE that changed `timezone` to any catalog member. Rows written between C17 application and the forward migration may therefore carry a timezone different from the one first inserted. The induction holds only from the migration's commit forward, with each row's M0 value as the base.
- **Consequence:** Overstated guarantee. Fixtures or rows created on Development since C17 cannot be shown to have an immutable history.
- **Remediation:** Restate FRI as "equals the value present at migration commit (M0, E-14) or, for later rows, the value first inserted." Note that the history before the migration is not provable.
- **Blocks drafting:** no. **Gate A/B:** no.

### N-04 — MEDIUM — Restore and replication facts behind D-C41-01 and CA-01 are incomplete or inaccurate

- **Location:** C39 §5.1, §5.2 rows "Logical restore" and "Restore with `--disable-triggers`", §5.3 table, §10.5; C41 record L-06.
- **Explanation** (PG17 source and docs; not runtime-verified):
  1. A full schema-and-data `pg_dump`/`pg_restore` creates triggers in the post-data section, **after** table data is loaded, so no row trigger fires on restored rows whatever the enable mode. The drifted-row `22023` failure applies to **data-only** loads into an existing schema (`pg_restore --data-only`, `COPY`/`psql` data scripts) and to logical replication. It does not apply to every logical restore.
  2. `pg_restore --data-only --disable-triggers` emits `ALTER TABLE … DISABLE TRIGGER ALL` before the data and `ALTER TABLE … ENABLE TRIGGER ALL` after it (`pg_backup_archiver.c` L1110–L1155). `ENABLE TRIGGER ALL` sets every trigger to `TRIGGER_FIRES_ON_ORIGIN` (`tablecmds.c` L5461–L5465), so an `ENABLE ALWAYS` guard would be **silently downgraded to `'O'`**. C39 does not mention this, and it directly affects options B and C.
  3. Any data load with triggers enabled also runs `set_version` BEFORE INSERT, which resets `version` to 1 and overwrites `created_at` and `updated_at`. A triggers-enabled logical restore is therefore never byte-preserving, independent of the guard. That changes what a "restore path" can mean in CA-01.
  4. Supabase's published "Restore Dashboard backup" guide (read 2026-12-21; documentation, not project evidence) restores with `psql` as `postgres` and states that "all triggers will run during the restoration process". On that path the guard's INSERT membership and `set_version` would both run on restored rows under any enable mode.
- **Consequence:** The D-C41-01 table overstates option B's restore cost in one case, omits the B/C downgrade risk, and omits the platform restore path. CA-01's runbook content is incomplete. The Founder would be deciding on a partially wrong basis.
- **Remediation:** Revise §5.2, §5.3 and §10.5 with items 1–4. Add a postcondition and manifest rule that `tgenabled` must be re-verified after any restore or maintenance. Add an ISO rehearsal of a data-only restore with `--disable-triggers` (expect `tgenabled` back at `'O'`) if B or C is chosen. State the platform restore path as an evidence item.
- **Blocks drafting:** yes, before D-C41-01 and CA-01 are recorded. **Gate A:** yes (decision basis). **Gate B:** no.

### N-05 — LOW — Multi-row error precedence is misstated

- **Location:** C39 §3.5, last paragraph ("the first failing row in queue order determines the error").
- **Explanation:** Errors from BEFORE triggers, WCO, constraints and unique indexes are raised while the statement runs, row by row. AFTER ROW events, including the guard's `22023`/`PZ001`, fire only at statement end. So a constraint error on **any** row beats a guard error on an **earlier** row. Example: a multi-row Guest-import INSERT where row 1 has a non-member timezone and row 2 violates `calendar_events_title_length` returns `23514`, not `22023`.
- **Consequence:** The client may fail to reach the mandatory picker (F-09) when a batch has mixed defects.
- **Remediation:** Correct §3.5. Add an IM sub-case. Note for the future Adapter design that batch rows must be validated client-side before the request and that `22023` may be masked in mixed failures.
- **Blocks drafting:** no. **Gate A:** IM sub-case. **Gate B:** relevant to TZ-05/TZ-16 import cases.

### N-06 — LOW — Manifest and precondition precision

- **Location:** C39 §8.1 PC-15, §8.2 PC-P08, §9.1, §9.2 E-14.
- **Explanation:**
  1. The E-14 `string_agg` over zero rows is NULL, so the digest is NULL for an empty table. Use `coalesce` to a fixed literal.
  2. M0 serves both as the source of drafting-time literals and as the apply-time baseline, which may be days apart. A fresh M0-final is needed immediately before application and must be compared with M0-draft.
  3. PC-15 relies on `pg_depend`, which does not record references inside PL/pgSQL bodies. It is harmless, because trigger functions cannot be called directly, but it proves less than it says.
  4. PC-P08 ("object list digest … via transaction-local settings or literal M0 values") is not an exact, mechanical assertion.
- **Remediation:** Fix item 1. Define M0-draft and M0-final. Reword PC-15. Specify the exact PC-P08 query and object classes.
- **Blocks drafting:** no (fix in the draft). **Gate A:** manifest validity.

### N-07 — LOW — The R-14 classification change needs a D03 test-plan clarification

- **Location:** C39 §3.3, R-14; contract §11 L376 (TZ-05) and §6 L257; plan §5 L70.
- **Explanation:** C42 finds **no contract conflict**. Contract §4.3 L160 requires the adapter to reject empty values before any network activity. F-09 and §13.2 tie the picker only to `22023`. Contract §6 reserves `22023` for invalid identifiers, and `''`/NULL are not identifiers. However, TZ-05 ("Empty/unknown/rejected identifier; INSERT 22023") is worded so that a Development negative test could send `''` directly and expect `22023`. Under C41 it would receive `23514`.
- **Remediation:** In the next test-plan revision (Technical Lead), state that direct-DB `''`/over-length gives `23514`, NULL gives `23502`, and neither triggers the picker. The `22023` negative test must use a non-member identifier of 1–64 characters. The Adapter error mapping must treat `23514`/`23502` as validation failures.
- **Blocks drafting:** no. **Gate B:** clarifies TZ-05.

### N-08 — LOW — Additional IM sub-cases and plan binding

- **Location:** C39 §12.
- **Missing or imprecise cases:**
  - (a) UPDATE that changes a **drifted** stored timezone to a current member: expect `PZ001`, not `22023` (ISO).
  - (b) Upsert conflict arm on a drifted row with a different timezone: expect `PZ001` (ISO).
  - (c) Mixed-failure multi-row INSERT (N-05).
  - (d) IM-10c should cover a BEFORE trigger that re-executes a same-row UPDATE and returns NULL. PostgreSQL then skips the outer update without `27000` (`nodeModifyTable.c` comment at L2404), and the nested UPDATE must still hit `PZ001`.
  - (e) The binding is one-directional. Plan §6 does not reference C39's IM matrix or `PZ001`, which C40-M-01 and M-05 asked for. A Technical Lead plan revision should cite C39 revision 2 (or its successor) before IM execution.
- **Blocks drafting:** no. **Blocks IM execution:** (e) yes.

### N-09 — INFO — Precision corrections

- §4.4: the effects of `set_version` BEFORE INSERT on a proposed row that later conflicts are visible through `EXCLUDED.*` in `DO UPDATE SET` (PostgREST generates `SET col = EXCLUDED.col`). This is harmless, because BEFORE UPDATE `set_version` recomputes `version`, `created_at` and `updated_at`, and `EXCLUDED.timezone` is the client's value. "No effect" should read "no persistent effect".
- §4.6 item 2: `27000` is raised only if the outer update proceeds. A BEFORE trigger may return NULL and cancel it (see N-08 d). The invariant is unaffected, because the nested UPDATE fires the guard.

### N-10 — LOW — The checkpoint makes the evidence behind D-C41-01 optional

- **Location:** checkpoint §8 "Next action" ("optionally informed by separately authorized read-only Development evidence"), compared with C39 §5.3 ("informed by evidence E-07…E-10") and its Technical Lead analysis, which is conditional on that evidence.
- **Consequence:** The enable mode could be decided without the evidence its rationale depends on.
- **Remediation:** In the next checkpoint update, make E-07, E-10, E-12 and N-01/N-02/N-04 evidence a prerequisite for recording D-C41-01. The Founder may still waive this explicitly. C42 does not decide it.
- **Blocks drafting:** no on its own. It interacts with condition C-2.

### N-11 — INFO — Alternative if RH-03 shows unacceptable INSERT cost

A statement-level `AFTER INSERT … REFERENCING NEW TABLE` check would scan `pg_timezone_names` once per statement instead of once per row. Per the PG17 docs, transition tables of an `INSERT … ON CONFLICT DO UPDATE` statement contain only the rows actually inserted in the INSERT transition table. That design would need its own FRI and precedence analysis and review. It is noted as an option only, not a recommendation.

---

## 6. PostgreSQL technical analysis

**Reference versions:** PostgreSQL 17 documentation, and PostgreSQL source branch `REL_17_STABLE` at `f5dd479799f98df24d1e313e09bd62e90dfdb8c8` (files read 2026-12-21: `src/backend/executor/nodeModifyTable.c`, `src/backend/commands/trigger.c`, `src/backend/commands/tablecmds.c`, `src/timezone/pgtz.c`, `src/bin/pg_dump/pg_backup_archiver.c`, `src/backend/utils/adt/ri_triggers.c`, `src/backend/utils/fmgr/fmgr.c`). Development is recorded as PostgreSQL 17.12. Everything below is **documented or source semantics, not project runtime verification.**

1. **AFTER ROW input.** `ExecInsert`: BEFORE ROW triggers, then `ExecWithCheckOptions` (L1020), then `ExecConstraints` (L1026), then (speculative) insertion, then `ExecARInsertTriggers` (L1210), which queues events that reference the stored tuple. UPDATE follows the same order. The guard therefore sees the final row (H-01).
2. **Upsert.** On conflict, `ExecOnConflictUpdate` (L1079) locks the existing row and runs the UPDATE path (BEFORE UPDATE, WCO, constraints, AFTER UPDATE queued). It returns before `ExecARInsertTriggers`. Constraints and WCO of the proposed INSERT row are evaluated **before** conflict detection, which is irrelevant to drift because the length CHECK always holds for stored values (H-02).
3. **Enable state.** `TriggerEnabled` (`trigger.c` L3547): in replica mode only `'R'` and `'A'` fire; in origin/local mode `'O'`, `'A'` and not `'R'`. Internal RI triggers are `'O'`, so replica mode also suspends FK checks.
4. **Same-row update from a BEFORE trigger.** The outer `ExecUpdate` sees `TM_SelfModified` with `cmax` ≠ `es_output_cid` and raises `27000` (L2410), unless the BEFORE trigger returned NULL (comment at L2404).
5. **Lock levels.** CREATE TRIGGER takes ShareRowExclusive (`trigger.c` L211–L213). `RemoveTriggerById` takes AccessExclusive (L1332). ENABLE/DISABLE TRIGGER takes ShareRowExclusive (`tablecmds.c` L4582). The lock-first sequence (M-02) is correct.
6. **ENABLE TRIGGER ALL resets to origin.** `tablecmds.c` L5461–L5465, as used by `pg_restore --data-only --disable-triggers` (`pg_backup_archiver.c` L1110–L1155). See N-04.
7. **Catalog enumeration.** `pg_tzenumerate_next` (`pgtz.c` L426–L490) walks the tz directory, skips dotfiles, `tzload`s every file and skips leap-second zones. The cost is per call and per INSERT row (L-02, L-03).
8. **RI action path.** The `ON DELETE SET NULL (learning_plan_id)` action executes an UPDATE on `calendar_events` that fires the user row triggers. Under the guard this is a byte-comparison pass (IM-04d). RI queries run with the table owner's identity, which does not matter to a SECURITY INVOKER guard reading only `pg_catalog` on INSERT.
9. **Byte exactness.** Under a deterministic collation `texteq` is a length check plus `memcmp`. The explicit `COLLATE pg_catalog."C"` and the `convert_to` bytea comparison make this independent of collation and encoding, given PC-03 (UTF8).
10. **PostgREST mapping** (upstream, per C40). `22023`, `23502`, `23514` and `PZ001` all map to HTTP 400. The deployed Supabase gateway and supabase-js behavior remain unverified (IM-07).

---

## 7. Assessment of D-C41-01, D-C41-02 and CA-01

C42 does **not** make any of these decisions.

- **D-C41-01 (enable mode A / B / C).** Framed as genuinely open, with owners named and options and consequences tabulated. The framing is **not yet adequate for a decision**: it omits SECURITY DEFINER paths (N-01), the `TRIGGER` privilege (N-02), the full-restore versus data-only distinction, the `ENABLE TRIGGER ALL` downgrade and the Supabase platform restore path (N-04). Option C should also state that "skip INSERT membership in replica mode" relies on a session setting that the same privileged actors control. Recommendation to the Founder and Technical Lead: decide only after E-07, E-10, E-12 and the N-01/N-02 inventory are collected and §5.3 is revised.
- **D-C41-02 (contract §6 boundary reading).** **Adequately framed.** The reading (database-enforced for ordinary application roles; governance for owner, superuser, replica, restore and maintenance) matches the structure of contract §6 L258, which distinguishes "authenticated API writes and all ordinary application roles" from "privileged … paths [that] MUST NOT change the timezone unless separately authorized". The gap is disclosed, not hidden, and the alternatives (amendment or extra controls) are named. Note for the Founder: if N-01 evidence shows an RPC route from ordinary roles into a replica-capable owner context, that route falls on the database side of the reading and must be closed. The reading alone cannot cover it.
- **CA-01 (contract versus runbook for drifted re-insert/restore).** Framed correctly as a Founder choice that does not block drafting. Its content must first be corrected per N-04 items 1–4.

---

## 8. Migration drafting readiness

| # | Question | Answer |
|---|---|---|
| 1 | Is the C41 design technically acceptable? | **Yes, as a conditional design.** The AFTER-guard architecture, upsert handling, error contract, lock sequence and recovery rules are technically sound. Corrections N-01…N-11 are needed, three of them MEDIUM. |
| 2 | Are any C40 findings unresolved? | Seven remain open: H-03 and L-06 (decision); M-02, M-03, M-04, M-07 and L-02 (evidence). None is NOT RESOLVED. |
| 3 | Are D-C41-01, D-C41-02 and CA-01 adequately framed? | D-C41-02: yes. D-C41-01: not yet (N-01, N-02, N-04). CA-01: framed, but its content needs N-04 corrections. |
| 4 | May forward migration drafting begin once the open decisions are recorded? | **Not on decisions alone.** Conditions: **C-1** C39 revision 3 fixes N-01, N-02 and N-04 (and preferably the LOW items) and receives a focused independent re-review. **C-2** The Founder separately authorizes read-only Development evidence, and M0-draft (E-01…E-16 plus the N-01/N-02 items) is collected and reconciled. **C-3** The Founder/Technical Lead record D-C41-01 and the Founder records D-C41-02, both on that evidence. **C-4** The decision on revoking `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role` (N-02) is recorded. Only then may unapplied forward and reverse-forward migration files be drafted with M0-bound literals. CA-01 may follow but must precede application. |
| 5 | Read-only Development evidence needed before drafting | E-01 (version, encoding, collation/provider); E-02, E-03, E-05 (columns, constraints, table owner/ACL/relkind/inheritance/rules); E-06 policies; E-07 full trigger set with `tgenabled`; E-08 live `prosrc` hashes and attributes; E-09 `pg_default_acl`; E-10 roles, memberships, `pg_parameter_acl`, `pg_db_role_setting`, `session_replication_role` context; E-11 event triggers; E-12 publication and subscription; E-13 full migration history and the apply path's transaction behavior; E-14…E-16 digests and drift count; **new:** SECURITY DEFINER/`proconfig` function inventory with EXECUTE grants for API roles (N-01); per-privilege table grants including `TRIGGER` for every grantee and role memberships (N-02). |
| 6 | What must be independently reviewed before any application? | The exact forward and reverse-forward migration blobs against the accepted design (C39 §13 step 5); M0-final versus M0-draft reconciliation; ISO rehearsal results; the apply-path and ambiguity runbook; CA-01 outcome reflected in the DR runbook. |
| 7 | Additional ISO rehearsal evidence | RH-01…RH-05; IM-04a…f; IM-10b…e; plus: N-08 (a), (b), (d); N-05 mixed-failure batch; for options B or C, a data-only `pg_restore --disable-triggers` run showing the `tgenabled` downgrade, and a replica-mode replication-apply run for drifted rows; RH-03 with Guest-import-sized batches. |
| 8 | What remains for Gate A and Gate B? | **Gate A:** independent no-blocking review of the current contract blob (already required); the reviewed test plan bound to it (with the N-07/N-08e clarifications recommended); the forward SQL design accepted after C-1; migration reviewed; separate Founder authorization; application to Development only; IM-01…IM-12 including all sub-cases passed with evidence and reviewed; then a separate explicit Founder go-ahead before any Adapter work. **Gate B:** unchanged: Gate A plus TZ-01…17, CDC-01…14, the full browser/version matrix, per-environment catalog/fallback evidence (TZ-08/TZ-16), security/RLS/CAS and regression evidence. |

Approval of this design is **not** authorization to draft, execute or apply SQL.

---

## 9. Required evidence before migration application

1. M0-final captured immediately before application and reconciled with M0-draft (N-06).
2. An independently reviewed forward migration and reverse-forward migration (exact blobs).
3. ISO results for RH-01…RH-05 and the ISO IM cases, including the N-04 and N-08 additions.
4. A documented apply path: single-transaction behavior, history-row behavior, and no automatic retry (E-13, §11.2).
5. Recorded D-C41-01, D-C41-02 and the N-02 revoke decision; CA-01 recorded or explicitly deferred to the runbook by the Founder.
6. Separate, explicit Founder authorization naming Development (`gzfomoeyeqaeaubwmbmd`) and the exact migration blob.

---

## 10. Gate A and Gate B implications

- **Gate A: NOT PASSED.** The design review is now PASS WITH CONDITIONS. No migration exists and no IM case has run.
- **Gate B: NOT PASSED.** No change. N-05 and N-07 affect TZ-05/TZ-16 test wording, not Gate B status.
- No Gate A or Gate B evidence was collected by C41 or C42.

---

## 11. Scope and limitations

- Static review only. Sources: the repository at `8d4b20d`, the Founder-supplied C40 report and C41 instructions, PostgreSQL 17 documentation, PostgreSQL `REL_17_STABLE` source (`f5dd4797`), and one Supabase documentation page (N-04 item 4). No database, Supabase project, Development or Production was accessed. No SQL was executed. No runtime test was run.
- Supabase-specific statements (default privileges, `postgres` role capabilities, platform restore and backup mechanics, PostgREST/gateway versions) are **unverified for this project** and are marked as evidence requirements.
- PostgreSQL 17 source semantics may differ in detail from the exact 17.12 build on Development. No minor-release difference relevant to these code paths is known to the reviewer, but this was not verified against 17.12 specifically.
- This review did not re-review the contract or the test plan as a whole. It checked them only for consistency with C39 revision 2.
- The only repository change made for C42 is this report file. No other file was modified.

---

## 12. Final governance status

- **C40 verdict remains FAIL for C39 Revision 1.**
- **C41 is a remediation submission, not an accepted design.** C42 finds it technically defensible **with conditions** (§8 C-1…C-4). It is not accepted for migration drafting until those conditions are met.
- **Gate A: NOT PASSED.**
- **Gate B: NOT PASSED.**
- **D03: OPEN.**
- **Cloud Adapter: BLOCKED.**
- **No SQL migration is authorized.**
- **No Development or Production database operation is authorized.**
- **No Cloud Adapter implementation is authorized.**
- D-C41-01, D-C41-02 and CA-01 remain **OPEN**. C42 has not decided them and no Founder decision has been invented or implied.

The purpose of C42 is to establish whether the design is technically defensible, not to accelerate implementation. Evidence must come before approval.
