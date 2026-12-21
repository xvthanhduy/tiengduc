# SIERRA Calendar — D03 Owner and Technical Decision Record

**Date:** 2026-12-21 | **Branch:** `feature/sierra-calendar-cloud-v1`

## Founder-approved

### D-OWNER-03 — F-09 Timezone Fallback Picker
**APPROVED BY FOUNDER — 2026-12-21.** If the browser-detected timezone is rejected by the target database, require a mandatory fallback picker. Verify exact choices against each target environment's current catalog before enabling that environment. No silent substitution; block if no verified option exists; store chosen identifier verbatim. Policy approval is not runtime evidence.

## Technical Lead decisions under delegated engineering judgment

These are not represented as Founder approvals.

### D-TECH-04 — Gate split
Gate A (Implementation Start): independent C34 review with no blocking findings; committed and independently reviewed D03 test plan; forward SQL design independently reviewed, applied to approved Development only after separate authorization, and IM-01…IM-12 passed. Gate A permits scoped Adapter implementation only.
Gate B (Enable/Merge/Release): Gate A plus TZ-01…TZ-17, CDC-01…CDC-14, browser matrix, per-environment catalog/fallback evidence, security/RLS/CAS and browser regression. Merge, deploy, Production and Cloud Sync require separate explicit authorization.

### D-TECH-05 — Explicit Guest import restart with new timezone
After 22023, stop import. A user may explicitly restart with a new zone only after proving no Cloud row exists for the stable Cloud UUID. For ambiguous entries, query and prove absence. Existing Cloud rows cannot be retimed by retry. Persist and audit the new manifest zone before another request. Ordinary retry reuses the persisted zone.

### D-TECH-06 — Unsupported stored zone
Keep event in snapshot and place by instant in viewer zone; display stored identifier as escaped text. Permit title/description/category/color edits only; starts_at, ends_at and timezone read-only and timestamps omitted from UPDATE. Delete may remain available under ownership/CAS. One unsupported row cannot invalidate the snapshot.

## Authority boundary
D-OWNER-03 is the only Founder-approved decision in this record. D-TECH-04…06 are Technical Lead decisions under delegation. None authorizes SQL execution, DB changes, Adapter implementation, merge, Production, release or runtime PASS.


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
**RECORDED AS FOUNDER-APPROVED — 2026-12-21.** When a newly entered or changed wall time is ambiguous because of a DST overlap, the UI MUST present both valid occurrences, each with its UTC offset and resulting UTC instant, and require the user to select one explicitly. There is no silent/default earlier-or-later choice. The selected occurrence is what is stored. If an existing event's time field is unchanged, preserve its existing instant and do not prompt again. If the user changes the wall time, the explicit selection is required again. A create-editor timezone change discards any prior occurrence selection and resolves again in the newly selected zone.

## Authority boundary update
D-OWNER-03, D-OWNER-04, D-OWNER-05, D-OWNER-06 and D-OWNER-07 are Founder-approved decisions dated 2026-12-21. D-TECH-04…06 remain technical decisions; D-TECH-04 is now explicitly ratified by D-OWNER-05. Ratification of the gate model is not an instruction to start Adapter implementation.
