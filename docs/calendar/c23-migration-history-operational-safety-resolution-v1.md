# SIERRA Calendar Cloud V1 — C23 Migration History & Operational Safety Resolution

**Status:** READ-ONLY INVESTIGATION COMPLETE — D02 MIGRATION NOT APPLIED — NO DATABASE OR REPOSITORY CHANGES
**Repository:** `xvthanhduy/tiengduc`
**Branch:** `feature/sierra-calendar-cloud-v1`
**Target:** Existing Development project `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)
**Production:** NOT ACCESSED
**Cloud Adapter:** BLOCKED

## 1. Objective

Resolve the two operational conditions raised by the C22 independent SQL review:

1. Understand the existing Supabase migration-history version discrepancy and select a safe apply/reconciliation approach.
2. Assess a bounded lock wait for the D02 migration.

This checkpoint is read-only. It does not authorize or apply D02.

## 2. Evidence collected

### 2.1 Remote migration history

A fresh read-only Supabase migration-history listing returned the following Calendar entry:

| Version | Name |
|---|---|
| `20261219172727` | `create_sierra_calendar_cloud_v1` |

The listing also returned the project's other recorded migration entries. No D02 migration entry was present.

This confirms the remote history state at the time of C23. It does not, by itself, compare the remote history with every local migration filename in the Git repository.

### 2.2 Source file identity

The original Calendar migration was fetched from the named feature branch:

- File: `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql`
- Blob SHA: `d1a8d9a26627675823d914ce098aeb44fe883258`

The C17 execution report records that this source was applied through a Supabase migration action and that the remote history version was `20261219172727`.

The D02 migration was also re-fetched:

- File: `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql`
- Blob SHA: `138abdd4e802de20fe72d1fd7f794be2217722ac`

Its contents remain unchanged from the C22-reviewed source. It still has no `SET LOCAL lock_timeout` statement.

### 2.3 Supabase migration-history documentation

Current Supabase CLI documentation states:

- `supabase db push` applies local migrations not already recorded as applied in the remote `supabase_migrations.schema_migrations` table.
- The CLI uses migration timestamps as unique identifiers.
- `supabase migration repair` mutates remote migration history by inserting or deleting records to mark versions applied or reverted.

References:
- https://supabase.com/docs/reference/cli/supabase-db-push
- https://supabase.com/docs/reference/cli/supabase-migration-repair

These documented CLI behaviors do not establish the exact internal behavior of the Supabase migration action used in C17. The C17 report is the available evidence for that action.

## 3. Finding C23-01 — Migration version discrepancy

**Severity:** Medium — migration governance / future CLI workflow.

The original Calendar migration filename timestamp (`20261219090000`) differs from the remote history version (`20261219172727`). This discrepancy is confirmed by the source filename and C17 report, and the remote version was re-confirmed by the C23 migration-history listing.

### Assessment

- The existing remote migration record must not be deleted or rewritten casually.
- Do not assume that the D02 migration action will record the repository filename timestamp.
- Do not run `supabase migration repair` merely to make the values look aligned. That command changes remote history and requires a separately reviewed reconciliation decision.
- Do not run `supabase db push` against this project until the full local-versus-remote migration list has been compared and the baseline discrepancy is understood.
- The current available connector listing shows remote history only; C23 did not run the Supabase CLI's local-versus-remote comparison.

### Recommended apply/history strategy

Before D02 application, choose and document one controlled mechanism:

**Preferred path:** Use a migration workflow that preserves the repository migration timestamp and records the matching version in remote history, after confirming how that workflow interacts with the existing C17 entry.

If the existing Supabase migration action is used again, first establish exactly how it chooses the history version and how that version will be represented in the repository workflow. Do not guess the version or manually insert a history row.

After an authorized D02 application, verify both:
1. The installed database constraint/catalog postconditions.
2. The exact remote migration-history row and its relationship to the repository migration filename.

If these disagree, stop and prepare a separate history-reconciliation decision. Do not blindly rerun the migration or mark it applied manually.

**C23-01 outcome:** Discrepancy confirmed; safe handling strategy defined; exact local/remote CLI reconciliation remains unverified and must be resolved before adopting `db push` as the apply mechanism.

## 4. Finding C23-02 — Lock wait safety

**Severity:** Medium — operational.

The D02 migration currently takes an `ACCESS EXCLUSIVE` lock on `public.learning_plans` without setting a lock timeout.

That lock conflicts with ordinary reads and writes. If another session holds a conflicting lock, the migration can wait. Requests arriving behind the waiting lock can also queue.

### Recommended change

For a reviewed D02 migration revision, add this immediately after `BEGIN` and before the `LOCK TABLE` statement:

```sql
SET LOCAL lock_timeout = '5s';
```

This limits the time PostgreSQL waits to acquire a lock. If the lock cannot be obtained within the limit, the statement fails and the migration transaction aborts; the original constraint should remain intact through transactional rollback.

The 5-second value is an operational recommendation, not a runtime-validated guarantee. It may be adjusted after considering expected traffic and deployment conditions.

A `statement_timeout` is optional and should not be added without separately choosing a suitable bound for constraint validation and the migration's expected duration.

### Apply-time checks

Even with a lock timeout:
- Apply during a low-activity window.
- Avoid concurrent schema changes to `learning_plans`.
- If lock acquisition times out, stop and inspect active sessions before retrying.
- Do not repeatedly retry without understanding the blocker.

**C23-02 outcome:** Recommend a separately reviewed migration revision with `SET LOCAL lock_timeout = '5s'`. The current migration source was not changed.

## 5. Gate matrix

| Gate | Status |
|---|---|
| Remote migration history re-listed | COMPLETE — read-only |
| Existing Calendar remote version confirmed | `20261219172727` |
| Original repository filename and blob re-fetched | COMPLETE |
| D02 source and blob re-fetched | COMPLETE — unchanged |
| Exact local/remote CLI migration comparison | NOT PERFORMED |
| Migration-history apply mechanism fully resolved | OPEN |
| History repair performed | NO |
| Lock-timeout risk assessed | COMPLETE |
| D02 lock-timeout revision created | NO — requires separate review |
| D02 applied | NO |
| Database schema/data changed | NO |
| Production accessed | NO |
| Cloud Adapter | BLOCKED |

## 6. Next actions

1. Inspect the complete local migration directory against the remote history using a read-only `supabase migration list` workflow, without running `db push` or `migration repair`.
2. Decide and document the supported apply mechanism for D02 and the treatment of the pre-existing C17 timestamp discrepancy.
3. Prepare a revised D02 migration containing the reviewed lock timeout, then obtain review of that exact revised blob.
4. Keep D02 unapplied until the owner explicitly approves the exact revised migration.

## 7. Final outcome

**C23: REMOTE HISTORY REVALIDATED / C17 VERSION DISCREPANCY CONFIRMED / APPLY MECHANISM REQUIRES RECONCILIATION / LOCK TIMEOUT IMPROVEMENT RECOMMENDED / NO SOURCE OR DATABASE CHANGES / D02 NOT APPLIED / CLOUD ADAPTER BLOCKED.**
