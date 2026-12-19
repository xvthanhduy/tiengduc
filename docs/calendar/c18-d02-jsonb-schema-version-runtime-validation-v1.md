# SIERRA Calendar Cloud V1 — C18 D02 JSONB Schema-Version Runtime Validation

**Status:** D02 NOT PASS — NULL-PASSING CHECK GAP IDENTIFIED — REMEDIATION REQUIRED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Development project:** `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Production:** NOT ACCESSED  
**Schema changes:** NONE  
**Cloud Adapter:** BLOCKED

## 1. Purpose and scope

C18 records a read-only runtime evaluation of the installed `learning_plans_schema_version` CHECK expression in the owner-confirmed Development database.

The test evaluated the exact expression represented by the installed constraint. It did not insert rows, alter schema, create objects, or modify persistent data.

## 2. Installed constraint inspected

The Development catalog returned the installed definition:

```sql
CHECK (
  jsonb_typeof(plan_data -> 'schema_version') = 'number'
  AND plan_data ->> 'schema_version' = '1'
)
```

The test used the installed expression against representative JSONB values.

## 3. Runtime results

| Case | Expected | Expression result | Assessment |
|---|---|---|---|
| `{"schema_version":1}` | Accept | TRUE | MATCH |
| `{"schema_version":1.0}` | Reject | FALSE | MATCH |
| `{"schema_version":"1"}` | Reject | FALSE | MATCH |
| `{"schema_version":null}` | Reject | FALSE | MATCH |
| `{}` (key missing) | Reject | SQL NULL | **GAP** |
| `{"schema_version":2}` | Reject | FALSE | MATCH |
| `{"schema_version":true}` | Reject | FALSE | MATCH |
| `{"schema_version":[]}` | Reject | FALSE | MATCH |
| `{"schema_version":{}}` | Reject | FALSE | MATCH |

The missing-key case is the critical finding. PostgreSQL CHECK constraints reject rows when the expression is FALSE, but a CHECK expression that evaluates to SQL NULL/UNKNOWN does not reject the row. Therefore, the current constraint does not reliably reject a missing `schema_version` key.

## 4. D02 outcome

**D02: FAIL — remediation required.**

The installed expression correctly distinguishes JSON number `1` from `1.0` and rejects the other tested invalid values, but it fails the contract's missing-key rejection requirement because the expression evaluates to SQL NULL for a missing key.

This is a constraint-logic defect, not merely a test harness issue.

## 5. Remediation direction — not applied

The constraint should be made explicitly two-valued for this requirement, for example by adding an explicit key-presence requirement and/or wrapping the full predicate with `COALESCE(..., FALSE)`.

Illustrative direction only:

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

This is a proposed correction, not an applied migration. The migration source, Development database constraint, and any future migration history must remain traceable and consistent. Do not silently edit the already-applied migration as if it had never run. A separately reviewed forward migration is the appropriate deployment mechanism if remediation is approved.

## 6. Gate matrix

| Gate | Status |
|---|---|
| Read installed constraint definition | PASS |
| Integer `1` accepted by expression | PASS |
| Decimal `1.0` rejected by expression | PASS |
| String/null/other invalid values rejected | PASS for tested values |
| Missing key rejected by CHECK semantics | **FAIL** |
| D02 overall | **FAIL — remediation required** |
| Schema modification | NOT PERFORMED |
| Persistent test rows | NONE CREATED |
| Production access | NOT PERFORMED |
| Cloud Adapter | BLOCKED |

## 7. Next action

1. Record owner approval for the D02 constraint correction if required by the project's decision process.
2. Prepare a forward-only migration that replaces the constraint with explicit missing-key rejection.
3. Independently review the migration and its rollback/verification plan.
4. Apply only to the existing Development project after the correction is approved.
5. Re-run the D02 cases, then proceed to D03 timezone catalog validation.

## 8. Final outcome

**C18: D02 RUNTIME EXPRESSION CHECK FOUND A MISSING-KEY NULL-PASSING GAP / NO DATABASE CHANGES MADE / CLOUD ADAPTER REMAINS BLOCKED.**
