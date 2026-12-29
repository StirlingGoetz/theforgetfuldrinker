---
ticket: story-device-verify-identity-suggestions
type: bugfix
status: done
title: Verify identity-suggestion corrections on the owned device
created: '2026-11-12'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The landed identity-correction fix (dedicated Distillery/Bottling edit fields plus a focus-refreshed capture census) has only ever run through Node, render, and real-SQLite lanes. It has never been exercised on the owned Android device, so the reported workflow — log pours under a misspelled maker, correct them one at a time, watch the New Pour suggestion list change only after the final correction — is unproven natively. Separately, the Epic-3 device runner aborts before any arm because it passes `ADB_BUDGET` to the cleanup registration while that variable is still unassigned under `set -u`.

**Approach:** Add one Maestro-free, self-cleaning device runner that installs the current debug build against Metro on `Pixel_9_Pro_XL_015` and drives the real UI through adb/uiautomator: create two pours with a custom maker, correct them one at a time, and assert the suggestion census at the partial and final steps. Repair the runner's variable-ordering defect. Record the run as machine evidence.

**Decision (2026-11-12):** The device pass ships as a repeatable runner invoked through `scripts/dev/test-e2e.sh`, not as a one-off manual session; the repo's evidence conventions require a re-runnable, self-cleaning command.

## Boundaries & Constraints

**Always:** Resolve the owned AVD dynamically and re-prove ownership before every mutation (never `emulator-5554`). Restore the documented empty-app baseline on every exit path (green, red, interrupted) through the existing cleanup lib. Keep every existing Maestro runner's contract byte-compatible. Keep the app, schema, SQL projections, copy, and backup formats unchanged. Reuse the existing capture/edit UI and its accessibility labels. Keep assertions on visible text and accessibility labels only.

**Never:** Never change product behavior to make the device pass. Never seed or hand-edit the encrypted store. Never bypass the device-test-cleanup gate or register the new runner as exempt. Never add dependencies or workflow files. Never touch the foreign AVD family or the shared ADB lifecycle.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| DEVICE_PASS | Fresh app data, current debug build, Metro reachable | Two pours saved with custom maker `Grendalough`; reopening New Pour lists it once | Missing APK/Metro/ownership → named `PRECONDITION-MISSING`, zero mutation |
| PARTIAL_CORRECTION | Two entries share `Grendalough`; the first is corrected to `Glendalough` | New Pour lists both values; the old one is retained because a real use remains | Save failure leaves the old suggestion; no false green |
| FINAL_CORRECTION | The second entry is corrected to the same value | New Pour lists `Glendalough`, never `Grendalough`, exactly one row | Mismatch fails the arm by name |
| EDIT_FIELDS | Any entry opened for edit | Distillery and Bottling inputs show stored truth independently of the derived Name | Unreadable row stays the existing error arm |
| RUNNER_ORDER | Epic-3 runner invoked with any environment | Cleanup registration receives a defined budget; arm selection is reachable | No unbound-variable abort |
| CLEANUP | Any exit path of the new runner | App data cleared, reverse mapping removed, baseline restored | Failed restore is a named red, never a skip |

</frozen-after-approval>

## Code Map

