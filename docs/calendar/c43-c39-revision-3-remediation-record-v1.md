# C43 — Remediation Record: C39 Revision 3 for the C42 Review

**Date:** 2026-12-21  
**Repository / branch:** `xvthanhduy/tiengduc` / `feature/sierra-calendar-cloud-v1`  
**Type:** documentation-only remediation. No SQL migration created or modified, no SQL executed, no Supabase CLI or Dashboard operation, no Development or Production database access, no schema/data/role/grant/policy/trigger/function change, no application or Cloud Adapter code, no runtime test, no PR/merge/deploy, no force-push, no Codex.  
**Outcome claimed:** none. C43 is **not** a PASS. Every status below is the remediator's proposal and must be confirmed or rejected by a fresh focused independent review of C39 Revision 3 against C42 (`docs/calendar/c43-claude-independent-review-prompt-v1.md`).

## 1. Baseline verified before editing

Method: `git clone` of the branch, `git rev-parse`, `git log`, `git diff --name-status`, `git hash-object` on the supplied C42 report copy.

| Item | Expected | Observed | Result |
|---|---|---|---|
| Branch | `feature/sierra-calendar-cloud-v1` | same | MATCH |
| Branch HEAD | C42-observed `8d4b20d89412a988f5eba6de9db764ddedbd6d6f` | `6dc0d060499a0e6d3827854d325a788d44d7f244`, parent `8d4b20d89412a988f5eba6de9db764ddedbd6d6f` | EXPECTED BASELINE (see below) |
| Intervening commit `8d4b20d..6dc0d06` | only the C42 report | exactly one commit; `A docs/calendar/c42-independent-c41-remediation-review-v1.md`, nothing else | MATCH |
| Remote branch head (`git ls-remote`) | same as local | `6dc0d060499a0e6d3827854d325a788d44d7f244` | MATCH |
| C39 Revision 2 | `9898a8ea348d50d3f504cb4a402249896d9d675b` | same | MATCH |
| C42 report in repository | present | blob `f0483bed637f059d29747e8c9c5a6bbde4477486` | PRESENT |
| C42 report vs supplied copy (project file `c42-independent-c41-remediation-review-v1.md`) | identical | `git hash-object` of supplied copy = `f0483bed637f059d29747e8c9c5a6bbde4477486` | MATCH |
| Canonical contract (C42 provenance table) | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` | same | MATCH |
| D03 test plan (C42 provenance table) | `56899aa5f40c32a6c97cac975065d2b73eecded9` | same | MATCH |
| C17 migration | `d1a8d9a26627675823d914ce098aeb44fe883258` | same | MATCH |
| D02 migration | `8133f4230cc2d88fca681af1a88700c91e157515` | same | MATCH |
| C41 record / C41 prompt / checkpoint (C42 provenance) | `9123267a…` / `48e4625d…` / `5b273258…` | same | MATCH |

**Baseline explanation.** The C43 instructions name `8d4b20d` as the C42-observed head. After C42 was written, its report was committed and pushed as `6dc0d06` (parent `8d4b20d`), adding only the C42 report file. That single-file intervening commit is the expected baseline; no other drift was found. All edits were made on top of `6dc0d06`.

## 2. Files changed

| File | Change | Blob after C43 |
|---|---|---|
| `docs/calendar/c39-forward-sql-design-draft-v1.md` | Revised to Revision 3 | `6c3431df425d9825d0969771e6d7d6a7f20a97de` |
| `docs/calendar/d03-timezone-test-plan-v1.md` | Status line; §5 "Direct-database error classification" (N-07); §6 binding paragraph (N-08e). No case, gate rule or browser policy changed | `9668050ed4ac9e7800b560674cff9536d1464852` |
| `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | Status line, §8 (C42 and C43 entries, D-C43-01, N-10 evidence prerequisite), resume command, next action | `06a26603ad2c92ca9f64561a8510eebd49c5af5d` |
| `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` | New (this file) | named in the C43 review prompt (a file cannot contain its own blob) |
| `docs/calendar/c43-claude-independent-review-prompt-v1.md` | New | reported in the C43 final report |

**Not changed:** canonical contract, D03 decision record, C17 and D02 migrations, any file under `supabase/`, any application code. **Test-plan scope:** clarifications only, recommended by C42 for "the next test-plan revision (Technical Lead)" (N-07) and as a prerequisite for IM execution (N-08e). Because the plan was previously reviewed at `56899aa5…`, the C43 focused review must also review the plan delta.

## 3. Status vocabulary

- **CLOSED:** the documentation defect C42 identified is corrected in the text. It does **not** mean any query, rehearsal or IM case has run. Where the finding also requires runtime evidence or a decision, it is not CLOSED.
- **OPEN — EVIDENCE:** the design text is written, but the finding's resolution depends on read-only evidence or rehearsal not yet collected or run.
- **OPEN — DECISION:** a Founder or Founder/Technical Lead decision is required. None has been made or implied.
- **OPEN — TECHNICAL:** a technical question remains that the text cannot settle.
- **NOT RESOLVED:** not addressed.

