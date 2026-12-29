---
ticket: story-story87-internal-readiness
type: chore
status: done
title: Verify the Story 8.7 Internal testing handoff
created: '2026-12-11'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

Reconcile Story 8.7 and its existing listing worksheet against the retained signed build 25, merged ARM gate decisions, six approved images, hosted policy, declaration preparation and tester guide. Preserve evidence boundaries where exact copy approval, live Play validation, actual mailbox delivery or notice distribution is unavailable. Leave the Pixel untouched and leave all Play uploads, invitations, releases and declarations held. Keep private evidence outside Git.

</frozen-after-approval>

## Implementation Notes

- Story branch synchronized with PR 798. Both candidate evidence gates admitted the existing bundle and APK against traces from the separately signed, payload-equivalent lab APK. Default release, Play upload and tester invitation holds remain in force.
- Bundletool validated the signed AAB and verified its package, version and target SDK. JAR and APK signatures matched the pinned certificate. The six actual original screenshots matched their approval hashes and were 1080 × 2160 opaque RGB PNG.
- The anonymous hosted policy matched source. The private notice archive passed its ZIP integrity check and its candidate identities match the signed artifacts. Its delivery, the support inbox, exact listing-copy approval and app-specific Play release validation remain open.
- The change is local and documentation-only. The candidate, images, story acceptance criteria and sprint state are preserved. No release or device action was taken.

- The private candidate index is `candidate-provenance.json`. The reused evidence comprises `story87-owner-approved-assets.json`, `story87-guide-walkthrough.json`, `build25-arm-physical-evidence.zip`, `build25-arm-targeted-startup.zip` and `build25-android-attribution.zip` in the existing private build-25 evidence location. This pass reran signature and format verification, the archived-evidence gates, the actual screenshot hashes and an anonymous hosted-policy comparison to `website/privacy/index.html`.

## Review Triage Log

- Medium, patched. The measurement and the exact candidate admission now identify separate APKs, the physical target and the timed interaction route.
- Medium, patched. The asset handoff distinguishes listing audience across tracks from external promotion and reserves broader use for owner authorization.
- Medium, patched. The signing check distinguishes the retained upload certificate, Play registration, Play delivery certificates and compatibility with existing installations.
- Medium, patched. The Internal track feedback field and opt-in display are open, with actual inbox arrival tracked separately.
- Low, patched. The worksheet is owner-facing and the guide is rehearsed for future authorized tester delivery.
- Low, patched. The exact evidence references and fresh checks are named while private artifacts remain outside Git.
