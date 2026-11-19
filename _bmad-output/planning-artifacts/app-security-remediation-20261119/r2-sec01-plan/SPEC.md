---
id: SPEC-r2-sec01
companions: [acceptance-test-plan.md, ../r2-sec01-architecture/ARCHITECTURE-SPINE.md, ../r2-sec01-architecture/transport-validation-state-table.md]
sources: []
---

# R2 / SEC-01: bounded restore admission

## Why

Hostile selected backups can exhaust resources before restore validation: the current adapter reads the whole file, checks JavaScript string length, then validates potentially large nested arrays. Correct this existing safety obligation in helper story 8.102. Preserve SEC-01's audit HIGH / local MEDIUM distinction. This proposal fixes no finding by itself.

## Capabilities

- **CAP-1** — **intent:** reject hostile imports within bounded resources before replacement authorization. **success:** R2-AC1/2/5 demonstrate bounded byte admission, nesting, work and issue accumulation with zero real entries/draft/meta changes.
- **CAP-2** — **intent:** restore producer-compatible backups within the transport budget. **success:** R2-AC3 preserves free text and custom/retired flavors verbatim without truncation or a new flavor-count cap.
- **CAP-3** — **intent:** retain an exact dependency disposition. **success:** R2-AC4 has Project 017 admission for Zod 4.6.6 or an explicit unresolved GHSA-mrhx-c7xc-m3w5 gap alongside bounded validation.

## Constraints

- Implement only R2-AC1–5 in the companion; inherit FR-48/NFR-14 and existing Epic 8 requirements. Preserve dependencies, later-story statuses, all freeze suites, version/count/key/unique-ID/meta checks, confirmation and existing copy/ERR surfaces.
- Admit transport bytes before decoding/full-file materialization. Adopt frozen architecture AD-1–6, T01–26/P01–06 and its single shared resource schedule S1, reproduced in the companion: B=33,554,432 inclusive, C=65,536, D=4/root depth1; no competing limits. The approved a+c [evidence amendment](../r2-sec01-resolution.md) changes only the explicitly mapped size/partition matrix and definitions-only SDK preload; original one-byte-B remains FAILED/unqualified, original S1/all-partition timing unproven.
- Precedence is byte/resource admission → successful close → strict decode → string-byte/depth checks → parse/root-object admission → present unsupported version → key/row semantics. Resource, decode, depth, malformed JSON and missing-version failures are generic; admitted version2 with bad keys/rows retains the existing version reason.
- Preserve leading BOM with fatal:true/ignoreBOM:true streaming decode and flush: native EF BB BF/direct U+FEFF remain generic invalid JSON, never stripped/trimmed. Literal U+FEFF inside producer strings remains valid/verbatim. Decode/depth refusal encounters an already-closed handle, without another close.
- S1 preserves both work ceilings and selects 384 MiB incremental peak total RSS as an explicit observable replacement for the unobservable 384 MiB incremental peak-JS-heap proposal; the prior 512 MiB RSS outer ceiling and 5,000 ms stay. Sampled heap/external are diagnostic only. Exact host/runtime, baseline/peak and RED rules are in S1; no peak-heap certification or measured feasibility is claimed.
- Producer free text (name_override, notes, price_paid) and flavor-array cardinality remain uncapped by fields; the whole-file transport budget applies. Preserve per-ID/type/identity/timestamp bounds, unknown nonblank types and unknown/custom/retired IDs, exact stored facts and taxonomy compatibility.
- Latest actual user Process2 order, after independent admission: executable ATDD RED → ONE initial bounded automation pass using a fresh skill → implementation. This overrides the generic after-implementation placement. Never repeat the initial pass or omit fresh skill/assurance to fit remaining four approvals; if supported progression cannot fit, return an exact checkpoint without fabricated acceptance/ruling.
- This is an unapproved planning correction. Fresh independent readiness and architecture judgments must bind the corrected six documents and source/DOX hashes before ATDD. Failed readiness and earlier attempts remain evidence; no self-approval.

## Non-goals

- R1 repair or delivery; R3 committed-outcome/flag changes; R4 cache policy; R5 copy/privacy/feedback changes; schema/migration or producer-format changes, new errors, dependency/network execution, installer/framework repair, device work or release qualification.

## Success signal

Candidate-bound hostile cases fail within S1's reviewed ceilings, leave real stored records and draft state unchanged, and emit no private input. Valid under-B producer controls restore faithfully; resource refusal on them is RED. Independent acceptance remains required; no tests or implementation are delivered here.

## Open Questions

- Future resource feasibility, actual native/provider/Hermes behavior and Project 017 dependency admission remain unverified. S1's author-selected decisions resolve the earlier depth, precedence, BOM and measurement-selection questions; independent approval remains pending.