## 4. Finding-by-finding disposition (C42 N-01…N-11)

| Finding | Sev. | Remediation in C39 Rev. 3 (and other files) | What remains | Proposed status |
|---|---|---|---|---|
| **N-01** SECURITY DEFINER escalation paths | MEDIUM | §2 repository-source observations (`set_auth_username_profile` SECURITY DEFINER, EXECUTE not revoked from `service_role`; `handle_new_user`/`rls_auto_enable` live but not in source); §4.6 FRI-2 and FRI-6 extended to any schema and to indirect callers; FRI summary marks these paths "unknown, not excluded"; §5.1 SECURITY DEFINER/`proconfig` facts; §5.2 new rows; §5.3 B/C do not resolve these paths; **§5.4** full inventory scope (all schemas, `prosecdef`, `proconfig` setting `session_replication_role`, owner and owner rights, effective EXECUTE for `anon`/`authenticated`/`service_role` incl. membership and `SET ROLE`, PostgREST exposure, platform/extension schemas, indirect callers, classification rule a/b/c); **E-17** with read-only design query and exact output fields; **PC-17**; IM-10h; R-15; TQ-03, TQ-05; checkpoint and §13 prerequisites | E-17 not collected; classification not done; D-C41-01/D-C41-02 depend on it | **OPEN — EVIDENCE** |
| **N-02** `TRIGGER` privilege and `service_role` grants | MEDIUM | §2 source observation (C17 neither grants nor revokes for `service_role`); FRI-5 extended (continuous, `TRIGGER` holders); §5.1 fact; §5.2 row; **§5.5** with the four separated steps (evidence → technical assessment → Founder decision **D-C43-01** → privilege changes unauthorized); **E-18** (relacl/aclexplode, attacl, 7-privilege effective matrix, memberships with INHERIT/SET/ADMIN and `SET ROLE` paths, owner and attributes, default privileges, trigger-creation ability) with design query; E-09/E-10 extended; **PC-14/PC-18**, **PC-P12** (migration changes no privilege); §7 states no revoke added; **§9.4** periodic M-P and post-restore M-R trigger-set and privilege review; IM-10i; R-16 | E-18 not collected; D-C43-01 not decided; no revoke added | **OPEN — DECISION** (D-C43-01; E-18 evidence is its prerequisite) |
| **N-03** Induction base | LOW | §4.6 item 3: base is the M0-final value for rows existing at migration commit; first-inserted value only for later rows; pre-migration history not provable | — | **CLOSED** |
| **N-04** Restore and replication semantics | MEDIUM | §5.1 facts (post-data trigger creation; data-only behavior; `--disable-triggers` + `ENABLE TRIGGER ALL`; superuser requirement); §5.2 restore rows split by path; §5.3 table rows for full restore, data-only origin/replica, `--disable-triggers` downgrade, durability of `'A'`, SECURITY DEFINER/`TRIGGER` limits; TL analysis states B/C do not resolve all privileged paths; **§5.6** items 1–6 (full restore, data-only, `ENABLE TRIGGER ALL` downgrade and B/C consequences, `set_version` resets, Supabase documented restore paths separated from project evidence, logical replication and `tgenabled`); §10 item 5 corrected; implications for D-C41-01 and CA-01; **E-19**; **PC-P11**; **M-R** post-restore/maintenance `tgenabled` and trigger-set verification and manifest rule (§9.4); **RH-06** (mandatory if B/C), **RH-07** (replica-mode), RH-08, RH-09; R-17, R-18; TQ-01, TQ-02, TQ-04 | Project-specific verification (E-19); rehearsals unexecuted; TQ-01/02/04 open; D-C41-01/CA-01 undecided | **OPEN — EVIDENCE** |
| **N-05** Multi-row error precedence | LOW | §3.5 rewritten: row-time errors (BEFORE, WCO, constraints, unique) on any row precede all AFTER events; example; Adapter note on masking; IM-09c and IM-09d; test plan §5 note; R-19 | IM cases are Gate A evidence, not part of this documentation defect | **CLOSED** |
| **N-06** Manifest and precondition precision | LOW | E-14 and E-15 wrapped in `coalesce(…, 'EMPTY')`; §9.1 defines M0-draft, M0-final (compared before apply), M1, M-P, M-R; §8 PRE-EV class updated; PC-15 reworded with `pg_depend` limitation; PC-P08 specified mechanically (object classes, transaction-local stored pre-list, three exact set assertions) | Literal description strings bound in RH-04 (stated) | **CLOSED** |
| **N-07** R-14 classification and TZ-05 wording | LOW | Test plan §5 "Direct-database error classification" (NULL → `23502`; `''`/>64 → `23514`; `22023` tests use 1–64 char non-member; `23502`/`23514` never open picker; Adapter mapping note); C39 §3.3 note; contract unchanged, no conflict escalated (C42 found none) | Plan delta needs focused review | **CLOSED** |
| **N-08** Missing IM sub-cases and plan binding | LOW | (a) IM-04g; (b) IM-04h; (c) IM-09c (and IM-09d); (d) IM-10g (BEFORE trigger returns NULL); (e) test plan §6 binds to C39 **Revision 3** §12 by path and revision, records `PZ001` / `Calendar event timezone is immutable` and `22023` contract; C39 §12 binds to plan blob `9668050e…`; exact C39 blob recorded here and in the prompt | Plan delta needs focused review before IM execution | **CLOSED** |
| **N-09** Precision (`EXCLUDED`, `27000`) | INFO | §4.4 "no persistent effect" with `EXCLUDED.*` explanation; §4.6 item 2 `27000` conditional on the BEFORE trigger not returning NULL; IM-10g | — | **CLOSED** |
| **N-10** Checkpoint made D-C41-01 evidence optional | LOW | Checkpoint §8 new bullet and next action; C39 §5.3 status and §13 step 4: E-07, E-10, E-12 and N-01/N-02/N-04 evidence (E-17, E-18, E-19) are prerequisites for recording D-C41-01 unless the Founder explicitly waives a named item | — | **CLOSED** |
| **N-11** Statement-level alternative | INFO | R-20: retained only as a possible future option if RH-03 shows unacceptable cost; explicitly not adopted or recommended; would need its own analysis and review | — | **CLOSED** |

