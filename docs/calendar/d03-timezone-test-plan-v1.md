# SIERRA Calendar — D03 Timezone Test Plan V1

**Status:** C38 documentation remediation of C37 review findings, reviewed by C38 review (PASS); C43 Technical Lead clarifications to §5 (direct-database error classification, C42 N-07) and §6 (binding to the C39 forward SQL design, C42 N-08e) pending focused independent review. NOT EXECUTED. Browser/runtime evidence remains outstanding.  
**Date:** 2026-12-21 | **Contract:** `docs/calendar/cloud-data-contract-v1.md` — bind exact current blob in the C38 independent-review record.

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

The Founder-approved policy is to test latest and immediately previous stable major for every D-OWNER-02 pair on a currently security-supported OS, recording exact build and environment evidence. The detailed cutoff and Safari compatibility rules below are Technical Lead implementation rules (D-TECH-07), not additional Founder-approved exceptions.

### Technical implementation rules — D-TECH-07

For every D-OWNER-02 browser/OS pair, test the latest stable major and immediately previous stable major on a currently security-supported OS release. “Latest stable” means the vendor's official stable channel at the UTC cutoff recorded when the Gate B review starts. The cutoff MUST be committed or otherwise immutably timestamped before evidence is assessed and MUST NOT be backdated. Gate B MUST be decided within 7 calendar days after the cutoff. If a new stable major is released after cutoff but before the Gate B decision, the review is invalidated: establish a new cutoff and refresh affected evidence against the new latest stable. If the decision is not made within 7 days, establish a new cutoff and re-check for new releases. If a new stable major is released after Gate B passes but before Cloud Sync is enabled, affected browser evidence MUST be refreshed and revalidated before enablement. Before Cloud Sync enablement, no post-cutoff release is grandfathered; post-enablement handling is outside Gate B V1 scope (see the C38 post-enablement scope boundary). A new stable major is identified by the vendor's official stable-channel release announcement or release notes for that major; its release date for these rules is the date of that official stable-channel announcement (C38 Technical Lead clarification; the cutoff rule is unchanged). Record the cutoff timestamp, vendor channel, exact browser build, OS version/build, device class and test date. Firefox ESR is excluded from “stable major” unless Founder separately adds it. For Safari, record Safari build and paired OS build. If the previous Safari major cannot run on the same currently security-supported OS as the latest major, test it on the corresponding previous OS release only if that OS remains security-supported; otherwise record NOT TESTED and obtain the case-specific D-OWNER-07 Founder exception. Capture the browser-emitted timezone exactly. Record ICU/tzdb only when reliably exposed; otherwise record “not exposed,” never infer. Record database environment, PostgreSQL version, catalog query timestamp and exact membership result.

### NOT TESTED disposition — D-OWNER-07 (Founder-approved, 2026-12-21)

- Every matrix pair MUST PASS on the latest stable major for Gate B. NOT TESTED/unavailable/omitted is not acceptable for latest stable.
- Previous stable major may be NOT TESTED only with a written, case-specific Founder exception: reason, impact, compensating evidence and expiry. Otherwise Gate B remains blocked.
- FAIL cannot be relabelled NOT TESTED; fix and retest, or obtain a separate Founder decision changing the supported matrix.
- TZ-09 evidence must be no older than 30 calendar days at Gate B review and must be rerun after a new stable major release or a material browser/OS timezone implementation change. Target-database catalog/fallback evidence must be refreshed after a PostgreSQL or timezone-data upgrade and before enabling that environment.

### Technical evidence freshness — D-TECH-07/08 (Technical Lead, not Founder-approved)

All browser-executed evidence relied upon for Gate B must be no older than 30 calendar days at Gate B review (D-TECH-08). Freshness anchor (Technical Lead interpretation, C38): The 30-calendar-day freshness window for all browser-executed evidence relied upon for Gate B, including TZ-09 evidence under D-OWNER-07, is measured at the actual Gate B decision timestamp, not at the review cutoff. Evidence that is older than 30 calendar days at the actual decision timestamp MUST be refreshed before Gate B is decided. This is the stricter reading of “at Gate B review” in D-OWNER-07; it does not weaken D-OWNER-07 and is not a new Founder approval. The immutable cutoff and the seven-calendar-day decision window are unchanged. The cutoff/7-day rule above applies in addition to this freshness limit. A new stable major before Gate B decision invalidates the review; a new major after Gate B but before Cloud Sync enablement requires revalidation before enablement. Rerun affected evidence after a material browser/OS timezone implementation change. The Technical Lead records materiality using vendor release notes and/or reproducible changes to Intl/timezone behavior for covered zones; uncertainty is treated as material. Refresh catalog/fallback evidence after PostgreSQL or timezone-data upgrades and before enabling the environment.

