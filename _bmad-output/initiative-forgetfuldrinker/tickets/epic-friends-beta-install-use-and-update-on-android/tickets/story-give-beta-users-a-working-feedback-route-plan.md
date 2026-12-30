---
ticket: 2
type: chore
status: done
baseline_revision: d3b2905c9cc971b4a6f0de4d0f54e2d26f969d96
---

# Story 8.2: Give beta users a working feedback route

Original build status: done

## Story

As a beta tester,
I want the app's feedback action to reach a real support destination,
so that I can report problems without losing my record or exposing it unexpectedly.

Requirements: BETA-FR4, BETA-FR5; BETA-NFR1.
Dependency: Story 8.1 support destination confirmed; its canonical record is done and records authorized support inputs privately. No new contact or account decision is required here.

## Acceptance Criteria

1. **Given** the founder-approved support destination, **when** Settings → Send feedback is used, **then** the existing OS-owned mail action addresses that destination instead of the placeholder, **and** no automatic send, telemetry, private notes, price or backup attachment is introduced.
2. **Given** cancellation or no suitable mail app, **when** the handoff does not complete, **then** the record remains intact and the existing calm failure behavior remains, **and** tester instructions include a usable fallback contact route.
3. **Given** the project's secret/PII and copy rules, **when** the public release contact is configured, **then** its intentional public status and approved storage mechanism are documented without weakening broad scans or logging personal tester contacts, **and** focused existing checks prove the address/configuration and handoff behavior.

## Tasks / Subtasks

- [x] Create canonical readiness context and move only this sprint entry from backlog to ready-for-dev (AC1–AC3).
- [x] Map prior R5 delivery and actual host composer/cancellation evidence without changing executable behavior (AC1–AC3).
- [x] Reconcile existing implementation records through ready-for-dev → in-progress → review, preserving original evidence and recording the no-new-executable-surface ATDD/automation exception (AC1–AC3).
- [x] Parent validates dependency-proven evidence reuse and completes required independent review, acceptance and remaining lifecycle steps (AC1–AC3).
- [x] Parent reconciles story/sprint done after verified candidate merge and passing post-merge checks; final bookkeeping merge and retirement remain recorded in the private terminal ledger.

## Dev Notes

### Scope and existing behavior

This is a records-only story preparation: R5 already delivered the approved destination and stateless core Linking handoff. Preserve one recipient-only CONTACT-1 mailto per tap, including repeated pending taps, no preflight, empty private payload, silent rejection and unchanged record/navigation state. Keep existing Settings, bundled copy, privacy documentation, exact public-contact scanner allowance and broad secret/PII controls unchanged. No library, schema, dependency, product, infrastructure or security change is needed.

Only this canonical story and `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` are writable. Preserve all other sprint entries, comments and `action_items` verbatim. No new ATDD or automation is needed because this delta introduces no executable surface; no durability/concurrency transition is introduced. No tests, devices, Metro, infrastructure, security or performance reruns are authorized to this leaf. Existing required parent verification and independent judgment remain separate obligations.

### AC-to-evidence mapping

| AC / strategy row | Evidence and exact boundary |
|---|---|
| AC1 / 8.2-COMP-001; E8-R07, E8-R10 | R5 P05/P06 and existing Settings recipient-only assertions establish configuration, per-tap dispatch and payload exclusions. HOST receipt H below supplies actual app-origin Gmail composer observation twice: one CONTACT-1 recipient chip, blank subject/body, zero attachments, Send untouched. No message delivery is claimed. |
| AC2 / 8.2-COMP-002; E8-R10 | R5 P11/P12 and existing real-SQLite pending/resolved/rejected/no-handler/simulated-return checks support calm failure and preservation. H supplies actual cancellation/return preserving the SAME synthetic Catalog row digest, repeat handoff and owned fixture/draft cleanup. Native no-handler behavior remains lower-level evidence, not a new device observation. Retained root/HOST tester-guide relay: use Settings → Send feedback, or contact CONTACT-1 directly from the tester's own mail app; tester chooses content, without attaching tasting notes or backups. Private guide was not opened or rewritten by this leaf. |
| AC3 / 8.2-INT-003; E8-R07, E8-R10 | Prior R5 documentation and P13 establish intentional public-contact authorization/storage and exact four-path scanner allowance with real-hook 4-positive/21-negative controls. No contact literal or tester identity is copied here; CONTACT-1 remains symbolic. Broad scans and copy rules are unchanged. |

### Evidence provenance and supersession

Private evidence base B: `/workspace/.git/implementation-loop-015/private-google-play-beta-20261117/release-20261125/signed-android/`.

