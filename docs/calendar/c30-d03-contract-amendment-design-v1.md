# C30 — D03 Contract Amendment Design

**Status:** DESIGN COMPLETE — PROPOSED; OWNER DECISION AND INDEPENDENT RE-REVIEW REQUIRED  
**Date:** 2026-12-20  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** Design-only amendment package for `cloud-data-contract-v1.md`, based on C28 and the uploaded C29 independent review.  
**Change boundary:** This report is a new design artifact. It does not edit the canonical contract, SQL, application code, database, project settings, or any Production resource.

## 1. Executive decision

C30 accepts C29's **FAIL** verdict for D03 contract readiness at contract blob `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e`.

The underlying V1 model remains appropriate for one-off events:

- `starts_at` and `ends_at` are authoritative UTC instants.
- `timezone` records the event's original timezone identifier.
- The viewer's timezone is presentation context, not the authority for interpreting an existing event's editor fields.

C29 identified contract and current Guest-editor defects that must be prevented before a Cloud Adapter is implemented: cross-zone edit drift, fall-back overlap drift on unrelated edits, seconds/milliseconds truncation, undefined gap/overlap behavior, and uncertain browser/PostgreSQL timezone-identifier compatibility.

**C30 outcome:** a proposed amendment package is ready for owner review. It is not an approval, implementation, or D03 closure. The canonical contract remains unchanged.

## 2. Source baseline and evidence boundary

| Source | Required blob / evidence | Use in C30 |
|---|---|---|
| `docs/calendar/cloud-data-contract-v1.md` | `99a0c6b5ef51a70f1856bc00e6641d8fc0b8d57e` | Canonical text to amend; fetched from the named branch and matched |
| `docs/calendar/c28-d03-timezone-semantics-review-v1.md` | `3c8fc029cdae5c7904876400f62faf3c12870283` | Earlier model and Development evidence; fetched and matched |
| `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` | `d1a8d9a26627675823d914ce098aeb44fe883258` | C28/C29 reviewed database enforcement context |
| C29 uploaded independent report | Report content supplied in this conversation; C29 verified the three source blobs | Independent findings and proposed text |
| C29 patch | Uploaded `.patch`; adds only the C29 report according to the report review | No canonical source change |

**Important evidence limits:**
- C29's Node 22.23.5 / ICU 78.3 and local PostgreSQL 16.15 probes are independent reference-runtime evidence, not browser evidence and not Development PostgreSQL 17.12 evidence.
- C28's Development PostgreSQL 17.12 catalog sample (1,196 names; 16/16 representative identifiers accepted) is C28 evidence. It does not prove that Development accepts `Asia/Saigon` or every identifier emitted by supported browsers.
- No new database query, browser test, SQL execution, or runtime probe was performed in C30.
- The C29 report itself was supplied as an uploaded file; its presence as a committed repository file was not established by the branch fetch.

## 3. Amendment principles

The revised contract should make these distinctions normative:

1. **Instant authority:** the stored UTC instant is authoritative for when the event occurs.
2. **Event zone:** the stored `timezone` determines the wall-time representation and interpretation in the event editor.
3. **Viewer zone:** the current device/browser timezone is used for calendar-grid/list placement and optional viewer-local context only.
4. **One interpretation:** each changed wall-time field is resolved once in the event zone; the database receives an explicit UTC instant, never a naive wall-time value to reinterpret.
5. **No-op preservation:** unchanged time fields are not re-resolved, reformatted, or truncated during unrelated edits.
6. **Explicit DST handling:** nonexistent local times are rejected; ambiguous local times require a deliberate occurrence choice for new/changed input.
7. **Timezone identity:** aliases may be retained verbatim, but exact string equality is not a reliable test of geographic timezone equivalence.
8. **Known limitation:** the model preserves the instant, not an immutable future wall-clock reading if timezone rules change after the event is saved.

## 4. Proposed contract amendments

The following is a design proposal for the owner and independent reviewer. It is not yet inserted into the canonical contract.

### 4.1 §2.1 — `timezone` field rule

Replace the current rule with:

> Required. Set once when the event is created from the validated event-zone value. In V1, the event zone MUST NOT be changed by an update. Store the accepted identifier verbatim; aliases are not silently canonicalized. Maximum length: 64 characters. The event zone is used to display and interpret the event editor's wall-time fields; it is not the authority for the event instant.

**Design note:** This makes immutability an application-contract requirement. The current database trigger validates timezone membership on every INSERT/UPDATE but does not itself prove that the timezone value is immutable. If immutability must also be enforced against direct authenticated API writes, a separate SQL design/review is required before Cloud Adapter authorization. C30 does not alter the trigger.

### 4.2 §3 — DTO mapping for event instants and timezone

Replace the `startsAt`, `endsAt`, and `timezone` mapping rules with:

- `startsAt → starts_at`: resolve a changed wall-time value in the event zone under §4; serialize the resulting instant as an ISO-8601 UTC string with a `Z` suffix. If unchanged, preserve the exact stored value or omit the field from the update.
- `endsAt → ends_at`: same rule as `startsAt`.
- `timezone`: on create, capture the editor's event zone from `Intl.DateTimeFormat().resolvedOptions().timeZone`, unless the user explicitly selects a supported zone. Validate before write and retain the exact accepted string. On update, do not change or resubmit a different timezone value in V1.

Do not parse naive date-time strings as instants. The adapter MUST NOT rely on `new Date("YYYY-MM-DDTHH:mm")`, host-local getters/setters, or PostgreSQL `AT TIME ZONE` to independently infer an instant from the same wall-time input.

### 4.3 §4 — Replace the current timezone bullets with the following normative structure

#### 4.1 Terms and authority

> The **instant** represented by `starts_at` and `ends_at` is authoritative. The **event zone** is the stored `timezone` identifier. The **viewer zone** is the current display environment's timezone. The event zone governs event-editor wall-time display and interpretation. The viewer zone governs calendar-grid/list placement and viewer-local supplementary display. These concepts MUST NOT be conflated.

#### 4.2 Wall-time resolution and precision

> For a new event, the event zone is captured when the create editor opens. For an existing event, the event zone is the stored `timezone`. The editor MUST display and interpret its wall-time fields in the event zone, regardless of the viewer zone.
>
> The adapter MUST use zone-explicit resolution logic for every changed wall-time field and classify the input as **unique**, **nonexistent**, or **ambiguous** in the event zone. It MUST NOT use implicit host-local parsing or conversion.
>
> V1 editor input precision is one minute. A field that the user did not change MUST NOT be resolved again. Its stored instant MUST be preserved exactly, including seconds and fractional seconds, or the field MUST be omitted from the update. An unrelated title, description, category, or color edit MUST NOT change either event instant.
>
> The client MUST send only an explicit UTC instant (`Z`-suffixed ISO-8601) or an ISO-8601 value with an explicit numeric offset. The database/API path MUST NOT infer an instant from a naive local timestamp.

**Implementation boundary:** the contract specifies behavior, not a mandated resolver algorithm. C29's candidate-offset prototype is reference evidence only; it is not project code and has not been independently reviewed as production-ready. Resolver implementation requires its own tests and review.

#### 4.2.1 Nonexistent local time (DST gap)

> A wall time that does not exist in the event zone MUST be rejected before any network request. The UI MUST retain the user's input and explain the skipped interval and event-zone identifier. Silent normalization to another wall time is forbidden.

#### 4.2.2 Ambiguous local time (DST overlap)

> For new or changed wall-time input that maps to two instants, the UI MUST present both occurrences with their UTC offsets and require an explicit user choice before save. No occurrence is preselected for new ambiguous input.
>
> When editing an existing event whose stored instant identifies one of the two occurrences, the editor MUST preserve and display that occurrence. If the user does not change the time field, the original instant is retained without re-resolution. If the user changes the wall time to another ambiguous value, an explicit occurrence choice is required.
>
> The chosen offset MUST be visible in event detail or equivalent event-time disclosure.

