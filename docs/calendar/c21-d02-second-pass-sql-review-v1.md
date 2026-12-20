# SIERRA Calendar Cloud V1 — C21 D02 Second-Pass SQL Review

**Status:** SECOND-PASS REVIEW COMPLETE — NO BLOCKING SQL DEFECT IDENTIFIED — EXTERNAL INDEPENDENT REVIEW NOT CLAIMED — APPLICATION NOT AUTHORIZED BY THIS REVIEW  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Target:** Existing Supabase project `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Production:** NOT ACCESSED  
**Database changes:** NONE  
**Cloud Adapter:** BLOCKED

## 1. Review scope

Reviewed the exact current branch files:

- `supabase/migrations/20261220041200_fix_learning_plans_schema_version_check.sql`
- `docs/calendar/c20-d02-forward-migration-design-v1.md`
- `docs/calendar/cloud-data-contract-v1.md`

The review focused on D02 constraint correctness, migration ordering, preconditions, transaction behavior, data preservation, failure handling and consistency with the contract.

This is a second-pass analysis in the current assistant workflow. It is **not** represented as an independent human/security reviewer approval.

## 2. Findings

### C21-01 — Corrected predicate

**Result: PASS — static logic review.**

The proposed predicate:

```sql
COALESCE(
  plan_data ? 'schema_version'
  AND jsonb_typeof(plan_data -> 'schema_version') = 'number'
  AND plan_data ->> 'schema_version' = '1',
  false
)
```

explicitly maps SQL UNKNOWN to FALSE. It therefore closes the missing-key CHECK loophole while retaining the contract's text-representation requirement for JSON number `1`.

The C18 evidence already established the current expression's missing-key NULL behavior. The proposed predicate has not yet been executed against the installed constraint.

### C21-02 — Preconditions and baseline guard

**Result: PASS — static review.**

The migration:
- acquires an `ACCESS EXCLUSIVE` lock before checking the target table;
- requires the original named constraint to exist;
- compares the existing constraint definition against the recorded baseline;
- stops if the replacement constraint name already exists;
- counts rows that fail the corrected predicate and aborts if any are found.

The exact-definition comparison is intentionally strict. If the live definition differs, the migration stops and requires reconciliation rather than applying against an unreviewed schema.

### C21-03 — Constraint replacement sequence

**Result: PASS — static review.**

The migration adds the corrected constraint as `NOT VALID`, validates it, drops the old constraint, then renames the new constraint to the canonical name. The operations are inside one transaction. A failure before commit should roll back the DDL and retain the original constraint.

The new CHECK is enforced for new or changed rows after it is added, while validation checks existing rows before the old constraint is removed.

### C21-04 — Data preservation

**Result: PASS — static review.**

No data UPDATE, DELETE, defaulting or silent repair is present. The migration aborts if any existing row violates the corrected predicate. The current point-in-time Development preflight found zero rows, but the migration repeats the check while holding its table lock.

### C21-05 — Locking and operational impact

**Result: PASS WITH OPERATIONAL NOTE.**

The `ACCESS EXCLUSIVE` lock is conservative and protects the preflight-to-DDL interval. It can block concurrent reads and writes against `public.learning_plans` for the duration of the migration transaction. The migration should be applied during a low-activity window and should not be left open or run concurrently with other schema work.

No separate paid project or test environment is required for this review.

### C21-06 — Postconditions and recovery

**Result: PASS — design review; execution remains pending.**

The C20 report identifies the required postconditions:
- exactly one canonical constraint name exists;
- the installed definition contains the corrected missing-key-safe predicate;
- the constraint is validated;
- the temporary replacement name is absent;
- migration history contains the new migration;
- no rows were modified by the migration.

The recovery plan is appropriate: rely on transactional rollback before commit; after commit, use a separately reviewed forward correction rather than restoring the defective predicate.

## 3. Review limitations

This review did not:
- execute or parse the migration in the database;
- apply the migration;
- run actual INSERT/UPDATE constraint tests;
- verify migration history after application;
- obtain a separate human reviewer sign-off.

Therefore, the review is a static second-pass result, not runtime validation or external independent approval.

## 4. Gate matrix

| Gate | Status |
|---|---|
| Exact migration source reviewed | PASS |
| Corrected predicate logic | PASS — static |
| Precondition logic | PASS — static |
| Transaction and replacement ordering | PASS — static |
| Data preservation and abort behavior | PASS — static |
| Lock impact documented | PASS |
| Postconditions/recovery design | PASS — static |
| Separate independent reviewer approval | NOT OBTAINED |
| Owner approval for this exact migration | PENDING |
| Migration application | NOT APPLIED |
| Actual CHECK runtime retest | PENDING |
| D03 timezone validation | OPEN |
| D04 JSONB size validation | OPEN |
| Cloud Adapter | BLOCKED |

## 5. Recommendation

The migration is suitable to proceed to the project's explicit approval gate, subject to a separate independent reviewer sign-off if that is required by the project's governance process.

Do not apply it solely on the strength of this second-pass review. Once the exact migration is approved, apply it to the existing authorized Supabase project, verify all postconditions, and perform the required actual CHECK behavior validation. Do not access Production or create a separate paid project.

## 6. Final outcome

**C21: D02 FORWARD MIGRATION SECOND-PASS STATIC REVIEW COMPLETE / NO BLOCKING SQL DEFECT IDENTIFIED / NO DATABASE CHANGES / EXTERNAL INDEPENDENT REVIEW AND EXACT-MIGRATION APPROVAL STILL PENDING / CLOUD ADAPTER BLOCKED.**