- H: `B/gmail-ready-20261126/host-avd-feedback.json`, SHA256 `8b8684651c6d2d6c62a21b0321e2f56f5513c2a49bdad62b01b1c31339c8b0c5`, observed 2026-11-26T07:26:44.053179+00:00. Receipt source: `ff024d619268514f41c22892d7e89df1637e1ba9`; checkout-bound Android bundle SHA256 `f6a2be17a04ce67e27e90ac55b09ad022c8e4dc3399c6655ae76483518684ff1` (9,320,702 bytes; observedAppBundle true).
- Native carrier remains debug source `0af02ca661c0f52378f7773b38fac80524539c41`, APK SHA256 `3e651192089ca10b7744dc9f04f2a459bc9a6446a6b11a9a5b1bb827b1389591`. Planck's compatibility proof records 112 unchanged native/build input entries with manifest SHA256 `29b0c0ee4d99efa13022dc7dddcdcf1c03f181657ca72e6d153125777f9b8e59`. This is debug carrier plus source-bound JS evidence, not a newly built R5 APK or signed store candidate.
- H observed the owned `Pixel_9_Pro_XL_015` AVD; two app-origin Gmail composer trials returned to Settings with the same row digest. The UI-created fixture was removed by confirmed single-entry deletion and absence verified. Drafts were discarded, original reverse and foreground restored, transient device XML absent, owned Metro group stopped, no send or physical-device contact.
- Historical records in `B/story8-2-prior-delivery-01a21597/`: `lorentz-readiness-result.json`, `planck-native-compatibility.json`, `mcclintock-native-oracle.json`, `final-readiness-handoff.json`. Their missing-composer/cancellation statements describe the earlier evidence state. H supersedes those pending statements only; their findings, source provenance and limitations are retained unmodified.
- `B/story8-2-readiness-01a216b1/tea-acceptance-assessment.json` likewise predates H. Its proposed minimal recovery is now supported by actual composer/cancellation evidence; this story does not relabel that blocked assessment as an independent passing review.
- Original R5 executions remain bound to candidate `419c74c2bac2e82627f9e9684da453e4b387111a`, landing `c476f82c4a7a409fcee9033d3f26aa33669183cf` and closeout `4210a6ce7138a27b4ced02a6361a7b6d5d21696d`: render 5,193 tests/116 suites; Node 1,120/172; focused 26/4; integration 92 steps. These are historical results, not freshly executed Story 8.2 results.

### Dependency-proven reuse proposal

Fresh read-only Git comparison found identical raw `git ls-tree -r` manifests at original R5 candidate and pinned `ff024` for Settings, bundled strings, `settings-privacy.render.test.tsx`, `settings-matrices-part16.render.test.tsx`, privacy claims/policy and `security/`: 16 entries, manifest SHA256 `2e8a9c7508f67443bb8b9a2f977f5f07e3f420336ab65fcd9b4ffa7c53e5a638`. Native compatibility is separately established by Planck and H. The proposed reuse covers those unchanged affected surfaces and original P05/P06/P11/P12/P13 assertions, not an unqualified fresh full-suite or current-ref security pass. This two-record delta preserves all executable inputs; parent must validate scope and receipt applicability before acceptance, retaining original commands, environments, hashes and counts.

### Project Structure Notes

Root `AGENTS.md` is the nearest owner; no child DOX covers these records. DOX pass leaves root instructions and both child indexes unchanged because no behavior, durable contract, ownership or hierarchy changes. No new boundary is created. Preparation entered ready-for-dev; the current lifecycle is recorded in Status. Evidence sufficiency does not itself complete the story.

### References

