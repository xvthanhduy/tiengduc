# SIERRA Calendar — C39 Forward SQL Design (Draft, revised by C41)

**Status:** DESIGN DRAFT, REVISION 2 (C41 remediation of the C40 review). NOT INDEPENDENTLY REVIEWED IN THIS REVISION. NOT AUTHORIZED FOR MIGRATION DRAFTING OR APPLICATION.  
**Date:** 2026-12-21  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Revision history:**
- Revision 1 (C39): blob `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0`, commit `24c60b9ef5f00bd8d701094384f358bcab315c40`. Independently reviewed by C40: **FAIL** (0 BLOCKER, 3 HIGH, 7 MEDIUM, 6 LOW, 6 INFO).
- Revision 2 (C41): this document. Finding-by-finding disposition is in `docs/calendar/c41-remediation-record-v1.md`.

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

Verified by the C41 author by anonymous clone of the branch before editing:

| Artifact | Path | Blob / value |
|---|---|---|
| Branch HEAD at C41 start | — | `3842a984b0955d6027ae43d41ae7133bd305e5c9` |
| C39 revision 1 (this file, before C41) | `docs/calendar/c39-forward-sql-design-draft-v1.md` | `f32d538172f69ecd38a5e5dca363b00ec7b7b0d0` |
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `56899aa5f40c32a6c97cac975065d2b73eecded9` |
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

This is a classification change from C17, where the BEFORE validator raised `22023` for NULL, `''` and over-length values before constraints ran. The write is still rejected in every case, so nothing is weakened. The client already rejects empty or unknown identifiers before any network request (contract §4.3). The change must be asserted (IM-02d…f) and confirmed by the independent reviewer as not conflicting with contract §6.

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

So an UPDATE that changes both `user_id` and `timezone` returns `23514` (unchanged from C17). In a multi-row statement, the first failing row in queue order determines the error; the whole statement aborts either way. The precedence is PostgreSQL 17 documented/source behavior and must be asserted (IM-12e) rather than assumed.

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
- The `set_version` BEFORE INSERT trigger still runs on proposed rows that later conflict. It only sets `version`, `created_at` and `updated_at` on a tuple that is then discarded, so it has no effect.

The `ELSE` branch (any other `TG_OP`) raises `P0001` with message `Calendar timezone guard invoked for unexpected operation`. It is unreachable while the trigger events are exactly INSERT OR UPDATE.

### 4.5 Why not `UPDATE OF timezone`

A column-list UPDATE trigger fires only when the column appears in the statement's SET list. PostgreSQL documents that changes made to the row by BEFORE UPDATE triggers are not considered. A trigger (or a later schema addition) that changes `timezone` without the client's SET list naming it would then escape the guard. The guard must fire on every UPDATE event and decide by comparing bytes. The same applies to a `WHEN` clause: none is used, because the byte comparison belongs inside the function where its NULL semantics are fixed.

### 4.6 Remaining AFTER-trigger risk: nested and indirect writes

AFTER ROW alone does **not** prove an unconditional final-state invariant. The analysis:

1. **Nested write by another trigger.** Another trigger (BEFORE or AFTER, on this or another table) can execute a separate `UPDATE public.calendar_events …`, including after the guard has inspected the original event. That nested UPDATE is itself an UPDATE statement on `calendar_events`. It fires the table's row triggers again, including `calendar_events_timezone_guard`, at the end of the nested statement, with `OLD` = the version it replaces and `NEW` = the version it writes. A byte change raises `PZ001` and aborts the nested statement, and with it the outer statement unless the error is caught and the subtransaction rolled back, in which case the nested change does not persist either.
2. **Same-row update from a BEFORE trigger of the same command.** PostgreSQL rejects a BEFORE-trigger update or delete of a row that the current command is already updating (SQLSTATE `27000`, triggered data change violation). Rehearsal must confirm this (IM-10c).
3. **Induction.** Every committed row version is created by INSERT (membership-checked) or by an UPDATE whose guard event compared it with its immediate predecessor. Hence, under the preconditions below, the committed final value equals the value first inserted. This is the **conditional final-row invariant (FRI)**.

**Preconditions of the FRI (all must hold; each is asserted in-migration or evidenced, §8–§9):**

