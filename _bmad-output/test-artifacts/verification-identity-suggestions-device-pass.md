# Verification — Identity-Suggestion Device Pass (2026-11-12)

**Date:** 2026-11-12 · **Branch:** `test/device-verify-identity-suggestions` (base `191b0769`, the merged identity-correction fix) · **Owner execution:** Stirling (device boot) + harness run from the devcontainer
**Device:** project-owned AVD `Pixel_9_Pro_XL_015`, resolved dynamically to `emulator-5554` (serials move with AVD start order; ownership re-proven before every mutation via `ro.boot.qemu.avd_name`)
**Build under test:** `app-debug.apk` sha256 `48053487f316f7fe…` (dev build; the JS under test is this tree's live Metro bundle, so the two page changes in this branch — keyboard dismissal and the pinned test — are included)
**Transport:** `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037`; device `tcp:8081` → host `tcp:8015` → container Metro; app-scoped `debug_http_host=localhost:8081`

---

## What ran

| Arm | Contract | Result |
|---|---|---|
| **pour 1** | a custom maker entered through the sheet's Other path saves and lands in the catalog | **GREEN** |
| **pour 2** | the maker typed in pour 1 is offered as an own-record suggestion on the next pour | **GREEN** |
| **partial correction** | after correcting ONE of the two pours, the old maker is still offered (a live pour uses it) and the corrected spelling is added | **GREEN** |
| **final correction** | after correcting the LAST pour using it, the old maker is **absent** and the corrected one appears exactly once | **GREEN** |
| **keyboard dismissal** | closing the distillery sheet dismisses its keyboard (no orphaned IME over the pinned verdict bar) | **GREEN** |

Machine output (verbatim, from `bash scripts/e2e/run-identity-suggestion-device.sh`):

```
== preconditions
  ok: owned AVD Pixel_9_Pro_XL_015 resolved to emulator-5554 (ro.boot.qemu.avd_name verified)
  ok: dev build artifact present (…/app-debug.apk)
  ok: Metro reachable at http://127.0.0.1:8081/status
== provision (fresh app data, owned AVD only)
  ok: dev build installed
  ok: app data cleared (documented empty-app baseline)
  ok: app-scoped Metro host pinned to localhost:8081
  ok: device tcp:8081 -> host tcp:8015
  ok: capture form painted
== pour 1 — custom maker 'Grendalough' through the Other path
  ok: keyboard closed after closing the distillery sheet
  ok: the custom maker is carried into the field ('Grendalough' rows: 1)
  ok: the first pour landed in the catalog ('Grendalough, Liked, Irish, Ireland' rows: 1)
== pour 2 — the maker typed in pour 1 is offered for the next pour
  ok: the sheet offers the maker saved in pour 1 ('Grendalough' rows: 1)
  ok: the selected maker is carried into the field ('Grendalough' rows: 1)
  ok: both pours carry the maker ('Grendalough, Liked, Irish' rows: 2)
  ok: keyboard closed after typing the corrected maker
  ok: the edit field holds the corrected maker ('Glendalough' rows: 1)
  ok: the detail re-read shows the corrected maker ('Glendalough' rows: 1)
== census after one correction — the old maker is still in use
  ok: the corrected maker is offered ('Glendalough' rows: 1)
  ok: the old maker is retained while a pour still uses it ('Grendalough' rows: 1)
  ok: keyboard closed after typing the corrected maker
  ok: the edit field holds the corrected maker ('Glendalough' rows: 1)
  ok: the detail re-read shows the corrected maker ('Glendalough' rows: 1)
== census after the last correction — the old maker must be GONE
  ok: the corrected maker appears exactly once ('Glendalough' rows: 1)
  ok: the old maker is gone (no pour uses it any more) ('Grendalough' rows: 0)

PASS: identity-suggestion device arm — a custom maker survives its first correction and disappears once the last pour using it is corrected; the sheet's keyboard no longer outlives the sheet.
```

Invocation through the supported wrapper: `scripts/dev/test-e2e.sh identity-suggestions` → `PASS [e2e:identity-suggestions]` (same arm, re-run end to end through the token-capped wrapper).

Companion lanes on the same tree: `scripts/dev/test-unit.sh --filter=mobile` → 767/767 Node tests passed; `scripts/dev/test-unit.sh --render --filter=mobile` → 83/83 Jest suites, 723/723 tests (includes the new 3.2-DEV-011 keyboard-dismissal pin).

## Restoration proof (self-cleaning arm)

After the run exited (the shared cleanup trap fires on every exit path), the owned AVD was checked directly:

- `adb reverse --list` → **empty** (the run's `tcp:8081` mapping is gone)
- `run-as com.forgetfuldrinker ls .` → **no app files**; `ls databases` → **No such file or directory**

The runner registers `register_owned_device_cleanup` before its first mutation and chains the scratch-dump cleanup onto the same EXIT trap, so a green, red, or interrupted run restores the documented empty-app baseline. `scripts/gates/check-device-test-cleanup.sh` lists the runner as `covered` (`registry=6 covered=5 exempt=1`).

## Defects found on the device and repaired

1. **Distillery-sheet keyboard outlives the sheet (product defect).** Activating Other, typing a maker, and closing the sheet left the IME open over a form with no focused input; it covered the pinned verdict bar, so a save tap typed a character into the keyboard instead of saving. Reproduced twice on the AVD before the fix. Fix: `closeDistilleryPicker` dismisses the keyboard on every close path (scrim, row selection, type re-key, Other toggle-off). Pinned by `distillery-picker.render.test.tsx` 3.2-DEV-011, plant-verified (fails against the pre-fix page with `Received number of calls: 0`).
2. **Epic-3 device runner aborted before any arm.** `scripts/e2e/run-epic3-device-arms.sh` passed `$ADB_BUDGET` to the cleanup registration while that variable was still unassigned, so `set -u` ended the run at the registration line. Fix: the adb budget is assigned with the rest of the runner's configuration, before the registration that consumes it.

## What this does **not** claim

- No representative-ARM evidence and no native assistive-technology traversal or spoken-output evidence.
- No CI workflow registration: the owner-approved Actions pause is unchanged, and this arm is a local/device lane (`scripts/dev/test-e2e.sh identity-suggestions`).

## Notes for the next run

- Android Alert button labels render uppercased by the platform (`KEEP` / `DISCARD`); the runner matches the discard action case-insensitively for that reason.
- The arm's selectors are copy- and accessibility-label-anchored (`Choose distillery or brand`, `Close distillery choices`, `Other distillery or brand`, `Save entry as Liked`, `Distillery or brand`, `Your Record`). A copy change must re-anchor the arm — it fails loudly rather than passing silently.
- Every transition takes a fresh `uiautomator dump`; a stale hierarchy can hide an off-screen sheet row, and tapping a stale coordinate types into the keyboard.
