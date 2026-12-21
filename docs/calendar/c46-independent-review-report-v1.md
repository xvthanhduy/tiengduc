# SIERRA Calendar
# C46 — Independent Review Report
## C39 Revision 4 — C45 Remediation of C44

**Review date:** 21 December 2026  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Reviewed commit:** `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4`  
**Review mode:** Independent, read-only PostgreSQL design, security and governance review.

**Final verdict: FAIL**

---

## 1. Executive Summary

C45 has made substantial improvements to C39 Revision 4.

The three original C44 HIGH findings have received meaningful documentation changes:

- H-01: direct EXECUTE is no longer treated as the complete API boundary.
- H-02: PC-17 and PC-18 are now explicitly included in the operational sequence.
- H-03: D-17 and D-18 have substantially expanded canonical datasets and digest specifications.

The review also confirms that:

- E-17 has been separated into E-17a through E-17k.
- TQ-01 remains OPEN.
- The pg_dump post-data wording has been corrected.
- No Founder decision has been invented or implied.
- No database or runtime evidence is claimed.

However, the new digest specification still omits important PostgreSQL function-definition fields.

In particular, `prosqlbody` and `proargdefaults` are not included in the D-17 canonical function dataset. This means that some executable SQL definitions and default argument expressions can change without the D-17 function-source digest reflecting that change.

A second concern is that D-17 external components are not recomputed inside the application transaction. The document acknowledges this residual risk, but the same-session-window rule does not technically prevent external configuration from changing between P3 and P4.

**C46 therefore does not accept Revision 4.**

## 2. Provenance Verification

### 2.1 Commit and branch

| Check | Expected | Observed | Result |
|---|---|---|---|
| Repository | xvthanhduy/tiengduc | Same | MATCH |
| Branch | feature/sierra-calendar-cloud-v1 | Same | MATCH |
| C45 commit | `5f8f8fd125e2b4cb92761a3c5fc48e0e17369fd4` | Same | MATCH |
| Parent | `a98c8dea5d5099e7bf2d8dae0b19880cae565aa8` | Same | MATCH |
| Remote branch HEAD | C45 commit | C45 commit | MATCH |
| Commit verification | Valid signature | GitHub reports verified | MATCH |
| Commit comparison | One fast-forward commit | Ahead by 1, behind by 0 | MATCH |

The remote branch points to the expected C45 commit.

### 2.2 Artifact blob verification

| Artifact | Expected blob | Observed blob | Result |
|---|---|---|---|
| C39 Revision 4 | `e0344c5ec31c15144fc885ac3e846bb56e5ca8a5` | Same | MATCH |
| C45 remediation record | `2d7df0dcc57e00935e1020279f8e005ef1391f22` | Same | MATCH |
| Checkpoint | `4a4a5d95bc7ecaff74be04e208984a4752cace99` | Same | MATCH |
| C44 report | `355383c68b3e38446f8f3e8bb84383fde30ee60f` | Same | MATCH |
| C46 prompt | `da8f748775df27464fe8f2ba9908efbc19aff80f` | Same | MATCH |
| C39 Revision 3 at C43 | `6c3431df425d9825d0969771e6d7d6a7f20a97de` | Same | MATCH |
| Checkpoint before C45 | `06a26603ad2c92ca9f64561a8510eebd49c5af5d` | Same | MATCH |
| D03 test plan | `9668050ed4ac9e7800b560674cff9536d1464852` | Same | MATCH |
| Canonical contract | `a13625a5e42b992f337ddc81c14ed5e7f89a0766` | Same | MATCH |
| C43 remediation record | `55e9ca175b0d3ea3b0d0d532cd72add51e5568cb` | Same | MATCH |
| C42 review report | `f0483bed637f059d29747e8c9c5a6bbde4477486` | Same | MATCH |
| C17 migration | `d1a8d9a26627675823d914ce098aeb44fe883258` | Same | MATCH |
| D02 migration | `8133f4230cc2d88fca681af1a88700c91e157515` | Same | MATCH |

The uploaded C39 Revision 4, C45 remediation record, C44 report and C46 prompt also match their expected Git blob hashes.

The C45 final report was supplied separately; it is not one of the expected committed artifacts.

### 2.3 Changed-file scope

GitHub comparison confirms exactly five changed paths:

1. `docs/calendar/c39-forward-sql-design-draft-v1.md`
2. `docs/calendar/c44-independent-review-report-v1.md`
3. `docs/calendar/c45-c39-revision-4-remediation-record-v1.md`
4. `docs/calendar/c46-claude-independent-review-prompt-v1.md`
5. `docs/calendar/end-of-day-checkpoint-2026-12-20.md`