### Post-enablement scope boundary — Technical Lead clarification (C38)

Post-enablement revalidation cadence, and the handling or renewal of previous-stable exceptions that expire after Cloud Sync enablement, are outside the scope of Gate B V1. Any post-enablement cadence, disablement, renewal or exception-expiry action requires a separate Founder decision before it is adopted or applied; no such Founder decision exists or is implied as of C38. This scope boundary does not waive, narrow, grandfather or alter D-OWNER-07 for Gate B or pre-enablement readiness: the strict rules for a new stable major released before the Gate B decision, and between Gate B pass and Cloud Sync enablement, remain in full force, and an exception must remain unexpired at Gate B decision and at enablement.


## 4. Evidence schema

For each test: ID; UTC execution time; browser/version/build; OS/device/version; detected zone; event/viewer zones; wall-time input and unique/gap/overlap classification; expected and actual UTC instants; outgoing payload; PostgreSQL read-back and pre/post textual timestamps where relevant; import manifest snapshot/hash and stable Cloud UUID; DB environment/version/catalog result; network request count; UI/console outcome; PASS/FAIL/NOT TESTED; artifact references. Never include secrets or auth headers.

## 5. Browser/runtime test cases

| ID | Scenario | Required evidence |
|---|---|---|
| TZ-01 | Berlin/New York spring gap | Berlin 2026-03-29 02:30 Europe/Berlin and New York 2026-03-08 02:30 America/New_York are nonexistent; Lord Howe 2026-10-04 02:15 Australia/Lord_Howe is in the 30-minute gap. Block before request; retain input; explain zone/transition |
| TZ-02a | Berlin fall overlap — 2026-10-25 02:30 Europe/Berlin | Run twice in separate events: first select earlier +02:00 and verify persisted `2026-10-25T00:30:00Z`; then select later +01:00 and verify persisted `2026-10-25T01:30:00Z`. Neither preselected; Save/Enter blocked until choice. Both runs required. |
| TZ-02b | New York fall overlap — 2026-11-01 01:30 America/New_York | Run twice in separate events: first select earlier -04:00 and verify persisted `2026-11-01T05:30:00Z`; then select later -05:00 and verify persisted `2026-11-01T06:30:00Z`. Neither preselected; Save/Enter blocked until choice. Both runs required. |
| TZ-02c | Lord Howe 30-minute fall overlap — 2026-04-05 01:45 Australia/Lord_Howe | Run twice in separate events: first select earlier +11:00 and verify persisted `2026-04-04T14:45:00Z`; then select later +10:30 and verify persisted `2026-04-04T15:15:00Z`. Neither preselected; Save/Enter blocked until choice. Both runs required. |
| TZ-02d | Existing Berlin event fixture: `timezone=Europe/Berlin`, `starts_at=2026-10-25T01:30:00Z` (second 02:30 occurrence), `ends_at=2026-10-25T02:00:00Z`; open with viewer zone `Asia/Ho_Chi_Minh` and save without time edits | No prompt or re-resolution; unchanged `starts_at`/`ends_at` omitted from UPDATE; PostgreSQL timestamp text remains byte-identical. |
| TZ-02e | Existing Berlin event fixture: `timezone=Europe/Berlin`, `starts_at=2026-10-25T00:30:00Z` (earlier 02:30 occurrence previously chosen, as in TZ-02a), `ends_at=2026-10-25T03:00:00Z` (04:00 +01:00, unambiguous); change start wall time to 2026-10-25 02:45 Europe/Berlin | The changed ambiguous value invalidates the previous occurrence choice; neither occurrence preselected; Save/Enter blocked until a fresh explicit choice; no stale choice carried forward. Run twice from the fixture: select earlier +02:00 and verify persisted `starts_at=2026-10-25T00:45:00Z`; select later +01:00 and verify persisted `starts_at=2026-10-25T01:45:00Z`. Unchanged `ends_at` is omitted from UPDATE. Both runs required. |
| TZ-02f | Berlin fixture on 2026-10-25: start wall time 02:15, end wall time 02:45, zone Europe/Berlin | Resolve start and end independently; each has earlier/later offsets and UTC instants; neither is preselected; Save/Enter blocked until both choices are explicit. Verify all four combinations: start early/end early = 00:15Z/00:45Z (valid); start early/end late = 00:15Z/01:45Z (valid); start late/end late = 01:15Z/01:45Z (valid); start late/end early = 01:15Z/00:45Z (reject because end is not after start; the invalid start/end ordering is rejected before any request and the input and selections are retained). |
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
| TZ-14 | Durable manifest | `confirmed_timezone` persisted before first request and reused on retry; missing/unreadable value blocks retry before any Cloud request |
| TZ-15 | Explicit restart with new zone | Only after Cloud UUID absence proven; existing row not retimed |
| TZ-16 | Per-environment fallback | Catalog-verified list; 22023 triggers picker; no substitution |
| TZ-17 | No-op and viewer refresh | No request/version bump; viewer zone refresh; escaped stored identifier |

