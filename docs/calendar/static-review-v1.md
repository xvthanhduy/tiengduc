# SIERRA Calendar V1 — Static Security & Integration Review

Review date: 2026-12-19  
Target branch: `feature/sierra-calendar-cloud-v1`  
Reviewed files: `assets/js/sierra-calendar-v1.js`, `index.html`  
Review type: source-level checks only; not a browser execution report.

## 1. Static checks executed

| Check | Result | Evidence |
|---|---|---|
| Calendar JavaScript parses in the available JavaScript runtime | PASS | `new Function(source)` completed without syntax error |
| No dynamic `eval()` or `new Function()` in shipped Calendar source | PASS | Source pattern scan |
| HTML escaping helper exists | PASS | `escapeHtml()` present |
| Event LocalStorage read is guarded | PASS | JSON read is inside try/catch |
| Event LocalStorage write is guarded | PASS | setItem is inside try/catch |
| Start/end ordering is validated | PASS | Submit handler rejects end <= start |
| Delete requires confirmation | PASS | `window.confirm()` present |
| Agenda excludes events whose end is in the past | PASS | Agenda filter compares `endsAt` with current time |
| Learning plan title is escaped before rendering | PASS | `planCard()` uses `escapeHtml()` |
| Calendar script is loaded by top-level index | PASS | Script tag present |
| Existing Calendar and Sticky Notes Dock IDs remain | PASS | Both IDs present in index |
| Supabase writes in Calendar adapter | NOT PRESENT BY DESIGN | No `.from(...)` calls; cloud adapter is deferred |

## 2. Execution environment limitation

- No browser/preview session was available to this review.
- Repository has no `.github/workflows` directory on the reviewed branch; no CI workflow was found at that path.
- GitHub Actions push-run lookup for the QA protocol commit returned an empty list.
- An attempt to retrieve the source directly into the local container failed because outbound DNS/network access was unavailable.
- Consequently, no DOM interaction, rendering, storage persistence, responsive layout, or Sticky Notes runtime regression has been executed.

## 3. Findings and boundaries

1. The current build is LocalStorage-only. Member cloud sync and cross-device persistence must not be represented as implemented.
2. Agenda is a compact upcoming-event list, not a full day/week calendar grid.
3. Learning Plan Cards render saved plan summaries. They do not convert suggested weekdays into confirmed appointments.
4. Static escaping and guarded storage patterns are present, but XSS resistance and storage-failure UX still require runtime tests.
5. Browser timezone and date-boundary behaviour remain unverified, especially events near midnight and DST transitions in non-Vietnam timezones.

## 4. Required runtime evidence

Continue with `runtime-qa-v1.md`. Record browser/version, OS, viewport, origin, auth state, timezone and tested commit SHA. Attach screenshots or reproducible console/network evidence for failures. Do not convert any pending case into PASS based on source inspection alone.

## 5. Review conclusion

**Static source review: PASS for the checks listed above.**  
**Runtime QA: NOT RUN.**  
**Release readiness: NOT ESTABLISHED.**

No production database, main branch, PR, deployment, or Supabase migration was changed by this review.

## 6. Data integrity hardening — source review

Additional changes reviewed after the initial static review:

- Event records now require non-empty IDs (maximum 128 characters) and non-empty titles (maximum 180 characters).
- Optional descriptions must be strings and are limited to 2,000 characters.
- Event categories are restricted to `study`, `personal`, `exam`, `work`, or `other`; legacy records with no category remain accepted.
- Event loading discards malformed records and keeps only the first valid record for each ID.
- Create/edit/delete handlers restore the previous in-memory event array if LocalStorage persistence fails.

Source-level syntax checks were repeated after these changes and passed. Automated test execution remains **NOT RUN**; the added assertions are not runtime evidence. A quota/security exception from LocalStorage and rollback behaviour still require execution in a real browser or a dedicated mocked integration harness.

## 7. Storage resilience and cross-tab review

Source changes now:
- Capture the LocalStorage snapshot on initialization and after successful writes.
- Compare the current stored snapshot with the last known snapshot before writing.
- On detected cross-tab conflict, reload the latest valid event list, update the snapshot, show a conflict message, and avoid overwriting the newer stored state.
- Refresh events and the snapshot when a matching browser `storage` event arrives.
- Distinguish successful save, detected conflict, and storage error outcomes.
- Preserve the prior in-memory list when a write fails; render the refreshed latest list when a conflict is detected.

Static syntax checks are the only evidence currently available for these additions. Cross-tab timing, quota exceptions, denied reads/writes, and reload persistence remain **NOT RUN**. Snapshot comparison is a best-effort stale-write guard, not an atomic transaction or distributed lock; simultaneous writes can still require stronger coordination if the product later needs guaranteed conflict resolution.

## 8. Corrupt-data recovery review

Source inspection confirms:
- Malformed JSON, a non-array root value, and arrays containing invalid or duplicate records trigger a raw-payload backup attempt.
- The backup is written to `sierra_personal_calendar_events_v1_recovery_backup` before a later save can replace the primary Calendar key.
- If the backup cannot be written, writes are blocked.
- If the primary Calendar key cannot be read, writes are blocked.
- The recovery notice is rendered in the Calendar status area.
- The backup key preserves the first existing backup and is not yet a versioned recovery archive.

JavaScript and test-file syntax checks pass after these changes. Automated test execution and browser recovery scenarios remain **NOT RUN**. Recovery backup behaviour under real quota pressure, browser privacy modes, and storage exceptions requires runtime evidence.


## 9. JSON export and restore — source review

Source inspection confirms:
- Export produces a versioned JSON envelope (`sierra-calendar-export`, version 1) containing the current event list.
- Import rejects files larger than 1 MB, unsupported envelope versions, more than 500 events, invalid event records, and duplicate IDs.
- Import requires explicit confirmation and checks the last-known LocalStorage snapshot before applying a restore.
- The current raw primary-key snapshot is written to a separate pre-restore key before the primary key is replaced; if snapshot creation fails, restore is blocked.
- The damaged-data recovery key remains separate and is not silently overwritten by export/restore.

These are source-level findings only. The download, file picker, confirmation flow, browser storage exceptions, and cross-tab restore conflict have not been executed. Automated test assertions were added but have not been run. The pre-restore snapshot is a safety copy, not a transactional rollback guarantee. Runtime cases CAL-RT-029 through CAL-RT-034 remain pending.
