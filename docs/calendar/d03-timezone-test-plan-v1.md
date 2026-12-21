# SIERRA Calendar — D03 Timezone Test Plan V1

**Status:** PROPOSED; version policy pending Founder approval. **Not executed.**  
**Date:** 2026-12-21 | **Contract:** C34 proposed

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

## 3. Proposed version policy — pending Founder approval

Test latest stable and immediately previous stable major version of each browser at test time, on a currently security-supported OS release. Record exact browser build, OS version/build, device class and date. Mark unavailable combinations NOT TESTED with rationale. Capture browser-emitted timezone exactly. Record ICU/tzdb only if reliably exposed; otherwise record “not exposed,” never infer. Record DB environment, PostgreSQL version, catalog query timestamp and exact membership result. Reverify before enabling each environment and after relevant DB/tzdata upgrades.

This policy is proposed, not an owner decision. TZ-09 cannot pass until approved.

## 4. Evidence schema

For each test: ID; UTC execution time; browser/version/build; OS/device/version; detected zone; event/viewer zones; wall-time input and unique/gap/overlap classification; expected and actual UTC instants; outgoing payload; PostgreSQL read-back and pre/post textual timestamps where relevant; import manifest snapshot/hash and stable Cloud UUID; DB environment/version/catalog result; network request count; UI/console outcome; PASS/FAIL/NOT TESTED; artifact references. Never include secrets or auth headers.

## 5. Browser/runtime test cases

| ID | Scenario | Required evidence |
|---|---|---|
| TZ-01 | Berlin/New York spring gap | Block before request; retain input; explain zone/transition |
| TZ-02 | Berlin/New York fall overlap | Both offsets/instants shown; explicit choice required |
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