- Pinned `ff024`: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Story 8.2 (1497–1510), Epic 8 dependency/coverage (1615–1630).
- Pinned `ff024`: `_bmad-output/test-artifacts/test-design/test-design-epic-8.md`, 8.2-COMP-001/002 and 8.2-INT-003 (101–103), assumptions/interworking (195–216). Native composer proof supplements component checks; inbox delivery is outside the intent-only obligation.
- Pinned `ff024`: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-establish-the-private-beta-account-and-audience-plan-plan.md`, preparation closeout AC4 and downstream boundaries (159–181).
- Root `AGENTS.md`, R5 offline privacy and deliberate feedback; retained evidence pointers above own prior source and execution details.

## Dev Agent Record

### Agent Model Used

Registered worker `01a216d0-fe2f-77a1-bed8-9228b43d467d`; owner `01a216ca-7d6e-7693-8a93-521be9e87821`; rev251. Executor Codex, primary-medium, requested/configured `gpt-6.1-sol` / medium; observed model/effort, usage, turns, quota and wall time null. Nondelegating, exactly one skill: `/workspace/.agents/skills/bmad-create-story/SKILL.md`, explicitly invoked for exact Story 8.2. Activation resolved English output with no prepend, append or persistent facts.

### Debug Log References

Private receipts H and B above; no new execution log or machine review packet created. No loop-ledger writes.

- 2026-11-26: registered implementation worker `01a216e0-1fa3-7743-8c8a-c4e9f64cae1f`, rev259, owner `01a216ca-7d6e-7693-8a93-521be9e87821`, epic root `01a216c8-7f3a-7ac0-86cf-bf53b1104ff1`. Codex primary-medium, requested/configured `gpt-6.1-sol` / medium; observed model/effort, usage, turns, quota and wall time null. Exactly one installed skill: `/workspace/.agents/skills/bmad-dev-story/SKILL.md`; nondelegating. Activation resolved English/expert with no prepend, append, persistent facts or completion hook.
- Entered in-progress from ready-for-dev in both records at the captured baseline. Scope is lifecycle reconciliation of existing R5 delivery; parent retains evidence-reuse validation, independent review, ruling and merge close. No new executable surface: the authorized ATDD/automation exception applies; no test, device, Metro, infrastructure, security or performance execution occurred.

### Completion Notes List

- Context analysis completed within the registered bounded scope; canonical developer guide created. R5 product delivery reused, no product edit or new test execution.
- Current readiness removes the earlier pending native composer/cancellation gap using H while retaining every original receipt.
- Records reconciliation completed through separately committed in-progress and review states. H is the actual passing HOST composer/cancellation evidence; no HOST observation remains pending. Original R5 candidate/merge provenance and render 5,193/116, Node 1,120/172 and integration 92 results remain historical, with no fresh execution claim.
- Only these two records changed. No new executable surface required ATDD or automation; no product, test, device, Metro, security, performance or infrastructure rerun occurred. The implementation handoff left parent record validation, independent reviews/ruling and merge close unchecked; the verified merge close below records their subsequent completion. DOX pass leaves root `AGENTS.md` and its index unchanged because contracts and hierarchy are unchanged.
- No store, iOS, assistive-technology/spoken-output, representative-ARM, inbox-arrival, hosting, rollout or release claim. Existing Pixel performance results and release gates remain unchanged; invited free Android audience only.
- Parent owns independent review, aggregation, required candidate validation, ruling, publishing, merge, done reconciliation and retirement. This leaf does not select another story.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-friends-beta-install-use-and-update-on-android/tickets/story-give-beta-users-a-working-feedback-route-plan.md` (canonical readiness context and implementation lifecycle reconciliation).
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (only Story 8.2 ready-for-dev → in-progress → review in this implementation phase).

## Change Log

- 2026-11-26: Reconciled existing R5 implementation records from ready-for-dev through committed in-progress to review; preserved HOST supersession and original evidence provenance. Independent review, acceptance and merge close remain parent-owned and unfinished.

## Verified merge close

- Candidate `1177505a520fb486df03c029cb79ef62e58916ea` merged in PR #768 as `49a4950cd19de43ea897945fca9f819dce2bdd80`; both parents and exact candidate ancestry were verified against refreshed `origin/main`.
- Independent code/acceptance, test-quality and traceability reviews were clean; the independent project release judge accepted the exact candidate. No remediation wave was needed; one completed ruling.
- Candidate and post-merge applicable records checks each passed 13 tests in one suite, with no failures or skips. Historical R5 and HOST evidence retains its original source, environment, commands and limits; no new full build, security, device or release qualification is claimed.
- Private terminal review/validation/ruling archive: `.git/implementation-loop-015/private-google-play-beta-20261117/release-20261125/signed-android/story8-2-review-01a216ed/`. Mechanical done reconciliation is committed only after verified candidate merge; final branch/worktree retirement follows its bookkeeping merge.
- Root `AGENTS.md` and Child DOX Index remain unchanged: this record reconciliation changes no durable product contract, ownership or hierarchy. Existing downstream store, inbox, iOS and release boundaries remain in force.


## Original story contract

As a beta tester,
I want the app's feedback action to reach a real support destination,
So that I can report problems without losing my record or exposing it unexpectedly.

**Requirements:** BETA-FR4, BETA-FR5; BETA-NFR1.
**Dependencies:** 8.1 support destination confirmed.

**Acceptance Criteria:**

- **Given** the founder-approved support destination, **when** Settings → Send feedback is used, **then** the existing OS-owned mail action addresses that destination instead of the placeholder, **and** no automatic send, telemetry, private notes, price or backup attachment is introduced.
- **Given** cancellation or no suitable mail app, **when** the handoff does not complete, **then** the record remains intact and the existing calm failure behavior remains, **and** tester instructions include a usable fallback contact route.
- **Given** the project's secret/PII and copy rules, **when** the public release contact is configured, **then** its intentional public status and approved storage mechanism are documented without weakening broad scans or logging personal tester contacts, **and** focused existing checks prove the address/configuration and handoff behavior.