| ID | Precondition | How it is secured |
|---|---|---|
| FRI-1 | The guard trigger exists with `tgtype = 21`, no `tgattr`, no `tgqual`, not a constraint trigger, enable state as decided (D-C41-01) | In-migration postcondition; manifest; IM-10a |
| FRI-2 | The write is executed in a session where the guard fires: `session_replication_role = 'origin'` (or any value if D-C41-01 chooses `ENABLE ALWAYS`), and the trigger is not disabled | Role/parameter-ACL evidence (§5); governance for roles that can change either |
| FRI-3 | `calendar_events` is an ordinary table (`relkind = 'r'`), not partitioned, with no inheritance parent or children | In-migration precondition PC-05/06; manifest |
| FRI-4 | No rewrite rules on `calendar_events` | In-migration precondition PC-07; manifest |
| FRI-5 | The non-internal trigger set is exactly {`calendar_events_set_version`, `calendar_events_timezone_guard`}; internal triggers are exactly the FK triggers of the expected constraints | In-migration pre/postcondition PC-08; manifest; IM-10a |
| FRI-6 | No trigger function on `calendar_events` is `SECURITY DEFINER` (so no trigger can run a nested write with elevated rights to change `session_replication_role` or trigger state) | PC-09/10; manifest |
| FRI-7 | The column is changed only by DML. Owner DDL that rewrites column values without row triggers (`ALTER TABLE … ALTER COLUMN timezone TYPE … USING …`, `ALTER TABLE … DISABLE TRIGGER`, `DROP TRIGGER`) is excluded | Governance (§5.2); any such DDL requires a separately reviewed migration |

**Prevention / detection / exclusion summary.**
- Prevented by the database: nested DML writes that fire the guard (FRI-1…FRI-6 hold).
- Detected: drift of the trigger set, functions, enable state or table shape is detected by the in-migration preconditions (at apply time) and by the before/after and periodic manifest comparison (§9). The manifest's row digest detects silent changes between snapshots but does not prevent them.
- Excluded (governance only): sessions in replica mode under ordinary `ENABLE`, disabled triggers, owner DDL, superuser sessions, restore with `--disable-triggers`, physical-level operations. See §5.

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

- Trigger enable states (`pg_trigger.tgenabled`): `O` (ordinary `ENABLE`, fires when `session_replication_role` is `origin` or `local`), `R` (`ENABLE REPLICA`, fires only in `replica`), `A` (`ENABLE ALWAYS`, fires in every mode), `D` (disabled).
- `session_replication_role` has `superuser` context. On PostgreSQL 15+ a superuser can `GRANT SET ON PARAMETER session_replication_role` to other roles (`pg_parameter_acl`). Supabase may grant it to platform roles; this is unknown for this project.
- Logical replication apply workers run in `replica` mode. `pg_dump` data-only output and `pg_restore --disable-triggers` either disable triggers (superuser) or rely on replica mode.
- `ALTER TABLE … DISABLE/ENABLE TRIGGER`, `DROP TRIGGER`, `ALTER COLUMN … TYPE … USING` require table ownership (or superuser).
- `BYPASSRLS` (held by Supabase `service_role`) bypasses RLS policies, not triggers.

### 5.2 Boundary table

| Actor / path | Can write `calendar_events`? | Guard fires? | What enforces the timezone invariant | Evidence required (pre-application, read-only) |
|---|---|---|---|---|
| `anon` | No (table privileges revoked by C17) | n/a | Table privileges | `relacl`; `has_table_privilege('anon', …)` |
| `authenticated` (PostgREST / supabase-js) | Yes, under RLS | Yes, provided it cannot set `session_replication_role` and is not owner | **Database (guard)** | `rolsuper`, `rolreplication`, `rolbypassrls`; membership in owner role; `pg_parameter_acl` for `session_replication_role`; `pg_settings.context` |
| `service_role` | Unknown grants in this project; bypasses RLS | Yes, under the same conditions | **Database (guard)**, if evidence confirms it cannot set replica mode or own/alter the table; otherwise governance | As above, for `service_role`; its table grants |
| Table owner (expected `postgres` on Supabase; unverified) | Yes | Yes for ordinary DML; but owner can `DISABLE TRIGGER`, `DROP TRIGGER`, rewrite the column by DDL | **Governance**: owner-path changes are privileged maintenance under contract §6 and require an explicit owner-approved, separately reviewed design | `relowner`; who can `SET ROLE` to the owner |
| Superuser (platform, e.g. `supabase_admin`) | Yes | Can be bypassed at will | **Governance / platform operator controls** | `rolsuper` list |
| `session_replication_role = replica` session | Yes, if role may set it | `O`: **no**; `A`: yes | `O`: governance; `A`: database (except against owner/superuser, who can change `tgenabled`) | `pg_parameter_acl`; `pg_db_role_setting` for role/database defaults |
| Disabled trigger (`tgenabled = 'D'`) | Yes | No | Governance; detected by manifest | `tgenabled` in every manifest |
| Logical replication into this table | Only if a subscription targets it | `O`: no; `A`: yes | `O`: governance; `A`: database, with INSERT membership applied to replicated rows (§5.3) | `pg_subscription` / `pg_subscription_rel` on Development; publication membership (`pg_publication_rel`) for completeness |
| Logical restore (`pg_dump` / `COPY` with triggers enabled) | Yes | Yes | Database; INSERT membership rejects drifted identifiers (§10.4) | Runbook |
| Restore with `--disable-triggers` or in replica mode | Yes (superuser / replica-capable role) | `O`: no; `A`: yes in replica mode, never when disabled | Governance | Runbook |
| Physical backup / PITR / `pg_upgrade` | Byte-preserving, no row triggers | n/a | Byte preservation; governance | Platform |
| Privileged maintenance / repair / migrations | Yes | Depends on method | **Governance**: contract §6 requires explicit owner-approved design | Change log; manifest |

