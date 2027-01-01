---
type: epic
title: Friends Beta — Install, Use and Update on Android
parent: initiative-forgetfuldrinker
covers:
- R50
- R51
- R52
- R53
- R54
after:
- epic-build-tooling-the-foundation
- epic-foundation-a-trustworthy-app-that-opens
- epic-capture-log-a-pour-between-sips
- epic-recall-correction-find-it-fix-it
- epic-palate-proof-of-what-i-love
- epic-share-tips-frida-can-act-on
- epic-protection-never-lose-the-record
risk: high
status: in-progress
---

# Friends Beta — Install, Use and Update on Android

## Description

Invited friends can install The Forgetful Drinker from Google Play, keep their records through updates, and provide useful feedback. Delivers the private Android beta end to end: account/app setup, EAS store bundle and signing, candidate-specific release evidence, truthful store/privacy/support materials, restricted tester access, installation/update verification and operating instructions.

## Outcome

Invited friends can update the Android beta without losing records and report their experience.

## Requirements

- R1 (parent R50): Deliver a free, invite-only Android beta of The Forgetful Drinker through Google Play. Restrict eligibility to the founder's invited Google accounts; a non-Gmail address is valid when it is the tester's Google account. Keep the contact list outside Git. No public production release, open testing or audience expansion is authorized.
- R2 (parent R51): Produce a signed, production-style Android App Bundle with EAS, correct application identity, monotonically increasing Android version codes, and a reproducible build record. Prove normal Play installation and a subsequent data-preserving update. EAS internal distribution is not the Play Internal testing track; do not send an internal-distribution APK to Play as a store bundle.
- R3 (parent R52): Apply existing release checks to manual submission too. Reuse the recorded passing physical performance measurements, reconcile evidence against the selected release candidate, and verify saving/editing/deletion as applicable, draft continuity, encrypted local storage, backup/export/restore, accessibility, offline use and upgrades. Unsupported or stale evidence does not authorize release.
- R4 (parent R53): Prepare accurate app description, screenshots, privacy information, age/content-rating answers and a working support contact reflecting the actual candidate. Evaluate Google Play declarations against the real binary and dependencies, including the offline/no-telemetry contract. Use synthetic examples in screenshots. Distinguish mandatory Internal testing setup from fuller listing requirements for later tracks; retain the requested materials even when not required for the first internal test.
- R5 (parent R54): Give invited friends concise opt-in, installation, update and testing instructions, plus a simple feedback route. Explain using the same Google account in the opt-in page and Play Store, retaining backups, and the beta's limits. Prove access with an invited account and document the exclusion of non-invited accounts. Do not send invitations or feedback on the founder's behalf without the applicable explicit instruction.

## Constraints

Preserve the initiative's privacy, offline operation, accessibility and data integrity requirements. Keep test evidence separate from release authorization.

## Done when

- Establish the private-beta account and audience plan meets the acceptance criteria in ticket 1.
- Give beta users a working feedback route meets the acceptance criteria in ticket 2.
- Create a signed Android store build with durable update identity meets the acceptance criteria in ticket 3.
- Reconcile the passing performance evidence with release authorization meets the acceptance criteria in ticket 4.
- Verify records survive normal beta use and upgrades meets the acceptance criteria in ticket 5.
- Verify accessible, offline use on the Android candidate meets the acceptance criteria in ticket 6.
- Prepare truthful store materials and simple tester guidance meets the acceptance criteria in ticket 7.
- Deliver and verify the invited Google Play beta meets the acceptance criteria in ticket 8.

## Boundaries

Current Android distribution is restricted to invited friends through supervised Google Play Closed testing (Alpha). Historical references to Internal testing are superseded. No release, audience expansion or iPhone work follows from this migration.

## References

- Parent — `_bmad-output/initiative-forgetfuldrinker/initiative-forgetfuldrinker.md`
- Scope and original criteria — `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`, Epic 8

## Notes

Decision: 2027-01-01. Retain the six completed stories and move store readiness (8.7) to review. The [Alpha evidence and owner handoff](../../../implementation-artifacts/story-8-7-google-play-materials.md#closed-testing-alpha-evidence) supersede the earlier declaration inventory. The owner confirmed inbox delivery and personal review of the December 16 declarations before submission. The owner approved the eight build 27 phone screenshots as a specific exception to the fictional-data requirement (8.7-INT-001). The [listing comparison](../../../implementation-artifacts/story-8-7-google-play-materials.md#listing-comparison) confirms that only the final privacy wording changed. The revised disclosure and eight reviewed screenshots match build 27. The editor showed draft changes, so the review makes no claim about publication.

Decision: 2027-01-01. For the Play upgrade to build 27 only, the owner accepted retention of real pours in place of the fictional-record check (8.8-E2E-004). This resolves record preservation.

BMAD lists final delivery (8.8) as ready to start while 8.7 is in review. Its delivery criteria still require acceptance of 8.1–8.7 for the selected candidate. Verify both builds’ qualification and notice access, confirm invited installation identity and basic use, and verify authorized non-member exclusion. Complete the private cleanup inventory and final review. The existing Alpha rollout grants no authority for another release.

Retrospective optional.
