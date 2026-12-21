# C35 — Focused Independent Review Prompt

Review the exact C35 amendments in:
- `docs/calendar/cloud-data-contract-v1.md`
- `docs/calendar/d03-owner-and-technical-decisions-v1.md`
- `docs/calendar/d03-timezone-test-plan-v1.md`
- `docs/calendar/end-of-day-checkpoint-2026-12-20.md`

Repository `xvthanhduy/tiengduc`, branch `feature/sierra-calendar-cloud-v1`. Verify exact current branch head, commit ancestry, and blob IDs for the contract and plan before review. Record both blob IDs in the report. Review only the current exact blobs; stop BLOCKED if provenance fails.

Focus:
1. D-OWNER-05 ratifies D-TECH-04: Gate A makes Adapter work eligible, but separate explicit Founder authorization is required before implementation starts. Ensure no conflict remains in §1, §12, §13.6, §13.8 or decision record.
2. D-OWNER-06 browser version policy: latest + previous stable major, supported OS.
3. D-OWNER-07 NOT TESTED: latest stable PASS required for every D-OWNER-02 pair; previous stable NOT TESTED only with case-specific written Founder exception; FAIL cannot be relabelled; 30-day freshness and rerun triggers.
4. D-OWNER-04 DST overlap: both offsets/instants shown, explicit choice, no default; unchanged event preserves existing instant.
5. Cross-check test plan and contract binding, owner decision labels, and Gate B criteria.

Read-only only. No edits, commits, SQL, Supabase, DB, app code, Adapter, Production, PR, merge, deployment or Codex. No runtime PASS claims. Report findings and whether C35 resolves the targeted governance ambiguities.

Current blob IDs will be supplied with this prompt after commit verification.
