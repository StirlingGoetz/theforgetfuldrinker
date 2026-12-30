---
ticket: story-catalog-all-touch-width-20261128
type: bugfix
status: done
title: Catalog All Android touch width
created: '2026-11-28'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

The Catalog's All filter can render narrower than Android's existing 48dp touch-target minimum. Give its actual Pressable an Android-only minimum width using `platformConstants.tapTarget.minDp`, preserving horizontal centering, existing height, iOS behavior and every other control.

Given Android, when All is selected or unselected, then the real control has a minimum width of at least 48dp. Given iOS, when selection changes, then no minimum width is added. Both platforms retain the existing centering and height styles.

This freeform repair relates to Story 8.6 accessibility requirements without changing that story or sprint tracking. Preserve Story 8.4's release hold and all performance/native evidence boundaries.

</frozen-after-approval>

## Implementation Notes

- Implemented one Android-only `minWidth` on the actual All Pressable in `apps/mobile/app/(tabs)/catalog.tsx`, using `platformConstants.tapTarget.minDp`. Height, horizontal centering, iOS and other controls remain unchanged; the existing `catalog.render.test.tsx` exercises both selection states and platform branches.
- Regression: original source produced the intended Android width failure (1 failed, 21 passed); corrected source passed 22/22 tests, one suite and one Turbo task through the existing render wrapper.
- Parent-retained validation passed: quality 19/19 tasks; unchanged isolated unit lane 1,241/1,241 tests across six tasks; unchanged full integration wrapper exited zero with the exact 80/80 top-level script inventory and terminal `INTEGRATION: PASS`, with no unexecuted tail. Existing canonical prerequisites resolved setup; original setup/watchdog diagnostics remain private, and no gates or thresholds changed.
- Independent canonical code review returned clean with no findings. HOST native verification measured the actual outer All control at 48×48dp with 420dpi and 130% font scaling; both edge taps, including the added strip, worked and centering held. Disposable-state cleanup was verified. The native layout check used only the disposable emulator.
- Status `done` records completed bounded implementation and independent review. Parent retains final judgment, PR #779 publishing and merge ownership. This related Story 8.6 repair does not complete broader Story 8.6 or change story/sprint tracking; performance, store and release qualification remain separate, with `RQ-4.1` OPEN.
- DOX: root already owns Catalog filtering and platform touch-target rules. No new boundary, operating rule or child index is introduced; leave AGENTS.md unchanged after the closeout pass.
