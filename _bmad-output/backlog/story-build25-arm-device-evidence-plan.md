---
ticket: story-build25-arm-device-evidence
type: chore
status: done
title: Capture build 25 physical ARM performance evidence
created: '2026-12-11'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

**Problem:** Build 25 needs its own representative ARM startup and scrolling measurements. Its already installed local Pixel variant has byte-equivalent application payload and a separate signing identity from the selected upload artifact.

**Approach:** Use only a named temporary full Android user, exact installed code 25 and the project's deterministic 512-entry fictional backup. Preserve the owner and existing secondary users. Measure process-cold startup and a successful user action separately from first display. Run the three archived Catalog workloads with exact target/process provenance, and report formal gate limitations. Check live Play and Expo version history read-only. Keep uploads and invitations held.

</frozen-after-approval>

## Implementation Notes

- The installed code-25 APK digest and retained original benchmark archive match their saved identities. Captured the existing owner-backup digest without opening the journal.
- Expo displayed successful codes 10, 9 and 7, and failed codes 5, 3 and 1. Play's Internal track displayed no releases. The broader Bundle Explorer did not expose an artifact inventory.
- Existing release gates have no supported admission path for new ARM candidate evidence. Preserve their fail-closed behavior.

- The temporary full-user approach interrupted wireless debugging. Android removed the ephemeral user when the owner profile resumed. Used an independently signed lab package instead, with different package, provider and deep-link identifiers and OS backup disabled. The AAB-derived source APK and lab APK match all 1,191 non-manifest, non-signature entries. No owner app navigation or journal writes occurred.
- The pinned analyzer obtained one cold first-display event at 356.675 ms and no platform fully-drawn event. The device-side interaction observer measured a 1,268.654 ms upper bound to the actionable Settings endpoint from launch. This establishes the measured route and can inform a reviewed admission change.
- All three Catalog traces used the same ordinary 512-entry restore, twelve 750 ms swipes per trace and complete paired frame census. The per-trial limits were P95 no greater than 1000/60 ms and completion-deadline misses no greater than 1%. Late presentations were 2, 3 and 2, recorded separately from completion misses. P95 was 9.811632, 9.740411 and 10.020741 ms. Conservative completion misses were 2/1,207, 5/1,225 and 3/1,214, counting the larger of computed misses or platform late-finish flags.
- The private build25-arm-physical-evidence.zip contains the raw traces, queries, reports, isolation and cleanup checks. Both temporary packages and the fictional file were removed, and the owner APK and existing backup hashes matched their pretest values.
- The current startup and Catalog release gates remain fail-closed. Admission of a candidate-oriented trace and a reviewed interactive endpoint requires separate workflow work.

- Both release checks returned failure in release mode under the [existing release requirement](../../docs/catalog-performance-release-requirement.md). The committed startup fixture is an x86_64 diagnostic, and RQ-4.1 remains open. Official interactive startup and candidate admission are separate outstanding requirements. Release and invitations remain on hold.
- For exact provenance, use summary.json within build25-arm-physical-evidence.zip in .git/private-beta-build-host/story87-final-code25. It binds the source, signed AAB, derived APK, renamed lab APK and trace hashes. The private release artifact provenance remains the reference for the unchanged signed candidate.

## Review Triage Log

- Medium, patched. The worksheet identifies the measured artifact as a separately signed lab APK and keeps the manifest and signing boundary explicit.
- Medium, patched. The worksheet describes the device-side launch-to-endpoint upper bound and names the enabled destination control.
- Medium, patched. Both formal admission requirements remain open alongside the release and invitation holds.
- Medium, patched. The spec identifies the private source and full artifact digest chain for independent verification.
- Medium, patched. The worksheet states both per-trial limits and preserves the historical evidence's scope.
