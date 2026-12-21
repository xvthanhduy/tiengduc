# SIERRA Calendar V1 — Cloud Data Contract

**Status:** C38 documentation remediation of C37 review findings proposed; C38 independent review pending  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** canonical DTOs, identity, Guest import, ownership, synchronization and iframe boundary  
**Database scope:** the initial Calendar migration and D02 correction were applied to the owner-approved Development project. The separate forward migration required for timezone immutability and INSERT-scoped timezone membership validation has not been designed, reviewed, or applied. Production has not been accessed.

## 1. Purpose and implementation gate

This contract defines the boundary between the Calendar UI, Guest LocalStorage, the existing Supabase session/client, and proposed Member-owned tables.

It is a design contract, not a standing implementation authorization. Founder ratification D-OWNER-05 establishes that passing Gate A makes scoped Adapter implementation eligible; a separate explicit Founder go-ahead is still required before work begins. Gate A does not enable Cloud Sync, merge, Production, deployment or release. D-OWNER-03 was recorded in C34; D-OWNER-04…07 were recorded in C35. SQL execution, database changes, `main`, merge and deployment each remain subject to separate authorization.

Normative terms **MUST**, **MUST NOT**, **SHOULD** and **MAY** are requirements for V1.

## 2. Canonical Member data model

Database columns use snake_case. Browser Guest records remain in their existing camelCase shape and are not silently rewritten to match Cloud.

### 2.1 Calendar event — canonical Cloud row

| Field | Type | Rule / authority |
|---|---|---|
| `id` | UUID | Immutable UUID v4 generated securely before Cloud insert |
| `user_id` | UUID | Derived only from the verified active Supabase session; never accepted from payload |
| `title` | string | Adapter MUST normalize leading/trailing ECMAScript whitespace (the exact D01 code-point set in §2.4); database rejects values changed by the same explicit PostgreSQL trim set; stored value is canonical, 1–180 Unicode characters |
| `description` | string | Non-null, default `""`, max 2,000 characters |
| `starts_at` | timestamptz | Required instant; client sends ISO-8601 UTC |
| `ends_at` | timestamptz | Required instant; strictly greater than `starts_at` |
| `all_day` | boolean | V1 MUST be false; all-day editor is deferred |
| `timezone` | PostgreSQL-supported timezone identifier | Required; set once at event creation; immutable for V1; accepted identifier stored verbatim; max 64 characters |
| `category` | enum string | `study`, `personal`, `exam`, `work`, `other` |
| `color` | enum string | `blue`, `green`, `violet`, `amber`, `rose`, `slate`; V1 default `blue` |
| `learning_plan_id` | UUID/null | Optional reference to a plan owned by the same user |
| `version` | bigint | Server-managed optimistic concurrency token; starts at 1 and increments on every update |
| `created_at` | timestamptz | Server-generated, read-only to client |
| `updated_at` | timestamptz | Server-generated, read-only to client; display/audit field, not the concurrency token |

### 2.4 D01 — Canonical leading/trailing whitespace

D01 is OWNER APPROVED. For the fields `calendar_events.title`, `learning_plans.title`, `learning_plans.source`, and non-null `learning_plans.target`, the canonical trim set is exactly the ECMAScript `String.prototype.trim()` whitespace set listed below:

- U+0009, U+000A, U+000B, U+000C, U+000D;
- U+0020, U+00A0, U+1680;
- U+2000 through U+200A;
- U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF.

Remove contiguous occurrences of these code points only at the beginning and end. Preserve them when they occur internally. Do not collapse internal whitespace, change case, apply Unicode normalization (NFC/NFD), or remove U+0085 or U+180E. The adapter MUST use ECMAScript `String.prototype.trim()` semantics. PostgreSQL MUST independently reject non-canonical direct writes using an explicit trim-character set containing exactly these code points; the database MUST NOT silently rewrite input in a trigger. Apply the existing field-specific non-empty and length limits after trimming. This defines edge trimming only, not a general Unicode normalization policy.

The shared source conformance corpus is maintained at `tests/calendar/d01-whitespace-cases.json`. JavaScript tests verify the runtime's `trim()` behavior; PostgreSQL execution of the same corpus remains a Development integration gate and has not been performed.

The current frontend allows exactly the five categories above. SQL's extra `health` value is excluded until the UI deliberately supports it. Both frontend and SQL MUST enforce the 2,000-character description limit.

### 2.2 Learning plan — canonical Cloud row

