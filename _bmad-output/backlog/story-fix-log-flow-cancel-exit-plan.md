---
ticket: story-fix-log-flow-cancel-exit
type: bugfix
status: done
title: Fix the Log-a-pour cancel exit when the flow is the launch surface
created: '2026-10-21'
route: oneshot
review_loop_iteration: 1
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The app launches directly into the Log-a-pour screen on a first-ever open and on a draft resume, so that screen is the navigation root. Its ✕ (Discard entry), and the Discard path of the dirty confirmation, call `router.back()` unconditionally; with no screen beneath it, expo-router reports "The action 'GO_BACK' was not handled by any navigator", and the user is stuck on the capture form with no way out except the verdict save.

**Approach:** Exit the flow through one page-local exit helper that returns to history when history exists and otherwise replaces the root route with the home Catalog surface, so cancel always leaves the flow and the discard gate is unchanged.

</frozen-after-approval>

## Implementation Notes

Planning decisions (agent-owned): the fallback destination is `/(tabs)/catalog` — the same home surface the verdict save lands on and the same destination the boot launch table uses for a non-resume open, so an abandoned draft lands exactly where the record lives (first-ever open sees the empty-catalog state). The "hide ✕ at root" alternative was rejected: the PRD pins the ✕ as the discard control on every landing and the dirty confirmation must still be reachable there.

Hardware back is deliberately unchanged in its GATE: empty draft still yields the platform default (which exits the app at root) and a dirty draft still consumes the event for the confirmation — but a confirmed discard there now rides the same fixed exit path, so it lands on Catalog too.

The exit must never throw. expo-router's `canGoBack()` throws on DOM hosts and returns `false` before the navigator mounts, so the page normalizes with `router.canGoBack() === true`; any non-true answer takes the replace arm, which always leaves the flow. The module's strict `TypeError` is the developer guard for a miswired call, not a user-reachable arm.

Touch points:
- `apps/mobile/src/navigation/exit-destination.ts` (new) — copy-free pure decision module: `decideExitAction(canGoBack)` → `{ kind: "back" }` | `{ kind: "replace", destination: HOME_ROUTE }`, fail-closed `TypeError` on a non-boolean. `HOME_ROUTE` equals the boot launch table's non-resume destination (parity pinned in the test, so a route rename cannot leave a dead fallback).
- `apps/mobile/src/navigation/exit-destination.test.ts` (new) — Node-lane arms: both outcomes, launch-table parity, arm distinctness, malformed-input rejection.
- `apps/mobile/app/log/new.tsx` — `discardAndExit` and `requestExit` route through one `exitLogFlow()` helper; the dirty-draft Alert, the frozen copy, the draft-discard sequencing, and `handleMorphSettled`'s save navigation are byte-unchanged.
- `apps/mobile/src/__mocks__/expo-router.ts` — `canGoBack` becomes a controllable recording-double value (default `true` = "history exists", preserving every existing `{ method: "back" }` pin); `__control.setCanGoBack(boolean)` drives the root arm and rejects a non-boolean seed.
- `apps/mobile/app/log/new.render.test.tsx` — render arms: history present still records `back` and never `replace`; no history records exactly one `/(tabs)/catalog` replace and zero `back` calls for BOTH the empty-draft ✕ and the confirmed discard, with the frozen title asserted.
- `apps/mobile/app/log/draft-continuity.render.test.tsx` — one new root arm covering the Android hardware-back cells (empty → handler declines for the OS default; dirty → consumed, frozen confirmation, discard clears the draft row through the data layer AND replaces the root).
- `docs/monorepo.md` — the `src/navigation/` inventory gains `exit-destination.ts`.
- `AGENTS.md` — the Story 3.8 exit bullet now separates the GATE (confirmation, shared) from the DESTINATION (back vs replace) and points at the decision module.

Residuals deliberately NOT in scope (recorded in deferred-work): the verdict save still uses `router.navigate` from the same root, and a scheme deep link (`forgetfuldrinker://entry/<id>`) makes Entry Detail a root whose back control has the identical unhandled-GO_BACK shape.

