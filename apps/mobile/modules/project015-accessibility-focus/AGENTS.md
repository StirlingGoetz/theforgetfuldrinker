# Purpose

- Own the Android-only accessibility-focus action for the capture distillery opener.

## Ownership

- This module owns its typed bridge, Android action and Expo registration/build metadata.
- Root DOX owns capture dismissal, containment, platform behavior and acceptance.

## Local Contracts

- Expose `requestAccessibilityFocus(tag, requestId)` with named `FocusOutcome` results and `cancelAccessibilityFocus(requestId)`. Capture allocates positive safe-integer IDs increasing across mounts for the shared JS-runtime/native-module lifetime; IDs must not be reused within that lifetime.
- Keep one MAIN-owned pending request. Cancellation invalidates its ID and all older IDs, including requests delivered later across the bridge; a newer request supersedes older pending work. An older cancellation leaves a newer request intact. Return `cancelled`/`superseded` without an action for obsolete requests.
- Resolve and retain the original opener view identity through Expo `AppContext.findView<View>` on `Queues.MAIN`; require initial attachment.
- Retain the existing Android frame callback→MAIN Handler task sequence for eligible live requests. The frame callback itself is pre-traversal and never performs the action; posting from it does not prove the relevant React commit, traversal or TalkBack arbitration has settled.
- Cancel/supersede/complete removes retained frame callbacks and MAIN tasks and uses a single-settlement guard. Module destruction marks requests inactive and posts pending cleanup to MAIN. A stopped event loop or destroyed JS runtime cannot guarantee delivery of cleanup or Promise outcomes; no timeout/retry is promised.
- In the posted task, require current pending identity, re-resolve the tag to the same original view and React context, and recheck active touch exploration and all target/ancestor eligibility. Recheck request identity immediately before the already-focused check and sole action, with no intervening queued work.
- Require active touch exploration, an accessible attached/shown target and visible attached/shown ancestors without `no-hide-descendants`.
- Return explicit existing missing/not-ready/inactive/unavailable outcomes on failed eligibility, `already-focused` without an action, and `native-error` on scheduling failure; otherwise perform `ACTION_ACCESSIBILITY_FOCUS` once. Never announce or substitute a focus event/input focus.
- No permissions, runtime dependencies, retries, repeated focus/speech or backup-module changes.

## Work Guidance

- Capture dispatches directly from the closing React post-commit effect without JavaScript frame scheduling; verify current screen, closed picker and exact live opener ref before resolving its tag. Reopen, focus blur and closing-effect unmount cleanup invalidate a pending request. Late outcomes clear only their own JS pending identity and never mutate or announce UI.
- Cancellation takes effect when received natively and cannot reverse an action already executed. Do not infer TalkBack ordering from MAIN serialization, a frame or Fabric's `UIManagerListener.didMountItems` callback: the installed RN callback establishes only that view updates executed. Ordinary default-dismiss failure remains unresolved; cancellation is not its timing fix.

## Verification

- Existing `distillery-picker.render.test.tsx`, run through `scripts/dev/test-unit.sh --render --filter=mobile`, supplies deferred bridge-response regressions for dispatched-request cancellation on reopen/blur/unmount and close/reopen/close identity isolation, alongside platform, keyboard and dispatch guards. Component mocks do not execute the native scheduler or prove native removal, supersession, single settlement, final eligibility or focus arbitration.
- Require rebuilt-candidate compilation and native checks for cancellation before the frame and between callback/action, cancellation delivered before its request, supersession/older cancellation, single settlement, final eligibility changes and already-focused versus eligible sole action. Retain live Back, scrim, selection and leaving/reopening checks under the root device contract.
- For ordinary dry dismissal, HOST must correlate trigger→native action time/outcome (including accepted/rejected/already-focused/not-ready)→immediate/subsequent focused nodes through settlement plus five seconds and actual speech. Distinguish never-focused from opener-focused-then-displaced. Native scheduling checks, sustained A2 traversal and A3 speech are separate gates; action acceptance and isolated passing samples establish neither reliable settling nor sustained focus.

## Child DOX Index
