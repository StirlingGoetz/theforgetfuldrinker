---
title: 'Catalog All Android touch width'
type: 'bugfix'
created: '2026-11-28'
status: 'in-review'
route: 'oneshot'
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

- Scope: `apps/mobile/app/(tabs)/catalog.tsx` and its existing `catalog.render.test.tsx` harness. No intent gaps, irreversible operations, dependencies or new production abstractions.
- Apply the platform width at the existing Pressable style callback. The render harness can then exercise the actual Android/iOS width branches without replacing the route or its controls; module-level height remains unchanged.
- First execute the regression through `scripts/dev/test-unit.sh --render --filter=mobile`; require an Android width failure on the original production source. Then apply the width fix and require positive authoritative render counts.
- Existing selected/unselected filter actions, centered content and unchanged height are regression assertions. Component styles do not establish native geometry, spoken output or performance qualification.
- HOST owns dependency bootstrap, production bundles and native/device checks. Parent owns independent review, publishing and lifecycle; this spec remains pending that review.
- DOX: root already owns Catalog filtering and platform touch-target rules. No new boundary, operating rule or child index is introduced; leave AGENTS.md unchanged after the closeout pass.
- Verification: the focused existing render wrapper executed 22 tests on the original source: Android width failed with `undefined` against the independent 48dp floor, while 21 tests passed. After the one-line Android width addition, all 22 tests and the single Turbo task passed with cache bypassed. Both selection states and the iOS no-width branch passed.
- Targeted Biome check and whitespace check passed; existing harness warnings were retained. Independent parent review and HOST native geometry remain pending; this repair makes no performance or release claim.
