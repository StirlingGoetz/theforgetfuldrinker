# Purpose

- Own the Android-only accessibility-focus action for the capture distillery opener.

## Ownership

- This module owns its typed bridge, Android action and Expo registration/build metadata.
- Root DOX owns capture dismissal, containment, platform behavior and acceptance.

## Local Contracts

- Expose only `requestAccessibilityFocus(tag)` with named `FocusOutcome` results.
- Resolve the current tag through Expo `AppContext.findView<View>` on `Queues.MAIN`.
- Require active touch exploration, an accessible attached/shown target and visible attached/shown ancestors without `no-hide-descendants`.
- Return `already-focused` without another action; otherwise perform `ACTION_ACCESSIBILITY_FOCUS` once. Never announce or substitute a focus event/input focus.
- No permissions, runtime dependencies, retries, token API or backup-module changes.

## Work Guidance

- Capture dispatches directly from the closing React post-commit effect without JavaScript frame scheduling; verify current screen, closed picker and exact live opener ref before resolving its tag.
- Native checks cannot revoke an action queued before reopening reaches the native tree; preserve this unverified race boundary.

## Verification

- Existing `scripts/dev/test-unit.sh --render --filter=mobile` covers capture dispatch and cancellation; mocks do not prove TalkBack focus.
- Native registration/compilation and live Back, scrim, selection and reopen/unmount checks require a rebuilt candidate under the root device contract. An accepted action alone proves no sustained focus or speech.

## Child DOX Index
