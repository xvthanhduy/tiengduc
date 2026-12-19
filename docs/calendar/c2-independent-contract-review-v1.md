# SIERRA Calendar V1 — C2 Independent Contract Review

**Status:** REVIEW COMPLETE — BLOCKED / REVISION REQUIRED  
**Review type:** Static cross-check of Cloud Data Contract, draft SQL migration and current Calendar JavaScript  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Production database:** not accessed or changed  
**Implementation:** no code or SQL changed by this review

## 1. Executive result

The three artifacts share the intended direction (UUID-backed Member records, RLS ownership, Guest-local separation and server-confirmed Cloud operations), but they are **not yet implementation-consistent**.

C2 does not approve the contract for adapter implementation. There are **5 blocking contract/schema gaps**, **4 high-priority implementation/security gaps**, and **3 explicit scope gaps**. The draft migration must remain unapplied, and the Cloud adapter must not begin until the blocking items are resolved in a revised contract and migration draft.

This is a static source review only. No PostgreSQL parser/database, Supabase API, browser runtime or concurrency test was executed.

## 2. Blocking findings

### C2-B01 — Event ID and legacy data conversion is specified, but not yet executable

**Evidence**
- Current UI creates IDs as `evt-` plus `crypto.randomUUID()`, with a fallback to a timestamp plus `Math.random()`.
- Current validator accepts any non-empty string up to 128 characters.
- Draft SQL defines `calendar_events.id uuid primary key`.
- Contract proposes a secure UUID mapping and a durable per-user import manifest.

**Impact**
The current local record cannot be sent unchanged to the UUID column. A mapping/manifest format, key name, record states, schema version and recovery behaviour are not specified precisely enough to implement or test safely. The current UI fallback is acceptable only as legacy Guest identity; it must never be used as a Cloud primary key.

**Required resolution**
Define the import manifest schema (version, authenticated user scope, source key, source ID, mapped UUID, record type, status, last error/update time), storage key, integrity validation, retry/reconciliation transitions and handling when LocalStorage is unavailable. Keep Guest source records byte-for-byte unchanged. Use `crypto.randomUUID()` only for new Cloud/mapped IDs; block Cloud import if secure generation is unavailable.

### C2-B02 — Optimistic concurrency is not yet guaranteed

**Evidence**
- SQL has an `updated_at` trigger assigning `now()`.
- Contract proposes filtering update/delete by the exact previous `updated_at` and explicitly says to verify PostgREST timestamp precision/semantics before implementation.
- No version column or server-side compare-and-swap RPC exists in the draft.

**Impact**
A client-side filter is useful only if the request reliably conditions the mutation on the exact stored version and can distinguish zero affected rows. The trigger alone does not enforce a compare-and-swap contract. Concurrent edits could otherwise overwrite one another.

**Required resolution**
Before adapter work, choose and document one enforceable mechanism. Preferred robust option: integer `version bigint not null default 1` incremented on every update, with a mutation path that conditions on the old version and returns the new version. If using PostgREST conditional update/delete instead, demonstrate exact timestamp round-trip, affected-row detection and race behaviour with integration tests. Do not describe the current draft as concurrency-safe yet.

### C2-B03 — Learning Plan payload contract is underspecified

**Evidence**
- SQL validates only that `plan_data` is a JSON object.
- Contract says `plan_data` is a validated snapshot, but does not define a complete versioned JSON schema or maximum serialized size/depth/array lengths.
- Contract's `target` is described as bounded text but has no numeric bound.
- SQL has no target length constraint.
- The proposed iframe envelope contains an empty `planData` object and omits a precise field schema.

**Impact**
Different frontend versions could write structurally incompatible or excessively large plan snapshots. The current UI's `loadPlans()` only checks that each array member is an object; it is not a Cloud payload validator.

**Required resolution**
Define `plan_data.schema_version` and exact allowed fields/types/bounds, including weeklyPlan, weeklySchedule, metrics, language and source metadata. Define target max length and whether target is nullable. Enforce equivalent validation at the top-level message receiver and database boundary where practical. Reject unknown fields or explicitly define forward-compatible preservation rules.

