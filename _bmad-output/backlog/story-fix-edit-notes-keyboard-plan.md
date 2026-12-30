---
ticket: story-fix-edit-notes-keyboard
type: bugfix
status: done
baseline_revision: 2dda048c65d278e311686fbdad14829913d08658
title: Keep edited notes visible above the keyboard
created: '2026-10-22'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="user-authorized freeform repair; standing implementation autonomy">

## Intent

**Problem:** On Pixel 9 Pro XL / Android 17, opening Notes while editing a logged pour leaves the text behind the keyboard. The user cannot see what they type.

**Approach:** Make the edit form's available viewport follow the keyboard while keeping Save pinned and reachable. Verify on the owned AVD and physical phone, rebuild and deploy the corrected application, preserving the phone's existing data.

Acceptance:
- Given an existing pour opened in Edit, when Notes receives focus and the Android keyboard opens, then the insertion point and typed text are visible above the keyboard and Save is reachable.
- Given focused Notes, when the user types several lines, dismisses and reopens the keyboard, and scrolls away and back, then the text and dirty state survive; Notes remains editable without keyboard obstruction.
- Given those edits, when Save is tapped, then the existing save pipeline persists the exact notes and returns to updated Detail; when Keep editing or Discard is chosen instead, then existing cancellation semantics remain intact.
- Given either keyboard state, when the form lays out, then it has one page scroll container and one bottom-pinned, enabled Save action outside that scroll, without an unused flex region below it. iOS retains working keyboard avoidance.

</frozen-after-approval>

## Implementation Notes

Planning baseline: `9fc78ddaa079e084b1f51ee9ba6b447a99cf119d`. Freeform defect repair; no numeric story assignment or sprint-status changes. No intent gaps, migration, dependency change or new shared API. Device installation is explicitly requested and owned by the orchestrator.

Code map and diagnosis:
- `apps/mobile/app/entry/[id]/edit.tsx:874–1047`: one ScrollView; Notes is a controlled multiline TextInput using `onNotesChange`; only Save is inside KeyboardAvoidingView (KAV), with Android behavior undefined. `automaticallyAdjustKeyboardInsets` supplies the iOS scroll mechanism. Comments assume Android system resize/native reveal is sufficient, contradicted by the reported device behavior.
- Installed RN 0.86.2 `Libraries/Components/Keyboard/KeyboardAvoidingView.d.ts:24–45` supports height/padding behavior. Its `.js:80–145,230–255` computes frame/keyboard overlap. Use the complete screen frame to avoid guessed header offsets.
- RN `ScrollView.js:180–190` places automatic keyboard insets in iOS props; `ReactScrollView.java:508–541` handles native focus requests. Neither proves Android caret geometry. `ScrollView.d.ts:257–269` supplies `scrollResponderScrollNativeHandleToKeyboard(handle, additionalOffset?, preventNegativeScrollOffset?)` for explicit reveal if needed; use measured bar geometry.
- Expo 57 `@expo/config-plugins/build/android/WindowSoftInputMode.js:23–49` defaults to adjustResize. Generated `apps/mobile/android/app/src/main/AndroidManifest.xml:20` confirms it; `android/gradle.properties:47` enables edge-to-edge. Keep app-wide configuration unchanged and prevent duplicate IME displacement.
- `edit-save.render.test.tsx:626–655` pins the old bar-only wrapper; `edit-save-part3.render.test.tsx:684–730` explicitly expects Android undefined and checks props/value retention. These need reasoned re-pins, not preservation of the broken structure. Reuse their fixtures and runtime/save spies.

Execution order:
1. Add meaningful failing Android render coverage in the two existing suites before production repair. Assert the avoidance boundary contains both scroll and Save, Android has active avoidance, Save remains outside the scroll with auto-height, and notes/dirty/save behavior survives focus/dismiss/reopen. Execute RED through `scripts/dev/test-unit.sh --render --filter=mobile -- --runInBand --runTestsByPath 'app/entry/[id]/edit-save.render.test.tsx' 'app/entry/[id]/edit-save-part3.render.test.tsx'`; preserve named failures and positive totals.
2. In `edit.tsx`, replace the found-form root with one full-height KAV containing header, flexing scroll and auto-height ActionBar: iOS padding, Android height. Remove the bar-only KAV and duplicate iOS automatic keyboard inset adjustment. Preserve all handlers, labels, controlled values, load/failure arms and persistence. Re-run focused suites, then mobile render and Node wrappers; run existing type/lint/copy checks appropriate to touched files.
3. Update root `AGENTS.md`'s edit keyboard contract to describe the implemented boundary; retain the historical no-flex-on-bar invariant. Planning-only DOX pass leaves contracts unchanged until implementation replaces the current mechanism.
4. Owner verifies `Pixel_9_Pro_XL_015` and freshly identified physical Pixel per `docs/pixel-wireless-deployment.md`. Build inside the container using Expo prebuild then Gradle assembleDebug; phone uses `install -r`, without clear/uninstall/force-stop. Record candidate SHA/APK hash, target identity, keyboard-visible screenshots/geometry and save/reopen outcome with synthetic notes. Use the physical phone for unsaved synthetic typing, keyboard visibility and Keep/Discard only, then freshly compare the original note without retaining its content. Prove real Save and fresh Detail/Edit reopen with an owned-AVD synthetic fixture and retain migrated SQLite coverage. Never Save a real phone pour; render results establish no native geometry claim. Any explicit reveal stays page-local with event/cleanup regression coverage.

Reuse Story 4.8 S11 (layout/keyboard preserve values/dirty state, zero writes), S2–S5 (exit gate), and S6–S10 (save/retry/discard). No new persistence transition. Evidence: executed RED, GREEN render/state checks, and native visibility on both targets.

Implementation record:
- The found-form root is one full-height KeyboardAvoidingView: iOS padding / Android height, containing header, one flexing ScrollView and a direct auto-height Save ActionBar. Removed the bar-only avoidance wrapper and automatic iOS keyboard insets; no handlers, values, persistence, load/failure arms or app-wide settings changed.
- The two existing rotation fixtures now include the synthetic event's `persist()` method because their layout event reaches the real full-form KAV. All existing assertions and the frozen defect coverage remain intact.
- Focused GREEN: 2 suites / 18 tests. Final candidate verification: mobile render 81 suites / 675 tests; workspace Node 855 tests; quality 19 tasks; integration 73 scripts; owned-AVD smoke 1 arm / 7 assertions. The final four automated lane logs match their receipt hashes. Earlier RED/GREEN receipts retain their original sources and totals; they are not relabeled as final executions.
- Native evidence is complete for the narrow Android keyboard repair: the owned AVD proves six-line caret/Save visibility, dismissal, scroll/reopen retention and exact synthetic Save with fresh Detail/Edit reads. The physical Pixel proves unsaved six-line caret/Save visibility, dismissal, scroll/reopen, Keep and Discard; a fresh Edit read matches the original note, with zero Save invocations and no data reset. See the [verification summary](../test-artifacts/verification-fix-edit-notes-keyboard-20261023.md) for source/APK provenance, reuse boundaries and pending obligations. Independent code and trace reviews are clean; fresh test-quality review closes the native-evidence finding. The separate final merge ruling governs delivery.
- DOX: root edit keyboard contract now owns the full-form avoidance boundary and auto-height Save rule. No child indexes, story numbers or sprint status changed.
