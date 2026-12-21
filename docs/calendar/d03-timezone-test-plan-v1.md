# SIERRA Calendar — D03 Timezone Test Plan V1

**Status:** C36 proposed test-plan clarification; NOT EXECUTED. Independent review pending; browser/runtime evidence remains outstanding.  
**Date:** 2026-12-21 | **Contract:** `docs/calendar/cloud-data-contract-v1.md` (C35 amendment)

## 1. Locations and zones

| Location/case | Event zone candidates | Viewer zones | Purpose |
|---|---|---|---|
| Ho Chi Minh City, Viet Nam | `Asia/Saigon`, `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh`, `Europe/Berlin` | Capture actual browser identifier and catalog compatibility |
| Berlin, Germany | `Europe/Berlin` | `Europe/Berlin`, `Asia/Ho_Chi_Minh` | Cross-zone edit, DST gap/overlap |
| New York, US Eastern | `America/New_York` | `America/New_York`, `Asia/Ho_Chi_Minh` | US DST and viewer/event separation |
| Lord Howe Island | `Australia/Lord_Howe` | `UTC`, `Australia/Lord_Howe` | 30-minute DST transition |
| UTC control | `UTC` | `UTC`, `Asia/Ho_Chi_Minh` | Stable control |

Candidates are not asserted as accepted by any DB. Capture exact `Intl.DateTimeFormat().resolvedOptions().timeZone` output on every browser/OS pair. Run read-only catalog checks for both Vietnam identifiers where applicable.

## 2. Owner-approved browser/OS matrix

| Browser | OS |
|---|---|
| Chrome | Windows, macOS |
| Edge | Windows |
| Firefox | Windows, macOS |
| Safari | macOS, iOS |

This is target coverage, not passed evidence.

## 3. Founder-approved version policy — D-OWNER-06 (2026-12-21)

For every D-OWNER-02 browser/OS pair, test the latest stable major and immediately previous stable major on a currently security-supported OS release. “Latest stable” means the vendor's official stable channel as of the recorded Gate B review cutoff (UTC), not the test date. Record the cutoff timestamp, vendor channel, exact browser build, OS version/build, device class and test date. A major released after the cutoff does not invalidate that Gate B review; a major released before the cutoff must be represented in the evidence. Firefox ESR is excluded from “stable major” unless Founder separately adds it. For Safari, record Safari build and paired OS build. If the previous Safari major cannot run on the same currently security-supported OS as the latest major, test it on the corresponding previous OS release only if that OS remains security-supported; otherwise record NOT TESTED and obtain the case-specific D-OWNER-07 Founder exception. Capture the browser-emitted timezone exactly. Record ICU/tzdb only when reliably exposed; otherwise record “not exposed,” never infer. Record database environment, PostgreSQL version, catalog query timestamp and exact membership result.

### NOT TESTED and freshness — D-OWNER-07 (2026-12-21)

- Every matrix pair MUST PASS on the latest stable major for Gate B. NOT TESTED/unavailable/omitted is not acceptable for latest stable.
- Previous stable major may be NOT TESTED only with a written, case-specific Founder exception: reason, impact, compensating evidence and expiry. Otherwise Gate B remains blocked.
- FAIL cannot be relabelled NOT TESTED; fix and retest, or obtain a separate Founder decision changing the supported matrix.
- All browser-executed evidence relied upon for Gate B (including TZ-01…TZ-08 and TZ-10…TZ-17) must be no older than 30 calendar days at Gate B review. Rerun affected evidence after a new stable major released before the Gate B cutoff or a material browser/OS timezone implementation change. The Technical Lead records materiality using vendor release notes and/or reproducible changes to Intl/timezone behavior for covered zones; uncertainty is treated as material. Refresh catalog/fallback evidence after PostgreSQL or timezone-data upgrades and before enabling the environment.

## 4. Evidence schema

For each test: ID; UTC execution time; browser/version/build; OS/device/version; detected zone; event/viewer zones; wall-time input and unique/gap/overlap classification; expected and actual UTC instants; outgoing payload; PostgreSQL read-back and pre/post textual timestamps where relevant; import manifest snapshot/hash and stable Cloud UUID; DB environment/version/catalog result; network request count; UI/console outcome; PASS/FAIL/NOT TESTED; artifact references. Never include secrets or auth headers.

## 5. Browser/runtime test cases