- `scripts/e2e/run-epic3-device-arms.sh:81,87` — cleanup registration before `ADB_BUDGET` is assigned; the source of the abort.
- `scripts/e2e/run-shell-cold-start-arms.sh:209-383` — reusable `configure_debug_server_host`, `fresh_ui_dump`, `wait_for_settle_paint`, `install_and_boot` shapes.
- `scripts/e2e/lib/device-cleanup.sh` — `register_owned_device_cleanup` / `cleanup_owned_device_state` (mandatory).
- `scripts/e2e/lib/device-serial.sh:5-21` — dynamic placement resolution.
- `scripts/dev/test-e2e.sh:8-32` — suite router that must gain the new arm.
- `scripts/gates/lib/check-device-test-cleanup.mjs:57-64` — runner registry that must list the new runner as covered.
- `apps/mobile/app/log/new.tsx:205-235` — focus census refresh being exercised.
- `apps/mobile/app/entry/[id]/edit.tsx:961-990` — the two identity inputs and Save bar.
- `apps/mobile/src/strings/en.ts:385,408` — `logDistilleryLabel` / `logExpressionInputLabel` and the Other-path labels consumed by the runner.
- `_bmad-output/test-artifacts/` — retained evidence location.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/e2e/run-epic3-device-arms.sh` — move the `ADB_BUDGET` assignment above the cleanup registration — restore reachability without changing any arm.
- [x] `scripts/e2e/run-identity-suggestion-device.sh` — new self-cleaning runner: ownership proof, APK/Metro preconditions, fresh data, Metro host pin, UI-driven pour creation, sequential corrections, census assertions — machine evidence for the reported workflow.
- [x] `scripts/dev/test-e2e.sh` — add the `identity-suggestions` suite mapping — a single wrapper entry point.
- [x] `scripts/gates/lib/check-device-test-cleanup.mjs` — register the runner as covered — keep the self-cleaning gate truthful.
- [x] `_bmad-output/test-artifacts/` — record the device evidence with the retained command output — durable receipt.
- [x] `AGENTS.md` — record the device-verification contract and the repaired runner ordering — DOX pass.
- [x] `apps/mobile/app/log/new.tsx` + `apps/mobile/app/log/distillery-picker.render.test.tsx` — dismiss the sheet's keyboard on every close path and pin it (device defect found by this pass; see the Spec Change Log).

**Acceptance Criteria:**
- Given the owned AVD, current debug build, and Metro, when `scripts/dev/test-e2e.sh identity-suggestions` runs, then it creates two pours, corrects them in sequence, observes the old maker retained after the first correction and absent after the last, and exits green.
- Given the same command with a missing precondition, when it runs, then it stops with a named `PRECONDITION-MISSING` and performs no device mutation.
- Given any exit path of the run, then the app's data is cleared and the reverse mapping removed, or the run is red and names the unrestored state.
- Given the Epic-3 runner with any environment, when it starts, then it reaches arm selection instead of aborting on an unset variable.

## Implementation Notes

- The runner is Maestro-free by necessity (none is installed here) and by choice (a ~300-line adb/uiautomator arm beats porting the Maestro suites). `scripts/e2e/lib/ui-node.py` is the one new shared helper: it reads a dump, matches trimmed text/content-desc (exact, or `--contains`), rejects narrow look-alikes (`--min-width`), and collapses React Native's host+child duplicate nodes by quantized centre so "exactly one row" cannot be fooled by node multiplication.
- Ownership is re-proven before EVERY mutation (not just at start and cleanup): a moved serial must never become a wrong-device write. The proof retries a bounded three times because the shared bridge occasionally resets a transport id mid-run (observed once on this host).
- Both pours are captured with the same type, so the type cascade seeds the same origin and their catalog rows read identically; the correction flow therefore targets the FIRST match (newest activity first) twice rather than inventing a marker the product does not have.

## Spec Change Log

- 2026-11-12 — SCOPE ADDITION (founder instruction "fix any issues found", device evidence): closing the distillery sheet left the keyboard open over a form with no focused input, covering the pinned verdict bar — a save tap typed into the keyboard instead of saving (reproduced twice on the owned AVD). Fixed by dismissing the keyboard on every sheet-close path (`closeDistilleryPicker`), pinned by `3.2-DEV-011`, and asserted by the new device arm. This is a product-behavior repair the frozen Intent did not name; it was found by the verification itself and does not alter any pinned copy, schema, projection, or backup format.
- 2026-11-12 — The frozen Boundaries line "Keep the app ... unchanged" is read as "no feature change"; the keyboard repair above is a defect fix required to complete the verified workflow (typing a maker then saving).

## Review Triage Log

## Verification

**Results (2026-11-12, owned AVD `Pixel_9_Pro_XL_015` at `emulator-5554`):**
- `scripts/dev/test-e2e.sh identity-suggestions` — GREEN (`PASS [e2e:identity-suggestions]`).
- `scripts/e2e/run-identity-suggestion-device.sh` — GREEN, all 18 assertions, including `'Grendalough' rows: 0` after the last correction. Receipt: `_bmad-output/test-artifacts/verification-identity-suggestions-device-pass.md`.
- Restoration proof: `adb reverse --list` empty, `run-as … ls` shows no app files, `ls databases` → No such file or directory.
- `bash scripts/gates/check-device-test-cleanup.sh` — PASS (`registry=6 covered=5 exempt=1`).
- `scripts/dev/test-unit.sh --filter=mobile` — PASS, 767/767 Node tests.
- `scripts/dev/test-unit.sh --render --filter=mobile` — PASS, 83/83 Jest suites, 723/723 tests.

**Commands:**
- `scripts/dev/test-e2e.sh identity-suggestions` — expected: green with the census assertions and a cleanup line.
- `scripts/dev/test-unit.sh --filter=mobile` — expected: positive Node totals, no regressions.
- `scripts/dev/test-unit.sh --render --filter=mobile` — expected: positive Jest suite/test totals.
- `scripts/dev/test-integration.sh` — expected: all gates pass, including `check-device-test-cleanup.sh`.