No file under `supabase/` appears in the C45 commit comparison.

The canonical contract, D03 test plan, C43 record, C42 report and applied C17/D02 migrations retain their expected blobs.

**Provenance verdict: PASS.**

This confirms the supplied C45 commit and artifact provenance. It does not establish live Development database state.

---

## 3. Overall Verdict and Severity Counts

**FAIL — C39 Revision 4 is not accepted for migration drafting.**

| Severity | Count |
|---|---:|
| BLOCKER | 0 |
| HIGH | 1 |
| MEDIUM | 1 |
| LOW | 0 |
| INFO | 0 |
| **Total** | **2** |

The failure is based on newly identified technical gaps, not on a failure of Git provenance.

---

## 4. Review of the Six C44 Findings

| Finding | C45 proposed status | C46 reviewer status | Assessment |
|---|---|---|---|
| C44-H-01 | REMEDIATED — PENDING INDEPENDENT REVIEW | OPEN — TECHNICAL | The direct EXECUTE classification defect is corrected. However, the function-definition inventory still has a gap affecting nested-call analysis. |
| C44-H-02 | REMEDIATED — PENDING INDEPENDENT REVIEW | OPEN — EVIDENCE | The operational sequence now explicitly includes PC-17/PC-18. Actual precondition execution and migration implementation remain unverified. |
| C44-H-03 | REMEDIATED — PENDING INDEPENDENT REVIEW | OPEN — TECHNICAL | D-17/D-18 are substantially improved, but D-17 does not bind all relevant PostgreSQL function definitions. |
| C44-M-01 | REMEDIATED — PENDING INDEPENDENT REVIEW | OPEN — EVIDENCE | E-17a…E-17k provides a stronger trigger attachment model. No live inventory exists. |
| C44-M-02 | REMEDIATED — PENDING INDEPENDENT REVIEW | OPEN — EVIDENCE | TQ-01 correctly remains OPEN pending project-specific restore evidence. |
| C44-L-01 | REMEDIATED — PENDING INDEPENDENT REVIEW | CLOSED | The wording now distinguishes pre-data table constraints from post-data objects. |

### 4.1 C44-H-01 — Indirect SECURITY DEFINER Reachability

**Assessment: Original classification defect corrected, but the overall reachability evidence remains technically incomplete.**

Positive findings:

- Direct EXECUTE is no longer the sole basis for boundary classification.
- M-DX, M-TR, M-ET, M-SJ, M-NC, M-RI, M-IM, M-PS and M-PO are explicitly separated.
- The reachability matrix contains the required fields.
- UNKNOWN and BYPASS-PATH are blocking.
- RM-03 correctly identifies the Auth trigger path despite the direct EXECUTE revoke.

The revised methodology is a significant improvement.

Nevertheless, the new C46-H-01 finding below affects the completeness of the source material used by this reachability analysis.

The C44-H-01 finding therefore remains OPEN — TECHNICAL.

### 4.2 C44-H-02 — PC-17/PC-18 Operational Preconditions

**Assessment: Documentation correction accepted, operational evidence still pending.**

C45 has corrected the earlier inconsistency.

The sequence now specifies:

- P0: M0-draft and initial digest calculation.
- P1: migration drafting.
- P2: independent SQL review and ISO rehearsal.
- P3: M0-final and digest reconciliation.
- P4: in-transaction preconditions.
- P5: post-application evidence.

PC-17 and PC-18 are evaluated at three distinct points:

1. M0-draft.
2. M0-final.
3. Inside the application transaction.

The transaction sequence explicitly evaluates PC-01…PC-15, PC-17 and PC-18. PC-16 remains a review-time property, and PC-E remains a PRE-EV attestation.

The revised sequence is internally much clearer.

However, no actual migration exists and no PER has been produced. Therefore, the finding is not CLOSED.

### 4.3 C44-H-03 — Integrity Digest Completeness

**Assessment: Significant improvement, but not accepted.**

Positive findings:

- D-17 and D-18 cover a much broader role and privilege inventory.
- Role membership includes INHERIT, SET and ADMIN options.
- Canonical row ordering and serialization are specified.
- NULL and UNAVAILABLE are distinguished.
- SHA-256 is used.
- The document explicitly says equal digests do not prove inventory completeness.
- L-1…L-8 disclose important limitations.

However, D-17 still omits important function-definition fields.

See C46-H-01.

### 4.4 C44-M-01 — E-17 Trigger Attachment Mapping

