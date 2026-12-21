# SIERRA Calendar — D03 Owner and Technical Decision Record

**Date:** 2026-12-21 | **Branch:** `feature/sierra-calendar-cloud-v1`

## Founder-approved

### D-OWNER-03 — F-09 Timezone Fallback Picker
**APPROVED BY FOUNDER — 2026-12-21.** If the browser-detected timezone is rejected by the target database, require a mandatory fallback picker. Verify exact choices against each target environment's current catalog before enabling that environment. No silent substitution; block if no verified option exists; store chosen identifier verbatim. Policy approval is not runtime evidence.

## Technical Lead decisions under delegated engineering judgment

These are not represented as Founder approvals.

### D-TECH-04 — Gate split
Gate A (Implementation Eligibility): independent review, with no blocking finding, of the contract blob current when Gate A is assessed; committed and independently reviewed D03 test plan bound to that contract; forward SQL design independently reviewed, applied to approved Development only after separate authorization, and IM-01…IM-12 passed with evidence. Gate A makes scoped Adapter implementation eligible to begin, but does not authorize work to begin. Separate explicit Founder go-ahead is required before Adapter implementation starts.
Gate B (Enable/Merge/Release): Gate A plus TZ-01…TZ-17, CDC-01…CDC-14, browser matrix, per-environment catalog/fallback evidence, security/RLS/CAS and browser regression. Merge, deploy, Production and Cloud Sync require separate explicit authorization.

### D-TECH-05 — Explicit Guest import restart with new timezone
After 22023, stop import. A user may explicitly restart with a new zone only after proving no Cloud row exists for the stable Cloud UUID. For ambiguous entries, query and prove absence. Existing Cloud rows cannot be retimed by retry. Persist and audit the new manifest zone before another request. Ordinary retry reuses the persisted zone.

### D-TECH-06 — Unsupported stored zone
Keep event in snapshot and place by instant in viewer zone; display stored identifier as escaped text. Permit title/description/category/color edits only; starts_at, ends_at and timezone read-only and timestamps omitted from UPDATE. Delete may remain available under ownership/CAS. One unsupported row cannot invalidate the snapshot.

## Authority boundary
The initial authority statement above is superseded by the Founder ratifications and authority update below. D-TECH-04…06 remain Technical Lead decisions under delegation, with D-TECH-04 ratified by D-OWNER-05. None authorizes SQL execution, DB changes, Adapter implementation, merge, Production, release or runtime PASS.


---

## Founder ratifications and D03 policy decisions — 2026-12-21

### D-OWNER-05 — Ratification of D-TECH-04 (two-stage gate authority)
**RATIFIED BY FOUNDER — 2026-12-21.** The Gate A / Gate B split in D-TECH-04 is approved as the project governance model. Passing Gate A makes scoped Cloud Adapter implementation **eligible to start**, but does not itself authorize work to begin. A separate explicit Founder go-ahead is required before Adapter implementation starts. Gate A never enables Cloud Sync, merge, deployment, Production access or release. Gate B and the existing separate authorization requirements remain mandatory. This resolves the apparent conflict between “eligible” and “authorized”: Gate A establishes eligibility; Founder authorization starts the work.

### D-OWNER-06 — Browser version support policy
**APPROVED BY FOUNDER — 2026-12-21.** For every D-OWNER-02 browser/OS pair, test the latest stable major and the immediately previous stable major on a currently security-supported OS release. Record exact browser build, OS version/build, device class and test date. Record browser-emitted timezone exactly. Record ICU/tzdb only when reliably exposed; otherwise record “not exposed.” Record PostgreSQL version and target-environment catalog evidence.

### D-OWNER-07 — NOT TESTED disposition and evidence freshness
**APPROVED BY FOUNDER — 2026-12-21.**
- Every D-OWNER-02 browser/OS pair MUST have a PASS on the latest stable major version for Gate B. NOT TESTED, unavailable, or omitted is not acceptable for the latest stable version.
- For the immediately previous stable major, NOT TESTED is permitted only with a written, case-specific Founder exception recording reason, impact, compensating evidence and expiry. Without that exception, Gate B remains blocked.
- A FAIL is never converted to NOT TESTED; it must be fixed and retested, or the supported matrix must be changed by a separate explicit Founder decision.
- TZ-09 evidence must be no older than 30 calendar days at Gate B review and must be rerun after a new stable major release or a material browser/OS timezone implementation change. Target-database catalog/fallback evidence must be refreshed after a PostgreSQL or timezone-data upgrade and before enabling that environment.

### D-OWNER-04 — Explicit DST overlap occurrence selection
**APPROVED BY FOUNDER — 2026-12-21.** When a newly entered or changed wall time is ambiguous because of a DST overlap, the UI MUST present both valid occurrences, each with its UTC offset and resulting UTC instant, and require the user to select one explicitly. There is no silent/default earlier-or-later choice. The resulting UTC instant for the selected occurrence is stored; V1 has no separate occurrence field. If an existing event's time field is unchanged, preserve its existing instant and do not prompt again. If the user changes the wall time to an ambiguous value, a fresh explicit selection is required again. A create-editor timezone change discards any prior occurrence selection and resolves again in the newly selected zone.

## Authority boundary update
D-OWNER-03, D-OWNER-04, D-OWNER-05, D-OWNER-06 and D-OWNER-07 are Founder-approved decisions dated 2026-12-21. D-TECH-04…06 remain technical decisions; D-TECH-04 is now explicitly ratified by D-OWNER-05. Ratification of the gate model is not an instruction to start Adapter implementation.


## C36 — Technical interpretation and evidence rules

### D-TECH-07 — Browser version cutoff and Safari compatibility
Under delegated technical judgment, “latest stable” is measured at the recorded Gate B review cutoff (UTC), using the vendor's official stable channel. A major released after that cutoff does not retroactively invalidate that review; a major released before it must be represented. Firefox ESR is outside “stable major” unless Founder separately adds it. Safari evidence records both Safari and OS builds. The immediately previous Safari major is tested on a corresponding previous OS only if that OS remains security-supported; otherwise the cell is NOT TESTED and requires the D-OWNER-07 case-specific Founder exception. The Technical Lead records any material timezone implementation change based on vendor notes or reproducible changes in covered Intl/timezone behavior; uncertainty is material.

### D-TECH-08 — Browser matrix case allocation
Every browser/OS cell runs and passes TZ-01, TZ-02a…f, TZ-03, TZ-04, TZ-06, TZ-07, TZ-08 and TZ-12 on latest stable. TZ-05 and TZ-10…TZ-17 run on at least one designated reference cell per browser family; OS-dependent behavior also runs on every applicable OS pair. The evidence ledger enumerates cases per cell. All browser-executed evidence relied upon for Gate B is subject to the 30-calendar-day freshness requirement.

### C36 supersession and record hygiene
The earlier statement that D-OWNER-03 is the only Founder-approved decision is superseded. D-OWNER-03…07 are Founder-approved as recorded below. D-OWNER-04 uses the same “APPROVED BY FOUNDER” label as D-OWNER-05…07. D-OWNER-03 was recorded in C34; C35 records D-OWNER-04…07. D-OWNER-01/02 remain recorded in their existing owner-decision source and are not silently reclassified here.