This avoids an important ambiguity in a simplistic “always preselect stored occurrence” rule: the stored occurrence identifies the existing wall time, but cannot choose an occurrence for a different wall time entered by the user.

#### 4.2.3 Start/end ordering

> After resolving changed fields and combining them with preserved unchanged instants, the client MUST verify that `ends_at > starts_at`. If not, it MUST block the request and explain the ordering error.

#### 4.3 Event-zone capture and identifier validation

> At creation, the default event zone is the value returned by `Intl.DateTimeFormat().resolvedOptions().timeZone`. The adapter MUST reject an empty value, `undefined`, or `Etc/Unknown` before network activity. A user may explicitly choose another supported geographic/region timezone where the product provides that choice.
>
> The exact identifier sent by the client MUST be retained verbatim if accepted. V1 accepts aliases when the target PostgreSQL catalog accepts them; it does not claim canonical-only IANA validation. The database's exact `pg_timezone_names` membership check remains the final write guard. If PostgreSQL rejects an identifier (SQLSTATE `22023`), the client MUST stop, retain the form, and show a clear validation error. It MUST NOT silently substitute another alias or `UTC`.
>
> A curated picker MUST NOT offer server-dependent pseudo-zones such as `localtime`, `posixrules`, `Factory`, bare abbreviations such as `EST`/`CET`, or POSIX rule strings such as `EST5EDT`. The picker data source and refresh/version policy must be documented before implementation; C30 does not assume that a static list is automatically synchronized with the Development database catalog.
>
> Zone equivalence MUST NOT be inferred from raw string equality. Offset equality at one instant is also insufficient to establish that two identifiers represent the same timezone rules.

**Important refinement to C29:** its suggestion to compare resolved canonical IDs or offsets needs care. Canonical identifiers can vary with runtime/tzdb version, and matching offsets at one instant does not establish equivalent future or historical rules. The V1 contract should avoid requiring general zone-equivalence detection. Where the product needs to compare identity, it should preserve the chosen identifier and treat the user-selected event zone as authoritative rather than silently equating strings.

#### 4.4 Display

> Calendar grids and lists place events by instant in the viewer zone. Event detail and the editor identify the event zone and show the event-zone wall time. Where useful, the UI MAY also show the corresponding viewer-zone time. During an overlap, the offset or occurrence label MUST disambiguate the event time.

C29's proposal to show viewer-zone time only when offsets differ should not be normative: two zones can have the same offset at one instant but different rules, and the viewer may still benefit from an explicit zone label. The product may choose a compact display policy, but must not hide which zone the editor uses.

#### 4.5 Editing and timezone changes

> The event zone is immutable in V1. Editing from another viewer zone MUST keep the stored event zone and interpret changed editor wall-time values in that event zone. A timezone-change action is out of scope for V1. Any later timezone-change feature must explicitly define whether it preserves the instant or preserves the wall time; it MUST NOT leave that choice implicit.

#### 4.6 Timezone database rule changes

> V1 stores resolved instants and the event-zone identifier, not the original wall-time tuple as a second source of truth. If the rules associated with the event zone change after save, the stored instant remains authoritative and its displayed wall time may change under the updated rules. V1 does not guarantee preservation of a wall-clock reading across future timezone-rule changes and does not claim browser/server timezone-database parity.

### 4.4 §4 — Guest import clarification

Add:

> Legacy Guest records already contain UTC ISO instants. Import MUST NOT re-resolve or rewrite those instants. The timezone confirmed by the user is stored only as the event zone associated with the imported event. The UI MUST explain that this confirmation cannot recover the unknown timezone originally used when the Guest event was created.

This avoids implying that the confirmed import zone reconstructs historical intent that was never stored.

### 4.5 §6 — Database timezone validation description

Replace the current timezone bullet with:

> The database validates `timezone` by exact, case-sensitive membership in the target `pg_catalog.pg_timezone_names` as a final guard. The catalog depends on the PostgreSQL build and may include aliases, abbreviations, and special entries. The client MUST apply the narrower V1 input policy in §4.3. A rejected identifier blocks the write with a clear validation error; the client MUST NOT retry with a substituted identifier. This membership check does not validate the correctness of the UTC instant derived by the client.