**Statement of the boundary.** The guard enforces timezone immutability and INSERT membership at the database for `authenticated` and (subject to evidence) `service_role` writes executed with the guard enabled and firing. It does **not** protect against the table owner or a superuser, who can disable, drop or bypass it, or against any role able to switch to replica mode while the trigger is ordinarily enabled. Those paths are governance-enforced. No document may claim the trigger protects against them.

Whether this boundary satisfies contract §6 sentence 1 ("The database MUST reject an UPDATE that changes … including direct authenticated API writes") read together with sentence 4 (privileged paths "MUST NOT change the timezone unless separately authorized") is an interpretation the Founder must confirm (D-C41-02). The design's reading: the first sentence binds authenticated API writes and ordinary application roles, which the guard enforces; the privileged-path sentence is a governance requirement, which no trigger can enforce against owner or superuser. If the Founder does not accept this reading, a contract amendment or additional platform controls are required. Neither is proposed silently.

### 5.3 `ENABLE` versus `ENABLE ALWAYS` (decision D-C41-01, OPEN)

| Aspect | A: ordinary `ENABLE` (`tgenabled = 'O'`) | B: `ENABLE ALWAYS` (`'A'`) | C: `ENABLE ALWAYS` + INSERT membership skipped when `session_replication_role = 'replica'` |
|---|---|---|---|
| Replica-mode UPDATE that changes timezone | Not rejected (governance) | Rejected `PZ001` | Rejected `PZ001` |
| Replica-mode INSERT of an identifier absent from target catalog (logical replication apply, data-only restore) | Accepted (trigger silent) | **Rejected `22023`**: subscription apply stalls / restore fails for drifted historical rows | Accepted; immutability still enforced on UPDATE |
| Historical rows whose identifier left the catalog | Unaffected | Re-insertion by replication/restore fails (C40-L-06 amplified) | Unaffected |
| Behavior consistency with `set_version` (`'O'`) | Same mode | Guard fires while `set_version` does not in replica mode (replicated `version` values pass through; guard still checks bytes) | Same as B |
| Owner / superuser | Can bypass | Can still `ALTER TABLE … ENABLE/DISABLE TRIGGER`; bypass remains | Same as B |
| Contract fit | Relies on D-C41-02 governance reading for replica paths | Closer to "all paths" for UPDATE; INSERT membership applied to privileged replication/restore paths | Weakens INSERT membership on replica paths; contract §6 privileged-path clause requires an owner-approved design for that |
| Extra statement in migration | none | `ALTER TABLE public.calendar_events ENABLE ALWAYS TRIGGER calendar_events_timezone_guard;` | as B + function change |

**Technical Lead analysis (not a decision):** if pre-application evidence shows that neither `authenticated` nor `service_role` can set `session_replication_role`, and no subscription targets `calendar_events`, then replica mode is reachable only by owner/superuser-class roles, which can change `tgenabled` anyway. Option A then loses nothing that B would actually enforce, and avoids B's restore/replication failure modes. If evidence shows an application-reachable role can set replica mode, Option A leaves an ordinary-role bypass that contract §6 forbids, and B or C (or revoking that parameter grant) becomes necessary.