### Direct-database error classification (C43 Technical Lead clarification of C42 N-07; contract unchanged)

TZ-05 and TZ-16 describe the client flow. Under contract §4.3 the client rejects an empty identifier before any network request, so the database never sees it on that path. For direct-database or direct-API negative tests (TZ-05, TZ-16 and SQL tests IM-02, §6) under the forward SQL design (C39 Revision 3, §3.3):

| Value sent to the database on INSERT | Expected SQLSTATE | Picker? |
|---|---|---|
| `NULL` | `23502` (NOT NULL) | No |
| `''` (empty) | `23514` (`calendar_events_timezone_length`) | No |
| More than 64 characters | `23514` (`calendar_events_timezone_length`) | No |
| 1–64 characters, not a member of the target `pg_timezone_names` | `22023` / `Unsupported PostgreSQL timezone identifier` | Yes (F-09 / D-OWNER-03) |

- Any test that expects `22023` (TZ-05 "rejected identifier", TZ-16, IM-02a) MUST use a non-member identifier of 1–64 characters. Sending `''` or NULL and expecting `22023` is a test-design error, not a product defect.
- `23502` and `23514` are validation failures. They never open the fallback picker and are never retried as a picker flow. The future Adapter error mapping must treat them that way (design note only; no Adapter work is authorized).
- In a multi-row statement, a constraint error (`23514`/`23502`) on any row is raised before any `22023` from the AFTER guard, so `22023` can be masked in a mixed-defect batch (C39 Revision 3 §3.5). TZ-10/TZ-16 batch tests must not assume `22023` surfaces for a mixed batch; the client validates every row before the request.
- This clarification does not change the canonical contract; C42 found no contract conflict.

## 6. SQL migration tests

IM-01…IM-12 must be mapped to explicit assertions and evidence. At minimum cover INSERT-only membership; invalid INSERT 22023; unchanged-zone UPDATE skips catalog check; byte-exact immutable value; changed value rejected; direct authenticated API rejection; distinct stable immutability SQLSTATE/message; deterministic trigger ordering; rejected write leaves row unchanged; rejected write leaves version unchanged; no-op semantics; ownership/RLS/CAS unchanged. This checklist is not execution evidence.

**Binding to the forward SQL design (C43 Technical Lead clarification of C42 N-08e).** The authoritative IM-01…IM-12 assertions, including every lettered sub-case (for example IM-01a…IM-12f, IM-04g/h, IM-09c/d, IM-10g…i), are defined in `docs/calendar/c39-forward-sql-design-draft-v1.md`, **Revision 3**, §12, which maps each sub-case to the checklist items above. The exact blob of that revision is recorded in `docs/calendar/c43-c39-revision-3-remediation-record-v1.md` and in the C43 review prompt (two files cannot name each other's blob). If the design is revised again, this binding must be updated to the new revision before any IM case is executed. Under that design the distinct, stable immutability error is SQLSTATE `PZ001` with message exactly `Calendar event timezone is immutable` (contract §13.2 makes it final only when the design is independently accepted); invalid INSERT membership remains `22023` / `Unsupported PostgreSQL timezone identifier`. Sub-cases extend IM-01…IM-12 without new top-level IDs, so Gate A "IM-01…12 PASS" (§7) requires every sub-case. IM execution is not authorized by this plan.

## 7. Gate mapping

Gate A requires (1) independent review with no blocking finding of the exact current contract blob, (2) committed and independently reviewed test plan bound to that contract, and (3) separately reviewed forward SQL design, separately authorized Development application, and IM-01…12 PASS evidence. Passing Gate A creates implementation eligibility only; a separate explicit Founder go-ahead is required before Adapter work starts. Gate B requires Gate A plus TZ-01…17, CDC-01…14, the complete browser/version matrix, per-environment catalog/fallback evidence, security/RLS/CAS and regression evidence. A plan is not a test result.


## 8. Founder-approved overlap behavior — D-OWNER-04 (2026-12-21)

For a newly entered or changed ambiguous wall time during a DST overlap, show both valid occurrences with UTC offset and resulting UTC instant; do not preselect either; block Save/Enter until explicit user selection. Persist the resulting UTC instant for the selected occurrence (there is no separate occurrence field). An unchanged existing time retains its original instant and does not prompt or re-resolve. A changed ambiguous value requires a fresh choice. Start and end are resolved independently. Changing the create-editor timezone invalidates the prior selection and requires resolution again.

## 9. Explicit browser/version cell allocation

The owner-approved matrix contains seven browser/OS pairs. Each pair has two version cells (latest stable and immediately previous stable), for fourteen version/OS cells. The following allocation is normative:

| Browser | OS | Reference cell for family | Required cases per version cell |
|---|---|---|---|
| Chrome | Windows | Chrome-Windows | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) plus family reference set (TZ-10, TZ-11, TZ-13, TZ-14, TZ-15) |
| Chrome | macOS | — | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) |
| Edge | Windows | Edge-Windows | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) plus family reference set (TZ-10, TZ-11, TZ-13, TZ-14, TZ-15) |
| Firefox | Windows | Firefox-Windows | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) plus family reference set (TZ-10, TZ-11, TZ-13, TZ-14, TZ-15) |
| Firefox | macOS | — | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) |
| Safari | macOS | Safari-macOS | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) plus family reference set (TZ-10, TZ-11, TZ-13, TZ-14, TZ-15) |
| Safari | iOS | — | Core set on both versions; latest only: OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) |

