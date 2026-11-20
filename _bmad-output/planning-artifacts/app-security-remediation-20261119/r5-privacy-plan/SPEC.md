---
id: SPEC-app-security-remediation-20261119-r5-privacy-plan
companions: [current-behavior.md, copy-policy.md, copy-inventory.md, implementation-test-brief.md]
sources: []
---

# Accurate Android privacy and deliberate feedback

## Why

Settings currently makes a universal location claim contradicted by its export and share behavior. R5 corrects that disclosure, provides an offline policy and wires the founder-confirmed public contact. INF-01 remains MEDIUM; this planning commit fixes no product finding.

## Capabilities

- **CAP-1**
  - **intent:** Users can understand where journal data and chosen copies go and what local deletion actually removes.
  - **success:** R5-AC1/2/3/5 map to accurate short About copy, accessible offline policy, identical hosting-ready policy and source-to-proof records in the companions.
- **CAP-2**
  - **intent:** Users can deliberately contact the confirmed feedback destination without automatic disclosure of their journal.
  - **success:** R5-AC4/6 prove one recipient-only mail intent per tap and intact record/draft on every handoff outcome; owner inbox arrival and public hosting remain separately pending.
- **CAP-3**
  - **intent:** Android privacy work preserves later iOS security obligations and factual adult journal presentation.
  - **success:** R5-AC7 retains the numeric SecureStore deferral, full presentation inventory and minimal evidenced wording correction without changing palate thresholds or asserting store compliance.

## Constraints

- Scope is helper story 8.105, request `app-security-remediation-20261119-r5`, revision 3. The committed parent SPEC's R5-AC1–7 remain binding with the later deletion correction; exact authority and source hashes are in `current-behavior.md` and `source-bindings.json`.
- Source is `2fcaa4f6124aae5edb8a5ee7a931634689a933b3`, tree `d218bf6c18ae20e6d03e6ed8d2bba14f82ef02d5`. PR #751 is merged at `040a1ebf17d32019b1ab9fb33bce30b7d17556a8`, but is NOT an ancestor of this assigned branch. Parent must reconcile that dependency before product copy advertises deletion. Do not implement deletion again or alter source history in this planning leaf.
- CONTACT-1 is the exact address in frozen root authority line 1, never reproduced or encoded here. Product/policy/fixture wiring must use that exact value and hook-safe, path-and-literal-scoped PII allowances.
- One short About body cell; caps headings and spacing retained. Policy access is an explicit user tap, merged accessible link, one no-param `/privacy` push. New route is outside tabs, back-only, one ScrollView, token-styled, offline and without data mutations.
- Policy distinguishes encrypted local storage from plaintext full files, built-in text sharing from user-edited content, and local deletion from independent copies. No iOS device-only, guaranteed cache erasure, native/signed-candidate or recipient deletion claim.
- Preserve R1–R4 behavior, storage/schema/dependencies, externalized copy discipline, frozen suites and earlier outcome amendments. Re-pin only explicitly identified INF-01/R5/INF-02 expectations with recorded reasons.
- The only writes in this phase are this folder's plan/memlog/companions. Parent owns registration, reviews, lifecycle and all subsequent implementation. All later tests use existing truncated wrappers with authoritative positive totals.

## Non-goals

- No product code, scanner modification, test authoring/execution, canonical story/sprint change, framework/configuration/skill change, primary-checkout write or R1–R4 repair.
- No device access, networking, email sending, hosting/publication, release delivery, account/backend, telemetry, legal/store classification, age wall or threshold redesign.
- No iOS code/build; no claim that initial host-observed 211 loop checks have retained raw full logs or qualify the final candidate.

## Success signal

The parent receives a committed, bounded implementation/test brief with exact current→new copy, complete policy cells, source-backed claim limits, AC-to-RED/proving cases, and hook-safe scanner sequencing. It can reconcile the deletion source and dispatch fresh execution leaves without rediscovery or invented external evidence.

## Open Questions

- **Candidate reconciliation:** the expected R5 HEAD lacks merged deletion. The parent must supply a reconciled source candidate and revalidate affected bindings before implementation. This is a source dependency, not a question about whether deletion is authorized or merged.
- Public policy URL/Console declarations, representative candidate evidence and owner-operated synthetic inbox arrival remain with existing external owners; no destination or completion is assumed.