**Status: OPEN.** The migration cannot be drafted until the Founder/Technical Lead records D-C41-01, informed by evidence E-07…E-10 (§9.2). The design remains conditional on it: postcondition PC-P03 and manifest expectations take `tgenabled ∈ {'O','A'}` as decided.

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
- **PRE-EV:** evidence gathered read-only before application is authorized (part of the M0 manifest, §9). Literal expected values for IN-TXN checks that are not derivable from source are bound from M0 at migration-drafting time and reviewed with the migration.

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
| PC-14 | Table `relacl`, `relrowsecurity`, `relforcerowsecurity`, policy set digest | equal M0 | IN-TXN |
| PC-15 | No other function in `public` references `validate_sierra_calendar_event_timezone` (`pg_depend`) | none (only the trigger) | IN-TXN |
| PC-16 | Precondition block reads only `pg_catalog` objects and `public.calendar_events` metadata | by construction; reviewed in migration review | Review |
| PC-E | Pre-application evidence E-01…E-14 (§9.2) collected and reconciled; D-C41-01 and D-C41-02 recorded | complete | PRE-EV |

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
| PC-P08 | No other object in `public` was created or dropped by the transaction except the expected function and trigger (compare object list digest captured in PC block via transaction-local settings or literal M0 values) | as expected |
| PC-P09 | `session_replication_role` | still `origin` |
| PC-P10 | Row count of `calendar_events` | equals the count read in the PC block (no row touched; the lock prevents concurrent change) |

## 9. Before/after manifest (C40-M-06)

### 9.1 Method

- Collected only after separate Founder authorization for read-only Development access. All queries read-only; no temporary objects; no data content output except digests.
- Fixed session settings for reproducible text rendering: `TimeZone = 'UTC'`, `DateStyle = 'ISO, YMD'`, `IntervalStyle = 'postgres'`, `extra_float_digits = 1`, `search_path = ''`.
- **M0** = before application (also the source of IN-TXN literal values). **M1** = after application. Optionally M-IM before and after IM runs.
- Comparison: every item of M1 must equal M0 except the expected delta (§9.3). Any unexplained difference fails the audit. **No no-change claim without both snapshots.**

### 9.2 Items

| # | Area | Required evidence |
|---|---|---|
| E-01 | Database | `version()`, `server_version_num`, `getdatabaseencoding()`, `datcollate`, `datctype`, `datlocprovider`, `datlocale`/`daticulocale`, `datcollversion` |
| E-02 | Columns | for every column: `attnum`, `attname`, `format_type`, `attnotnull`, `pg_get_expr(adbin)`, `attcollation` (+ `collname`, `collprovider`, `collisdeterministic`), `attidentity`, `attgenerated` |
| E-03 | Constraints | `conname`, `contype`, `convalidated`, `condeferrable`, `pg_get_constraintdef(oid)` for every constraint on the table and every FK referencing it |
| E-04 | Indexes | `pg_get_indexdef`, `indisvalid`, `indisready`, `indisunique` |
| E-05 | Table | `relowner::regrole`, `relacl`, `relkind`, `relpersistence`, `relispartition`, `relreplident`, `relrowsecurity`, `relforcerowsecurity`; `pg_inherits` both directions; `pg_rewrite` rules |
| E-06 | Policies | `polname`, `polcmd`, `polpermissive`, `polroles::regrole[]`, `pg_get_expr(polqual)`, `pg_get_expr(polwithcheck)` |
| E-07 | Triggers | every trigger: `tgname`, `tgtype`, `tgenabled`, `tgfoid::regprocedure`, `tgattr`, `tgqual`, `tgisinternal`, `tgconstraint`, `tgdeferrable`, `pg_get_triggerdef(oid)` |
| E-08 | Functions (existing two; new one in M1) | `md5(prosrc)`, `sha256(pg_get_functiondef(oid))`, `prolang`, `provolatile`, `prosecdef`, `proconfig`, `proowner::regrole`, `proacl`, `prorettype`, `pronargs` |
| E-09 | Default privileges | all `pg_default_acl` rows for schema `public` and global (`defaclnamespace = 0`) |
| E-10 | Roles and replication controls | for `anon`, `authenticated`, `service_role`, table owner, `current_user`: `rolsuper`, `rolreplication`, `rolbypassrls`, `rolinherit`, memberships (`pg_auth_members`); `pg_settings` (`context`, `setting`) for `session_replication_role`; `pg_parameter_acl` rows; `pg_db_role_setting` entries; `has_table_privilege` per role and privilege |
| E-11 | Event triggers | `pg_event_trigger`: `evtname`, `evtevent`, `evtenabled`, `evtfoid::regprocedure` |
| E-12 | Publication / subscription | `pg_publication_rel` and `pg_publication_tables` membership for the table; `pg_subscription`, `pg_subscription_rel` (existence only) |
| E-13 | Migration history and apply path | full `supabase_migrations.schema_migrations` (version, name; statements digest if available) ordered by version; documented transaction behavior of the authorized apply path |
| E-14 | Data digest (no content) | `count(*)`; `encode(sha256(convert_to(string_agg(id::text || ':' || encode(convert_to(timezone,'UTF8'),'hex') || ':' || version::text || ':' || to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US') || ':' || to_char(updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US'), E'\n' order by id), 'UTF8')),'hex')`; plus a whole-row digest of `t::text` per row aggregated the same way under the fixed session settings |
| E-15 | Timezone catalog | `count(*)` and `encode(sha256(convert_to(string_agg(name, E'\n' order by name collate "C"),'UTF8')),'hex')` from `pg_timezone_names` (names only; offsets vary with time); presence of `Asia/Ho_Chi_Minh`, `Asia/Saigon`, and the TZ-08 browser-emitted identifiers |
| E-16 | Stored-identifier drift | count of `calendar_events` rows whose `timezone` is not a current catalog member (count only) |

