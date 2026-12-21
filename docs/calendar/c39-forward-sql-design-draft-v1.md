# SIERRA Calendar — C39 Forward SQL Design (Draft, revised by C41 and C43)

**Status:** DESIGN DRAFT, REVISION 3 (C43 documentation remediation of the C42 review). NOT INDEPENDENTLY REVIEWED IN THIS REVISION. **NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.**  
**Date:** 2026-12-21  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Revision history:**
- Revision 1 (C39): blob `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0`, commit `24c60b9ef5f00bd8d701094384f358bcab315c40`. Independently reviewed by C40: **FAIL** (0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO).
- Revision 2 (C41): blob `9898a8ea348d50d3f504cb4a402249896d9d675b`, commit `e010e9cc6c4f55d0837069b828e1660f1bc494bb`. Disposition: `docs/calendar/c41-remediation-record-v1.md`. Independently reviewed by C42 (`docs/calendar/c42-independent-c41-remediation-review-v1.md`, blob `f0483bed637f059d29747e8c9c5a6bbde4477486`): **PASS WITH CONDITIONS** (new findings 0 BLOCKER, 0 HIGH, 3 MEDIUM, 6 LOW, 2 INFO; conditions C-1…C-4). Not accepted for migration drafting.
- Revision 3 (C43): this document. Finding-by-finding disposition of C42 N-01…N-11 is in `docs/calendar/c43-c39-revision-3-remediation-record-v1.md`. Revision 3 changes are marked "(C43, N-xx)" where they occur. Revision 3 must receive a fresh focused independent review; it claims no PASS.

**Scope:** design-only specification for a separate forward migration that enforces INSERT-only timezone catalog membership and byte-exact timezone immutability on `public.calendar_events`.  
**Out of scope:** creating any SQL migration file, executing SQL, accessing Supabase or any database, schema or data changes, runtime tests, application or Cloud Adapter work, Production, PR, merge, deployment, Gate A/B evidence collection.

**Reading rule for this revision.** Every PostgreSQL behavior stated below is documented PostgreSQL 17 semantics or a reading of PostgreSQL 17 source as cited by C40. None of it has been runtime-verified for this project. Every SQL fragment is an illustrative design listing for review. It is not a migration, it must not be copied into one without the review and authorization steps in §13, and nothing here has been executed.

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

Verified by the C43 author by clone of the branch before editing (C41 values retained where unchanged):

| Artifact | Path | Blob / value |
|---|---|---|
| Branch HEAD at C43 start | — | `6dc0d060499a0e6d3827854d325a788d44d7f244` (parent `8d4b20d89412a988f5eba6de9db764ddedbd6d6f`, the C42-observed head; the only intervening commit adds the C42 report) |
| Branch HEAD at C41 start (history) | — | `3842a984b0955d6027ae43d41ae7133bd305e5c9` |
| C39 revision 2 (this file, before C43) | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `9898a8ea348d50d3f504cb4a402249896d9d675b` |
| C39 revision 1 (history) | same path | `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` |
| C42 review report | `docs/calendar/c42-independent-c41-remediation-review-v1.md` | `f0483bed637f059d29747e8c9c5a6bbde4477486` |
| Canonical contract (unchanged by C43) | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | before C43: `56899aa5f40c32a6c97cac975065d2b73eecded9`; after C43 (N-07/N-08e clarifications, §12): `9668050ed4ac9e7800b560674cff9536d1464852` |
| Initial Calendar migration (applied; immutable) | `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258`; remote history version `20261219172727`, name `create_sierra_calendar_cloud_v1` |
| D02 correction (applied; immutable) | `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql` | `8133f4230cc2d88fca681af1a88700c91e157515`; remote history version `20261220090627`, name `fix_learning_plans_schema_version_check` |
| C40 review report | supplied by the Founder (project file `c40-independent-c39-forward-sql-design-review-v1.md`) | verdict FAIL, findings C40-H-01…C40-I-06 |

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
| FRI-2 | The write is executed in a session where the guard fires: `session_replication_role = 'origin'` (or any value if D-C41-01 chooses `ENABLE ALWAYS`), and the trigger is not disabled. **Extended (C43, N-01):** no role reachable by `anon`, `authenticated` or `service_role` can reach that state, either directly (own `SET` right on `session_replication_role`, membership or `SET ROLE` path to a role that has it, table ownership) **or indirectly** through a function they can EXECUTE, in any schema, that is `SECURITY DEFINER` (runs as an owner who can set the parameter, alter or disable triggers on `calendar_events`, or owns or can `SET ROLE` to the table owner) or whose `proconfig` sets `session_replication_role` | E-10 roles/parameter ACL; **E-17** SECURITY DEFINER / `proconfig` inventory with effective EXECUTE for API roles (§5.4); governance for roles that can change either |
| FRI-3 | `calendar_events` is an ordinary table (`relkind = 'r'`), not partitioned, with no inheritance parent or children | In-migration precondition PC-05/06; manifest |
| FRI-4 | No rewrite rules on `calendar_events` | In-migration precondition PC-07; manifest |
| FRI-5 | The non-internal trigger set is exactly {`calendar_events_set_version`, `calendar_events_timezone_guard`}; internal triggers are exactly the FK triggers of the expected constraints. **Extended (C43, N-02):** this must hold **continuously after application**, not only at apply time. `CREATE TRIGGER` needs only the table `TRIGGER` privilege plus EXECUTE on a trigger function (and `CREATE` on some schema to write one), not ownership. Every role that holds `TRIGGER` on `calendar_events` directly, through `PUBLIC`, through role membership or through a `SET ROLE` path can therefore add a BEFORE trigger that rewrites `timezone` on INSERT (breaking verbatim storage, contract §2.1, §4.7) without any DDL review. The FRI holds only if no such role exists outside the governance set, or, if one does (for example `service_role` by default privileges) and the Founder decides not to revoke (D-C43-01, §5.5), only under the periodic trigger-set review in §9.4 | In-migration pre/postcondition PC-08/PC-P03; **E-18** privilege matrix (§5.5); periodic manifest M-P and post-restore manifest M-R (§9.4); IM-10a, IM-10i |
| FRI-6 | No trigger function on `calendar_events` is `SECURITY DEFINER` (so no trigger can run a nested write with elevated rights to change `session_replication_role` or trigger state). **Extended (C43, N-01):** this precondition alone is insufficient. It is necessary but does not cover a `SECURITY DEFINER` function **in any schema**, not attached to `calendar_events`, that an API role can EXECUTE (for example a PostgREST-exposed RPC, or a function in a platform or extension schema called through such an RPC, a trigger on another table, a scheduled job or an event trigger) and that writes `calendar_events` under an owner context where the guard does not fire or can be disabled. Such functions are **not presumed harmless** merely because they are not trigger functions of `calendar_events`. Every one found by E-17 must be shown, by body review and owner analysis, not to provide that path, or be routed to a Founder decision | PC-09/10; PC-17 (E-17 inventory digest equals M0-final); manifest; §5.4 |
| FRI-7 | The column is changed only by DML. Owner DDL that rewrites column values without row triggers (`ALTER TABLE … ALTER COLUMN timezone TYPE … USING …`, `ALTER TABLE … DISABLE TRIGGER`, `DROP TRIGGER`) is excluded | Governance (§5.2); any such DDL requires a separately reviewed migration |

