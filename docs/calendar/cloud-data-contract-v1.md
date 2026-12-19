# SIERRA Calendar V1 — Cloud Data Contract

**Status:** PROPOSED — contract for review; not implementation authorization  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** data shape, identity, ownership, synchronization and import semantics  
**Production database:** unchanged; migration remains unapplied

## 1. Contract goals and non-goals

This document defines the boundary between the Calendar UI, browser-local Guest data, the existing Supabase client/session, and the proposed member-owned tables.

It does not implement the Cloud adapter, change SQL, apply a migration, or authorize Production work. The existing UI remains LocalStorage-only until the contract, schema and adapter are reviewed together.

Normative terms **MUST**, **MUST NOT**, **SHOULD** and **MAY** describe the proposed V1 contract.

## 2. Canonical records

### 2.1 Calendar event

The database record is the canonical Member representation:

| Field | Type | Rule |
|---|---|---|
| `id` | UUID | Client-generated UUID v4 before insert; immutable |
| `user_id` | UUID | Derived from the verified Supabase session; never trusted from form/import payload |
| `title` | string | Trimmed, 1–180 characters |
| `description` | string | String, default empty; maximum **2,000** characters in V1 |
| `starts_at` | RFC 3339 timestamp | Required instant; normalized to UTC for storage |
| `ends_at` | RFC 3339 timestamp | Required; strictly later than `starts_at` |
| `all_day` | boolean | Default false |
| `timezone` | IANA timezone | Default `Asia/Ho_Chi_Minh`; 1–64 characters and validated against supported IANA identifiers |
| `category` | enum string | `study`, `personal`, `exam`, `work`, `other` |
| `color` | enum string | `blue`, `green`, `violet`, `amber`, `rose`, `slate` |
| `learning_plan_id` | UUID or null | Optional reference to a plan owned by the same user |
| `created_at` | timestamp | Server-generated; client read-only |
| `updated_at` | timestamp | Server-maintained; client read-only concurrency token |

The current frontend validator allows categories `study/personal/exam/work/other`, while the draft SQL also allows `health`. V1 resolves this by **not allowing `health`** until the UI explicitly supports it. The draft SQL must be aligned before implementation.

The current frontend description limit is 2,000 while draft SQL allows 5,000. V1 contract sets **2,000** at both boundaries. This is a contract decision; it does not silently modify the draft migration.

### 2.2 Learning plan

One row represents one saved plan, not a dated appointment.