### 9.3 Exact expected delta (M0 → M1)

1. +1 function `public.guard_sierra_calendar_event_timezone()` with the PC-P04/PC-P06 attributes.
2. +1 trigger `calendar_events_timezone_guard` with the PC-P03 attributes.
3. −1 trigger `calendar_events_validate_timezone`.
4. −1 function `public.validate_sierra_calendar_event_timezone()` (required by this replacement strategy).
5. +1 migration history row for the authorized application (version as assigned by the apply path, §11.3).

Everything else, including E-14 digests, E-15 catalog digest (unless a platform tzdata change is independently explained), event triggers, default privileges and role settings, must be identical. Any other difference fails the audit.

## 10. Data-lifecycle consequences

1. **Existing rows** are not rewritten, normalized or revalidated. The migration performs no UPDATE.
2. **Drifted identifiers remain editable** in title, description, category, colour, learning-plan link and (where client policy allows) time fields, through UPDATE, PATCH and upsert (IM-04).
3. **Delete and recreate** (contract §6 permits it as not-an-update) is an INSERT and is subject to current-catalog membership. A drifted identifier cannot be re-inserted; the client receives `22023` and follows the fallback picker.
4. **Guest re-import** with a `confirmed_timezone` that has left the catalog fails with `22023`; contract §13.3 "Restart Import with New Timezone" applies. Existing Cloud rows are never retimed.
5. **Logical restore** with triggers enabled fails for drifted rows (`22023`). Restoring them requires a privileged path (triggers disabled or replica mode under option A), which is governance-controlled and must not change timezone bytes. Under option B it fails even in replica mode.
6. These are direct consequences of INSERT-only membership and are consistent with the contract. Whether to also state them in the contract (§4.3/§13.2) or only in a DR runbook is candidate clarification **CA-01**, identified for Founder decision. It is not applied here.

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

**Binding.** Each case maps to the minimum checklist of D03 test plan blob `56899aa5f40c32a6c97cac975065d2b73eecded9`, §6 ("SQL migration tests"), items labelled here:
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
| IM-10a | Catalog: exact trigger set, guard `tgtype` 21, `tgenabled` per D-C41-01, empty `tgattr`, null `tgqual`, not constraint/deferrable; function attributes and ACL (PC-P03…P06) | CAT | Exact match | h |
| IM-10b | ISO: add a test-only BEFORE trigger sorting after `set_version` that rewrites `NEW.timezone` | ISO | UPDATE → `PZ001`; INSERT validates and stores the rewritten final value (proves final-row evaluation) | d, h |
| IM-10c | ISO: test-only AFTER trigger issuing a nested `UPDATE … SET timezone = <other>` on the same row; and a BEFORE trigger attempting a same-row nested update | ISO | Nested change rejected (`PZ001` or `27000`); outer statement rolled back | d, h |
| IM-10d | ISO negative control: same harness without the guard | ISO | Change persists (proves the test can detect failure) | h |
| IM-10e | ISO enforcement boundary: under `session_replication_role = replica`, zone-changing UPDATE with `tgenabled = 'O'` and with `'A'`; with trigger disabled | ISO | `O`: not rejected (documented boundary); `A`: `PZ001`; disabled: not rejected. Results document the boundary; they are not a pass condition for DEV | h |
| IM-10f | CAT: E-10 evidence that `authenticated` and `service_role` cannot set `session_replication_role` or alter the table | CAT | As required by D-C41-01/D-C41-02 | f |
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
| RH-05 | Precondition negative tests: introduce each drift (extra trigger, changed function body, existing guard name, non-UTF8 database where feasible) and confirm `C41 precondition failed` with no change |

