# Purpose

- Own the Android-only accessibility-focus action for the capture distillery opener.

## Ownership

- This module owns its typed bridge, Android action and Expo registration/build metadata.
- Root DOX owns capture dismissal, containment, platform behavior and acceptance.

## Local Contracts

- Expose only `requestAccessibilityFocus(tag)` with named `FocusOutcome` results.
- Resolve and retain the original opener view identity through Expo `AppContext.findView<View>` on `Queues.MAIN`; require initial attachment.
- Queue exactly one Android frame callback, which posts exactly one MAIN Handler task after that frame's `doFrame`/traversal returns. The frame callback itself is pre-traversal; it never performs the action.
- In the posted task, re-resolve the tag to the same original view and React context; recheck active touch exploration and all target/ancestor eligibility immediately before the sole action, with no intervening queued work.
- Require active touch exploration, an accessible attached/shown target and visible attached/shown ancestors without `no-hide-descendants`.
- Return explicit existing missing/not-ready/inactive/unavailable outcomes on failed eligibility, `already-focused` without an action, and `native-error` on scheduling failure; otherwise perform `ACTION_ACCESSIBILITY_FOCUS` once. Never announce or substitute a focus event/input focus.
- No permissions, runtime dependencies, retries, token API or backup-module changes.

## Work Guidance

- Capture dispatches directly from the closing React post-commit effect without JavaScript frame scheduling; verify current screen, closed picker and exact live opener ref before resolving its tag.
- Revalidate eligibility after native traversal; never use initial eligibility as permission for the delayed action. One MAIN post does not prove a later React commit or TalkBack arbitration has settled, and cannot detect reopen/blur state not yet in the native tree. A suspended/destroyed runtime may leave queued work and its Promise pending; no timeout/retry is promised.

## Verification

- Existing `scripts/dev/test-unit.sh --render --filter=mobile` covers capture dispatch and cancellation; mocks do not prove TalkBack focus.
- Native registration/compilation and live Back, scrim, selection and reopen/unmount checks require a rebuilt candidate under the root device contract. An accepted action alone proves no sustained focus or speech.

## Child DOX Index