Counts (proposed): CLOSED 8 (N-03, N-05, N-06, N-07, N-08, N-09, N-10, N-11); OPEN — EVIDENCE 2 (N-01, N-04); OPEN — DECISION 1 (N-02); OPEN — TECHNICAL 0; NOT RESOLVED 0. The technical questions TQ-01…TQ-05 are tracked inside N-01/N-04 (they are answered by evidence, not by further design text).

## 5. C40 findings carried forward (statuses as set by C42; unchanged by C43)

| Finding | Status after C42 | C43 effect |
|---|---|---|
| H-01, H-02, M-01, M-05, M-06, L-01, L-03, L-04, L-05, I-01…I-06 | CLOSED | Text refined (FRI base, precision, manifest digests); not reopened |
| H-03 Enforcement boundary | OPEN — DECISION | §5 framing corrected for N-01/N-02/N-04 so D-C41-01/D-C41-02 can be decided on a correct basis once evidence exists |
| L-06 Drifted re-insert/restore | OPEN — DECISION | CA-01 content corrected (§5.6, §10) |
| M-02, M-03, M-04, M-07, L-02 | OPEN — EVIDENCE | M-03 extended by PC-17/PC-18/PC-P11/PC-P12; otherwise unchanged |

## 6. C42 drafting conditions after C43

| Condition | Status |
|---|---|
| C-1 Revision 3 fixes N-01, N-02, N-04 and receives a focused independent re-review | Text submitted; **review pending** |
| C-2 Founder authorizes read-only Development evidence; M0-draft (E-01…E-19) collected and reconciled | Not started; not authorized |
| C-3 D-C41-01 and D-C41-02 recorded on that evidence | OPEN |
| C-4 D-C43-01 (`service_role` revoke) recorded | OPEN |

## 7. Unresolved technical questions

- **TQ-01** Effect of the documented Supabase Dashboard logical-backup restore (`psql` as `postgres`, "all triggers will run") on `calendar_events` rows, given post-data trigger creation in a full dump.
- **TQ-02** Whether the project's `postgres` role can run `DISABLE TRIGGER ALL` / `pg_restore --disable-triggers` (documented as superuser-only).
- **TQ-03** Which roles hold `SET` on `session_replication_role`, and whether any SECURITY DEFINER owner is among them.
- **TQ-04** Whether a full dump/restore on 17.12 reproduces `tgenabled = 'A'`.
- **TQ-05** Exposed PostgREST schemas and reachability of SECURITY DEFINER functions outside `public`.

## 8. Decisions that remain OPEN (none made or implied)

- **D-C41-01** guard enable mode A/B/C — Founder/Technical Lead.
- **D-C41-02** final enforcement-boundary reading of contract §6 — Founder.
- **D-C43-01** whether to revoke `TRIGGER`, `TRUNCATE` and/or `REFERENCES` from `service_role`, and in which migration — Founder.
- **CA-01** contract versus runbook treatment of drifted re-insert/restore — Founder.

## 9. Governance status (unchanged)

- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. Cloud Adapter: **BLOCKED**.
- No migration drafting authorization. No migration application authorization. No Development or Production database operation authorization. No Cloud Adapter implementation authorization.
- C39 Revision 3: **DESIGN DRAFT — NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION**; requires a fresh focused independent review. No PASS is claimed.
