# SIERRA Calendar V1 — Runtime QA Protocol

Status: READY FOR EXECUTION — no browser execution evidence attached yet  
Target branch: `feature/sierra-calendar-cloud-v1`  
Scope: client-side Calendar UI and LocalStorage only  
Production database: no changes

## 1. Test environment record

Before testing, record:
- Browser and exact version
- Operating system and viewport dimensions
- URL/origin used
- Signed-in state (guest or member)
- Date/timezone reported by the browser
- Branch commit SHA under test

Do not report a test as PASS unless the action was executed and its observed result recorded.

## 2. Functional test cases

| ID | Test | Steps | Expected result | Evidence |
|---|---|---|---|---|
| CAL-RT-001 | Dock open/close | Click Calendar Dock button; click close; reopen; press Escape | Panel opens and closes; `aria-expanded` tracks state | Pending |
| CAL-RT-002 | Month navigation | Click previous, next, Today | Month heading and date grid update correctly | Pending |
| CAL-RT-003 | Create event | Select a date, enter title/start/end, save | Event appears in month list and date indicator | Pending |
| CAL-RT-004 | Date validation | Try empty title and end time <= start time | Save is rejected with visible error; no event is added | Pending |
| CAL-RT-005 | Edit event | Edit a saved event and change title/time | Updated values appear; only selected event changes | Pending |
| CAL-RT-006 | Delete event | Delete an event and confirm; repeat and cancel | Confirm removes event; cancel preserves event | Pending |
| CAL-RT-007 | Persistence | Create event, reload page, reopen Calendar | Event remains in same browser storage | Pending |
| CAL-RT-008 | Agenda view | Switch to Agenda | Upcoming events appear in chronological order; past-ended events are excluded | Pending |
| CAL-RT-009 | View switching | Switch Month → Agenda → Month | Both views remain usable; saved events remain intact | Pending |
| CAL-RT-010 | Learning plan display | Save a plan in Einstufungstest, then open Calendar | Plan card shows title and available metadata | Pending |
| CAL-RT-011 | Multiple plans | Save two different plans | Both cards appear; neither overwrites the other | Pending |
| CAL-RT-012 | Malformed local data | Set either Calendar LocalStorage key to invalid JSON, reload | UI remains usable and does not crash | Pending |
| CAL-RT-013 | Storage failure | Simulate blocked/full LocalStorage | User sees an error; UI does not claim successful persistence | Pending |
| CAL-RT-014 | XSS handling | Save title/description containing HTML-like text | Content is displayed as text, not executed as markup | Pending |
| CAL-RT-015 | Narrow viewport | Test at 375px width and desktop width | Panel and controls remain usable without horizontal overflow | Pending |
| CAL-RT-016 | Regression: Sticky Notes | Open, edit, close Sticky Notes before/after Calendar use | Sticky Notes continues to work | Pending |
| CAL-RT-017 | Regression: Dock | Open other existing Dock tools | Existing tools remain accessible and do not break Calendar | Pending |
| CAL-RT-018 | Cross-tab update | Open Calendar in two same-origin tabs; save in tab A, then attempt a stale edit in tab B | Tab B detects changed storage, reloads latest events and does not overwrite tab A's data | Pending |
| CAL-RT-019 | Storage write denied | Make LocalStorage setItem throw, then create/edit/delete | User sees a storage error and in-memory state rolls back | Pending |
| CAL-RT-020 | Storage read denied | Make LocalStorage getItem throw, then load/open Calendar | Calendar remains usable with empty local data and no uncaught exception | Pending |
| CAL-RT-021 | Storage quota exceeded | Simulate QuotaExceededError on setItem | User sees a clear save error; previous stored value remains unchanged | Pending |
| CAL-RT-022 | Reload after save | Save an event, reload immediately, reopen Calendar | Saved event is present after reload | Pending |
| CAL-RT-023 | Corrupt JSON recovery | Replace event key with malformed JSON and reload | Calendar shows recovery notice; original raw value is copied to recovery key before a later write can replace it | Pending |
| CAL-RT-024 | Wrong root shape recovery | Replace event key with a JSON object instead of an array | Original value is backed up; Calendar remains usable without silently discarding source data | Pending |
| CAL-RT-025 | Partially damaged array | Store valid, invalid and duplicate events | Valid unique records are loaded; original array is backed up before sanitized data is saved | Pending |
| CAL-RT-026 | Backup write denied | Make recovery-key setItem throw while source data is malformed | Calendar blocks writes and retains the original damaged value | Pending |
| CAL-RT-027 | Recovery read denied | Make getItem throw for the Calendar key | Calendar blocks writes and reports that storage cannot be read | Pending |
| CAL-RT-028 | Recovery after reload | Corrupt data, reload, confirm backup key exists, then add a new event | Original raw payload remains in recovery key while the new valid list is stored | Pending |
| CAL-RT-029 | Export JSON | Create several events, export, open the downloaded JSON | Versioned envelope is valid JSON and contains the current event list | Pending |
| CAL-RT-030 | Reject invalid import | Import malformed JSON, wrong version, invalid event, duplicate ID, or >500 events | Import is rejected; current Calendar data remains unchanged | Pending |
| CAL-RT-031 | Cancel restore | Select a valid export and cancel confirmation | Current Calendar data remains unchanged; no restore is applied | Pending |
| CAL-RT-032 | Restore snapshot | Import a valid export and confirm | Current raw snapshot is stored under the pre-restore key before replacement; imported events appear | Pending |
| CAL-RT-033 | Rollback snapshot write denied | Make LocalStorage setItem throw for the pre-restore key | Restore is blocked; primary Calendar key remains unchanged | Pending |
| CAL-RT-034 | Import storage failure/conflict | Simulate primary-key write failure, or change Calendar data in another tab before restore | Import does not overwrite stale/newer data; user receives a visible status | Pending |
| CAL-RT-035 | Calendar Dock pointer travel | Open the Floating Dock, move the pointer from the main button to the Calendar tool at the top of the extended stack, then click it; repeat using keyboard focus/Enter | Dock remains open while pointer enters an extended child tool; Calendar panel opens, `aria-expanded` becomes true, and Dock closes after activation | Pending |
| CAL-RT-036 | Calendar Dock slow pointer traversal | Open Dock, move slowly from the main icon through the empty vertical gap toward Calendar, pause briefly in the gap, then click Calendar; repeat with a fast move and keyboard navigation | Invisible hover corridor keeps Dock open throughout the gap; Calendar button receives pointer input, panel opens, and `aria-expanded` becomes true | Pending |