### 4.6 §11 — CDC-12 replacement and new timezone gates

Replace CDC-12 with:

> **CDC-12:** Timezone display and editing preserve the stored instant and correctly interpret changed wall-time input in the event zone, under the timezone rules available to the client at the time of the operation, across supported viewer zones and DST transitions. All TZ-01 through TZ-10 gates pass. This does not promise preservation of wall-clock time after future timezone-rule changes.

Add these gates:

| ID | Condition | Required evidence |
|---|---|---|
| TZ-01 | Nonexistent gap input is blocked before network activity; input is retained and message identifies zone/transition | Browser test and network log |
| TZ-02 | Ambiguous input requires explicit earlier/later occurrence choice; both exact instants and offsets are shown | Browser test and persisted-value read-back |
| TZ-03 | Unchanged time fields survive unrelated edits exactly, including seconds/fractional seconds | Browser test and database read-back |
| TZ-04 | Cross-zone edit displays/parses in event zone and preserves event timezone | Browser test with viewer/OS zone different from event zone |
| TZ-05 | Empty/unknown/rejected identifiers block without substitution; SQLSTATE 22023 maps to a clear error | Browser test and Development negative test |
| TZ-06 | Network/API sends explicit UTC or offset-bearing instants; no naive timestamp interpretation exists in the write path | Static review and network evidence |
| TZ-07 | Grid/list placement uses viewer zone; editor/detail identify event zone and disambiguate overlaps | Browser test |
| TZ-08 | Development accepts the identifiers actually emitted by supported browsers for target user locations, including the Vietnam result observed by the supported browser | Read-only Development catalog query plus browser capture |
| TZ-09 | Supported browser/OS matrix passes the agreed timezone test cases with browser/version/tzdb evidence recorded | Browser evidence per supported version |
| TZ-10 | Guest import confirms a zone without changing legacy UTC instants | Browser test and before/after instant comparison |

**Gate dependency:** TZ-08 requires owner-approved read-only access to the Development project and browser-captured identifiers. TZ-09/TZ-10 require real-browser evidence. None is satisfied by the C29 Node/local-PG probes.

## 5. C30 challenge log — C29 recommendations accepted, refined, or deferred

| C29 item | C30 disposition | Reason |
|---|---|---|
| F-01 cross-zone edit contradiction | ACCEPT | Contract must define event zone as both display and parsing authority in editor |
| F-02 overlap drift on unrelated edit | ACCEPT | Unchanged fields must not be re-resolved |
| R-F seconds/fractional precision loss | ACCEPT | Preserve exact stored instant for unchanged fields |
| Gap policy: reject before request | ACCEPT | Prevent silent normalization |
| Overlap policy: explicit occurrence choice | ACCEPT | Avoid implicit earlier/later choice for changed ambiguous input |
| Stored occurrence preselected on edit | REFINE | Preserve it only when the existing time is unchanged; changed ambiguous input requires a new explicit choice |
| UTC ISO with Z / explicit offset only | ACCEPT | Prevent PostgreSQL session timezone from reinterpreting naive values |
| Event zone immutable in V1 | ACCEPT AS CONTRACT POLICY | DB enforcement is a separate question; if required, needs SQL review |
| Store browser identifier verbatim; aliases accepted | ACCEPT WITH COMPATIBILITY GATE | Development must accept identifiers emitted by supported browsers |
| Compare zones by canonical ID or offsets | REFINE / DO NOT MAKE NORMATIVE | Canonicalization can vary; offset equality is not timezone identity |
| Picker only contains server-accepted zones | DEFER IMPLEMENTATION DETAIL | Must define source and freshness of list; static list may drift |
| Block rejected identifier; no silent substitution | ACCEPT | Fail closed and preserve user intent |
| Hide viewer-zone time when offsets match | OPTIONAL UI POLICY | Do not make this a semantic requirement; always identify event zone |
| TZ rule changes limitation | ACCEPT | Clarifies that instant, not future wall-time, is preserved |
| Candidate-offset resolver prototype | REFERENCE ONLY | Not project code; not approved implementation |

