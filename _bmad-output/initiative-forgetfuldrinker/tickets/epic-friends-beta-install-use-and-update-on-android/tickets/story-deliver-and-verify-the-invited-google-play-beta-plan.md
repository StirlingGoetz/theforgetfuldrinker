---
ticket: 8
type: story
status: in-progress
storyAcceptance: PENDING
v6_key: 8-8-deliver-and-verify-the-invited-google-play-beta
covers: [R1, R2, R3, R4, R5]
after: [1, 2, 3, 4, 5, 6, 7]
risk: high
baseline_revision: 6c0cbc7df71b514e65f616ee496baab90feb09cb
---

# Story 8.8: Deliver and verify the invited Google Play beta

The bounded local evidence package is prepared for parent verification and review. All six acceptance criteria remain **PENDING**. This record authorizes no release, upload, submission, invitation, account change or device action.

## Story and scope

As an invited friend, I want to install and update the beta directly through Google Play, so that I can test it without developer tools and keep my saved pours.

Requirements: BETA-FR1–BETA-FR5; BETA-NFR1–BETA-NFR5. Dependencies: 8.1–8.7 all complete on the selected candidate; private tester account inputs and release-owner final review. Parent evidence verifies seven uniquely joined done records and their delivery lineage. Completion of those stories does not qualify later build bytes.

Current distribution is invited Closed testing **Alpha only**. Internal testing below is preserved original wording, superseded by the current epic/entry boundary; it is not a staging instruction. Open testing, production and audience expansion remain outside scope.

The owner's January 1 decision accepts real-pour preservation during the actual Play update to build 27 in place of AC4's fictional-record leg. **Never repeat that update.** Independent qualification of both builds and all other obligations remain pending. Prior track code 26 does not identify the unknown prior phone version.

## Original acceptance criteria

- **Given** the candidate bundle and all required checks, **when** the release review is presented, **then** the exact app, track, version, artifact, invited audience and outstanding Console decisions are visible, **and** no upload/rollout bypasses mandatory evidence or an applicable explicit action-time confirmation.
- **Given** the approved Internal testing release, **when** it is uploaded and rolled out, **then** only the selected invited Google accounts are eligible, **and** production/open tracks remain inactive; processing/review delay or rejection is reported without claiming delivery.
- **Given** an eligible account and the opt-in link, **when** the app is installed from Play, **then** package/version/signing identity and a concise core-flow smoke check match the approved release, **and** an authorized non-invited-account check proves it cannot join/install the private test. Do not use an unrelated account or broaden the list to obtain a pass.
- **Given** a Play-installed beta containing known synthetic records, **when** a subsequent approved higher-version Play build is delivered to the same small invited scope, **then** in-place update and record preservation are verified from Play, **and** that build independently carries valid candidate evidence; the pre-Play update check alone does not prove Play delivery.
- **Given** successful delivery or a failed rollout, **when** the owner receives the operating handoff, **then** opt-in/support instructions, feedback triage, safe halt/removal-of-access limits, higher-version recovery and remaining issues are documented, **and** invitations are sent only if explicitly authorized; no rollback promise implies forced downgrade or recovery of already deleted local data.
- **Given** completion or interruption, **when** closeout runs, **then** no test helper/capture, temporary credentials, installer, staging bundle or unneeded scratch copy remains, **and** only necessary final build/evidence records are retained with exact paths; merged task worktrees and branches are retired under the existing guardrail.

## Verification & AC Proof

The [evidence handoff](../../../../../docs/story-8-8-alpha-evidence-handoff.md) separates source, binary authenticity, native differences, attribution, tested-build qualification and external acceptance. The [TEA brief](../../../../test-artifacts/test-design/test-design-story-8-8.md) preserves six scenario mappings, eleven risks and eight required independent roles.

| ID | Implementation / evidence | Executed check | Observed result |
|---|---|---|---|
| AC1 / 8.8-E2E-001 | Handoff: candidate identities and reuse limits; private exact-bundle receipts | Fresh source/bundle/ELF/compiled-notice assessment; retained authenticated receipt checks reused against newly matched bytes | PENDING: neither build independently qualified; final candidate review and notice attribution/access open. |
| AC2 / 8.8-E2E-002 | Retained Alpha record and owner-only next checks | No current Console execution | PENDING: historical availability is not a fresh Alpha/open/production observation. |
| AC3 / 8.8-E2E-003 | Installed identity, isolated basic use and non-invited exclusion check definitions | NOT VERIFIED | PENDING: no phone/account access or device mutation. |
| AC4 / 8.8-E2E-004 | Accepted real-pour update observation; separate build 26/27 qualification | Owner decision reused within its original scope | PENDING: preservation leg accepted; independent build qualification remains open. No repeat update. |
| AC5 / 8.8-INT-005 | Existing 8.7 guide/support/triage and final handoff checklist | Supplied guide and accepted support evidence inspected | PENDING: final operating handoff and owner receipt remain open. |
| AC6 / 8.8-INT-006 | Private task retention/cleanup inventory; eventual parent retirement | Owned scratch cleanup verified; final private inventory retained | PENDING: wider cleanup and post-merge retirement remain open. |

## Local preparation and limits

- [x] Preserve the original six ACs, numeric identity, requirements and dependencies; distinguish current Alpha scope and the accepted AC4 preservation leg.
- [x] Inspect source changes and existing support/operating guidance.
- [x] Finish bounded independent native, notice and source assessment with private input/tool bindings.
- [ ] Freeze the documentation candidate for the parent's capped metadata/publication/notice checks and eight fresh independent roles.
- [ ] Complete separately authorized owner checks and final operating handoff before acceptance.

Executable ATDD and automation are **N/A for this records-only change**: no product, schema, tool or executable surface is changed. Native/external acceptance obligations remain pending, not N/A. No formal review or broad test execution is claimed by this leaf. The parent owns frozen-candidate checks, independent review, acceptance and any later PR activity.

DOX pass: existing root rules own this documentation; no enduring contract, preference, ownership boundary or child index changes. Root and child indexes remain unchanged. The worktree/branch remain active for parent review and eventual ancestry-proven merged retirement.
