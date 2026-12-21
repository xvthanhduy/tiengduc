# C38 — Documentation Remediation Instructions

**Workstream:** SIERRA Calendar Cloud V1 — D03  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Mode:** Documentation-only remediation.  
**Authority:** Founder has instructed the team to proceed with C38 remediation using the dispositions below. This does not authorize SQL, database, application, Cloud Adapter, Production, merge, deployment, or release work.

## 1. Exact starting baseline — verify before editing

Fetch the branch and verify these exact current blobs before making any change:

| Artifact | Path | Expected blob |
|---|---|---|
| Canonical contract | `docs/calendar/cloud-data-contract-v1.md` | `c1bdd2dfe4140610e68f70968a696d31a38e0e73` |
| D03 test plan | `docs/calendar/d03-timezone-test-plan-v1.md` | `d5be16981773bc3bd81067212d4ff0398b073358` |
| Owner/technical decisions | `docs/calendar/d03-owner-and-technical-decisions-v1.md` | `a9b334b6558ef0d1c9e7ede896c5fbc6fc485072` |
| End-of-day checkpoint | `docs/calendar/end-of-day-checkpoint-2026-12-20.md` | `8faf34e47badfd50df3abb90b752ea3b9b538c8a` |

C37 review report: `c37-independent-c36-remediation-review-v1.md`. Its reviewed head was `78ab20c969ab8d15dc6300ea990b8101c3348694`; all four blobs above were verified by the reviewer.

If any blob differs, STOP. Do not overwrite newer work. Report the actual branch head, changed paths and observed blobs, then wait.

## 2. C37 review outcome and C38 scope

C37 verdict: **PASS WITH CONDITIONS — 0 BLOCKER, 0 HIGH, 0 MEDIUM, 6 LOW, 5 INFO**. All C36 MEDIUM findings N-01…N-04 were closed. C37 identified P-01…P-06 (LOW) and I-01…I-05 (INFO).

C38 is limited to resolving those documentation findings. Update the canonical contract, D03 test plan, decision record and checkpoint only where required. Create a separate C38 independent-review prompt after remediation. Do not edit existing applied migrations or runtime code.

## 3. Required dispositions — P-01 and P-02

### P-01 — Post-enablement majors and exception expiry

Use this disposition; do not invent an operational cadence:

- State explicitly that post-enablement revalidation cadence and handling/renewal of previous-stable exceptions that expire after Cloud Sync enablement are **outside the scope of Gate B V1**.
- State that any post-enablement cadence, disablement, renewal or exception-expiry action requires a separate Founder decision before it is adopted or applied.
- Clarify that this scope boundary does NOT waive, narrow, grandfather or alter D-OWNER-07 for Gate B and pre-enablement readiness. Preserve the existing strict rules for new stable majors before Gate B decision and between Gate B pass and Cloud Sync enablement.
- Do not create a new Founder decision or imply one has already been approved. Attribute the scope clarification to the Technical Lead unless an existing Founder decision explicitly supports it.
- Remove or qualify any absolute phrase such as “No post-cutoff release is grandfathered” if it could be read as defining post-enablement operations. Preserve its intended pre-enablement meaning and make the boundary unambiguous.

### P-02 — 30-day evidence freshness anchor

- Explicitly measure the 30-calendar-day freshness window at the **actual Gate B decision timestamp**, not at the review cutoff.
- Add this rule consistently to the decision record, test plan and canonical contract wherever the freshness requirement is stated.
- Attribute this as a Technical Lead interpretation/clarification, not a new Founder approval. It is the stricter reading and must not weaken D-OWNER-07.
- Keep the immutable cutoff and seven-calendar-day decision window intact. If evidence is too old at the actual decision timestamp, refresh it before deciding Gate B.

## 4. Required dispositions — P-03…P-06

### P-03 — Test allocation table
Correct the §9 allocation table in the D03 test plan. For each of the four latest-stable reference cells, make clear that:
- both versions run the core set;
- latest stable additionally runs the OS-dependent set (TZ-05, TZ-08, TZ-16, TZ-17) on every latest-stable OS pair;
- latest stable reference cells additionally run only TZ-10, TZ-11, TZ-13, TZ-14 and TZ-15.
Do not use a range “TZ-10…TZ-15” that misleadingly includes TZ-12 as a reference-only case. Keep TZ-12 in the core set. Ensure the table and normative prose agree and do not under-allocate required tests.

