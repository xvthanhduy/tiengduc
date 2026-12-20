# SIERRA Calendar Cloud V1 — C20 D02 Forward-Migration Design

**Status:** DRAFT PREPARED — NOT INDEPENDENTLY APPROVED — NOT APPLIED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Target:** Existing project `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Production:** NOT ACCESSED  
**Cloud Adapter:** BLOCKED

## 1. Resume verification

- The branch `feature/sierra-calendar-cloud-v1` is present in GitHub.
- C18 was fetched from the branch; blob SHA: `f9c2a3a91ba5005475a0ea5da3fed8d029566e7c`.
- C19 was fetched from the branch; blob SHA: `3254aa7ea35fa709e934f85e813487eaca1026a1`.
- The C18 defect remains: the installed CHECK expression can evaluate to SQL NULL/UNKNOWN when `schema_version` is absent.
- The existing Development database reports PostgreSQL 17.12 and the original constraint remains installed and validated.
- Migration history includes `20261219172727 / create_sierra_calendar_cloud_v1`.

## 2. Owner direction and operating mode

The owner reaffirmed that SIERRA Calendar should be developed/deployed directly using the existing primary Supabase project, without a separate demo/test project and without additional paid resources or providers.

This work uses the existing project only. No new Supabase project, paid branch, paid provider, or additional resource was created.

The no-demo/no-separate-test-environment direction does not remove the need for careful source review, preconditions, or safe change control on a live database. This C20 work did not apply the correction.

Current project usage may still count against plan quotas or billing thresholds; no guarantee of zero usage cost is made.

## 3. Current database evidence

Read-only inspection of the Development database returned:

- Database: `postgres`
- Role: `postgres`
- PostgreSQL: `17.12`
- Constraint: `learning_plans_schema_version`
- Constraint is validated.
- Installed definition still uses `jsonb_typeof(plan_data -> 'schema_version') = 'number' AND plan_data ->> 'schema_version' = '1'`.

A read-only aggregate preflight returned:

| Measure | Count |
|---|---:|
| Existing learning plan rows | 0 |
| Rows rejected by the corrected predicate | 0 |

This is a point-in-time observation, not a guarantee that data cannot change before a future migration. The migration itself repeats the check under a table lock.

## 4. Proposed forward migration

Draft file:

`supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql`

The proposed replacement predicate explicitly converts SQL UNKNOWN to FALSE:

```sql
CHECK (
  COALESCE(
    plan_data ? 'schema_version'
    AND jsonb_typeof(plan_data -> 'schema_version') = 'number'
    AND plan_data ->> 'schema_version' = '1',
    FALSE
  )
)
```

The migration is forward-only and does not rewrite the already-applied historical migration.

### 4.1 Preconditions included

1. Lock `public.learning_plans` for the migration transaction.
2. Require the original constraint to exist.
3. Require its catalog definition to match the observed baseline exactly.
4. Require the replacement constraint name not to exist already.
5. Count existing rows that would violate the corrected predicate.
6. Abort with an exception if any precondition fails.

The preflight count was zero at the time of C20 inspection. The migration rechecks under lock and aborts rather than silently changing existing user data.

### 4.2 Change sequence

1. Add the corrected constraint as `NOT VALID`.
2. Validate the new constraint against existing rows.
3. Drop the old constraint.
4. Rename the corrected constraint to the original canonical name.
5. Commit the transaction.

The operations are transactional. If any step fails before commit, the transaction should roll back and leave the original constraint in place.

### 4.3 Postconditions to verify after an approved application

- Exactly one constraint named `learning_plans_schema_version` exists on `public.learning_plans`.
- Its definition contains the explicit missing-key-safe predicate.
- `convalidated = true`.
- No temporary `learning_plans_schema_version_v2_check` remains.
- Migration history contains the new migration version.
- No table rows were modified by the migration.

## 5. Recovery and rollback plan

- **Before commit / migration failure:** rely on transaction rollback; inspect the constraint catalog and migration history before retrying.
- **After successful commit:** do not restore the old defective constraint. If an unforeseen compatibility issue is discovered, use a separately reviewed forward correction that preserves the missing-key rejection invariant.
- **If precondition finds invalid existing rows:** stop. Do not delete, rewrite, default, or silently repair user data. Prepare a separately reviewed data-repair decision and obtain owner approval before any data change.
- **If migration history and schema state disagree:** stop and reconcile using catalog evidence; do not blindly rerun or mark migration applied manually.

## 6. Review status and gates

| Gate | Status |
|---|---|
| C18 defect evidence recovered | PASS — source verified |
| Current constraint definition re-inspected | PASS |
| Current row-count preflight | 0 existing rows / 0 currently invalid |
| Forward migration draft prepared | COMPLETE |
| Static design review by author | COMPLETE — not independent |
| Independent SQL review | PENDING |
| Owner approval to apply correction | PENDING |
| Migration applied | NOT APPLIED |
| Corrected actual CHECK behavior | NOT RETESTED |
| D03 timezone catalog validation | OPEN |
| D04 JSONB byte boundary | OPEN |
| Cloud Adapter | BLOCKED |

## 7. Important clarification on “no testing”

No separate demo or test Supabase project is being used. The owner wants the existing project to be the direct development/deployment target and wants to avoid additional paid resources.

However, the D02 defect was discovered in the existing database and cannot responsibly be treated as fixed without reviewing and verifying the correction. No disposable test environment or new paid resource is proposed. The forward migration is prepared for the existing project but remains unapplied pending review and approval.

## 8. Next action

Obtain an independent review of the exact migration file and confirm owner approval for applying it to the existing project. After approval, apply the forward migration to that project, inspect postconditions, and validate the actual CHECK behavior. Then proceed to D03 and D04 without creating a separate demo/test project.

**C20 OUTCOME: RESUME VERIFIED / D02 FORWARD MIGRATION DRAFT PREPARED / EXISTING PROJECT DATA PREFLIGHT ZERO ROWS / MIGRATION NOT APPLIED / INDEPENDENT REVIEW AND APPROVAL PENDING / CLOUD ADAPTER BLOCKED.**