| Field | Type | Rule / authority |
|---|---|---|
| `id` | UUID | Immutable secure UUID v4 |
| `user_id` | UUID | Verified session only |
| `title` | string | Adapter MUST normalize leading/trailing ECMAScript whitespace (the exact D01 code-point set in §2.4); database rejects values changed by the same explicit PostgreSQL trim set; stored value is canonical, 1–180 characters |
| `source` | string | Default `Einstufungstest`; adapter applies the exact D01 trim set in §2.4; stored value MUST be non-empty and 1–80 characters after trimming |
| `starting_level` | enum/null | `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, or null |
| `target` | string/null | Adapter applies the exact D01 ECMAScript whitespace trim set in §2.4; stored non-null value MUST be canonical and 1–80 characters; preserve the normalized source value |
| `plan_data` | JSON object | Versioned, normalized snapshot described below; max 65,536 UTF-8 bytes |
| `version` | bigint | Server-managed; starts at 1 and increments on every update |
| `created_at` | timestamptz | Server-generated, read-only |
| `updated_at` | timestamptz | Server-generated, read-only |

### 2.3 Learning plan JSON schema — `plan_data.schema_version = 1`

The existing Einstufungstest save flow stores a plan record with `headline`, `startingLevel`, `target`, `weeklyPlan`, `weeklySchedule`, `successMetrics`, `language`, and `source`. The rendered plan also reads `summary` or `overview`, `rationale`, `schedule`, `progressMetrics`, and `note`. The Cloud adapter MUST normalize aliases and validate the following supported snapshot:

| Property | Type / bounds |
|---|---|
| `schema_version` | JSON number whose text representation is exactly `1`; reject decimal `1.0`, strings, missing/null, and all other values |
| `headline` | string, max 180 |
| `summary` | string, max 2,000; normalized from `summary` or `overview` |
| `rationale` | string, max 2,000 |
| `startingLevel` | allowed level enum or null; row-level `starting_level` mirrors it |
| `target` | string, max 80; row-level `target` mirrors it |
| `weeklyPlan` | array, 0–12 items |
| `weeklySchedule` | array, 0–24 items; normalized from `weeklySchedule` or legacy `schedule` |
| `successMetrics` | array of strings, 0–30; normalized from `successMetrics` or legacy `progressMetrics` |
| `note` | string, max 2,000 |
| `language` | string, max 16; current source uses `vi` |
| `source` | string, max 80; current source uses `Einstufungstest` |

Each `weeklyPlan` item is a plain object with only supported optional fields: `week`, `title`, `focus`, `goal`, `topic`, `objective`, `goalDescription`, `milestone`, `assessment`, `expectedOutcome` (strings max 500), and `activities` (array max 40). Legacy `tasks` or `practice` is normalized to `activities`. Each activity is normalized to a string max 500; for legacy activity objects, choose the first non-empty string among `activity`, `task`, `description`, otherwise reject that item rather than stringify arbitrary objects.

Each `weeklySchedule` item is a plain object with `day` or `period` (string max 80), `duration` (string max 80), `activities` (array of at most 20 strings, max 300 each), and `note` (string max 500).

Unknown keys are not copied into the canonical V1 snapshot. Invalid item shapes, exceeded bounds, non-finite/non-JSON values, nesting deeper than 6, or canonical client serialization over 65,536 UTF-8 bytes cause preflight validation failure with a user-visible import/save error. The database independently enforces a final limit of 65,536 UTF-8 bytes over PostgreSQL's JSONB text representation; the two representations are not guaranteed byte-identical, so a database size rejection remains a valid final validation failure. Content MUST NOT be silently truncated or rewritten to retry. No HTML is trusted or rendered; all text remains escaped.

A weekly suggestion is not a dated appointment. Calendar MUST NOT generate dated events from weekly plan suggestions unless the user explicitly selects a date/time in a separate action.

## 3. DTO mapping and authority

The adapter MUST use explicit mapping functions; it MUST NOT spread arbitrary Guest objects into Supabase inserts.

| Guest/UI field | Cloud field | Mapping / authority |
|---|---|---|
| `id` | `id` | Existing Guest ID is not reused as Cloud UUID; use import manifest mapping |
| active session user ID | `user_id` | Read from verified session immediately before operation |
| `title` | `title` | Apply D01 edge trimming and validate |
| `description` | `description` | Null/missing becomes empty string; max 2,000 |
| `startsAt` | `starts_at` | Resolve changed wall-time input in the event zone under §4; serialize as explicit UTC ISO string with `Z`. If unchanged, MUST omit the field from the update payload; never reserialize |
| `endsAt` | `ends_at` | Same rule as `startsAt`; if unchanged, preserve the exact stored instant or omit the field from the update |
| — | `all_day` | Always false in V1 |
| — / captured or explicitly selected event zone | `timezone` | Capture `Intl.DateTimeFormat().resolvedOptions().timeZone` at editor creation, or use an explicit supported region/city selection; validate and store verbatim; immutable on update |
| `category` | `category` | Allow-list only; default `personal` |
| — | `color` | Default `blue`; no user color control in V1 |
| `learningPlanId` if present | `learning_plan_id` | UUID only; must reference same-owner plan |
| `createdAt` | `created_at` | Never sent on insert/update; server authoritative |
| `updatedAt` | `updated_at` | Never sent on insert/update; server authoritative |
| Cloud `version` | UI concurrency metadata | Retain exact integer/string representation returned by Postgres; never user-editable |

For Learning Plans, map `title` from `title` or normalized `headline`; `startingLevel` → `starting_level`; `target` → `target`; supported normalized snapshot → `plan_data`. `createdAt` from Guest is source metadata only and MUST NOT replace server `created_at`. Store the source creation timestamp inside optional validated plan metadata only if needed; do not pretend it is the Cloud row creation time.

Cloud reads are mapped back into a dedicated Member view model. Do not mutate the Guest LocalStorage object to make it look like a Cloud row.

## 4. Timezone and all-day policy

### 4.1 Terms and authority

The **instant** represented by `starts_at` and `ends_at` is authoritative. The **event zone** is the stored `timezone` identifier. The **viewer zone** is the current display environment's timezone. The event zone governs event-editor wall-time display and interpretation. The viewer zone governs calendar-grid/list placement and optional viewer-local supplementary display. These concepts MUST NOT be conflated.

### 4.2 Wall-time resolution and precision

For a new event, the event zone is captured when the create editor opens. For an existing event, the event zone is the stored `timezone`. The editor MUST display and interpret its wall-time fields in the event zone, regardless of the viewer zone.

When the create editor's selected event zone is changed before the first save, the editor MUST discard all previously resolved instants and overlap-occurrence choices derived under the former zone. It MUST then resolve the currently displayed wall-time values again under the newly selected zone. The UI MUST make the zone change visible; it MUST NOT retain an instant or occurrence choice silently across the zone change.

The adapter MUST use zone-explicit resolution logic for every changed wall-time field and classify the input as **unique**, **nonexistent**, or **ambiguous** in the event zone. It MUST NOT use implicit host-local parsing or conversion, including `new Date("YYYY-MM-DDTHH:mm")`, local `Date` getters/setters, or another mechanism that silently uses the viewer's host timezone.

V1 editor input precision is one minute. A field is **unchanged** only when its current editor value is string-equal to the exact value rendered for that field when the editor opened, before any user or programmatic modification. Any different value is **changed** and MUST pass zone-explicit resolution. A field that is unchanged MUST NOT be resolved again. For an UPDATE, the adapter MUST omit each unchanged `starts_at` or `ends_at` field from the request payload; it MUST NOT parse, convert, or re-serialize the stored timestamp through JavaScript `Date`. This preserves the database instant exactly, including PostgreSQL microseconds. An unrelated title, description, category, or color edit MUST NOT change either event instant.

The adapter MUST send explicit UTC instants using `Z`-suffixed ISO-8601 values. Project-authored client/server code MUST NOT send naive local timestamps or rely on session-timezone interpretation. Guest import offsets are normalized to the identical UTC instant ending in Z. This input-format requirement is enforced at the adapter and project-authored server-code boundaries; a timestamptz column cannot reliably distinguish a naive timestamp after PostgreSQL has parsed it. The database/API path MUST NOT infer an instant from a naive local timestamp or independently derive an instant using PostgreSQL `AT TIME ZONE timezone`.

The contract specifies required behavior, not a particular resolver algorithm. Any resolver implementation requires separate tests and review; reference prototypes are not approved production code.

#### 4.2.1 Nonexistent local time (DST gap)

A wall time that does not exist in the event zone MUST be rejected before any network request. The UI MUST retain the user's input and explain the skipped interval and event-zone identifier. Silent normalization to another wall time is forbidden.

#### 4.2.2 Ambiguous local time (DST overlap)

For new or changed wall-time input that maps to two instants, the UI MUST present both occurrences with their UTC offsets and require an explicit user choice before save. Neither occurrence may be preselected for new or changed ambiguous input. The UI MUST show both UTC offsets and resulting UTC instants, and MUST block Save/Enter until the user explicitly selects one.

When editing an existing event whose stored instant identifies one of the two occurrences, the editor MUST preserve and display that occurrence. If the user does not change the time field, the original instant is retained without re-resolution. If the user changes the wall time to another ambiguous value, an explicit occurrence choice is required.

The chosen offset MUST be visible in event detail or equivalent event-time disclosure.

#### 4.2.3 Start/end ordering

After resolving changed fields and combining them with preserved unchanged instants, the client MUST verify that `ends_at > starts_at`. If not, it MUST block the request and explain the ordering error.

### 4.3 Event-zone capture and identifier validation

At creation, the default event zone is the value returned by `Intl.DateTimeFormat().resolvedOptions().timeZone`. The adapter MUST reject an empty value, `undefined`, or `Etc/Unknown` before network activity. If the automatically detected identifier is rejected by the target database environment, the UI MUST require the user to select an identifier from that environment's verified fallback picker described below. A user MAY explicitly choose another supported geographic/region timezone where the product provides that choice.

The exact identifier sent by the client MUST be retained verbatim if accepted. V1 accepts aliases when the target PostgreSQL catalog accepts them; it does not claim canonical-only IANA validation. The database's exact `pg_timezone_names` membership check remains the final INSERT guard. On UPDATE, a byte-identical, unchanged stored timezone MUST remain valid even if a later catalog change removes that identifier; catalog membership MUST NOT be re-evaluated for such an UPDATE. This behavior requires a separately reviewed forward migration. If PostgreSQL rejects an identifier (SQLSTATE `22023`), the client MUST stop, retain the form, and show a clear validation error. It MUST NOT silently substitute another alias or `UTC`.

A curated picker MUST NOT offer server-dependent pseudo-zones such as `localtime`, `posixrules`, `Factory`, bare abbreviations such as `EST`/`CET`, or POSIX rule strings such as `EST5EDT`. The picker data source and refresh/version policy MUST be documented before implementation. A static list MUST NOT be assumed to remain synchronized with the Development database catalog.

**F-09 — mandatory fallback behavior (OWNER APPROVED):** if the browser-detected identifier is rejected by the target database environment, the user MUST select a timezone from a curated fallback list whose exact identifiers have been verified against that environment's current catalog. The picker MUST be mandatory in this failure path; the user cannot continue with the rejected identifier. The chosen identifier MUST be stored and sent verbatim. The system MUST NOT silently substitute `UTC`, another alias, or any other timezone. If no verified choice is available, the operation MUST remain blocked and explain the issue. The source, verification date, catalog evidence and refresh/version policy for the list MUST be documented. This is a contract requirement; it does not assert that the picker or list has been implemented or runtime-tested.

Zone equivalence MUST NOT be inferred from raw string equality. Offset equality at one instant is also insufficient to establish that two identifiers represent the same timezone rules. V1 MUST preserve the selected event-zone identifier and MUST NOT silently equate or canonicalize identifiers.

### 4.4 Display and unsupported stored identifiers

Calendar grids and lists place events by instant in the viewer zone. Event detail and the editor identify the event zone and show the event-zone wall time. The UI MAY also show the corresponding viewer-zone time. During an overlap, the offset or occurrence label MUST disambiguate the event time. The editor MUST make clear which event zone governs editing. The viewer zone is the value returned by `Intl.DateTimeFormat().resolvedOptions().timeZone` at render time; the UI MUST refresh/re-evaluate viewer-zone placement when the page becomes visible or regains focus. The stored event-zone identifier MUST be displayed verbatim.

If a stored event-zone identifier is no longer supported by the current browser/runtime, the row MUST NOT invalidate or abort the entire Cloud snapshot. The event MUST still be placed by its stored instant in the viewer zone. Detail/list UI MUST display the stored identifier verbatim and clearly mark its event-zone interpretation as unsupported. The event MUST be read-only for edits that require event-zone wall-time interpretation; deletion MAY remain available subject to normal ownership and concurrency checks. The UI MUST isolate the row-level display error and continue rendering other valid events. It MUST NOT silently replace the stored identifier.

### 4.5 Editing and timezone changes

The event zone is immutable in V1. Editing from another viewer zone MUST keep the stored event zone and interpret changed editor wall-time values in that event zone. A timezone-change action is out of scope for V1. Any later timezone-change feature MUST explicitly define whether it preserves the instant or preserves the wall time; it MUST NOT leave that choice implicit.

This immutability is required at both layers: the adapter MUST NOT offer or send a timezone change, and the database MUST reject an UPDATE that changes the stored `timezone` value, including a direct authenticated API update. The SQL enforcement mechanism requires a separately reviewed migration before implementation.

### 4.6 Timezone database rule changes

V1 stores resolved instants and the event-zone identifier, not the original wall-time tuple as a second source of truth. If the rules associated with the event zone change after save, the stored instant remains authoritative and its displayed wall time may change under the updated rules. V1 does not guarantee preservation of a wall-clock reading across future timezone-rule changes and does not claim browser/server timezone-database parity.

### 4.7 Guest import and all-day policy

For a legacy Guest event imported later, the original creation timezone is unknown. The import preview MUST state that limitation and ask the user to confirm the event zone to associate with those legacy events. Legacy Guest records are expected to contain UTC ISO instants; the adapter MUST validate that each timestamp has an explicit `Z` suffix or numeric offset before accepting it. Naive/local timestamps MUST be rejected with a stable reason code. Import MUST NOT re-resolve or rewrite valid legacy instants. The confirmed timezone is stored only as the event zone associated with the imported event; it cannot recover the unknown timezone originally used when the Guest event was created. Do not silently assume Vietnam.

**All-day events are deferred in V1.** UI cannot create/edit them; Cloud writes set `all_day=false`. The field remains reserved for a future revision. No exclusive-end semantics are claimed in V1.

## 5. UUIDs and safe Guest import

### 5.1 Cloud identity

Use `crypto.randomUUID()` for every new Cloud event/plan ID and every legacy-ID mapping. If secure UUID generation is unavailable, block the Cloud create/import operation. Never use the current Guest fallback (`Date.now()` + `Math.random()`) for Cloud IDs.

### 5.2 Guest source data

- Event source key: `sierra_personal_calendar_events_v1`.
- Learning-plan source key: `personalStudyCalendar_v1`.
- Signing in MUST NOT rewrite, upload or merge either source.
- Guest JSON export/restore is a separate local backup feature; it is not Member import.

### 5.3 Import manifest

Manifest key pattern: `sierra_calendar_cloud_import_v1:<user_uuid>`. One manifest is scoped to one authenticated user; never reuse it for another user.

Envelope:

```json
{
  "schema_version": 1,
  "user_id": "verified-session-user-uuid",
  "updated_at": "ISO-8601 timestamp",
  "entries": [
    {
      "record_type": "event",
      "source_key": "sierra_personal_calendar_events_v1",
      "source_id": "legacy-guest-id",
      "cloud_id": "stable-uuid-v4",
      "status": "mapped",
      "source_fingerprint": "sha256-of-canonical-source-record",
      "last_error_code": null,
      "updated_at": "ISO-8601 timestamp"
    }
  ]
}
```

Allowed `record_type`: `event`, `learning_plan`. Allowed `status`: `mapped`, `pending`, `imported`, `conflict`, `rejected`. `source_key` MUST match the corresponding fixed key above. `source_id` is a bounded string (1–128); `cloud_id` must be a canonical UUID. Fingerprint is SHA-256 of a stable canonical serialization of the validated source record. Never store access/refresh tokens, email, or other session secrets in the manifest. Error details are sanitized stable codes, not raw server responses.

Import state transitions:

1. User explicitly selects **Import Guest Calendar** and confirms the target Member account and the timezone for legacy events. The confirmed timezone identifier MUST be persisted in the import manifest/session state before any Cloud request. Every retry MUST reuse that exact confirmed identifier; a retry MUST NOT silently prompt for or substitute a different zone. The preview MUST disclose that the event timezone is immutable in V1.
2. Read source snapshot without modifying it. Validate records; show valid/rejected counts and preview. Every imported event timestamp MUST be an ISO-8601 timestamp ending in `Z` or containing an explicit numeric UTC offset. Naive/local timestamp strings MUST be rejected with a stable reason code; they MUST NOT be interpreted in the current host timezone.
3. For each valid source record, create mapping and persist manifest entry with status `mapped` **before any Cloud request**. If manifest cannot be read/written, abort import before Cloud writes.
4. Re-read source record and verify its fingerprint still matches. If it changed, stop that entry and require a fresh preview.
5. Set `pending`, persist, then query the mapped Cloud UUID under the active user's RLS scope.
6. If an existing row matches expected normalized content and current user ownership, mark `imported`. If it differs, mark `conflict`; never overwrite.
7. If absent, insert using the stable mapped UUID. Mark `imported` only after the server returns and the row validates.
8. On ambiguous timeout, retain `pending`; on retry query the same UUID before inserting again.
9. Mark invalid source entries `rejected` with a sanitized reason code. User may review/correct and restart preview.
10. Preserve Guest source records and manifest after import. Cancellation causes no Cloud writes.

If manifest storage is unavailable, Cloud import is blocked; there is no in-memory-only fallback. The manifest is a retry aid, not authorization; RLS and the verified session remain authoritative.

## 6. Ownership and security boundary

- Use only the existing top-level `window.__tdaiSupabaseClient`; never create a second Supabase client.
- Verify `auth.getSession()` immediately before Member operations and confirm the session user ID still equals the active account generation.
- Derive `user_id` from the verified session. Never accept it from LocalStorage, iframe messages, URL parameters, or imported JSON.
- All Member operations run under the user's authenticated JWT and RLS. No service-role key or privileged server secret may exist in browser code.
- Both tables require RLS SELECT/INSERT/UPDATE/DELETE policies bound to `auth.uid() = user_id`.
- SQL privileges are separate from RLS: explicitly revoke table privileges from `PUBLIC` and `anon`, then grant only required operations to `authenticated`.
- Composite foreign key `(learning_plan_id,user_id)` must enforce same-owner plan linkage.
- Database validates timezone against `pg_catalog.pg_timezone_names` by exact, case-sensitive membership on INSERT as a final guard. The catalog depends on the PostgreSQL build and may include aliases, abbreviations, and special entries. The client MUST apply the narrower V1 input policy in §4.3. A rejected identifier (SQLSTATE `22023`) blocks the write with a clear validation error; the client MUST NOT retry with a substituted identifier. This membership check does not validate the correctness of the UTC instant derived by the client.
- V1 event timezone is immutable. The database MUST reject an UPDATE that changes `calendar_events.timezone`, including direct authenticated API writes. The invariant is byte-exact and case-sensitive: the final value after all applicable triggers must equal the stored old value; any byte difference is a change and MUST be rejected. This applies to authenticated API writes and all ordinary application roles, including upsert/update paths. Privileged maintenance, repair, replication and migration paths MUST NOT change the timezone unless separately authorized by an explicit owner-approved design. Deleting and recreating a row is not an update and remains subject to normal ownership and authorization controls. The enforcement mechanism MUST be included in a separately reviewed forward SQL migration before Cloud Adapter implementation. The database MUST use a distinct SQLSTATE/message for immutability violations; SQLSTATE `22023` remains reserved for invalid timezone identifiers.
- Do not expose tokens, authorization headers or unnecessary personal data in UI errors/logs.

## 7. Account state machine

| State | Meaning | Allowed writes |
|---|---|---|
| `guest-local` | No authenticated Member session; Guest LocalStorage active | Guest LocalStorage only |
| `member-loading` | Authenticated session exists; Member data loading | None |
| `member-cloud` | Cloud snapshot loaded and validated | Targeted Cloud writes only |
| `member-error` | Member Cloud state cannot be trusted/loaded | None |
| `account-switching` | Sign-in, sign-out or account identity transition | None |

On every `tdai-member-state` event, treat the event only as a signal and verify the real session with the shared client. Increment an operation generation token. Clear previous account events, plans, selections, pending editor state and account-scoped caches before loading another user. Apply asynchronous results only when both generation token and session user ID still match.

A signed-in Member MUST NOT silently fall back to Guest storage when Cloud fails. Disable Member create/edit/delete/import while loading, in error, or switching. Enter `member-cloud` only after initial Cloud reads and validation succeed. Show retry/sign-out options on failure. Do not label stale data as synchronized.

## 8. Cloud synchronization and concurrency

### 8.1 Initial read

Fetch only the active user's rows under RLS; validate every row before exposing it. Never merge Guest records into Member results. An empty Cloud result is not permission to import Guest data.

### 8.2 Create

Generate stable UUID, verify session, derive `user_id`, insert one row and request server representation. Show success only after the returned row validates. If response is ambiguous, retain the same UUID and reconcile by querying it before retrying.

### 8.3 Update — compare-and-swap

V1 concurrency token is integer `version`, not `updated_at`.

- Read and retain the exact server `version`.
- Update by both `id` and old `version`; request the updated row.
- Database trigger increments version exactly once on successful update and updates `updated_at`.
- Opening and cancelling an editor, or saving without any changed fields, MUST NOT send a Cloud request and MUST NOT increment the version.
- Exactly one returned row with version = old version + 1: accept.
- Zero returned rows: stale version, missing row or RLS-filtered row; reload and ask user to review. Never blind retry.
- Any unexpected version jump or multiple rows: stop and report invariant failure.
- Delete filters by both `id` and old `version`, requests returned ID, and treats zero rows as conflict/missing—not success.

The SQL revision must implement a non-null positive `bigint version default 1` and a trigger that increments it on every update. The chosen PostgREST mutation must be integration-tested to prove zero-row detection and server-returned versions. If the client API cannot provide this guarantee, use a narrowly scoped server-side compare-and-swap RPC in a separately reviewed design; do not fall back to blind updates.

### 8.4 Retry/offline

No background write queue in V1. Failed writes remain unsaved until explicit retry and server confirmation. Retry create with the same ID after reconciliation. Retry update/delete only after reloading and re-evaluating the version. Never claim synced/saved/deleted before server confirmation.

## 9. Learning Plan iframe bridge

Einstufungstest runs inside iframe `id="website"`; Calendar and the shared Supabase client live in the top-level shell.

- Sender uses `window.parent.postMessage(message, exactOrigin)`, never wildcard `*`.
- Receiver requires `event.origin === window.location.origin` and `event.source === document.getElementById("website").contentWindow`.
- Validate fixed channel, version, message type, request ID and the complete normalized plan schema.
- Reject `user_id`, role, entitlement, table names, arbitrary SQL and arbitrary action names in payloads.
- Top-level receiver verifies session and account generation and performs the insert using the shared client.
- Reply only to the exact validated origin with the matching request ID. Success follows server confirmation only.
- Reject replay/duplicate request IDs within the active page session or reconcile idempotently using a stable plan ID.
- Preserve existing Guest save behaviour. Member Cloud failure leaves a recoverable local draft and shows failure, not success.

Proposed envelope (illustrative only; not implemented):

```json
{
  "channel": "sierra-calendar",
  "version": 1,
  "type": "LEARNING_PLAN_SAVE_REQUEST",
  "requestId": "client-generated-correlation-id",
  "payload": {
    "title": "Road to C1",
    "source": "Einstufungstest",
    "startingLevel": "B1",
    "target": "C1",
    "planData": { "schema_version": 1 }
  }
}
```

## 10. SQL alignment requirements before adapter implementation

The draft migration MUST be revised in a separate, reviewed change to:

1. Align event description maximum to 2,000.
2. Enforce canonical trimmed `title`, `source`, and non-null `target` values in both adapter and database; reject blank `source` and `target` after trimming.
3. Remove `health` from event category constraint unless UI scope is separately expanded.
4. Add `version bigint not null default 1 check (version >= 1)` to both tables.
5. Update trigger logic so INSERT initializes version to 1 and UPDATE increments old version by exactly 1 while setting `updated_at`. 
6. Add target length constraint (max 80) and plan_data JSONB text UTF-8 byte-size constraint (max 65,536), plus practical JSON schema validation at the application boundary.
7. Add timezone validity enforcement using the target PostgreSQL timezone catalog; aliases are accepted in V1.
8. Explicitly revoke table privileges from `PUBLIC` and `anon`, then grant only required CRUD to `authenticated`.
9. Keep RLS policies and same-owner composite FK; verify column-specific `ON DELETE SET NULL` on the target engine.
10. Keep `all_day` false-only for V1 or remove the column until a later feature; no all-day UI is authorized by this contract.
11. Test the version compare-and-swap path through the actual Supabase/PostgREST client.
12. Enforce V1 event-timezone immutability in the database: an UPDATE that changes `calendar_events.timezone` MUST be rejected, including direct authenticated API writes. The migration and trigger behavior require independent SQL review and Development runtime validation.

Historical C3 note (superseded): no SQL changes or database execution were performed in that C3 documentation phase. This historical note does not waive the forward-only SQL design, review, authorization or Development validation required by §13.5.

## 11. Acceptance gates

| ID | Condition | Evidence |
|---|---|---|
| CDC-01 | Sign-in leaves Guest source snapshots unchanged | Before/after LocalStorage hashes |
| CDC-02 | Guest import requires explicit confirmation and timezone confirmation | Browser test |
| CDC-03 | Manifest persists stable mappings before network calls and resumes after interruption | Retry/failure integration test |
| CDC-04 | Import is idempotent and never overwrites mismatched existing Cloud rows | Repeated import/conflict test |
| CDC-05 | Member A cannot read/mutate Member B rows | Two-user RLS test |
| CDC-06 | Anonymous session cannot access private rows | Anonymous RLS test |
| CDC-07 | Account switch clears old in-memory data and rejects stale async results | Runtime account-switch test |
| CDC-08 | Cloud failure never falls back to Guest writes | Network failure test |
| CDC-09 | Create/update/delete success requires server confirmation | API/browser evidence |
| CDC-10 | Stale version update/delete is rejected without overwrite | Concurrent-client test |
| CDC-11 | Iframe bridge rejects wrong origin/source/schema/replay | Security message tests |
| CDC-12 | Timezone display/edit preserves the stored instant and correctly interprets changed wall-time input in the event zone, under timezone rules available to the client at operation time, across supported viewer zones and DST transitions. This does not promise preservation of wall-clock time after future timezone-rule changes. All TZ-01 through TZ-17 pass. | TZ gate evidence |
| CDC-13 | All-day events cannot be created in V1 | UI/API validation test |
| CDC-14 | Existing Dock and Sticky Notes remain functional | Browser regression QA |
| TZ-01 | Nonexistent gap input is blocked before network activity; input is retained and message identifies zone/transition | Browser test and network log |
| TZ-02 | Ambiguous input requires explicit earlier/later occurrence choice; both exact instants and offsets are shown | Browser test and persisted-value read-back |
| TZ-03 | Unchanged time fields survive unrelated edits exactly, including seconds/fractional seconds | Browser test and database read-back |
| TZ-04 | Cross-zone edit displays/parses in event zone and preserves event timezone | Browser test with viewer/OS zone different from event zone |
| TZ-05 | Empty/unknown/rejected identifiers block without substitution; SQLSTATE 22023 maps to a clear error | Browser test and Development negative test |
| TZ-06 | Network/API sends UTC instants ending in Z; Guest offsets normalize to the identical Z instant; no naive timestamp interpretation in write path | Static review and network evidence |
| TZ-07 | Grid/list placement uses viewer zone; editor/detail identify event zone and disambiguate overlaps | Browser test |
| TZ-08 | Development accepts the identifiers actually emitted by supported browsers for target user locations, including the Vietnam result observed by the supported browser | Read-only Development catalog query plus browser capture |
| TZ-09 | Supported browser/OS matrix passes the agreed timezone test cases with browser/version evidence recorded | Browser evidence per supported version |
| TZ-10 | Guest import confirms a zone without changing legacy UTC instants | Browser test and before/after instant comparison |

### 11.1 Supported browser/OS matrix for V1

The owner-approved target support matrix for V1 is:

| Browser | Target operating systems |
|---|---|
| Chrome | Windows, macOS |
| Edge | Windows |
| Firefox | Windows, macOS |
| Safari | macOS, iOS |

This is a target support commitment, not evidence that the matrix has passed. The supported browser and OS versions used for each test MUST be recorded under Founder-approved D-OWNER-06 and Technical Lead implementation rules D-TECH-07/08 (introduced C36, revised C37) and D-TECH-09 (introduced C37), with C38 Technical Lead clarifications. No browser is considered validated solely because Node.js produced matching results.

## 12. Current status

- Cloud Data Contract: **C38 documentation remediation of C37 review findings proposed; C38 independent review pending**. C37 independent review: PASS WITH CONDITIONS (0 BLOCKER, 0 HIGH, 0 MEDIUM, 6 LOW, 5 INFO).
- Current Calendar UI: LocalStorage-only; no Cloud Adapter.
- The initial Calendar migration and D02 correction were applied to the owner-approved Development project. The separate forward SQL migration for timezone immutability and INSERT-scoped timezone membership behavior remains to be designed, independently reviewed and runtime-validated; it has not been applied.
- No Production database access or changes.
- Node automated tests: no new execution evidence.
- D03 timezone browser gates TZ-01…TZ-17: OPEN; no browser runtime evidence exists as of C38.
- Database timezone immutability enforcement: required by current contract §13.5; SQL migration design/review and Development runtime validation remain pending.
- Browser Runtime QA: not run; existing cases remain pending.
- Production DB, `main`, PR, merge and deployment: unchanged/not performed.

Next gate: independent review of the current C38 contract, test plan, decision record and checkpoint. Gate A remains NOT PASSED; passing it creates eligibility only, and a separate Founder go-ahead is required before Adapter work. Gate B remains required before Cloud Sync, merge, Production or release.


---

## C34 — D03 contract amendment and gate reconciliation (2026-12-21)

**Status:** PROPOSED — independent review pending. This section is normative and supersedes conflicting C33 wording above. It does not authorize implementation or database changes.

### 13.1 Superseding DTO and timestamp rules

For UPDATE, every unchanged `starts_at` or `ends_at` field MUST be **omitted** from the request payload. “Preserve or omit” is superseded: omission is mandatory. Never reserialize an unchanged timestamp through JavaScript `Date`; this preserves PostgreSQL seconds and microseconds. Only changed wall-time fields are resolved and sent.

All project-authored Cloud API timestamps MUST be UTC ISO-8601 ending in `Z`. No offset-bearing or naive timestamp is sent to Cloud. Guest import accepts RFC 3339 date-time values with mandatory `Z` or numeric `±HH:MM`; offset input is converted to the identical UTC instant and emitted with `Z`. Naive, malformed, or unsupported-precision values are rejected before import with stable reason codes `naive_timestamp`, `invalid_timestamp`, or `unsupported_precision`. If JavaScript `Date` is used, precision finer than milliseconds is rejected; an exact parser may preserve it without Date conversion. The no-naive rule applies at Adapter and project-authored server/RPC boundaries; it is not claimed as a database guarantee after PostgreSQL casts to timestamptz.

A no-op edit means normalized outgoing non-time values equal stored values after D01 trimming. It MUST send no request and MUST NOT increment version. The no-Date-round-trip prohibition applies to timestamp write-payload construction; safe read-only display parsing is a separate concern.

### 13.2 Timezone validation and immutability

Timezone catalog membership is checked on INSERT only. An UPDATE with timezone byte-identical to OLD MUST skip membership revalidation, even if the catalog later drops that identifier. Any byte difference is a timezone change and MUST be rejected by the database, including direct authenticated API writes. The forward SQL design must specify trigger ordering and interactions. The immutability error MUST have a stable SQLSTATE distinct from `22023` and a distinct stable message; exact values are a deliverable of the independently reviewed SQL design. The client treats this error as an invariant failure, never as a picker retry.

Fallback selection is per target database environment. If INSERT returns `22023`, stop and show the mandatory fallback picker. Its identifiers MUST be verified against that actual target environment's current catalog before the environment is enabled. No silent alias/UTC substitution. Store the selected identifier verbatim.

If a stored timezone is unsupported by the browser/runtime, keep the event in the snapshot and place it by instant in viewer zone. Show the stored identifier as escaped text. Allow title, description, category and color edits; keep starts_at, ends_at and timezone read-only and omit timestamps from UPDATE. Delete MAY remain available under ownership/CAS. One unsupported row MUST NOT invalidate other events.

Changing the create-editor zone before first successful save MUST discard prior resolutions and overlap choices, then resolve current wall-time values under the new zone.

### 13.3 Guest import manifest and explicit restart

Before the first Cloud request, persist `confirmed_timezone` durably in the import manifest alongside stable import ID and source-to-Cloud UUID mapping. Retry MUST reuse it; absent/unreadable value blocks retry before any Cloud request. On `22023`, stop. The user MAY explicitly select **Restart Import with New Timezone** only after proving no Cloud row exists for the stable Cloud UUID. For ambiguous/pending entries, query and prove absence first. Existing Cloud rows MUST never be retimed by retry. Persist and audit the new timezone before any new Cloud request. Ordinary retry never changes it.

### 13.4 Founder-approved F-09

**D-OWNER-03 — APPROVED BY FOUNDER, 2026-12-21:** mandatory Timezone Fallback Picker when the automatically detected identifier is rejected by the target database. Verify choices against each target environment; no silent substitution; block if no verified choice exists. This is policy approval only, not implementation or runtime PASS.

### 13.5 Applied migration status and forward SQL

The initial Calendar migration source `20261219090000_create_sierra_calendar_cloud_v1.sql` was applied to the approved Development project; server history version `20261219172727`, name `create_sierra_calendar_cloud_v1`. D02 was applied and verified under remote history version `20261220090627`, name `fix_learning_plans_schema_version_check`. These are applied migrations, not drafts.

A separate forward-only migration remains NOT designed, independently reviewed or applied. It must implement INSERT-only timezone membership, byte-exact timezone immutability, distinct stable SQLSTATE/message, reviewed trigger ordering, and proof rejected writes leave row and version unchanged. It requires independent SQL review, separate authorization before Development application, and IM-01…IM-12 runtime validation. Never rewrite applied migration history. The historical sentence “No SQL changes or database execution are part of C3” is obsolete. C34 itself performs no SQL/database operation.

### 13.6 Two-stage gates

**Gate A — Implementation Eligibility:** (1) an independent review, with no blocking finding, of the contract blob current at the time Gate A is assessed; (2) a committed and independently reviewed versioned D03 test plan bound to the reviewed contract; (3) forward SQL design independently reviewed, applied only to approved Development after separate authorization, and IM-01…IM-12 passed with evidence. Passing Gate A makes scoped Adapter implementation eligible to begin; it does not authorize work to begin. A separate explicit Founder go-ahead is required before Adapter implementation starts. Gate A does not enable Cloud Sync, merge, Production, deployment or release.

**Gate B — Enable/Merge/Release:** Gate A plus TZ-01…TZ-17, CDC-01…CDC-14 (including CDC-12), approved browser/OS matrix, target-environment catalog/fallback evidence, security/RLS/CAS and browser regression evidence. Merge, deployment, Production and Cloud Sync each still require explicit authorization.

### 13.7 Additional acceptance gates

- **TZ-11:** Unsupported stored zone does not abort snapshot; event placed by instant; escaped identifier; only non-time edits; timestamps omitted.
- **TZ-12:** Create-editor zone switch discards old resolutions/overlap choice and re-resolves in new zone.
- **TZ-13:** Guest import rejects naive/malformed/unsupported precision with stable reason; offset input maps to identical Z instant.
- **TZ-14:** confirmed_timezone persisted before first request and reused on retry; missing/unreadable value blocks retry before any Cloud request.
- **TZ-15:** Explicit new-zone restart only after Cloud row absence proven; existing Cloud row cannot be retimed.
- **TZ-16:** Fallback list verified against actual target catalog; INSERT 22023 triggers picker; no silent substitution.
- **TZ-17:** No-op sends no request/version bump; viewer-zone refresh and escaped verbatim identifier verified.
- **IM-01…IM-12:** Explicit tests for INSERT-only membership, byte-exact immutability, distinct error, trigger order, and unchanged row/version on rejection.

**C34 historical status:** proposed at the time of that amendment; superseded by the C35 and C36 clarifications below. D03 remains OPEN. Cloud Adapter remains BLOCKED. No app code, SQL, database, Supabase settings, Production, PR, merge or deployment changes are authorized.


---

## C35 — Founder decision ratifications and browser evidence policy (2026-12-21)

**Status:** C35 Founder decisions recorded; C36 and C37 reviews PASS WITH CONDITIONS; C38 documentation remediation proposed; C38 independent review pending. This section supersedes conflicting gate-authority, overlap, browser-version and NOT TESTED wording above.

### D-OWNER-05 — D-TECH-04 ratification
Founder ratifies the Gate A / Gate B split. Gate A makes scoped Cloud Adapter implementation eligible, not automatically authorized. A separate explicit Founder go-ahead is required before implementation starts. Gate A does not enable Cloud Sync, merge, deployment, Production or release. Gate B and separate action authorizations remain mandatory.

### D-OWNER-06 — Founder-approved browser version scope
For every D-OWNER-02 browser/OS pair, test the latest stable major and immediately previous stable major on a currently security-supported OS. Record exact browser build, OS version/build, device class and test date. Capture browser-emitted timezone exactly. Record ICU/tzdb only when reliably exposed; otherwise record “not exposed.” Record PostgreSQL version and target-environment catalog evidence.

### D-OWNER-07 — Founder-approved NOT TESTED disposition
Every matrix pair MUST PASS on latest stable for Gate B; NOT TESTED/unavailable/omitted is not acceptable for latest stable. Previous stable may be NOT TESTED only under a written, case-specific Founder exception recording reason, impact, compensating evidence and expiry. FAIL cannot be relabelled NOT TESTED; it must be fixed and retested, or the supported matrix changed by a separate explicit Founder decision. TZ-09 evidence must be no older than 30 calendar days at Gate B review and rerun after a new stable major release or material browser/OS timezone change. Target-database catalog/fallback evidence must be refreshed after PostgreSQL or timezone-data upgrade and before enabling the environment.

### D-OWNER-04 — DST overlap occurrence
For every newly entered or changed ambiguous wall time, present both valid occurrences with UTC offsets and resulting UTC instants; require explicit selection and do not preselect either option. Save/Enter MUST remain blocked until selection. Persist the UTC instant corresponding to the selected occurrence; V1 has no separate occurrence field. An unchanged existing event preserves its existing instant without reprompting or re-resolution. Changing the create-editor zone discards the prior choice and requires resolution again.

### Binding test plan
The approved test plan is `docs/calendar/d03-timezone-test-plan-v1.md`. Its version-policy and NOT TESTED sections are normative. The exact contract and plan blob IDs MUST be recorded together in the independent-review prompt/report for each revision; a review of an earlier blob does not approve a later amendment.

**Implementation authority:** Gate A passing is eligibility only. Adapter work begins only after separate explicit Founder authorization. D03 and Cloud Adapter remain otherwise governed by the two-stage gates.

### Gate, browser evidence and overlap test clarifications (introduced C36; revised C37 and C38)

**Gate A wording and review binding:** All Gate A references in this contract use “implementation eligibility,” never “permits implementation.” Gate A criterion (1) is an independent review, with no blocking finding, of the exact contract blob current when Gate A is assessed. A review of any superseded blob cannot satisfy this criterion. Passing Gate A is not implementation authorization; separate explicit Founder go-ahead remains required.

**Browser version reference point — D-TECH-07:** “Latest stable” is the vendor's official stable channel at the UTC cutoff recorded when the Gate B review starts. The cutoff MUST be committed or otherwise immutably timestamped before evidence is assessed and MUST NOT be backdated. Gate B decision is due within 7 calendar days; a new stable major before decision invalidates the review and requires a new cutoff and refreshed evidence. If the decision slips beyond 7 days, re-establish cutoff and re-check. A new stable major after Gate B passes but before Cloud Sync enablement requires revalidation before enablement. Before Cloud Sync enablement, no post-cutoff release is grandfathered; post-enablement handling is outside Gate B V1 scope (see the C38 post-enablement scope boundary). A new stable major is identified by the vendor's official stable-channel release announcement or release notes for that major; its release date for these rules is the date of that official stable-channel announcement (C38 Technical Lead clarification; the cutoff rule is unchanged). This is a Technical Lead interpretation that preserves the unqualified D-OWNER-07 rerun requirement; it does not narrow or waive Founder policy. Firefox ESR is excluded from “stable major” unless Founder separately adds it. Safari evidence records Safari build and paired OS build. Where a Safari major cannot be installed on the same currently security-supported OS as the latest major, test the immediately previous Safari major on the corresponding previous OS release only if that OS remains security-supported; otherwise record NOT TESTED and obtain the D-OWNER-07 case-specific Founder exception. Do not claim unsupported cross-installation.

**Material timezone implementation change:** The Technical Lead records the determination and evidence. A change is material if vendor release notes, OS/browser release notes, or reproducible comparison indicates a change to Intl.DateTimeFormat behavior, emitted timezone identifiers, offset calculation, or transition behavior for any covered zone. If uncertain, treat it as material and rerun affected browser evidence.

**Per-cell browser test set and freshness:** The exact allocation is specified in §9 of the current D03 test plan and is normative. Every latest-stable and previous-stable browser/OS cell MUST PASS the core set TZ-01, TZ-02a…f, TZ-03, TZ-04, TZ-06, TZ-07, TZ-08 and TZ-12. Latest-stable cells additionally run OS-dependent cases TZ-05, TZ-08, TZ-16 and TZ-17 on every applicable browser/OS pair (TZ-08 is listed in both sets intentionally; the overlap is harmless). The designated latest-stable reference cell for each browser family runs TZ-10, TZ-11, TZ-13, TZ-14 and TZ-15. The evidence ledger MUST identify exact IDs, version/build, cell, reference-cell designation and artifacts. All browser-executed evidence relied upon for Gate B must be no older than 30 calendar days at Gate B review. Freshness anchor (Technical Lead interpretation, C38): The 30-calendar-day freshness window for all browser-executed evidence relied upon for Gate B, including TZ-09 evidence under D-OWNER-07, is measured at the actual Gate B decision timestamp, not at the review cutoff. Evidence that is older than 30 calendar days at the actual decision timestamp MUST be refreshed before Gate B is decided. This is the stricter reading of “at Gate B review” in D-OWNER-07; it does not weaken D-OWNER-07 and is not a new Founder approval. The immutable cutoff and the seven-calendar-day decision window are unchanged. Any FAIL in any required latest- or previous-stable cell blocks Gate B; a missing required case is NOT TESTED and follows D-OWNER-07.

**TZ-02 overlap assertions:** The test plan's TZ-02a…TZ-02f cases and pinned UTC expectations are normative. Each of the two occurrences MUST be tested in a separate event/run and its exact UTC instant verified; testing only one choice does not pass. No option may be preselected; Save/Enter is blocked until explicit selection; unchanged stored occurrences must not prompt or re-resolve; a changed ambiguous value requires a fresh choice; start and end are resolved independently; and Lord Howe's 30-minute overlap is included.

**Post-enablement scope boundary — Technical Lead clarification (C38):** Post-enablement revalidation cadence, and the handling or renewal of previous-stable exceptions that expire after Cloud Sync enablement, are outside the scope of Gate B V1. Any post-enablement cadence, disablement, renewal or exception-expiry action requires a separate Founder decision before it is adopted or applied; no such Founder decision exists or is implied as of C38. This scope boundary does not waive, narrow, grandfather or alter D-OWNER-07 for Gate B or pre-enablement readiness: the strict rules for a new stable major released before the Gate B decision, and between Gate B pass and Cloud Sync enablement, remain in full force, and an exception must remain unexpired at Gate B decision and at enablement.