### P-04 — Founder freshness wording and technical attribution
- Add the Founder’s D-OWNER-07 freshness bullet verbatim to the plan’s D-OWNER-07 block, consistent with the decision record and contract.
- Correct the plan heading currently labelling the technical freshness block as D-TECH-07 so it matches the decision record’s allocation (D-TECH-07/08 as applicable). Do not renumber decisions or alter Founder-approved text.
- Keep a clear distinction between Founder decisions and Technical Lead decisions.

### P-05 — Exception-record self-reference
Replace the plan’s incorrect “this decision record” / “linked here” self-reference with the explicit canonical path:
`docs/calendar/d03-owner-and-technical-decisions-v1.md`
or a separately versioned exception ledger linked from that decision record. Keep the required exception fields and expiry semantics unchanged.

### P-06 — Stale status and checkpoint history
- Update the canonical contract status line from the stale C36 proposed/pending status to the accurate C38 documentation-remediation / independent-review-pending status.
- Mark checkpoint §§1–7 as historical (or equivalently label each superseded) so no C35/C36 “next action” appears current.
- Mark the old C36 next-action line superseded.
- Update §8 to the current C38 state, exact C38 artifact blobs after edits, and the C38 independent review as the next action.
- Do not claim C38 review has passed before it occurs.

## 5. INFO I-01…I-05 — address where safe and useful

Batch these hygiene items without changing normative policy:
- I-01: Replace brittle line-number-as-section references with stable section/path references; clarify C36/C37 revision headings where content has been revised.
- I-02: Clarify “new stable major” detection using the vendor’s official stable-channel release announcement/release notes, without changing the cutoff rule or inventing a vendor-specific policy.
- I-03: Pin a concrete TZ-02e fixture if it can be done consistently with the existing test plan; state that a changed ambiguous value invalidates the previous occurrence choice. For TZ-02f, explicitly state that invalid start/end ordering is rejected before any request and the input is retained. Do not alter the existing exact expected UTC instants.
- I-04: Align contract TZ-14 wording with the normative test-plan behavior: missing/unreadable manifest value blocks retry before any Cloud request.
- I-05: Explain harmless overlap of TZ-08 in core and OS-dependent sets; correct revision attribution for D-TECH-07…09 without changing their substance.

If any INFO item cannot be resolved without changing an owner decision or introducing a new requirement, leave it explicitly documented as open rather than guessing.

## 6. Non-negotiable governance boundaries

- Preserve D-OWNER-01…07 exactly in substance. Do not modify, reinterpret, or imply new Founder approval.
- Preserve D-TECH-07…09 unless a narrowly scoped clarification is required by P-01/P-02; label all Technical Lead interpretations as such.
- No SQL design, SQL execution, migration creation/application, Supabase or database access/change.
- No app code, Cloud Adapter implementation, runtime test execution, or runtime PASS claims.
- No Production access, PR, merge, deployment or release.
- No `supabase db push`, `migration repair`, or edits to applied migration history.
- No Codex.
- Do not start Gate A or Gate B evidence collection as part of C38.
- Gate A and Gate B remain NOT PASSED; D03 remains OPEN; Cloud Adapter remains BLOCKED.
- Gate A eligibility still requires its separately reviewed SQL design and IM-01…IM-12 evidence; even after Gate A, a separate explicit Founder go-ahead is required before Adapter implementation.

## 7. Required output and commit discipline

1. Verify exact starting blobs and branch ancestry before editing.
2. Make only the documentation changes above on the named feature branch.
3. Do not rewrite applied migration files or unrelated docs.
4. Commit the documentation remediation with a clear C38 message.
5. Record exact new blob IDs for all changed artifacts and the resulting branch head.
6. Create `docs/calendar/c38-claude-independent-review-prompt-v1.md` (or an equivalently named prompt) that binds the exact final contract, test-plan, decision-record and checkpoint blobs. The prompt must require an independent read-only review, provenance verification and disposition of P-01…P-06 and I-01…I-05.
7. Report a concise change table, commit/head, exact blobs, unresolved items and explicit confirmation that no SQL/DB/app/Adapter/Production/runtime work occurred.

Do not call Gate A or Gate B passed. C38 documentation remediation is complete only when the resulting exact blobs are independently reviewed; this instruction itself is not an approval of the resulting content.