## 13. Review and authorization sequence

1. Independent read-only review of this revision and the C41 remediation record (C42).
2. Founder/Technical Lead record D-C41-01 (enable mode) and D-C41-02 (enforcement-boundary reading). Founder decides CA-01 (contract/runbook clarification).
3. Separate Founder authorization for read-only Development evidence (M0, E-01…E-16).
4. Bind IN-TXN literals from M0; draft the forward and reverse-forward migration files (unapplied) only after steps 1–3.
5. Independent read-only SQL review of the exact migration blobs against this design.
6. ISO rehearsal RH-01…RH-05 and ISO IM cases.
7. Separate explicit Founder authorization before applying anything to Development. Approved apply path only; no `db push`, no `migration repair`, no Production.
8. Ambiguity handling per §11.2; M1 manifest; DEV/API/CAT IM cases.
9. Gate A remains NOT PASSED until every criterion is satisfied with evidence and reviewed. Even after Gate A, a separate explicit Founder go-ahead is required before Cloud Adapter implementation.

## 14. Risks and open items

| ID | Item | Status |
|---|---|---|
| R-01 | `PZ001` acceptance | Adopted as design value (§3.4); final on independent review acceptance |
| R-02 | UTF8 encoding / byte comparison | IN-TXN PC-03 + E-01 evidence pending |
| R-03 | Lock strategy | Designed (§7); RH-01/RH-02 pending |
| R-04 | Live inventory vs source | M0 pending authorization |
| R-05 | IM-04 isolation | Procedure §12.1; ISO environment pending |
| R-06 | Extra triggers / privileges | PC-08/PC-10/PC-14; E-07…E-10 pending |
| R-07 | Deployed PostgREST/supabase-js error propagation | IM-07; separately authorized API test pending |
| R-08 | Final-row invariant | Conditional FRI (§4.6); IM-10b…d pending |
| R-09 | Upsert misroute | Resolved by AFTER INSERT semantics (§4.4); IM-03c/IM-04c pending |
| R-10 | Bypass paths | Boundary §5; D-C41-01, D-C41-02 OPEN; E-10/E-12 pending |
| R-11 | Default-privilege drift | Explicit revokes + PC-P06; E-09 pending |
| R-12 | Ambiguous apply / recovery | §11; reverse-forward migration to be drafted and reviewed |
| R-13 | Re-insert / restore of drifted identifiers | §10; CA-01 OPEN |
| R-14 | Classification change for NULL / `''` / over-length INSERT (§3.3) | Reviewer to confirm no contract conflict |

**Open decisions (none is made or implied by this document):**
- **D-C41-01** — guard enable mode: A (`ENABLE`), B (`ENABLE ALWAYS`), or C (`ENABLE ALWAYS` with replica-mode INSERT membership skipped). Owner: Founder/Technical Lead. OPEN.
- **D-C41-02** — acceptance of the enforcement-boundary reading of contract §6 (database-enforced for ordinary application roles; governance-enforced for owner, superuser, replica, restore and maintenance paths), or instruction to amend the contract / add controls. Owner: Founder. OPEN.
- **CA-01** — whether to add the §10 lifecycle consequences to contract §4.3/§13.2 or only to a DR runbook. Owner: Founder. OPEN.

## 15. Current governance state

- C40 review of revision 1: **FAIL** (unchanged). This revision is not reviewed.
- Gate A: **NOT PASSED**. Gate B: **NOT PASSED**. D03: **OPEN**. Cloud Adapter: **BLOCKED**.
- No SQL migration has been created. No SQL has been executed. No Supabase, Development or Production database was accessed or changed. No application code, Cloud Adapter, runtime test, PR, merge or deployment work occurred. Applied migrations C17 and D02 are untouched.
- No migration drafting is authorized until the C42 review accepts this design and D-C41-01/D-C41-02 are recorded.

**Next action:** independent read-only review (C42) using `docs/calendar/c41-claude-independent-review-prompt-v1.md`, and Founder/Technical Lead decisions D-C41-01, D-C41-02 and CA-01.
