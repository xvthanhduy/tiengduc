# SIERRA Calendar V1 — C12 D01 Whitespace Normalization Decision Proposal

**Status:** PROPOSAL — OWNER DECISION REQUIRED  
**Repository:** `xvthanhduy/tiengduc`  
**Branch:** `feature/sierra-calendar-cloud-v1`  
**Scope:** D01 canonical trimming semantics only  
**Database access / SQL execution:** NOT USED  
**Cloud Adapter implementation:** NOT AUTHORIZED

## 1. Purpose

C12 resolves the ambiguity recorded as C10-SQL-01 and carried forward by C11: the contract says text is trimmed, JavaScript's `String.prototype.trim()` removes a defined Unicode whitespace set, while the draft SQL uses one-argument `btrim(text)`, which trims ordinary U+0020 spaces by default.

This document proposes an exact cross-layer rule for owner approval. It does not change the contract's behavior, SQL constraints, application code, database state, or implementation authorization.

## 2. Current source facts

The current contract requires canonical trimmed values for:

- Calendar event `title`;
- Learning plan `title`;
- Learning plan `source`;
- non-null Learning plan `target`.

The draft SQL currently checks these values using `column = btrim(column)`, with the default trim character. The contract also requires the adapter to trim before write. C10 correctly identified that these statements do not yet define one shared Unicode whitespace invariant.

Relevant current source:
- `docs/calendar/cloud-data-contract-v1.md` — title/source/target rules.
- `supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql` — constraints `learning_plans_title_length`, `learning_plans_source_length`, `learning_plans_target_length`, and `calendar_events_title_length`.

## 3. Proposed D01 rule — candidate for approval

**Proposal D01-P1:** Define trimming as removal of the contiguous leading and trailing code points in the ECMAScript `String.prototype.trim()` whitespace set, while preserving all whitespace code points inside the string.

For clarity, the proposed explicit set is:

- U+0009 CHARACTER TABULATION;
- U+000A LINE FEED;
- U+000B LINE TABULATION;
- U+000C FORM FEED;
- U+000D CARRIAGE RETURN;
- U+0020 SPACE;
- U+00A0 NO-BREAK SPACE;
- U+1680 OGHAM SPACE MARK;
- U+2000 through U+200A;
- U+2028 LINE SEPARATOR;
- U+2029 PARAGRAPH SEPARATOR;
- U+202F NARROW NO-BREAK SPACE;
- U+205F MEDIUM MATHEMATICAL SPACE;
- U+3000 IDEOGRAPHIC SPACE;
- U+FEFF ZERO WIDTH NO-BREAK SPACE (BOM).

This is an explicit code-point definition, not a locale-dependent category rule. It deliberately does not include U+0085 NEXT LINE or U+180E MONGOLIAN VOWEL SEPARATOR.

### Expected normalization

- Remove any run of listed characters at the beginning and/or end.
- Preserve listed characters occurring between non-whitespace characters.
- Do not normalize internal whitespace, collapse runs, change case, apply Unicode NFC/NFD, or remove other format/control characters.
- After trimming, apply the existing field-specific non-empty and length checks. Length remains PostgreSQL `char_length` at the database boundary; this proposal does not redefine length counting.

## 4. Proposed enforcement boundary

**Proposal D01-P2:** Enforce the same exact set in both the browser adapter and PostgreSQL constraints.

Reason: the current table grants authenticated users direct table operations. If only the adapter normalizes text, another authenticated client can write directly and bypass the canonical-text rule. RLS proves row ownership; it does not prove normalization.

Implementation design, pending approval and independent review:

1. Adapter: use the platform's ECMAScript trim operation, with a shared test corpus proving the approved set.
2. PostgreSQL: replace reliance on default one-argument `btrim(text)` with an explicitly supplied trim-character set (or an equivalently reviewed deterministic expression) matching the approved code points exactly.
3. Keep the adapter's normalization and the database's rejection check conceptually separate: adapter normalizes user input; database rejects non-canonical direct writes. Do not silently rewrite database input in a trigger.
4. Do not modify the existing migration in C12. A later implementation change must update the contract and SQL together and receive its own review.

## 5. Shared conformance test corpus

The following cases should be run identically in JavaScript and PostgreSQL after D01 approval. “Expected” describes the normalized result.

| Case | Input (code points) | Expected |
|---|---|---|
| ordinary spaces | U+0020 + `Sierra` + U+0020 | `Sierra` |
| tab | U+0009 + `Sierra` + U+0009 | `Sierra` |
| line endings | U+000D U+000A + `Sierra` + U+000A | `Sierra` |
| NBSP | U+00A0 + `Sierra` + U+00A0 | `Sierra` |
| Ogham | U+1680 + `Sierra` + U+1680 | `Sierra` |
| Unicode spaces | U+2000 + `Sierra` + U+200A | `Sierra` |
| narrow NBSP | U+202F + `Sierra` + U+202F | `Sierra` |
| ideographic space | U+3000 + `Sierra` + U+3000 | `Sierra` |
| BOM | U+FEFF + `Sierra` + U+FEFF | `Sierra` |
| mixed edges | U+0009 U+00A0 + `Sierra` + U+3000 U+000D | `Sierra` |
| internal whitespace | `Sie` + U+00A0 + `rra` | unchanged |
| non-listed NEL | U+0085 + `Sierra` + U+0085 | unchanged |
| non-listed U+180E | U+180E + `Sierra` + U+180E | unchanged |
| empty after trim | U+0020 U+00A0 U+3000 | empty; rejected by non-empty fields |
| whitespace-only title/source/target | each approved whitespace code point alone | empty; rejected where non-empty is required |

The test suite should additionally include every individual code point in the proposed set at both edges, combinations in different orders, and a control showing that interior characters are preserved.

## 6. Alternatives and trade-offs

| Option | Description | Assessment |
|---|---|---|
| A — D01-P1 + P2 (recommended) | Exact ECMAScript trim set, enforced in adapter and DB | Predictable browser behavior; direct writes remain subject to the same invariant; requires explicit SQL character set and conformance tests |
| B — U+0020 only | Define “trim” as ordinary ASCII space only in both layers | Simpler SQL, but diverges from normal JavaScript `trim()` expectations unless adapter deliberately stops using it |
| C — adapter-only normalization | Adapter trims; DB validates only ordinary spaces or does not enforce full Unicode set | Not recommended: direct authenticated writes can bypass the full invariant |

No option is approved by this proposal.

## 7. Exact owner decision requested

Please approve or reject each item independently:

- **D01-A:** Approve the explicit ECMAScript whitespace code-point set in section 3, or choose Option B / provide a different exact set.
- **D01-B:** Require database enforcement of the same set for direct authenticated writes (recommended), or explicitly accept adapter-only enforcement and its bypass risk.

Until both decisions are recorded:

- do not change SQL normalization behavior;
- do not implement Cloud Adapter trimming;
- do not claim D01 is resolved;
- do not apply the migration or access any database.

## 8. C12 outcome

C12 has converted the vague phrase “trim leading/trailing whitespace” into a reviewable, exact candidate policy and a shared conformance plan. **D01 remains OPEN pending owner decision.** This is a decision proposal, not a PASS, implementation approval, or database execution approval.