**Assessment: Documentation structure accepted; evidence pending.**

The split into E-17a…E-17k provides a clearer relationship between:

- Trigger.
- Triggered relation.
- Function.
- Function owner.
- Invoking roles.
- Nested call paths.
- Reachability classification.

The required live inventory has not been collected.

### 4.5 C44-M-02 — TQ-01 Restore Evidence

**Assessment: Correctly preserved as OPEN.**

C45 does not confuse general PostgreSQL/Supabase documentation with evidence about this Development project.

The requirement for project-specific backup identification and a separately authorized restore into a disposable target remains appropriate.

TQ-01 must remain OPEN.

### 4.6 C44-L-01 — pg_dump Post-data Wording

**Assessment: CLOSED.**

The revised description distinguishes table-level NOT NULL and validated CHECK constraints from objects created in the post-data phase.

No database operation is required to resolve this documentation wording defect.

---

## 5. New Findings

### C46-H-01 — D-17 Does Not Bind All PostgreSQL Function Definitions

**Severity:** HIGH  
**Status:** OPEN — TECHNICAL  
**Affected sections:**

- §5.4.4
- §5.4.6
- §8.3.2 — F17
- §8.3.4
- §9.2 — E-17a and E-17f

**Problem**

C39 Revision 4 defines F17 using:

- Function identity.
- Language and attributes.
- Owner.
- ACL.
- `sha256(prosrc)`.
- `sha256(probin)`.

However, PostgreSQL 17 also stores function-definition information in:

- `pg_proc.prosqlbody`
- `pg_proc.proargdefaults`

These are not included in F17.

This is important for two reasons.

**A. SQL-standard function bodies**

PostgreSQL 17 documents `prosqlbody` as the pre-parsed SQL function body used when the SQL-standard body notation is used instead of a string literal.

For this form, `prosrc` is unused and is typically an empty string.

Consequently, hashing only `prosrc` does not bind the actual SQL-standard function body.

**B. Default argument expressions**

PostgreSQL stores default argument expressions in `proargdefaults`.

PostgreSQL documentation states that default values are inserted when a function is called with insufficient actual arguments.

Those expressions can themselves invoke functions.

Therefore, they are relevant to implicit execution and nested-call analysis.

A change to these definitions could alter the execution path without necessarily changing the current F17 source digest.

E-17f also ties static call-reference extraction to `sha256(prosrc)`, so it does not independently solve this omission.

**Consequence**

The D-17 digest can remain unchanged while relevant executable function-definition information changes.

This undermines the claim that F17 binds the complete function execution boundary.

It also weakens the reproducibility of the §5.4.6 nested-call closure procedure.

**Required remediation**

1. Add `prosqlbody` to the canonical F17 definition.
2. Add `proargdefaults` to the canonical F17 definition.
3. Define deterministic serialization and NULL handling for both.
4. Bind both fields into the source-definition digest.
5. Extend E-17f so call-reference extraction covers SQL-standard bodies and default expressions.
6. Ensure any change to these fields invalidates the relevant reachability review.
7. Add negative tests demonstrating that changes to either field alter the appropriate digest component.

Until resolved, PC-17 must remain BLOCKED.

### C46-M-01 — D-17 External Components Are Not Revalidated Inside P4

**Severity:** MEDIUM  
**Status:** OPEN — TECHNICAL  
**Affected sections:**

- §7.1.1 P3/P4
- §7.1.2
- §8.3.2
- §8.3.7 L-7
- §13

**Problem**

D-17 is divided into:

- D-17-DB.
- D-17-EXT.

The P4 transaction recomputes D-17-DB, while D-17-EXT is compared at P3.

The document acknowledges that external components may change between P3 and P4.

The same-session-window rule minimizes this interval, but it does not technically prevent an external platform configuration change during that interval.

Relevant external components include:

- PostgREST exposure.
- Platform service roles.
- Scheduled-job visibility and configuration.

**Consequence**

The database transaction can pass its in-transaction D-17 check even though the external portion of the API execution boundary has changed since P3.

This is a residual security-boundary consistency risk.

**Required remediation**

Define an enforceable control for the P3-to-P4 interval.

Possible acceptable approaches include:

- A documented platform configuration freeze with an accountable owner and evidence.
- A separately reviewed attestation immediately before P4.
- Another independently reviewed mechanism that demonstrates the external configuration remained unchanged.

A mere statement that the operations occur in the same session window is insufficient as proof that external configuration cannot change.

Until the control is accepted, the external portion of PC-17 must remain visibly OPEN or BLOCKED.

