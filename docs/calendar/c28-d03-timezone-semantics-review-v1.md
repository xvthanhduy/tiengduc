# C28 — D03 Timezone Semantics Review & Development Evidence

**Outcome:** PARTIAL PASS — CONTRACT MODEL CONSISTENT; CATALOG PARITY AND DST POLICY REMAIN OPEN  
**Date:** 2026-12-20  
**Project:** `tieng-duc-cung-ai` (`gzfomoeyeqaeaubwmbmd`)  
**Database:** PostgreSQL 17.12  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Read-only review of the V1 contract, applied migration source, installed timezone trigger, and non-persistent PostgreSQL/JavaScript timezone behavior probes.

## 1. Purpose and scope

D03 concerns the relationship between:
- Browser timezone identifier from `Intl.DateTimeFormat().resolvedOptions().timeZone`.
- Browser-local `datetime-local` wall-time input.
- UTC instant serialized by the client.
- PostgreSQL `timestamptz`.
- The stored event `timezone` identifier used for later display/editing.

No source SQL, schema, row, application code, or project setting was changed. No event rows were inserted or updated. No Production resource was accessed. The Cloud Adapter remains blocked.

## 2. Contract requirements recovered

The current `cloud-data-contract-v1.md` (blob `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e`) states:

1. At event creation, capture the browser timezone with `Intl.DateTimeFormat().resolvedOptions().timeZone`.
2. Validate the exact identifier against PostgreSQL's `pg_timezone_names`; V1 accepts recognized aliases and does not claim canonical-only IANA identity.
3. Current `datetime-local` values are interpreted in the browser's current timezone; the captured zone must describe that interpretation.
4. Store event instants as UTC `timestamptz`; preserve the validated timezone identifier for later local display/editing.
5. When editing a Member event, convert its instant to wall time in the event's stored timezone, not the current browser timezone.
6. Guest import must ask the user to confirm the timezone because the original creation timezone is unknown.
7. All-day events are deferred; V1 writes `all_day=false`.

Acceptance gate CDC-12 explicitly requires timezone display/edit to preserve wall-time intent across zones and DST, with timezone/DST tests.

## 3. Installed database enforcement

Read-only inspection confirmed the installed trigger function remains:

`public.validate_sierra_calendar_event_timezone()`

It checks exact membership:
`exists (select 1 from pg_catalog.pg_timezone_names tz where tz.name = new.timezone)`

Unsupported identifiers raise SQLSTATE `22023`.

The function is attached to `calendar_events` on BEFORE INSERT OR UPDATE (from C17 catalog evidence and current function definition). This verifies identifier membership at write time. It does not prove that browser and PostgreSQL timezone databases are identical, nor does it validate that the event's UTC instant was correctly derived from the supplied wall time.

## 4. Development PostgreSQL timezone catalog probe

Read-only query against the existing Development database:

- `pg_timezone_names` returned **1,196** names.
- All 16 representative probes were accepted:
  - `Asia/Ho_Chi_Minh`
  - `Europe/Berlin`
  - `America/New_York`
  - `Etc/UTC`
  - `UTC`
  - `US/Eastern`
  - `Asia/Calcutta`
  - `Asia/Kolkata`
  - `Europe/Kiev`
  - `Europe/Kyiv`
  - `Australia/Sydney`
  - `Pacific/Auckland`
  - `Etc/GMT+12`
  - `GMT`
  - `CET`
  - `EST`

This is a representative sample, not an exhaustive comparison against the user's actual browser Intl/tzdb catalog. Full browser/PostgreSQL parity remains unproven.

## 5. DST gap and overlap probes

Non-persistent tests were run using PostgreSQL 17.12 and a local Node.js 22.16.0 runtime (ICU 77.1, tzdb 2025b). Node is a reference runtime, not the user's browser; results must not be generalized to every browser/version.

### 5.1 Nonexistent wall times (spring-forward gap)

| Zone / wall time | PostgreSQL `AT TIME ZONE` UTC | PostgreSQL round-trip | Node local Date UTC | Node round-trip |
|---|---|---|---|---|
| Europe/Berlin, 2026-03-29 02:30 | 01:30Z | 03:30 | 01:30Z | 03:30 |
| America/New_York, 2026-03-08 02:30 | 07:30Z | 03:30 | 07:30Z | 03:30 |