**Prevention / detection / exclusion summary.**
- Prevented by the database: nested DML writes that fire the guard (FRI-1…FRI-6 hold).
- Detected: drift of the trigger set, functions, enable state or table shape is detected by the in-migration preconditions (at apply time) and by the before/after and periodic manifest comparison (§9). The manifest's row digest detects silent changes between snapshots but does not prevent them.
- Excluded (governance only): sessions in replica mode under ordinary `ENABLE`, disabled triggers, owner DDL, superuser sessions, data-only restore with `--disable-triggers` (which also re-enables triggers in origin mode, §5.6), full schema-and-data restores (rows are loaded before triggers exist, §5.6), physical-level operations. See §5.
- Not yet classified (evidence pending, C43): any `SECURITY DEFINER` / `proconfig` path from an API role (§5.4, E-17) and any non-governance holder of the table `TRIGGER` privilege (§5.5, E-18). Until E-17 and E-18 are collected and assessed, these paths are **unknown**, not excluded and not prevented.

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
- **Table `TRIGGER` privilege (C43, N-02).** `CREATE TRIGGER` requires the `TRIGGER` privilege on the table and EXECUTE on the trigger function; it does not require ownership. `ALTER TABLE … ENABLE/DISABLE TRIGGER`, `DROP TRIGGER` and `ALTER COLUMN … TYPE … USING` require ownership (or superuser).
- **`ENABLE TRIGGER ALL` resets to origin (C43, N-04).** `ALTER TABLE … ENABLE TRIGGER ALL` (and `ENABLE TRIGGER <name>`) sets the trigger to `tgenabled = 'O'` (PG17 `tablecmds.c`, as cited by C42), whatever its previous mode. An `ENABLE ALWAYS` trigger is therefore **silently downgraded** to ordinary mode by any later `ENABLE TRIGGER ALL`.
- **Dump/restore ordering (C43, N-04).** A full schema-and-data `pg_dump`/`pg_restore` creates table data in the data section and triggers in the post-data section, **after** the data is loaded. No row trigger fires on rows restored that way, whatever the enable mode.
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
| SECURITY DEFINER function in any schema, EXECUTE-able by `anon`, `authenticated` or `service_role` (C43, N-01) | Depends on the owner and body | Depends: no if it runs in replica mode under `O`, or disables the trigger | **Unknown until E-17.** If such a function can write `calendar_events` with the guard bypassed, it is an ordinary-role bypass that contract §6 forbids; it falls on the database side of the D-C41-02 reading and must be closed or routed to a Founder decision | E-17 (§5.4) |
| Function whose `proconfig` sets `session_replication_role` (C43, N-01) | As above | No under `O`; yes under `A` | As above | E-17 |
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

### 5.4 SECURITY DEFINER and `proconfig` escalation paths (C43, N-01)

**Question to answer with evidence.** Can `anon`, `authenticated` or `service_role`, directly or through any role they can use, execute a function that writes `public.calendar_events` (directly or through anything it calls) under conditions in which the guard does not fire, or that can change those conditions?

**Scope of the inventory.** All schemas, not only `public`, and not only trigger functions of `calendar_events`:

1. Every function with `prosecdef = true`.
2. Every function whose `proconfig` contains an entry beginning `session_replication_role=`.
3. For each: schema, name, identity arguments, language, owner, owner attributes (`rolsuper`, `rolreplication`, `rolbypassrls`), whether the owner is or can act as the table owner (`pg_has_role(owner, relowner, 'USAGE')`), whether the owner may `SET` `session_replication_role` (`has_parameter_privilege`), whether the owner holds `TRIGGER` or write privileges on `calendar_events`, full `proconfig`, `proacl`, `md5(prosrc)`.
4. Effective EXECUTE for `anon`, `authenticated` and `service_role` via `has_function_privilege`, which includes privileges inherited through role membership; plus EXECUTE reachable only after `SET ROLE` (membership with `SET` but without `INHERIT`, E-18 membership listing).
5. PostgREST exposure: the schemas exposed by the project's PostgREST configuration (Supabase "Exposed schemas"; `pgrst.db_schemas` in `pg_db_role_setting` for the `authenticator` role, or the platform setting, as available). A function in an exposed schema that an API role can EXECUTE is callable as `/rest/v1/rpc/<name>`.
6. Indirect callers: triggers on other tables, event triggers (E-11) and scheduled jobs (`cron.job` owner/command digest if `pg_cron` is installed) that invoke an inventoried function.
7. Platform and extension schemas are inventoried exactly like `public`. They are **not** assumed harmless because they are vendor-managed.

**Repository observation (source only, §2).** `public.set_auth_username_profile()` is SECURITY DEFINER with EXECUTE not revoked from `service_role`; `public.handle_new_user()` and `public.rls_auto_enable()` exist live but are not defined in source. None is known to write `calendar_events`, but their live bodies and owners are unknown.

