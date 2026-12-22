# SIERRA Calendar — C39 Forward SQL Design (Draft, revised by C41, C43, C45, C47, C49 and C50)

**Status:** DESIGN DRAFT, REVISION 7 (C50 proposed documentation remediation of the C49 independent review). **REMEDIATED — PENDING INDEPENDENT REVIEW (C50).** No PASS is claimed. **NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.**  
**Date:** 2026-12-22  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Revision history:**
- Revision 1 (C39): blob `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0`, commit `24c60b9ef5f00bd8d701094384f358bcab315c40`. Independently reviewed by C40: **FAIL** (0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO).
- Revision 2 (C41): blob `9898a8ea348d50d3f504cb4a402249896d9d675b`, commit `e010e9cc6c4f55d0837069b828e1660f1bc494bb`. Disposition: `docs/calendar/c41-remediation-record-v1.md`. Independently reviewed by C42 (`docs/calendar/c42-independent-c41-remediation-review-v1.md`, blob `f0483bed637f059d29747e8c9c5a6bbde4477486`): **PASS WITH CONDITIONS** (new findings 0 BLOCKER, 0 HIGH, 3 MEDIUM, 6 LOW, 2 INFO; conditions C-1…C-4). Not accepted for migration drafting.
- Revision 3 (C43): blob `6c3431df425d9825d0969771e6d7d6a7f20a97de`, commit `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8`. Disposition of C42 N-01…N-11: `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` (blob `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb`). Independently reviewed by C44 (`docs/calendar/c44-independent-review-report-v1.md`, Founder-supplied report committed verbatim by C45): **FAIL** (0 BLOCKER, 3 HIGH, 2 MEDIUM, 1 LOW). Not accepted for migration drafting. Revision 3 remains retrievable unchanged at that blob and commit (`git show a98c8dea5d5099e7bf2d8dae0b19880cae565aa8:docs/calendar/c39-forward-sql-design-draft-v1.md`); C45 does not rewrite it or its history.
- Revision 4 (C45): blob `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5`, commit `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4`. Disposition of C44-H-01…H-03, C44-M-01, C44-M-02 and C44-L-01: `docs/calendar/c45-c39-revision-4-remediation-record-v1.md` (blob `2d7df0dcc57e00935e1020279f8e005ef1391f22`). Independently reviewed by C46 (`docs/calendar/c46-independent-review-report-v1.md`, Founder-supplied report committed verbatim by C47): **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM, 0 LOW, 0 INFO; new findings C46-H-01, C46-M-01). C46 reviewer statuses of the C44 findings: C44-H-01 and C44-H-03 OPEN — TECHNICAL; C44-H-02, C44-M-01 and C44-M-02 OPEN — EVIDENCE; C44-L-01 CLOSED. Not accepted for migration drafting. Revision 4 remains retrievable unchanged at that blob and commit; C47 does not rewrite it or its history. Revision 4 changes remain marked "(C45, C44-xx)".
- Revision 5 (C47): blob `9482e0ce85f7792f86b5bc3f42c050a20897d203` at commit `0f096e79a362196d35e315cb9dc57bb05509d491`; retained unchanged as history. C48 independent review report `docs/calendar/c48-independent-review-report-v1.md` (blob `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a`, report commit `501983e7066626383719b39073af5f712abbc684`) returned **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM): C48-H-01 (callback catalog mappings absent from D-17) and C48-M-01 (pinned-object reconciliation not explicit). C48 left C46-H-01/C46-M-01 OPEN — EVIDENCE and C44-H-01/C44-H-03 OPEN — TECHNICAL. Revision 5 remains retrievable unchanged; C49 does not rewrite it or its history.
- Revision 6 (C49): blob `87dd816325e2a1b6765f4cd96eda949c3eb09515` at commit `5f8f713193ad0113c4a589391cfc8085ca93e507`, path `docs/calendar/c39-forward-sql-design-revision-6.md`; retained unchanged as history. Its scope was C48-H-01 (canonical catalog callback mapping and reachability edges) and C48-M-01 (pinned-object reference reconciliation). Disposition: `docs/calendar/c49-c39-revision-6-remediation-record-v1.md`. Revision 6 changes remain marked "(C49, C48-xx)". The C49 independent review (report `c49-independent-review-report-v1.md`, blob `e36e7cbe269bad0bb3fd01da20c600b3196e0d22`, supplied by the Founder; not committed to the branch when Revision 7 was drafted) returned **FAIL** (0 BLOCKER, 3 HIGH, 5 MEDIUM, 5 LOW, 2 INFO). Revision 6 is not accepted for migration drafting.
- Revision 7 (C50): this document. Scope is the C49 findings C49-H-01…H-03, C49-M-01…M-05, C49-L-01…L-05 and C49-I-01…I-02, and the text they affect. Revision 7 changes are marked "(C50, C49-xx)"; earlier markers remain history. Where a paragraph marked C49 or earlier was rewritten, only the Revision 7 text is normative. Every C49 finding is proposed as **REMEDIATED — PENDING INDEPENDENT REVIEW**, none as CLOSED (§16). Revision 7 needs a fresh independent review of its exact blob.

**Scope:** design-only specification for a separate forward migration that enforces INSERT-only timezone catalog membership and byte-exact timezone immutability on `public.calendar_events`. C50 is limited to the C49 findings and the D-17/E-17/PC-17/RH-12 text they affect; it does not resolve still-open C44/C46 evidence findings or Founder decisions.  
**Out of scope:** creating any SQL migration file, executing SQL, accessing Supabase or any database, schema or data changes, runtime tests, application or Cloud Adapter work, Production, PR, merge, deployment, Gate A/B evidence collection.

**Reading rule for this revision.** Every PostgreSQL behavior stated below is documented PostgreSQL 17 semantics or a reading of PostgreSQL 17 source as cited by C40. None of it has been runtime-verified for this project. Every SQL fragment is an illustrative design listing for review. It is not a migration, it must not be copied into one without the review and authorization steps in §13, and nothing here has been executed. **(C50.)** Statements that name a PostgreSQL source file refer to tag `REL_17_12`, commit `702b3dc86d35bcc08c8e23cffa3c4d9fe9d32c85`, read by the Revision 7 author on 2026-12-22. They describe upstream PostgreSQL. They are not evidence that the deployed Supabase build behaves identically.

## 1. Purpose and governing contract

The canonical contract (`docs/calendar/cloud-data-contract-v1.md`, blob `a13625a5e42b992f337ddc81c14ed5e7f89a0766`), §4.3, §6 and §13.2, requires:

1. On INSERT, `calendar_events.timezone` must be an exact, case-sensitive member of the target environment's `pg_catalog.pg_timezone_names`. Rejection uses SQLSTATE `22023`, which the client maps to the mandatory fallback picker.
2. On UPDATE, a byte-identical timezone skips membership revalidation, even if the catalog later drops the identifier.
3. Any byte difference on UPDATE is a change and must be rejected by the database, including direct authenticated API writes, "the final value after all applicable triggers must equal the stored old value", and this applies "to authenticated API writes and all ordinary application roles, including upsert/update paths" (§6).
4. "Privileged maintenance, repair, replication and migration paths MUST NOT change the timezone unless separately authorized by an explicit owner-approved design" (§6).
5. The immutability error uses a stable SQLSTATE distinct from `22023` and a distinct stable message. The exact values are a deliverable of the independently reviewed SQL design (§13.2). The client treats it as an invariant failure, never as a picker retry.
6. Rejected writes leave the row and its server-managed `version` unchanged (§13.5).
7. The forward SQL design must specify trigger ordering and interactions (§13.2).

This revision does not change the contract. Where the design cannot meet a contract sentence by database mechanism alone, it says so (§5) and routes the gap to an OPEN decision (§12). It does not reinterpret the contract silently.

## 2. Verified source baseline

Verified by the C50 author by read-only Git inspection of the branch before editing (historical C41/C43/C45/C47/C49 values retained where unchanged):

| Artifact | Path | Blob / value |
|---|---|---|
| Branch HEAD at C50 start (C50) | — | `5f8f713193ad0113c4a589391cfc8085ca93e507`; local clone and remote branch equal; identical to the commit reviewed by C49, so no drift |
| C39 revision 6 (source for C50) | `docs/calendar/c39-forward-sql-design-revision-6.md` | `87dd816325e2a1b6765f4cd96eda949c3eb09515` |
| C49 independent review report | supplied by the Founder (`c49-independent-review-report-v1.md`); not on the branch at C50 start | `e36e7cbe269bad0bb3fd01da20c600b3196e0d22`; verdict **FAIL**, findings C49-H-01…H-03, C49-M-01…M-05, C49-L-01…L-05, C49-I-01…I-02 |
| C49 remediation record (history) | `docs/calendar/c49-c39-revision-6-remediation-record-v1.md` | `6a8a5c3e2d5c728f802fad5a015a65979e7c58f1` |
| Branch HEAD at C49 start (history) | — | `501983e7066626383719b39073af5f712abbc684`; branch ref was identical to this head when fetched |
| C39 revision 5 (historical source for C49) | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9482e0ce85f7792f86b5bc3f42c050a20897d203` |
| C48 independent review report | `docs/calendar/c48-independent-review-report-v1.md` | `17ba377c988e0ccfaeb35e6b4f0c55b3ce739a0a`; verdict **FAIL**, findings C48-H-01 (HIGH), C48-M-01 (MEDIUM) |
| Branch HEAD at C45 start (history) | — | `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` (parent `6dc0d060499a0e6d3827854d325a788d44d7f244`); local and remote branch heads equal; no commit after `a98c8de` |
| C39 revision 3 (history) | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `6c3431df425d9825d0969771e6d7d6a7f20a97de` |
| C44 review report (C45) | `docs/calendar/c44-independent-review-report-v1.md` (added by C45 from the Founder-supplied text; project file `c44-independent-review-report-v1.md`) | `355383c68b3e38446f8f3e8bb84383fde30ee60f`; verdict **FAIL**, findings C44-H-01…H-03, C44-M-01, C44-M-02, C44-L-01 |
| Branch HEAD at C43 start (history) | — | `6dc0d060499a0e6d3827854d325a788d44d7f244` (parent `8d4b20d89412a988f5eba6de9db764ddedbd6d6f`, the C42-observed head; the only intervening commit adds the C42 report) |
| Branch HEAD at C41 start (history) | — | `3842a984b0955d6027ae43d41ae7133bd305e5c9` |
| C39 revision 2 (history) | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9898a8ea348d50d3f504cb4a402249896d9d675b` |
| C39 revision 1 (history) | same path | `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` |
| C42 review report | `docs/calendar/c42-independent-c41-remediation-review-v1.md` | `f0483bed637f059d29747e8c9c5a6bbde4477486` |
| Canonical contract (unchanged by C43) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | before C43: `56899aa5f40c32a6c97cac975065d2b73eecded9`; after C43 (N-07/N-08e clarifications, §12): `9668050ed4ac9e7800b560674cff9536d1464852` |
| Initial Calendar migration (applied; immutable) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258`; remote history version `20261219172727`, name `create_sierra_calendar_cloud_v1` |
| D02 correction (applied; immutable) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515`; remote history version `20261220090627`, name `fix_learning_plans_schema_version_check` |
| C40 review report | supplied by the Founder (project file `c40-independent-c39-forward-sql-design-review-v1.md`) | verdict FAIL, findings C40-H-01…C40-I-06 |

**Provenance correction (C50, C49-L-01).** The header of the C49 remediation record names `22cf6c4ce5d3390ce5bd19ea1fa0e3346725d21f` as the Revision 6 source blob. That blob is an early intermediate version from commit `6f1e1c2`. The final and reviewed Revision 6 blob is `87dd816325e2a1b6765f4cd96eda949c3eb09515`. The record is a historical file and is not edited here; this note is the correction.

Remote history versions are taken from contract §13.5 and the C17/C27 reports (C40-I-06). Revision 1 recorded verification at `37fa7e3`; `3842a98` adds only the C39 draft and a checkpoint commit (C40-I-05).

Source-observed objects on `public.calendar_events` (C17 migration):

- Columns include `timezone text not null`, `version bigint not null default 1`, `created_at`, `updated_at` (both `timestamptz not null`).
- Constraints include `calendar_events_timezone_length check (char_length(timezone) between 1 and 64)` and two foreign keys: `user_id → auth.users(id) on delete cascade`, and `(learning_plan_id, user_id) → public.learning_plans(id, user_id) on delete set null (learning_plan_id)`.
- `calendar_events_set_version`: BEFORE INSERT OR UPDATE FOR EACH ROW → `public.set_sierra_calendar_version()`. This function is **shared** with `learning_plans_set_version`. It does not read or write `timezone` (C40-I-04). On UPDATE it raises `23514` / `Calendar row identity and owner are immutable` if `id` or `user_id` changes.
- `calendar_events_validate_timezone`: BEFORE INSERT OR UPDATE FOR EACH ROW → `public.validate_sierra_calendar_event_timezone()`, which checks membership on both INSERT and UPDATE.
- Both functions: `language plpgsql`, `set search_path = ''`, EXECUTE revoked from `public, anon, authenticated`. Not revoked from `service_role` in source.
- RLS enabled, four owner policies `to authenticated`. Table privileges revoked from `public, anon, authenticated`; `select, insert, update, delete` granted to `authenticated`. Grants to `service_role` and the table owner are not set in source and are unknown.

Source-derived prosrc digests (candidate expected values; must be confirmed against the live M0 manifest, §9): `md5(prosrc)` of `set_sierra_calendar_version` = `417e4d8265719d1ba9a6cc4d5859570f` (512 bytes); of `validate_sierra_calendar_event_timezone` = `ea76348eac8760901cd55d60627ace7f` (246 bytes). Computed from the exact bytes between the `$$` delimiters of blob `d1a8d9a2`.

**Repository-source observations relevant to N-01 and N-02 (C43; source only, not live state).** A read of every file under `supabase/migrations/` at `6dc0d06` shows:

- `public.set_auth_username_profile()` (`20261211104017_username_email_otp.sql`) is `SECURITY DEFINER`, `set search_path = pg_catalog`, fires as a trigger on `auth.users` and writes `public.profiles`. EXECUTE is revoked from `public, anon, authenticated` and granted to `supabase_auth_admin`; it is **not** revoked from `service_role`. Its owner is not set in source.
  **(C45, C44-H-01.)** The revoke of EXECUTE from `anon` and `authenticated` does **not** take this function outside the API boundary. It is attached by `on_auth_user_username_profile` (`AFTER INSERT ON auth.users FOR EACH ROW`), and PostgreSQL does not check the invoking role's EXECUTE privilege when a trigger fires. Any role that can INSERT into `auth.users`, including the platform Auth service acting on an anonymous sign-up request, fires it with the owner's rights, and it then writes `public.profiles` (whose own live triggers, if any, are unknown). It is therefore reachability-matrix row RM-03 (§5.4.7), status UNKNOWN until evidence.