### C2-B04 — Timezone and all-day semantics do not match the current UI

**Evidence**
- Current form uses `datetime-local` and JavaScript `new Date(value)`, which interprets input in the browser's local timezone.
- Current event object stores ISO strings but has no `timezone` or `allDay` field.
- Draft SQL defaults timezone to `Asia/Ho_Chi_Minh`.
- Contract says use the record's IANA timezone and notes that exclusive-end semantics for all-day events remain undefined.

**Impact**
A browser outside Vietnam could create a local wall time that is later labelled as Vietnam time, shifting the displayed event. All-day events cannot be safely represented until the exclusive-end rule is fixed.

**Required resolution**
Choose the product rule: either capture the browser's IANA timezone at event creation and persist it, or explicitly force `Asia/Ho_Chi_Minh` in the editor and perform conversions in that zone. Define all-day events as date-based intervals with an exclusive end date, or explicitly defer all-day creation/editing in V1. Do not ship a default timezone that may misrepresent the user's entered wall time.

### C2-B05 — Contract fields and frontend-to-database mapping are incomplete

**Evidence**
- Current UI object uses camelCase fields: `startsAt`, `endsAt`, `createdAt`, `updatedAt`; SQL uses snake_case and adds `user_id`, `all_day`, `timezone`, `color`, `learning_plan_id`.
- Current UI does not store `allDay`, `timezone`, `color` or `learningPlanId`.
- SQL has `created_at` and `updated_at` server defaults/triggers, but the current local model generates its own `createdAt` and `updatedAt`.

**Impact**
The contract lacks a complete explicit DTO mapping and authority rules for fields when converting local records to Cloud rows and back. The adapter could accidentally send client timestamps or omit required semantic fields.

**Required resolution**
Add a canonical mapping table for every event and plan field, including null/default handling, camelCase↔snake_case conversion, server-owned fields and fields deliberately not persisted in V1. Treat server `created_at`/`updated_at` as authoritative in Member mode. Keep Guest model compatibility separate from the Cloud DTO.

## 3. High-priority findings

### C2-H01 — SQL grants are not explicitly closed for PUBLIC/anon

**Evidence**
The migration grants CRUD to `authenticated` but contains no explicit table-level `REVOKE` from `PUBLIC` or `anon`. RLS policies target `authenticated`.

**Impact**
RLS is necessary but table privileges are a separate gate. Existing/default privileges may vary by Supabase project configuration. The migration does not make the intended privilege boundary explicit.

**Required resolution**
Add explicit table privilege revocation for `PUBLIC` and `anon`, then grant only required operations to `authenticated`. Verify effective privileges in the target development database before any production review. Keep RLS policies as the row-ownership boundary.

### C2-H02 — SQL/frontend limits and enum allow-lists are inconsistent

**Evidence**
- Frontend description max: 2,000; SQL max: 5,000.
- Frontend category set: `study/personal/exam/work/other`; SQL also allows `health`.
- Contract explicitly chooses 2,000 and excludes `health`.

**Impact**
The database currently accepts records the frontend contract rejects and permits longer descriptions than the UI. The contract is clear, but the draft migration has not been reconciled.

**Required resolution**
Revise the migration draft to 2,000 and the five-category allow-list, or revise the product contract only after explicit UI support is designed. Do not apply the current migration.

### C2-H03 — Timezone database validity is not enforced by SQL

**Evidence**
SQL checks only timezone string length (1–64); the contract requires a supported IANA timezone identifier.

**Impact**
A direct API client can submit an arbitrary string that passes the database constraint. Client validation alone is not a database boundary.

**Required resolution**
Choose a reliable server-side validation strategy against PostgreSQL's supported timezone catalog (for example, a constraint/trigger using `pg_timezone_names`, after validating operational cost and compatibility). Keep client validation as an additional layer.

