---
ticket: story-build25-android-attribution-and-performance
type: chore
status: done
title: Reconcile the signed Android candidate before testing
created: '2026-12-11'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** The signed Android candidate and its approved screenshots are available. Native attribution and the applicability of saved Pixel evidence need exact-build reconciliation.

**Approach:** Match retained build 25 to exact third-party sources and prepare a private accompanying notice packet without changing the signed bundle. Compare the saved measurements with the actual candidate inputs and record supported claims, unverified evidence and read-only Play Console status. Keep release and invitation holds and preserve the existing release gates.

</frozen-after-approval>

## Implementation Notes

- Use the prior exact signed-bundle and notice screen checks. Reuse the accepted saved Pixel measurements and retain the independent check of their admissible scope.
- Package the canonical existing notice, exact upstream additions and component-to-artifact mapping outside Git. A prepared packet does not establish receipt by testers.
- The tracked change is limited to this reconciliation spec and the Story 8.7 worksheet. There are no application or performance gate changes.

- Prepared build25-android-attribution.zip in the private candidate evidence. The archive preserves 20 byte-verified notice or license texts, an index with required credits, and the candidate and source manifest. Delivery remains a release task.
- Recorded the retained evidence and binary comparison in build25-saved-pixel-reconciliation.json. The ordinary code-10 and build-25 APKs reconcile to their own signed bundles. Those two ordinary artifacts differ in 10 ARM64 libraries and in whole DEX and Hermes digests. Their Catalog read module matches. The gate admits the November 16 measurements only for measured scope and refuses release qualification. The November 28 isolated code-10 archive is separately verified.
- Read Play Console's dashboard and Internal testing page. Internal history is empty. The dashboard shows privacy complete and three available or locked Internal tasks. Account-wide Play and Expo version history remain open. Computer Use was released and the owner confirmed visual cleanup.

## Review Triage Log

- Medium, patched. The worksheet attributes the three November 28 trials to the isolated re-signed code-10 package.
- Medium, patched. The AAB comparison is limited to the ordinary artifacts and records the unchanged Catalog read module.
- Medium, patched. DEX evidence is described by whole-file digests rather than by the identity of every bytecode instruction.
- Medium, patched. November 16 retained-measurement admission and November 28 historical archive checks are recorded separately.
- Medium, patched. The notice packet covers the identified gaps and must be tied to an authorized delivery path and verified recipient access before distribution.
- Low, patched. The worksheet links this reconciliation. The private build-25 evidence directory under .git/private-beta-build-host/story87-final-code25 contains build25-android-attribution.zip and build25-saved-pixel-reconciliation.json.
- Medium, patched. The worksheet keeps the account-wide Play and Expo version-code checks open.