## 6. Acceptance test coverage

The C29 T-01…T-14 matrix should be retained as the starting test inventory, with these clarifications:

- T-03 / T-06 / T-07 test gap and overlap behavior in more than one DST regime, including Lord Howe's 30-minute transition.
- T-08 tests an event-zone editor opened from a different viewer/OS zone; unchanged save must be a no-op.
- T-09 and T-14 prove exact preservation of an overlap instant and non-zero seconds/fractional seconds during unrelated edits.
- T-10 proves end-before-start is blocked before network activity.
- T-11/T-12 prove actual browser-emitted timezone identifiers are either accepted by Development or rejected with a clear non-substituting recovery path.
- T-13 distinguishes viewer-zone calendar placement from event-zone detail/editor display.
- Guest import test proves timezone confirmation labels the legacy event but does not alter its UTC instant.

For every browser test, record browser name/version, OS, configured OS timezone, `resolvedOptions().timeZone`, test input, expected classification, actual result, network activity, and persisted UTC instant where applicable. Do not infer browser results from Node.

## 7. Risks and decisions still requiring owner input

| ID | Decision / risk | C30 position |
|---|---|---|
| D-OWNER-01 | Is event-zone immutability required only at adapter/contract layer, or must SQL reject direct authenticated API changes too? | Contract policy proposed; SQL enforcement not designed or authorized |
| D-OWNER-02 | Which browser/OS combinations are officially supported for V1? | Must be named before TZ-09 can pass |
| D-OWNER-03 | Should V1 provide a timezone picker fallback when the detected browser identifier is rejected? | Recommended, but picker source/freshness must be decided |
| D-OWNER-04 | Is explicit overlap choice acceptable UX for rare DST overlap input? | Recommended; no silent default |
| R-01 | Development may reject `Asia/Saigon` or other browser-emitted aliases | Open until TZ-08 |
| R-02 | Browser timezone databases can differ by version | Record evidence; no parity claim |
| R-03 | Timezone rules can change after an event is saved | Accepted V1 limitation |
| R-04 | Existing Guest editor uses host-local parsing and recomputes values on save | C29 source finding; Cloud implementation must not copy this behavior |

## 8. Gate matrix after C30

| Gate | Status | Basis |
|---|---|---|
| C28 source review | COMPLETE | C28 report and source baseline |
| C29 independent review | COMPLETE — FAIL | Uploaded C29 report |
| C30 amendment design | COMPLETE — PROPOSED | This report |
| Owner approval of amendment package | OPEN | Not requested/received in C30 |
| Canonical contract amendment | NOT STARTED | Deliberately not edited |
| Focused independent re-review | OPEN | Must follow owner-approved amendment |
| Development alias compatibility TZ-08 | OPEN | No new Development query |
| Browser matrix TZ-09 | OPEN | No browser tests run |
| Guest import TZ-10 | OPEN | No browser test run |
| D03 closure | OPEN | Required gates remain |
| Cloud Adapter | BLOCKED | No implementation authorization |

## 9. Actions not performed

- No edits to `cloud-data-contract-v1.md`, SQL migrations, JavaScript, or application files.
- No database connection, SQL query, migration, DML, or test-row creation.
- No Production access or changes.
- No changes to `main`, no PR, merge, deployment, or Cloud Adapter implementation.
- No browser tests or new timezone-runtime probes.
- No claim of D03 PASS or PASS WITH CONDITIONS.

## 10. Recommended next step

Owner reviews and decides the proposed normative policy, especially D-OWNER-01 (where immutability must be enforced) and D-OWNER-02 (supported browser/OS matrix). After approval, prepare a narrowly scoped canonical contract revision on this branch, preserving the current contract blob for traceability, then request a focused independent review of the exact revised blob. Do not begin Cloud Adapter implementation until the agreed pre-implementation gates are met.

**C30 final status: DESIGN COMPLETE — PROPOSED. D03 remains FAIL / OPEN pending owner decision, contract revision, focused re-review, and runtime evidence.**
