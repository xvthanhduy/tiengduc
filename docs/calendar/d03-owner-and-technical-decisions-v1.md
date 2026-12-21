# SIERRA Calendar — D03 Owner and Technical Decision Record

**Date:** 2026-12-21 | **Branch:** `feature/sierra-calendar-cloud-v1`

## Founder-approved decision — D-OWNER-03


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
This section states the authority boundary for the Technical Lead decisions listed above; Founder ratifications are recorded separately below. D-TECH-04…06 remain Technical Lead decisions under delegation, with D-TECH-04 ratified by D-OWNER-05. None authorizes SQL execution, DB changes, Adapter implementation, merge, Production, release or runtime PASS.


---

## Additional Founder-approved decisions — ratifications and D03 policy — 2026-12-21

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


## Technical interpretation and evidence rules (introduced C36; revised C37 and C38)

### D-TECH-07 — Browser version cutoff and Safari compatibility
Under delegated technical judgment, “latest stable” is measured at the vendor's official stable channel at the UTC cutoff recorded when the Gate B review starts. The cutoff MUST be committed or otherwise immutably timestamped before evidence is assessed and MUST NOT be backdated. Gate B MUST be decided within 7 calendar days after cutoff. A new stable major released after cutoff but before the Gate B decision invalidates the review; establish a new cutoff and refresh affected evidence. If the decision is not made within 7 days, establish a new cutoff and re-check for new releases. A new stable major released after Gate B passes but before Cloud Sync enablement requires affected browser evidence to be refreshed and revalidated before enablement. Before Cloud Sync enablement, no post-cutoff release is grandfathered; post-enablement handling is outside Gate B V1 scope (see the C38 post-enablement scope boundary). A new stable major is identified by the vendor's official stable-channel release announcement or release notes for that major; its release date for these rules is the date of that official stable-channel announcement (C38 Technical Lead clarification; the cutoff rule is unchanged). This rule preserves the unqualified D-OWNER-07 requirement to rerun after a new stable major; it does not narrow or waive Founder policy. Firefox ESR is outside “stable major” unless Founder separately adds it. Safari evidence records both Safari and OS builds. The immediately previous Safari major is tested on a corresponding previous OS only if that OS remains security-supported; otherwise the cell is NOT TESTED and requires the D-OWNER-07 case-specific Founder exception. The Technical Lead records any material timezone implementation change based on vendor notes or reproducible changes in covered Intl/timezone behavior; uncertainty is material.

### D-TECH-08 — Browser matrix case allocation
The seven D-OWNER-02 browser/OS pairs produce fourteen version/OS cells across latest and immediately previous stable. All fourteen cells run the core set TZ-01, TZ-02a…f, TZ-03, TZ-04, TZ-06, TZ-07, TZ-08 and TZ-12. Every latest-stable OS pair additionally runs OS-dependent TZ-05, TZ-08, TZ-16 and TZ-17. The latest-stable reference cells are Chrome/Windows, Edge/Windows, Firefox/Windows and Safari/macOS; each runs TZ-10, TZ-11, TZ-13, TZ-14 and TZ-15. The test plan defines PASS/NOT TESTED/FAIL dispositions. Any FAIL in a required latest- or previous-stable cell blocks Gate B. All browser evidence relied upon for Gate B is subject to the 30-calendar-day freshness requirement, measured at the actual Gate B decision timestamp (C38 clarification below). TZ-08 is listed in both the core set and the OS-dependent set intentionally; the overlap is harmless: on a latest-stable cell it is one required case whose detected identifier and catalog result are captured per OS pair.

### Supersession and record hygiene (C36)
D-OWNER-03 was recorded in C34. D-OWNER-04…07 were recorded in C35 and are Founder-approved. D-OWNER-01/02 remain in their existing owner-decision source and are not silently reclassified here.


### D-TECH-09 — Gate B cutoff and exception administration (introduced C37)
The Gate B cutoff is recorded at review start, before evidence assessment, as an immutable UTC timestamp in the review record. The decision window is seven calendar days. A new stable major before the decision invalidates the review; a late decision requires a new cutoff. A new stable major after Gate B but before enablement requires revalidation. Previous-stable NOT TESTED exceptions are recorded as uniquely identified entries in this decision record or a linked versioned exception ledger, with the exact cell/test IDs, reason, impact, compensating evidence, Founder approval, approval timestamp, expiry and evidence reference. The exception must remain valid at Gate B decision and enablement. Expiry after Cloud Sync enablement is outside Gate B V1 scope (C38 post-enablement scope boundary below). An exception cannot waive FAIL or remove a matrix cell. Removing a cell or version requires a separate Founder decision changing the supported matrix/version policy.

