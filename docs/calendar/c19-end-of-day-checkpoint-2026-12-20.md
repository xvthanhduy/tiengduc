# SIERRA Calendar — End-of-Day Checkpoint C19

**Checkpoint date:** 20 December 2026  
**Workstream:** SIERRA Calendar Cloud V1  
**Checkpoint:** C19 — End-of-Day Progress & Resume State  
**Overall status:** IN PROGRESS — D02 DEFECT IDENTIFIED; REMEDIATION NOT APPLIED  
**Repository:** `xvthanhduy/tiengduc`  
**Active branch:** `feature/sierra-calendar-cloud-v1`  
**Latest recorded commit before this checkpoint:** `b77ff6dc2be2a3bfc3edee9975ab29e933d6f236`  
**Development Supabase project:** `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Production:** NOT ACCESSED  
**Cloud Adapter:** BLOCKED

---

## 1. Executive summary

Today, SIERRA Calendar Cloud V1 progressed from recording the successful Development migration and catalog verification (C17) to executing the D02 JSONB schema-version runtime expression check (C18).

The D02 check found a concrete constraint defect: when `schema_version` is missing, the CHECK expression evaluates to SQL NULL/UNKNOWN. PostgreSQL CHECK constraints do not reject UNKNOWN, so the missing-key case may pass the current constraint.

The finding is documented. No database schema or persistent data was changed during D02 validation. Remediation is not yet applied. Cloud Adapter implementation remains blocked.

## 2. Work completed today

### 2.1 C17 — Development migration execution and catalog verification

- Recorded the already-authorized migration application to the owner-confirmed Development project.
- Migration execution had returned success.
- Post-migration catalog verification confirmed the expected tables, columns, validated constraints, valid indexes, three enabled triggers, RLS enabled on both tables, eight authenticated policies, and authenticated CRUD grants.
- D01 PostgreSQL expression corpus had passed 30/30.
- Clearly recorded that catalog presence does not prove end-to-end trigger, RLS, or PostgREST behavior.

Report:
`docs/calendar/c17-development-migration-execution-and-catalog-verification-v1.md`

Commit associated with C17:
`7d7e16e64f41c3ab0923c774a1951e01a126e43b`

### 2.2 C18 — D02 JSONB schema-version runtime validation

Read-only evaluation of the installed constraint expression produced:

| Input | Expression result | Expected |
|---|---|---|
| JSON number `1` | TRUE | Accept |
| JSON number `1.0` | FALSE | Reject |
| String `"1"` | FALSE | Reject |
| JSON null | FALSE | Reject |
| Missing key | SQL NULL / UNKNOWN | Reject |
| Number `2` | FALSE | Reject |
| Boolean, array, object | FALSE | Reject |

**Finding:** the missing-key case is not safely rejected by the current CHECK expression because SQL CHECK accepts UNKNOWN.

**D02 outcome: FAIL — remediation required.**

The proposed direction in C18 is to make the predicate explicitly two-valued, for example with an explicit JSONB key-presence test and/or `COALESCE(predicate, FALSE)`. This is a proposal only, not an applied change.

Report:
`docs/calendar/c18-d02-jsonb-schema-version-runtime-validation-v1.md`

C18 commit:
`b77ff6dc2be2a3bfc3edee9975ab29e933d6f236`

C18 blob SHA:
`f9c2a3a91ba5005475a0ea5da3fed8d029566e7c`

## 3. Current system and environment state

### Repository
- Continue only on `feature/sierra-calendar-cloud-v1`.
- `main` remains untouched.
- No PR, merge, or deployment has been performed.
- C19 is the next checkpoint record to be committed on the feature branch.

### Supabase
- Use the existing project `tieng-duc-cung-ai` as the current Calendar development/deployment target, consistent with the owner's direction to avoid additional paid resources.
- No additional Supabase project, paid branch, paid provider, or paid resource was created.
- Existing project usage may still count against the current plan's quotas or billing thresholds; do not promise zero usage cost.
- Production has not been accessed or changed.

### Database
- The Calendar Cloud V1 migration has already been applied to the existing Development project under the earlier explicit owner authorization.
- C17 records migration success and catalog verification.
- D02 was a read-only expression evaluation. No schema modification or persistent test row was created.
- Current D02 constraint defect remains present until a separately reviewed forward migration is approved and applied.

## 4. Decision and operating principles

The owner has directed that SIERRA Calendar be developed/deployed directly on the existing primary Supabase project, with a zero-additional-cost approach.

Apply these operating principles:
1. Use the existing `tieng-duc-cung-ai` project; do not create a separate Supabase project or paid branch.
2. Prefer existing tools, resources and plan capacity; do not introduce new paid services or providers.
3. Monitor current plan quotas and usage. “No additional paid resources” is the target; do not guarantee that all usage is free.
4. The current target designation does not itself authorize Production access or changes. Keep Production untouched unless the owner explicitly authorizes a specific Production action.
5. Preserve the existing Calendar local-first behavior, Floating Dock and Sticky Notes.
6. Guest LocalStorage remains independent from Member Cloud data. No automatic Guest-to-Member import.
7. Use the existing shared Supabase client only; never instantiate a second client.
8. Do not implement the Cloud Adapter before the contract/SQL review and required validation gates are satisfied.
9. Never claim PASS without evidence.

## 5. Open gates

| Gate | Current status | Next required action |
|---|---|---|
| D01 whitespace expression | PASS — 30/30 | Retain evidence |
| D02 JSONB schema version | FAIL — missing-key UNKNOWN gap | Review and prepare forward migration |
| D03 timezone catalog | NOT RUN | Validate browser identifiers against PostgreSQL catalog |
| D04 JSONB 65,536-byte boundary | NOT RUN | Test PostgreSQL JSONB text UTF-8 boundary |
| Actual CHECK write behavior | Incomplete | Validate after D02 correction and plan safe cases |
| Trigger runtime behavior | NOT RUN | Test insert/update version and immutable identity/owner |
| RLS isolation | NOT RUN | Test with controlled authenticated users and anonymous session |
| Same-owner FK behavior | Catalog verified; runtime not tested | Controlled runtime validation |
| PostgREST compare-and-swap | NOT RUN | Integration test actual client behavior |
| Browser QA / Dock regression | NOT RUN | Separate browser validation |
| Cloud Adapter | BLOCKED | Do not implement yet |

## 6. Next session execution plan

Resume in this order:

### Step 1 — Reconfirm source and environment
- Fetch the latest branch state and C18 report from GitHub.
- Confirm the active branch is still `feature/sierra-calendar-cloud-v1`.
- Confirm the Supabase target remains `tieng-duc-cung-ai`.
- Do not access Production.

### Step 2 — D02 remediation design
- Review the exact applied constraint and current migration history.
- Prepare a forward-only migration; do not rewrite the historical migration as if it had not been applied.
- Make missing `schema_version` explicitly reject.
- Preserve acceptance of JSON number `1` and rejection of `1.0`, strings, null and other values.
- Include precondition checks, postcondition verification, and a rollback/recovery plan.
- Do not apply until the proposed SQL and scope have been reviewed and approved.

### Step 3 — D02 retest
- Re-run all C18 cases against the actual corrected constraint.
- Capture exact SQL, results and SQLSTATEs where applicable.
- Confirm the missing-key case is rejected by actual CHECK semantics, not merely by a standalone boolean expression.

### Step 4 — Continue D03 and D04
- D03: compare representative browser timezone identifiers with `pg_catalog.pg_timezone_names`; document aliases and mismatches without silent canonicalization.
- D04: test values around the 65,536-byte limit using PostgreSQL's actual JSONB text representation.

### Step 5 — Keep Cloud Adapter blocked
Do not start Adapter implementation until the required independent review and runtime validation evidence are complete.

## 7. Hard boundaries for resume

- No changes to `main`.
- No PR, merge, or deployment.
- No Production access or modification.
- No new Supabase project, paid branch, paid provider or other additional paid resource.
- No Cloud Adapter implementation.
- No changes to Floating Dock or Sticky Notes as part of D02 work.
- No Guest-to-Member automatic import.
- No second Supabase client.
- No unverified PASS claims.
- Keep all D02 remediation traceable as a forward migration.

## 8. Resume command

Paste the following command in the next session:

```text
Resume SIERRA Calendar from End-of-Day Checkpoint C19 dated 2026-12-20. Continue on GitHub branch feature/sierra-calendar-cloud-v1 in repository xvthanhduy/tiengduc and use the existing Supabase project tieng-duc-cung-ai (gzfomoeyeqaeaubwmbmd) only. First fetch and verify the latest branch state and C18 report. Then continue D02 remediation design: the installed learning_plans_schema_version CHECK currently evaluates to SQL NULL/UNKNOWN when schema_version is missing, so missing keys may pass. Prepare a separately reviewed forward-only migration with preconditions, postconditions and rollback/recovery plan; do not rewrite the already-applied migration and do not apply the correction until its SQL has been reviewed and approved. After approval, retest the actual CHECK behavior, then proceed to D03 timezone catalog validation and D04 JSONB 65,536-byte boundary validation. Keep Cloud Adapter BLOCKED. Preserve all boundaries: no main changes, PR, merge, deployment, Production access, new paid resources, automatic Guest-to-Member import, second Supabase client, or unsupported PASS claims. Follow the zero-additional-cost approach using the existing Supabase project and monitor plan quotas; do not guarantee that all usage is free.
```

## 9. End-of-day status

**C19 — CHECKPOINT RECORDED: C17 migration/catalog evidence documented; C18 D02 runtime check completed and missing-key CHECK gap identified; no D02 schema correction applied; D03/D04 and behavioral integration tests remain open; Cloud Adapter remains BLOCKED.**
