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