Verified:
- `node --test apps/mobile/src/navigation/exit-destination.test.ts` — 5/5 pass.
- `scripts/dev/test-unit.sh --filter=mobile` — 732 tests / 129 suites pass, 1 Turbo task successful.
- `npx jest app/log` (`apps/mobile`) — 11 suites / 114 tests pass.
- `npx tsc --noEmit -p apps/mobile/tsconfig.json` — clean.
- `npx biome check` (applied with `--write`) — clean on every touched file.
- `scripts/dev/test-integration.sh` — all 17 gate scripts PASS; halts at `test-adb-connectivity.sh`, which fails on the host AVD precondition (no emulator placement for `Pixel_9_Pro_XL_015` on the contract socket) and fails identically in the untouched `main` checkout.
- `scripts/dev/test-unit.sh --render --filter=mobile` — 79/80 suites, 657/658 tests pass. The single failure is `app/settings-matrices-part17.render.test.tsx`'s Story 7.6 W46-15c lockfile sha fence (pinned `f65a145c…`, `main`'s lockfile hashes to `6cda9e68…`); it fails identically in the untouched `main` checkout, and re-baselining it needs its own Project 017 dependency-change receipt — recorded in deferred-work rather than edited here.

Known residuals recorded in `deferred-work.md`: the save path's `router.navigate` from the same root, the same root-exit shape for deep-linked Entry Detail, and the stale lockfile fence.

## Review Triage Log

Blind-hunter pass (13 findings). Verdicts and dispositions:

- Duplicate home-route literals — **medium, patched**: the new test asserts `HOME_ROUTE` equals `decideLaunchRoute({firstOpen:false,draftPresent:false}).destination`, so a route rename fails the suite instead of leaving a dead fallback. The two remaining literals (`launch-decision.ts`, `(tabs)/_layout.tsx`) live in pinned Story 2.4 contracts; consolidating them is a refactor outside a bugfix.
- Fail-closed `TypeError` reintroducing the trap — **medium, patched**: the page normalizes with `router.canGoBack() === true` (expo-router throws on DOM hosts and returns false before mount), so a non-true answer takes the replace arm; the `TypeError` remains a developer guard only.
- Root discard arm proves the exit but not the discard — **medium, patched**: the new hardware-back root arm asserts the `DELETE FROM "draft"` through the data layer alongside the replace.
- Missing hardware-back root matrix rows — **medium, patched**: added the empty (handler declines → OS default) and dirty (consumed → confirmation → discard → replace) root cells.
- `captureAlertButtons` depends on a prior spy — **low, patched**: replaced by `readDiscardConfirmation(spy)` taking the installed spy; the frozen title is asserted too.
- Save (`navigate`) vs cancel (`replace`) from the same root — **medium, deferred**: pre-existing Story 3.9 pinned morph-then-navigate sequence; changing it is a design decision, not a cancel bug.
- Same bug class for deep-linked Entry Detail — **medium, deferred**: `_layout.tsx` intentionally keeps deep-link roots; the guard belongs to that page's owner.
- AGENTS.md bullet contradicts shipped behavior — **medium, patched**: the bullet now separates the shared GATE from the differing DESTINATION and states the hardware-back divergence.
- Spec front matter/structure thin — **low, patched**: verification and the intent/touch-point record are complete; the oneshot route intentionally omits Code Map/Tasks per the workflow's route gate.
- No I/O matrix in the spec — **low, rejected**: the oneshot route's frozen block carries Intent only by design; the states are pinned as tests instead.
- Verification line cites a nonexistent path — **low, patched**: exact commands, counts, and the AVD/lockfile baseline failures are recorded.
- Touch-point map incomplete (AGENTS.md, managed turbo block) — **low, patched**: both recorded; the managed block is tool-applied and kept committed per its own instruction.
- `docs/monorepo.md` omits the new module — **low, patched**: the `src/navigation/` inventory now names `exit-destination.ts` (wiring-docs X7 green).