### C2-H04 — Learning-plan bridge is only conceptual

**Evidence**
The contract proposes a same-origin `postMessage` bridge with origin/source checks. Current Calendar JS contains no message listener, correlation handling, plan-save adapter or Member state machine. The current page only reads `personalStudyCalendar_v1` from LocalStorage.

**Impact**
The bridge's security and success semantics cannot be assumed from the current implementation. No Cloud plan save exists.

**Required resolution**
Implement the bridge later as a separately tested top-level receiver. Verify exact iframe identity, origin, schema, correlation ID, replay/duplicate handling and session ownership. Keep this out of the current C2 review scope.

## 4. Scope gaps and deferred behaviour

1. **Guest export/import vs Guest→Member import:** the existing JSON restore replaces the Guest event list after confirmation. It is not the proposed account import and must not be reused as such.
2. **Learning Plan display:** current Calendar renders local plan cards only; it does not create dated study events. This is consistent with the product boundary, but Cloud plan display/load remains unimplemented.
3. **Calendar event category/color:** category is currently stored; color is not. SQL has a color enum but the current form has no color control. Either define a deterministic server/UI default and rendering mapping or defer user-selectable color in V1.

## 5. SQL-specific observations

- The composite foreign key `(learning_plan_id, user_id)` correctly expresses same-owner plan linkage at the relational level.
- The column-specific `ON DELETE SET NULL (learning_plan_id)` form is present in the draft. This static review does not establish compatibility with the actual Supabase PostgreSQL version; verify against the target engine before approval.
- The trigger function uses an empty `search_path` and schema-qualifies its function name, which is a sound hardening direction.
- RLS policies cover SELECT/INSERT/UPDATE/DELETE and bind ownership to `auth.uid() = user_id`.
- `learning_plans` has a composite unique constraint needed by the composite foreign key.
- SQL currently lacks bounds for `target` and a structured `plan_data` schema/size. Those are part of C2-B03.
- No SQL was executed; syntax/runtime validity is not certified by this document.

## 6. Frontend-specific observations

- LocalStorage is currently the only Calendar event persistence layer.
- Event IDs are legacy string identifiers; the current validator is intentionally broader than the proposed Cloud UUID contract.
- The form currently captures local browser wall time, not an explicitly selected record timezone.
- Current form has no all-day or color control and no Cloud account state.
- There is no `tdai-member-state` listener, Supabase query, import manifest, postMessage bridge or Cloud CRUD in this file.
- Existing Guest export/restore should remain distinct from the account-import workflow.

## 7. Resolution order

Do not start Cloud adapter implementation yet. Resolve in this order:

1. Revise C1 data contract: exact DTO mapping, plan schema, bounds, timezone/all-day policy, import manifest and retry state machine, and concurrency mechanism.
2. Revise the draft SQL to match the approved contract: description/category, target/plan constraints, timezone validation, explicit grants/revokes, and versioning if selected.
3. Independently review the revised contract and migration together.
4. Only then design the Cloud adapter and iframe bridge implementation.
5. Test migration in a safe development database, then run RLS tests with two Members and an anonymous session.
6. Execute browser tests for Guest isolation, account transitions, import/retry, timezones, conflicts, Dock and Sticky Notes.

## 8. Evidence and status

| Item | Result |
|---|---|
| Cloud Data Contract fetched from feature branch | Confirmed |
| Draft SQL fetched from feature branch | Confirmed |
| Current Calendar JS fetched from feature branch | Confirmed |
| Cross-file static comparison | Completed |
| PostgreSQL migration execution | Not run |
| Supabase privilege/RLS integration tests | Not run |
| PostgREST concurrency test | Not run |
| Browser runtime QA | Not run |
| Code/SQL changed by this review | No |
| Production DB changed | No |

**C2 outcome: BLOCKED — contract revision required.**  
The findings above are review evidence, not proof of runtime vulnerabilities or database behaviour. No PASS or release-readiness claim is made.