## C37 — Review finding remediation and supersession

- The C36 independent review is **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 4 MEDIUM, 5 LOW, 4 INFO**; provenance matched the four expected blobs. The review report observed the C35 artifacts but did not have expected C35 blob IDs supplied, so the earlier checkpoint phrase “provenance matched expected C35 blobs” must not be repeated.
- M-01 is CLOSED. N-01…N-04, L-A…L-E and INFO-D are addressed or explicitly retained as requiring Founder decision in the C37 documentation amendment.
- D-TECH-07 is a stricter technical implementation of D-OWNER-07, not an exception: before Cloud Sync enablement, no post-cutoff major release is grandfathered (qualified in C38; post-enablement handling is outside Gate B V1 scope).
- D-TECH-08 defines the exact 14 version/OS cell allocation; the plan is normative for case allocation.
- D-TECH-09 defines review cutoff, exception record mechanics and expiry; it does not waive Founder decisions or authorize implementation.

## C37 authority and supersession correction

The earlier supersession sentence is corrected: D-OWNER-03…07 are recorded in this document (D-OWNER-03 under the heading “Founder-approved decision — D-OWNER-03”; D-OWNER-04…07 under the heading “Additional Founder-approved decisions — ratifications and D03 policy — 2026-12-21”). D-OWNER-03 was originally recorded in C34; D-OWNER-04…07 were recorded in C35. D-OWNER-01/02 remain in their existing owner-decision source. D-OWNER-04…07 are Founder-approved; D-TECH-07…09 are Technical Lead decisions under delegated engineering judgment and are not Founder approvals. D-TECH-07 and D-TECH-08 were introduced in C36 and revised in C37; D-TECH-09 was introduced in C37.

## C38 — Technical Lead clarifications of C37 review findings

The C37 independent review is **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 0 MEDIUM, 6 LOW, 5 INFO** (reviewed head `78ab20c969ab8d15dc6300ea990b8101c3348694`). The clarifications below are Technical Lead interpretations under delegated engineering judgment. They are not Founder approvals, do not create a Founder decision, and do not modify D-OWNER-01…07.

### Post-enablement scope boundary (P-01)
Post-enablement revalidation cadence, and the handling or renewal of previous-stable exceptions that expire after Cloud Sync enablement, are outside the scope of Gate B V1. Any post-enablement cadence, disablement, renewal or exception-expiry action requires a separate Founder decision before it is adopted or applied; no such Founder decision exists or is implied as of C38. This scope boundary does not waive, narrow, grandfather or alter D-OWNER-07 for Gate B or pre-enablement readiness: the strict rules for a new stable major released before the Gate B decision, and between Gate B pass and Cloud Sync enablement, remain in full force, and an exception must remain unexpired at Gate B decision and at enablement.

### Evidence freshness anchor (P-02)
The 30-calendar-day freshness window for all browser-executed evidence relied upon for Gate B, including TZ-09 evidence under D-OWNER-07, is measured at the actual Gate B decision timestamp, not at the review cutoff. Evidence that is older than 30 calendar days at the actual decision timestamp MUST be refreshed before Gate B is decided. This is the stricter reading of “at Gate B review” in D-OWNER-07; it does not weaken D-OWNER-07 and is not a new Founder approval. The immutable cutoff and the seven-calendar-day decision window are unchanged.

### Stable-major identification (I-02)
A new stable major is identified by the vendor's official stable-channel release announcement or release notes for that major; its release date for these rules is the date of that official stable-channel announcement (C38 Technical Lead clarification; the cutoff rule is unchanged).

### Previous-stable exception record location (P-05)
Previous-stable NOT TESTED exceptions are recorded as uniquely identified entries in this file, `docs/calendar/d03-owner-and-technical-decisions-v1.md`, or in a separately versioned exception ledger linked from it. No exception has been recorded or approved as of C38.