## 3. Data isolation / account state

Cloud sync is not implemented in this branch's current Calendar JavaScript. Therefore:
- Do not claim member cross-device synchronization.
- Do not test or claim RLS behaviour from this UI build.
- Guest LocalStorage and cloud account isolation are separate test scopes.
- A future cloud adapter must add sign-in, sign-out, account-switch, two-user isolation, and retry/offline cases before release.

## 4. Known implementation boundaries

- Agenda currently lists future/ongoing events, not a full day/week time-grid.
- Learning Plan Cards display saved plan metadata; they do not create dated study appointments.
- Calendar events are currently stored in browser LocalStorage.
- The SQL migration remains a draft and has not been applied.
- No production database or main-branch change is authorized by this QA protocol.

## 5. Exit criteria

Runtime QA can be marked complete only when:
1. Every applicable test has an observed result and evidence reference.
2. Any failure has a reproducible description and is fixed or explicitly accepted.
3. Sticky Notes and Floating Dock regression checks pass.
4. Browser and viewport details are recorded.
5. A reviewer confirms the results.

Current overall status: **NOT RUN — execution evidence required**.

## 6. Automated logic tests

A Node built-in test file has been added at:
`tests/calendar/calendar-logic.test.cjs`

Run from the repository root with:
`node --test tests/calendar/calendar-logic.test.cjs`

Coverage currently targets the shipped pure helper functions:
- Event shape and timestamp validation.
- Rejection of zero-length and reversed event intervals.
- HTML escaping of markup-significant characters.
- Safe formatting of missing, invalid, and valid plan dates.
- Source guards for malformed plan arrays and metric values.

Execution status: **NOT RUN IN THIS environment**. The test file is committed, but no Node execution output is available. Do not mark these tests PASS until the command is run and its output is recorded. These tests do not replace browser Runtime QA, LocalStorage integration tests, or Dock/Sticky Notes regression checks.


## 7. Storage resilience additions

The client now compares the current LocalStorage snapshot with the last snapshot it loaded or saved before writing. If another same-origin tab has changed the Calendar data, the stale tab reloads the latest list and rejects its attempted overwrite with a visible conflict message. The browser `storage` event also refreshes the local snapshot and event list.

The save path distinguishes `saved`, `conflict`, and `error` outcomes. Create/edit/delete restore the prior in-memory state only on a storage error; on a conflict, the latest persisted state is retained and rendered.

Additional runtime cases CAL-RT-018 through CAL-RT-022 are pending. This snapshot check reduces ordinary stale-tab overwrites but is not a transactional lock and does not guarantee conflict-free writes under every possible concurrent timing. Quota and denied-storage behaviour still require execution in a browser.


## 8. Corrupt-data recovery additions

The loader now attempts a non-destructive backup of the original raw Calendar payload when JSON parsing fails, the root value is not an array, or invalid/duplicate records are filtered. The original payload is copied to `sierra_personal_calendar_events_v1_recovery_backup` before a subsequent save can replace the main key.

If the recovery backup cannot be written, or the main storage key cannot be read, Calendar blocks writes rather than silently replacing the only available source data. A recovery notice is shown in the Calendar status area.

The recovery backup key currently preserves the first available backup; it is not a versioned archive. Runtime cases CAL-RT-023 through CAL-RT-028 remain pending.


## 9. JSON export and restore additions

The Calendar now offers a versioned JSON export (format `sierra-calendar-export`, version `1`) and import validation. Import is limited to 1 MB and 500 events; every event must pass the existing event validator and IDs must be unique. A native confirmation is required before replacement. Before writing imported events, the current raw primary-key snapshot is stored under `sierra_personal_calendar_events_v1_pre_restore_snapshot`. If that snapshot cannot be written, restore is blocked. A detected stale-tab snapshot also blocks restore and refreshes the visible Calendar state.

The recovery backup for damaged data remains separate and is not included in the JSON export. The rollback snapshot is a local browser safety copy, not a guaranteed transactional rollback mechanism. CAL-RT-029 through CAL-RT-034 are pending browser execution; export/download, file picker, storage failure and cross-tab behaviour have not been runtime-verified.
