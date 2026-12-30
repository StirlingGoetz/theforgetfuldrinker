---
ticket: story-fix-capture-picker-and-chrome-defects
type: bugfix
status: done
title: Fix capture-flow picker, save navigation, and home chrome defects found on device
created: '2026-10-21'
route: dispatch
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Device testing on the Project-015 AVD (physical-Pixel reproduction) exposed blocking defects in the capture flow and the home chrome. The distillery sheet cannot be dismissed (no scrim, no Back handling) and it paints over the pinned verdict bar, so a verdict tap lands on a sheet row instead of saving — the founder's "pressed Liked and nothing happened". The sheet's "Other" free-text field renders at the very bottom of the scrolling row list, so a custom distillery cannot be entered. After a successful save the capture route stays mounted underneath, and its hardware-Back handler keeps intercepting Back on later screens (a discard prompt appears on Entry Detail). The file-based tab navigator also renders its own header, painting a light band with the raw route name ("catalog"/"palate") under the real header, and the palate page's title is the app name instead of "Your Palate".

**Approach:** Give the picker a real dismissal contract (scrim, Android Back, and the existing field toggle), confine it to the region above the pinned verdict bar so the bar always stays tappable, and hoist the "Other" input out of the scrolling row list. Leave the capture route on save instead of stacking under it, and suppress the nested navigator's header while correcting the palate title to the spec's copy.

## Boundaries & Constraints

**Always:** The discard gate, frozen copy, draft scheduling, and the verdict-as-save transaction stay byte-unchanged. The verdict bar remains reachable in every picker state. The sheet stays modal for assistive technology. Every new user-facing string is externalized and byte-pinned.

**Never:** No new dependency, no schema or migration change, no ERR code, no second save path, no invented copy beyond the two listed cells.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Sheet open, verdict tapped | picker open, dirty draft | Verdict saves; sheet does not swallow the tap | Write failure keeps the existing inline Quiet Error |
| Sheet open, backdrop tapped | picker open | Sheet closes, form untouched, no draft write | N/A |
| Sheet open, Android Back | picker open | Sheet closes; no exit, no discard prompt | N/A |
| Sheet open, field tapped | picker open | Sheet closes (existing toggle) | N/A |
| Custom maker | "Other" then typing | Input sits above the row list, always reachable | 80-char cap unchanged |
| Save succeeds | verdict commit | Capture route leaves the stack; Back on later screens is not intercepted | N/A |
| Back after save | detail/settings back | Normal navigation, no discard prompt | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/app/log/new.tsx` — picker render order/placement, Back handler, `handleMorphSettled`, sheet host.
- `apps/mobile/src/log/distillery-picker.tsx` — sheet anatomy: scrim, Other input placement.
- `apps/mobile/app/(tabs)/_layout.tsx` — `Tabs` nested header suppression + palate title cell.
- `apps/mobile/src/strings/en.ts` — one additive copy cell (`palateHeading`) and one dismiss label (`logDistillerySheetCloseLabel`).
- Existing suites to extend: `app/log/distillery-picker.render.test.tsx`, `app/log/verdict-save.render.test.tsx`, `app/(tabs)/_layout.render.test.tsx`, `app/(tabs)/palate.render.test.tsx`, `strings/content.test.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `apps/mobile/src/log/distillery-picker.tsx` — add a full-area scrim that dismisses on tap and keep the Other input out of the scrolling list — dismissal must never depend on scrolling.
- [ ] `apps/mobile/app/log/new.tsx` — host the sheet above the verdict bar, close it on Android Back, and leave the capture route on save — a saved form must not keep intercepting Back.
- [ ] `apps/mobile/app/(tabs)/_layout.tsx` — suppress the nested tab header and title the palate tab with the spec copy — the raw route name must never paint.
- [ ] `apps/mobile/src/strings/en.ts` — add the two cells — externalized-copy gate.
- [ ] Suites above — new arms for each row of the matrix — regressions must fail loudly.

**Acceptance Criteria:**
- Given the sheet is open and the draft dirty, when a verdict is tapped, then the entry saves and no sheet row is selected.
- Given the sheet is open, when the backdrop is tapped or Android Back is pressed, then the sheet closes with no navigation and no write.
- Given a saved entry, when Back is pressed on Entry Detail, then the previous screen is left normally with no discard prompt.
- Given either home tab, when it is opened, then only the project header renders (no light band, no raw route name) and the palate title reads "Your Palate".

## Verification

- `scripts/dev/test-unit.sh --render --filter=mobile` — 80/80 suites, 664/664 tests pass.
- `scripts/dev/test-unit.sh` — 853 tests pass; mobile lane 734/734.
- `scripts/dev/test-integration.sh` — `INTEGRATION: PASS` (all gates + shell tests).
- `apps/mobile` `pnpm run lint` and `tsc --noEmit` — clean (warnings match `main`'s baseline).
- Device re-test on `Pixel_9_Pro_XL_015`: verdict tap with the sheet open saves; Back closes the sheet only; scrim dismisses; the custom-maker input is reachable and types; Back on Entry Detail after a save navigates normally with no discard prompt; the light band and raw route name are gone; the palate title reads "Your Palate".

## Review Triage Log

Findings raised and dispositioned during the device pass:

- Distillery sheet painted over the pinned verdict bar so a verdict tap hit a corpus row — **high, patched** (body/sheet/bar are now siblings; pinned by 3.9-DEV-002 plus a dispatch-real save).
- Sheet had no dismissal path (no scrim; Back fell through to the discard gate) — **high, patched** (scrim + `pickerOpenRef` Back-first, 3.2-DEV-001/002).
- "Other" free-text input rendered inside the bottom of the scrolling rows, making a custom maker unreachable — **high, patched** (hoisted above the rows, 3.2-DEV-003).
- A completed save kept the capture route mounted, so its dirty draft and back handler intercepted Back on later screens — **high, patched** (`router.replace`, 3.9-DEV-001 + device).
- Nested `Tabs` navigator rendered its own header (light band + raw route name) — **high, patched** (`screenOptions={{ headerShown: false }}`, S2b-chrome).
- Palate header showed the app name instead of `palate-title` "Your Palate" — **medium, patched** (`palateHeading` + S2b-chrome + content.test pins).
- Stale `PINNED_LOCK_SHA256` blocked the entire render wrapper on untouched `main` — **high, patched** to the receipt's recorded candidate hash (`security/dependency-change-bmad-20261016.json`); provenance recorded in the test comment.
- Sliders, export sheet, restore picker, share flow, save/detail/edit round trip — **verified working on device, no change** (recorded so the sweep is auditable).
