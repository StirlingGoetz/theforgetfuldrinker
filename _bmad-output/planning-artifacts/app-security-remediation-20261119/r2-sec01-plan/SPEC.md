---
id: SPEC-r2-sec01
companions: [acceptance-test-plan.md]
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
- Admit transport **bytes before decoding/full-file materialization**; size metadata alone and post-`File.text()` string checks cannot establish the bound.
- Producer free text (`name_override`, `notes`, `price_paid`) and flavor-array cardinality remain uncapped by fields; the whole-file transport budget still applies. Preserve existing per-ID/type/identity/timestamp bounds and taxonomy compatibility.
- This is unapproved planning only. Fresh independent readiness and architecture approval must bind exact plan, companion, architecture and transition-table hashes before ATDD. Expected architecture paths and measurable proposed limits are in the companion.

## Non-goals

- R1 repair or delivery; R3 committed-outcome/flag changes; R4 cache policy; R5 copy/privacy/feedback changes; schema/migration changes, new errors, dependency/network execution, installer/framework repair, device work or release qualification.

## Success signal

Candidate-bound hostile cases fail within the approved resource ceilings, leave real stored records and draft state unchanged, and emit no private input. Producer controls still restore faithfully. Independent acceptance remains required; no tests or implementation are delivered here.

## Assumptions

- The companion's explicit resource limits are proposals for independent approval, not measured passes or new field restrictions.

## Open Questions

- Confirm resource-admission rejection takes precedence when an otherwise unsupported-version file also exceeds depth/byte limits; preserve existing version-reason priority for admitted inputs.
- Project 017 admission and native provider behavior remain unverified; neither can be inferred from installed types or local port doubles.