---

## 6. C42 Conditions and Migration Drafting Readiness

### C-1 — Independent review of Revision 4

**Status: NOT SATISFIED.**

C42 required a fresh independent review of the next revision.

C46 has been performed, but its verdict is FAIL.

Revision 4 is therefore not accepted.

### C-2 — Read-only Development evidence

**Status: NOT SATISFIED.**

Still required:

- Separate Founder authorization.
- M0-draft.
- E-01…E-19.
- Complete E-17 and E-18 datasets.
- D-17 and D-18 initial digests.
- Reachability matrix.
- PC-01…PC-18 PRE-EV evaluation.
- PC-E.
- Precondition Evaluation Record.

No Development database access is currently authorized.

### C-3 — D-C41-01 and D-C41-02

**Status: OPEN.**

These decisions must be made using the required evidence.

No decision is made or implied by C46.

### C-4 — D-C43-01

**Status: OPEN.**

The Founder must decide whether TRIGGER, TRUNCATE and/or REFERENCES should be revoked from `service_role` or other relevant non-governance roles.

No revocation is authorized or implied.

### P0 — Evidence phase

**Status: NOT AUTHORIZED.**

P0 requires separate Founder authorization for read-only Development access.

Even after C46 is remediated, P0 must not start without that authorization.

**Migration drafting remains NOT AUTHORIZED.**

---

## 7. TR-01 — D03 Test Plan Binding

C45 correctly identifies that D03 still references Revision 3.

The decision to defer re-binding is acceptable only under the following strict condition:

**No IM case may be executed using the existing Revision 3 reference.**

Before any IM execution:

1. The design revision must first be independently accepted.
2. D03 must be re-bound to the accepted C39 revision.
3. The changed test-plan reference must receive consistency review.
4. The exact test-plan blob must be recorded.
5. Only then may the relevant IM cases begin under separate authorization.

TR-01 remains OPEN.

It is not a reason to execute tests early.

---

## 8. Governance Assessment

The following states remain unchanged:

| Item | C46 status |
|---|---|
| C40 review | FAIL |
| C42 review | PASS WITH CONDITIONS |
| C44 review | FAIL |
| C45 remediation | Submitted |
| C46 review | FAIL |
| Gate A | NOT PASSED |
| Gate B | NOT PASSED |
| D03 | OPEN |
| D-C41-01 | OPEN |
| D-C41-02 | OPEN |
| D-C43-01 | OPEN |
| CA-01 | OPEN |
| Cloud Adapter | BLOCKED |
| Migration drafting | NOT AUTHORIZED |
| Development DB access | NOT AUTHORIZED |

No Founder decision has been made or implied.

In particular:

- No `service_role` TRIGGER revocation.
- No TRUNCATE revocation.
- No REFERENCES revocation.
- No decision on ENABLE versus ENABLE ALWAYS.
- No acceptance of the enforcement-boundary interpretation.

---

## 9. Scope and Limitations

C46 performed:

- Read-only review of the supplied C39 Revision 4.
- Review of C44 and C45 documentation.
- Git blob verification.
- GitHub commit, branch and tree verification.
- Read-only comparison of C43 and C45 commit metadata.
- Static review against PostgreSQL 17 documentation.

C46 did not perform:

- SQL execution.
- Supabase access.
- Development or Production database access.
- Live schema or ACL inventory.
- Migration creation or modification.
- Runtime or integration testing.
- Cloud Adapter implementation.
- Repository modification.
- PR, merge or deployment.

PostgreSQL documentation and catalog semantics are not runtime evidence for the Development project.

No Gate A or Gate B evidence is established by this review.

---

## 10. Final Decision

**C46 VERDICT: FAIL**

C39 Revision 4 is not accepted for migration drafting.

The original C44 defects have been addressed substantially, but the D-17 function-definition digest is not yet complete enough to support the claimed execution-boundary integrity.

The P3-to-P4 external configuration gap also requires an explicit control.

### Required next action

Proceed with **C47 — C39 Revision 5 Documentation Remediation**, limited to:

1. C46-H-01: complete D-17 function-definition coverage.
2. C46-M-01: external component consistency between P3 and P4.
3. Recheck the related E-17 datasets, PC-17, serialization and traceability.
4. Preserve all existing governance restrictions.

C47 must remain documentation-only unless the Founder separately authorizes a different scope.

**No migration drafting. No database access. No Cloud Adapter.**

---

**Independent reviewer decision:** FAIL  
**Next review:** C48 — Independent Review of C39 Revision 5.