| Field | Type | Rule |
|---|---|---|
| `id` | UUID | Client-generated UUID v4 before insert; immutable |
| `user_id` | UUID | Derived from verified session only |
| `title` | string | Trimmed, 1–180 characters |
| `source` | string | Default `Einstufungstest`; maximum 80 characters |
| `starting_level` | enum/null | `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, or null |
| `target` | string/null | Bounded validated text; preserve the user's original target |
| `plan_data` | JSON object | Validated snapshot of supported plan fields |
| `created_at` | timestamp | Server-generated; client read-only |
| `updated_at` | timestamp | Server-maintained; client read-only |

The plan snapshot may contain `weeklyPlan`, `weeklySchedule`, `successMetrics` or `progressMetrics`, language and source metadata. Unknown fields must not be treated as trusted instructions or rendered as HTML. Preserve supported source data without inventing missing values.

A weekly suggestion is not a scheduled event. Calendar MUST NOT turn weekday/duration suggestions into dated appointments unless the user explicitly chooses a date and time in a separate action.

### 2.3 Timestamp and all-day semantics

- Store instants as PostgreSQL `timestamptz` in UTC; the database retains an instant, not the original wall-clock string.
- Preserve the IANA `timezone` separately for display and local editing.
- When editing, convert the selected local wall time using the record timezone; do not append a fixed UTC offset.
- For V1, `all_day=true` still uses a start/end instant pair with `ends_at > starts_at`. UI must define a consistent exclusive-end convention before shipping all-day editing. Until then, do not infer all-day duration from a date string.
- Invalid or unsupported timezone identifiers are rejected before write.

## 3. Identifier compatibility and legacy Guest data

### 3.1 Current incompatibility

The existing browser implementation creates event IDs in the form `evt-<UUID>` and accepts general non-empty strings up to 128 characters. The draft SQL requires a native UUID primary key. These formats are not interchangeable.

Cloud adapter MUST accept only canonical UUIDs for database IDs. It MUST NOT strip the `evt-` prefix and assume the result is valid without validating it.

### 3.2 Safe Guest import mapping

Guest records remain in LocalStorage under `sierra_personal_calendar_events_v1`. Guest data is never rewritten merely because the user signs in.

When the user explicitly selects **Import Guest Calendar**:

1. Read and validate the current Guest snapshot; preserve the raw snapshot unchanged.
2. Show the number of valid events/plans and explain that a copy will be imported to the signed-in account.
3. For each legacy event ID, create a UUID v4 mapping. Persist the mapping locally **before** attempting the Cloud insert.
4. Keep a durable local import manifest keyed by the authenticated user ID and source record ID. Reuse the same mapped UUID on retries so an interrupted import is idempotent.
5. Insert only records that pass the V1 contract. Report rejected records individually; do not silently omit them.
6. Mark each manifest entry imported only after the server confirms the inserted/verified row.
7. Do not delete, rename, or mutate the original Guest events after import. The Guest copy remains available independently.
8. If the user cancels, no Cloud write occurs.

The manifest is a retry aid, not proof of server state. On retry, query by the mapped primary key under the current user's RLS scope; if present and owned by that user, reconcile as already imported. If absent, retry the insert. If a row exists but its content/owner does not match expectations, stop and report a conflict; never overwrite it.

Plan records follow the same explicit-import and durable-ID-mapping principle. The current `personalStudyCalendar_v1` key may contain records with no stable UUID; generate and persist a mapping before import. Do not infer that a plan belongs to a Member solely because it is visible in the browser.

### 3.3 UUID generation

Use `crypto.randomUUID()` where available. If secure UUID generation is unavailable, Cloud create/import is blocked with a clear error; do not fall back to `Math.random()` or a timestamp-derived identifier.

## 4. Ownership and security boundary

- The top-level website's existing `window.__tdaiSupabaseClient` is the only Supabase client Calendar may use.
- Obtain the current authenticated session from that client immediately before member operations. Do not accept `user_id` from UI state, LocalStorage, postMessage payloads, URL parameters, or imported JSON.
- The adapter sets `user_id` from the verified session for inserts. RLS remains the final authorization boundary.
- All Member queries and mutations run as the authenticated user under RLS. No service-role key or privileged server secret may be present in browser code.
- Both `learning_plans` and `calendar_events` require RLS for SELECT, INSERT, UPDATE and DELETE, with ownership bound to `auth.uid() = user_id`.
- Review table grants explicitly: revoke table privileges from `PUBLIC` and `anon` as appropriate, then grant only required operations to `authenticated`. RLS and SQL privileges are separate controls.
- The composite plan reference must prevent an event from linking to another user's plan.
- Errors returned to the UI must not expose tokens, secrets, raw authorization headers or unnecessary personal data.

## 5. Account state machine

The adapter exposes exactly one active data mode:

| State | Meaning | Allowed writes |
|---|---|---|
| `guest-local` | No authenticated Member session; Guest LocalStorage is active | Local Guest writes only |
| `member-loading` | Session exists; Member data is being fetched | None |
| `member-cloud` | Member Cloud snapshot loaded and usable | Targeted Cloud writes only |
| `member-error` | Member session exists but Cloud state cannot be trusted/loaded | None |
| `account-switching` | Sign-in, sign-out or user identity transition is in progress | None |

Transitions:

1. Listen to the existing `tdai-member-state` event and verify the actual session with the shared client; the event is a signal, not an authorization token.
2. On every transition, increment an operation generation/switch token.
3. Immediately clear the previous account's in-memory events, plans, selection, pending editor data and account-scoped caches before loading another identity.
4. Enter `account-switching`, then either `guest-local` or `member-loading`.
5. Apply async results only if the generation token and authenticated user ID still match the active operation.
6. Enter `member-cloud` only after the initial Cloud read succeeds and the result is validated.
7. On read/write failure, enter or remain `member-error`; show an actionable error and retry/sign-out options.

**Critical rule:** a signed-in Member MUST NOT silently fall back to Guest LocalStorage when Cloud fails. That could make unsynced local changes appear to be saved to the account. While in `member-loading`, `member-error` or `account-switching`, disable create/edit/delete/import writes. Read-only stale data may be shown only if clearly labelled stale and must not be mistaken for current synced data.

## 6. Synchronization operations

### 6.1 Initial load

- Fetch only the active user's rows through RLS.
- Validate every returned record before putting it in application state.
- Do not merge Guest data into the Member result.
- Do not treat an empty Cloud result as permission to upload local data.

### 6.2 Create

- Generate the UUID before sending.
- Derive `user_id` from the verified session.
- Insert one record; request the server representation.
- Show “Saved to account” only after the server confirms the row and the returned row passes validation.
- If the response is ambiguous (e.g. network timeout), retain the same ID and reconcile by querying it before retrying.

### 6.3 Update

Use targeted update by both `id` and the previously read `updated_at` value. Request the updated row.

- Exactly one returned row: validate and accept the server version.
- Zero returned rows: treat as stale-write conflict or missing/unauthorized row; reload and ask the user to review. Do not retry with a blind overwrite.
- Multiple rows: invariant violation; stop and report.
- Network/permission failure: retain no false success state; offer retry after refreshing session/data.

### 6.4 Delete

Use targeted delete by `id` and the previously read `updated_at` value (or an equivalent server-enforced version condition). Confirm success from the server response. A zero-row result is a conflict/missing-row outcome, not a successful deletion.

### 6.5 Concurrency token

V1 uses server-maintained `updated_at` as the optimistic concurrency token. The adapter must retain the exact value returned by Postgres and send it unchanged in the conditional mutation.

Before implementation, verify that the chosen Supabase/PostgREST update/delete query can reliably return and condition on the exact timestamp representation. If timestamp precision or API semantics make this unreliable, introduce an integer `version` column in a separately reviewed schema revision; do not silently weaken conflict detection.

## 7. Offline, retries and status language

- No background write queue in V1.
- A failed write remains unsaved until explicitly retried and confirmed.
- Retry create with the same UUID; reconcile first to avoid duplicates.
- Retry update/delete only after reloading current server state and re-evaluating the conflict.
- Do not claim “synced”, “saved to account” or “deleted” until server confirmation.
- Local Guest persistence errors must remain distinguishable from Member Cloud errors.
- A Member may sign out and return to Guest mode, but the UI must clearly state that Guest data is a separate browser-local collection.

## 8. Learning-plan bridge from iframe

The Einstufungstest page runs inside iframe `id="website"`; Calendar and the shared Supabase client live in the top-level shell.

The bridge uses a narrow same-origin `postMessage` contract:

- Sender uses `window.parent.postMessage(message, exactOrigin)`; never use wildcard `*`.
- Receiver checks `event.origin === window.location.origin`.
- Receiver checks `event.source === document.getElementById("website").contentWindow`.
- Receiver validates a fixed message type/version and validates the complete payload and field bounds.
- Do not accept `user_id`, role, entitlement, table name, arbitrary SQL, or arbitrary action names from the iframe.
- The top-level page verifies the active Supabase session and performs the Cloud insert through the shared client.
- Reply to the iframe using the exact validated origin and a request correlation ID; success is returned only after server confirmation.
- Reject messages from any other frame/window or origin.
- Preserve the existing Guest plan-save behavior. For a Member, Cloud failure must leave a recoverable local draft and display failure, not a false success.

Proposed message envelope:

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
    "planData": {}
  }
}
```