TZ-12 is in the core set on all fourteen cells and is not part of the family reference set. The table and the normative prose below state the same allocation.

**Core set on all 14 version/OS cells:** TZ-01, TZ-02a…f, TZ-03, TZ-04, TZ-06, TZ-07, TZ-08 and TZ-12. TZ-09 is the version/matrix evidence record for every cell and is not a substitute for the scenario cases.

**OS-dependent set on every latest-stable OS pair (all seven pairs):** TZ-05, TZ-08, TZ-16 and TZ-17. TZ-08 is already in the core set; the overlap is intentional and harmless (on a latest-stable cell TZ-08 is one required case), and its exact detected identifier and catalog result MUST be captured per OS pair. This explicitly covers rejected detected IDs/fallback behavior and visibility/focus refresh on iOS versus macOS.

**Family reference-cell set on latest stable only:** TZ-10, TZ-11, TZ-13, TZ-14 and TZ-15 on exactly these named reference cells: Chrome/Windows; Edge/Windows; Firefox/Windows; Safari/macOS. The evidence ledger MUST name the reference cell and include the exact browser/OS builds. The reference cell cannot be changed after collection begins without a documented Technical Lead rationale and a re-run of the affected family set.

A previous-stable cell is PASS only if every core case listed above passes. A latest-stable cell is PASS only if every core case and every OS-dependent case applicable to that pair passes. The four named family reference cells additionally require the family reference-cell set. Missing required cases are NOT TESTED, not PASS. Any FAIL in any required latest- or previous-stable cell blocks Gate B. A previous-stable NOT TESTED exception does not waive a FAIL.

## 10. Gate B matrix disposition

The browser/OS matrix is the owner-approved D-OWNER-02 matrix, not a subset selected by the test operator. Apply the exact 14-cell allocation in §9. Latest-stable and previous-stable required-case dispositions are defined there. Previous-stable NOT TESTED is permitted only with the documented case-specific Founder exception under D-OWNER-07; record the exception ID in `docs/calendar/d03-owner-and-technical-decisions-v1.md` (or the separately versioned exception ledger linked from it) and in the evidence ledger. Any FAIL in any required cell (latest or previous stable) blocks Gate B. FAIL cannot be relabelled NOT TESTED. A missing required case is NOT TESTED. Gate B cannot be declared while any latest-stable cell has a required case NOT TESTED/FAIL, or any previous-stable required case is FAIL or lacks an applicable Founder exception.

### Founder exception record and expiry

A previous-stable NOT TESTED exception MUST be recorded as a uniquely identified entry in `docs/calendar/d03-owner-and-technical-decisions-v1.md` (or a separately versioned exception ledger linked from that decision record). It MUST state browser/OS/version cell, omitted test IDs, reason, impact, compensating evidence, approving Founder, approval date, expiry date/time and the evidence-ledger reference. The evidence ledger MUST reference the exception ID. The exception must remain unexpired at Gate B decision and Cloud Sync enablement. If it expires before enablement, Gate B authorization is stale: obtain a renewed Founder exception or complete the omitted tests and repeat the Gate B review. Expiry after Cloud Sync enablement is outside Gate B V1 scope and requires a separate Founder decision (§3, post-enablement scope boundary). The exception applies only to NOT TESTED; it cannot waive FAIL. Removing a browser/OS pair or dropping a previous-stable version from D-OWNER-02/D-OWNER-06 is a supported-matrix/version-policy change and requires a separate explicit Founder decision; an exception does not itself remove that cell from the matrix.