| ID | Scenario | Required evidence |
|---|---|---|
| TZ-01 | Berlin/New York spring gap | Block before request; retain input; explain zone/transition |
| TZ-02a | Berlin fall overlap — 2026-10-25 02:30 Europe/Berlin | Show +02:00 → 2026-10-25T00:30:00Z and +01:00 → 2026-10-25T01:30:00Z; neither preselected; Save/Enter blocked until choice; persisted instant equals either selected option |
| TZ-02b | New York fall overlap — 2026-11-01 01:30 America/New_York | Show -04:00 → 2026-11-01T05:30:00Z and -05:00 → 2026-11-01T06:30:00Z; neither preselected; Save/Enter blocked until choice; persisted instant equals either selected option |
| TZ-02c | Lord Howe 30-minute fall overlap — 2026-04-05 01:45 Australia/Lord_Howe | Show +11:00 → 2026-04-04T14:45:00Z and +10:30 → 2026-04-04T15:15:00Z; neither preselected; Save/Enter blocked until choice; persisted instant equals either selected option |
| TZ-02d | Existing event stored at second overlap occurrence, opened and saved without time edits | No prompt or re-resolution; starts_at/ends_at omitted where unchanged; PostgreSQL timestamp text remains byte-identical |
| TZ-02e | Change ambiguous wall time after making a prior occurrence choice | Prior choice is invalidated; fresh explicit choice required; no stale choice carried forward |
| TZ-02f | Independent start/end overlap resolution | Start and end each require their own explicit choice when ambiguous; changing one does not select the other; ordering validated after combining chosen and preserved instants |
| TZ-03 | Unrelated edit with DB seconds/microseconds | Both timestamp fields omitted; exact PostgreSQL text unchanged |
| TZ-04 | Viewer zone differs from event zone | Editor uses event zone; unchanged instant preserved |
| TZ-05 | Empty/unknown/rejected identifier; INSERT 22023 | Stop, explain, no substitution, picker appears |
| TZ-06 | Cloud timestamp wire format and Guest offset | Cloud sends Z only; Guest offset normalizes same instant; naive rejected |
| TZ-07 | Grid/list/detail/editor | Viewer zone for placement; event zone for editor/detail |
| TZ-08 | Browser-emitted Vietnam IDs | Capture each browser output; read-only exact DB catalog membership |
| TZ-09 | Browser/OS support matrix | All supported versions under approved version policy |
| TZ-10 | Guest import | UTC instants unchanged; confirmed zone does not re-resolve them |
| TZ-11 | Unsupported stored zone | Snapshot continues; viewer-zone placement; escaped ID; non-time edits only |
| TZ-12 | Create-editor zone switch | Prior resolution/overlap choice discarded; resolve under new zone |
| TZ-13 | Guest timestamp validation | Stable rejection reasons; offset maps to identical Z instant |
| TZ-14 | Durable manifest | confirmed_timezone persisted before request and reused on retry |
| TZ-15 | Explicit restart with new zone | Only after Cloud UUID absence proven; existing row not retimed |
| TZ-16 | Per-environment fallback | Catalog-verified list; 22023 triggers picker; no substitution |
| TZ-17 | No-op and viewer refresh | No request/version bump; viewer zone refresh; escaped stored identifier |

## 6. SQL migration tests

IM-01…IM-12 must be mapped to explicit assertions and evidence. At minimum cover INSERT-only membership; invalid INSERT 22023; unchanged-zone UPDATE skips catalog check; byte-exact immutable value; changed value rejected; direct authenticated API rejection; distinct stable immutability SQLSTATE/message; deterministic trigger ordering; rejected write leaves row unchanged; rejected write leaves version unchanged; no-op semantics; ownership/RLS/CAS unchanged. This checklist is not execution evidence.

## 7. Gate mapping

Gate A requires committed and independently reviewed plan plus separately reviewed/applied Development forward migration and IM-01…12 evidence. Gate B requires TZ-01…17, CDC-01…14, browser matrix, per-environment catalog/fallback evidence, security/RLS/CAS and regression evidence. A plan is not a test result.


## 8. Founder-approved overlap behavior — D-OWNER-04 (2026-12-21)

For a newly entered or changed ambiguous wall time during a DST overlap, show both valid occurrences with UTC offset and resulting UTC instant; do not preselect either; block Save/Enter until explicit user selection. Persist the resulting UTC instant for the selected occurrence (there is no separate occurrence field). An unchanged existing time retains its original instant and does not prompt or re-resolve. A changed ambiguous value requires a fresh choice. Start and end are resolved independently. Changing the create-editor timezone invalidates the prior selection and requires resolution again.

## 9. Gate B matrix disposition

The browser/OS matrix is the owner-approved D-OWNER-02 matrix, not a subset selected by the test operator. Every cell MUST PASS the core set TZ-01, TZ-02a…f, TZ-03, TZ-04, TZ-06, TZ-07, TZ-08 and TZ-12 on latest stable for Gate B. TZ-05 and TZ-10…TZ-17 MUST be run on at least one designated reference cell per browser family; OS-dependent behavior must also be tested on every applicable OS pair. The evidence ledger MUST enumerate the test IDs run in each cell. All browser-executed evidence relied upon for Gate B must be no older than 30 calendar days at Gate B review. Latest-stable PASS is mandatory for every pair. Previous-stable NOT TESTED requires the documented D-OWNER-07 exception. A missing cell is not an implicit waiver. Gate B cannot be declared while a required latest-stable cell is NOT TESTED or FAIL.