Both tested runtimes normalize the nonexistent 02:30 wall time forward to 03:30. This means a user entering 02:30 may not get the wall time they typed unless the UI detects a round-trip mismatch and rejects or warns.

### 5.2 Ambiguous wall times (fall-back overlap)

| Zone / wall time | PostgreSQL UTC | Node local Date UTC |
|---|---|---|
| Europe/Berlin, 2026-10-25 02:30 | 01:30Z | 00:30Z |
| America/New_York, 2026-11-01 01:30 | 06:30Z | 05:30Z |

For the tested overlap cases, PostgreSQL chose the standard-time occurrence (later instant); Node local Date chose the earlier daylight-time occurrence. Therefore, independently interpreting the same wall-time string in PostgreSQL and JavaScript can produce different instants during a fall-back overlap.

**Important:** The V1 contract avoids this specific double-interpretation risk if followed: the browser interprets the wall time once, sends the resulting UTC ISO instant, and PostgreSQL stores that instant as `timestamptz`. PostgreSQL must not reconstruct the instant from a naive wall-time string. The stored timezone is for later display/editing.

## 6. Findings and risk assessment

### Confirmed

- The contract specifies browser-owned wall-time interpretation and UTC instant serialization.
- The contract specifies preserving the original event timezone for future display/edit.
- The database trigger validates exact timezone-name membership in the PostgreSQL catalog.
- The representative 16-name sample was accepted by the Development database.
- In tested DST gaps, Node and PostgreSQL both shifted forward.
- In tested DST overlaps, Node and PostgreSQL selected different instants.

### Static/technical assessment

The V1 data model (UTC instant + original timezone identifier) is appropriate for storing a one-off event whose time has already been resolved to an instant. It preserves the instant independently of the viewer's later timezone.

### Open items

1. Full parity between the actual supported browsers' `Intl` timezone identifiers and the PostgreSQL 17 catalog has not been measured.
2. The contract does not yet specify a user-facing policy for nonexistent wall times (spring-forward gap).
3. The contract does not specify whether ambiguous wall times (fall-back overlap) should select earlier/later occurrence or ask the user.
4. Browser-specific behavior for parsing `datetime-local` and timezone data versions has not been tested in the actual supported browser matrix.
5. CDC-12 end-to-end display/edit/DST browser QA remains open.
6. Guest import's explicit timezone confirmation flow has not been browser-tested.
7. Recurring events and future timezone-rule changes are outside the proven one-off event model; no recurring-event semantics are claimed.

## 7. Recommended decisions before Cloud Adapter

1. Keep the current authority rule: browser resolves wall time to an instant once; send ISO-8601 UTC; DB stores `timestamptz`. Never send a naive local timestamp and ask PostgreSQL to infer the intended instant.
2. For spring-forward gaps, detect a round-trip mismatch in the selected zone and block save with a clear message asking the user to choose a valid time.
3. For fall-back overlaps, explicitly choose a product policy: either ask the user to choose the earlier or later occurrence, or document a deterministic choice and display the selected UTC offset. Do not silently let browser and PostgreSQL choose independently.
4. Keep exact PostgreSQL catalog membership as the final database guard. Treat browser identifiers rejected by PostgreSQL as a clear validation error; do not silently rewrite aliases.
5. Add actual browser tests for at least Europe/Berlin and America/New_York DST transitions, plus timezone change after event creation and editing from a different viewer timezone.
6. Do not claim complete catalog parity from the 16-name sample.

## 8. Gate status

| Gate | Status |
|---|---|
| Contract and SQL review | COMPLETE |
| Installed timezone trigger read | COMPLETE |
| Development PostgreSQL representative catalog probe | PASS — 16/16 |
| Exhaustive browser/PostgreSQL catalog parity | OPEN |
| DST gap behavior reference probe | PARTIAL — Node/PostgreSQL samples agree |
| DST overlap behavior reference probe | FINDING — Node/PostgreSQL differ |
| Product policy for gap/overlap | OPEN |
| Actual supported-browser timezone/DST QA | OPEN |
| CDC-12 | OPEN |
| Cloud Adapter | BLOCKED |

## 9. Final outcome

**C28: PARTIAL PASS.** The V1 UTC-instant plus preserved-timezone model is coherent when the browser is the sole wall-time interpreter. The database membership trigger works for the representative timezone sample. However, full catalog parity and explicit DST gap/overlap UX policy are unresolved. C28 does not authorize Cloud Adapter implementation and makes no schema or data changes.