**Assessment rule.** Each inventoried function is classified as: (a) not EXECUTE-able by any API role, including through membership or `SET ROLE` → outside the API boundary (owner governance); (b) EXECUTE-able, but body review shows it cannot reach `calendar_events` and cannot set replica mode or alter triggers → recorded as not a path, with the `md5(prosrc)` it was reviewed at; (c) EXECUTE-able and can reach `calendar_events` or set replica mode or alter triggers → **a bypass path for an ordinary role**, which must be closed or routed to the Founder before D-C41-01 and D-C41-02 are recorded. Classification (b) is invalidated by any later `prosrc` change, so the inventory is part of the periodic manifest (§9.4).

**Evidence item:** E-17 (§9.2). **Precondition:** PC-17 (§8.1). **Gate effect:** part of FRI evidence (Gate A) and a prerequisite for D-C41-01/D-C41-02.

### 5.5 Table `TRIGGER` privilege and `service_role` grants (C43, N-02)

**Facts.** C17 revoked table privileges from `public, anon, authenticated` and granted DML to `authenticated`. It neither granted nor revoked anything for `service_role`. Live `service_role` privileges on `calendar_events` therefore come from default privileges or out-of-repository grants and are unknown. A role holding `TRIGGER` can add triggers without DDL review (§5.1). `TRUNCATE` is outside every row trigger; it deletes rows and does not change a timezone, but it bypasses `ON DELETE` reasoning and manifests. `REFERENCES` lets a role create foreign keys that reference the table, adding RI actions and lock interactions outside this design.

**Four separate steps (none merged into another):**

