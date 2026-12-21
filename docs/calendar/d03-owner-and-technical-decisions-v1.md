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
