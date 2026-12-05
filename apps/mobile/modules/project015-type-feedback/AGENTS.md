# Purpose

- Own a passive Android event boundary around Capture's Type controls.

## Ownership

- This module owns Expo registration, its typed view and descendant event forwarding. Root DOX owns caller scheduling, copy, lifecycle and native acceptance.

## Local Contracts

- Wrap only Capture's Type ChipGroup. Forward every accessibility event unchanged through the superclass before reporting an accepted `TYPE_VIEW_SELECTED` or `TYPE_VIEW_CLICKED` with its content description and native dispatch wall time.
- Do not suppress standard selection/click semantics, replace accessibility delegates, move focus, announce, retain events, or observe other regions/apps.
- Keep the wrapper itself inaccessible while preserving its children's accessibility and React layout. Resolve the native view lazily on Android; other platforms pass children through without loading an Android manager.
- No permissions, dependencies, service, timer, retries or claim of TalkBack delivery/TTS completion. Dispatch wall time is only the app's forwarding boundary; caller/native clocks share the device wall clock.

## Work Guidance

- Capture listens to React Native `screenReaderChanged` and queries `isScreenReaderEnabled` (Android touch exploration). An observed OFF clears pending speech and admits no new queued intent; subsequent ON starts with future intents. An older initial query must not override a newer event.
- Caller-owned batches require their committed transition and matching activated-label feedback after activation. Later Type feedback renews a local initial settling allowance. Neither that allowance nor the bridge callback establishes complete speech.

## Verification

- `app/log/type-reset-order.render.test.tsx` runs through the existing mobile render wrapper. Controlled transport events test delayed native feedback, stale/mismatching events, later click, cohesive exact copy, FIFO, OFF/ON and teardown; mocks do not execute Android forwarding.
- Require rebuilt-candidate compilation/registration and native geometry/AT traversal plus exact-candidate A3.1 event/audio evidence. Verify ordinary Type label/state feedback and both complete app sentences in order, with no extra gesture. JS elapsed time is never native qualification.

## Child DOX Index