1. **Evidence collection.** E-18 (§9.2): `relacl` and `aclexplode` rows; effective privileges for all seven table privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`) for every relevant grantee; column-level ACLs; role memberships with `INHERIT`/`SET`/`ADMIN` options and resulting `SET ROLE` paths; table owner and role attributes; `pg_default_acl` rows that would apply to tables in `public`; and which roles can create a trigger on the table (`TRIGGER` plus `CREATE` on some schema or EXECUTE on an existing trigger function). Requires separate Founder authorization for read-only Development access.
2. **Technical assessment.** The Technical Lead records, from E-18, which roles can add or alter triggers on `calendar_events`, which roles can `TRUNCATE` or reference it, whether any of them is an ordinary application role, and the resulting effect on FRI-5 and §4.7.
3. **Founder decision D-C43-01 (OPEN).** Whether `TRIGGER`, `TRUNCATE` and/or `REFERENCES` should be revoked from `service_role` (and any other non-governance holder found), and if so whether in the forward migration or in a separate, separately reviewed migration. Owner: Founder (scope decision). Not made or implied here.
4. **Actual privilege changes.** Unauthorized. **This revision does not add any `REVOKE` on `calendar_events` to the proposed migration** (§7). The proposed migration still changes no table privilege (PC-P07, PC-P12). If D-C43-01 later decides on a revoke, the design must be revised and re-reviewed before any migration includes it.

**Ongoing control.** Independent of D-C43-01, the trigger set and the privilege matrix are re-checked periodically and after every restore or maintenance operation (§9.4).

### 5.6 Restore and replication semantics (C43, N-04; corrects revision 2)

All statements are PostgreSQL 17 documentation/source semantics (as cited by C42) or Supabase public documentation (read 2026-12-21). **None is evidence about the Development project `gzfomoeyeqaeaubwmbmd`.** Project-specific behavior must be verified (E-19, RH-06…RH-09).

1. **Full schema-and-data `pg_dump` / `pg_restore`.** Tables are created and data is loaded before the post-data section creates indexes, constraints and triggers. The guard and `set_version` do **not** fire on rows loaded this way, under any enable mode. Restored rows keep their dumped bytes, including drifted identifiers, `version`, `created_at` and `updated_at`. Revision 2's statement that a logical restore "with triggers enabled" fails for drifted rows was wrong for this case.
2. **Data-only restore into an existing schema.** Rows are loaded into tables whose triggers already exist. Behavior depends on each trigger's `tgenabled` and on the loading session's `session_replication_role`: in origin mode `O` and `A` triggers fire; in replica mode only `R` and `A` fire. `pg_restore --data-only --disable-triggers` runs `ALTER TABLE … DISABLE TRIGGER ALL` before each table's data and `ALTER TABLE … ENABLE TRIGGER ALL` after it, and must currently run as superuser. Whether the project's `postgres` role can run it on Supabase is unknown (TQ-02).
3. **Enable-mode downgrade.** `ENABLE TRIGGER ALL` sets `tgenabled = 'O'` for every trigger it touches. Under option B or C, any data-only restore with `--disable-triggers`, and any maintenance script that runs `ENABLE TRIGGER ALL` or `ENABLE TRIGGER calendar_events_timezone_guard`, **silently downgrades** the guard to ordinary mode. Nothing fails; the protection B/C was chosen for is simply gone until someone re-runs `ENABLE ALWAYS`. Consequence: B and C require a post-restore/maintenance `tgenabled` verification (M-R, §9.4) and an ISO rehearsal of the downgrade (RH-06). Option A is unaffected (it is already `'O'`).
4. **`set_version` side effects.** Whenever rows are loaded with `calendar_events_set_version` firing (data-only load in origin mode with triggers enabled, or the Supabase `psql` path if the trigger exists at load time), its BEFORE INSERT branch sets `version = 1`, `created_at = now()` and `updated_at = clock_timestamp()` (C17 source). A trigger-enabled restore is therefore **not byte-preserving**, independent of the guard: CAS `version` values and timestamps change. A restore procedure that must preserve rows exactly must load them without `set_version` firing, which is a privileged, governance-controlled path (and, under B/C, must also handle the guard's INSERT membership for drifted rows).
5. **Supabase platform restore paths (public documentation, not project evidence).**
   - Supabase's "Database Backups" page states that projects on Postgres `15.8.1.079` and newer use a **physical** backup process and that PITR uses WAL-G with a physical base backup and WAL replay. Physical restores are byte-preserving and run no row triggers.
   - Supabase's "Restore Dashboard backup" guide restores a downloaded logical backup with `psql -d [CONNECTION_STRING] -f /file/path` connected as `postgres`, and states that "all triggers will run during the restoration process". C42 read this as the guard and `set_version` running on restored rows. C43 records a qualification: in a full plain dump the `CREATE TRIGGER` for `calendar_events` is in post-data, after its rows, so whether **this** table's guard fires depends on whether the backup file is a full schema-and-data dump replayed into a database where the table and trigger do not yet exist, or a load into an existing schema. This is unresolved (TQ-01) and must be verified for this project's backup type and the restore path the runbook would use (E-19, RH-08/RH-09).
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

### 7.1 Proposed sequence (one transaction; design only)

1. `BEGIN;` The migration file must contain its own explicit `begin … commit` (D02 precedent) and must be applied as a single transaction. Whether the apply path wraps or splits statements must be evidenced (E-13).
2. `SET LOCAL lock_timeout = '5s';` (D02 precedent; bounded wait for the table lock).
3. `SET LOCAL statement_timeout = '30s';` (bounds every later statement, including precondition scans and DDL).
4. `LOCK TABLE public.calendar_events IN ACCESS EXCLUSIVE MODE;` **as the first statement that takes any lock on the table.** No preceding statement may read or write `calendar_events`.
5. Preconditions PC-01…PC-16 (§8.1) in one `DO` block. Any failure: `RAISE EXCEPTION 'C41 precondition failed: <PC-id>: <reason>'` → whole transaction aborts.
6. `CREATE FUNCTION public.guard_sierra_calendar_event_timezone() …` (plain `CREATE`, not `CREATE OR REPLACE`, so an unexpected existing object fails the transaction).
7. `REVOKE ALL ON FUNCTION public.guard_sierra_calendar_event_timezone() FROM PUBLIC, anon, authenticated, service_role;`
8. `CREATE TRIGGER calendar_events_timezone_guard AFTER INSERT OR UPDATE ON public.calendar_events FOR EACH ROW EXECUTE FUNCTION public.guard_sierra_calendar_event_timezone();`
9. Only if D-C41-01 = B or C: `ALTER TABLE public.calendar_events ENABLE ALWAYS TRIGGER calendar_events_timezone_guard;`
10. `DROP TRIGGER calendar_events_validate_timezone ON public.calendar_events;` (no `IF EXISTS`, no `CASCADE`).
11. `DROP FUNCTION public.validate_sierra_calendar_event_timezone();` (no `IF EXISTS`, no `CASCADE`; it fails if anything still depends on it, which enforces step 10 first).
12. Postconditions PC-P01…PC-P10 (§8.2) in one `DO` block; any failure aborts.
13. `COMMIT;`

The sequence contains **no** `GRANT` or `REVOKE` on `public.calendar_events` and no change to any role, default privilege or parameter ACL (C43, N-02). A revoke of `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role` is not part of this design unless Founder decision D-C43-01 (§5.5) requires it and the design is then revised and re-reviewed.

The new guard is created before the old validator is dropped, so the table is never without a timezone check at any point in the transaction. Under the ACCESS EXCLUSIVE lock no concurrent write can observe the intermediate state either way.

### 7.2 Lock analysis

- `CREATE TRIGGER` needs `SHARE ROW EXCLUSIVE` on the table, `DROP TRIGGER` and `ALTER TABLE … ENABLE ALWAYS TRIGGER` need `ACCESS EXCLUSIVE` / `SHARE ROW EXCLUSIVE` respectively (PG17 source as cited by C40). The strongest required mode is ACCESS EXCLUSIVE.
- **Why lock first avoids upgrade deadlocks.** If the transaction first took `SHARE ROW EXCLUSIVE` (via `CREATE TRIGGER`) and later requested ACCESS EXCLUSIVE (via `DROP TRIGGER`), a concurrent transaction that already holds `ACCESS SHARE` on the table and then requests `ROW EXCLUSIVE` would wait on our `SHARE ROW EXCLUSIVE`, while our upgrade waits on its `ACCESS SHARE`: a deadlock. Requesting ACCESS EXCLUSIVE first, while holding no table lock, means we only ever wait for others to finish; we hold nothing they wait on. Every later DDL in the transaction re-requests a mode already covered by the held lock.
- **Other objects.** `CREATE/DROP FUNCTION` lock only the function object; executing sessions do not hold function-object locks. Catalog reads in preconditions take `ACCESS SHARE` on system catalogs only. Precondition PC-16 must confirm no precondition query touches `learning_plans` or `auth.users` with a lock that could invert order with application transactions (FK checks are not triggered by DDL).
- **Queue amplification.** While our ACCESS EXCLUSIVE request waits, later lockers queue behind it, so reads also stall for up to `lock_timeout`. The 5-second bound limits that window.
- **Timeout-abort.** A `lock_timeout` (`55P03`) or `statement_timeout` (`57014`) error aborts the transaction; nothing commits. The apply result is then "failed, not applied", to be confirmed by read-back (§11.2) and never by assumption.
- **Hold time.** Expected short (catalog-only DDL; no table rewrite, no data scan except bounded precondition queries), but **not measured**. Lock wait, hold duration and timeout-abort behavior require isolated rehearsal (RH-01, RH-02) before application can be authorized.
- PostgreSQL 17's `transaction_timeout` could add a whole-transaction bound; its use is left to the migration review.

## 8. Exact preconditions and postconditions (C40-M-03)

Two classes:
- **IN-TXN:** asserted inside the future migration, after the lock, with exact literal expected values; any mismatch raises `C41 precondition failed: …` and aborts.
- **PRE-EV:** evidence gathered read-only before application is authorized (part of the M0 manifest, §9). Literal expected values for IN-TXN checks that are not derivable from source are bound from M0-draft at migration-drafting time and reviewed with the migration; M0-final must equal M0-draft before application or the literals are re-bound and re-reviewed (§9.1, C43 N-06).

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
| PC-10 | For `set_sierra_calendar_version()` and `validate_sierra_calendar_event_timezone()`: `md5(prosrc)`, `prolang`=plpgsql, `prosecdef`=false, `proconfig`=`{search_path=""}`, `provolatile`, `proowner`, `proacl`, `prorettype`=trigger, `pronargs`=0 | `md5` = `417e4d82…` / `ea76348e…` (source-derived, §2) and other values equal M0 | IN-TXN |
| PC-11 | Owner of both existing functions and of the table | equal M0 values; function owner = `current_user` (PC-02) | IN-TXN |
| PC-12 | Column definition of `timezone`: `format_type` = `text`, `attnotnull` = true, no default, not generated/identity; `calendar_events_timezone_length` definition | equal M0 / C17 | IN-TXN |
| PC-13 | `current_setting('session_replication_role')` in the migration session | `origin` | IN-TXN |
| PC-14 | Table `relacl` (exact text, including every `service_role` and `PUBLIC` entry), column `attacl` for every column, `relrowsecurity`, `relforcerowsecurity`, policy set digest | equal M0-final | IN-TXN |
| PC-15 | (Reworded, C43, N-06.) Only dependency recorded in `pg_depend` on `public.validate_sierra_calendar_event_timezone()` is the trigger `calendar_events_validate_timezone` (`classid = 'pg_trigger'::regclass`, `deptype = 'n'`), apart from the function's own namespace/owner/language entries. **Limitation:** `pg_depend` does not record references from inside PL/pgSQL or SQL-string bodies, so this check does not prove that no function body calls it. That is harmless here: a `returns trigger` function cannot be called directly from SQL, so a body reference could only fail at run time; and step 11 (`DROP FUNCTION` without `CASCADE`) fails on any recorded dependency | exactly that one trigger dependency | IN-TXN |
| PC-16 | Precondition block reads only `pg_catalog` objects and `public.calendar_events` metadata | by construction; reviewed in migration review | Review |
| PC-17 | (C43, N-01.) `sha256` digest of the E-17 inventory rows (SECURITY DEFINER / `session_replication_role` `proconfig` functions across all schemas, with owner, `proconfig`, `proacl`, `md5(prosrc)`), rendered exactly as in E-17 | equal M0-final (any new or changed function aborts) | IN-TXN + PRE-EV |
| PC-18 | (C43, N-02.) Effective table-privilege matrix of E-18 item (b) (7 privileges × the E-18 role set) and the `pg_default_acl` rows of E-09 | equal M0-final | IN-TXN + PRE-EV |
| PC-E | Pre-application evidence E-01…E-19 (§9.2) collected as M0-draft and reconciled; M0-final captured and compared with M0-draft (§9.1); D-C41-01, D-C41-02 and D-C43-01 recorded on that evidence (§5.3, §5.5) | complete | PRE-EV |

### 8.2 Postconditions (before `COMMIT`)

| ID | Check | Expected |
|---|---|---|
| PC-P01 | Old trigger `calendar_events_validate_timezone` | absent |
| PC-P02 | Old function `public.validate_sierra_calendar_event_timezone()` | absent |
| PC-P03 | Trigger set | exactly `calendar_events_set_version` (unchanged from PC-08) + `calendar_events_timezone_guard` (`tgtype` 21, `tgenabled` per D-C41-01, `tgfoid` = new function, empty `tgattr`, null `tgqual`, not internal, not deferrable) + unchanged internal FK triggers |
| PC-P04 | New function attributes | `prolang` plpgsql, `prosecdef` false, `provolatile` `v`, `proconfig` `{search_path=""}`, `prorettype` trigger, `pronargs` 0, `proowner` = PC-02, `md5(prosrc)` = digest of the reviewed body |
| PC-P05 | `set_sierra_calendar_version()` | every PC-10 attribute byte-identical |
| PC-P06 | New function ACL | `proacl` is exactly owner-only EXECUTE; `has_function_privilege(<role>, 'public.guard_sierra_calendar_event_timezone()', 'EXECUTE')` is false for `anon`, `authenticated` and `service_role` |
| PC-P07 | Table `relacl`, RLS flags, policies, constraints, indexes, columns | unchanged from PC-12/PC-14 values |
| PC-P08 | (Mechanical specification, C43, N-06.) **Object set.** *L* = the set of text values `pg_catalog.pg_describe_object(classid, objid, 0)` over the union of: `pg_class` (`relnamespace = 'public'::regnamespace`), `pg_proc` (`pronamespace = 'public'::regnamespace`), `pg_type` (`typnamespace = 'public'::regnamespace`), `pg_constraint` (`connamespace = 'public'::regnamespace`), `pg_trigger` (`tgrelid` is a `public` relation), `pg_policy` (`polrelid` is a `public` relation), `pg_rewrite` (`ev_class` is a `public` relation) and `pg_event_trigger` (all rows), each with its own catalog's `regclass` as `classid`. **Pre.** In the PC block, after the lock and before any DDL, compute *L*-pre and store it, newline-separated and sorted `collate "C"`, with `set_config('sierra.c43_pcp08_pre', …, true)` (transaction-local; no table or temporary object). **Post.** Compute *L*-post and assert: (1) *L*-pre EXCEPT *L*-post = exactly {`trigger calendar_events_validate_timezone on table public.calendar_events`, `function public.validate_sierra_calendar_event_timezone()`}; (2) *L*-post EXCEPT *L*-pre = exactly {`trigger calendar_events_timezone_guard on table public.calendar_events`, `function public.guard_sierra_calendar_event_timezone()`}; (3) `count(L-post) = count(L-pre)`. The literal description strings (shown here in their expected schema-qualified form under `search_path = ''`; exact rendering depends on `search_path`) are bound from an ISO run (RH-04) and reviewed with the migration | all three assertions hold |
| PC-P09 | `session_replication_role` | still `origin` |
| PC-P10 | Row count of `calendar_events` | equals the count read in the PC block (no row touched; the lock prevents concurrent change) |
| PC-P11 | (C43, N-04.) `tgenabled` of every trigger on `calendar_events` | guard per D-C41-01 (`'O'` or `'A'`); every other trigger equal to its PC-08 value |
| PC-P12 | (C43, N-02.) Effective table-privilege matrix and `relacl` | identical to PC-14/PC-18 values (the migration changes no privilege) |

## 9. Before/after manifest (C40-M-06)

### 9.1 Method

- Collected only after separate Founder authorization for read-only Development access. All queries read-only; no temporary objects; no data content output except digests.
- Fixed session settings for reproducible text rendering: `TimeZone = 'UTC'`, `DateStyle = 'ISO, YMD'`, `IntervalStyle = 'postgres'`, `extra_float_digits = 1`, `search_path = ''`.
- **Snapshots (defined C43, N-06):**
  - **M0-draft** = the first complete read-only snapshot E-01…E-19, taken before migration drafting. It is the source of the IN-TXN literal values bound into the draft migration and the evidence on which D-C41-01, D-C41-02 and D-C43-01 are recorded.
  - **M0-final** = a fresh complete snapshot E-01…E-19 taken immediately before application (same authorized session window as the apply, after the apply authorization and before `BEGIN`). It is compared item by item with M0-draft. Any difference stops the application: either it is explained and the migration's literals are re-bound and re-reviewed, or it is not explained and the apply is abandoned. M0-final is the baseline for the M1 comparison and for the FRI induction base of existing rows (§4.6).
  - **M1** = after application. **M-IM** (optional) = before and after IM runs.
  - **M-P** = periodic snapshot after application (§9.4). **M-R** = snapshot after any restore, PITR, maintenance or privileged operation touching the database (§9.4).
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
| E-08 | Functions (existing two; new one in M1) | `md5(prosrc)`, `sha256(pg_get_functiondef(oid))`, `prolang`, `provolatile`, `prosecdef`, `proconfig`, `proowner::regrole`, `proacl`, `prorettype`, `pronargs` |
| E-09 | Default privileges | all `pg_default_acl` rows for schema `public` and global (`defaclnamespace = 0`), with `defaclrole::regrole`, `defaclobjtype`, `defaclacl` |
| E-10 | Roles and replication controls | for `anon`, `authenticated`, `service_role`, `authenticator`, table owner, `current_user`, and every role in the E-18 role set: `rolsuper`, `rolreplication`, `rolbypassrls`, `rolinherit`, `rolcanlogin`; memberships (`pg_auth_members` with `admin_option`, `inherit_option`, `set_option`); `pg_settings` (`context`, `setting`) for `session_replication_role`; `pg_parameter_acl` rows; `has_parameter_privilege(<role>, 'session_replication_role', 'SET')` per role; `pg_db_role_setting` entries |
| E-11 | Event triggers | `pg_event_trigger`: `evtname`, `evtevent`, `evtenabled`, `evtfoid::regprocedure`, function owner and `prosecdef` |
| E-12 | Publication / subscription | `pg_publication_rel` and `pg_publication_tables` membership for the table; `pg_subscription`, `pg_subscription_rel` (existence only) |
| E-13 | Migration history and apply path | full `supabase_migrations.schema_migrations` (version, name; statements digest if available) ordered by version; documented transaction behavior of the authorized apply path |
| E-14 | Data digest (no content) | (Empty-table behavior fixed, C43, N-06.) `count(*)`; `coalesce(encode(sha256(convert_to(string_agg(id::text \|\| ':' \|\| encode(convert_to(timezone,'UTF8'),'hex') \|\| ':' \|\| version::text \|\| ':' \|\| to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US') \|\| ':' \|\| to_char(updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US'), E'\n' order by id), 'UTF8')),'hex'), 'EMPTY')`; plus a whole-row digest of `t::text` per row aggregated the same way under the fixed session settings, also wrapped in `coalesce(…, 'EMPTY')`. `string_agg` over zero rows is NULL; the literal `EMPTY` makes an empty table a fixed, comparable value |
| E-15 | Timezone catalog | `count(*)` and `coalesce(encode(sha256(convert_to(string_agg(name, E'\n' order by name collate "C"),'UTF8')),'hex'), 'EMPTY')` from `pg_timezone_names` (names only; offsets vary with time); presence of `Asia/Ho_Chi_Minh`, `Asia/Saigon`, and the TZ-08 browser-emitted identifiers |
| E-16 | Stored-identifier drift | count of `calendar_events` rows whose `timezone` is not a current catalog member (count only) |
| E-17 | (C43, N-01.) SECURITY DEFINER / `proconfig` inventory, all schemas | Query below. Output fields, one row per function, ordered by schema, name, arguments: `schema`, `name`, `args`, `lang`, `prosecdef`, `proconfig`, `owner`, `owner_super`, `owner_replication`, `owner_bypassrls`, `owner_can_set_srr`, `owner_acts_as_table_owner`, `owner_table_trigger`, `owner_table_write`, `anon_exec`, `authenticated_exec`, `service_role_exec`, `proacl`, `prosrc_md5`, `exposed`. Plus: the PostgREST exposed-schema list (`pg_db_role_setting` entry `pgrst.db_schemas` for `authenticator`, or the platform setting as available), and `cron.job` (`jobid`, `username`, `md5(command)`, `active`) if the `cron` schema exists. Then the §5.4 classification (a)/(b)/(c) of every row, recorded by the Technical Lead |
| E-18 | (C43, N-02.) Table-privilege matrix, memberships and trigger-creation ability | Queries below. (a) `aclexplode(relacl)` rows for `calendar_events`: `grantor::regrole`, grantee (`0` rendered as `PUBLIC`), `privilege_type`, `is_grantable`; and `aclexplode(attacl)` per column. (b) Effective matrix: for each role in the role set *R* and each of `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`: `has_table_privilege(role, 'public.calendar_events', priv)`. *R* = {`anon`, `authenticated`, `service_role`, `authenticator`, table owner, `current_user`} ∪ every grantee in (a) ∪ every role that is a member (direct or transitive) of any of those. (c) For every pair in *R*: `pg_has_role(a, b, 'MEMBER')`, `pg_has_role(a, b, 'USAGE')` and, on PG16+, `pg_has_role(a, b, 'SET')` (the `SET ROLE` path). (d) Table owner, owner attributes. (e) Applicable `pg_default_acl` rows (E-09) for object type `r`. (f) `can_create_trigger(role)` = `has_table_privilege(role, 'public.calendar_events', 'TRIGGER')`, together with whether the role has `CREATE` on any schema (`has_schema_privilege`) or EXECUTE on any existing `returns trigger` function |
| E-19 | (C43, N-04.) Restore and replication context | `tgenabled` of every trigger on `calendar_events` and `learning_plans` (same as E-07, recorded separately as the post-restore check value); E-12 publication/subscription facts; the project's backup type and Postgres version string as shown by the platform (physical/PITR versus logical), read-only and only under authorization; the restore path any DR runbook would use. Public documentation is recorded as documentation, never as project evidence |

Design listings for E-17 and E-18 (illustrative, read-only, **not executed**; the exact text is fixed when the evidence task is separately authorized and reviewed):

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

These listings are not complete queries for every E-17/E-18 field (for example the exposed-schema literal and the role set *R* are bound from earlier evidence). Expected output fields are those named in the table above; no expected values are assumed.

### 9.3 Exact expected delta (M0-final → M1)

1. +1 function `public.guard_sierra_calendar_event_timezone()` with the PC-P04/PC-P06 attributes.
2. +1 trigger `calendar_events_timezone_guard` with the PC-P03/PC-P11 attributes.
3. −1 trigger `calendar_events_validate_timezone`.
4. −1 function `public.validate_sierra_calendar_event_timezone()` (required by this replacement strategy).
5. +1 migration history row for the authorized application (version as assigned by the apply path, §11.3).
6. In E-17: no change (the new function is SECURITY INVOKER with `proconfig = {search_path=""}`, so it is not an E-17 row). In E-18: no change.

Everything else, including E-14 digests, E-15 catalog digest (unless a platform tzdata change is independently explained), event triggers, default privileges, role settings, the E-17 inventory and the E-18 matrix, must be identical. Any other difference fails the audit.

### 9.4 Periodic, post-restore and post-maintenance verification (C43, N-02, N-04)

Runbook requirement proposed by this design (cadence values are Technical Lead proposals subject to the focused review; they are not Founder decisions):

- **M-R (after any restore, PITR, platform maintenance, privileged repair, or any operation by owner or superuser on the database):** before the environment is used again, re-run E-05, E-07, E-08, E-17, E-18 and E-19, and E-14/E-16 where data may have changed. Assert: the trigger set on `calendar_events` equals PC-P03; `tgenabled` of the guard equals the D-C41-01 value (in particular, under B or C it is still `'A'` and was not downgraded by `ENABLE TRIGGER ALL`, §5.6); the guard and `set_version` function attributes equal M1; the E-17 inventory and E-18 matrix equal M1 or every difference is explained and assessed. Any mismatch is an incident: stop Cloud writes for the environment and escalate; do not "repair" by ad-hoc DDL.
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
- A reverse-forward migration (working name `restore_calendar_timezone_validator`) must be drafted and independently reviewed **alongside** the forward migration, before the forward migration is applied. Its design: same transaction/lock pattern (§7); exact preconditions that the C41 state is present (PC-P01…PC-P10 values); recreate `public.validate_sierra_calendar_event_timezone()` with the exact C17 body (`md5(prosrc)` = `ea76348e…`), same attributes and revokes; recreate `calendar_events_validate_timezone` BEFORE INSERT OR UPDATE; drop `calendar_events_timezone_guard` then its function; postconditions back to the M0 trigger/function state.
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
| IM-10h | (C43, N-01.) CAT: E-17 inventory and §5.4 classification | CAT | Every SECURITY DEFINER / `session_replication_role`-`proconfig` function classified (a) or (b); any (c) blocks D-C41-01/D-C41-02 until resolved | f |
| IM-10i | (C43, N-02.) CAT: E-18 privilege matrix; trigger set re-checked | CAT | Matrix equals M1; trigger set equals PC-P03; every `TRIGGER` holder listed and assessed under §5.5 | f, h |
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
| RH-02 | Measure lock wait and hold duration of the full transaction on a table sized like Development |
| RH-03 | Measure per-row INSERT cost of the membership scan for single inserts and Guest-import-sized batches; record catalog count |
| RH-04 | Apply the forward migration and then the reverse-forward migration; M-manifests match expectations at each step |
| RH-05 | Precondition negative tests: introduce each drift (extra trigger, changed function body, existing guard name, non-UTF8 database where feasible, **new SECURITY DEFINER function (PC-17), changed table grant (PC-18)**) and confirm `C41 precondition failed` with no change |
| RH-06 | (C43, N-04; **mandatory if D-C41-01 = B or C**.) With the guard `ENABLE ALWAYS`, run `pg_dump --data-only` → `pg_restore --data-only --disable-triggers` (as superuser) into the ISO database; confirm the guard did not fire during the load and that afterwards `tgenabled = 'O'` (downgrade); confirm M-R (§9.4) detects it |
| RH-07 | (C43, N-04; required where logical replication or a replica-mode restore path is relevant.) Replica-mode apply: under `session_replication_role = replica`, INSERT a drifted-identifier row and UPDATE a row's timezone, with the guard at `'O'` and at `'A'` (and option C if chosen); record outcomes and `set_version` behavior |
| RH-08 | (C43, N-04.) Full schema-and-data `pg_dump`/`pg_restore` of an ISO database containing a drifted row, with the guard at `'O'` and at `'A'`: confirm rows restored byte-identical (E-14), guard and `set_version` did not fire, and the restored `tgenabled` equals the source (TQ-04) |
| RH-09 | (C43, N-04.) Data-only load into an existing schema with triggers enabled in origin mode: confirm `set_version` resets `version`/`created_at`/`updated_at` (E-14 differs) and drifted rows fail `22023` |

## 13. Review and authorization sequence

Updated C43 to reflect C42 conditions C-1…C-4. No step below is authorized by this document.

1. Independent read-only review of revision 2 (C42): done, PASS WITH CONDITIONS; not accepted for drafting.
2. **C-1:** this revision 3 (C43) fixes N-01, N-02 and N-04 and the LOW/INFO items, and receives a fresh focused independent review (prompt `docs/calendar/c43-claude-independent-review-prompt-v1.md`). Revision 3 is not accepted until that review says so.
3. **C-2:** separate Founder authorization for read-only Development evidence; collect M0-draft (E-01…E-19), including the E-17 and E-18 inventories and E-19 restore context; Technical Lead reconciliation and §5.4/§5.5 assessments.
4. **C-3:** Founder/Technical Lead record D-C41-01 (enable mode) and the Founder records D-C41-02 (enforcement-boundary reading), both on that evidence (§5.3 evidence prerequisites; Founder may waive a named item only explicitly and in writing).
5. **C-4:** Founder records D-C43-01 (revoke of `TRIGGER`/`TRUNCATE`/`REFERENCES` from `service_role`, and scope). If a revoke is chosen, this design is revised and re-reviewed before drafting.
6. Founder decides CA-01 (contract/runbook clarification) using the corrected §5.6/§10 content. May follow drafting but must precede application.
7. Bind IN-TXN literals from M0-draft; draft the forward and reverse-forward migration files (unapplied) only after steps 2–5.
8. Independent read-only SQL review of the exact migration blobs against the accepted design.
9. ISO rehearsal RH-01…RH-09 (RH-06 mandatory if B or C; RH-07 where relevant) and ISO IM cases.
10. Separate explicit Founder authorization before applying anything to Development, naming Development (`gzfomoeyeqaeaubwmbmd`) and the exact migration blob. Approved apply path only; no `db push`, no `migration repair`, no Production. M0-final captured and reconciled with M0-draft immediately before application.
11. Ambiguity handling per §11.2; M1 manifest; DEV/API/CAT IM cases; then M-P/M-R per §9.4.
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
| R-15 | (C43, N-01.) SECURITY DEFINER / `proconfig` escalation from API roles | §5.4; E-17, PC-17, IM-10h pending; unknown until evidence |
| R-16 | (C43, N-02.) `TRIGGER`/`TRUNCATE`/`REFERENCES` held by `service_role` or other non-governance roles | §5.5; E-18 pending; D-C43-01 OPEN; M-P control (§9.4) |
| R-17 | (C43, N-04.) Silent `ENABLE ALWAYS` → `'O'` downgrade by `ENABLE TRIGGER ALL` | §5.6; PC-P11; M-R; RH-06 (mandatory if B/C) |
| R-18 | (C43, N-04.) Trigger-enabled restore resets `version`/timestamps (not byte-preserving) | §5.6 item 4; RH-09; CA-01 content |
| R-19 | (C43, N-05.) `22023` masked in mixed-defect batches | §3.5; IM-09c/IM-09d; future Adapter must pre-validate batches |
| R-20 | (C42 N-11.) INSERT membership cost per row | RH-03 pending. A statement-level `AFTER INSERT … REFERENCING NEW TABLE` check (one catalog scan per statement) is recorded **only as a possible future option** if RH-03 shows unacceptable cost. It is **not adopted or recommended**; it would need its own FRI, precedence and upsert analysis and a separate review |

**Unresolved technical questions (C43):**
- **TQ-01** Whether the Supabase Dashboard logical-backup restore (`psql` as `postgres`; documented "all triggers will run") fires `calendar_events` triggers on that table's own rows, given that a full plain dump creates the table's triggers after its data. Depends on the backup file's form and the restore target. Project-specific verification required (E-19, RH-08/RH-09).
- **TQ-02** Whether the project's `postgres` role can run `ALTER TABLE … DISABLE TRIGGER ALL` (internal RI triggers) or `pg_restore --disable-triggers`, which PostgreSQL documents as requiring superuser.
- **TQ-03** Which roles in this project hold `SET` on `session_replication_role` (directly, via `pg_parameter_acl`, or as superuser), and whether any SECURITY DEFINER function owner is among them (E-10, E-17).
- **TQ-04** Whether `pg_dump`/`pg_restore` for this project's PostgreSQL 17.12 reproduces a non-default `tgenabled` (`'A'`) after a full restore (expected from `pg_dump` behavior; to be confirmed by RH-08).
- **TQ-05** The project's PostgREST exposed-schema setting and whether any EXECUTE-able SECURITY DEFINER function outside `public` is reachable through an exposed RPC (E-17).

**Open decisions (none is made or implied by this document):**
- **D-C41-01** — guard enable mode: A (`ENABLE`), B (`ENABLE ALWAYS`), or C (`ENABLE ALWAYS` with replica-mode INSERT membership skipped). Owner: Founder/Technical Lead. OPEN. Evidence prerequisites in §5.3.
- **D-C41-02** — acceptance of the enforcement-boundary reading of contract §6 (database-enforced for ordinary application roles; governance-enforced for owner, superuser, replica, restore and maintenance paths), or instruction to amend the contract / add controls. Owner: Founder. OPEN.
- **D-C43-01** — whether to revoke `TRIGGER`, `TRUNCATE` and/or `REFERENCES` on `calendar_events` from `service_role` (and any other non-governance holder found by E-18), and whether in this migration or a separate one. Owner: Founder (scope). OPEN. Not added to the migration (§5.5, §7).
- **CA-01** — whether to add the §5.6/§10 lifecycle consequences to contract §4.3/§13.2 or only to a DR runbook. Owner: Founder. OPEN.

## 15. Current governance state

- C40 review of revision 1: **FAIL** (unchanged). C42 review of revision 2: **PASS WITH CONDITIONS** (C-1…C-4); revision 2 not accepted for drafting. **Revision 3 is not reviewed and claims no PASS.**
- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. Cloud Adapter: **BLOCKED**.
- No SQL migration has been created. No SQL has been executed. No Supabase, Development or Production database was accessed or changed. No role, grant, policy, trigger or function was changed. No application code, Cloud Adapter, runtime test, PR, merge or deployment work occurred. Applied migrations C17 and D02 are untouched. Every IM case, rehearsal and evidence item in this document is unexecuted.
- **NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.** No migration drafting until C-1…C-4 (§13) are met. No Development or Production database operation and no Cloud Adapter implementation is authorized.

**Next action:** fresh focused independent read-only review of this revision 3 against C42, using `docs/calendar/c43-claude-independent-review-prompt-v1.md` and the exact blobs it names. Founder/Technical Lead decisions D-C41-01, D-C41-02, D-C43-01 and CA-01 remain OPEN and must not be recorded before the §5.3 evidence prerequisites are met or explicitly waived by the Founder.