- `20261212100749_restrict_internal_security_definer_function_execute.sql` revokes EXECUTE on `public.handle_new_user()` and `public.rls_auto_enable()` from `PUBLIC, anon, authenticated` (not from `service_role`). **Neither function is defined in any repository migration.** Live `public` therefore contains `SECURITY DEFINER` functions (by that migration's own name) whose bodies, owners and configuration are not in source control.
- No repository migration sets `session_replication_role` in a function `proconfig`, and no repository function writes `public.calendar_events` other than the C17 trigger functions. This proves nothing about live state: platform and extension schemas (for example `auth`, `storage`, `realtime`, `extensions`, `graphql`, `vault`, `pgbouncer`, `cron`, `net`, `supabase_functions`, as present) are created outside this repository.
- Other `service_role` grants in source: `grant select, insert, update` on `sierra_visual_assets`; `grant all` on `sierra_auth_rate_limits`; `grant select, insert, update, delete` on `sierra_visual_rate_limits`; EXECUTE on two SECURITY INVOKER rate-limit functions. C17 grants nothing to `service_role` on `calendar_events` and revokes nothing from it, so its live table privileges come entirely from defaults or out-of-repository grants.

Consequence: the N-01 and N-02 inventories cannot be derived from source. They must be collected as live evidence (E-17, E-18, §9.2).

**Baseline limitation:** all of the above are source observations. No live Development catalog inspection was performed for C39 or C41. The Development database is recorded as PostgreSQL 17.12 (C17 report); its encoding, collation, owner roles, default privileges, trigger enable states and parameter ACLs have never been evidenced.

## 3. Behavior specification

### 3.1 INSERT (row actually inserted)

1. The membership check runs only for rows that are actually inserted, and runs on the final stored value (§4).
2. Exact membership: `exists (select 1 from pg_catalog.pg_timezone_names tz where tz.name = NEW.timezone collate pg_catalog."C")`. `COLLATE "C"` makes the comparison a length check plus `memcmp` of the stored bytes, independent of the column or database collation (C40-L-04).
3. If absent: `RAISE … USING ERRCODE = '22023'`, message exactly `Unsupported PostgreSQL timezone identifier` (unchanged from C17).
4. Nothing is canonicalized, aliased, trimmed or substituted. The guard only reads `NEW.timezone`; it never assigns it.
5. **Catalog breadth (C40-L-03).** `pg_timezone_names` lists every loadable zone file in the server's timezone directory except dotfiles and leap-second variants. Membership can therefore include aliases (`Asia/Saigon`), legacy and special entries (`Factory`, `posixrules`, `EST5EDT`, `CET`) and, with system tzdata, `posix/…` or `right/…`-style entries if present. A direct authenticated API INSERT can store any member. The narrower V1 picker policy (contract §4.3: no `localtime`, `posixrules`, `Factory`, bare abbreviations or POSIX rule strings) is a **client** policy and is not enforced by this migration. This is consistent with contract §6 ("may include aliases, abbreviations, and special entries"). Enforcing the picker policy in the database would be a contract change and is not proposed.
6. Membership proves only that this PostgreSQL environment lists the string. It does not prove browser/ICU recognition or rule equivalence (contract §4.6; TZ-08/TZ-09 evidence).

### 3.2 UPDATE (including the DO UPDATE arm of an upsert, MERGE `WHEN MATCHED UPDATE`, and updates issued by referential actions)

1. Compare `pg_catalog.convert_to(NEW.timezone, 'UTF8') IS DISTINCT FROM pg_catalog.convert_to(OLD.timezone, 'UTF8')`. Under a UTF8 database this compares the stored bytes exactly (C40-I-01). `IS DISTINCT FROM` treats a NULL `NEW` as a change; `<>` must not be used. A UTF8 encoding precondition is mandatory (§8, PC-03).
2. If identical: return without consulting `pg_timezone_names`. Rows whose stored identifier has left the catalog stay editable in every other field.
3. If different: `RAISE … USING ERRCODE = 'PZ001'`, message exactly `Calendar event timezone is immutable` (§3.4).
4. The guard never restores `OLD.timezone` and continues. Rejection is explicit.

### 3.3 NULL, empty string and over-length values (C40-L-01)

Under the AFTER placement in §4, the guard runs only after NOT NULL and CHECK constraints have been evaluated for the row. Therefore:

| Input on INSERT | Expected first error | Picker? |
|---|---|---|
| `NULL` | `23502` (NOT NULL on `timezone`) | No |
| `''` | `23514` (`calendar_events_timezone_length`) | No |
| > 64 characters | `23514` (`calendar_events_timezone_length`) | No |
| non-member, 1–64 characters | `22023` / `Unsupported PostgreSQL timezone identifier` | Yes (contract F-09) |

The guard keeps a defensive branch: if `NEW.timezone IS NULL` it raises `23502` with message `Calendar event timezone is required`. This branch is unreachable while the NOT NULL constraint exists. Its purpose is that a NULL can never be classified as `22023` (picker) or `PZ001`.

This is a classification change from C17, where the BEFORE validator raised `22023` for NULL, `''` and over-length values before constraints ran. The write is still rejected in every case, so nothing is weakened. The client already rejects empty or unknown identifiers before any network request (contract §4.3). The change must be asserted (IM-02d…f). C42 found no contract conflict (C42 N-07).

**Test-plan clarification (C43, N-07).** The D03 test plan now states the direct-database classification explicitly (plan §5, "Direct-database error classification"): NULL → `23502`; `''` or more than 64 characters → `23514`; neither reaches the picker; the `22023` negative test for TZ-05/TZ-16 and IM-02a uses a non-member identifier of 1–64 characters; the future Adapter error mapping treats `23502`/`23514` as validation failures, never as picker triggers. The canonical contract is unchanged. Its TZ-05 wording ("Empty/unknown/rejected identifier; INSERT 22023") describes the client flow, in which empty values are rejected before any request (contract §4.3), and is not read as requiring `22023` for a direct-database `''`. No contract conflict is escalated.

### 3.4 Error contract (C40-M-01)

| Condition | SQLSTATE | Message (exact, ASCII, no interpolation) | Client interpretation |
|---|---|---|---|
| INSERT of a 1–64 character identifier absent from the target catalog | `22023` | `Unsupported PostgreSQL timezone identifier` | Stop; mandatory fallback picker; no substitution |
| UPDATE that changes timezone bytes | `PZ001` | `Calendar event timezone is immutable` | Invariant failure; never a picker retry |
| UPDATE that changes `id` or `user_id` (existing, unchanged) | `23514` | `Calendar row identity and owner are immutable` | Invariant failure |
| Defensive NULL branch (unreachable under NOT NULL) | `23502` | `Calendar event timezone is required` | Validation failure; never a picker retry |

**Design decision of this revision:** `PZ001` with message `Calendar event timezone is immutable` is adopted as the design value, replacing "candidate". Basis (C40 analysis E, static only): five characters from `[0-9A-Z]`, not a class code (`…000`), no PostgreSQL 17 class `PZ`, outside `P0…` (PostgREST maps non-`P0001` `P0…` to 500) and outside `PT…` (PostgREST custom-status convention). Residual risk: a future PostgreSQL release could claim class `PZ`; low. Per contract §13.2 the value becomes final only when an independent review accepts this design. It is not a Founder decision and none is claimed.

**SQLSTATE versus HTTP status.** SQLSTATE is the database error code. HTTP status is chosen by the API layer. In upstream PostgREST source (C40, not the deployed version), `22023`, `23514`, `23502` and `PZ001` all map to HTTP 400, so the client must distinguish them by the JSON `code` field and the exact `message`, never by HTTP status. **Supabase's deployed PostgREST/gateway behavior and supabase-js `error.code` exposure are NOT verified.** That is separate evidence (IM-07, R-07) requiring separate authorization.

### 3.5 Error precedence (C40-L-05)

For a single row, under the design in §4, the first error raised wins, in this order:

1. BEFORE ROW triggers in name order. Today only `calendar_events_set_version` → `23514` for an identity/owner change.
2. Row-level RLS `WITH CHECK` (`42501`) and constraints (NOT NULL `23502`, CHECK `23514`, unique `23505` on insert).
3. AFTER ROW events of the statement, fired at end of statement in event-queue order. For each row: internal FK check triggers (`RI_ConstraintTrigger_c_…`, which sort before lower-case names; `23503`, queued only when FK columns change or on insert) then `calendar_events_timezone_guard` (`22023` / `PZ001`).

So an UPDATE that changes both `user_id` and `timezone` returns `23514` (unchanged from C17). The precedence is PostgreSQL 17 documented/source behavior and must be asserted (IM-12e) rather than assumed.

**Multi-row statements (C43, N-05; corrects revision 2).** Steps 1–2 run row by row **while the statement executes**. Step 3 (every AFTER ROW event, including the guard) runs only **after the last row has been processed**, at statement end. Therefore, in one multi-row statement:

- Any BEFORE-trigger, RLS `WITH CHECK`, NOT NULL, CHECK or unique-index error on **any** row is raised before any guard event fires, even if a row processed earlier would have failed the guard. Example: a multi-row Guest-import INSERT where row 1 has a 1–64 character non-member timezone and row 2 violates `calendar_events_title_length` returns `23514`, not `22023`.
- Only when every row passes steps 1–2 are AFTER events fired. Then the first failing event in queue order (row order of processing; FK check before guard for the same row) determines the error (`23503`, `22023` or `PZ001`).
- In every case the whole statement aborts and no row persists (§4.3).

Consequence for the future Adapter design (not implemented here): `22023` can be masked by an earlier-raised error in a mixed-defect batch, so a batch failure that is not `22023` does not prove that every timezone is a member. The client must validate every row of a batch (Guest import, TZ-10/TZ-16) before the request and must not rely on the database to surface `22023` for a mixed batch. Asserted by IM-09c and IM-09d (§12).

## 4. Trigger architecture (C40-H-01, C40-H-02)

### 4.1 Chosen candidate

One guard function attached to one trigger:

- Trigger: `calendar_events_timezone_guard`, `AFTER INSERT OR UPDATE ON public.calendar_events FOR EACH ROW EXECUTE FUNCTION public.guard_sierra_calendar_event_timezone()`.
- No column list (`UPDATE OF …`), no `WHEN` clause, not a `CONSTRAINT TRIGGER`, not deferrable, no transition tables.
- Enable mode: conditional on decision D-C41-01 (§5.3). Until decided, the design is written for both `tgenabled = 'O'` and `tgenabled = 'A'`.
- `pg_trigger.tgtype` = 21 (ROW 1 + INSERT 4 + UPDATE 16; BEFORE bit 2 not set).
- The C17 validator trigger and function are removed in the same transaction (§7).
- `calendar_events_set_version` and `public.set_sierra_calendar_version()` are untouched.

The `00` name prefix of revision 1 is withdrawn. Ordering among BEFORE triggers no longer matters to correctness.

### 4.2 Why AFTER ROW sees the final row

For each row, the executor runs BEFORE ROW triggers in name order, each receiving the tuple returned by the previous one. It then applies RLS `WITH CHECK` and constraints to the resulting tuple, writes it, and queues one AFTER ROW event per AFTER trigger, referencing the tuple version just written. Ordinary (non-constraint) AFTER ROW events are fired when the statement that queued them finishes. The `NEW` record the guard receives is that stored tuple version, i.e. the value after all BEFORE triggers and constraint processing (contract §6 "final value after all applicable triggers"). For UPDATE, `OLD` is the tuple version the statement replaced.

### 4.3 Why raising in the guard leaves row and version unchanged

An error raised in an AFTER ROW trigger aborts the statement that queued the event. All tuple versions written by that statement, including the `version` and `updated_at` values computed by `set_version`, are discarded with the (sub)transaction. Through PostgREST each request runs in its own transaction, so the whole request is rolled back. If a caller wraps the statement in a PL/pgSQL `EXCEPTION` block, the implicit savepoint is rolled back, so the write still does not persist. A multi-row statement is atomic: one failing row aborts all rows (IM-08b, IM-09b). This is standard transaction semantics; it must still be demonstrated (IM-08).

### 4.4 How the guard distinguishes INSERT from UPDATE, including upsert

The guard branches on `TG_OP`.

- Plain INSERT, `COPY FROM`, MERGE `WHEN NOT MATCHED INSERT`: `TG_OP = 'INSERT'` → membership.
- Plain UPDATE / PATCH, MERGE `WHEN MATCHED UPDATE`, referential action `ON DELETE SET NULL (learning_plan_id)` (executed as an UPDATE of `calendar_events` when a learning plan is deleted): `TG_OP = 'UPDATE'` → byte comparison only.
- `INSERT … ON CONFLICT DO UPDATE` (PostgREST `Prefer: resolution=merge-duplicates`, supabase-js `.upsert()`): PostgreSQL fires BEFORE INSERT row triggers for every proposed row before conflict detection. For a row that conflicts, it then fires BEFORE UPDATE and AFTER UPDATE triggers for the existing row. **AFTER INSERT row triggers fire only for rows actually inserted.** The guard is not a BEFORE trigger, so it never sees the proposed INSERT row of a conflicting tuple. It runs its UPDATE branch on the conflict row and its INSERT branch only on genuinely new rows. This removes the false `22023` on the upsert path (C40-H-02).
- `ON CONFLICT DO NOTHING` and `DO UPDATE … WHERE false`: no AFTER event for the skipped row.
- The `set_version` BEFORE INSERT trigger still runs on proposed rows that later conflict. It sets `version`, `created_at` and `updated_at` on the proposed tuple, which is never stored. **Precision (C43, N-09):** those values *are* visible through `EXCLUDED.*` in `DO UPDATE SET` (PostgREST generates `SET col = EXCLUDED.col` for the supplied columns). They have **no persistent effect**, because BEFORE UPDATE `set_version` then recomputes `version`, `created_at` and `updated_at` on the conflict row, and `EXCLUDED.timezone` is the client's own value, which the guard's UPDATE branch compares byte-for-byte with the stored value. Revision 2's "no effect" is corrected to "no persistent effect".

The `ELSE` branch (any other `TG_OP`) raises `P0001` with message `Calendar timezone guard invoked for unexpected operation`. It is unreachable while the trigger events are exactly INSERT OR UPDATE.

### 4.5 Why not `UPDATE OF timezone`

A column-list UPDATE trigger fires only when the column appears in the statement's SET list. PostgreSQL documents that changes made to the row by BEFORE UPDATE triggers are not considered. A trigger (or a later schema addition) that changes `timezone` without the client's SET list naming it would then escape the guard. The guard must fire on every UPDATE event and decide by comparing bytes. The same applies to a `WHEN` clause: none is used, because the byte comparison belongs inside the function where its NULL semantics are fixed.

### 4.6 Remaining AFTER-trigger risk: nested and indirect writes

AFTER ROW alone does **not** prove an unconditional final-state invariant. The analysis:

1. **Nested write by another trigger.** Another trigger (BEFORE or AFTER, on this or another table) can execute a separate `UPDATE public.calendar_events …`, including after the guard has inspected the original event. That nested UPDATE is itself an UPDATE statement on `calendar_events`. It fires the table's row triggers again, including `calendar_events_timezone_guard`, at the end of the nested statement, with `OLD` = the version it replaces and `NEW` = the version it writes. A byte change raises `PZ001` and aborts the nested statement, and with it the outer statement unless the error is caught and the subtransaction rolled back, in which case the nested change does not persist either.
2. **Same-row update from a BEFORE trigger of the same command (precision corrected, C43, N-09).** If a BEFORE UPDATE trigger itself updates the row that the outer command is updating and then returns the modified tuple, the outer update finds the row already modified by a later command of the same transaction and raises SQLSTATE `27000` (triggered data change violation). This is **not unconditional**: if the BEFORE trigger returns NULL, PostgreSQL skips the outer update for that row without raising `27000` (PG17 `nodeModifyTable.c`, comment before the `27000` raise, as cited by C42). The invariant is unaffected in both cases, because the nested UPDATE is its own statement and fires the guard (item 1), so a timezone change in it raises `PZ001`. Rehearsal must confirm both variants (IM-10c, IM-10g).
3. **Induction (base corrected, C43, N-03).** Every committed row version created **after the forward migration commits** is created either by INSERT (membership-checked) or by an UPDATE whose guard event compared it with its immediate predecessor. The induction base therefore differs by row:
   - **Rows that exist at migration commit:** the base is the row's timezone value at migration commit, as captured by M0-final (E-14 digest, §9.1). It is **not** necessarily the value first inserted. Under C17 the BEFORE validator allowed an UPDATE to change `timezone` to any catalog member, so rows written between C17 application and the forward migration (including Development fixtures) may carry a value different from their original INSERT value. Their history before the migration commit is not provable by this design.
   - **Rows inserted after migration commit:** the base is the value first inserted (membership-checked at that INSERT).

   Hence, under the preconditions below, the committed final value of every row equals its value at migration commit (existing rows) or its first-inserted value (later rows). This is the **conditional final-row invariant (FRI)**.

**Preconditions of the FRI (all must hold; each is asserted in-migration or evidenced, §8–§9):**

| ID | Precondition | How it is secured |
|---|---|---|
| FRI-1 | The guard trigger exists with `tgtype = 21`, no `tgattr`, no `tgqual`, not a constraint trigger, enable state as decided (D-C41-01) | In-migration postcondition; manifest; IM-10a |
| FRI-2 | The write is executed in a session where the guard fires: `session_replication_role = 'origin'` (or any value if D-C41-01 chooses `ENABLE ALWAYS`), and the trigger is not disabled. **Extended (C43, N-01):** no role reachable by `anon`, `authenticated` or `service_role` can reach that state, either directly (own `SET` right on `session_replication_role`, membership or `SET ROLE` path to a role that has it, table ownership) **or indirectly** through a function they can EXECUTE, in any schema, that is `SECURITY DEFINER` (runs as an owner who can set the parameter, alter or disable triggers on `calendar_events`, or owns or can `SET ROLE` to the table owner) or whose `proconfig` sets `session_replication_role`. **Extended (C45, C44-H-01):** "can EXECUTE" is not the boundary. The same state must also be unreachable through every other invocation mechanism of §5.4.3: a trigger on **any** table on which such a role (or a platform service acting for it) holds `INSERT`, `UPDATE`, `DELETE` or `TRUNCATE`, an event trigger fired by DDL it can run, a scheduled job, a nested call from any reachable function, RI actions, or implicit invocation from defaults, constraints, policies, views or index expressions. A function is never classified outside the API boundary solely because API roles lack direct EXECUTE on it | E-10 roles/parameter ACL; **E-17** inventory and the **§5.4.7 reachability matrix** (every row classified, none UNKNOWN or BYPASS-PATH); **PC-17** digest D-17 (§8.3); governance for roles that can change either |
| FRI-3 | `calendar_events` is an ordinary table (`relkind = 'r'`), not partitioned, with no inheritance parent or children | In-migration precondition PC-05/06; manifest |
| FRI-4 | No rewrite rules on `calendar_events` | In-migration precondition PC-07; manifest |
| FRI-5 | The non-internal trigger set is exactly {`calendar_events_set_version`, `calendar_events_timezone_guard`}; internal triggers are exactly the FK triggers of the expected constraints. **Extended (C43, N-02):** this must hold **continuously after application**, not only at apply time. `CREATE TRIGGER` needs only the table `TRIGGER` privilege plus EXECUTE on a trigger function (and `CREATE` on some schema to write one), not ownership. Every role that holds `TRIGGER` on `calendar_events` directly, through `PUBLIC`, through role membership or through a `SET ROLE` path can therefore add a BEFORE trigger that rewrites `timezone` on INSERT (breaking verbatim storage, contract §2.1, §4.7) without any DDL review. The FRI holds only if no such role exists outside the governance set, or, if one does (for example `service_role` by default privileges) and the Founder decides not to revoke (D-C43-01, §5.5), only under the periodic trigger-set review in §9.4 | In-migration pre/postcondition PC-08/PC-P03; **E-18** privilege matrix (§5.5); periodic manifest M-P and post-restore manifest M-R (§9.4); IM-10a, IM-10i |
| FRI-6 | No trigger function on `calendar_events` is `SECURITY DEFINER` (so no trigger can run a nested write with elevated rights to change `session_replication_role` or trigger state). **Extended (C43, N-01):** this precondition alone is insufficient. It is necessary but does not cover a `SECURITY DEFINER` function **in any schema**, not attached to `calendar_events`, that an API role can EXECUTE (for example a PostgREST-exposed RPC, or a function in a platform or extension schema called through such an RPC, a trigger on another table, a scheduled job or an event trigger) and that writes `calendar_events` under an owner context where the guard does not fire or can be disabled. Such functions are **not presumed harmless** merely because they are not trigger functions of `calendar_events`. Every one found by E-17 must be shown, by body review and owner analysis, not to provide that path, or be routed to a Founder decision. **Extended (C45, C44-H-01):** a `SECURITY DEFINER` **trigger function attached to another table** is reachable by every role that can fire that trigger, whether or not it holds EXECUTE; it is assessed through the reachability matrix like any directly callable function | PC-09/10; PC-17 (digest D-17 of the E-17 datasets equals M0-draft, M0-final and the in-transaction recomputation; reachability matrix complete; §8.1, §8.3); manifest; §5.4 |
| FRI-7 | The column is changed only by DML. Owner DDL that rewrites column values without row triggers (`ALTER TABLE … ALTER COLUMN timezone TYPE … USING …`, `ALTER TABLE … DISABLE TRIGGER`, `DROP TRIGGER`) is excluded | Governance (§5.2); any such DDL requires a separately reviewed migration |

**Prevention / detection / exclusion summary.**
- Prevented by the database: nested DML writes that fire the guard (FRI-1…FRI-6 hold).
- Detected: drift of the trigger set, functions, enable state or table shape is detected by the in-migration preconditions (at apply time) and by the before/after and periodic manifest comparison (§9). The manifest's row digest detects silent changes between snapshots but does not prevent them.
- Excluded (governance only): sessions in replica mode under ordinary `ENABLE`, disabled triggers, owner DDL, superuser sessions, data-only restore with `--disable-triggers` (which also re-enables triggers in origin mode, §5.6), full schema-and-data restores (rows are loaded before triggers exist, §5.6), physical-level operations. See §5.
- Not yet classified (evidence pending, C43; extended C45, C44-H-01): any `SECURITY DEFINER` / `proconfig` path from an API role, **whether by direct EXECUTE or by trigger-mediated, event-trigger, scheduled-job, nested, RI, platform-service or implicit invocation** (§5.4, E-17, reachability matrix §5.4.7), and any non-governance holder of the table `TRIGGER` privilege (§5.5, E-18). Until E-17 and E-18 are collected and every matrix row is classified, these paths are **UNKNOWN**, not excluded and not prevented, and PC-17/PC-18 cannot pass (§8.1).

**Limitation stated, not hidden:** the database guarantees contract §6's UPDATE rejection only for writes that run with the guard firing. It cannot guarantee it against a role that can disable, drop or bypass the trigger. §5 and decision D-C41-02 handle that boundary explicitly.

### 4.7 Verbatim storage on INSERT

The guard validates the stored value. It cannot see what the client sent if a BEFORE trigger rewrote it. Contract §2.1 ("accepted identifier stored verbatim") therefore also depends on FRI-5: the only BEFORE trigger is `set_version`, which does not touch `timezone` (C40-I-04). IM-01a reads back the stored bytes to prove it.

### 4.8 Alternatives considered

- **BEFORE guard named to sort last, plus exact trigger-set precondition:** satisfies final-row only for BEFORE-trigger rewrites and still runs membership on the proposed INSERT row of an upsert (C40-H-02). Rejected.
- **Keep C17 trigger and `CREATE OR REPLACE` its function:** avoids `DROP TRIGGER` but keeps BEFORE placement (H-01, H-02 remain). Rejected.
- **Forbid upsert in the contract and Adapter:** would change the contract; unnecessary with AFTER placement. Not proposed.

### 4.9 Function specification (C40-M-04)

| Attribute | Value |
|---|---|
| Name / signature | `public.guard_sierra_calendar_event_timezone()` returns `trigger`, no arguments |
| Language | `plpgsql` |
| Security | `SECURITY INVOKER` (stated explicitly, although it is the default) |
| Volatility | `VOLATILE` (default; stated explicitly) |
| Configuration | `SET search_path = ''` (`proconfig = {search_path=""}`) |
| Object references | Fully schema-qualified: `pg_catalog.pg_timezone_names`, `pg_catalog.convert_to`, `pg_catalog."C"` |
| Owner | Must equal the owner of the existing C17 trigger functions as observed in the M0 manifest (expected to be the migration role); asserted in-migration (PC-11) |
| ACL after migration | Exactly owner-only `EXECUTE`: `proacl = {<owner>=X/<owner>}` |
| Explicit revokes | `REVOKE ALL ON FUNCTION public.guard_sierra_calendar_event_timezone() FROM PUBLIC, anon, authenticated, service_role;` |
| `service_role` treatment | Revoked. A trigger function needs no caller EXECUTE privilege to fire (C17 already revoked EXECUTE from `authenticated` and its triggers fire for `authenticated`). This deliberately goes beyond C17, which did not revoke from `service_role`; the existing functions' ACLs are not changed by this migration |
| Default privileges | Supabase projects may carry `ALTER DEFAULT PRIVILEGES` grants on new functions in `public`. Not assumed either way: `pg_default_acl` must be captured in M0, and the postcondition asserts the final `proacl` regardless of defaults |

Illustrative body (design listing only, not a migration):

```sql
-- DESIGN LISTING — NOT A MIGRATION — NOT EXECUTED
begin
  if tg_op = 'INSERT' then
    if new.timezone is null then
      raise exception 'Calendar event timezone is required'
        using errcode = '23502';
    end if;
    if not exists (
      select 1
      from pg_catalog.pg_timezone_names tz
      where tz.name = new.timezone collate pg_catalog."C"
    ) then
      raise exception 'Unsupported PostgreSQL timezone identifier'
        using errcode = '22023';
    end if;
  elsif tg_op = 'UPDATE' then
    if pg_catalog.convert_to(new.timezone, 'UTF8')
       is distinct from pg_catalog.convert_to(old.timezone, 'UTF8') then
      raise exception 'Calendar event timezone is immutable'
        using errcode = 'PZ001';
    end if;
  else
    raise exception 'Calendar timezone guard invoked for unexpected operation'
      using errcode = 'P0001';
  end if;
  return null; -- return value of an AFTER ROW trigger is ignored
end;
```

`D-C41-01` option C (§5.3) would add a replica-mode condition to the INSERT branch; it is not included unless chosen.

### 4.10 Performance (C40-L-02)

PostgreSQL 17 enumerates the timezone directory and loads each zone file on every `pg_timezone_names` scan, then filters. Each inserted row therefore pays a cost proportional to the catalog size. UPDATEs no longer pay it (C17 did). AFTER ROW events are held in the after-trigger queue in memory until statement end, which matters only for very large statements. Both must be measured in the isolated instance (RH-03) using Guest-import-sized batches, before application is authorized. Replacing the lookup with `AT TIME ZONE` / `set_config('TimeZone', …)` probes is not permitted: they accept POSIX rule strings and are not exact membership.

## 5. Enforcement boundary (C40-H-03)

### 5.1 PostgreSQL facts the boundary depends on

Documented PostgreSQL 17 semantics or PostgreSQL 17 source as cited by C40/C42; none runtime-verified for this project.

- Trigger enable states (`pg_trigger.tgenabled`): `O` (ordinary `ENABLE`, fires when `session_replication_role` is `origin` or `local`), `R` (`ENABLE REPLICA`, fires only in `replica`), `A` (`ENABLE ALWAYS`, fires in every mode), `D` (disabled). Internal RI triggers are `O`, so replica mode also suspends FK checks.
- `session_replication_role` has `superuser` context. On PostgreSQL 15+ a superuser can `GRANT SET ON PARAMETER session_replication_role` to other roles (`pg_parameter_acl`). Supabase may grant it to platform roles; this is unknown for this project.
- **SECURITY DEFINER and `proconfig` (C43, N-01).** A `SECURITY DEFINER` function runs with its owner's privileges. Before applying the function's `proconfig` settings PostgreSQL switches the effective user to the owner (PG17 `fmgr_security_definer`, as cited by C42), so a `proconfig` entry `session_replication_role=replica` succeeds if the **owner** may set that parameter, whoever calls the function. Inside the body, the owner's rights also govern `SET session_replication_role`, `ALTER TABLE … DISABLE TRIGGER` and DML. A caller needs only EXECUTE on the function, which may come from `PUBLIC`, from a direct grant or from role membership.
- **Invocation without EXECUTE (C45, C44-H-01).** EXECUTE is checked when a function is called by name in SQL. It is **not** checked against the session's role when a function runs as a trigger function (PostgreSQL checks EXECUTE on the trigger function only for the role running `CREATE TRIGGER`), as an event-trigger function, or as an internal RI action. Consequences: (i) a role with `INSERT`, `UPDATE`, `DELETE` or `TRUNCATE` on a table fires every enabled trigger of matching event and timing on it, and a `SECURITY DEFINER` trigger function then runs with its owner's rights; (ii) a role able to run DDL fires event triggers for matching tags, and an event-trigger function that is `SECURITY DEFINER` runs as its owner (otherwise as the DDL-issuing role); (iii) referential actions (`ON DELETE CASCADE` / `SET NULL`) and RI checks run their internal queries as the owner of the relation concerned (PG17 `ri_triggers.c`, `SetUserIdAndSecContext` in `ri_PlanCheck` and `ri_PerformCheck`; source reading, not runtime-verified; the key comparison `ri_KeysEqual` runs before that switch, as the current user (C50)), and row triggers fired by those queries run in that context; (iv) a scheduled job (for example `pg_cron`) runs its command as the job's stored user name, independent of who scheduled it later; (v) a `SECURITY INVOKER` function called from a `SECURITY DEFINER` function runs as the definer's owner (nested call inherits the effective user); (vi) functions referenced from column defaults, `CHECK` constraints, generated columns, index expressions, RLS policy expressions and view or rule bodies run whenever the owning statement evaluates them, without a separate call by the caller. **(vi) corrected C50 (C49-H-03):** relation permission checks and function execution are separate. In a view without `security_invoker`, the underlying relations are checked as the view owner, but a `SECURITY INVOKER` function in the view runs as the **current user of the query** and a `SECURITY DEFINER` function runs as its **own owner**; `security_invoker` does not change this. During maintenance (`ANALYZE`, `VACUUM`, index build, `REINDEX`, `CLUSTER`, materialized-view refresh) PostgreSQL evaluates such expressions and callbacks as the **owner of the table or materialized view**, not as the statement user. §5.4.9 defines both frames and is normative. Direct EXECUTE reachability is therefore only one of several mechanisms (§5.4.3).
- **Role membership options (C45, C44-H-01/H-03).** On PostgreSQL 16+ each `pg_auth_members` grant carries `admin_option`, `inherit_option` and `set_option`. A member with `INHERIT TRUE` uses the granted role's privileges automatically (`has_*_privilege` reports them); a member with `SET TRUE` but `INHERIT FALSE` holds them only after `SET ROLE` (a "SET-only path"; `pg_has_role(…, 'SET')` true, `'USAGE'` false); `ADMIN` lets the member grant the role to others. Effective privileges must therefore be evaluated over the membership graph with all three options, not over direct grants alone.
- **Table `TRIGGER` privilege (C43, N-02).** `CREATE TRIGGER` requires the `TRIGGER` privilege on the table and EXECUTE on the trigger function; it does not require ownership. `ALTER TABLE … ENABLE/DISABLE TRIGGER`, `DROP TRIGGER` and `ALTER COLUMN … TYPE … USING` require ownership (or superuser).
- **`ENABLE TRIGGER ALL` resets to origin (C43, N-04).** `ALTER TABLE … ENABLE TRIGGER ALL` (and `ENABLE TRIGGER <name>`) sets the trigger to `tgenabled = 'O'` (PG17 `tablecmds.c`, as cited by C42), whatever its previous mode. An `ENABLE ALWAYS` trigger is therefore **silently downgraded** to ordinary mode by any later `ENABLE TRIGGER ALL`.
- **Dump/restore ordering (C43, N-04; wording corrected C45, C44-L-01).** `pg_dump` divides a dump into pre-data, data and post-data sections. Per the PostgreSQL 17 `pg_dump --section` documentation, post-data holds "definitions of indexes, triggers, rules, and constraints other than validated check constraints"; pre-data holds all other definitions. So in a full schema-and-data restore the table is created in pre-data **with** its column `NOT NULL` constraints and validated `CHECK` constraints (here `calendar_events_timezone_length`), the rows are then loaded in the data section, and only afterwards does post-data create indexes (including those backing primary-key and unique constraints), primary-key, unique, exclusion and foreign-key constraints, `NOT VALID` check constraints, rules and **triggers**. No row trigger fires on rows restored that way, whatever the enable mode; table-level `NOT NULL`/validated `CHECK` constraints do apply to the loaded rows. Which section holds other object kinds (for example RLS policies) is not relied on by this design.
- **Data-only restore (C43, N-04).** A data-only load into an existing schema (`pg_restore --data-only`, a `pg_dump --data-only` script, `COPY`, `psql` data scripts) fires every enabled trigger that the session's `session_replication_role` allows. `pg_restore --data-only --disable-triggers` emits `ALTER TABLE … DISABLE TRIGGER ALL` before each table's data and `ALTER TABLE … ENABLE TRIGGER ALL` after it (PG17 `pg_backup_archiver.c`, as cited by C42). PostgreSQL documents that these commands must currently be run as superuser.
- Logical replication apply workers run with `session_replication_role = replica`: only `R` and `A` triggers fire on the subscriber.
- `BYPASSRLS` (held by Supabase `service_role`) bypasses RLS policies, not triggers.

### 5.2 Boundary table

| Actor / path | Can write `calendar_events`? | Guard fires? | What enforces the timezone invariant | Evidence required (pre-application, read-only) |
|---|---|---|---|---|
| `anon` | No (table privileges revoked by C17), unless through a SECURITY DEFINER path (row below) | n/a | Table privileges | `relacl`; effective privileges (E-18); E-17 |
| `authenticated` (PostgREST / supabase-js) | Yes, under RLS | Yes, provided it cannot set `session_replication_role`, is not owner and cannot reach a SECURITY DEFINER path (row below) | **Database (guard)** | E-10; E-17; E-18 |
| `service_role` | Live table privileges unknown (C17 neither grants nor revokes; Supabase default privileges commonly grant `ALL` on new `public` tables, unverified here); bypasses RLS | Yes, under the same conditions | **Database (guard)** for its DML, if evidence confirms it cannot set replica mode, own/alter the table or reach a SECURITY DEFINER path. Its possible `TRIGGER` privilege is a separate trigger-set risk (row below) | E-10; E-17; E-18 (all seven privileges, memberships, default privileges) |
| Any role holding `TRIGGER` on the table, directly, via `PUBLIC`, membership or `SET ROLE` (C43, N-02) | Can add a trigger, which can rewrite `timezone` on INSERT before the guard sees it | The guard still fires and validates the final value; UPDATE changes are still rejected. Verbatim storage (§4.7) and FRI-5 are broken | **Not enforced by the guard.** Detected by the trigger-set manifest (§9.4); prevented only by revoking `TRIGGER` (Founder decision D-C43-01, §5.5) | E-18 |
| SECURITY DEFINER function in any schema, **reachable** by `anon`, `authenticated` or `service_role` by any mechanism of §5.4.3: direct EXECUTE / RPC, trigger on another table on which they hold DML or `TRUNCATE`, event trigger, scheduled job, nested call, RI action, implicit expression invocation (C43, N-01; extended C45, C44-H-01) | Depends on the owner and body | Depends: no if it runs in replica mode under `O`, or disables the trigger | **UNKNOWN until E-17 and the §5.4.7 reachability matrix.** Lack of direct EXECUTE does not classify it outside the boundary. If such a function can write `calendar_events` with the guard bypassed, it is an ordinary-role bypass that contract §6 forbids; it falls on the database side of the D-C41-02 reading and must be closed or routed to a Founder decision | E-17 (§5.4) |
| Function whose `proconfig` sets `session_replication_role` (C43, N-01) | As above | No under `O`; yes under `A` | As above | E-17 |
| Platform service acting for an API caller (C45, C44-H-01): for example the Auth service inserting into `auth.users` on an anonymous sign-up, which fires `on_auth_user_username_profile` → `public.set_auth_username_profile()` (SECURITY DEFINER) | Only through the functions such writes reach | Depends on the reached function | **UNKNOWN until E-17** (matrix rows with mechanism M-PS); the service's database role is part of the role set *R* (§8.3.1) and is listed in `PS17` (§8.3.2) | E-17; platform documentation recorded as documentation only |
| Table owner (expected `postgres` on Supabase; unverified) | Yes | Yes for ordinary DML; but owner can `DISABLE TRIGGER`, `DROP TRIGGER`, rewrite the column by DDL | **Governance**: owner-path changes are privileged maintenance under contract §6 and require an explicit owner-approved, separately reviewed design | `relowner`; who can `SET ROLE` to the owner (E-18) |
| Superuser (platform, e.g. `supabase_admin`) | Yes | Can be bypassed at will | **Governance / platform operator controls** | `rolsuper` list |
| `session_replication_role = replica` session | Yes, if role may set it | `O`: **no**; `A`: yes | `O`: governance; `A`: database (except against owner/superuser, who can change `tgenabled`) | `pg_parameter_acl`; `pg_db_role_setting` for role/database defaults |
| Disabled trigger (`tgenabled = 'D'`) | Yes | No | Governance; detected by manifest | `tgenabled` in every manifest |
| Logical replication into this table | Only if a subscription targets it | `O`: no; `A`: yes (apply runs in replica mode) | `O`: governance; `A`: database, with INSERT membership applied to replicated rows against the subscriber catalog (§5.3, §5.6) | E-12; E-19 |
| Full schema-and-data restore (`pg_dump` → `pg_restore`, or plain script, into an empty database) (C43, N-04) | Yes | **No** for restored rows: triggers are created after the data is loaded (post-data). `set_version` does not run either | Byte preservation of the dump; governance | E-19; RH-08 |
| Data-only restore into an existing schema, triggers enabled (C43, N-04) | Yes | `O`: yes in origin mode, no in replica mode; `A`: yes in either mode | Guard rejects drifted identifiers with `22023`. **`set_version` also runs and resets `version` to 1 and `created_at`/`updated_at` to restore time**, so the load is never byte-preserving (§5.6) | E-19; RH-09 |
| Data-only restore with `--disable-triggers` (superuser) (C43, N-04) | Yes | No (disabled during load) | Governance. Afterwards `ENABLE TRIGGER ALL` sets the guard to `O` even if it was `A` (§5.6) | `tgenabled` re-verification (M-R, §9.4); RH-06 |
| Supabase Dashboard logical-backup restore via `psql` as `postgres` (public documentation; not project evidence) (C43, N-04) | Yes | Documented as "all triggers will run during the restoration process"; whether the guard fires on `calendar_events` rows depends on whether the trigger already exists and is enabled when those rows are loaded (§5.6, TQ-01) | Not byte-preserving if `set_version` runs; guard may reject drifted rows | E-19; project-specific verification required |
| Supabase platform daily physical backup / PITR (public documentation; not project evidence) | Byte-preserving, no row triggers | n/a | Byte preservation; governance | E-19 (backup type for this project) |
| Physical backup / PITR / `pg_upgrade` (generic) | Byte-preserving, no row triggers | n/a | Byte preservation; governance | Platform |
| Privileged maintenance / repair / migrations | Yes | Depends on method | **Governance**: contract §6 requires explicit owner-approved design | Change log; manifest |

**Statement of the boundary.** The guard enforces timezone immutability and INSERT membership at the database for `authenticated` and (subject to evidence) `service_role` writes executed with the guard enabled and firing. It does **not** protect against the table owner or a superuser, who can disable, drop or bypass it, against any role able to switch to replica mode while the trigger is ordinarily enabled, or against any role able to add a trigger that rewrites `timezone` before the guard. Those paths are governance-enforced. Whether any SECURITY DEFINER function or any `TRIGGER` holder gives an ordinary application role such a path is **unknown** until E-17 and E-18 are collected (§5.4, §5.5). No document may claim the trigger protects against these paths.

Whether this boundary satisfies contract §6 sentence 1 ("The database MUST reject an UPDATE that changes … including direct authenticated API writes") read together with sentence 4 (privileged paths "MUST NOT change the timezone unless separately authorized") is an interpretation the Founder must confirm (D-C41-02). The design's reading: the first sentence binds authenticated API writes and ordinary application roles, which the guard enforces; the privileged-path sentence is a governance requirement, which no trigger can enforce against owner or superuser. If E-17 shows that an ordinary application role can reach a replica-capable or trigger-altering owner context through an RPC, that route is on the database side of this reading and must be closed (or explicitly accepted by the Founder); the reading alone cannot cover it (C42 §7). If the Founder does not accept this reading, a contract amendment or additional platform controls are required. Neither is proposed silently.

### 5.3 `ENABLE` versus `ENABLE ALWAYS` (decision D-C41-01, OPEN)

| Aspect | A: ordinary `ENABLE` (`tgenabled = 'O'`) | B: `ENABLE ALWAYS` (`'A'`) | C: `ENABLE ALWAYS` + INSERT membership skipped when `session_replication_role = 'replica'` |
|---|---|---|---|
| Replica-mode UPDATE that changes timezone | Not rejected (governance) | Rejected `PZ001` | Rejected `PZ001` |
| Logical replication apply of an INSERT whose identifier is absent from the subscriber catalog | Accepted (trigger silent) | **Rejected `22023`**: subscription apply stalls | Accepted; immutability still enforced on UPDATE |
| Full schema-and-data restore (C43, N-04) | Guard does not fire (rows loaded before triggers are created) | Same: does not fire for restored rows. The dump's post-data must also restore `'A'`; whether it does must be verified (RH-08, TQ-04) | Same as B |
| Data-only restore into existing schema, triggers enabled, origin mode (C43, N-04) | Fires: drifted rows rejected `22023`; `set_version` resets `version`/`created_at`/`updated_at` | Same | Same (origin mode, so membership applies) |
| Data-only restore in replica mode (C43, N-04) | Guard and `set_version` silent; rows loaded byte-preserving | Guard fires: drifted rows rejected `22023`; `set_version` silent | Guard fires for UPDATE only; INSERT membership skipped; rows loaded byte-preserving |
| `pg_restore --data-only --disable-triggers` (C43, N-04) | Guard silent during load; `ENABLE TRIGGER ALL` afterwards leaves `'O'` (no change) | Guard silent during load; **`ENABLE TRIGGER ALL` afterwards silently downgrades the guard to `'O'`** | Same downgrade as B |
| Durability of the chosen mode (C43, N-04) | `'O'` is the default and is what any `ENABLE` produces | `'A'` is lost by any later `ENABLE TRIGGER ALL` / `ENABLE TRIGGER <name>` (restore tooling, maintenance scripts). Requires post-restore and periodic `tgenabled` verification (M-R, M-P, §9.4) | Same as B |
| Historical rows whose identifier left the catalog | Unaffected | Re-insertion by replication or replica-mode data-only restore fails (C40-L-06 amplified) | Unaffected |
| Behavior consistency with `set_version` (`'O'`) | Same mode | Guard fires while `set_version` does not in replica mode (replicated `version` values pass through; guard still checks bytes) | Same as B |
| Owner / superuser | Can bypass | Can still `ALTER TABLE … ENABLE/DISABLE TRIGGER`; bypass remains | Same as B |
| SECURITY DEFINER / `TRIGGER`-privilege paths (C43, N-01, N-02) | Replica-mode RPC path bypasses the guard | A replica-mode `proconfig` path no longer bypasses UPDATE rejection, but an owner-context function can still disable or drop the trigger, and a `TRIGGER` holder can still add a rewriting BEFORE trigger. **B does not resolve these paths** | Same as B; in addition the INSERT exemption depends on a session setting controlled by the same privileged actors |
| Contract fit | Relies on D-C41-02 governance reading for replica paths | Closer to "all paths" for UPDATE; INSERT membership applied to privileged replication/restore paths | Weakens INSERT membership on replica paths; contract §6 privileged-path clause requires an owner-approved design for that |
| Extra statement in migration | none | `ALTER TABLE public.calendar_events ENABLE ALWAYS TRIGGER calendar_events_timezone_guard;` | as B + function change |

**Technical Lead analysis (not a decision; revised C43).** `ENABLE ALWAYS` changes behavior only for sessions in replica mode. It does not protect against the owner or a superuser, against a disabled or dropped trigger, against an additional trigger created by a `TRIGGER` holder, or against restore tooling that ends with `ENABLE TRIGGER ALL`. Choosing B or C therefore **does not resolve all privileged-path risks**; it narrows one of them and adds a durability obligation (post-restore and periodic `tgenabled` checks) and a restore/replication failure mode for drifted rows. If pre-application evidence (E-10, E-12, E-17, E-18, E-19) shows that no ordinary application role can set replica mode directly or through a SECURITY DEFINER / `proconfig` path, and no subscription targets `calendar_events`, then replica mode is reachable only by owner/superuser-class roles, which can change `tgenabled` anyway, and option A loses nothing that B would actually enforce. If the evidence shows an application-reachable replica path, option A leaves an ordinary-role bypass that contract §6 forbids, and that path must be closed (revoke the grant or fix the function) or B/C chosen, with the limits above stated.

**Status: OPEN.** The migration cannot be drafted until the Founder/Technical Lead records D-C41-01. **Evidence prerequisites (C43, N-10):** D-C41-01 may be recorded only after E-07, E-10, E-12, E-17, E-18 and E-19 have been collected under separate Founder authorization and assessed against §5.3–§5.6, unless the Founder explicitly waives a named item in writing. This document does not make or waive that decision. The design remains conditional on it: postcondition PC-P03 and manifest expectations take `tgenabled ∈ {'O','A'}` as decided.

### 5.4 SECURITY DEFINER, `proconfig` and indirect reachability (C43, N-01; rewritten C45, C44-H-01, C44-M-01)

#### 5.4.1 Question to answer with evidence

Can `anon`, `authenticated` or `service_role`, directly, through any role they can use, or through a platform service that acts on their request, cause any function to run that writes `public.calendar_events` (directly or through anything it calls) under conditions in which the guard does not fire, or that can change those conditions (a **protected operation**, §5.4.5)?

#### 5.4.2 Why direct EXECUTE is not the boundary (C45, C44-H-01)

Revision 3's classification (a) treated a function that no API role can EXECUTE as "outside the API boundary". That is withdrawn. PostgreSQL does not check the session role's EXECUTE privilege when a function runs as a trigger, event-trigger or RI function (§5.1). An API role that holds `INSERT`, `UPDATE`, `DELETE` or `TRUNCATE` on **another** table can therefore fire a `SECURITY DEFINER` trigger function on that table, which runs with its owner's rights, without ever holding EXECUTE on it. The repository already contains one such function: `public.set_auth_username_profile()` has EXECUTE revoked from `anon` and `authenticated`, yet is fired by any insert into `auth.users` (§2, RM-03). **Rule: no function is classified outside the API boundary because API roles lack direct EXECUTE. Every function is classified only through the reachability procedure below, across every mechanism.**

#### 5.4.3 Invocation mechanisms (each analysed separately)

| Code | Mechanism | Entry point | Privilege the invoker needs | Effective execution user |
|---|---|---|---|---|
| M-DX | Direct EXECUTE (SQL call, PostgREST `/rpc/<name>` for exposed schemas, `pgrst.db_pre_request` function) | Function | EXECUTE on the function (direct, `PUBLIC`, inherited membership, or after `SET ROLE` on a SET-only path) plus `USAGE` on its schema | Caller, or owner if `SECURITY DEFINER` |
| M-TR | Trigger-mediated (row or statement trigger, `BEFORE`/`AFTER`/`INSTEAD OF`, on any table or view in any schema) | DML or `TRUNCATE` on the triggering relation | Table-level `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE`, or column-level `INSERT`/`UPDATE` sufficient for the statement, on the triggering relation; **no EXECUTE on the trigger function** | Statement's current user, or the trigger function's owner if `SECURITY DEFINER` |
| M-ET | Event trigger | DDL whose command tag matches `evttags` (or all tags) | Ability to run that DDL (for example `CREATE` on a schema, ownership); **no EXECUTE on the function** | DDL-issuing user, or owner if `SECURITY DEFINER` |
| M-SJ | Scheduled job (`pg_cron`, if installed) | Time-based | None at run time; the job was created by a role allowed to schedule it | The job's stored `username` |
| M-NC | Nested call (from a string body, an SQL-standard body `prosqlbody`, or an operator, transform, support function or other callback of §8.3.9 selected by either; C47, C46-H-01; C50, C49-H-01) | Any function reached by another mechanism | Inherited from the caller's effective user | Effective user of the calling frame, or the callee's owner if `SECURITY DEFINER` |
| M-RI | Referential action / RI check | DML on a referenced or referencing table | DML on that table | Owner of the relation the RI query touches (§5.1); current user for the key comparison before the query (§5.4.9 IC-RI; C50) |
| M-IM | Implicit expression invocation, for every source of register `ES17` (§8.3.10): column and domain default, generated column, table and domain `CHECK`, index expression and predicate, partition-key expression, RLS policy expression, trigger `WHEN`, view/rule body; **function argument default expression `proargdefaults`** (C47, C46-H-01; source list completed C50, C49-M-02) | DML or `SELECT` that evaluates the expression; for an argument default, any call of the function that omits that argument (SQL, nested call, PostgREST RPC) | Privilege on the statement's target relation; for an argument default, whatever the call itself needs | **(Corrected C50, C49-H-03.)** The statement's **current user** for a `SECURITY INVOKER` function, and the function's own owner for a `SECURITY DEFINER` function. This also holds inside a view, whether or not the view has `security_invoker`; the view owner matters only for relation permission checks (§5.4.9). For an argument default, the **calling frame's** effective user: the planner inserts the default expressions into the caller's argument list (PostgreSQL 17 `add_function_defaults`), so they are evaluated before the callee runs and never under the callee's `SECURITY DEFINER` owner |
| M-MT | (C50, C49-H-03.) Maintenance evaluation: `ANALYZE`, `VACUUM`, `CLUSTER`, index build, `REINDEX`, BRIN summarization, `REFRESH MATERIALIZED VIEW`, including autovacuum | Index expressions and predicates, extended-statistics expressions, `typanalyze` and comparison callbacks, materialized-view queries | **None**: autovacuum starts it without a user. Any role that can write the table can cause it | **Owner of the table or materialized view** (§5.4.9), or the function's owner if `SECURITY DEFINER` |
| M-LR | (C50, C49-M-02, C49-H-03.) Logical replication: apply and initial copy (column defaults, constraints, `ENABLE REPLICA`/`ALWAYS` triggers) and publication row filters | Subscription or publication that includes the relation | None at run time; the subscription or publication was created by a privileged role | Table owner, or subscription owner with `run_as_owner`; replication user for row filters (§5.4.9 EF-REPL) |
| M-PS | Platform service acting for an API caller (for example Auth, Storage, Realtime) | Platform HTTP API | Whatever the platform API allows the caller | The service's database role (for example `supabase_auth_admin`) |
| M-PO | Privileged owner, superuser or `service_role` execution | Any of the above, run by a privileged role | Role attributes and ownership | That role |

M-PO is listed so that rows reached by `service_role` (an API role) are analysed like `anon`/`authenticated` rows, and owner/superuser rows are recorded as governance (§5.2), not omitted.

#### 5.4.4 Inventory datasets (evidence E-17, §9.2)

Collected read-only, all schemas including platform and extension schemas, which are **not** assumed harmless because they are vendor-managed. Each dataset is a canonical dataset of digest D-17 (§8.3) and is identified below by its E-17 sub-item.

| # | Required content | E-17 sub-item |
|---|---|---|
| 1 | Every trigger attachment in every schema (row, statement, `INSTEAD OF`; internal triggers flagged) | E-17b |
| 2 | For each: triggering relation schema, name and `relkind` | E-17b |
| 3 | Trigger name, timing (`BEFORE`/`AFTER`/`INSTEAD OF`), level (row/statement), events (`INSERT`/`UPDATE`/`UPDATE OF <columns>`/`DELETE`/`TRUNCATE`), `WHEN` qualifier digest, `tgenabled` | E-17b |
| 4 | Trigger function identity (schema, name, identity arguments) | E-17b → E-17a |
| 5 | Function owner, owner attributes, `prosecdef` | E-17a |
| 6 | Function `proconfig`, `proacl` (exploded), language, and the complete function-definition binding of `F17` (§8.3.2; C47, C46-H-01): `sha256(prosrc)`, `sha256(probin)` for C functions, the SQL-standard body `prosqlbody` and the argument defaults `proargdefaults` (each as raw stored node-tree digest and deparsed digest), the other execution-relevant `pg_proc` columns, and the per-function definition digest `fdef_sha256` | E-17a |
| 7 | Roles with `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE` on each triggering relation (effective, for every role in *R*) | E-17c |
| 8 | Column-level `INSERT`/`UPDATE` privileges on triggering relations where table-level is absent, and per-column privileges for `UPDATE OF` triggers | E-17c |
| 9 | Trigger → function → owner → nested function call paths: catalog-derived edges from `PD17`, `IM17` `DEP` rows and `CB17`, reconciled **in both directions** with the references found in string bodies (`prosrc`), SQL-standard bodies (`pg_get_function_sqlbody`) and argument default expressions (`pg_get_function_arguments`) (§5.4.6 step 6); dynamic SQL flagged (C47, C46-H-01; C50, C49-H-01) | E-17f |
| 10 | Whether a reachable path can perform a protected operation (§5.4.5) or touch a privileged object | E-17i (derived) |
| 11 | Event triggers (`pg_event_trigger`) and scheduled jobs (`cron.job`, if `pg_cron` is installed; with visibility check) | E-17d, E-17e |
| 12 | Role membership graph with `INHERIT`/`SET`/`ADMIN` options and `SET ROLE` paths, role attributes, parameter ACL for `session_replication_role` | E-17h (shared with D-18) |
| — | Additional: PostgREST exposure (exposed schemas, `pgrst.db_pre_request`), implicit expression sources of register `ES17` with all their `pg_depend` rows, whatever class they reference (C50, C49-H-01/M-02), global function inventory | E-17g, E-17j, E-17k |
| — | (C47, C46-H-01; C50, C49-M-05.) Every reference recorded in `pg_depend` for functions in scope, for all referenced classes (`PD17`, register `DC17`) | E-17f |
| — | (C49, C48-H-01/M-01; C50, C49-H-02/M-03.) Catalog callback registry mappings (`CB17`, defined by register `CR17`) and PostgreSQL pinned-object classification set (`PIN17`) used to resolve implicit callback edges and pinned references | E-17a, E-17f |
| — | (C50, C49-M-04.) Installed extensions, their versions and their member objects (`EX17`) | E-17a |
| — | (C47, C46-M-01.) External-component consistency record for the P3→P4 interval (freeze, re-reads #2b and #4, change log; §8.3.8). Collected only at P3/P5 of a separately authorized apply, not at P0 | E-17l |

#### 5.4.5 Protected operations

A path is a **bypass path** if, under its effective execution user, it can perform any of:

| Code | Protected operation |
|---|---|
| PO-1 | A write to `public.calendar_events` (`INSERT`, `UPDATE`, `COPY FROM`, `MERGE`) in a context where the guard does not fire (replica mode under `'O'`, guard disabled or absent). A write during which the guard fires is recorded in the matrix but is not by itself a protected operation. `DELETE`/`TRUNCATE` are recorded (they cannot change a timezone but affect manifests, §5.5) |
| PO-2 | Set `session_replication_role` (via `SET`, `set_config`, or `proconfig`) |
| PO-3 | `CREATE TRIGGER`, `ALTER TABLE … ENABLE/DISABLE TRIGGER` (including the `ENABLE REPLICA` and `ENABLE ALWAYS` forms), `DROP TRIGGER`, or `ALTER TRIGGER` on `public.calendar_events` |
| PO-4 | `CREATE OR REPLACE`/`ALTER`/`DROP` of `public.guard_sierra_calendar_event_timezone()` or `public.set_sierra_calendar_version()` |
| PO-5 | DDL on `public.calendar_events` (for example `ALTER COLUMN … TYPE … USING`, `ALTER TABLE … OWNER`) |
| PO-6 | Privilege or membership changes (`GRANT`/`REVOKE`, `ALTER DEFAULT PRIVILEGES`, `GRANT <role>`, `ALTER ROLE`) that would give an API role any of PO-1…PO-5 |
| PO-7 | `SET ROLE` or `SET SESSION AUTHORIZATION` to the table owner, a function owner of the above, or a superuser-class role |

#### 5.4.6 Reproducible reachability procedure

Inputs: the E-17 datasets and the shared role datasets (E-17h, E-18) of one snapshot, all with the same snapshot identifier (M0-draft, M0-final, M1, M-P or M-R) and with D-17/D-18 component digests recorded (§8.3). Steps:

1. **Seed roles.** *S* = {`anon`, `authenticated`, `service_role`} ∪ the database roles of platform services that act for API callers (from E-17h and platform documentation, each listed by name; unknown service roles make the run UNKNOWN). For each seed, compute *U(seed)* = roles reachable with `USAGE` (inherited) and *V(seed)* = roles reachable only with `SET` (SET-only paths), from E-17h.
2. **Direct entry points (M-DX).** For each function and each seed: EXECUTE via *U* (`has_function_privilege`) → invoking role = seed; EXECUTE only via *V* → invoking role = the SET-only role, recorded as a separate row. Exposure via PostgREST is recorded from E-17g, but a function that is EXECUTE-able in a non-exposed schema is still an entry point (SQL access through other paths, nested calls).
3. **Trigger-mediated entry points (M-TR).** For each trigger in E-17b whose `tgenabled` is not `D` (disabled triggers are recorded as rows with "fires only if re-enabled"), and each seed role or SET-only role holding a privilege that can fire the trigger's event (E-17c, including column privileges sufficient for `UPDATE OF` columns): one row. RLS is **not** used to reduce reachability.
4. **Event triggers (M-ET), scheduled jobs (M-SJ), RI actions (M-RI), implicit invocation (M-IM), platform services (M-PS).** One row per reachable combination, from E-17d, E-17e, E-03/E-17b internal triggers, E-17j and the platform service list. **(C50, C49-H-03.)** Maintenance (M-MT): one row for every index, statistics object, materialized view and type-analyze callback that reaches a NOT-PINNED function, always treated as reachable. Logical replication (M-LR): one row per subscribed or published relation from E-12.
5. **Effective execution user.** For each row, the user under which the entry function runs (§5.4.3 table and §5.4.9). Record the relation permission-check frame separately where it differs (views, RLS). One source can have several frames, for example an index expression under IC-DML and IC-MAINT; each frame is its own row (C50, C49-H-03).
6. **Nested call closure (M-NC) (rewritten C50, C49-H-01, C49-M-01, C49-M-04, C49-M-05; replaces the Revision 6 text).** Follow every call edge transitively and recompute the effective user at each `SECURITY DEFINER` frame; record full paths. The result is derived evidence (layer B, §8.3.12), not a digest component. Each source and each body review is bound to its `fdef_sha256` or to its raw and deparsed digests.

   **6a. Catalog edges first.** For every SQL-standard body and argument default, take all `PD17` rows. For every expression source of `ES17`, take all `IM17` `DEP` rows of its object. These recorded `pg_depend` rows are the **primary** edge set, for every referenced class. Each row is followed as register `DC17` says (§8.3.11): a dependency on an operator, type, relation, operator family, text-search object or other non-function is expanded through `CB17`, `IM17` or the type closure TC. It is never treated as an end point merely because it is not a function.

   **6b. References in the source.** Independently, list the references visible in the deparsed text (`pg_get_function_sqlbody(oid)`, `pg_get_function_arguments(oid)` with `pg_get_function_arg_default(oid, n)` for a single default, and the deparsers of `ES17`) and, when the method has been accepted, in the stored node tree (NT, §8.3.12). Deparsed text is a cross-check a reviewer can read. It is **not** the mechanism that discovers edges, because PostgreSQL omits implicit coercions from it.

   **6c. Reconcile in both directions.**

   | Rule | Requirement | If not met |
   |---|---|---|
   | BR-1 (catalog → source) | Every `PD17` / `IM17` `DEP` row is matched by at least one reference of 6b, or carries exactly one structural reason ST-1…ST-6 of `DC17` | UNKNOWN |
   | BR-2 (source → catalog) | Every reference of 6b resolves to one exact catalog identity. A NOT-PINNED target has a matching catalog row. A PINNED target is recorded as `PINNED-REFERENCE` under the `PIN17` policy | UNKNOWN |
   | BR-3 (calls recorded nowhere) | Every call of the kinds UR-1…UR-8 (§8.3.12) is resolved through the catalog objects that select it (`CB17`, `IM17`, TC), and for UR-1 and UR-2 through accepted NT evidence | UNKNOWN |
   | BR-4 (granularity) | Comparison is per dependent object and referenced object. Slots that share one object (`polqual` and `polwithcheck`; index expressions and predicate; both rule slots) are compared as a union, and a column reference matches a reference to its relation, because PostgreSQL removes duplicate rows and keeps the column row (`eliminate_duplicate_dependencies`, `dependency.c`) | UNKNOWN |
   | BR-5 (no silent pass) | An ambiguous name, an overload that text alone cannot resolve, an unsupported class or node, or an unexplained absence on either side is an unmatched entry | UNKNOWN |

   **No path that contains an unmatched, unresolved or unfollowed entry may be classified NOT-A-PATH or OUT-OF-BOUNDARY.** An edge that is missing on either side is never assumed to be pinned.

   **6d. Pinned objects.** PostgreSQL 17 stores no PIN rows in `pg_depend`; `recordMultipleDependencies` skips a pinned referenced object (`pg_depend.c`). `IsPinnedObject` (`catalog.c`, tag `REL_17_12`; C50, C49-I-01) classifies an object as pinned when its OID is below `FirstUnpinnedObjectId = 12000` (`transam.h`), except large objects, the `public` schema and all databases. The `POLICY` and `EXCEPTION` rows of `PIN17` bind that rule. A pinned target therefore needs no `PD17` or `DEP` row, but its exact identity must be resolved first, and it **is still followed** as a call or callback edge. Pinning explains an absent row; it says nothing about safety. Being located in `pg_catalog` does not make an object pinned: text-search dictionaries with their Snowball functions, PL/pgSQL with its handlers, all system views and extension objects are created after pinning stops (`initdb.c`). Their functions are in `F17` and `X17` like any other NOT-PINNED function (§8.3.1).

   **6e. Callback expansion.** Follow every function slot and selector of register `CR17` (§8.3.9) that belongs to an object on the path, including `pg_range`, operator classes and families with their support functions, casts, aggregates, language handlers, conversions, foreign-data wrappers, text-search objects, transforms and `prosupport`. An I/O cast resolves to the output callback of the source type and the input callback of the target type; a binary-coercible cast adds no function edge. Each edge records catalog object, slot, target identity, invocation class and frame. A NOT-PINNED callback target must have its `F17` and `X17` rows; if it does not, the path is UNKNOWN.

   **6f. String bodies.** `prosrc` of a PL/pgSQL or SQL string body creates no `pg_depend` rows for what the body calls. It requires a complete body review tied to `fdef_sha256`; BR-1 cannot be applied to it. The review resolves every callee, classifies it with the `PIN17` policy and applies 6d and 6e.

   **6g. Frames.** Apply §5.4.9 to each edge. Argument-default calls execute in the **caller's** frame (§5.4.3 M-IM): add them to every caller that can omit that argument, under the caller's effective user, not the callee's `SECURITY DEFINER` owner. If the text cannot distinguish body from default origin, analyse under both users. A domain default runs in the frame of the statement that applies it; if that statement cannot be bounded, classify UNKNOWN.

   **6h. Always UNKNOWN unless a recorded review bounds it:** dynamic SQL, C or otherwise unreviewable bodies, a callback registry that is not in `CR17`, an extension-defined callback catalog that is not enumerated (L-10), a deparser that returns NULL or fails for a non-NULL source, and unqualified references with an unpinned `search_path`.
7. **Protected-operation test.** For each path: can any function on the path, under its effective user, perform PO-1…PO-7 (body review against the E-17a per-function definition digest `fdef_sha256`, which covers `prosrc`, `probin`, `prosqlbody` and `proargdefaults` (C47, C46-H-01), plus the effective user's privileges from E-18/E-17h, `has_parameter_privilege(…, 'session_replication_role', 'SET')`, ownership of `calendar_events`)?
8. **Classify** every row (§5.4.7). Record the reviewer and the D-17 digest the classification was made against.

The procedure is deterministic given the datasets: steps 1–5 are set computations over catalog data; steps 6–7 depend on recorded body reviews, each tied to the reviewed function's `fdef_sha256` and `PD17` edges (§8.3.2) so that any change of its string body, binary, SQL-standard body, argument defaults or recorded references invalidates it (C47, C46-H-01). **(C50, C49-M-01.)** Step 6 is reproducible only as far as its inputs are: 6a, 6d and 6e use canonical rows; 6b and 6f are reviewer work and are recorded as such.

#### 5.4.7 Reachability matrix (required deliverable; template and current rows)

Classification values:

- **OUT-OF-BOUNDARY**: no seed role reaches the function by **any** mechanism of §5.4.3, established from complete datasets (never from absent EXECUTE alone). Governance only.
- **NOT-A-PATH**: reachable, and the recorded body review shows no function on the path can perform PO-1…PO-7 under its effective user.
- **BYPASS-PATH**: reachable and can perform a protected operation. **BLOCKING**: must be closed (grant revoked, function or trigger changed by a separately reviewed migration) or routed to the Founder before D-C41-01/D-C41-02 are recorded and before PC-17 can pass.
- **UNKNOWN**: any input missing, unavailable or unverified; any closure UNKNOWN under step 6, including any unmatched entry of the bidirectional reconciliation (C50, C49-H-01); any platform service role not identified. **BLOCKING** exactly like BYPASS-PATH. Never assumed safe.

Columns (every row): `RM-id`, entry point, invoking role, required privilege, mechanism (§5.4.3 code) and trigger or execution mechanism detail, trigger/function identity, effective execution owner, nested call path, protected operation reachable?, classification, evidence reference (E-17 sub-item, snapshot id, D-17 component digest).

Current rows. **None is evidence-based yet: no Development catalog has been read.** Rows RM-01…RM-04 come from repository source only and are recorded so that the procedure is demonstrated on concrete objects; every other function and trigger in the live database will be added from E-17.

| RM-id | Entry point | Invoking role | Required privilege | Mechanism | Trigger / function | Effective execution owner | Nested call path | Protected op reachable? | Classification | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| RM-01 | `INSERT`/`UPDATE` on `public.calendar_events` | `authenticated` (C17 grant); `service_role` unknown | table `INSERT`/`UPDATE` | M-TR, `BEFORE INSERT OR UPDATE` row | `calendar_events_set_version` → `public.set_sierra_calendar_version()` (source: `SECURITY INVOKER`) | invoker (source) | none in source | none in source; live body unverified | UNKNOWN (source-only; becomes assessable when E-17a source digest equals `417e4d82…` and E-17b matches) | C17 blob `d1a8d9a2`; E-17a/b pending |
| RM-02 | `INSERT`/`UPDATE` on `public.calendar_events` | as RM-01 | as RM-01 | M-TR, `BEFORE INSERT OR UPDATE` row | `calendar_events_validate_timezone` → `public.validate_sierra_calendar_event_timezone()` (source: `SECURITY INVOKER`; removed by the forward migration) | invoker (source) | none in source | none in source | UNKNOWN (source-only) | C17 blob; E-17a/b pending |
| RM-03 | `INSERT` on `auth.users` | `supabase_auth_admin` via Auth sign-up (M-PS, reachable from `anon`); any other role with `INSERT` on `auth.users` (unknown, including `service_role`) | table `INSERT` on `auth.users`; **no EXECUTE** (revoked from `anon`, `authenticated`) | M-TR via M-PS, `AFTER INSERT` row | `on_auth_user_username_profile` → `public.set_auth_username_profile()` (`SECURITY DEFINER`, `search_path = pg_catalog`) | function owner (not set in source; unknown) | → `INSERT … ON CONFLICT DO UPDATE` on `public.profiles` → any live triggers on `public.profiles` (unknown) | not in source body; nested triggers unknown | UNKNOWN | migration `20261211104017`; E-17a/b/c/f pending |
| RM-04 | unknown (functions exist live, bodies not in source) | unknown | unknown | unknown (`rls_auto_enable` may be an event-trigger function; unverified) | `public.handle_new_user()`, `public.rls_auto_enable()` | unknown | unknown | unknown | UNKNOWN | migration `20261212100749`; E-17a/b/d pending |

**Effect.** PC-17 cannot pass while any row is UNKNOWN or BYPASS-PATH (§8.1). D-C41-01 and D-C41-02 may not be recorded on a matrix with such rows unless the Founder explicitly decides on a named row in writing. This document makes no such decision.

#### 5.4.8 Assessment rule (replaces revision 3 classifications (a)/(b)/(c))

Revision 3's (a)/(b)/(c) map to OUT-OF-BOUNDARY / NOT-A-PATH / BYPASS-PATH only after the §5.4.6 procedure; (a) can no longer be assigned from direct EXECUTE alone. A NOT-A-PATH or OUT-OF-BOUNDARY classification is invalidated by any change of a D-17 component it depended on, so the matrix is recomputed in every M-P and M-R (§9.4). **(C49, C48-H-01/M-01; revised C50, C49-H-01/M-01.)** A function path depends on its complete `F17` row and `fdef_sha256`, its `PD17` rows, every relevant `CB17` callback mapping, every relevant `IM17` `SOURCE` and `DEP` row, the `PIN17` policy and target rows it uses, the `EX17` rows of any extension that owns an object on it, and the same rows of every function on its path. A review is never reused after any of them changes, or after the version of `CR17`, `ES17`, `DC17`, the invocation vocabulary or the NT method changes. A reference is UNKNOWN unless rules BR-1…BR-5 are met for it, or it lies in a string body covered by a source-bound body review.

**Evidence items:** E-17 (§9.2, sub-items E-17a…E-17k), E-18. **Precondition:** PC-17 (§8.1, digest D-17 §8.3). **Gate effect:** part of FRI evidence (Gate A) and a prerequisite for D-C41-01/D-C41-02.

#### 5.4.9 Invocation classes and effective-user frames (C50, C49-H-03, C49-M-03)

This section is the only definition of the values allowed in the `invocation_class` and `effective_user_frame` columns of `CB17` (§8.3.2), in the registers of §8.3.9 and §8.3.10 and in the derived edge records of §8.3.12. The vocabulary is closed and versioned: **`c50-ic1`**. A value outside it is never serialized; the affected mapping is **UNKNOWN** and PC-17 is BLOCKED. Adding a value changes the vocabulary version and the dataset-definition version (§8.3.4 rule 7).

**Two questions that must not be merged.** For every path the matrix answers separately:

1. **Relation permission-check frame:** whose privileges are checked for access to a relation, and whose row-level security policies are selected.
2. **Function execution frame:** which role is `current_user` while a function runs. Only this frame decides whether the function can perform PO-1…PO-7.

**Effective-user frames.**

| Code | Function runs as |
|---|---|
| EF-CUR | The current user of the calling frame (inside a `SECURITY DEFINER` function that is the function's owner) |
| EF-RELOWNER | The owner of the table or materialized view being maintained |
| EF-RIOWNER | The owner of the relation that the referential-integrity query reads or writes |
| EF-REPL | Logical replication: for apply and initial copy, the owner of the target table, or the subscription owner when the subscription has `run_as_owner = true`; for a publication row filter, the user of the replication connection |
| EF-JOB | The stored user of a scheduled job, or the database role of a platform service |
| EF-CALLEE | Language handlers only: the frame of the function that the handler is executing |
| EF-NONE | Selector or metadata; nothing is executed by the row itself |

**Override EF-DEF.** Whatever the frame above, a callee with `prosecdef` runs as **its own owner**: `fmgr_info_cxt_security` routes every such function through `fmgr_security_definer`, which switches the user (`fmgr.c`). This also applies to callbacks that are never called by name. The override is applied from `F17.prosecdef` when an edge is derived; it is not a separate column value.

**Invocation classes.**

| Code | Meaning | Function execution frame |
|---|---|---|
| IC-QUERY | Evaluation while a query runs: select list, `WHERE`, join, sort, grouping, view or rule body, function call | EF-CUR |
| IC-DML | Evaluation while rows are written: column and domain defaults, generated columns, `CHECK` and domain constraints, RLS expressions, index maintenance, exclusion checks, partition routing | EF-CUR |
| IC-PLAN | Planner-time: selectivity estimators, support functions, constant folding, MIN/MAX rewriting | EF-CUR |
| IC-IO | Datum input/output: client protocol, `COPY`, I/O casts, conversions by language handlers | EF-CUR |
| IC-DDL | DDL or type operation: type modifiers, validators, `ALTER TABLE` rewrites that evaluate defaults, constraint validation, partition-bound evaluation | EF-CUR (the user issuing the DDL) |
| IC-MAINT | Maintenance: see the table below | **EF-RELOWNER** |
| IC-TRIG | Trigger functions and `WHEN` expressions | EF-CUR (the user of the statement that fired the trigger) |
| IC-RI | Referential integrity | **EF-RIOWNER** for the RI query (`ri_PlanCheck`, `ri_PerformCheck`); EF-CUR for the key comparison that decides whether a check is needed (`ri_KeysEqual`), which runs without a user switch |
| IC-EVT | Event-trigger functions | EF-CUR (the user issuing the DDL) |
| IC-JOB | Scheduled job or platform service | EF-JOB |
| IC-REPL | Logical replication | EF-REPL |
| IC-LANG | Procedural-language call, inline and validator handlers | EF-CALLEE for the call handler; EF-CUR for inline (`DO`) and validator |
| IC-NONE | Selector, routing or metadata row | EF-NONE |

**Views (corrects Revision 6; C49-H-03).** For a view without `security_invoker`, PostgreSQL 17 checks the underlying relations as the **view owner** and applies the policies selected for the view owner (`rewriteHandler.c`, `checkAsUser`; `rowsecurity.c`). With `security_invoker = true`, both use the invoking user. **Neither setting changes the function execution frame.** A `SECURITY INVOKER` function in a view runs as the current user of the query, and a `SECURITY DEFINER` function runs as its owner. The same holds for functions inside RLS policy expressions that apply through a view: the policy may be selected for, and its sub-queries checked as, the view owner, while the functions in it run as the querying user. The PostgreSQL 17 `CREATE VIEW` page states the function rule explicitly.

**Maintenance operations (C49-H-03).** PostgreSQL 17.12 switches to the owner of the table or materialized view before it evaluates index expressions, index predicates, expression statistics, type-analyze callbacks, comparison support or a materialized-view query:

| Operation | Function in PostgreSQL 17.12 that switches the user |
|---|---|
| `ANALYZE`, including autoanalyze | `do_analyze_rel` (`analyze.c`) |
| `VACUUM`, including autovacuum | `vacuum_rel` (`vacuum.c`) |
| `VACUUM FULL`, `CLUSTER` | `cluster_rel` (`cluster.c`) |
| `CREATE INDEX` | `DefineIndex` (`indexcmds.c`), `index_build` (`index.c`) |
| `CREATE INDEX CONCURRENTLY` | `index_concurrently_build`, `validate_index` (`index.c`) |
| `REINDEX`, `REINDEX CONCURRENTLY` | `reindex_index` (`index.c`), `ReindexRelationConcurrently` (`indexcmds.c`) |
| BRIN range summarization, including by autovacuum | `brin_summarize_range` (`brin.c`) |
| `REFRESH MATERIALIZED VIEW`, `CREATE MATERIALIZED VIEW … WITH DATA` | `RefreshMatViewByOid` (`matview.c`, called from `createas.c`) |

These functions also set `SECURITY_RESTRICTED_OPERATION` and a restricted `search_path`. This design does **not** count that as a mitigation for PO-1…PO-7. Autovacuum can start `ANALYZE` or `VACUUM` without any user holding a maintenance privilege, so the maintenance frame is always treated as reachable (§5.4.6 step 4, mechanism M-MT). An extension that performs its own maintenance call is not covered by this table and is UNKNOWN until reviewed.

**Where EXECUTE is checked.** The check is evidence about who can start a call; it never proves that a callback cannot run.

- Checked against the current user: functions, operators and aggregates called in an expression (`ExecInitFunc` in `execExpr.c`, `nodeAgg.c`, `nodeWindowAgg.c`).
- Checked against the aggregate's **owner**: the aggregate's component functions. They still execute as the current user.
- Not checked when invoked: trigger functions, type I/O callbacks used by `CoerceViaIO`, and btree support functions used by row comparison and `GREATEST`/`LEAST` (`execExpr.c`, where source comments state that index support functions are not checked).

**Evidence status.** Everything in this section is a reading of PostgreSQL 17.12 source and documentation. None of it has been executed. RH-12(p) and RH-12(q) specify the tests.

### 5.5 Table `TRIGGER` privilege and `service_role` grants (C43, N-02)

**Facts.** C17 revoked table privileges from `public, anon, authenticated` and granted DML to `authenticated`. It neither granted nor revoked anything for `service_role`. Live `service_role` privileges on `calendar_events` therefore come from default privileges or out-of-repository grants and are unknown. A role holding `TRIGGER` can add triggers without DDL review (§5.1). `TRUNCATE` is outside every row trigger; it deletes rows and does not change a timezone, but it bypasses `ON DELETE` reasoning and manifests. `REFERENCES` lets a role create foreign keys that reference the table, adding RI actions and lock interactions outside this design.

**Four separate steps (none merged into another):**

1. **Evidence collection.** E-18 (§9.2): `relacl` and `aclexplode` rows; effective privileges for all seven table privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`) for every relevant grantee; column-level ACLs; role memberships with `INHERIT`/`SET`/`ADMIN` options and resulting `SET ROLE` paths; table owner and role attributes; `pg_default_acl` rows that would apply to tables in `public`; and which roles can create a trigger on the table (`TRIGGER` plus `CREATE` on some schema or EXECUTE on an existing trigger function). **(C45, C44-H-03.)** E-18 is collected as the canonical datasets of digest D-18 (§8.3.3), over the role set *R* = every role in `pg_roles` plus the `PUBLIC` pseudo-role, so that no role is left out by a binding step; it additionally captures column-level effective privileges, schema `USAGE`/`CREATE`, database `CREATE`/`TEMPORARY`, and every role able to create or alter triggers on the table (TRIGGER holders, owner-equivalent roles via `USAGE` or `SET`, superusers). Requires separate Founder authorization for read-only Development access.
2. **Technical assessment.** The Technical Lead records, from E-18, which roles can add or alter triggers on `calendar_events`, which roles can `TRUNCATE` or reference it, whether any of them is an ordinary application role, and the resulting effect on FRI-5 and §4.7.
3. **Founder decision D-C43-01 (OPEN).** Whether `TRIGGER`, `TRUNCATE` and/or `REFERENCES` should be revoked from `service_role` (and any other non-governance holder found), and if so whether in the forward migration or in a separate, separately reviewed migration. Owner: Founder (scope decision). Not made or implied here.
4. **Actual privilege changes.** Unauthorized. **This revision does not add any `REVOKE` on `calendar_events` to the proposed migration** (§7). The proposed migration still changes no table privilege (PC-P07, PC-P12). If D-C43-01 later decides on a revoke, the design must be revised and re-reviewed before any migration includes it.

**Ongoing control.** Independent of D-C43-01, the trigger set and the privilege matrix are re-checked periodically and after every restore or maintenance operation (§9.4).

### 5.6 Restore and replication semantics (C43, N-04; corrects revision 2)

All statements are PostgreSQL 17 documentation/source semantics (as cited by C42) or Supabase public documentation (read 2026-12-21). **None is evidence about the Development project `gzfomoeyeqaeaubwmbmd`.** Project-specific behavior must be verified (E-19, RH-06…RH-09).

1. **Full schema-and-data `pg_dump` / `pg_restore` (wording corrected C45, C44-L-01).** The table is created in pre-data together with its column `NOT NULL` constraints and validated `CHECK` constraints (here `calendar_events_timezone_length`); the data section then loads the rows, which those constraints check; the post-data section afterwards creates indexes, primary-key/unique/exclusion and foreign-key constraints, any `NOT VALID` check constraints, rules and triggers (PostgreSQL 17 `pg_dump --section` documentation). Revision 3's phrase "post-data creates indexes, constraints and triggers" overstated the constraint part: table-level `NOT NULL` and validated `CHECK` constraints are not post-data objects. The guard and `set_version` do **not** fire on rows loaded this way, under any enable mode, and foreign keys are not checked during the load. Restored rows keep their dumped bytes, including drifted identifiers, `version`, `created_at` and `updated_at`. Revision 2's statement that a logical restore "with triggers enabled" fails for drifted rows was wrong for this case.
2. **Data-only restore into an existing schema.** Rows are loaded into tables whose triggers already exist. Behavior depends on each trigger's `tgenabled` and on the loading session's `session_replication_role`: in origin mode `O` and `A` triggers fire; in replica mode only `R` and `A` fire. `pg_restore --data-only --disable-triggers` runs `ALTER TABLE … DISABLE TRIGGER ALL` before each table's data and `ALTER TABLE … ENABLE TRIGGER ALL` after it, and must currently run as superuser. Whether the project's `postgres` role can run it on Supabase is unknown (TQ-02).
3. **Enable-mode downgrade.** `ENABLE TRIGGER ALL` sets `tgenabled = 'O'` for every trigger it touches. Under option B or C, any data-only restore with `--disable-triggers`, and any maintenance script that runs `ENABLE TRIGGER ALL` or `ENABLE TRIGGER calendar_events_timezone_guard`, **silently downgrades** the guard to ordinary mode. Nothing fails; the protection B/C was chosen for is simply gone until someone re-runs `ENABLE ALWAYS`. Consequence: B and C require a post-restore/maintenance `tgenabled` verification (M-R, §9.4) and an ISO rehearsal of the downgrade (RH-06). Option A is unaffected (it is already `'O'`).
4. **`set_version` side effects.** Whenever rows are loaded with `calendar_events_set_version` firing (data-only load in origin mode with triggers enabled, or the Supabase `psql` path if the trigger exists at load time), its BEFORE INSERT branch sets `version = 1`, `created_at = now()` and `updated_at = clock_timestamp()` (C17 source). A trigger-enabled restore is therefore **not byte-preserving**, independent of the guard: CAS `version` values and timestamps change. A restore procedure that must preserve rows exactly must load them without `set_version` firing, which is a privileged, governance-controlled path (and, under B/C, must also handle the guard's INSERT membership for drifted rows).
5. **Supabase platform restore paths (public documentation, not project evidence).**
   - Supabase's "Database Backups" page states that projects on Postgres `15.8.1.079` and newer use a **physical** backup process and that PITR uses WAL-G with a physical base backup and WAL replay. Physical restores are byte-preserving and run no row triggers.
   - Supabase's "Restore Dashboard backup" guide restores a downloaded logical backup with `psql -d [CONNECTION_STRING] -f /file/path` connected as `postgres`, and states that "all triggers will run during the restoration process". C42 read this as the guard and `set_version` running on restored rows. C43 records a qualification: in a full plain dump the `CREATE TRIGGER` for `calendar_events` is in post-data, after its rows, so whether **this** table's guard fires depends on whether the backup file is a full schema-and-data dump replayed into a database where the table and trigger do not yet exist, or a load into an existing schema. This is unresolved (TQ-01) and must be verified for this project's backup type and the restore path the runbook would use (E-19, RH-08/RH-09). **(C45, C44-M-02.)** Neither PostgreSQL documentation nor Supabase documentation establishes how **this** Development project's backups restore. TQ-01 stays **OPEN** until project-specific restore evidence exists: the identified backup type and artifact form for `gzfomoeyeqaeaubwmbmd` (E-19) and a separately authorized restore of that artifact form into a disposable target, with `tgenabled` and E-14 digests recorded before and after. ISO rehearsals RH-08/RH-09 prove PostgreSQL mechanics only and cannot close TQ-01 on their own.
   - Which backup type this project uses, and which restore path a DR runbook would follow, are **project facts not yet evidenced** (E-19).
6. **Logical replication.** The apply worker runs with `session_replication_role = replica`. Under option A (`'O'`) neither the guard nor `set_version` fires on the subscriber: replicated rows, including `version` values, pass through byte-for-byte, and replicated UPDATEs that change timezone are not rejected (governance). Under B (`'A'`) the guard fires: replicated INSERTs are checked against the **subscriber's** catalog (drifted rows stall the subscription with `22023`), and replicated timezone-changing UPDATEs are rejected with `PZ001`. Under C, UPDATE rejection applies and INSERT membership is skipped. `tgenabled` on the **subscriber** governs, so a subscriber whose guard was downgraded to `'O'` (item 3) silently stops enforcing. Choosing `ENABLE ALWAYS` does not address owner/superuser, disabled-trigger, SECURITY DEFINER or `TRIGGER`-privilege paths (§5.3). Whether any subscription or publication involves `calendar_events` is E-12/E-19 evidence.

**Required controls added by this section:** post-restore/maintenance `tgenabled` verification and full trigger-set check (M-R, §9.4); a manifest rule that trigger state is re-checked after any restore (§9.4); ISO rehearsal RH-06 (`pg_restore --data-only --disable-triggers` → `tgenabled` back to `'O'`) mandatory if B or C is selected; RH-07 (replica-mode apply of drifted and timezone-changing rows) where replication or a replica-mode restore path is relevant; RH-08 and RH-09 (full restore and trigger-enabled data-only load) for the CA-01 runbook content.

**Implications for D-C41-01 and CA-01 (not decisions).** D-C41-01: option B's restore cost applies to replica-mode data-only loads and logical replication, not to full schema-and-data restores; B and C carry a silent-downgrade risk that A does not; none of A/B/C protects against restore tooling run by owner/superuser. CA-01: whatever the Founder chooses (contract or runbook), the text must state items 1–6, including that a trigger-enabled restore resets `version`/timestamps, that drifted identifiers fail `22023` only on paths where the guard's INSERT branch fires, and that `tgenabled` must be re-verified after any restore.

## 6. Interaction with existing objects

- `set_sierra_calendar_version()` and both `*_set_version` triggers: unchanged. The function is shared with `learning_plans`, so it must not be replaced, renamed or re-owned (PC-10, PC-P05).
- RLS policies, table grants, constraints, indexes, FKs, column defaults, replica identity, publication membership: unchanged.
- `ON DELETE SET NULL (learning_plan_id)`: deleting a learning plan updates linked events. Under C17 that UPDATE re-ran membership, so a linked event with a drifted identifier would block plan deletion. Under this design it passes the byte comparison without a catalog lookup (IM-04d).
- `ON DELETE CASCADE` from `auth.users`: DELETE, unaffected.
- Supabase event triggers (for example a PostgREST schema-reload hook) fire on the DDL. Expected; recorded in the manifest, not changed.

## 7. Replacement sequence and locking (C40-M-02)

### 7.1 Operational sequence (rewritten C45, C44-H-02; design only)

Revision 3 defined PC-17 and PC-18 in §8.1 but its transaction step 5 evaluated only PC-01…PC-16. Revision 4 makes one operational sequence that evaluates **every** precondition PC-01…PC-18 and PC-E, states when each is computed, and forbids drafting or application until PC-17 and PC-18 have passed. §7.1.1 is the phase sequence; §7.1.2 is the transaction; §7.1.3 is failure handling. §8.1 (definitions), §8.3 (digests) and §9.1 (snapshots) use the same phase names.

#### 7.1.1 Phases

| Phase | What happens | Precondition evaluation | Exit rule |
|---|---|---|---|
| **P0 — Evidence (M0-draft)** | Under separate Founder authorization for read-only Development access (**not granted**): collect E-01…E-19 as snapshot M0-draft (§9.1); compute D-17 #1 and D-18 #1 (§8.3) with full canonical text artifacts; derive the §5.4.7 reachability matrix and the §5.5 step 2 assessment from the same snapshot. **(C50, C49-H-01.)** Matrix rows may rely on node-tree evidence only if RH-12(u) has already passed and the method was accepted (§8.3.12); otherwise the rows that need it are UNKNOWN | Every PC-01…PC-18 is evaluated in its PRE-EV form against M0-draft (for IN-TXN-only checks, M0-draft supplies the expected literal and the evaluator records that the current value satisfies the design rule). **PC-17 #1** = D-17 #1 computed with every component available **and** reachability matrix with no UNKNOWN or BYPASS-PATH row, recorded as PC-17-DB and PC-17-EXT (PC-17-EXT at P0 also needs EXT-C accepted and the EXT-C4 log source identified; §8.1, §8.3.8; C47, C46-M-01). **PC-18 #1** = D-18 #1 computed with every component available **and** §5.5 step 2 assessment recorded. PC-E evaluated (§8.1) | Drafting may start only if every PRE-EV result is PASS, PC-E is PASS, and D-C41-01, D-C41-02 and D-C43-01 are recorded (§13, C-3/C-4). Any FAIL or BLOCKED: **no drafting** |
| **P1 — Drafting** (not authorized) | Bind IN-TXN literals from M0-draft, including the hex values D-17-DB #1 and D-18 #1 and the dataset-definition version of §8.3; draft forward and reverse-forward migrations, unapplied | None new; literals copied, never recomputed by hand | Blobs submitted to independent SQL review |
| **P2 — Review and ISO rehearsal** | Independent SQL review (PC-16 checked here, by construction of the precondition block); RH-01…RH-12, including RH-05 negative tests for PC-17/PC-18, RH-10 digest determinism and **RH-12, which is mandatory in every case** (C50, C49-M-05) | PC-16 (review). PC-17/PC-18 in-transaction code proven to fail closed on each injected drift (RH-05), to be deterministic (RH-10, RH-12(w)) and to cover callbacks, implicit references, pinned objects and effective-user frames (RH-12) | Application may be requested only after review and rehearsal pass. **An omitted, unexecuted or failed RH-12 case blocks the request** |
| **P3 — Pre-application (M0-final)** | After separate Founder authorization to apply, in the same authorized session window as P4: **declare the platform configuration freeze EXT-C1 (§8.3.8; C47, C46-M-01)**; collect M0-final (E-01…E-19); compute D-17 #2 (DB and EXT components) and D-18 #2; **as the last action before `BEGIN`, re-read the external components (D-17-EXT #2b, EXT-C2)** | Every PRE-EV check re-evaluated against M0-final; **PC-17 #2**: D-17 #2 = D-17 #1, byte-equal, every component available; **PC-17-EXT**: EXT-C1 in force, D-17-EXT #2b = D-17-EXT #1 within the EXT-C2 interval bound, EXT-C4 source available (§8.3.8); **PC-18 #2**: D-18 #2 = D-18 #1, every component available; all other M0-final items equal M0-draft (§9.1) | Any difference, FAIL or BLOCKED (including any EXT-C failure): **stop** before `BEGIN`. Explained difference → return to P1 (re-bind literals, re-review); unexplained → abandon the apply. A matrix or assessment is never re-used across a changed digest |
| **P4 — Application transaction** | §7.1.2 | IN-TXN: PC-01…PC-15, then **PC-17 #3** (D-17-DB recomputed inside the transaction = bound literal) and **PC-18 #3** (D-18 recomputed = bound literal); postconditions PC-P01…PC-P13. D-17-EXT is not evaluable inside the transaction; it rests on EXT-C1/EXT-C2 before and EXT-C3 after (§8.3.8) | Any failure aborts the whole transaction; nothing commits |
| **P5 — Post-application** | **First action after `COMMIT`, before anything else: D-17-EXT #4 (EXT-C3) and the EXT-C4 change-log extract for the window #2b → #4; the freeze ends only after that (C47, C46-M-01).** Then M1 (§9.1, §9.3), IM cases, then M-P/M-R (§9.4) | D-17-EXT #4 = D-17-EXT #1 (else incident, §8.3.8); D-17 changes only by the expected delta (§9.3 item 6); D-18 unchanged; matrix re-derived from M1 | Any unexpected difference fails the audit |

Consequences: (1) PC-17 and PC-18 are computed three times on three snapshots (#1 M0-draft, #2 M0-final, #3 inside the transaction) and all three must be byte-equal; the external part D-17-EXT, which #3 cannot cover, is additionally read at #2b (immediately before `BEGIN`) and #4 (immediately after `COMMIT`) under the freeze EXT-C1 (§8.3.8; C47, C46-M-01); (2) a PASS on one snapshot is never carried to another snapshot; (3) neither drafting (P1) nor application (P4) can begin unless PC-17 and PC-18 have passed on the preceding snapshot.

#### 7.1.2 Application transaction (P4)

1. `BEGIN;` The migration file must contain its own explicit `begin … commit` (D02 precedent) and must be applied as a single transaction. Whether the apply path wraps or splits statements must be evidenced (E-13).
2. `SET LOCAL lock_timeout = '5s';` (D02 precedent; bounded wait for the table lock).
3. `SET LOCAL statement_timeout = '30s';` (bounds every later statement, including precondition scans, digest computation and DDL). If RH-02 shows the PC-17/PC-18 recomputation cannot finish inside this bound, the design must be revised and re-reviewed; the bound is not raised silently.
4. `LOCK TABLE public.calendar_events IN ACCESS EXCLUSIVE MODE;` **as the first statement that takes any lock on the table.** No preceding statement may read or write `calendar_events`.
5. **Preconditions (C45, C44-H-02): PC-01, PC-02, PC-03, PC-04, PC-05, PC-06, PC-07, PC-08, PC-09, PC-10, PC-11, PC-12, PC-13, PC-14, PC-15, PC-17, PC-18, in that order, in one `DO` block.** PC-16 is a review-time property of this block (P2); PC-E is a PRE-EV attestation completed at P0 and P3 and is not re-evaluable in SQL. PC-17 and PC-18 run last because they are the most expensive and because PC-03 (UTF8) must already hold for their serialization (§8.3.4). PC-17 here recomputes only the in-database components of D-17 (D-17-DB); its external components (D-17-EXT, §8.3.2) cannot be read inside the transaction. **(C47, C46-M-01.)** Their consistency over the P3→P4 interval rests on the control EXT-C (§8.3.8): the freeze EXT-C1, the re-read #2b immediately before step 1, and the re-read #4 immediately after step 13. Performing P3 and P4 in the same session window shortens the interval but is **not** treated as a control. **(C50, C49-M-01.)** The block computes layer A only (§8.3.12): it reads catalog columns and calls the named deparsers. It does not parse expression text, and it does not re-derive edges or the matrix. The `DO` block also stores *L*-pre for PC-P08. First failure: `RAISE EXCEPTION 'C41 precondition failed: <PC-id>: <reason>'` (the `C41` prefix is retained as a stable literal) → whole transaction aborts. For PC-17/PC-18 the `<reason>` is `digest mismatch` (with the first differing component id) or `component unavailable: <component id>`. PC-17 and PC-18 also take `ACCESS SHARE` locks on relations named in deparsed expressions; see §7.2 (C50, C49-L-03).
6. `CREATE FUNCTION public.guard_sierra_calendar_event_timezone() …` (plain `CREATE`, not `CREATE OR REPLACE`, so an unexpected existing object fails the transaction).
7. `REVOKE ALL ON FUNCTION public.guard_sierra_calendar_event_timezone() FROM PUBLIC, anon, authenticated, service_role;`
8. `CREATE TRIGGER calendar_events_timezone_guard AFTER INSERT OR UPDATE ON public.calendar_events FOR EACH ROW EXECUTE FUNCTION public.guard_sierra_calendar_event_timezone();`
9. Only if D-C41-01 = B or C: `ALTER TABLE public.calendar_events ENABLE ALWAYS TRIGGER calendar_events_timezone_guard;`
10. `DROP TRIGGER calendar_events_validate_timezone ON public.calendar_events;` (no `IF EXISTS`, no `CASCADE`).
11. `DROP FUNCTION public.validate_sierra_calendar_event_timezone();` (no `IF EXISTS`, no `CASCADE`; it fails if anything still depends on it, which enforces step 10 first).
12. Postconditions PC-P01…PC-P13 (§8.2) in one `DO` block; any failure aborts.
13. `COMMIT;`

#### 7.1.3 Failure behavior, recording and re-evaluation

- **Result values.** Each precondition evaluation yields **PASS**, **FAIL** (evaluated; observed ≠ expected) or **BLOCKED** (cannot be evaluated: evidence missing, component `UNAVAILABLE` (§8.3.6), reachability matrix row UNKNOWN or BYPASS-PATH, decision not recorded). BLOCKED is never treated as PASS.
- **Recording.** Every P0 and P3 evaluation is written to a Precondition Evaluation Record (PER) in the evidence report of that phase, one row per PC: PC-id, phase, snapshot id, UTC timestamp, environment, evaluator, evidence references (E-items and D-17/D-18 component digests), expected value, observed value, result, disposition. A P4 failure is recorded verbatim (SQLSTATE and message) in the apply report and then handled by the §11.2 read-back before any further action.
- **Re-evaluation.** After any FAIL or BLOCKED, evaluation restarts from the beginning of the phase with a **new** snapshot; partial re-runs of single PCs on an old snapshot are not accepted. A P4 failure returns the process to P3 at least (fresh M0-final), and to P1 if any bound literal must change. Re-binding a literal always requires the P2 review of the changed migration blob.
- **Nothing in this section authorizes P0 or any later phase.** §13 lists the authorizations each phase needs.

The sequence contains **no** `GRANT` or `REVOKE` on `public.calendar_events` and no change to any role, default privilege or parameter ACL (C43, N-02). A revoke of `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role` is not part of this design unless Founder decision D-C43-01 (§5.5) requires it and the design is then revised and re-reviewed.

The new guard is created before the old validator is dropped, so the table is never without a timezone check at any point in the transaction. Under the ACCESS EXCLUSIVE lock no concurrent write can observe the intermediate state either way.

### 7.2 Lock analysis

- `CREATE TRIGGER` needs `SHARE ROW EXCLUSIVE` on the table, `DROP TRIGGER` and `ALTER TABLE … ENABLE ALWAYS TRIGGER` need `ACCESS EXCLUSIVE` / `SHARE ROW EXCLUSIVE` respectively (PG17 source as cited by C40). The strongest required mode is ACCESS EXCLUSIVE.
- **Why lock first avoids upgrade deadlocks.** If the transaction first took `SHARE ROW EXCLUSIVE` (via `CREATE TRIGGER`) and later requested ACCESS EXCLUSIVE (via `DROP TRIGGER`), a concurrent transaction that already holds `ACCESS SHARE` on the table and then requests `ROW EXCLUSIVE` would wait on our `SHARE ROW EXCLUSIVE`, while our upgrade waits on its `ACCESS SHARE`: a deadlock. Requesting ACCESS EXCLUSIVE first, while holding no table lock, means we only ever wait for others to finish; we hold nothing they wait on. Every later DDL in the transaction re-requests a mode already covered by the held lock.
- **Other objects (corrected C50, C49-L-03).** `CREATE/DROP FUNCTION` lock only the function object; executing sessions do not hold function-object locks. Catalog reads take `ACCESS SHARE` on system catalogs. Revision 6 also said that the precondition block takes no lock on any user table except `calendar_events`. **That is not accurate.** Deparsing takes `ACCESS SHARE` locks on user relations (PostgreSQL 17.12, `ruleutils.c`; source reading):
  - `pg_get_expr(…, relid)` locks the relation while it runs and releases the lock before it returns.
  - `pg_get_ruledef` and `pg_get_function_sqlbody` call `AcquireRewriteLocks`, which locks **every relation named in the view, rule or SQL-standard body** and closes it without releasing the lock (`rewriteHandler.c`). These locks are held until the transaction ends.

  Consequences: (1) at P4 the transaction holds `ACCESS EXCLUSIVE` on `calendar_events` and, from step 5 on, `ACCESS SHARE` on many other relations, among them `learning_plans` and possibly platform tables. (2) `ACCESS SHARE` conflicts only with `ACCESS EXCLUSIVE`, so ordinary reads and writes on those relations are not blocked. (3) A concurrent session that holds `ACCESS EXCLUSIVE` on such a relation (for example DDL, `TRUNCATE`, `VACUUM FULL`, `CLUSTER`) makes our block wait, up to `lock_timeout`. If that session then needs `calendar_events`, a deadlock is possible, and PostgreSQL may cancel either session. If ours is cancelled, nothing commits. (4) The apply window must therefore exclude concurrent DDL and maintenance of that kind; this is a requirement on the future apply authorization. (5) `pg_get_expr` returns NULL if the relation has been dropped meanwhile; a NULL result for a non-NULL source is `component unavailable`, not a value. The set of relations locked, and the hold time, must be measured in RH-02. `cron.job` and platform settings remain D-17-EXT components that are read outside the transaction. (6) As in earlier revisions, no precondition query may read rows of, or take a row lock or any lock stronger than `ACCESS SHARE` on, `learning_plans` or `auth.users`; foreign-key checks are not triggered by this DDL. PC-16 confirms this.
- **Queue amplification.** While our ACCESS EXCLUSIVE request waits, later lockers queue behind it, so reads also stall for up to `lock_timeout`. The 5-second bound limits that window.
- **Timeout-abort.** A `lock_timeout` (`55P03`) or `statement_timeout` (`57014`) error aborts the transaction; nothing commits. The apply result is then "failed, not applied", to be confirmed by read-back (§11.2) and never by assumption.
- **Hold time.** Expected short (catalog-only DDL; no table rewrite, no data scan except bounded precondition queries), but **not measured**. Lock wait, hold duration and timeout-abort behavior require isolated rehearsal (RH-01, RH-02) before application can be authorized.
- PostgreSQL 17's `transaction_timeout` could add a whole-transaction bound; its use is left to the migration review.

## 8. Exact preconditions and postconditions (C40-M-03)

Two classes:
- **IN-TXN:** asserted inside the future migration, after the lock, with exact literal expected values; any mismatch raises `C41 precondition failed: …` and aborts.
- **PRE-EV:** evidence gathered read-only before application is authorized (part of the M0 manifest, §9). Literal expected values for IN-TXN checks that are not derivable from source are bound from M0-draft at migration-drafting time and reviewed with the migration; M0-final must equal M0-draft before application or the literals are re-bound and re-reviewed (§9.1, C43 N-06).
- **When each class is evaluated (C45, C44-H-02):** PRE-EV at P0 (M0-draft) and again at P3 (M0-final); IN-TXN at P4 inside the transaction, in the order of §7.1.2 step 5; Review at P2. Results PASS / FAIL / BLOCKED and their recording follow §7.1.3.

Fail-closed rule: any unexpected value, extra object or missing object aborts. "Compatible" drift is not accepted without a reviewed design change.

### 8.1 Preconditions

| ID | Check | Expected | Class |
|---|---|---|---|
| PC-01 | `current_setting('server_version_num')::int` | equals M0 value; within 170000–179999 (C17 recorded 17.12) | IN-TXN + PRE-EV |
| PC-02 | `current_user` | equals M0 owner of the C17 trigger functions | IN-TXN |
| PC-03 | `pg_catalog.getdatabaseencoding()` | `UTF8` | IN-TXN + PRE-EV |
| PC-04 | Database `datcollate`, `datctype`, `datlocprovider`, `datcollversion`; column `timezone` `attcollation` | equal M0; `attcollation` = default collation (oid 100) | IN-TXN (column) + PRE-EV (database) |
| PC-05 | `relkind`, `relpersistence`, `relispartition` of `public.calendar_events` | `'r'`, `'p'`, `false` | IN-TXN |
| PC-06 | `pg_inherits` rows with `inhrelid` or `inhparent` = table | none | IN-TXN |
| PC-07 | `pg_rewrite` rows for the table | none | IN-TXN |
| PC-08 | Full trigger set on the table: for every row `(tgname, tgtype, tgenabled, tgfoid::regprocedure, tgattr, tgqual IS NULL, tgisinternal, tgconstraint→conname, tgdeferrable)` | exactly: `calendar_events_set_version` (23, `O`, `set_sierra_calendar_version()`, empty `tgattr`, null qual); `calendar_events_validate_timezone` (23, `O`, `validate_sierra_calendar_event_timezone()`, empty, null); plus exactly the internal FK triggers belonging to the two expected FK constraints, as listed in M0 | IN-TXN |
| PC-09 | `calendar_events_timezone_guard` trigger and any function named `public.guard_sierra_calendar_event_timezone` (any signature) | absent | IN-TXN |
| PC-10 | For `set_sierra_calendar_version()` and `validate_sierra_calendar_event_timezone()`: `md5(prosrc)`, `prolang`=plpgsql, `prosecdef`=false, `proconfig`=`{search_path=""}`, `provolatile`, `proowner`, `proacl`, `prorettype`=trigger, `pronargs`=0; (C47, C46-H-01) `prosqlbody` IS NULL, `pronargdefaults`=0, `proargdefaults` IS NULL | `md5` = `417e4d82…` / `ea76348e…` (source-derived, §2) and other values equal M0 | IN-TXN |
| PC-11 | Owner of both existing functions and of the table | equal M0 values; function owner = `current_user` (PC-02) | IN-TXN |
| PC-12 | Column definition of `timezone`: `format_type` = `text`, `attnotnull` = true, no default, not generated/identity; `calendar_events_timezone_length` definition | equal M0 / C17 | IN-TXN |
| PC-13 | `current_setting('session_replication_role')` in the migration session | `origin` | IN-TXN |
| PC-14 | Table `relacl` (exact text, including every `service_role` and `PUBLIC` entry), column `attacl` for every column, `relrowsecurity`, `relforcerowsecurity`, policy set digest | equal M0-final | IN-TXN |
| PC-15 | (Reworded, C43, N-06.) Only dependency recorded in `pg_depend` on `public.validate_sierra_calendar_event_timezone()` is the trigger `calendar_events_validate_timezone` (`classid = 'pg_trigger'::regclass`, `deptype = 'n'`), apart from the function's own namespace/owner/language entries. **Limitation:** `pg_depend` does not record references from inside PL/pgSQL or SQL-string bodies, so this check does not prove that no function body calls it. That is harmless here: a `returns trigger` function cannot be called directly from SQL, so a body reference could only fail at run time; and step 11 (`DROP FUNCTION` without `CASCADE`) fails on any recorded dependency | exactly that one trigger dependency | IN-TXN |
| PC-16 | (Corrected C50, C49-L-03.) Precondition block reads only `pg_catalog` objects and `public.calendar_events` metadata, and never reads or writes rows of another user table. The only locks it takes on other user relations are the `ACCESS SHARE` locks taken by the deparsers named in §8.3.10 and in `F17` (§7.2). It takes no stronger lock on any relation other than `calendar_events` | by construction; reviewed in migration review, with the lock list measured in RH-02 | Review |
| PC-17 | (C43, N-01; redefined C45, C44-H-01/H-02/H-03.) **Function execution boundary.** Digest **D-17** (§8.3.2) over the canonical datasets of the complete function execution boundary, including function definitions, recorded dependency rows, catalog callback mappings, pinned-object classification and extension versions: function identity, schema, owner, `SECURITY DEFINER`, configuration, exploded ACL and the complete function definition (string body, binary, SQL-standard body `prosqlbody`, argument defaults `proargdefaults` and the other execution-relevant `pg_proc` columns; C47, C46-H-01) for every function in scope; every `pg_depend` row of those functions, for all referenced classes (`PD17`; C50, C49-M-05), callback mappings and target identities as defined by register `CR17` (`CB17`; C50, C49-H-02/M-03), pinned-object classifications (`PIN17`) and installed extensions with versions and members (`EX17`; C50, C49-M-04); effective EXECUTE for every role in *R*; role attributes; membership graph with `INHERIT`/`SET`/`ADMIN`; `SET ROLE` reachability; parameter ACL; PostgREST exposure; trigger attachments and triggering-relation privileges (indirect invocation); event triggers; scheduled jobs; implicit expression sources of register `ES17` with their dependency rows (`IM17`; C50, C49-M-02); global function inventory (which binds every function a nested path can resolve). **PRE-EV (P0, P3):** all D-17 components available (none `UNAVAILABLE`, §8.3.6), including `IM17`, `PD17`, `CB17`, `PIN17` and `EX17`; the counts of registers `CR17` and `ES17` reproduced for the server's PostgreSQL version; D-17 #1 (P0) recorded; D-17 #2 (P3) = D-17 #1; reachability matrix (§5.4.7) derived from the same snapshot with **no** UNKNOWN or BYPASS-PATH row and with the bidirectional reconciliation of §5.4.6 step 6 complete (C50, C49-H-01). RH-12 must have passed before application is requested (§7.1.1 P2; C50, C49-M-05). **IN-TXN (P4):** D-17-DB (canonical rows only, §8.3.12) recomputed inside the transaction = literal bound from D-17-DB #1. **(C47, C46-M-01.) Two parts.** Every PER records PC-17 as two rows: **PC-17-DB** (the D-17-DB components; PRE-EV at P0/P3 and IN-TXN at P4) and **PC-17-EXT** (the D-17-EXT components and the external-consistency control EXT-C of §8.3.8; PRE-EV only, because it cannot be evaluated in SQL). PC-17 passes only if both parts pass. **PC-17-EXT at P0:** D-17-EXT #1 computed with every component available, the EXT-C control (§8.3.8) accepted by independent review, and the EXT-C4 log source identified with coverage of every external source (TQ-09); otherwise BLOCKED. **PC-17-EXT at P3:** additionally EXT-C1 PASS and EXT-C2 PASS (#2b = #1). If EXT-C4 is UNAVAILABLE, PC-17-EXT stays **BLOCKED** unless the Founder explicitly accepts that named residual, which is not done or proposed here. P1 may not start, and P4 may not start, while PC-17-EXT is not PASS on the preceding snapshot | as stated; any new, removed or changed component row aborts | IN-TXN + PRE-EV |
| PC-18 | (C43, N-02; redefined C45, C44-H-02/H-03.) **Effective privilege boundary of `public.calendar_events`.** Digest **D-18** (§8.3.3) over: table ACL (exploded, with NULL-ACL marker), column ACLs, effective table privileges for all seven privileges (including `TRIGGER`, `TRUNCATE`, `REFERENCES`) and effective column privileges for every role in *R*, table ownership, role attributes, membership graph with `INHERIT`/`SET`/`ADMIN`, SET-only paths, default privileges, trigger-creation and trigger-alteration capability, schema `CREATE`/`USAGE` and database `CREATE`/`TEMPORARY`. **PRE-EV (P0, P3):** all components available; D-18 #2 = D-18 #1; §5.5 step 2 assessment recorded against D-18 #1. **IN-TXN (P4):** D-18 recomputed = literal bound from D-18 #1 | as stated | IN-TXN + PRE-EV |
| PC-E | (Dependencies made explicit, C45, C44-H-02.) Pre-application evidence complete and reconciled: E-01…E-19 (§9.2) collected as M0-draft (P0) and M0-final (P3) and compared item by item (§9.1); D-17 and D-18 canonical text artifacts stored with both snapshots; reachability matrix (§5.4.7) and §5.5 assessment recorded; D-C41-01, D-C41-02 and D-C43-01 recorded on that evidence (§5.3, §5.5); PER for P0 and P3 complete (§7.1.3), with PC-17-DB and PC-17-EXT as separate rows; at P3, the EXT-C1 freeze record and the EXT-C2 re-read (§8.3.8; C47, C46-M-01). Evidence dependencies by precondition: PC-01, PC-03, PC-04 ← E-01; PC-02, PC-11 ← E-05, E-08; PC-05…PC-07 ← E-05; PC-08 ← E-07; PC-09, PC-10 ← E-07, E-08; PC-12 ← E-02, E-03; PC-13 ← E-10; PC-14 ← E-05, E-06, E-02; PC-15 ← E-08 (+ `pg_depend`); PC-17 ← E-10, E-11, E-17 (all sub-items; E-17l only at P3), E-18 role datasets; PC-18 ← E-05, E-09, E-10, E-18 | complete; any missing item = BLOCKED | PRE-EV |

### 8.2 Postconditions (before `COMMIT`)

| ID | Check | Expected |
|---|---|---|
| PC-P01 | Old trigger `calendar_events_validate_timezone` | absent |
| PC-P02 | Old function `public.validate_sierra_calendar_event_timezone()` | absent |
| PC-P03 | Trigger set | exactly `calendar_events_set_version` (unchanged from PC-08) + `calendar_events_timezone_guard` (`tgtype` 21, `tgenabled` per D-C41-01, `tgfoid` = new function, empty `tgattr`, null `tgqual`, not internal, not deferrable) + unchanged internal FK triggers |
| PC-P04 | New function attributes | `prolang` plpgsql, `prosecdef` false, `provolatile` `v`, `proconfig` `{search_path=""}`, `prorettype` trigger, `pronargs` 0, `proowner` = PC-02, `md5(prosrc)` = digest of the reviewed body; (C47) `prosqlbody` IS NULL, `pronargdefaults` 0, `proargdefaults` IS NULL |
| PC-P05 | `set_sierra_calendar_version()` | every PC-10 attribute byte-identical |
| PC-P06 | New function ACL | `proacl` is exactly owner-only EXECUTE; `has_function_privilege(<role>, 'public.guard_sierra_calendar_event_timezone()', 'EXECUTE')` is false for `anon`, `authenticated` and `service_role` |
| PC-P07 | Table `relacl`, RLS flags, policies, constraints, indexes, columns | unchanged from PC-12/PC-14 values |
| PC-P08 | (Mechanical specification, C43, N-06.) **Object set.** *L* = the set of text values `pg_catalog.pg_describe_object(classid, objid, 0)` over the union of: `pg_class` (`relnamespace = 'public'::regnamespace`), `pg_proc` (`pronamespace = 'public'::regnamespace`), `pg_type` (`typnamespace = 'public'::regnamespace`), `pg_constraint` (`connamespace = 'public'::regnamespace`), `pg_trigger` (`tgrelid` is a `public` relation), `pg_policy` (`polrelid` is a `public` relation), `pg_rewrite` (`ev_class` is a `public` relation) and `pg_event_trigger` (all rows), each with its own catalog's `regclass` as `classid`. **Pre.** In the PC block, after the lock and before any DDL, compute *L*-pre and store it, newline-separated and sorted `collate "C"`, with `set_config('sierra.c43_pcp08_pre', …, true)` (transaction-local; no table or temporary object). **Post.** Compute *L*-post and assert: (1) *L*-pre EXCEPT *L*-post = exactly {`trigger calendar_events_validate_timezone on table public.calendar_events`, `function public.validate_sierra_calendar_event_timezone()`}; (2) *L*-post EXCEPT *L*-pre = exactly {`trigger calendar_events_timezone_guard on table public.calendar_events`, `function public.guard_sierra_calendar_event_timezone()`}; (3) `count(L-post) = count(L-pre)`. The literal description strings (shown here in their expected schema-qualified form under `search_path = ''`; exact rendering depends on `search_path`) are bound from an ISO run (RH-04) and reviewed with the migration | all three assertions hold |
| PC-P09 | `session_replication_role` | still `origin` |
| PC-P10 | Row count of `calendar_events` | equals the count read in the PC block (no row touched; the lock prevents concurrent change) |
| PC-P11 | (C43, N-04.) `tgenabled` of every trigger on `calendar_events` | guard per D-C41-01 (`'O'` or `'A'`); every other trigger equal to its PC-08 value |
| PC-P12 | (C43, N-02; extended C45, C44-H-03.) D-18 recomputed after the DDL, and `relacl` | D-18 byte-equal to the PC-18 value; `relacl` identical to PC-14 (the migration changes no privilege) |
| PC-P13 | (C45, C44-H-03.) D-17-DB recomputed after the DDL, compared component by component with the PC-17 value | Every component unchanged except the expected-delta components of §9.3 item 6 (`F17`, `X17`, `T17`, `PD17`; `PD17` added C50, C49-M-05); their row-level delta is verified in M1 (P5) against §9.3 |

### 8.3 Integrity digests D-17 and D-18 (C45, C44-H-03)

Revision 3's PC-17 hashed only owner, `proconfig`, `proacl` and `md5(prosrc)` of a filtered function list, and PC-18 hashed only a privilege matrix over a role set bound by hand plus `pg_default_acl`. Effective privileges and indirect reachability could change while those fields stayed equal (for example a new membership with `SET` but no `INHERIT`, a new trigger on another table pointing at an existing SECURITY DEFINER function, or a new `TRUNCATE` grant through a predefined role). Revision 4 replaces both with digests over complete canonical datasets. **(C47, C46-H-01/M-01.)** Revision 5 completes the function-definition coverage of `F17` (SQL-standard bodies, argument defaults and the other execution-relevant `pg_proc` columns), adds the reference component `PD17`, fixes `quote_all_identifiers` for deparsed values, and adds the external-component control EXT-C (§8.3.8). **(C50, C49-H-01/H-02/M-01…M-05.)** Revision 7 restricts D-17-DB to rows that fixed catalog queries can compute, moves parsed references out of the digest, replaces the hand-written callback list by register `CR17`, completes the expression sources (`ES17`) and dependency classes (`DC17`), binds every NOT-PINNED function whatever its schema, and adds the extension inventory `EX17`.

**What a digest proves.** Equal digests prove only that the canonical datasets defined here are byte-identical between two snapshots. They do **not** prove that the datasets capture every mechanism by which privileges or reachability can change. Completeness rests on the dataset definitions (§8.3.2, §8.3.3), on every component being available (§8.3.6), and on the limitations in §8.3.7, which keep the affected preconditions BLOCKED. No document may claim more.

#### 8.3.1 Role set and scope

- *R* = every row of `pg_catalog.pg_roles` (including predefined `pg_*` roles, platform roles and login roles) plus the pseudo-role `PUBLIC`. Using all roles removes the hand-bound role set of revision 3 (no role can be left out by a binding step).
- **Object-level scope (rewritten C50, C49-M-04).** Scope is decided by pin status, not by schema. An object is in scope when it is NOT-PINNED under the `PIN17` policy and is not temporary (below).
- Function scope *F* = every NOT-PINNED function in `pg_catalog.pg_proc`, **in any schema, including `pg_catalog` and `information_schema`**. Examples from PostgreSQL 17.12 that Revision 6 left unbound: the PL/pgSQL handlers, the Snowball dictionary functions, the `information_schema` helper functions and any extension function installed into `pg_catalog`. *F* gives each of them an `F17` row (definition, owner, `prosecdef`, `proconfig`, ACL) and `X17` rows. PINNED functions have no `F17` row; they are bound only through `server_version_num` (PC-01), which covers pinned objects only and says nothing about extension content (§8.3.7 L-4).
- Relation scope for triggers, expression sources and relation routing = every NOT-PINNED relation in every schema. This includes the system views in `pg_catalog` (among them `pg_timezone_names`, which the guard reads) and in `information_schema`, because PostgreSQL creates them after pinning stops (`initdb.c`).
- Type scope for `IM17` domain defaults and constraints = every NOT-PINNED type. `CB17` covers **all** rows of the catalogs in register `CR17`, pinned or not, except rows whose object, or whose parent relation or type, is out of scope by the next two rules, and except that its `pg_index`, `pg_partitioned_table`, `pg_constraint`, `pg_class`, `pg_foreign_table` and `pg_attribute` rows follow the relation scope.
- **Temporary objects (C50, C49-M-03).** Every object in a schema whose name matches `^pg_(toast_)?temp_[0-9]+$` is excluded from all components, for the evaluating session and all others. Temporary objects of other sessions would otherwise change the digest at any moment. This does not hide a call path from an API role: attaching a function to a temporary table needs EXECUTE on that function, which M-DX already covers, and functions are never found in a temporary schema by an unqualified name. The remaining case, a `SECURITY DEFINER` function located in a temporary schema, is counted in E-17a and must be zero, otherwise UNKNOWN.
- **TOAST (C50, C49-M-03).** Relations in schema `pg_toast` are excluded as separate rows because their names contain OIDs. They are represented through their parent table (§8.3.9 part E).
- Identities use names, never OIDs (OIDs are not stable across restore): schema name, object name, and `pg_get_function_identity_arguments(oid)` for functions. **(C50, C49-M-03.)** For every other object class, and for every dependency target, the identity is the pair (`type`, `identity`) returned by `pg_identify_object(classid, objid, objsubid)`, which PostgreSQL documents as machine-readable and never translated. Catalogs without an OID of their own use the identity of the parent object plus the key fields of §8.3.9.

#### 8.3.2 D-17 components (function execution boundary)

| Component | Canonical dataset (one row per …; columns in this order) | Computed |
|---|---|---|
| `F17` | (Columns extended C47, C46-H-01.) function in *F*: schema, name, identity args, language, `prokind`, `prosecdef`, `provolatile`, `proleakproof`, `proisstrict`, `proretset`, `proparallel`, `proconfig` (stored order), owner name, ACL (see §8.3.4, NULL marker if `proacl` is NULL), `prorettype` (`format_type`), `pg_get_function_result(oid)`, `prosupport` (schema-qualified name with identity args, or `\N` if none), `protrftypes` (`format_type` of each element, stored order, or `\N`), `body_form` (`SQLBODY` if `prosqlbody` is not NULL, else `PROSRC`), `sha256(prosrc)`, `sha256(probin)` or `\N`, `sha256(prosqlbody::text)` or `\N` (stored node tree), `sha256(pg_get_function_sqlbody(oid))` or `\N` (deparsed SQL-standard body), `pronargdefaults`, `sha256(proargdefaults::text)` or `\N` (stored node tree), `sha256(pg_get_function_arguments(oid))` (deparsed argument list with names, modes, types, `VARIADIC` and every `DEFAULT` expression), `fdef_sha256` | DB |
| `X17` | (function in *F*) × (role in *R*): schema, name, identity args, role, `has_function_privilege(role, oid, 'EXECUTE')` | DB |
| `T17` | trigger (including internal) on relation in scope: relation schema, relation name, `relkind`, trigger name, timing (`BEFORE`/`AFTER`/`INSTEAD OF`), level (`ROW`/`STATEMENT`), events (sorted list of `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`), `UPDATE OF` column names (attnum order), `tgenabled`, function schema/name/identity args, `sha256(pg_get_triggerdef(oid))`, `tgisinternal`, constraint name or `\N`, `tgdeferrable`, `tginitdeferred`, `tgoldtable`, `tgnewtable` | DB |
| `TP17` | (relation that has at least one trigger in `T17`) × (role in *R*) × each of `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`: relation schema, name, role, privilege, `has_table_privilege`, and for `INSERT`/`UPDATE` `has_any_column_privilege`; plus, for every `UPDATE OF` column, `has_column_privilege(role, rel, col, 'UPDATE')` as additional rows | DB |
| `ET17` | event trigger: name, event, owner, `evtenabled`, sorted `evttags` or `\N`, function schema/name/identity args | DB |
| `IM17` | (Redefined C50, C49-H-01/M-01/M-02.) Two canonical row kinds, both computed by fixed catalog queries. (1) `SOURCE`: one row per non-NULL slot of the included, non-function sources of register `ES17` (§8.3.10): `row_kind`, source class, source identity, slot, `raw_sha256` = `sha256(<column>::text)`, `deparsed_sha256` = `sha256(<deparser of ES17>)`, `extra_sha256` (the additional deparser digest where `ES17` names one, else `\N`). (2) `DEP`: one row per `pg_depend` row whose (`classid`, `objid`) is an object that has at least one `SOURCE` row, for **every** `refclassid` and **every** `deptype`: `row_kind`, source class, source identity, dependent sub-object name or `\N`, referenced class, referenced identity (`type`, `identity`), `deptype`. Both row kinds have the same number of columns; unused columns are `\N`. The Revision 6 `EDGE` rows, which were extracted from expression text, are **withdrawn from the digest**; references found in text or node trees are layer B evidence (§8.3.12). Trigger→function edges remain in `T17`; `WHEN` expressions are `SOURCE` rows here | DB |
| `PD17` | (C47, C46-H-01; refined C49, C48-M-01; class filter removed C50, C49-M-05.) Every `pg_depend` row with `classid = 'pg_proc'` and `objid` a function in *F*, for **every** `refclassid` and **every** `deptype`: dependent function schema, name, identity args; referenced class name; referenced identity (`type`, `identity`); `deptype`. Register `DC17` (§8.3.11) defines how each class is followed. Pinned references have no `pg_depend` row and therefore no `PD17` row. A function normally has rows for its own schema and language when those are NOT-PINNED | DB |
| `CB17` | (C49, C48-H-01; redefined C50, C49-H-02/M-03.) Canonical catalog callback registry, exactly the rows required by register `CR17` (§8.3.9), including `pg_range`, `pg_transform`, `pg_proc.prosupport` and relation routing. Columns: `row_kind` (`SLOT` or `META`), catalog name, object identity, field name, ordinal (key or array position, `<maptokentype>:<mapseqno>` for `pg_ts_config_map`, attribute-independent fields `\N`), value class (target catalog name for `SLOT`, `literal` for `META`), value (target identity, or literal text), `invocation_class`, `effective_user_frame`. A NULL or zero reference is an explicit row with value `\N`. The last two columns hold only values of vocabulary `c50-ic1` (§5.4.9), as fixed by `CR17` for that field: several values are sorted `COLLATE "C"` and joined by `,`; `META` rows hold `IC-NONE` and `EF-NONE`. An amproc, amop, cast or transform row is identified by the key fields of `CR17`. Digests of `pg_type.typdefaultbin` are repeated here from `IM17` on purpose. No OIDs are serialized | DB |
| `PIN17` | (C49 correction, C48-M-01; target set redefined C50, C49-M-01/L-05.) Canonical columns: `row_kind` (`POLICY`, `EXCEPTION`, `TARGET`), `policy_key`, `policy_value`, catalog class name, name-stable object identity, `PINNED`/`NOT-PINNED`, reason code. POLICY rows bind PostgreSQL major version 17 and `FirstUnpinnedObjectId = 12000`; EXCEPTION rows bind `pg_largeobject`, `pg_namespace.public` and `pg_database`. TARGET rows are the distinct set of (class, identity) that appear as a target in `CB17` `SLOT` rows, `PD17` rows, `IM17` `DEP` rows and the function columns of `F17` (language, result type, `prosupport`). **They come from catalog columns only.** References found in expression text, in node trees or in PL/pgSQL and SQL **string bodies** are not TARGET rows: they are resolved in E-17f, and the same POLICY and EXCEPTION rows are applied to them there (L-13). Functions attached in `T17` and `ET17` are not TARGET rows either; a trigger function is NOT-PINNED exactly when it has an `F17` row. Classification implements PostgreSQL 17 `IsPinnedObject` (`catalog.c`, `REL_17_12`; C49-I-01): OID `< 12000` is pinned except the `pg_largeobject` class, `pg_namespace.public`, and every `pg_database` object, which are NOT-PINNED. OIDs are used only for classification and are never serialized. A target in `PD17` or `IM17` `DEP` that classifies as PINNED contradicts PostgreSQL's own rule and makes the component UNAVAILABLE. Unsupported class/exception = UNKNOWN. This component proves pin status only, not target safety | DB |
| `EX17` | (C50, C49-M-04.) Two row kinds. (1) `EXTENSION`: one row per `pg_extension` row: name, owner, schema, `extversion`, `extrelocatable`, configuration table identities (stored order) or `\N`, `sha256` of the configuration conditions or `\N`. (2) `MEMBER`: one row per `pg_depend` row with `refclassid = 'pg_extension'` and `deptype = 'e'`: extension name, member class, member identity. Member functions are also bound in `F17`/`X17` and callbacks in `CB17`. The version text is what the extension declares; it does not prove the content of its shared library (L-11) | DB |
| `RA` | role in *R* (except `PUBLIC`): name, `rolsuper`, `rolinherit`, `rolcreaterole`, `rolcreatedb`, `rolcanlogin`, `rolreplication`, `rolbypassrls` | DB (shared with D-18) |
| `MG` | `pg_auth_members` row: role name, member name, grantor name, `admin_option`, `inherit_option`, `set_option` | DB (shared) |
| `RC` | (role a in *R*) × (role b in *R*), a ≠ b, `PUBLIC` excluded: a, b, `pg_has_role(a, b, 'MEMBER')`, `pg_has_role(a, b, 'USAGE')`, `pg_has_role(a, b, 'SET')` — only rows where at least one is true | DB (shared) |
| `PA` | (i) `pg_parameter_acl` rows exploded; (ii) per role in *R*: `has_parameter_privilege(role, 'session_replication_role', 'SET')`; (iii) `pg_db_role_setting` rows: database name or `\N`, role name or `\N`, `setconfig` (stored order) — this includes `pgrst.*` settings such as `pgrst.db_schemas` and `pgrst.db_pre_request` where they are stored in the database; (iv) values of `shared_preload_libraries`, `session_preload_libraries`, `local_preload_libraries` as returned by `current_setting(name, true)` | DB (shared) |
| `J17` | `pg_cron` job (if the extension is installed): `jobid`, `jobname`, `username`, `database`, `active`, `schedule`, `sha256(command)`; `ABSENT` if neither the extension nor the `cron` schema exists | EXT (read outside the transaction: it is a user table, PC-16) |
| `PX17` | PostgREST exposure as configured on the platform (exposed schemas, extra search path, pre-request function), if not stored in the database; recorded from the platform setting with its source | EXT |
| `PS17` | Database roles used by platform services acting for API callers (Auth, Storage, Realtime, others found), each with the evidence source | EXT |

D-17-DB = digest of `F17, X17, T17, TP17, ET17, IM17, PD17, CB17, PIN17, EX17, RA, MG, RC, PA` (in that order; `PD17` added C47; `CB17` and `PIN17` added C49; `EX17` added C50). D-17-EXT = digest of `J17, PX17, PS17`. D-17 = digest of the two lines `D-17-DB\t<hex>` and `D-17-EXT\t<hex>`. The nested call paths of §5.4.6 are derived from complete function definitions in `F17`, dependency rows in `PD17`, catalog callback mappings in `CB17`, the implicit expression sources and their dependency rows in `IM17`, the pinned-object classification set in `PIN17`, and name resolution in `F17` (all NOT-PINNED functions, all schemas) and `PA` (role/database `search_path` settings). Callback and pin registries are digest components, not reviewer-only annotations (C49, C48-H-01/M-01). The derived paths themselves are not digest components (C50, C49-M-01; §8.3.12).

**`fdef_sha256` (C47, C46-H-01).** The per-function definition digest is SHA-256 over the rendered `F17` row of that function (§8.3.4 rules 2–5) **without** the owner name, the ACL, the two raw node-tree digests (`sha256(prosqlbody::text)`, `sha256(proargdefaults::text)`) and `fdef_sha256` itself. It binds every name-based definition field — including the string body, binary, deparsed SQL-standard body and deparsed argument list with defaults — into one value per function, and is the value to which body reviews (§5.4.6 steps 6–7, E-17f) are tied. Owner and ACL are excluded because they do not change what the body does; they change who runs it, which the matrix re-derives from the full `F17`, `X17` and role components (§5.4.8). The raw digests are excluded so that an OID-only difference after a restore (§9.4) does not by itself invalidate a review; they remain bound in `F17`, so any raw difference is still detected by D-17 and must be explained.

**Raw and deparsed forms (C47, C46-H-01).** `prosqlbody` and `proargdefaults` are stored as `pg_node_tree`. Their raw text (`::text`) is the stored value: it changes with any change of the definition, but it also contains object OIDs, so it changes when a referenced object is recreated or the database is restored (§9.4). The deparsed forms (`pg_get_function_sqlbody`, `pg_get_function_arguments`, both present in PostgreSQL 17 and used by `pg_dump` to recreate functions) are name-based (§8.3.1) and reviewable, and are the text a reviewer reads in E-17f. They omit implicit coercions, so they are a cross-check of the recorded dependency rows, not the source of the edge set (C50, C49-H-01). Both forms are bound; a difference in the raw digest with equal deparsed digest is a difference that must still be explained (§8.3.5), never ignored.

**`pg_proc` column coverage re-check (C47, C46-H-01).** Every column of PostgreSQL 17 `pg_proc` (`src/include/catalog/pg_proc.h`, REL_17_STABLE, read 2026-12-21; source reading, not runtime verification) is either bound by `F17`/`X17`/`PD17` or excluded with a reason:

| `pg_proc` column | Binding in D-17 |
|---|---|
| `oid` | Not bound (identity by name, §8.3.1) |
| `proname`, `pronamespace`, `pronargs`, `proargtypes`, `provariadic` | Identity: schema, name, `pg_get_function_identity_arguments`; `VARIADIC` also in `pg_get_function_arguments` |
| `proowner`, `proacl` | Owner name and exploded ACL in `F17`; effective EXECUTE in `X17` |
| `prolang`, `prokind`, `prosecdef`, `proleakproof`, `provolatile`, `proconfig`, `prorettype` | `F17` (unchanged from revision 4) |
| `proisstrict`, `proretset`, `proparallel` | `F17` (added C47): strictness decides whether the body runs at all on NULL input; set-returning and parallel-safety attributes change how and where calls execute |
| `prosupport` | `F17` (added C47), `PD17` and `CB17` (C50, C49-M-03): the planner calls the support function when it plans a call |
| `protrftypes` | `F17` (added C47), `PD17` (`pg_transform` rows) and `CB17` (`pg_transform` functions; C50, C49-M-03): transform functions run inside procedural-language calls |
| `proallargtypes`, `proargmodes`, `proargnames` | `sha256(pg_get_function_arguments(oid))` and `pg_get_function_result(oid)` in `F17` |
| `pronargdefaults`, `proargdefaults` | `F17` (added C47): count, raw node-tree digest, deparsed digest; references in `PD17` |
| `prosrc`, `probin` | `F17` (unchanged) |
| `prosqlbody` | `F17` (added C47): raw node-tree digest, deparsed digest, `body_form`; references in `PD17` |
| `procost`, `prorows` | **Not bound**: planner cost and row estimates; they can change plan choice but not which code a call executes or under which user. Recorded in E-17a for review, outside the digest |

#### 8.3.3 D-18 components (effective privilege boundary of `public.calendar_events`)

| Component | Canonical dataset | Computed |
|---|---|---|
| `A18` | `relacl` of the table exploded with `aclexplode(coalesce(relacl, acldefault('r', relowner)))`: grantor, grantee (`PUBLIC` for 0), privilege, grantable; plus one row `relacl_is_null` = `t`/`f` | DB |
| `CA18` | per column (attnum order): column name, `attacl` exploded as above or `\N` | DB |
| `EP18` | (role in *R*) × each of `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`: role, privilege, `has_table_privilege` | DB |
| `EC18` | (role in *R*) × (column) × each of `SELECT`, `INSERT`, `UPDATE`, `REFERENCES`: role, column, privilege, `has_column_privilege` | DB |
| `O18` | table owner name; owner's `RA` row duplicated here for readability | DB |
| `RA`, `MG`, `RC` | as in D-17 (same bytes) | DB |
| `SO18` | SET-only paths: pairs (a, b) from `RC` with `SET` true and `USAGE` false, plus the `MG` edges on which they depend | DB (derived; redundant on purpose so that a reviewer sees them) |
| `DA18` | every `pg_default_acl` row: grantor role, schema name or `\N` (global), object type, exploded ACL | DB |
| `TC18` | per role in *R*: `has_table_privilege(…, 'TRIGGER')`, owner-equivalent by `USAGE` (`pg_has_role(role, owner, 'USAGE')`), owner-reachable by `SET`, `rolsuper`, count and sorted identity list of existing `returns trigger` functions the role can EXECUTE, whether it has `CREATE` on any schema — i.e. who can create, alter, enable, disable or drop triggers on the table | DB |
| `SP18` | (schema, every schema except temp/toast) × (role in *R*): schema, owner, role, `has_schema_privilege(…, 'USAGE')`, `has_schema_privilege(…, 'CREATE')` | DB |
| `DB18` | per role in *R*: `has_database_privilege(role, current_database(), …)` for `CREATE`, `TEMPORARY`, `CONNECT` | DB |

D-18 = digest of `A18, CA18, EP18, EC18, O18, RA, MG, RC, SO18, DA18, TC18, SP18, DB18` (in that order). All D-18 components are catalog reads, so D-18 is recomputed in full inside the transaction.

#### 8.3.4 Canonical serialization

**C50 dataset version.** All components of D-17 and D-18, including unchanged legacy components, use dataset-definition version `c50-v4`. The component header is `#<component-id>\tc50-v4\t<column names joined by TAB>`. The versions `c49-v3`, `c47-v2` and `c45-v1` are historical only and are never compared byte-for-byte with C50 datasets. The changed definitions of `F17`/`X17` scope, `T17`, `IM17`, `PD17`, `CB17` and `PIN17` and the new `EX17` require a fresh digest baseline. No digest is carried forward from an earlier revision; none was ever computed.

1. **Session settings** (P0, P3 and P4 identical): `TimeZone = 'UTC'`, `DateStyle = 'ISO, YMD'`, `IntervalStyle = 'postgres'`, `extra_float_digits = 1`, `bytea_output = 'hex'`, `standard_conforming_strings = on`, `quote_all_identifiers = off` (added C47), `search_path = ''`. P4 sets them with `SET LOCAL` in the transaction. **(C47, C46-H-01.)** The deparsed values in `F17` (`pg_get_function_sqlbody`, `pg_get_function_arguments`, `pg_get_function_result`) and in `T17` (`pg_get_triggerdef`) depend on `search_path` (schema qualification: with `search_path = ''` every object outside `pg_catalog` is printed schema-qualified), `quote_all_identifiers` (identifier quoting), `standard_conforming_strings` (string-literal form) and the date/time/interval/float output settings (constants); all are fixed here, so the deparsed text is a function of the catalog only. **(C50, C49-I-02.)** The same settings apply to every deparser of register `ES17`. Digest input always uses the **default (non-pretty) form**: the `pretty` argument is omitted or `false`. PostgreSQL recommends that form where the text must be interpreted the same way later, and with `pretty = true` some deparsers shorten schema names according to `search_path` (`ruleutils.c`). Pretty output may be stored for reading, in a separate artifact that is never hashed into a component. Raw `pg_node_tree` text (`prosqlbody::text`, `proargdefaults::text`) is the stored value and does not depend on session settings.
2. **Field rendering.** Each field is converted to its PostgreSQL text output under those settings (`t`/`f` for booleans, decimal for integers, array text output for arrays, names unquoted). Then, in this order, backslash → `\\`, TAB → `\t`, LF → `\n`, CR → `\r`. **Digest fields (C47, C46-H-01):** a field written `sha256(x)` is `encode(sha256(convert_to(x, 'UTF8')), 'hex')` computed over the unescaped text value `x` (for `pg_node_tree` columns, `x` is the column cast to `text`); if `x` is NULL the field is `\N`, never the digest of an empty string, so a NULL `prosqlbody` and a non-NULL body cannot collide. `prosrc` is never NULL (catalog `NOT NULL`); an SQL-standard body's `prosrc` is digested as stored (typically the empty string), and `body_form` makes the form explicit.
3. **NULL** is rendered as the two characters `\N`. A text value equal to `\N` is rendered `\\N` by rule 2, so the two cannot collide.
4. **ACL fields** inside `F17`/`CA18` are rendered as the exploded entries `grantee/privilege/grantable/grantor`, sorted `COLLATE "C"`, joined by `,`; a NULL ACL is `\N` (its effective meaning is captured by `X17`/`EC18`).
5. **Row** = rendered fields joined by one TAB, terminated by one LF.
6. **Ordering.** Rows of a component are sorted by the complete rendered row string with `COLLATE "C"` (byte order). This makes ordering independent of database collation and of OIDs.
7. **Component text** = header line `#<component-id>\tc50-v4\t<column names joined by TAB>` LF, followed by the sorted rows. `c50-v4` is the dataset-definition version (earlier values are withdrawn for every component; no digest was ever computed under them); any change to a definition must change it. An empty component is the header line alone (a defined, comparable value; never NULL).
8. **Encoding.** The database encoding must be `UTF8` (PC-03, evaluated before PC-17/PC-18). Component text is converted with `convert_to(text, 'UTF8')` before hashing; client encoding has no effect because hashing is done in the server. Exported canonical text artifacts are stored as UTF-8 without BOM, LF line endings.
9. **Hash algorithm.** SHA-256 (`pg_catalog.sha256(bytea)`, PostgreSQL 11+), rendered lowercase hex with `encode(…, 'hex')`. MD5 is not used in D-17/D-18 (it remains only in the existing PC-10 checks for continuity with revision 1–3 values).
10. **Aggregate digest.** For a digest over components *c1…cn* in the stated order: the lines `<component-id>\t<row count>\t<component sha256 hex>` LF, concatenated, hashed with SHA-256. A component that is `ABSENT` has row count `0` and digest literal `ABSENT`; `UNAVAILABLE` has row count `-1` and digest literal `UNAVAILABLE` (§8.3.6).
11. **Canonical rows only (C50, C49-M-01).** A D-17-DB or D-18 row may contain only: a catalog column value; the output of a PostgreSQL function named in §8.3.2, §8.3.3, §8.3.9 or §8.3.10; a digest of either; or a literal fixed by a register. Nothing obtained by parsing expression text, node trees or function bodies, and no reviewer judgment, may enter a row. A value that cannot be computed this way makes the component UNAVAILABLE; it is not estimated.
12. **Closed vocabularies (C50, C49-M-03).** `invocation_class` and `effective_user_frame` accept only the values of `c50-ic1` (§5.4.9), and `row_kind`, reason and field names only those of §8.3.2, §8.3.9 and §8.3.10. Any other value raises the component-unavailable failure.
13. **Unresolvable values (C50, C49-M-01/L-03).** If a deparser or `pg_identify_object` returns NULL or fails for an existing, non-NULL source or target, the component is UNAVAILABLE. The marker `\N` is reserved for a source value that is really NULL or zero.
14. **Duplicates (C50).** Rows of a component are distinct after rendering, except in `J17`. `pg_depend` can contain repeated rows; they are collapsed before counting and hashing.

Design listing (illustrative, read-only, **not executed**; shows the pattern for one component; no function or temporary object is created, the escaping expression is written inline):

```sql
-- DESIGN LISTING — D-18 component RA — READ-ONLY — NOT EXECUTED
-- e(x) below stands for the inline expression
--   coalesce(replace(replace(replace(replace(x, '\', '\\'), E'\t', '\t'), E'\n', '\n'), E'\r', '\r'), '\N')
with r as (
  select e(rolname::text) || E'\t' || e(rolsuper::text) || E'\t' || e(rolinherit::text) || E'\t' ||
         e(rolcreaterole::text) || E'\t' || e(rolcreatedb::text) || E'\t' || e(rolcanlogin::text) || E'\t' ||
         e(rolreplication::text) || E'\t' || e(rolbypassrls::text) || E'\n' as line
  from pg_catalog.pg_roles
)
select count(*) as row_count,
       encode(pg_catalog.sha256(convert_to(
         '#RA' || E'\t' || 'c50-v4' || E'\t' ||
         array_to_string(array['rolname','rolsuper','rolinherit','rolcreaterole','rolcreatedb',
                               'rolcanlogin','rolreplication','rolbypassrls'], E'\t') || E'\n' ||
         coalesce(string_agg(line, '' order by line collate "C"), ''), 'UTF8')), 'hex') as component_sha256
from r;
```

#### 8.3.5 Comparison procedure

1. Compare the top-level digests (D-17 or D-18) as byte-equal lowercase hex strings. Equal → the component datasets are identical.
2. If different, compare component digests in order to find every differing component; then diff the stored canonical text artifacts of those components between the two snapshots (artifacts contain catalog metadata and digests only, never `prosrc` text or table row data).
3. P3 compares #2 with #1 (stop on any difference, §7.1.1); for D-17-EXT, also #2b with #1 immediately before `BEGIN` and, after `COMMIT`, #4 with #1 (§8.3.8; C47, C46-M-01). P4 compares each component digest computed in the transaction with the literal bound from #1, so the failure message can name the first differing component. P5 compares M1 with M0-final and accepts only the §9.3 item 6 delta.
4. A comparison involving any `UNAVAILABLE` component is never "equal": the result is BLOCKED.

#### 8.3.6 Unavailable components

- A component is **UNAVAILABLE** if its source cannot be read completely by the evaluating role: an `insufficient_privilege` error, a source that exists but is filtered (for example row-level security on `cron.job`, which `pg_cron` documents as showing a non-superuser only its own jobs), a platform setting that cannot be obtained with its source, a deparser or identity function that returns NULL or fails for an existing source (rule 13 of §8.3.4; C50), or a read of a restricted setting (for example a preload-library setting that requires `pg_read_all_settings`) that errors or returns NULL. Inside the transaction such errors must be trapped by the precondition block and converted into the component-unavailable failure below, not left to abort with an unrelated message.
- A component is **ABSENT** only if a proof query shows its source does not exist (for example `pg_cron` not in `pg_extension` and no `cron` schema). ABSENT is a comparable value; if the source appears later, the digest changes.
- Any UNAVAILABLE component makes the precondition **BLOCKED** at P0 and P3, and raises `C41 precondition failed: PC-17|PC-18: component unavailable: <id>` at P4. It is never replaced by a guess, by documentation, or by the previous snapshot's value.

#### 8.3.7 Known limitations (not resolved by C45, C47, C49 or C50)

| ID | Limitation | Effect |
|---|---|---|
| L-1 | Platform configuration outside the database (PostgREST exposed schemas and pre-request function when not stored in `pg_db_role_setting`; Auth/Storage/Realtime service behavior; how API keys and JWT `role` claims map to database roles) | `PX17`/`PS17` must be obtained from the platform with a recorded source; if not obtainable → UNAVAILABLE → PC-17 BLOCKED. The JWT role choice is bounded in-database by `RC` (roles `authenticator` can `SET ROLE` to) |
| L-2 | `cron.job` visibility for a non-superuser evaluating role | `J17` UNAVAILABLE unless completeness is shown → PC-17 BLOCKED (TQ-06) |
| L-3 | Dynamic SQL, C-language or otherwise unreviewable function bodies | Digest binds the bytes, but nested-path closure cannot be derived → matrix rows UNKNOWN → PC-17 BLOCKED until a recorded review bounds them |
| L-4 | Superuser and platform-operator actions, including replacing or altering a **pinned** function | Not detectable by D-17/D-18 beyond `server_version_num`; governance (§5.2). (Clarified C50, C49-M-04.) This limitation covers pinned functions only. NOT-PINNED functions in `pg_catalog` are bound in `F17`, so a change to them is detected |
| L-5 | Server hooks and preloaded libraries that alter privilege or role semantics (platform extensions) | `PA` records the library settings if readable; their behavior is not captured. If the settings are unreadable → UNAVAILABLE → BLOCKED (TQ-08). Their effect on reachability is UNKNOWN until documented and assessed |
| L-6 | Authentication layer (who can log in as which role, `pg_hba`, passwords) | Outside the database catalogs; governance |
| L-7 | (Revised C47, C46-M-01.) Changes to EXT components between P3 and P4 | Not re-checkable inside the transaction. The revision 4 reliance on the same-session-window rule is withdrawn. The interval is controlled by EXT-C1…EXT-C4 (§8.3.8): freeze, re-read immediately before `BEGIN` (#2b), re-read immediately after `COMMIT` (#4), change-log corroboration. Residual: a change made and reverted entirely between #2b and #4 is detectable only by EXT-C4; if EXT-C4 is UNAVAILABLE that residual stays visibly OPEN and PC-17-EXT BLOCKED (R-25, TQ-09) |
| L-8 | Name-based identity | Dropping and recreating an object with an identical definition yields the same digest. Intended: the datasets describe behavior, not object history. Exception (C47; extended C50, C49-L-04): raw node-tree digests contain OIDs and do change in that case. They occur in `F17` (`prosqlbody`, `proargdefaults`), in `IM17` `SOURCE` rows (`raw_sha256`) and in `CB17` (`typdefaultbin`). Names of internal foreign-key triggers in `T17` also contain an OID. See §9.4 for how such a difference is explained |
| L-9 | (C49, C48-H-01; revised C50, C49-H-01/H-02.) Calls that are not ordinary function references in `pg_depend`: the kinds UR-1…UR-8 of §8.3.12 | `CB17` records every callback slot and selector of register `CR17`; `IM17` and `PD17` record dependency rows for every class; the type closure TC adds type-driven calls; `PIN17` classifies targets. Each edge is followed and included in the matrix. Any missing slot, ambiguous identity or unsupported callback source makes the path UNKNOWN → PC-17 BLOCKED |
| L-10 | (C49, C48-H-01; revised C50, C49-H-02.) Extension-defined callback registries, and PostgreSQL 17 callback sources outside register `CR17` | **Core catalogs:** the register is re-derived from the headers of the server's exact version by the count in §8.3.9; a different result blocks PC-17. **Extensions:** their catalogs are inventoried from `EX17` and documented callback semantics, and their rows are added to the versioned register before affected paths are classified. If the registry set or semantics cannot be established, affected paths are UNKNOWN → PC-17 BLOCKED |
| L-11 | (C50, C49-M-04.) Content of shared libraries: C-language functions, and the function pointers returned by access-method, foreign-data-wrapper and table-sample handlers | `F17` binds `prosrc` and `probin`, and `EX17` binds the declared version, but neither proves the library's bytes. A path through a NOT-PINNED C function is UNKNOWN under L-3 until a recorded review bounds it |
| L-12 | (C50, C49-H-01.) No validated method for reading references from stored node trees | NT (§8.3.12) is proposed only. Until RH-12(u) has passed and a reviewer has accepted it, sources that may contain a pinned implicit cast or an I/O cast are UNKNOWN → PC-17 BLOCKED (TQ-11) |
| L-13 | (C50, C49-L-05.) Pinned references inside PL/pgSQL and SQL string bodies | PostgreSQL records nothing about them, so they are outside `PIN17` TARGET rows. They are found only by the body review tied to `fdef_sha256`, which applies the `PIN17` policy to each callee. The digest detects a changed body, not a mistake in the review |

These limitations mean PC-17 may remain BLOCKED even after evidence collection. Accepting any named residual limitation would be a Founder decision; none is made or proposed here.

#### 8.3.8 External-component consistency control EXT-C between P3 and P4 (C47, C46-M-01)

**Problem.** The external part of D-17 (D-17-EXT: `J17`, `PX17`, `PS17`) cannot be recomputed inside the application transaction: `J17` is a user table outside the PC-16 read scope and subject to visibility limits (§8.3.6), and `PX17`/`PS17` are platform settings read outside the database. Revision 4 compared them at P3 and relied on P3 and P4 taking place in the same session window. That shortens the interval but does not prevent a platform change inside it, so it is not a control (C46-M-01). Revision 5 defines the control below. Every part is a requirement on a future, separately authorized apply; none is performed, scheduled or authorized by this document, and the accountable owner is named only in that future apply authorization.

| ID | Control | Evidence recorded in the PER (E-17l) | Result rule |
|---|---|---|---|
| EXT-C1 | **Platform configuration freeze (preventive).** A written freeze declared before P3 starts by an accountable owner named in the apply authorization, covering every source of `J17`, `PX17` and `PS17`: project API/PostgREST settings (exposed schemas, extra search path, pre-request function), Auth, Storage, Realtime and other platform-service settings that determine database roles, `pg_cron` jobs and extension enablement, project roles and API keys, and every integration or automation (CI, scheduled deploy, third-party integration) able to change them. It runs from the start of the P3 external read until EXT-C3 and the EXT-C4 extract are complete. The freeze record lists every account and automation that holds rights to change those settings at freeze start, and how each is held off for the window. | Freeze record: accountable owner, start and end (UTC), scope list, actor list, hold-off method per actor | PASS only if the actor list is complete and every actor is held off. An actor that cannot be listed or held off, including platform-initiated changes the owner cannot rule out, makes EXT-C1 **BLOCKED** |
| EXT-C2 | **Attested re-read immediately before P4 (#2b).** After M0-final, as the last action before `BEGIN` and in the same operator session, read the external components again and compute D-17-EXT #2b. The interval from the end of the #2b read to `BEGIN` is recorded. Proposed bound: 5 minutes (Technical Lead proposal for C48 review; not a Founder decision). | D-17-EXT #2b with every component digest and canonical text; UTC timestamps of read end and `BEGIN`; operator attestation that EXT-C1 is still in force | PASS iff #2b = #1 byte-equal, no component UNAVAILABLE, interval within the bound. Otherwise stop before `BEGIN`; P3 restarts with a new snapshot (§7.1.3) |
| EXT-C3 | **Re-read immediately after `COMMIT` (#4).** As the first action of P5, before IM cases or any other activity, read the external components and compute D-17-EXT #4. | D-17-EXT #4 with component digests; UTC timestamps | #4 = #1 → PASS. #4 ≠ #1, or any component UNAVAILABLE → **incident**: the migration committed while the external boundary could have differed from the reviewed one; stop Cloud writes for the environment, run M-R (§9.4), re-derive the §5.4.7 matrix for every changed component, and route to the Founder (§11 reverse-forward exists; nothing is decided here) |
| EXT-C4 | **Change-log corroboration (detective for the bracketed window).** Where the platform keeps a change or audit log for project settings, jobs and roles (TQ-09), attach the extract for the window from the start of the #2b read to the end of the #4 read, showing no change to any external source. | Log extract with its source, coverage and retrieval time, or a recorded statement that no such log exists or that it does not cover a named source | PASS if the log covers every external source and shows no change; FAIL if it shows a change (→ EXT-C3 incident handling); UNAVAILABLE if no log exists or coverage is incomplete |

**What EXT-C proves and does not prove.** Equality of #1, #2, #2b and #4 shows the external datasets were identical immediately before and immediately after the transaction. It does not by itself exclude a change made and reverted entirely between #2b and #4. EXT-C1 is the preventive control for that window and EXT-C4 the only detective one. No part of EXT-C is runtime-verified; whether the platform offers a suitable log is unknown (TQ-09).

**PC-17-EXT result (§8.1).** Before P4: PASS only if EXT-C1 PASS, EXT-C2 PASS, and the EXT-C4 log source has been identified and shown to cover every external source (TQ-09). If EXT-C4 is UNAVAILABLE, the change-and-revert residual (L-7) stays visibly **OPEN** and PC-17-EXT is **BLOCKED**; accepting that named residual would be an explicit Founder decision, which is not made, proposed or implied here. After P4: the apply is accepted only if EXT-C3 PASS and the EXT-C4 extract for the window PASS.

**Interaction with `PA`.** If TQ-07 shows that the PostgREST settings are stored in `pg_db_role_setting` (`pgrst.*`), they are already part of `PA` and therefore of D-17-DB, which P4 recomputes inside the transaction; `PX17` then records only the platform-side remainder. Moving any other external component into the database so that P4 can recompute it is a possible alternative, but it would change PC-16 and §8.3.6 and is adopted only after independent review; none is adopted here.

#### 8.3.9 Callback coverage register `CR17` (C50, C49-H-02, C49-M-03)

`CR17` replaces the hand-written catalog list of Revision 6. It defines which `CB17` rows must exist. Version: **`cr17-1`**, derived from the catalog headers of PostgreSQL 17.12 (tag `REL_17_12`, commit `702b3dc86d35bcc08c8e23cffa3c4d9fe9d32c85`).

**How the inventory was derived, so that a reviewer can repeat it.** In `src/include/catalog/`, the pattern `BKI_LOOKUP(pg_proc)` or `BKI_LOOKUP_OPT(pg_proc)` over `pg_*.h` returns **43 columns in 16 headers**. The same headers declare 35 columns of type `regproc`; every one of them is among the 43. The table accounts for all 43. A repeat that returns another set makes `CR17` out of date and PC-17 BLOCKED.

```text
grep -nE 'BKI_LOOKUP(_OPT)?\(pg_proc\)' src/include/catalog/pg_*.h      # 43 lines, 16 files
grep -nE 'BKI_LOOKUP(_OPT)?\((pg_operator|pg_opclass|pg_opfamily|pg_am|pg_language|pg_ts_[a-z]+|pg_foreign_[a-z_]+)\)' src/include/catalog/pg_*.h      # selector columns
```

**A. Catalogs with function-reference columns.** `SLOT` fields become `CB17` rows with a target. `META` fields become `CB17` rows with a literal value. Digest fields of option text are used so that option values, which may contain credentials, are never written to an artifact.

| Catalog (header) | Identity / key | Function slots (count) | Selector `SLOT` fields and `META` fields | Invocation class → frame | Tests |
|---|---|---|---|---|---|
| `pg_type` (`pg_type.h`) | type identity | `typinput`, `typoutput`, `typreceive`, `typsend`, `typmodin`, `typmodout`, `typanalyze`, `typsubscript` (8) | SLOT: `typelem`, `typarray`, `typrelid`, `typbasetype`, `typcollation`. META: `typtype`, `typcategory`, `typispreferred`, `typisdefined`, `typdelim`, `typnotnull`, `typtypmod`, `sha256(typdefault)`, raw and deparsed digests of `typdefaultbin` | the four I/O slots: IC-IO, and IC-DDL → EF-CUR; `typmodin`: IC-DDL, IC-QUERY → EF-CUR; `typmodout`: IC-QUERY → EF-CUR; `typanalyze`: IC-MAINT → EF-RELOWNER; `typsubscript`: IC-QUERY, IC-DML → EF-CUR | RH-12(a), (i) |
| `pg_range` (`pg_range.h`) | range type identity | `rngcanonical`, `rngsubdiff` (2) | SLOT: `rngsubtype`, `rngmultitypid`, `rngcollation`, `rngsubopc` | both slots: IC-QUERY, IC-DML, IC-IO, IC-PLAN → EF-CUR, and IC-MAINT → EF-RELOWNER | RH-12(m) |
| `pg_operator` (`pg_operator.h`) | operator identity with operand types | `oprcode`, `oprrest`, `oprjoin` (3) | SLOT: `oprleft`, `oprright`, `oprresult`, `oprcom`, `oprnegate`. META: `oprkind`, `oprcanmerge`, `oprcanhash` | `oprcode`: IC-QUERY, IC-DML, IC-PLAN → EF-CUR, IC-MAINT → EF-RELOWNER, IC-RI → EF-RIOWNER and EF-CUR; `oprrest`, `oprjoin`: IC-PLAN → EF-CUR | RH-12(b), (j), (k), (n) |
| `pg_cast` (`pg_cast.h`) | (source type, target type) | `castfunc` (1) | SLOT: `castsource`, `casttarget`. META: `castcontext`, `castmethod` | IC-QUERY, IC-DML, IC-PLAN → EF-CUR, IC-MAINT → EF-RELOWNER, IC-RI → EF-CUR | RH-12(c), (h), (i), (l) |
| `pg_am` (`pg_am.h`) | access-method name | `amhandler` (1) | META: `amtype` | IC-QUERY, IC-DML, IC-PLAN, IC-DDL → EF-CUR, IC-MAINT → EF-RELOWNER | RH-12(c) |
| `pg_amproc` (`pg_amproc.h`) | (operator family, left type, right type, support number) | `amproc` (1) | none beyond the key | IC-QUERY, IC-DML, IC-PLAN → EF-CUR, IC-MAINT → EF-RELOWNER | RH-12(c) |
| `pg_aggregate` (`pg_aggregate.h`) | aggregate function identity (`aggfnoid`) | `aggfnoid` (key), `aggtransfn`, `aggfinalfn`, `aggcombinefn`, `aggserialfn`, `aggdeserialfn`, `aggmtransfn`, `aggminvtransfn`, `aggmfinalfn` (9) | SLOT: `aggsortop`, `aggtranstype`, `aggmtranstype`. META: `aggkind`, `aggnumdirectargs`, `aggfinalextra`, `aggmfinalextra`, `aggfinalmodify`, `aggmfinalmodify`, `sha256(agginitval)`, `sha256(aggminitval)` | component slots: IC-QUERY → EF-CUR; `aggsortop`: IC-NONE → EF-NONE (planner redirects MIN/MAX to this operator, which is then followed) | RH-12(c) |
| `pg_language` (`pg_language.h`) | language name | `lanplcallfoid`, `laninline`, `lanvalidator` (3) | SLOT: `lanowner`. META: `lanispl`, `lanpltrusted`, exploded `lanacl` | `lanplcallfoid`: IC-LANG → EF-CALLEE; `laninline`: IC-LANG → EF-CUR; `lanvalidator`: IC-DDL → EF-CUR | RH-12(c), (o) |
| `pg_conversion` (`pg_conversion.h`) | conversion identity | `conproc` (1) | META: `conforencoding`, `contoencoding`, `condefault` | IC-IO, IC-DDL → EF-CUR | RH-12(c) |
| `pg_foreign_data_wrapper` (`pg_foreign_data_wrapper.h`) | wrapper name | `fdwhandler`, `fdwvalidator` (2) | SLOT: `fdwowner`. META: `sha256(fdwoptions)` | `fdwhandler`: IC-QUERY, IC-DML, IC-PLAN → EF-CUR, IC-MAINT → EF-RELOWNER; `fdwvalidator`: IC-DDL → EF-CUR | RH-12(c) |
| `pg_transform` (`pg_transform.h`) | (type, language) | `trffromsql`, `trftosql` (2) | SLOT: `trftype`, `trflang` | IC-QUERY → EF-CUR (frame of the function whose language uses the transform) | RH-12(c) |
| `pg_ts_parser` (`pg_ts_parser.h`) | parser identity | `prsstart`, `prstoken`, `prsend`, `prsheadline`, `prslextype` (5) | none | IC-QUERY, IC-DML → EF-CUR; `prslextype` also IC-DDL → EF-CUR | RH-12(c) |
| `pg_ts_template` (`pg_ts_template.h`) | template identity | `tmplinit`, `tmpllexize` (2) | none | IC-QUERY, IC-DML → EF-CUR; `tmplinit` also IC-DDL → EF-CUR | RH-12(c) |
| `pg_proc` (`pg_proc.h`) | function identity | `prosupport` (1) | SLOT: element types of `protrftypes`, joined to `pg_transform` by (type, `prolang`). **Row rule:** `CB17` has a `pg_proc` row only where `prosupport` is not zero. The value for every function in *F*, including zero, is in `F17` | IC-PLAN → EF-CUR | RH-12(c) |
| `pg_trigger` (`pg_trigger.h`) | (relation, trigger name) | `tgfoid` (1) | Bound in `T17`, not duplicated in `CB17` | IC-TRIG → EF-CUR; internal RI triggers: IC-RI | RH-05, RH-11 |
| `pg_event_trigger` (`pg_event_trigger.h`) | event-trigger name | `evtfoid` (1) | Bound in `ET17`, not duplicated in `CB17` | IC-EVT → EF-CUR | RH-05 |

8 + 2 + 3 + 1 + 1 + 1 + 9 + 3 + 1 + 2 + 2 + 5 + 2 + 1 + 1 + 1 = **43**.

**B. Catalogs with no function column that select which callback runs.** Rows are IC-NONE → EF-NONE, because the selected object is followed through part A. The one exception is `pg_constraint`, whose operators PostgreSQL executes directly.

| Catalog (header) | Identity / key | `SLOT` fields (ordinal) | `META` fields | How the selection resolves | Tests |
|---|---|---|---|---|---|
| `pg_opclass` | operator-class identity with access method | `opcfamily`, `opcintype`, `opckeytype` | `opcdefault` | `opcdefault` decides the class used when none is written; the family leads to `pg_amproc` and `pg_amop` | RH-12(c), (m) |
| `pg_opfamily` | operator-family identity with access method | none | none | Existence row, so that an empty family is visible | RH-12(c) |
| `pg_amop` | (family, left type, right type, strategy) | `amopopr`, `amopsortfamily` | `amoppurpose` | Operator to family, both directions; also gives the hash or merge support used for an operator with `oprcanhash` / `oprcanmerge` | RH-12(c), (n) |
| `pg_index` | index identity | `indclass` and `indcollation` (key position) | `indisexclusion` | Index column to operator class. Predicates and expressions are in `IM17` | RH-12(q) |
| `pg_partitioned_table` | table identity | `partclass`, `partcollation` (key position) | `partstrat` | Partition key to operator class; its support function routes rows | RH-12(r) |
| `pg_constraint` | constraint identity | `conpfeqop`, `conppeqop`, `conffeqop`, `conexclop` (array position) | `contype` | `conpfeqop`, `conppeqop`: IC-RI → EF-RIOWNER, and IC-DDL → EF-CUR for the initial check of a new foreign key (`RI_Initial_Check`). `conffeqop`: IC-RI → EF-CUR (`ri_KeysEqual`). `conexclop`: IC-DML → EF-CUR, IC-MAINT → EF-RELOWNER | RH-12(r) |
| `pg_class` | relation identity | `relam`; `toast_relam` (access method of the TOAST table, `\N` if none) | `relkind` | Relation or index to access method and its handler | RH-12(c) |
| `pg_foreign_table` | table identity | `ftserver` | `sha256(ftoptions)` | Table to server | RH-12(c) |
| `pg_foreign_server` | server name | `srvfdw`, `srvowner` | `sha256(srvoptions)` | Server to wrapper handler | RH-12(c) |
| `pg_attribute` | relation identity, column name | `atttypid` | none | Column types of tables, views and composite types; needed for the type closure of a row type (§8.3.12) | RH-12(i) |
| `pg_ts_config` | configuration identity | `cfgparser` | none | Configuration to parser | RH-12(c), (s) |
| `pg_ts_config_map` | configuration identity, `maptokentype`, `mapseqno` | `mapdict` (ordinal `<maptokentype>:<mapseqno>`) | none | `mapseqno` is the order in which dictionaries are consulted; without both numbers the row has no unique identity | RH-12(c) |
| `pg_ts_dict` | dictionary identity | `dicttemplate` | `sha256(dictinitoption)` | Dictionary to template; the option text is the input of the template's init function | RH-12(c) |

**C. Range types (C49-H-02).** `rngcanonical` and `rngsubdiff`, when not zero, are exact `pg_proc` references and are followed as call edges. `rngsubopc` resolves exactly as PostgreSQL resolves it (`load_rangetype_info`, `typcache.c`): operator class → `opcfamily` and `opcintype` → the `pg_amproc` row (family, `opcintype`, `opcintype`, support number 1) → comparison function. If that row is missing, the path is UNKNOWN. The subtype's own callbacks are followed through its `pg_type` row, and the multirange type through `rngmultitypid`. `CREATE TYPE … AS RANGE` requires both functions to be `IMMUTABLE` and executable by the creator, but `findRangeSubtypeDiffFunction` does not restrict the language, so the target is reviewed like any other function.

**D. Explicit exclusions.**

| Not in `CB17` | Reason |
|---|---|
| `pg_statistic.staop1…5`, `stacoll1…5`, and `pg_statistic_ext_data` | Output of `ANALYZE`. The operators stored there come from the operator classes and `typanalyze` callbacks already bound here, and the rows change whenever statistics are refreshed, which would cause false drift |
| `pg_user_mapping.umserver` | Selects connection options, not a callback. Option values may hold credentials and are not read |
| `pg_collation` | No function column. A collation selects a library provider, not a `pg_proc` entry. Database and column collation remain under PC-04 |
| `pg_opfamily.opfmethod`, `pg_opclass.opcmethod`, `pg_amop.amopmethod` | Part of the identity of the object, not separate rows |
| `aggtransspace`, `aggmtransspace`, `typlen`, `typbyval`, `typalign`, `typstorage`, `typndims` | Size, storage and declaration data. They do not select a function |
| C function pointers returned by handler functions (`amhandler`, `fdwhandler`, table-sample handlers) and server hooks | Not visible in any catalog. See L-3, L-5 and L-11 |

**E. Temporary and TOAST objects (C49-M-03).** The scope rules are in §8.3.1. Temporary objects of every session are outside all canonical components, because rows of other sessions would cause false differences. TOAST tables and their indexes have no rows of their own, because their names contain OIDs. Their owner is the owner of the parent table; `toast_relam` binds their access method; and PostgreSQL creates their index with two fixed built-in operator classes and without expressions (`toasting.c`). E-17a records a count of TOAST indexes that differ from that form, and a count of `SECURITY DEFINER` functions located in temporary schemas. A count other than zero makes the affected paths UNKNOWN.

**F. Completeness claim.** `CR17` is complete for `pg_proc` references declared in the PostgreSQL 17.12 catalog headers, as counted above. It is not a claim about callbacks held only in C code, in hooks, in extensions (L-10) or in a modified Supabase build. Any callback source not listed in part A or B is **UNKNOWN** and blocks PC-17.

#### 8.3.10 Expression-source register `ES17` (C50, C49-M-02)

`ES17` lists every column of type `pg_node_tree` in the PostgreSQL 17.12 catalog headers: **16 columns in 12 headers** (`grep -nE '^\s+pg_node_tree\s' src/include/catalog/pg_*.h`). Version: **`es17-1`**. Every included source produces one `IM17` `SOURCE` row per non-NULL slot, except the two `pg_proc` columns, which `F17` and `PD17` bind. The dependency rows of the object that carries the source are `IM17` `DEP` rows (`PD17` rows for functions).

| # | Source column | Object identity | Deparser (default form, no `pretty` argument set to true) | Dependencies recorded by PostgreSQL under | Evaluated when → class → frame | Tests |
|---|---|---|---|---|---|---|
| 1 | `pg_attrdef.adbin` (default or generated column) | column default identity | `pg_get_expr(adbin, adrelid)` | `pg_attrdef` | INSERT, UPDATE of generated columns, `COPY`: IC-DML → EF-CUR. `ALTER TABLE … ADD COLUMN`: IC-DDL → EF-CUR. Replication apply: IC-REPL → EF-REPL | RH-12(h), (l) |
| 2 | `pg_constraint.conbin` (table `CHECK`, domain `CHECK`) | constraint identity | `pg_get_constraintdef(oid)` | `pg_constraint` | Row write: IC-DML → EF-CUR. Validation: IC-DDL → EF-CUR. Domain check: wherever a value is converted to the domain, including IC-QUERY and IC-IO → EF-CUR | RH-12(j) |
| 3, 4 | `pg_policy.polqual`, `polwithcheck` | policy identity | `pg_get_expr(…, polrelid)` | `pg_policy` (both slots share one object) | IC-QUERY, IC-DML → EF-CUR. Sub-query relations are checked in the relation permission-check frame (§5.4.9) | RH-12(k) |
| 5, 6 | `pg_rewrite.ev_qual`, `ev_action` (views and rules) | rule identity | `pg_get_ruledef(oid)` (one text for both slots) | `pg_rewrite` | IC-QUERY, IC-DML → EF-CUR. Materialized view population and refresh: IC-MAINT → EF-RELOWNER | RH-12(p), (q) |
| 7, 8 | `pg_index.indexprs`, `indpred` | index identity | `pg_get_expr(…, indrelid)`; `pg_get_indexdef(indexrelid)` recorded as a third digest | `pg_class` (the index) | Index maintenance on write: IC-DML → EF-CUR. Planning: IC-PLAN → EF-CUR. Build, `REINDEX`, `VACUUM`, `ANALYZE`: IC-MAINT → EF-RELOWNER | RH-12(q) |
| 9 | `pg_type.typdefaultbin` (domain default) | type identity | `pg_get_expr(typdefaultbin, 0)` | `pg_type` (the same object also carries the type's own callback dependencies; see `DC17` reason ST-5) | IC-DML → EF-CUR; IC-DDL and IC-REPL as for row 1 | RH-12(d) |
| 10 | `pg_trigger.tgqual` (`WHEN`) | trigger identity | `pg_get_triggerdef(oid)`. `pg_get_expr` is not usable: it accepts references to one relation only, while `WHEN` addresses OLD and NEW as two | `pg_trigger` | When the event is considered, before the trigger function is called: IC-TRIG → EF-CUR. **Not** the trigger function's owner, even if that function is `SECURITY DEFINER` | RH-12(r) |
| 11 | `pg_partitioned_table.partexprs` | table identity | `pg_get_expr(partexprs, partrelid)`; `pg_get_partkeydef(partrelid)` recorded as a further digest | `pg_class` (the table) | Row routing: IC-DML → EF-CUR. Planning: IC-PLAN → EF-CUR | RH-12(r) |
| 12 | `pg_statistic_ext.stxexprs` | statistics-object identity | `pg_get_statisticsobjdef(oid)` | `pg_statistic_ext` | `ANALYZE`: IC-MAINT → EF-RELOWNER. Planning: IC-PLAN → EF-CUR | RH-12(q), (r) |
| 13 | `pg_publication_rel.prqual` (row filter) | publication-relation identity | `pg_get_expr(prqual, prrelid)` | `pg_publication_rel` | Logical decoding: IC-REPL → EF-REPL. PostgreSQL 17 rejects user-defined functions, operators, types and collations and non-immutable built-in functions here (`publicationcmds.c`), so a NOT-PINNED callee is itself an anomaly → UNKNOWN | RH-12(r) |
| 14 | `pg_proc.prosqlbody` | function identity | `pg_get_function_sqlbody(oid)` | `pg_proc` | Function call → frame of the function. Bound by `F17` and `PD17` | RH-10(a), RH-12(d) |
| 15 | `pg_proc.proargdefaults` | function identity | `pg_get_function_arguments(oid)` | `pg_proc` | In the caller's frame (§5.4.3 M-IM). Bound by `F17` and `PD17` | RH-10(b), RH-12(d) |
| 16 | `pg_class.relpartbound` | — | — | — | **Excluded.** `transformPartitionBoundValue` (`parse_utilcmd.c`) evaluates each bound to a constant before it is stored, so no stored call remains. The evaluation itself is IC-DDL under the DDL user. If a node-tree inspection ever shows a tag other than constants and the bound containers, this exclusion fails and the source is UNKNOWN | RH-12(r) |

**UNKNOWN conditions for every included source:** the deparser returns NULL for a non-NULL slot, or raises an error; the object's `pg_depend` rows cannot be read completely; an identity cannot be resolved; the bidirectional reconciliation of §5.4.6 leaves an unmatched entry; or the source contains an implicit coercion or a node type that the accepted method of §8.3.12 does not resolve.

**Expression sources without a `pg_node_tree` column.** Text values converted by an input function at run time (`typdefault`, `agginitval`, `aggminitval`) are bound by digest in `CB17`, and the input function is followed. `pg_attribute.attmissingval` holds data, not an expression.

#### 8.3.11 Dependency-class register `DC17` (C50, C49-M-05)

`PD17` and `IM17` `DEP` rows keep **every** `pg_depend` row of the dependent object: no filter on `refclassid` and none on `deptype`. `DC17` (version **`dc17-1`**) says what each referenced class means. A dependency that is not itself a function is never dropped for that reason. A class not listed here is **UNKNOWN**.

| Referenced class | Recorded by (PostgreSQL 17.12) | Followed as |
|---|---|---|
| `pg_proc` | Expression walker (`find_expr_references_walker`, `dependency.c`): function, aggregate, window-function, window-frame and table-sample references, and `regproc` / `regprocedure` constants. `ProcedureCreate`: support function | Call edge to the function; aggregates and table-sample handlers through `CB17`. A constant is a call only if the body calls it dynamically → review |
| `pg_operator` | Walker: operator expressions, row comparison, sort and group clauses, cycle clause, `regoper` constants | `CB17` operator row: `oprcode`, `oprrest`, `oprjoin`; with `oprcanhash`/`oprcanmerge`, commutator and negator, also the `pg_amop`/`pg_amproc` support functions |
| `pg_type` | Walker: types of constants, parameters, coercions, rows and results. `ProcedureCreate`: argument and result types | Type closure TC (§8.3.12) |
| `pg_class` (relation or column) | Walker: relations and columns | A view → its `pg_rewrite` source. A table → its policies, and for writes its triggers, defaults, constraints, index and partition expressions. A foreign table → its handler. A sequence → no function |
| `pg_opfamily` | Walker: row comparison | `pg_amproc` support functions of the family |
| `pg_opclass` | Index and partition-key creation | Operator class → family → support functions |
| `pg_collation` | Walker, index and partition keys | No function. Kept as a fact |
| `pg_ts_config` | Walker: `regconfig` constants | Parser, token map, dictionaries and templates through `CB17` |
| `pg_ts_dict` | Walker: `regdictionary` constants | Template through `CB17` |
| `pg_namespace` | Walker: `regnamespace` constants. `ProcedureCreate`: the function's own schema | No function. Kept as a fact |
| `pg_constraint` | Walker: `ON CONFLICT ON CONSTRAINT`, and functional dependency on a primary key. Trigger creation | The constraint's index and operators through `CB17` |
| `pg_language` | `ProcedureCreate` | Language handlers through `CB17` |
| `pg_transform` | `ProcedureCreate` | Transform functions through `CB17` |
| `pg_extension` (`deptype = 'e'`) | Extension membership | `EX17` |
| `pg_publication`, `pg_policy`, `pg_trigger`, `pg_rewrite`, `pg_statistic_ext`, `pg_attrdef` | Parent or internal rows of the source object itself | No additional call; the object's own row in `IM17`, `T17` or `CB17` covers it |

**Structural reasons.** These are the only reasons for which a catalog edge needs no matching reference inside the expression. The reason code is stored in the derived edge record; the edge is still followed as stated above.

| Code | Edge |
|---|---|
| ST-1 | Function → own schema, language, argument and result types, transforms, support function (`ProcedureCreate`, `pg_proc.c`) |
| ST-2 | Source object → its own parent relation, columns, constraint, function or publication (automatic, internal and partition dependency types, and the whole-table row) |
| ST-3 | Source object → the result type of its expression (`recordDependencyOnSingleRelExpr`, `dependency.c`) |
| ST-4 | Index or partitioned table → operator class and collation of a key; exclusion or foreign-key constraint → operators named in its operator arrays |
| ST-5 | Domain → schema, base type, collation and its own I/O and support functions (`GenerateTypeDependencies`, `pg_type.c`). Each target must equal a `CB17` slot of that domain |
| ST-6 | Any object → its extension |

#### 8.3.12 Evidence layers, derived edges, implicit calls and type closure (C50, C49-H-01, C49-M-01)

**Three layers that are never mixed.**

| Layer | Content | Where it lives | Produced by |
|---|---|---|---|
| A — canonical facts | Rows computed directly from catalog columns and named PostgreSQL functions, under §8.3.4 | D-17-DB components; recomputed in P4 | Fixed queries only. No reading of expression text, no reviewer judgment |
| B — derived reachability edges | One record per call or dependency edge | E-17f, E-17i. **Not** in any digest that P4 recomputes | The procedure of §5.4.6 applied to layer A and to the evidence below |
| C — review records | Body reviews, classifications, explanations | E-17f, E-17i | A named reviewer |

Each layer B record contains: source class, identity and slot; `raw_sha256` and `deparsed_sha256` of the source, or `fdef_sha256`; target class and identity; extraction method (`PD17`, `IM17-DEP`, `CB17`, `TC`, `NT`, `TEXT`, `BODY-REVIEW`); reconciliation outcome (`MATCHED`, `STRUCTURAL:<ST code>`, `PINNED-REFERENCE`, `IMPLICIT`, `UNRECORDED:<UR code>`, `UNKNOWN`); invocation class and frame (§5.4.9); reviewer; snapshot id; method version. A change of any bound digest or identity makes the record invalid (§5.4.8).

**What `pg_depend` and the deparsed text do not show.** Read from PostgreSQL 17.12 source; not executed.

| Code | Call | In `pg_depend`? | In deparsed text? | How it is followed |
|---|---|---|---|---|
| UR-1 | Implicit function cast (`FuncExpr` with `funcformat = COERCE_IMPLICIT_CAST`) | Yes, unless the function is pinned | **No** (`get_func_expr`, `ruleutils.c`) | `IM17-DEP` or `PD17` edge. If pinned: only the stored node tree shows it → NT |
| UR-2 | I/O cast (`CoerceViaIO`), explicit or implicit | Result type only | Implicit form: **no** | Output callback of the source type and input callback of the target type, through `CB17`; node found through NT |
| UR-3 | Operator internals: estimators, hash and btree support, negator or commutator chosen by the planner | Operator only | Operator only | `CB17` operator, `pg_amop` and `pg_amproc` rows |
| UR-4 | `GREATEST`/`LEAST`, row comparison, sorting, grouping, `DISTINCT`, set operations | Operator or family at most; nothing for `GREATEST`/`LEAST` | Syntax only | TC of each type involved |
| UR-5 | Domain constraints and domain default | Domain type only | Domain name only | `IM17` sources of the domain, through TC |
| UR-6 | Built-in functions that pick a callback from the run-time argument type (for example JSON construction, array and record comparison, text conversion) | Built-in function is pinned: no row | Built-in name only | TC of every type that reaches the call |
| UR-7 | Coercions added after the expression was stored (`build_column_default`, `rewriteHandler.c`) | No | No | TC of the column type and of the expression's result type |
| UR-8 | Aggregate components, language handlers, subscript handlers, support functions, transforms | Owning object only | No | `CB17` |

**Type closure TC(T).** A purely catalog-derived over-approximation: it can add edges, never remove them. TC(T) is the smallest set that contains:

1. all function slots of T in `CB17`;
2. for a domain: TC of the base type, its `CHECK` and default sources in `IM17`;
3. for an array: TC of the element type; for a composite type: TC of every column type; for a range: its `pg_range` slots, the comparison function of `rngsubopc` and TC of the subtype; for a multirange: TC of its range type;
4. every operator class for T, or for the base type of T, with `opcdefault` true, with its support functions and the implementation functions of its `pg_amop` operators;
5. the functions, or I/O callbacks, of every `pg_cast` row whose source or target is T.

It is computed to a fixed point over the finite set of types. All members are followed as call edges.

**Node-tree evidence NT.** The implicit calls UR-1 (pinned) and UR-2 can be seen only in the stored node tree (`<column>::text`). PostgreSQL offers no SQL function that lists the references in it. This design therefore **does not claim to have a node-tree parser**, puts nothing derived from node trees into a digest, and defines NT as a **proposed, not validated** evidence method, version `nt-0`:

- **NT-1, tag presence.** The set of node labels in the text, that is, upper-case words directly after `{`. `outNode` writes `{` and the label for every node other than lists and plain values, and `outToken` escapes `{` inside identifiers (`outfuncs.c`), so a node cannot be present without its label. An identifier can at most add a false label, which only causes more scrutiny.
- **NT-2, field reads.** The numbers after the field labels listed below, resolved to catalog identities in the same snapshot.

| Node labels | Fields read | Resolves to |
|---|---|---|
| `FUNCEXPR` | `funcid`, `funcformat` (2 = implicit cast) | function |
| `OPEXPR`, `DISTINCTEXPR`, `NULLIFEXPR`, `SCALARARRAYOPEXPR` | `opno` | operator (UR-3) |
| `ROWCOMPAREEXPR` | `opnos`, `opfamilies` | operators, families |
| `AGGREF`, `WINDOWFUNC` | `aggfnoid`, `winfnoid` | aggregate or window function (UR-8) |
| `COERCEVIAIO` | `resulttype`, and the result type of its argument | UR-2 |
| `ARRAYCOERCEEXPR`, `RELABELTYPE`, `CONVERTROWTYPEEXPR`, `COERCETODOMAIN`, `COERCETODOMAINVALUE` | `resulttype` or `typeId` | TC of the type; the element expression of an array coercion is read like any expression |
| `MINMAXEXPR` | `minmaxtype` | UR-4 |
| `SUBSCRIPTINGREF` | `refcontainertype` | `typsubscript` |
| `SORTGROUPCLAUSE`, `WINDOWCLAUSE`, `CTECYCLECLAUSE`, `SETOPERATIONSTMT` | `eqop`, `sortop`, `startInRangeFunc`, `endInRangeFunc`, `cycle_mark_neop` | operators, functions |
| `INFERENCEELEM`, `ONCONFLICTEXPR` | `inferopclass`, `constraint` | operator class, constraint |
| `TABLESAMPLECLAUSE` | `tsmhandler` | function |
| `CONST`, `PARAM`, `VAR`, `ARRAYEXPR`, `ROWEXPR`, `CASEEXPR`, `CASETESTEXPR`, `COALESCEEXPR`, `FIELDSELECT`, `FIELDSTORE`, `NEXTVALUEEXPR`, `RANGETBLENTRY`, `RANGETBLFUNCTION`, `TABLEFUNC` | type, relation and sequence fields | TC of the type; relation or sequence |
| `QUERY`, `TARGETENTRY`, `FROMEXPR`, `JOINEXPR`, `RANGETBLREF`, `RTEPERMISSIONINFO`, `ALIAS`, `COMMONTABLEEXPR`, `SUBLINK`, `BOOLEXPR`, `NULLTEST`, `BOOLEANTEST`, `CASEWHEN`, `NAMEDARGEXPR`, `COLLATEEXPR`, `GROUPINGFUNC`, `GROUPINGSET`, `SQLVALUEFUNCTION` | none | no call of their own |
| Any other label, including the XML and JSON expression nodes | — | **UNKNOWN** until the list is extended and reviewed |

**When NT may be used.** Only after RH-12(u) has passed in an isolated instance **and** an independent reviewer has accepted the exact method and version. Until both are recorded, every source or SQL-standard body for which the absence of implicit coercions is not otherwise proven is **UNKNOWN**. This has a practical consequence: a stored default such as `bigint … default 1`, which the C17 migration uses for `calendar_events.version`, is expected from source reading to contain a pinned implicit cast that neither `pg_depend` nor the deparsed text shows. PC-17 at P0 is therefore expected to stay BLOCKED until NT, or an equally reviewed alternative, is accepted. RH-12(u) needs its own authorization, and it must come before the P0 matrix can be completed (§13 step 4, TQ-11).

#### 8.3.13 Design listings for the revised components (C50, C49-M-01)

Illustrative, read-only, **not executed**. `e(x)` is the inline escaping expression of §8.3.4. Each listing returns the rows of one component; hashing follows the pattern shown in §8.3.4.

```sql
-- DESIGN LISTING — scope and pin predicates — READ-ONLY — NOT EXECUTED
-- pinned(classid, oid), PostgreSQL 17.12 IsPinnedObject:
--   oid < 12000
--   and classid <> 'pg_catalog.pg_largeobject'::regclass
--   and classid <> 'pg_catalog.pg_database'::regclass
--   and not (classid = 'pg_catalog.pg_namespace'::regclass and oid = 2200)
-- temporary schema:  nspname ~ '^pg_(toast_)?temp_[0-9]+$'
-- TOAST schema:      nspname = 'pg_toast'

-- DESIGN LISTING — PD17 rows — READ-ONLY — NOT EXECUTED
select e(n.nspname::text) || E'\t' || e(p.proname::text) || E'\t' ||
       e(pg_catalog.pg_get_function_identity_arguments(p.oid)) || E'\t' ||
       e(rc.relname::text) || E'\t' || e(i.type) || E'\t' || e(i.identity) || E'\t' ||
       e(d.deptype::text) || E'\n' as line
from pg_catalog.pg_depend d
join pg_catalog.pg_proc p on p.oid = d.objid
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
join pg_catalog.pg_class rc on rc.oid = d.refclassid
cross join lateral pg_catalog.pg_identify_object(d.refclassid, d.refobjid, d.refobjsubid) i
where d.classid = 'pg_catalog.pg_proc'::pg_catalog.regclass
  and p.oid >= 12000
  and n.nspname !~ '^pg_(toast_)?temp_[0-9]+$';

-- DESIGN LISTING — CB17 SLOT rows of pg_range — READ-ONLY — NOT EXECUTED
select 'SLOT' as row_kind, 'pg_range' as catalog, o.identity as object_identity,
       s.field, null::text as ordinal, s.value_class, v.identity as value,
       s.invocation_class, s.effective_user_frame
from pg_catalog.pg_range r
cross join lateral pg_catalog.pg_identify_object('pg_catalog.pg_type'::regclass, r.rngtypid, 0) o
cross join lateral (values
  ('rngsubtype',    'pg_type',      r.rngsubtype,        'IC-NONE', 'EF-NONE'),
  ('rngmultitypid', 'pg_type',      r.rngmultitypid,     'IC-NONE', 'EF-NONE'),
  ('rngcollation',  'pg_collation', r.rngcollation,      'IC-NONE', 'EF-NONE'),
  ('rngsubopc',     'pg_opclass',   r.rngsubopc,         'IC-NONE', 'EF-NONE'),
  ('rngcanonical',  'pg_proc',      r.rngcanonical::oid, 'IC-DML,IC-IO,IC-MAINT,IC-PLAN,IC-QUERY', 'EF-CUR,EF-RELOWNER'),
  ('rngsubdiff',    'pg_proc',      r.rngsubdiff::oid,   'IC-DML,IC-IO,IC-MAINT,IC-PLAN,IC-QUERY', 'EF-CUR,EF-RELOWNER')
) s(field, value_class, target, invocation_class, effective_user_frame)
join pg_catalog.pg_class tc on tc.relname = s.value_class
     and tc.relnamespace = 'pg_catalog'::regnamespace
left join lateral pg_catalog.pg_identify_object(tc.oid, s.target, 0) v on s.target <> 0;

-- DESIGN LISTING — IM17 SOURCE rows of trigger WHEN expressions — READ-ONLY — NOT EXECUTED
select 'SOURCE' as row_kind, 'pg_trigger' as source_class, i.identity as source_identity,
       'tgqual' as slot,
       encode(pg_catalog.sha256(convert_to(t.tgqual::text, 'UTF8')), 'hex') as raw_sha256,
       encode(pg_catalog.sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid), 'UTF8')), 'hex') as deparsed_sha256,
       null::text as extra_sha256   -- the DEP-only columns follow, all \N
from pg_catalog.pg_trigger t
join pg_catalog.pg_class c on c.oid = t.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
cross join lateral pg_catalog.pg_identify_object('pg_catalog.pg_trigger'::regclass, t.oid, 0) i
where t.tgqual is not null
  and c.oid >= 12000
  and n.nspname <> 'pg_toast'
  and n.nspname !~ '^pg_(toast_)?temp_[0-9]+$';
```

The remaining `CB17` and `IM17` rows follow the same two patterns with the fields of §8.3.9 and §8.3.10. The exact text of every query is part of the evidence task and is reviewed before use. RH-12(w) requires two independently written implementations to produce identical bytes; until then, reproducibility is a design property, not a demonstrated one.

## 9. Before/after manifest (C40-M-06)

### 9.1 Method

- Collected only after separate Founder authorization for read-only Development access. All queries read-only; no temporary objects; no data content output except digests.
- Fixed session settings for reproducible text rendering: `TimeZone = 'UTC'`, `DateStyle = 'ISO, YMD'`, `IntervalStyle = 'postgres'`, `extra_float_digits = 1`, `search_path = ''`; for every item that feeds D-17/D-18, the complete §8.3.4 rule 1 set (also `bytea_output = 'hex'`, `standard_conforming_strings = on`, `quote_all_identifiers = off`; C47).
- **Snapshots (defined C43, N-06):**
  - **M0-draft** = the first complete read-only snapshot E-01…E-19, taken before migration drafting. It is the source of the IN-TXN literal values bound into the draft migration and the evidence on which D-C41-01, D-C41-02 and D-C43-01 are recorded.
  - **M0-final** = a fresh complete snapshot E-01…E-19 taken immediately before application (same authorized session window as the apply, after the apply authorization and before `BEGIN`). It is compared item by item with M0-draft. Any difference stops the application: either it is explained and the migration's literals are re-bound and re-reviewed, or it is not explained and the apply is abandoned. M0-final is the baseline for the M1 comparison and for the FRI induction base of existing rows (§4.6).
  - **M1** = after application. **M-IM** (optional) = before and after IM runs.
  - **M-P** = periodic snapshot after application (§9.4). **M-R** = snapshot after any restore, PITR, maintenance or privileged operation touching the database (§9.4).
- **Digests in snapshots (C45, C44-H-02/H-03):** every snapshot that includes E-17 and E-18 also records D-17 (D-17-DB, D-17-EXT and each component digest) and D-18 (and each component digest) per §8.3, together with the full canonical text artifacts, and the snapshot identifier is written into every E-17i matrix row and PER row derived from it. M0-draft produces PC-17/PC-18 evaluation #1, M0-final #2, the application transaction #3 (§7.1.1); D-17-EXT is also read at #2b (immediately before `BEGIN`) and #4 (immediately after `COMMIT`) under EXT-C (§8.3.8; C47, C46-M-01).
- Comparison: every item of M1 must equal M0-final except the expected delta (§9.3). Any unexplained difference fails the audit. **No no-change claim without both snapshots.**

### 9.2 Items

| # | Area | Required evidence |
|---|---|---|
| E-01 | Database | `version()`, `server_version_num`, `getdatabaseencoding()`, `datcollate`, `datctype`, `datlocprovider`, `datlocale`/`daticulocale`, `datcollversion` |
| E-02 | Columns | for every column: `attnum`, `attname`, `format_type`, `attnotnull`, `pg_get_expr(adbin)`, `attcollation` (+ `collname`, `collprovider`, `collisdeterministic`), `attidentity`, `attgenerated`, `attacl` |
| E-03 | Constraints | `conname`, `contype`, `convalidated`, `condeferrable`, `pg_get_constraintdef(oid)` for every constraint on the table and every FK referencing it |
| E-04 | Indexes | `pg_get_indexdef`, `indisvalid`, `indisready`, `indisunique` |
| E-05 | Table | `relowner::regrole`, `relacl`, `relkind`, `relpersistence`, `relispartition`, `relreplident`, `relrowsecurity`, `relforcerowsecurity`; `pg_inherits` both directions; `pg_rewrite` rules |
| E-06 | Policies | `polname`, `polcmd`, `polpermissive`, `polroles::regrole[]`, `pg_get_expr(polqual)`, `pg_get_expr(polwithcheck)` |
| E-07 | Triggers | every trigger on `calendar_events` **and on `learning_plans`** (shared `set_version`): `tgname`, `tgtype`, `tgenabled`, `tgfoid::regprocedure`, `tgattr`, `tgqual`, `tgisinternal`, `tgconstraint`, `tgdeferrable`, `pg_get_triggerdef(oid)` |
| E-08 | Functions (existing two; new one in M1) | `md5(prosrc)`, `sha256(pg_get_functiondef(oid))`, `prolang`, `provolatile`, `prosecdef`, `proconfig`, `proowner::regrole`, `proacl`, `prorettype`, `pronargs`; (C47) `prosqlbody IS NULL`, `pronargdefaults`, `proargdefaults IS NULL`, and the function's `F17` row with `fdef_sha256` |
| E-09 | Default privileges | all `pg_default_acl` rows for schema `public` and global (`defaclnamespace = 0`), with `defaclrole::regrole`, `defaclobjtype`, `defaclacl` |
| E-10 | Roles and replication controls | for `anon`, `authenticated`, `service_role`, `authenticator`, table owner, `current_user`, and every role in the E-18 role set: `rolsuper`, `rolreplication`, `rolbypassrls`, `rolinherit`, `rolcanlogin`; memberships (`pg_auth_members` with `admin_option`, `inherit_option`, `set_option`); `pg_settings` (`context`, `setting`) for `session_replication_role`; `pg_parameter_acl` rows; `has_parameter_privilege(<role>, 'session_replication_role', 'SET')` per role; `pg_db_role_setting` entries |
| E-11 | Event triggers | `pg_event_trigger`: `evtname`, `evtevent`, `evtenabled`, `evtfoid::regprocedure`, function owner and `prosecdef` |
| E-12 | Publication / subscription | `pg_publication_rel` and `pg_publication_tables` membership for the table; `pg_subscription`, `pg_subscription_rel` (existence only) |
| E-13 | Migration history and apply path | full `supabase_migrations.schema_migrations` (version, name; statements digest if available) ordered by version; documented transaction behavior of the authorized apply path |
| E-14 | Data digest (no content) | (Empty-table behavior fixed, C43, N-06.) `count(*)`; `coalesce(encode(sha256(convert_to(string_agg(id::text \|\| ':' \|\| encode(convert_to(timezone,'UTF8'),'hex') \|\| ':' \|\| version::text \|\| ':' \|\| to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US') \|\| ':' \|\| to_char(updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US'), E'\n' order by id), 'UTF8')),'hex'), 'EMPTY')`; plus a whole-row digest of `t::text` per row aggregated the same way under the fixed session settings, also wrapped in `coalesce(…, 'EMPTY')`. `string_agg` over zero rows is NULL; the literal `EMPTY` makes an empty table a fixed, comparable value |
| E-15 | Timezone catalog | `count(*)` and `coalesce(encode(sha256(convert_to(string_agg(name, E'\n' order by name collate "C"),'UTF8')),'hex'), 'EMPTY')` from `pg_timezone_names` (names only; offsets vary with time); presence of `Asia/Ho_Chi_Minh`, `Asia/Saigon`, and the TZ-08 browser-emitted identifiers |
| E-16 | Stored-identifier drift | count of `calendar_events` rows whose `timezone` is not a current catalog member (count only) |
| E-17 | (C43, N-01; restructured C45, C44-H-01, C44-M-01.) Function execution boundary and indirect reachability, all schemas | Collected as the D-17 canonical datasets (§8.3.2) plus the derived matrix. Sub-items: **E-17a** (separated C50, C49-L-02) functions: `F17` with the C47 definition columns (`proisstrict`, `proretset`, `proparallel`, result, `prosupport`, `protrftypes`, `body_form`, raw and deparsed digests of `prosqlbody` and `proargdefaults`, `pronargdefaults`, `fdef_sha256`; plus `procost`/`prorows` recorded outside the digest); callback, pin and extension registries, each with its own columns (§8.3.2): `CB17`, `PIN17`, `EX17`; the reproduced counts of registers `CR17` and `ES17`; the TOAST and temporary-schema counts of §8.3.9 part E; and `X17`, plus, for every function with `prosecdef` or a `session_replication_role` `proconfig` entry, the owner-rights helper columns of the revision 3 listing below (`owner_super`, `owner_replication`, `owner_bypassrls`, `owner_can_set_srr`, `owner_acts_as_table_owner`, `owner_table_trigger`, `owner_table_write`); **E-17b** trigger attachment map (`T17`), rendered as one row per trigger: trigger → triggered relation (schema, name, `relkind`) → timing, level, events, `UPDATE OF` columns, `WHEN` digest, `tgenabled` → trigger function → function owner → `prosecdef`/`proconfig`; **E-17c** invoking roles of each triggering relation (`TP17`: table- and column-level `INSERT`/`UPDATE`/`DELETE`/`TRUNCATE` for every role in *R*); **E-17d** event triggers (`ET17`; E-11 retained); **E-17e** scheduled jobs (`J17`, with the visibility proof of §8.3.6); **E-17f** (rewritten C50, C49-H-01/M-01) derived edge records (layer B, §8.3.12) for every function and expression source on a reachable path: catalog edges from `PD17`, `IM17` `DEP` rows, `CB17` and the type closure TC; references read from string bodies, SQL-standard bodies, argument defaults and expression text; node-tree evidence only under the conditions of §8.3.12; the result of the bidirectional reconciliation BR-1…BR-5 for each source, **listing every unmatched entry**; dynamic-SQL and unresolved-registry flags; every record labelled with source, slot, target, method, invocation class and effective-user frame; every body review tied to `fdef_sha256` and every mapping review to its component digest; **E-17g** PostgREST exposure (`PA` item (iii) and `PX17`); **E-17h** role datasets `RA`, `MG`, `RC`, `PA` (shared with E-18); **E-17i** the §5.4.7 reachability matrix, every row with entry point, invoking role, required privilege, mechanism, trigger/function, effective execution owner, nested path, protected-operation result, classification and evidence reference; **E-17j** (revised C50, C49-M-02) implicit expression sources (`IM17`): every included source of register `ES17`, that is, defaults, generated expressions, table and domain CHECK constraints, policies, index expressions and predicates, view/rule expressions, domain defaults, trigger `WHEN` expressions, partition-key expressions, extended-statistics expressions and publication row filters, each bound by raw and deparsed digests, with all dependency rows of the source object; **E-17k** platform service roles (`PS17`); **E-17l** (C47, C46-M-01) the EXT-C record of §8.3.8 (freeze record, D-17-EXT #2b and #4, change-log extract), collected only at P3/P5 of a separately authorized apply. E-17 is complete for P0 only when every sub-item except E-17l is available (§8.3.6) and E-17i has a classification for every reachable function and every trigger in E-17b |
| E-18 | (C43, N-02.) Table-privilege matrix, memberships and trigger-creation ability | Queries below. (a) `aclexplode(relacl)` rows for `calendar_events`: `grantor::regrole`, grantee (`0` rendered as `PUBLIC`), `privilege_type`, `is_grantable`; and `aclexplode(attacl)` per column. (b) Effective matrix: for each role in the role set *R* and each of `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`: `has_table_privilege(role, 'public.calendar_events', priv)`. *R* = {`anon`, `authenticated`, `service_role`, `authenticator`, table owner, `current_user`} ∪ every grantee in (a) ∪ every role that is a member (direct or transitive) of any of those. (c) For every pair in *R*: `pg_has_role(a, b, 'MEMBER')`, `pg_has_role(a, b, 'USAGE')` and, on PG16+, `pg_has_role(a, b, 'SET')` (the `SET ROLE` path). (d) Table owner, owner attributes. (e) Applicable `pg_default_acl` rows (E-09) for object type `r`. (f) `can_create_trigger(role)` = `has_table_privilege(role, 'public.calendar_events', 'TRIGGER')`, together with whether the role has `CREATE` on any schema (`has_schema_privilege`) or EXECUTE on any existing `returns trigger` function. **(C45, C44-H-03.)** Collected as the D-18 canonical datasets (§8.3.3: `A18`, `CA18`, `EP18`, `EC18`, `O18`, `RA`, `MG`, `RC`, `SO18`, `DA18`, `TC18`, `SP18`, `DB18`) with *R* = all roles plus `PUBLIC`; items (a)…(f) above are subsets of those datasets and their role set is no longer bound by hand |
| E-19 | (C43, N-04.) Restore and replication context | `tgenabled` of every trigger on `calendar_events` and `learning_plans` (same as E-07, recorded separately as the post-restore check value); E-12 publication/subscription facts; the project's backup type and Postgres version string as shown by the platform (physical/PITR versus logical), read-only and only under authorization; the restore path any DR runbook would use. Public documentation is recorded as documentation, never as project evidence |

Design listings for E-17 and E-18 (illustrative, read-only, **not executed**; the exact text is fixed when the evidence task is separately authorized and reviewed). **(C45.)** These revision 3 listings are retained only as helpers: the E-17 listing produces the E-17a owner-rights helper columns; the E-18 (b) listing shows the shape of `EP18`. Neither is the canonical dataset: canonical datasets, role set *R* = all roles, ordering and serialization are defined in §8.3, which supersedes the hand-bound role array and exposed-schema literal below.

```sql
-- DESIGN LISTING — E-17 — READ-ONLY — NOT EXECUTED
with t as (select c.relowner from pg_catalog.pg_class c
           where c.oid = 'public.calendar_events'::pg_catalog.regclass)
select n.nspname as schema, p.proname as name,
       pg_catalog.pg_get_function_identity_arguments(p.oid) as args,
       l.lanname as lang, p.prosecdef, p.proconfig,
       p.proowner::pg_catalog.regrole as owner,
       r.rolsuper as owner_super, r.rolreplication as owner_replication,
       r.rolbypassrls as owner_bypassrls,
       pg_catalog.has_parameter_privilege(p.proowner, 'session_replication_role', 'SET') as owner_can_set_srr,
       pg_catalog.pg_has_role(p.proowner, t.relowner, 'USAGE') as owner_acts_as_table_owner,
       pg_catalog.has_table_privilege(p.proowner, 'public.calendar_events', 'TRIGGER') as owner_table_trigger,
       pg_catalog.has_table_privilege(p.proowner, 'public.calendar_events', 'INSERT,UPDATE,DELETE,TRUNCATE') as owner_table_write,
       pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
       pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_exec,
       pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_exec,
       p.proacl, pg_catalog.md5(p.prosrc) as prosrc_md5,
       n.nspname = any (/* exposed schemas from M0, bound as a literal array */ array['public']::name[]) as exposed
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
join pg_catalog.pg_language l on l.oid = p.prolang
join pg_catalog.pg_roles r on r.oid = p.proowner
cross join t
where p.prosecdef
   or exists (select 1 from pg_catalog.unnest(coalesce(p.proconfig, '{}'::text[])) cfg
              where cfg like 'session\_replication\_role=%')
order by 1, 2, 3;
```

```sql
-- DESIGN LISTING — E-18 (b) — READ-ONLY — NOT EXECUTED
select r.rolname as role, pr.priv,
       pg_catalog.has_table_privilege(r.oid, 'public.calendar_events', pr.priv) as effective
from pg_catalog.pg_roles r
cross join pg_catalog.unnest(array['SELECT','INSERT','UPDATE','DELETE',
                                   'TRUNCATE','REFERENCES','TRIGGER']) as pr(priv)
where r.rolname = any (/* role set R, bound from (a) and memberships */
                       array['anon','authenticated','service_role','authenticator','postgres'])
order by 1, 2;
```

These listings are not complete queries for every E-17/E-18 field. Expected output fields are those named in the table above and in §8.3; no expected values are assumed.

### 9.3 Exact expected delta (M0-final → M1)

1. +1 function `public.guard_sierra_calendar_event_timezone()` with the PC-P04/PC-P06 attributes.
2. +1 trigger `calendar_events_timezone_guard` with the PC-P03/PC-P11 attributes.
3. −1 trigger `calendar_events_validate_timezone`.
4. −1 function `public.validate_sierra_calendar_event_timezone()` (required by this replacement strategy).
5. +1 migration history row for the authorized application (version as assigned by the apply path, §11.3).
6. **(Corrected C45, C44-H-03.)** Revision 3 said E-17 does not change because the new function is `SECURITY INVOKER`. Under the revision 4 datasets the scope is every non-system function and every trigger, so D-17 changes, but only in these rows: `F17` +1 row (guard function) and −1 row (validator function); `X17` +|*R*| rows (guard × every role) and −|*R*| rows (validator × every role); `T17` +1 row (`calendar_events_timezone_guard`) and −1 row (`calendar_events_validate_timezone`); **`PD17` +2 rows** (guard → schema `public`, guard → language `plpgsql`) **and −2 rows** (the same two for the validator). Every other D-17 component (`TP17`, `ET17`, `IM17`, `CB17`, `PIN17`, `EX17`, `RA`, `MG`, `RC`, `PA`, `J17`, `PX17`, `PS17`) is unchanged. **(Corrected C50, C49-M-05/L-05.)** Revision 6 said that `PD17` does not change, which was true only with the old class filter. Without the filter, the rows that PostgreSQL records for a function's own schema and language appear; both objects are NOT-PINNED (`public` by the exception, `plpgsql` because it is created after pinning stops), while the result type `trigger` is pinned and has no row. `PIN17` is unchanged because its TARGET rows come from catalog columns only: the guard's call of `pg_catalog.convert_to` and its reference to `pg_timezone_names` are in a string body and are not TARGET rows, and `public` and `plpgsql` stay in the set through `set_sierra_calendar_version()`. `IM17` is unchanged because neither trigger has a `WHEN` expression, and `CB17` because neither function has a support function. RH-04 must confirm these row counts. **(C47.)** Both the guard and the validator are PL/pgSQL string-body functions without argument defaults, support function or transforms; their `F17` rows carry `body_form = PROSRC`, `\N` for both `prosqlbody` digests and for the raw `proargdefaults` digest, and `pronargdefaults = 0`. D-18: no change in any component. The reachability matrix is re-derived from M1: the guard rows must be NOT-A-PATH (SECURITY INVOKER; its body review lists `pg_catalog.convert_to`, the operators it uses and the view `pg_timezone_names`, whose rule is an `IM17` source, and finds no protected operation; wording corrected C50, C49-L-05) and the validator rows disappear.

Everything else, including E-14 digests, E-15 catalog digest (unless a platform tzdata change is independently explained), event triggers, default privileges, role settings, the E-17 inventory and the E-18 matrix, must be identical. Any other difference fails the audit.

### 9.4 Periodic, post-restore and post-maintenance verification (C43, N-02, N-04)

Runbook requirement proposed by this design (cadence values are Technical Lead proposals subject to the focused review; they are not Founder decisions):

- **M-R (after any restore, PITR, platform maintenance, privileged repair, or any operation by owner or superuser on the database):** before the environment is used again, re-run E-05, E-07, E-08, E-17, E-18 and E-19, and E-14/E-16 where data may have changed. Assert: the trigger set on `calendar_events` equals PC-P03; `tgenabled` of the guard equals the D-C41-01 value (in particular, under B or C it is still `'A'` and was not downgraded by `ENABLE TRIGGER ALL`, §5.6); the guard and `set_version` function attributes equal M1; the E-17 inventory and E-18 matrix equal M1 or every difference is explained and assessed. **(C45, C44-H-03.)** Concretely: D-17 and D-18 are recomputed per §8.3; any component digest that differs from M1 is diffed on its canonical text, and the §5.4.7 reachability matrix is re-derived for every function or trigger the difference touches; a new UNKNOWN or BYPASS-PATH row, or any UNAVAILABLE component, is treated as a mismatch. **(C47, C46-H-01.)** After a restore or PITR, object OIDs may differ, so the raw `pg_node_tree` digests can differ while the deparsed digests are equal. **(Extended C50, C49-L-04.)** This applies to `F17` (`prosqlbody`, `proargdefaults`), `IM17` `SOURCE` rows (`raw_sha256`) and `CB17` (raw digest of `typdefaultbin`). Such a row is explained only if (i) E-19 records the restore; (ii) every other column of the row is equal, including the deparsed digests and, for `F17`, `fdef_sha256`; (iii) all `PD17` rows of the function, or all `IM17` `DEP` rows of the source object, are equal; and (iv) the implicit calls are shown to be equal as well. Condition (iv) is needed because deparsed text omits implicit casts and `pg_depend` omits pinned ones, so equal text does not prove an equal expression: the accepted NT evidence (§8.3.12) must give the same set of target identities in both snapshots, or the source must be proven free of implicit coercions. If (iv) cannot be shown, the difference is unexplained and the dependent rows are UNKNOWN. For internal foreign-key triggers, whose names have the form `RI_ConstraintTrigger_<a or c>_<oid>`, a `T17` difference is explained only if (i) holds, constraint name, relation, function, timing, events and enable state are equal, and the two definition texts are equal after the OID suffix in the trigger name is replaced; E-17b keeps those texts. Every other difference is unexplained. Any deparsed difference is a definition change and returns the dependent matrix rows to UNKNOWN (§5.4.8). Any mismatch is an incident: stop Cloud writes for the environment and escalate; do not "repair" by ad-hoc DDL.
- **M-P (periodic):** the same checks at least every 30 days while the environment holds Member data, before every Gate A/Gate B decision, and before any further migration is applied. A non-governance `TRIGGER` holder (§5.5) makes this the only control on FRI-5 until D-C43-01 is decided and, if applicable, implemented.
- **Restore runbook rule:** any restore procedure for `calendar_events` must state which of the §5.6 paths it uses, whether `set_version` and the guard fire, how drifted identifiers are handled (CA-01), and that M-R is mandatory afterwards.

## 10. Data-lifecycle consequences

1. **Existing rows** are not rewritten, normalized or revalidated. The migration performs no UPDATE.
2. **Drifted identifiers remain editable** in title, description, category, colour, learning-plan link and (where client policy allows) time fields, through UPDATE, PATCH and upsert (IM-04).
3. **Delete and recreate** (contract §6 permits it as not-an-update) is an INSERT and is subject to current-catalog membership. A drifted identifier cannot be re-inserted; the client receives `22023` and follows the fallback picker.
4. **Guest re-import** with a `confirmed_timezone` that has left the catalog fails with `22023`; contract §13.3 "Restart Import with New Timezone" applies. Existing Cloud rows are never retimed.
5. **Restore (corrected, C43, N-04; see §5.6 for the full analysis).**
   - A **full schema-and-data** restore loads rows before the triggers exist: drifted identifiers are restored as dumped and the guard does not reject them; `set_version` does not run. Revision 2's "logical restore with triggers enabled fails for drifted rows" does not apply to this path.
   - A **data-only load into an existing schema with triggers enabled** in origin mode runs the guard's INSERT branch (drifted rows fail `22023`, under any enable mode) **and** `set_version` (every loaded row gets `version = 1` and new `created_at`/`updated_at`). It is never byte-preserving.
   - A data-only load **in replica mode** skips both triggers under option A; under B the guard fires and drifted rows fail `22023`; under C the INSERT check is skipped.
   - `pg_restore --data-only --disable-triggers` (superuser) skips all triggers during the load and then runs `ENABLE TRIGGER ALL`, which leaves the guard at `'O'` even if B or C was chosen (silent downgrade).
   - Supabase platform restores: physical backups/PITR are byte-preserving with no row triggers; the documented Dashboard logical-backup restore runs `psql` as `postgres` with "all triggers" running, and its effect on this table is unresolved (TQ-01). Neither is evidence about this project (E-19).
   - Every privileged restore path is governance-controlled, must not change timezone bytes, and must be followed by the M-R verification (§9.4).
6. These are direct consequences of INSERT-only membership, `set_version` and PostgreSQL restore mechanics, and are consistent with the contract. Whether to also state them in the contract (§4.3/§13.2) or only in a DR runbook is candidate clarification **CA-01**, identified for Founder decision. Whichever is chosen, the text must reflect the corrected items above (C42 N-04). It is not applied here.

## 11. Recovery and migration history (C40-M-07)

### 11.1 Reverse-forward strategy

- A committed migration is part of the database's history. Editing or deleting its source file changes nothing in the database, and `supabase_migrations.schema_migrations` would still record it. Rollback after commit therefore means a **new forward migration**.
- A reverse-forward migration (working name `restore_calendar_timezone_validator`) must be drafted and independently reviewed **alongside** the forward migration, before the forward migration is applied. Its design: same transaction/lock pattern (§7); exact preconditions that the C41 state is present (PC-P01…PC-P13 values, as extended by C43 and C45); recreate `public.validate_sierra_calendar_event_timezone()` with the exact C17 body (`md5(prosrc)` = `ea76348e…`), same attributes and revokes; recreate `calendar_events_validate_timezone` BEFORE INSERT OR UPDATE; drop `calendar_events_timezone_guard` then its function; postconditions back to the M0 trigger/function state.
- Applying it reintroduces the C40-H-01/H-02 defects and UPDATE-time membership, so it is an incident-only path that needs separate Founder authorization. It is not created by C41.

### 11.2 Ambiguous application result

An apply call that times out, loses its connection, or returns an unclear status is **ambiguous**. Procedure:

1. Do not retry automatically. Do not run `migration repair` or `db push`.
2. Read back, read-only: `supabase_migrations.schema_migrations` (all rows); `pg_trigger` for the table; `pg_proc` for the old and new functions; `pg_stat_activity` / `pg_locks` for a still-running apply session.
3. Classify: (a) applied with history row → run M1 and IM; (b) catalog shows C41 state but no history row → stop, report, escalate for a reviewed reconciliation decision; (c) catalog shows M0 state and no history row → not applied; a new attempt needs fresh Founder authorization; (d) anything else (mixed state, extra objects) → stop, report, no further writes.
4. Record the read-back output in the apply report before any further action.

### 11.3 Filename versus remote history version

- Local file: `supabase/migrations/<UTC YYYYMMDDHHMMSS>_guard_calendar_event_timezone.sql`, timestamp later than `20261220041200`.
- The authorized apply path has previously recorded its own remote versions (`20261219090000` → `20261219172727`; `20261220041200` → `20261220090627`). The same is expected. The apply report must record the mapping: local filename, local blob, remote version, remote name, apply timestamp.
- Do not rename local files or rewrite remote history to make them match. A future reconciliation of the local/remote convention is a separate reviewed decision (C23).

## 12. IM-01…IM-12 acceptance matrix (C40-M-05)

**Binding (updated C43, N-08e).** Each case maps to the minimum checklist of the D03 test plan, §6 ("SQL migration tests"), at blob `9668050ed4ac9e7800b560674cff9536d1464852` (C43 revision; before C43 the binding was `56899aa5f40c32a6c97cac975065d2b73eecded9`, whose §6 checklist text is unchanged). The C43 plan revision now binds back to this matrix: plan §6 names "C39 forward SQL design, Revision 3" as the authoritative IM-01…IM-12 sub-case matrix and records the adopted `PZ001` / `Calendar event timezone is immutable` contract. Because two files cannot contain each other's blob, the plan names this document by path and revision, and the exact blob of this revision is recorded in the C43 remediation record, the checkpoint and the C43 review prompt. Items are labelled here:
TP6-a INSERT-only membership; TP6-b invalid INSERT 22023; TP6-c unchanged-zone UPDATE skips catalog check; TP6-d byte-exact immutable value; TP6-e changed value rejected; TP6-f direct authenticated API rejection; TP6-g distinct stable immutability SQLSTATE/message; TP6-h deterministic trigger ordering; TP6-i rejected write leaves row unchanged; TP6-j rejected write leaves version unchanged; TP6-k no-op semantics; TP6-l ownership/RLS/CAS unchanged.
Sub-cases (letters) extend IM-01…IM-12 without new top-level IDs, so contract §13.6 Gate A ("IM-01…IM-12 passed") covers all of them. If the test plan is later revised, its new blob must re-bind this matrix.

**Binding status after C45.** The D03 test plan (blob `9668050e…`, unchanged by C45) names "C39 forward SQL design, **Revision 3**" as the authoritative sub-case matrix. Revision 4 changes IM-10h and IM-10i and adds RH-10/RH-11; it changes no other IM case. Under the plan's own rule ("If the design is revised again, this binding must be updated to the new revision before any IM case is executed") the plan must be re-bound to Revision 4, by a Technical Lead clarification that is itself reviewed, **before any IM case is executed**. C45 does not edit the plan, to keep its reviewed state unchanged; the open re-binding is tracked as TR-01 in the C45 record.

**Binding status after C47.** The plan is still unchanged (blob `9668050e…`) and still names Revision 3. Revision 5 changes IM-10h, RH-05 and RH-10 (C46-H-01) and no other IM case. C46 accepted the deferral of re-binding only under the condition that **no IM case is executed using the Revision 3 reference**, and only after (1) the design revision is independently accepted, (2) the plan is re-bound to that accepted revision, (3) the changed reference receives consistency review, (4) the exact plan blob is recorded, and (5) the IM cases are separately authorized. C47 adopts that condition unchanged; TR-01 remains OPEN and C47 does not edit the plan.

**Binding status after C50.** The plan is still unchanged (blob `9668050e…`) and still names Revision 3. Revisions 6 and 7 change RH-12 and the evidence procedure behind IM-10h; Revision 7 also extends RH-02 and RH-10. They change no other IM case. The five conditions of the previous paragraph remain in force; TR-01 remains OPEN and C50 does not edit the plan.

**Environments.** DEV = approved Development project, after separate authorization, disposable fixtures, cleanup evidence. API = authenticated PostgREST/supabase-js calls against DEV, separately authorized. ISO = disposable isolated PostgreSQL 17 instance (same major, ideally same Supabase image), no Development/Production data, no network path to Supabase, created and destroyed for the test. CAT = read-only catalog evidence on DEV.

**Common assertions for every rejected write:** SQLSTATE and message asserted separately and exactly; every column of every targeted row (including `version`, `created_at`, `updated_at`) byte-identical to the pre-statement read; E-14 digest unchanged.

**No case below has been executed. None is claimed to pass.**

| ID | Case | Env | Expected | TP6 |
|---|---|---|---|---|
| IM-01a | INSERT with exact catalog member | DEV | Accepted; `encode(convert_to(timezone,'UTF8'),'hex')` equals sent bytes; `version` = 1 | a, d |
| IM-01b | INSERT of an accepted alias (e.g. `Asia/Saigon` if E-15 shows it is a member; otherwise record NOT APPLICABLE with E-15 evidence) | DEV | Stored verbatim, not canonicalized | a, d |
| IM-01c | Upsert (`ON CONFLICT (id) DO UPDATE`) with a new `id` and a supported identifier | DEV + API | Row inserted; membership applied; stored verbatim | a |
| IM-02a | INSERT absent identifier (1–64 chars) | DEV | `22023` / `Unsupported PostgreSQL timezone identifier`; no row | b |
| IM-02b | INSERT case variant (`asia/ho_chi_minh`) and NFD / leading/trailing-space variants of a member | DEV | `22023`; no row | b, d |
| IM-02c | Upsert with new `id` and absent identifier | DEV + API | `22023`; no row | b |
| IM-02d | INSERT `timezone = NULL` | DEV | `23502`, not `22023` | b |
| IM-02e | INSERT `timezone = ''` | DEV | `23514` (`calendar_events_timezone_length`), not `22023` | b |
| IM-02f | INSERT 65-character value | DEV | `23514`, not `22023` | b |
| IM-03a | UPDATE unrelated field, `timezone` omitted, stored zone in catalog | DEV | Accepted; zone bytes unchanged; `version` +1 exactly; `updated_at` advanced | c, l |
| IM-03b | PATCH unrelated field resending identical `timezone` | DEV + API | Accepted; as IM-03a | c, k |
| IM-03c | Upsert onto existing `id` with identical supported zone and changed title | DEV + API | Accepted as UPDATE; no `22023`; `version` +1 | c |
| IM-04a | ISO: seed a row whose identifier is not a catalog member (see §12.1); UPDATE unrelated field omitting zone, as non-superuser role | ISO | Accepted; zone unchanged; `version` +1 | c |
| IM-04b | ISO: PATCH-equivalent UPDATE resending identical drifted zone | ISO | Accepted | c |
| IM-04c | ISO: upsert onto the drifted row with identical zone | ISO | Accepted as UPDATE; **no `22023`** | c |
| IM-04d | ISO: delete the linked learning plan (`ON DELETE SET NULL`) for a drifted-zone event | ISO | Plan deleted; event updated; no error | c, l |
| IM-04e | ISO: delete and re-INSERT the drifted identifier | ISO | `22023` (documented consequence, §10.3) | a, b |
| IM-04f | ISO: lookup-skip instrumentation where available (`track_functions`, or equivalent); unreliable signals must not be relied on | ISO | Evidence that UPDATE path performs no membership scan, or recorded as not observable | c |
| IM-04g | (C43, N-08a.) ISO: UPDATE that changes the **drifted** stored timezone to a **current** catalog member | ISO | `PZ001` / `Calendar event timezone is immutable` (not `22023`); row and `version` unchanged | e, g, i, j |
| IM-04h | (C43, N-08b.) ISO: upsert (`ON CONFLICT (id) DO UPDATE`) onto the drifted row with a **different** timezone | ISO | `PZ001` (conflict arm runs the UPDATE branch only); row and `version` unchanged | e, g |
| IM-05a | UPDATE zone to a different member | DEV | `PZ001` / `Calendar event timezone is immutable`; row unchanged | e, g, i, j |
| IM-05b | Upsert onto existing `id` with a different zone | DEV + API | `PZ001`; row unchanged | e, g |
| IM-05c | Distinctness: assert `PZ001` ≠ `22023` ≠ `23514` codes and messages in separate assertions | DEV | Distinct | g |
| IM-06 | UPDATE with byte-different variants of the stored zone: case, alias, NFC↔NFD, leading/trailing space | DEV | Each `PZ001`; row unchanged | d, e |
| IM-07a | API PATCH changing zone | API | `code` = `PZ001`, exact `message`; HTTP status recorded (not asserted as distinct) | f, g |
| IM-07b | API upsert changing zone on existing row | API | `code` = `PZ001` | f |
| IM-07c | API INSERT with absent identifier | API | `code` = `22023`, exact message | b, f |
| IM-08a | Rejected single-row UPDATE | DEV | All columns, incl. `version`, `created_at`, `updated_at`, unchanged | i, j |
| IM-08b | Multi-row UPDATE where exactly one row changes zone | DEV | Statement fails `PZ001`; **no** row changed | i, j |
| IM-08c | E-14 digest before and after IM-05…IM-08 rejections | DEV | Identical for untouched fixtures | i, j |
| IM-09a | Rejected INSERT | DEV | No row by `id`; cleanup evidence | b, i |
| IM-09b | Multi-row INSERT with one absent identifier | DEV | No row inserted | b, i |
| IM-09c | (C43, N-05, N-08c.) Mixed-failure multi-row INSERT: row 1 has a 1–64 character non-member timezone; row 2 violates `calendar_events_title_length` | DEV | `23514` (constraint on row 2 raised during execution, before any AFTER guard event), **not** `22023`; no row inserted | b, i |
| IM-09d | (C43, N-05.) Same as IM-09c with row order reversed, and a variant where every row passes constraints but rows 1 and 2 both have non-member timezones | DEV | Reversed order: `23514`; all-pass-constraints variant: `22023` for the first queued failing row; no row inserted in any variant | b, i |
| IM-10a | Catalog: exact trigger set, guard `tgtype` 21, `tgenabled` per D-C41-01, empty `tgattr`, null `tgqual`, not constraint/deferrable; function attributes and ACL (PC-P03…P06) | CAT | Exact match | h |
| IM-10b | ISO: add a test-only BEFORE trigger sorting after `set_version` that rewrites `NEW.timezone` | ISO | UPDATE → `PZ001`; INSERT validates and stores the rewritten final value (proves final-row evaluation) | d, h |
| IM-10c | ISO: test-only AFTER trigger issuing a nested `UPDATE … SET timezone = <other>` on the same row; and a BEFORE trigger attempting a same-row nested update | ISO | Nested change rejected (`PZ001` or `27000`); outer statement rolled back | d, h |
| IM-10d | ISO negative control: same harness without the guard | ISO | Change persists (proves the test can detect failure) | h |
| IM-10e | ISO enforcement boundary: under `session_replication_role = replica`, zone-changing UPDATE with `tgenabled = 'O'` and with `'A'`; with trigger disabled | ISO | `O`: not rejected (documented boundary); `A`: `PZ001`; disabled: not rejected. Results document the boundary; they are not a pass condition for DEV | h |
| IM-10f | CAT: E-10 evidence that `authenticated` and `service_role` cannot set `session_replication_role` or alter the table | CAT | As required by D-C41-01/D-C41-02 | f |
| IM-10g | (C43, N-08d, N-09.) ISO: test-only BEFORE UPDATE trigger that re-executes a same-row `UPDATE … SET timezone = <other member>` and then **returns NULL** | ISO | Outer update skipped for that row **without** `27000`; the nested UPDATE raises `PZ001`; nothing persists. Contrast with IM-10c (trigger returns the tuple → `27000` or `PZ001`) | d, h |
| IM-10h | (C43, N-01; revised C45, C44-H-01; C47, C46-H-01; C50.) CAT: E-17 (all sub-items except E-17l) and the §5.4.7 reachability matrix, derived by the §5.4.6 procedure across every mechanism (M-DX, M-TR, M-ET, M-SJ, M-NC, M-RI, M-IM, M-MT, M-LR, M-PS, M-PO), with the bidirectional reconciliation of step 6 against `PD17`, `IM17` and `CB17` (C50, C49-H-01/H-03) | CAT | Every function and trigger has a matrix row; every body review is tied to the function's current `fdef_sha256`; every row is OUT-OF-BOUNDARY or NOT-A-PATH; no row classified OUT-OF-BOUNDARY on absent direct EXECUTE alone; no unmatched entry left by BR-1…BR-5; any UNKNOWN or BYPASS-PATH row blocks PC-17, D-C41-01 and D-C41-02 until resolved | f |
| IM-10i | (C43, N-02; revised C45, C44-H-03.) CAT: E-18 datasets and D-18; trigger set re-checked | CAT | D-18 equals M1 (byte-equal, no UNAVAILABLE component); trigger set equals PC-P03; every role in `TC18` able to create or alter triggers listed and assessed under §5.5 | f, h |
| IM-11 | Operation scoping (aggregate of IM-01c, IM-03c, IM-04a…c, IM-05b) | DEV + ISO | INSERT checks catalog; UPDATE (incl. upsert conflict arm) never does; changed UPDATE rejects | a, c |
| IM-12a | Non-owner `authenticated` user cannot read/update/delete another user's event | DEV + API | Blocked by RLS | l |
| IM-12b | `anon` cannot read or write | DEV + API | Blocked | l |
| IM-12c | CAS: UPDATE with stale `version` predicate affects 0 rows | DEV + API | 0 rows; no change | l |
| IM-12d | Successful UPDATE increments `version` exactly once | DEV | +1 | l |
| IM-12e | Error precedence: UPDATE changing `user_id` and `timezone` together | DEV | `23514` (identity), not `PZ001` | g, l |
| IM-12f | DB-level no-op: UPDATE setting every column to its current value | DEV | Accepted; guard passes; `version` +1 (DB cannot detect client no-ops; the "no request, no version bump" rule is client behavior verified by TZ-17) | k |

### 12.1 IM-04 isolation procedure

IM-04 must never be simulated on shared Development (no tz directory change, no `DISABLE TRIGGER`, no replica-mode writes there). In ISO: apply C17, D02 and the reviewed C41 migration; seed the drifted row either (i) by inserting under `session_replication_role = replica` or with the guard temporarily disabled using a string that is not a catalog member, then restoring the normal state, or (ii) by inserting a member and then removing that zone file from the ISO instance's own tz directory. Run IM-04 as a non-superuser role with `authenticated`-equivalent grants and RLS. ISO evidence proves trigger logic, not Development catalog contents. If ISO cannot be provided, IM-04 is NOT TESTED and Gate A stays blocked.

### 12.2 Rehearsal items (ISO; required before application is authorized)

| ID | Item |
|---|---|
| RH-01 | Apply the reviewed migration while another session holds a conflicting lock; confirm `55P03` after `lock_timeout`, nothing committed, M0 state intact |
| RH-02 | Measure lock wait and hold duration of the full transaction on a table sized like Development, including the in-transaction PC-17/PC-18 recomputation on a catalog sized like Development (C45). **(C50, C49-L-03.)** Also record from `pg_locks`, just before `COMMIT`, every relation on which the transaction holds a lock and the mode; confirm that all locks other than those on `calendar_events` are `ACCESS SHARE` on user relations or ordinary catalog locks; and run the block while another session holds `ACCESS EXCLUSIVE` on a relation named in a view or SQL-standard body, confirming abort by `lock_timeout` or deadlock detection with nothing committed |
| RH-03 | Measure per-row INSERT cost of the membership scan for single inserts and Guest-import-sized batches; record catalog count |
| RH-04 | Apply the forward migration and then the reverse-forward migration; M-manifests match expectations at each step |
| RH-05 | Precondition negative tests: introduce each drift (extra trigger, changed function body, existing guard name, non-UTF8 database where feasible, **new SECURITY DEFINER function (PC-17), changed table grant (PC-18)**) and confirm `C41 precondition failed` with no change. **Added C45 (C44-H-01/H-03):** for PC-17 — a new trigger on another table pointing at an existing SECURITY DEFINER function; a changed `tgenabled` on another table; a new event trigger; a changed `proconfig`; a new membership granting EXECUTE through `INHERIT`; for PC-18 — a new `SET`-only membership (`INHERIT FALSE, SET TRUE`) into a role holding `TRIGGER`; a column-level `UPDATE` grant; a new `pg_default_acl` row; `CREATE` granted on a schema; a `TRUNCATE` grant through a membership; and an `UNAVAILABLE` component (evaluating role without read access to a restricted setting). **Added C47 (C46-H-01):** for PC-17 — `CREATE OR REPLACE` of a `LANGUAGE sql` function with an SQL-standard body (`BEGIN ATOMIC … END` or `RETURN …`) changing only the body, so that `prosrc` stays unchanged; `CREATE OR REPLACE` of a function changing only an argument default expression (same argument list, a different default that calls another function); each must fail naming PC-17 and component `F17` (and `PD17` where the referenced function or operator changes). Each must fail with the PC id and the component id named |
| RH-06 | (C43, N-04; **mandatory if D-C41-01 = B or C**.) With the guard `ENABLE ALWAYS`, run `pg_dump --data-only` → `pg_restore --data-only --disable-triggers` (as superuser) into the ISO database; confirm the guard did not fire during the load and that afterwards `tgenabled = 'O'` (downgrade); confirm M-R (§9.4) detects it |
| RH-07 | (C43, N-04; required where logical replication or a replica-mode restore path is relevant.) Replica-mode apply: under `session_replication_role = replica`, INSERT a drifted-identifier row and UPDATE a row's timezone, with the guard at `'O'` and at `'A'` (and option C if chosen); record outcomes and `set_version` behavior |
| RH-08 | (C43, N-04.) Full schema-and-data `pg_dump`/`pg_restore` of an ISO database containing a drifted row, with the guard at `'O'` and at `'A'`: confirm rows restored byte-identical (E-14), guard and `set_version` did not fire, and the restored `tgenabled` equals the source (TQ-04) |
| RH-09 | (C43, N-04.) Data-only load into an existing schema with triggers enabled in origin mode: confirm `set_version` resets `version`/`created_at`/`updated_at` (E-14 differs) and drifted rows fail `22023` |
| RH-10 | (C45, C44-H-03.) Digest determinism and sensitivity: compute D-17 and D-18 twice in separate sessions with different client encodings, `lc_*` and `DateStyle` overridden then reset per §8.3.4 and different physical catalog row order (objects created in a different order); confirm byte-identical digests and canonical text; then change one field in each component and confirm only that component digest changes. **Added C47 (C46-H-01), field-level negative tests for `F17`:** (a) SQL-standard body only: replace the body of a `LANGUAGE sql` function written with `BEGIN ATOMIC`, keeping every other attribute; confirm `sha256(prosrc)` is unchanged and that the raw and deparsed `prosqlbody` digests, `fdef_sha256`, the `F17` component digest and D-17-DB change, and that `PD17` changes when the new body references a different function; (b) argument default only: change one `DEFAULT` expression (for example from a constant to a call of another function); confirm `pronargdefaults` is unchanged and that the raw `proargdefaults` digest, the `pg_get_function_arguments` digest, `fdef_sha256`, the `F17` component digest and D-17-DB change, and that `PD17` gains the edge to the called function; (c) for (a) and (b), recompute `F17` with the revision 4 column set (`c45-v1`) and record that it does **not** change, demonstrating the C46-H-01 gap; (d) OID-only change: dump and restore the ISO database and confirm that the raw node-tree digests may change while `fdef_sha256`, the deparsed digests and `PD17` are equal, which is the §9.4 explanation rule; (d, extended C50, C49-L-04) the same dump and restore for `IM17` `SOURCE` rows, a domain default in `CB17` and an internal foreign-key trigger name in `T17`; and a counter-case in which a pinned implicit cast is changed, so that deparsed text and dependency rows are equal but the difference must **not** be explained; (e) a `quote_all_identifiers = on` session without rule 1 settings produces a different deparsed text, and resetting per §8.3.4 restores byte-identical digests |
| RH-11 | (C45, C44-H-01.) Trigger-mediated reachability demonstration: in ISO, a `SECURITY DEFINER` trigger function with EXECUTE revoked from a test role, attached to a test table on which the test role has `INSERT`; confirm the insert fires the function with the owner as `current_user`; confirm the §5.4.6 procedure lists the path as M-TR with the owner as effective execution user and does not classify it OUT-OF-BOUNDARY |
| RH-12 | (C49, C48-H-01/M-01; rewritten C50, C49-M-05.) **Mandatory in P2 (§7.1.1) and §13 step 9.** Callback, reference, pin and effective-user sensitivity. The cases are listed in §12.3. All cases are ISO-only, separately authorized and never executed on Development. **None has been executed** |

### 12.3 RH-12 cases (C50, C49-M-05 and the findings named in each case)

General rules. Each case starts from a recorded D-17-DB and matrix, makes one change, and recomputes both. "Invalidates" means: the named component digest and D-17-DB change, and every dependent matrix row becomes UNKNOWN until it is reviewed again. No case edits a system catalog row directly, changes a system OID or creates a fake PIN row. Cases that need a superuser use one in the isolated instance only. A case that turns out to be infeasible is reported as **NOT TESTED** with the reason, and P2 does not pass until a reviewed replacement exists.

| Case | Fixture and change | Expected result | Finding |
|---|---|---|---|
| (a) Type callbacks | `ALTER TYPE … SET` on a test base type, one property at a time: `RECEIVE`, `SEND`, `TYPMOD_IN`, `TYPMOD_OUT`, `ANALYZE`, `SUBSCRIPT`. For `typinput`/`typoutput`, which `ALTER TYPE` **cannot** change: drop and recreate the test type under the same name with a different input or output function, for example declared over existing built-in C functions | `CB17` invalidates. In the recreated case the type identity is unchanged | C49-M-05 |
| (b) Estimators | `ALTER OPERATOR … SET (RESTRICT = …)`, then `(JOIN = …)` | `CB17` invalidates although operator identity, caller `F17` and the relevant `PD17` row are unchanged | C48-H-01 |
| (c) Other callback catalogs | One change each: operator-family support function (`ALTER OPERATOR FAMILY … DROP/ADD FUNCTION`); default operator class; cast (drop and recreate); aggregate (`CREATE OR REPLACE AGGREGATE`), including `SORTOP`; language handler; conversion; foreign-data wrapper handler, server and foreign table; text-search parser, template, dictionary options, dictionary **order** within one token type; transform; support function; table access method of a relation, where a second one is available | `CB17` invalidates in each case; for the map order, only `mapseqno` rows differ | C49-M-03 |
| (d) Pinned references | SQL-standard body, argument default, column default, CHECK, domain CHECK and default, policy, index, view, each calling a pinned function and a pinned operator | `PINNED-REFERENCE`; no `PD17` or `DEP` row required; target still followed. A pinned call inside a PL/pgSQL body adds no `PIN17` row | C48-M-01, C49-L-05 |
| (e) Ordinary references | The same sources calling a user-defined function | A `PD17` or `DEP` row exists and is matched | C48-M-01 |
| (f) Exceptions | Evaluate the pin predicate for a large object, the `public` schema and a database | NOT-PINNED in all three | C48-M-01 |
| (g) Classifier | Compare the predicate with `IsPinnedObject` semantics over all object classes of the instance; feed an unsupported class | Agreement; unsupported class → UNKNOWN | C48-M-01 |
| (h) Implicit function cast | User-defined cast `WITH FUNCTION … AS IMPLICIT`, used implicitly in a column default, in a SQL-standard body and in a view | The deparsed text does **not** show the function; the `DEP` or `PD17` row does. Without accepted NT evidence the entry is unmatched and the path is UNKNOWN. With it, the function is followed. NOT-A-PATH is never produced by omission | C49-H-01 |
| (i) Implicit I/O cast | Cast `WITH INOUT AS IMPLICIT` between two test types, one a composite type with a user-defined column type | Only the result type is recorded. The output callback of the source type, the input callback of the target type and the column type's callbacks are followed through `CB17` and TC | C49-H-01 |
| (j) Operator in CHECK | CHECK constraint using a user-defined operator | `DEP` row references `pg_operator`; `oprcode`, `oprrest` and `oprjoin` are followed; changing any of them invalidates the path | C49-H-01 |
| (k) Operator in RLS policy | The same in `USING` and in `WITH CHECK` | As (j), with the frames of §5.4.9 | C49-H-01 |
| (l) Pinned implicit cast | `bigint` column with an integer literal default | Neither text nor `pg_depend` shows the cast function. Without accepted NT evidence: UNKNOWN. With it: `PINNED-REFERENCE`, followed | C49-H-01 |
| (m) Range callbacks | Range type with a SQL or PL/pgSQL `subtype_diff`; drop and recreate it under the same name with a different existing `subtype_diff`; separately with a different `subtype_opclass`. `canonical` is tested only if a compiled C fixture is available: the function must be declared on the shell type, which SQL and PL/pgSQL functions do not accept. Otherwise that slot is NOT TESTED | `CB17` invalidates while `F17` and the generic `pg_type` range callbacks are unchanged. The comparison function is found through `rngsubopc` | C49-H-02 |
| (n) Operator flags | `ALTER OPERATOR … SET (HASHES)`, `(MERGES)`, `(COMMUTATOR = …)`, `(NEGATOR = …)` on an operator where they are not yet set. PostgreSQL 17 does not allow them to be unset or replaced afterwards | `CB17` invalidates; the hash and btree support functions become part of the closure | C49-M-03, C49-M-05 |
| (o) NOT-PINNED functions in `pg_catalog`, and extensions | Change the ACL of a PL/pgSQL handler; replace a test function created in `pg_catalog`; update a test extension from one version to another, once with and once without a changed function; one `information_schema` function | `F17` or `X17` invalidates for the functions; `EX17` for the version. A NOT-PINNED callback target without an `F17` row → UNKNOWN | C49-M-04 |
| (p) View frames | View owned by role A, queried by role B, calling a `SECURITY INVOKER` function that returns `current_user`, and a `SECURITY DEFINER` function owned by C that does the same; with `security_invoker` off and on; the base table readable by A only, then by B only | Function results are B and C in **both** settings. Base-table access is checked as A when `security_invoker` is off and as B when it is on. The matrix records both frames | C49-H-03 |
| (q) Maintenance frames | Table owned by role A with an index expression, an extended-statistics expression and a materialized view, each calling a test function that reports `current_user` through a log message; run `INSERT` as role B, and `ANALYZE`, `REINDEX`, `VACUUM FULL` and `REFRESH MATERIALIZED VIEW` as a superuser; repeat with a `SECURITY DEFINER` function | `INSERT`: B. All maintenance operations: A. `SECURITY DEFINER`: the function's owner in every case | C49-H-03 |
| (r) Expression sources | One fixture for each of: trigger `WHEN`, partition-key expression, extended statistics, publication row filter, foreign-key and exclusion operators; change only that expression or operator | An `IM17` `SOURCE` row, or a `CB17` row for constraint operators, exists and changes. The `WHEN` expression reports the statement user even if the trigger function is `SECURITY DEFINER`. The attempt to use a user-defined function in a row filter is rejected | C49-M-02 |
| (s) Dependency classes | One SQL-standard body or default per class of `DC17`, for example `'english'::regconfig` | Each has a `PD17` or `DEP` row and is matched; none is permanently UNKNOWN because of a filter. An unlisted class → UNKNOWN | C49-M-05 |
| (t) Both directions | In the reconciliation input only, withhold one catalog row, then one source reference, then make one name ambiguous | UNKNOWN in all three cases, with the entry named | C49-H-01 |
| (u) Node-tree evidence | Validate NT-1 and NT-2 (§8.3.12): one expression per listed node label; nested and repeated coercions; identifiers that contain braces, spaces, colons and text that looks like a field label; expected references written down independently before the run and compared with `pg_depend` for NOT-PINNED targets | Exact agreement, no missed reference. Any miss rejects the method. Acceptance also needs an independent reviewer. **Must precede any P0 matrix row that relies on NT** | C49-H-01, C49-M-01 |
| (v) Temporary and TOAST objects | Another session creates and drops temporary tables, types and functions while D-17-DB is computed; a table gains and loses a TOAST table | No change from temporary objects; TOAST visible only through the parent's `toast_relam` | C49-M-03 |
| (w) Reproducibility | Two implementations, written independently from §8.3 only, compute every D-17-DB component on the same database | Byte-identical canonical text and digests | C49-M-01 |
| (x) Vocabulary | Feed an undefined invocation class, frame and row kind | Component unavailable; nothing serialized | C49-M-03 |

## 13. Review and authorization sequence

Updated C50 to reflect the C49 FAIL of revision 6. No step below is authorized by this document. Phase names refer to §7.1.1.

1. Independent read-only review of revision 2 (C42): done, PASS WITH CONDITIONS; not accepted for drafting.
2. Revision 3 (C43) submitted for C-1; independent review C44: **FAIL** (C44-H-01…H-03, C44-M-01, C44-M-02, C44-L-01). Revision 3 not accepted.
3. **C-1 (re-targeted C50):** Revision 5 (C47) was reviewed by C48: **FAIL** (C48-H-01 HIGH, C48-M-01 MEDIUM). Revision 6 (C49) was reviewed by the C49 independent review: **FAIL** (3 HIGH, 5 MEDIUM, 5 LOW, 2 INFO). Neither is accepted. This Revision 7 (C50) proposes remediation of the C49 findings; it must receive a fresh independent review of its exact blob, by a reviewer who did not author it. Revision 7 is not accepted until that review says so. P0 does not start on the strength of C50 alone: it still needs separate Founder authorization (step 4).
4. **C-2 / P0:** separate Founder authorization for read-only Development evidence; collect M0-draft (E-01…E-19, including every E-17 sub-item and the E-18 datasets), compute D-17 #1 and D-18 #1 (§8.3), derive the §5.4.7 reachability matrix and the §5.5 assessment, evaluate PC-01…PC-18 and PC-E in PRE-EV form and record the PER (§7.1.3). Any BLOCKED or FAIL result stops here. **(C50, C49-H-01.)** The matrix can be completed only if the node-tree method has been accepted first. RH-12(u) is therefore needed before P0 can pass; it is an ISO case that requires its own Founder authorization, not granted here (TQ-11).
5. **C-3:** Founder/Technical Lead record D-C41-01 (enable mode) and the Founder records D-C41-02 (enforcement-boundary reading), both on that evidence (§5.3 evidence prerequisites; Founder may waive a named item only explicitly and in writing). A matrix with an UNKNOWN or BYPASS-PATH row is not a sufficient basis (§5.4.7).
6. **C-4:** Founder records D-C43-01 (revoke of `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role`, and scope). If a revoke is chosen, this design is revised and re-reviewed before drafting.
7. Founder decides CA-01 (contract/runbook clarification) using the corrected §5.6/§10 content. May follow drafting but must precede application.
8. **P1:** bind IN-TXN literals (including D-17-DB #1 and D-18 #1 component digests) from M0-draft; draft the forward and reverse-forward migration files (unapplied) only after steps 3–6 and only if PC-17 and PC-18 passed at P0.
9. **P2:** independent read-only SQL review of the exact migration blobs against the accepted design; ISO rehearsal RH-01…RH-12 (RH-06 mandatory if B or C; RH-07 where relevant; **RH-12 mandatory in every case**, C50, C49-M-05) and ISO IM cases. No migration application may be requested while an RH-12 case is omitted, unexecuted or failed. D03 test plan re-bound to the accepted revision before any IM case (TR-01).
10. **P3/P4:** separate explicit Founder authorization before applying anything to Development, naming Development (`gzfomoeyeqaeaubwmbmd`) and the exact migration blob. Approved apply path only; no `db push`, no `migration repair`, no Production. M0-final captured, PC-17 #2/PC-18 #2 and all PRE-EV checks re-evaluated and reconciled with M0-draft immediately before application; the transaction re-evaluates PC-01…PC-15, PC-17, PC-18 (#3). **(C47, C46-M-01.)** The apply authorization names the accountable owner of the EXT-C1 freeze; EXT-C1 and EXT-C2 (#2b) must pass before `BEGIN`, and EXT-C3 (#4) with the EXT-C4 extract is the first action after `COMMIT` (§8.3.8). The same-session-window rule is not a substitute for EXT-C.
11. **P5:** ambiguity handling per §11.2; M1 manifest with the §9.3 delta; DEV/API/CAT IM cases; then M-P/M-R per §9.4.
12. Gate A remains NOT PASSED until every criterion is satisfied with evidence and reviewed. Even after Gate A, a separate explicit Founder go-ahead is required before Cloud Adapter implementation.

## 14. Risks and open items

| ID | Item | Status |
|---|---|---|
| R-01 | `PZ001` acceptance | Adopted as design value (§3.4); C42 technically accepted it; final only when the design as a whole is accepted |
| R-02 | UTF8 encoding / byte comparison | IN-TXN PC-03 + E-01 evidence pending |
| R-03 | Lock strategy | Designed (§7); RH-01/RH-02 pending |
| R-04 | Live inventory vs source | M0-draft / M0-final pending authorization |
| R-05 | IM-04 isolation | Procedure §12.1; ISO environment pending |
| R-06 | Extra triggers / privileges | PC-08/PC-10/PC-14/PC-18; E-07…E-10, E-18 pending |
| R-07 | Deployed PostgREST/supabase-js error propagation | IM-07; separately authorized API test pending |
| R-08 | Final-row invariant | Conditional FRI (§4.6), induction base per row corrected (C43); IM-10b…d, IM-10g pending |
| R-09 | Upsert misroute | Resolved by AFTER INSERT semantics (§4.4); IM-03c/IM-04c/IM-04h pending |
| R-10 | Bypass paths | Boundary §5; D-C41-01, D-C41-02 OPEN; E-10/E-12/E-17/E-18/E-19 pending |
| R-11 | Default-privilege drift | Explicit revokes + PC-P06; E-09 pending |
| R-12 | Ambiguous apply / recovery | §11; reverse-forward migration to be drafted and reviewed |
| R-13 | Re-insert / restore of drifted identifiers | §5.6, §10 (corrected C43); CA-01 OPEN |
| R-14 | Classification change for NULL / `''` / over-length INSERT (§3.3) | C42: no contract conflict; test plan clarified (C43, N-07) |
| R-15 | (C43, N-01.) SECURITY DEFINER / `proconfig` escalation from API roles | §5.4; E-17, PC-17, IM-10h pending; UNKNOWN until evidence |
| R-21 | (C45, C44-H-01.) Trigger-mediated, event-trigger, scheduled-job, nested, RI, implicit and platform-service reachability of SECURITY DEFINER functions without direct EXECUTE | §5.4.2…§5.4.7; RM-03 (`set_auth_username_profile` via `auth.users`) and RM-04 UNKNOWN; E-17a…k, IM-10h, RH-11 pending |
| R-22 | (C45, C44-H-03; updated C47.) Digest completeness limits (platform configuration, `cron.job` visibility, unreviewable bodies, superuser actions, preload-library semantics, EXT drift between P3 and P4 (now controlled by EXT-C, R-25), unrecorded implicit calls (L-9), extension registries (L-10), library content (L-11), node-tree evidence (L-12), string-body references (L-13)) | §8.3.7 L-1…L-13; PC-17 may remain BLOCKED; acceptance of any named residual limitation would be a Founder decision (none made) |
| R-24 | (C47, C46-H-01.) Executable function definition outside the digest: SQL-standard body (`prosqlbody`) or argument default (`proargdefaults`) changed without changing D-17; call references from those sources missing from nested-call closure | §8.3.2 `F17` extended, `fdef_sha256`, `PD17`, `pg_proc` column coverage table; §5.4.3 M-IM, §5.4.6 step 6, §5.4.8; E-17a/E-17f; RH-05, RH-10 (a)…(e) pending; L-9 residual. C48 assessed C46-H-01 as OPEN — EVIDENCE; C49 as **OPEN — TECHNICAL** (the reference closure). The closure is rewritten in C50 (R-28) |
| R-25 | (C47, C46-M-01.) External part of the execution boundary (PostgREST exposure, platform service roles, scheduled jobs) changes between P3 and P4 | §8.3.8 EXT-C1…EXT-C4; PC-17-EXT row; §7.1.1, §7.1.2, §13 step 10; change-and-revert residual OPEN while EXT-C4 is UNAVAILABLE (TQ-09). C48 and C49 assessed C46-M-01 as **OPEN — EVIDENCE** |
| R-26 | (C49, C48-H-01.) Type/operator and other catalog callback mappings can change the reachable function graph without changing F17 or the prior PD17 scope | New D-17 component `CB17`; E-17f callback-edge expansion; PC-17; RH-12; unenumerated extension callback registries remain UNKNOWN (L-10). C49 assessed C48-H-01 as **OPEN — TECHNICAL**. Continued as R-29 |
| R-27 | (C49, C48-M-01.) Pinned object references are omitted from ordinary `pg_depend` edges and can be misclassified as missing dependencies | New `PIN17` classification component; reconciliation in §5.4.6; RH-12(d)…(g); unresolved references remain UNKNOWN. C49 accepted the classifier at design level and assessed C48-M-01 as **OPEN — TECHNICAL** because of the reconciliation around it. Continued as R-28 and R-31 |
| R-28 | (C50, C49-H-01, C49-M-02, C49-M-05.) A call is missed because it is implicit, or because its dependency class or expression source is ignored | Bidirectional rules BR-1…BR-5 (§5.4.6); `ES17`, `DC17`; type closure TC; RH-12(h)…(l), (r)…(u); L-12, TQ-11. Proposed REMEDIATED — PENDING INDEPENDENT REVIEW |
| R-29 | (C50, C49-H-02, C49-M-03.) A callback catalog, selector or metadata field is missing from `CB17` | Register `CR17` derived from the 17.12 headers with a repeatable count; `pg_range`; RH-12(a)…(c), (m), (n), (v), (x); L-10. Proposed REMEDIATED — PENDING INDEPENDENT REVIEW |
| R-30 | (C50, C49-H-03.) A path is tested under the wrong role | §5.4.9 frames; M-IM corrected, M-MT and M-LR added; RH-12(p), (q). Proposed REMEDIATED — PENDING INDEPENDENT REVIEW |
| R-31 | (C50, C49-M-01, C49-M-04.) D-17-DB cannot be reproduced in P4, or leaves a NOT-PINNED function unbound | Canonical rows only (§8.3.4 rule 11); object-level scope (§8.3.1); `EX17`; RH-12(o), (w); L-11. Proposed REMEDIATED — PENDING INDEPENDENT REVIEW |
| R-23 | (C45, C44-H-02.) Precondition skipped by the operational sequence | §7.1 phases P0…P5; PC-01…PC-18 and PC-E evaluated per phase; PER recording; RH-05 negative tests |
| R-16 | (C43, N-02.) `TRIGGER`/`TRUNCATE`/`REFERENCES` held by `service_role` or other non-governance roles | §5.5; E-18 pending; D-C43-01 OPEN; M-P control (§9.4) |
| R-17 | (C43, N-04.) Silent `ENABLE ALWAYS` → `'O'` downgrade by `ENABLE TRIGGER ALL` | §5.6; PC-P11; M-R; RH-06 (mandatory if B/C) |
| R-18 | (C43, N-04.) Trigger-enabled restore resets `version`/timestamps (not byte-preserving) | §5.6 item 4; RH-09; CA-01 content |
| R-19 | (C43, N-05.) `22023` masked in mixed-defect batches | §3.5; IM-09c/IM-09d; future Adapter must pre-validate batches |
| R-20 | (C42 N-11.) INSERT membership cost per row | RH-03 pending. A statement-level `AFTER INSERT … REFERENCING NEW TABLE` check (one catalog scan per statement) is recorded **only as a possible future option** if RH-03 shows unacceptable cost. It is **not adopted or recommended**; it would need its own FRI, precedence and upsert analysis and a separate review |

**Unresolved technical questions (C43):**
- **TQ-01** (**OPEN**; restated C45, C44-M-02.) Whether the Supabase Dashboard logical-backup restore (`psql` as `postgres`; documented "all triggers will run") fires `calendar_events` triggers on that table's own rows, given that a full plain dump creates the table's triggers after its data. Depends on the backup file's form and the restore target. General PostgreSQL or Supabase documentation does **not** establish the behavior of this Development project. Closure requires project-specific restore evidence: the project's backup type and artifact form (E-19) and a separately authorized restore of that artifact form into a disposable target with `tgenabled` and E-14 recorded before and after. ISO RH-08/RH-09 show PostgreSQL mechanics only and cannot close TQ-01.
- **TQ-02** Whether the project's `postgres` role can run `ALTER TABLE … DISABLE TRIGGER ALL` (internal RI triggers) or `pg_restore --disable-triggers`, which PostgreSQL documents as requiring superuser.
- **TQ-03** Which roles in this project hold `SET` on `session_replication_role` (directly, via `pg_parameter_acl`, or as superuser), and whether any SECURITY DEFINER function owner is among them (E-10, E-17).
- **TQ-04** Whether `pg_dump`/`pg_restore` for this project's PostgreSQL 17.12 reproduces a non-default `tgenabled` (`'A'`) after a full restore (expected from `pg_dump` behavior; to be confirmed by RH-08).
- **TQ-05** The project's PostgREST exposed-schema setting and whether any EXECUTE-able SECURITY DEFINER function outside `public` is reachable through an exposed RPC (E-17).
- **TQ-06** (C45.) Whether the evaluating role can see every `cron.job` row (if `pg_cron` is installed), or `J17` is UNAVAILABLE (§8.3.6, L-2).
- **TQ-07** (C45.) Where this project's PostgREST configuration (exposed schemas, pre-request function) and platform service database roles can be read with a recorded source (`PX17`, `PS17`, L-1).
- **TQ-08** (C45.) Whether the preload-library settings are readable by the evaluating role and whether any loaded platform library changes role, privilege or trigger semantics (L-5).
- **TQ-09** (C47, C46-M-01.) Whether the platform keeps a change or audit log for this project's API/PostgREST settings, platform-service settings, `pg_cron` jobs, extensions and roles that covers every D-17-EXT source and can be extracted for a given window (EXT-C4, §8.3.8); and whether every actor able to change those settings can be listed and held off for a freeze (EXT-C1). Answering it needs no database access but may need platform access, which is not authorized by this document.
- **TQ-10** (C49, C48-H-01.) Whether installed extensions define additional function-callback registries outside register `CR17`, and whether their catalog schema and invocation semantics can be fully enumerated. Until every installed extension is assessed from the authorized M0 snapshot, affected call paths remain UNKNOWN (L-10).
- **TQ-11** (C50, C49-H-01.) Whether the node-tree evidence method NT (§8.3.12) finds every reference in stored expressions. Required evidence: RH-12(u) in an isolated instance, and acceptance by an independent reviewer. Until then, sources that may contain a pinned implicit cast or an I/O cast stay UNKNOWN and PC-17 stays BLOCKED (L-12).
- **TQ-12** (C50; author observation, not a C49 finding.) PostgreSQL 17 adds the table privilege `MAINTAIN` and the predefined role `pg_maintain`. Whether `EP18` and §5.5 should list it as an eighth privilege is left to the next review. Maintenance reachability in D-17 does not depend on the answer, because M-MT is always treated as reachable.

**Open decisions (none is made or implied by this document):**
- **D-C41-01** — guard enable mode: A (`ENABLE`), B (`ENABLE ALWAYS`), or C (`ENABLE ALWAYS` with replica-mode INSERT membership skipped). Owner: Founder/Technical Lead. OPEN. Evidence prerequisites in §5.3.
- **D-C41-02** — acceptance of the enforcement-boundary reading of contract §6 (database-enforced for ordinary application roles; governance-enforced for owner, superuser, replica, restore and maintenance paths), or instruction to amend the contract / add controls. Owner: Founder. OPEN.
- **D-C43-01** — whether to revoke `TRIGGER`, `TRUNCATE` and/or `REFERENCES` on `calendar_events` from `service_role` (and any other non-governance holder found by E-18), and whether in this migration or a separate one. Owner: Founder (scope). OPEN. Not added to the migration (§5.5, §7).
- **CA-01** — whether to add the §5.6/§10 lifecycle consequences to contract §4.3/§13.2 or only to a DR runbook. Owner: Founder. OPEN.

## 15. Current governance state

- C40 review of revision 1: **FAIL** (unchanged). C42 review of revision 2: **PASS WITH CONDITIONS** (C-1…C-4); revision 2 not accepted for drafting. C44 review of revision 3: **FAIL** (0 BLOCKER, 3 HIGH, 2 MEDIUM, 1 LOW); revision 3 not accepted for drafting. C46 review of revision 4: **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM, 0 LOW); revision 4 not accepted for drafting; C46 statuses: C44-H-01, C44-H-03 OPEN — TECHNICAL; C44-H-02, C44-M-01, C44-M-02 OPEN — EVIDENCE; C44-L-01 CLOSED. C48 review of revision 5: **FAIL** (0 BLOCKER, 1 HIGH, 1 MEDIUM); revision 5 not accepted. **C49 independent review of revision 6: FAIL** (0 BLOCKER, 3 HIGH, 5 MEDIUM, 5 LOW, 2 INFO); revision 6 not accepted. This remains the historical result and is not changed by Revision 7. **(Status labels aligned C50, C49-L-02.)** The C48 report classified its two findings as HIGH and MEDIUM, both blocking, and assigned neither an "OPEN — …" subtype; the C49 reviewer set C48-H-01 and C48-M-01 to **OPEN — TECHNICAL**. Statuses set by the C49 reviewer: C46-H-01 OPEN — TECHNICAL; C46-M-01 OPEN — EVIDENCE; C44-H-01 and C44-H-03 OPEN — TECHNICAL; C44-H-02, C44-M-01 and C44-M-02 OPEN — EVIDENCE; C44-L-01 CLOSED. **Revision 7 is proposed as REMEDIATED — PENDING INDEPENDENT REVIEW (C50)**; no PASS is claimed and no C49, C48, C46 or C44 finding is closed by it. TR-01 OPEN (no IM case may be executed against the Revision 3 reference).
- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. D-C41-01: **OPEN**. D-C41-02: **OPEN**. D-C43-01: **OPEN** (no revocation of `TRIGGER`, `TRUNCATE` or `REFERENCES` from `service_role` is made, proposed as decided, or implied). CA-01: **OPEN**. Cloud Adapter: **BLOCKED**. P0: **NOT AUTHORIZED**, not started. Migration drafting: **NOT AUTHORIZED**. Development and Production DB access: **NOT AUTHORIZED**.
- No SQL migration has been created. No SQL has been executed. No Supabase, Development or Production database was accessed or changed, including read-only inventory. No role, grant, ACL, policy, trigger or function was changed. No application code, Cloud Adapter, runtime test, PR, merge or deployment work occurred. Applied migrations C17 and D02 and the migration history are untouched. Every IM case, rehearsal, evidence item, digest and reachability-matrix classification in this document is unexecuted; the RM rows of §5.4.7 are source-derived and all UNKNOWN.
- **NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.** No migration drafting until C-1…C-4 (§13) are met and PC-17/PC-18 have passed at P0 (§7.1.1). No Development or Production database operation and no Cloud Adapter implementation is authorized.

**Next action:** fresh independent read-only review of the exact blob of this Revision 7 against the C49 report, by a reviewer who did not author Revision 7. P0 and migration drafting remain NOT AUTHORIZED; Supabase access is not requested. Founder/Technical Lead decisions D-C41-01, D-C41-02, D-C43-01 and CA-01 remain OPEN and must not be recorded before the §5.3 evidence prerequisites are met or explicitly waived by the Founder.

## 16. C49 finding traceability (C50)

The right-hand column is the author's proposal only. **No C49 finding is closed by this document.** Every row is `REMEDIATED — PENDING INDEPENDENT REVIEW`, and RH-12 is specified but not executed.

| Finding | Where it is addressed | Rehearsal | Risk | What remains open |
|---|---|---|---|---|
| C49-H-01 | §5.4.6 step 6 (BR-1…BR-5); §8.3.2 `IM17`, `PD17`; §8.3.11; §8.3.12; E-17f, E-17j | RH-12(h)…(l), (t), (u) | R-28 | NT is not validated, so implicit-coercion sources stay UNKNOWN (L-12, TQ-11) |
| C49-H-02 | §8.3.2 `CB17`; §8.3.9 parts A, C and F | RH-12(m) | R-29 | Callbacks in C code, hooks and extensions are outside the register (L-3, L-5, L-10, L-11) |
| C49-H-03 | §5.1; §5.4.3; §5.4.6 steps 4–6; §5.4.9 | RH-12(p), (q) | R-30 | Source reading only |
| C49-M-01 | §8.3.2 `IM17`, `PIN17`; §8.3.4 rules 11–13; §8.3.12; §8.3.13 | RH-10, RH-12(w) | R-31 | Two independent implementations not yet compared |
| C49-M-02 | §8.3.10; §8.3.9 part B (`pg_constraint`, `pg_partitioned_table`) | RH-12(q), (r) | R-28 | — |
| C49-M-03 | §8.3.9 parts A, B and E; §5.4.9; §8.3.1 | RH-12(a)…(c), (n), (v), (x) | R-29 | — |
| C49-M-04 | §8.3.1 (*F*); §8.3.2 `F17`, `EX17`; L-4, L-11 | RH-12(o) | R-31 | Shared-library content is not bound (L-11) |
| C49-M-05 | §8.3.2 `PD17`; §8.3.11; §7.1.1 P2; §13 steps 4 and 9; RH-12 | RH-12(a), (s) | R-28 | — |
| C49-L-01 | §2 provenance note | — | — | The C49 record itself is a historical file and was not edited |
| C49-L-02 | Revision history; §15; R-22; E-17a | — | — | — |
| C49-L-03 | §7.2; PC-16; RH-02 | RH-02 | R-03 | Lock footprint not measured |
| C49-L-04 | §9.4; L-8 | RH-10(d) | — | Depends on NT for sources with implicit coercions |
| C49-L-05 | §8.3.2 `PIN17`; §9.3 item 6; L-13 | RH-04, RH-12(d) | — | — |
| C49-I-01 | §5.4.6; §8.3.2 `PIN17` (source tag cited) | — | — | — |
| C49-I-02 | §8.3.4 rule 1 (default deparser form) | RH-10 | — | — |

**Author observations that are not C49 findings.** They were noticed while checking PostgreSQL 17.12 source. They are listed so that the reviewer can assess them; no finding ID is assigned.

1. `PD17` changes with the migration. Once the class filter is removed, a function's own schema and language rows appear, so the expected delta now includes `PD17` (§9.3 item 6, PC-P13).
2. PostgreSQL 17 has an eighth table privilege, `MAINTAIN`, and a predefined role `pg_maintain`. §5.5 and `EP18` list seven privileges. An explicit grant is visible in `A18` and PC-14, but effective `MAINTAIN` through membership is not in `EP18`. D-18 is outside the C49 findings and was not changed (TQ-12).
3. Names of internal foreign-key triggers contain an OID, so `T17` can differ after a legitimate restore. A restore rule was added to §9.4.
4. All views in `pg_catalog`, including `pg_timezone_names`, which the guard reads, are created after PostgreSQL stops pinning objects. Revision 6 excluded them by schema. They are now in scope (§8.3.1).
