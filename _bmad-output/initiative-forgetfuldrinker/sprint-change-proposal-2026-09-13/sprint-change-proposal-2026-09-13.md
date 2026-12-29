---
type: report
title: Approved sprint change — Story 4.1 performance qualification
created: '2026-09-13'
---

# Approved sprint change — Story 4.1 performance qualification

Decision: **APPROVED by the founder, 2026-09-13**.
Mode: Batch, implementing the explicit user decision; no new scope approval inferred.
Classification: Minor direct adjustment to qualification timing; no product redesign or epic resequencing.

## 1. Issue and evidence

Story 4.1's functional Catalog implementation reached review, but the original ten-wave loop failed closed on the native scrolling budget. A focused follow-up fixed test-observer stalls; graphics experiments did not prove a speed fix. The retained final diagnostic is FAIL: three trials, 29 intervals, aggregate 23.563217483 ms against the strict 1000/60 ms budget. The historical result stays unchanged.

Founder authorization: “I authorize deferring performance qualification to a tracked pre-release requirement and merging story 4.1 with main”. This authorizes the timing change and merge after the other checks pass, not a performance PASS or a release.

## 2. Impact analysis

- Epic 4: Story 4.1 can complete/merge under the amended acceptance timing, unlocking its existing downstream dependencies (next story 4.2). No epic is added, removed, renumbered, or reprioritized.
- Later epics: no functional dependency or scope changes. RQ-4.1 remains a cross-cutting pre-release obligation regardless of later story completion.
- PRD NFR-11 / architecture AD-14: retain the speed budget, virtualization, batching, and no-per-row-I/O requirements. Add the explicit scheduling exception for Story 4.1 only.
- UX: no screen, flow, copy, interaction, accessibility, or design-system change. Existing page specifications and the UX bridge stay unchanged.
- CI/release: development integrity may accept the exact honest failed diagnostic under the owner decision; native diagnostic mode stays strict. Release mode rejects pending/unsupported qualification, including emulator/debug evidence. Dormant workflow definitions remain dormant during the owner-approved Actions pause.
- Data/security: no schema, stored data, key, dependency, runtime, or privacy change. Existing security and ARM cold-start obligations remain independent.

## 3. Chosen approach and alternatives

Direct adjustment is approved: record RQ-4.1, preserve evidence, split integrity from qualification, complete the other merge checks, then merge. Implementation effort is bounded gate/document/test work; performance risk persists until the release blocker closes. No completion date for qualification is invented; its deadline is before publishing.

Rollback is rejected: it would remove functional Catalog work without resolving the qualification problem. MVP reduction/target relaxation is rejected: the release performance requirement remains intact.

## 4. Specific approved edits

| Artifact | Before | After / rationale |
| --- | --- | --- |
| Story 4.1 AC5 / outcome | Failed qualification prevents merge/completion | Architectural/functional checks still required; qualification deferred to RQ-4.1; no performance PASS |
| Epics Story 4.1 | Performance qualification due at story gate | Add founder-approved pre-release timing; preserve all downstream story order |
| PRD NFR-11 / AD-14 / project context | Budget without this timing exception | Add narrow RQ-4.1 timing exception, not a changed budget |
| Root DOX | No authorized Catalog deferral | Record durable owner decision and distinct development/native/release gate contracts |
| Sprint status | Story in review; no named Catalog release item | Keep review until merge close; add open action item RQ-4.1; stamp done with merge close |
| Catalog gate / tests | Every honest native FAIL blocks integration | Default accepts only authorized, pinned honest deferred diagnostic; malformed evidence still fails; strict native and release modes cannot borrow this permission |
| Dormant release workflow | No Catalog-specific pre-publish gate | Run Catalog release qualification before publish; do not activate Actions |
| Tracker | No dedicated qualification obligation | JSON + Markdown RQ-4.1 owned by release owner, with evidence/closure checklist |

## 5. Handoff and success criteria

Developer child owns bounded gate/tests/dormant-release wiring. Main agent owns the approved records, dependency-aware validation, independent review, and merge. Release owner plus engineering/test architecture owns the future optimized physical-device collector, bottleneck remediation, candidate-bound evidence, and RQ-4.1 closure. A status-only tracker edit cannot authorize publishing.

Success now: other required checks pass, independent review finds no blocking issue, PR merges into main, story/sprint statuses agree on done, and RQ-4.1 remains OPEN. Success before release: supported physical-release qualification proves the unchanged target, is verified by the release owner, and all independent release gates pass.

## Checklist disposition

- [x] 1.1–1.3 trigger, core problem, evidence established.
- [x] 2.1–2.5 current/future epic impacts reviewed; no resequencing or new epic.
- [x] 3.1–3.4 affected PRD/architecture/performance clauses and release scripts identified; UX changes N/A. Targeted clause reads follow the repository context policy.
- [x] 4.1–4.4 direct adjustment selected; rollback and MVP reduction rejected.
- [x] 5.1–5.5 issue, impacts, approach, unchanged MVP, and handoff recorded.
- [x] 6.1–6.3 consistency and explicit user approval recorded.
- [x] 6.4 open release action added without replacing prior action items; story done stamp reserved for merge close.
- [x] 6.5 present and pre-release responsibilities defined.

The inaccessible GitHub issue-creation endpoint does not block tracking: the repository tracker and PR #640 are authoritative; credentials remain unchanged.
