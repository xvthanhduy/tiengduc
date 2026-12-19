# SIERRA Calendar — Functional & Technical Specification V1.0

Status: PROPOSED — documentation baseline only  
Target repository: `xvthanhduy/tiengduc`  
Target branch: `feature/sierra-calendar-cloud-v1`  
Production database: no changes made by this specification.

## 1. Purpose

Build a first-party SIERRA Calendar inside the existing top-level website shell. It must preserve the Floating Dock and existing tools, work for guests with browser-local data, and synchronize member-owned calendar data through the existing Supabase client.

The calendar is not a Google Calendar integration. No Google OAuth, Google APIs, or external calendar account is required.

## 2. Findings from the current implementation

- The calendar Dock button and panel shell already exist in the top-level `index.html`.
- The shell currently has no complete calendar interaction layer.
- `Einstufungstest.html` creates a `planData` object and its Save button writes a record to LocalStorage under `personalStudyCalendar_v1`.
- The saved plan currently contains `startingLevel`, `target`, `weeklyPlan`, `weeklySchedule`, progress metrics, source and creation timestamp.
- The top-level page already creates a Supabase client and exposes it as `window.__tdaiSupabaseClient`. Its auth listener updates member UI; the Calendar must use the same client and session, not create a second client.
- Existing member-owned tables use RLS policies that bind row ownership to `auth.uid()`.
- Existing `notes` is a useful implementation precedent, but calendar data should not be stored in the notes table.

## 3. V1 product scope

### Included
- Month view as the primary view.
- Agenda / Schedule view for upcoming events.
- Previous, next and Today navigation.
- Create, edit and delete personal events.
- Event title, description, start/end timestamps, all-day flag, timezone, category and display color.
- Learning-plan cards imported from Einstufungstest.
- Member Cloud synchronization; guest LocalStorage persistence.
- Responsive layout and accessible keyboard controls.
- Clear status for guest/local, member/synced, loading and sync error states.

### Deferred
- Full week/day time-grid views.
- Push/email reminders and background notifications.
- Recurrence rules and complex recurring event exceptions.
- AI rescheduling or automatic calendar optimization.
- Cross-provider calendar synchronization.
- Team/shared calendars.

## 4. Data model proposal

Use three distinct concepts. Do not conflate an AI learning plan with dated calendar events.

### 4.1 `public.learning_plans`
One row per saved plan:
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id) on delete cascade`
- `title text not null`
- `source text not null default 'Einstufungstest'`
- `starting_level text`
- `target text`
- `plan_data jsonb not null` — validated snapshot of the plan, including weeklyPlan, weeklySchedule, successMetrics/progressMetrics and relevant summary fields
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

The original weekly schedule may describe weekday/duration suggestions rather than exact dated sessions. Store it as plan data first. Do not invent dates or silently create calendar appointments from it.

### 4.2 `public.calendar_events`
One row per dated personal event:
- `id uuid primary key default gen_random_uuid()`
- `user_id uuid not null references auth.users(id) on delete cascade`
- `title text not null`
- `description text not null default ''`
- `starts_at timestamptz not null`
- `ends_at timestamptz not null`
- `all_day boolean not null default false`
- `timezone text not null default 'Asia/Ho_Chi_Minh'`
- `category text not null default 'personal'`
- `color text not null default 'blue'`
- `learning_plan_id uuid null references public.learning_plans(id) on delete set null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

Constraints: `ends_at > starts_at`; category restricted to a documented allow-list; title length bounded; color restricted to supported tokens. Store timestamps in UTC and render in the event's IANA timezone.

### 4.3 `public.learning_sessions` — later V1.1 step
A dated, user-confirmed study session linked to a learning plan. Create this only after the UI lets the user convert a weekly suggestion into a concrete date/time. This table is intentionally not required for the first database migration.

## 5. Security / RLS requirements

Enable RLS on each new user-owned table.

For `learning_plans` and `calendar_events`, create authenticated-only policies:
- SELECT: `auth.uid() = user_id`
- INSERT: `auth.uid() = user_id` in WITH CHECK
- UPDATE: ownership condition in USING and WITH CHECK
- DELETE: `auth.uid() = user_id`

Additional requirements:
- Never trust a client-supplied `user_id`; derive it from the verified Supabase session and still enforce RLS.
- No anon access to private calendar/plan rows.
- Do not use service-role keys in browser code.
- Validate field lengths, date ordering, enum/token values and JSON shape at the database boundary where practical.
- Do not expose one user's plan or events through IDs, filters, or client-side cache.
- On sign-out/account switch, clear the active account's in-memory state before loading another account.
- Guest data remains local and must not be uploaded to a member account without an explicit import action.

## 6. Einstufungstest integration

Current legacy key: `personalStudyCalendar_v1`.

Proposed flow:
1. Save the generated plan locally for guests, preserving current behaviour.
2. For a signed-in member, verify the current session using the existing shared Supabase client.
3. Insert one `learning_plans` row with a validated snapshot of `planData`.
4. Show a success state only after the database confirms the insert.
5. Keep a recoverable local draft if the cloud insert fails; do not show a false success.
6. Offer explicit import of an existing local plan after sign-in. Do not silently merge or upload legacy local records.

The integration should use a small, documented bridge between the iframe page and the top-level shell. Prefer a validated `postMessage` contract with exact same-origin checks and a narrow message type, rather than direct cross-frame DOM access.

## 7. UI behaviour

- Dock button opens/closes the calendar panel.
- Close button and Escape close the panel.
- Clicking outside may close only if it does not interrupt an active edit.
- Month view shows date cells, current day, and compact event indicators.
- Selecting a date opens that day's agenda and a Create Event action.
- Event editor validates required title and start/end ordering.
- Delete requires an explicit confirmation.
- Empty state explains how to create an event or save a learning plan.
- Loading and cloud sync errors are visible and actionable.
- Mobile layout must not overlap the Floating Dock or cover the whole viewport unexpectedly.

## 8. Migration and rollout

1. Implement and test schema migration in a Supabase development branch first.
2. Verify RLS policies with at least two distinct authenticated users and an anonymous session.
3. Implement the Calendar UI and data adapter on the feature branch.
4. Add integration tests for guest storage, authenticated CRUD, account switching, and plan import.
5. Run regression checks for existing Dock, Sticky Notes, vocabulary and member authentication.
6. Review the PR before merging. Production migration/deployment is a separate controlled step.

## 9. Acceptance criteria

- Guest can create, edit and delete local events; data persists on the same browser.
- Member can create, edit and delete cloud events; data is available after signing in on another device.
- User A cannot read or mutate User B's plans or events, even when guessing UUIDs.
- Einstufungstest plan is saved as a learning plan without inventing appointment dates.
- A failed cloud save is never reported as successful.
- Existing website tools and authentication remain functional.
- No production database or `main` branch changes occur before review.

## 10. Current implementation boundary

This commit is a specification baseline only. It does not add tables, policies, client code, UI behaviour, or production data changes. The next implementation step is to author a migration file and run it against a Supabase development branch, then implement the UI and integration behind the feature branch.