This is an illustrative envelope, not an implemented API. The receiver must define and enforce the allowed `planData` schema before release.

## 9. SQL alignment gate

Before a Cloud adapter is implemented, the draft migration must be reconciled with this contract:

1. Keep UUID primary keys and implement safe legacy ID mapping as specified above.
2. Align event category allow-list to `study/personal/exam/work/other` (or separately approve and implement UI support for `health`).
3. Align description maximum to 2,000 characters in both frontend and SQL.
4. Add/verify server-side constraints for color, timezone validity strategy, plan target/source bounds and JSON shape.
5. Review explicit grants/revokes separately from RLS policies.
6. Verify PostgreSQL support and exact semantics for the composite FK's column-specific `ON DELETE SET NULL (learning_plan_id)`.
7. Verify timestamp-based compare-and-swap semantics through the actual Supabase/PostgREST client; add a version column if necessary.
8. Confirm trigger function privileges and search path are safe.
9. Test with two authenticated users and an anonymous session before any Production consideration.

No SQL changes or database execution are part of this contract authoring step.

## 10. Acceptance gates for the future adapter

| ID | Acceptance condition | Evidence required |
|---|---|---|
| CDC-01 | Guest records remain unchanged after sign-in | Before/after LocalStorage snapshots |
| CDC-02 | Guest import requires explicit confirmation | Browser recording/test |
| CDC-03 | Legacy IDs map to stable UUIDs across retry | Import manifest + repeated import test |
| CDC-04 | Member A cannot read/update/delete Member B rows | Two-user RLS integration test |
| CDC-05 | Anonymous session cannot access private rows | Anonymous integration test |
| CDC-06 | Account switch clears previous in-memory data | Runtime test across two users |
| CDC-07 | Cloud failure never falls back to Guest writes | Network failure runtime test |
| CDC-08 | Create success appears only after server confirmation | Network/API evidence |
| CDC-09 | Stale update/delete is detected without overwrite | Concurrent-client integration test |
| CDC-10 | Iframe bridge rejects wrong origin/source/schema | Security-focused message tests |
| CDC-11 | Existing Dock and Sticky Notes remain functional | Browser regression QA |
| CDC-12 | All-day and timezone behaviour is consistent | DST and timezone runtime cases |

## 11. Current status and next gate

- Cloud Data Contract: **PROPOSED — authored for independent review**.
- Calendar UI: LocalStorage-only; no Cloud adapter.
- SQL migration: draft only; not applied.
- Automated Node tests: execution evidence not available in this review.
- Browser Runtime QA: not run; all documented runtime cases remain pending.
- Production DB, `main`, PR, merge and deployment: unchanged/not performed.

Next gate is an independent consistency review of this contract against the full migration and frontend data model. Only after that review should the migration draft be revised; adapter implementation remains a separate gated step.
