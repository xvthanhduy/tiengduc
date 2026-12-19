# SIERRA Calendar V1 — C3 Contract Revision Record

**Status:** REVISION COMPLETE — PENDING INDEPENDENT APPROVAL  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** revise the Cloud Data Contract in response to C2 findings  
**No implementation changes:** JavaScript unchanged; SQL unchanged and unapplied; no database access

## 1. Result

C3 revised `docs/calendar/cloud-data-contract-v1.md` to make the previously open contract decisions explicit and testable. This is a documentation-only revision. It does not close the C2 findings through runtime evidence and does not authorize Cloud Adapter work.

## 2. Decisions incorporated

| C2 finding | C3 decision |
|---|---|
| B01 — legacy IDs/import manifest underspecified | Defined manifest key, versioned envelope, record types, source keys, stable UUID mapping, SHA-256 source fingerprint, statuses, transitions, retry reconciliation and storage-failure abort behaviour |
| B02 — `updated_at` CAS not guaranteed | Select integer `version bigint` as concurrency token; database trigger increments it on each update; mutations condition on prior version and require returned-row evidence |
| B03 — Learning Plan schema underspecified | Defined `plan_data.schema_version=1`, supported fields/aliases, nested weekly item shapes, array/string/size/depth bounds, normalization and rejection rules |
| B04 — timezone/all-day ambiguous | Capture validated browser IANA timezone for new events; legacy import requires user timezone confirmation; defer all-day editing/creation in V1 and require `all_day=false` |
| B05 — DTO mapping incomplete | Added explicit Guest/UI ↔ Cloud field mapping and server-authoritative fields |
| H01 — grants/revokes | Require explicit revoke from `PUBLIC` and `anon`, then minimum CRUD grants to `authenticated` |
| H02 — description/category mismatch | Fix contract at 2,000 characters and five frontend-supported categories |
| H03 — timezone database validation | Require database-side validation against supported PostgreSQL timezone catalog; exact mechanism remains for SQL review |
| H04 — iframe bridge conceptual only | Tightened origin/source/schema/request correlation/replay requirements; implementation remains deferred |

Additional V1 decisions:
- Cloud DTOs are separate from Guest storage objects.
- `color` defaults to `blue`; no color editor in V1.
- Guest JSON restore remains distinct from Guest→Member import.
- Learning-plan suggestions never create dated appointments automatically.
- `created_at` and `updated_at` are server-owned; `version` is the concurrency token.

## 3. Source grounding

The plan schema was shaped against the current feature-branch `Einstufungstest.html` save/render flow:
- Guest plan key: `personalStudyCalendar_v1`.
- Saved fields include `id`, `type`, `title`, `createdAt`, `startingLevel`, `target`, `weeklyPlan`, `weeklySchedule`, `successMetrics`, `language`, and `source`.
- Renderer reads `summary/overview`, `rationale`, `schedule`, `progressMetrics`, and `note`.
- Weekly plan renderer reads week/title/focus/goal/topic, objective/goalDescription, activities/tasks/practice, milestone/assessment and expectedOutcome.
- Schedule renderer reads day/period, duration, activities and note.

C3 normalizes the known legacy aliases instead of accepting arbitrary JSON objects. The schema and bounds are proposed application contract requirements; they have not yet been validated against every live Worker response.

## 4. Remaining gates

C3 does **not** revise the SQL migration. A separate SQL alignment change is still required for:
1. Description 2,000 and category allow-list.
2. `version bigint` columns and incrementing trigger.
3. Target and `plan_data` size constraints.
4. Database timezone validation.
5. Explicit table privilege revokes.
6. V1 all-day false-only handling.
7. Verification of composite FK delete semantics and target PostgreSQL compatibility.

After SQL alignment, run an independent contract+SQL review before adapter implementation. Then test the migration in a safe development database, exercise two-user/anonymous RLS, and verify version compare-and-swap through the actual Supabase/PostgREST client.

## 5. Evidence and boundaries

- Revised contract was written to the existing feature branch.
- Current Calendar JavaScript was read for model compatibility; not changed.
- Current Einstufungstest plan save/render code was read; not changed.
- Draft SQL was read; not changed.
- No PostgreSQL or Supabase migration was executed.
- No Node tests or browser runtime tests were executed.
- No Production database, `main`, PR, merge or deployment action occurred.

**C3 outcome: DOCUMENTATION REVISION COMPLETE / PENDING INDEPENDENT APPROVAL.**  
Do not mark C2 fully resolved, do not begin Cloud Adapter implementation, and do not claim runtime PASS until the remaining gates produce evidence.
