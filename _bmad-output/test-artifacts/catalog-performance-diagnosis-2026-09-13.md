# Story 4.1 focused performance diagnosis — 2026-09-13

## Decision

No verified scrolling-speed fix or story-close authorization. Preserve the original ten-wave failure. This is a separately requested follow-up, not wave eleven. Keep the native runner repair; reject the row texture cache and the Vulkan experiment. No acceptance threshold or frame series has been relaxed.

## Evidence

The paired full-series receipts are in `catalog-performance-diagnosis-2026-09-13.json`. Every experiment used the owned `Pixel_9_Pro_XL_015` / `emulator-5554`, the original debug APK, and the recorded source commit's Metro bundle.

| Experiment | Intervals | Mean cadence | Result |
| --- | ---: | ---: | --- |
| Fresh unchanged catalog, OpenGL | 32 | 22.394760125 ms | FAIL |
| Vulkan, otherwise unchanged | 31 | 22.580693194 ms | FAIL; renderer restored |
| Cached Android row drawing | 31 | 24.193677710 ms | FAIL; code removed |

Budget remains strictly below `1000 / 60` ms, with three independently passing trials required and zero exclusions. These short trials are not a statistical ranking of implementations; they reject the claim that either candidate demonstrated the required fix.

Read-only device inspection identified a 1344×2992, approximately 60 Hz display, host NVIDIA GeForce RTX 3090 acceleration, and the original Skia OpenGL renderer. Missing GPU acceleration is not the explanation. The earlier raw frames show substantial graphics-pipeline waiting; those intervals include scheduling/queueing and are not isolated GPU execution times. They do not prove either a catalog defect or a host defect.

A separate six-gesture diagnostic toggled the existing debug APK's app-scoped `js_dev_mode_debug` / `js_minify_debug` settings, preserving its seeded store. Android reported jank in all three optimized-JavaScript runs (47.37%, 55%, 72.22%). This was not a release build, used a different external gesture, and cannot establish production performance or be substituted into the acceptance series. Original preferences were restored. Local raw files are under `/tmp/catalog-build-mode.1vLScr`; scripts are `/tmp/catalog-build-mode-diagnostic.sh` and `/tmp/summarize-catalog-diagnostic.mjs`. These temporary paths are diagnostic conveniences, not durable qualification inputs.

## Retained fix: bounded, non-stalling native observation

The previous pipe used `adb logcat -d | grep -qF ...` under `pipefail`. Once a marker appeared, `grep` could stop consuming a large producer stream, causing a broken pipe or leaving the ADB client waiting for its 60-second timeout. Live inspection observed log-reading clients waiting roughly 56 seconds. Moreover, 120 attempts were not a 120-second wall-clock limit.

`catalog-native-markers.sh` now filters to app messages, matches the complete raw marker, consumes the whole producer stream, and preserves producer failures. A single wall-clock budget is passed to each underlying ADB command. The test includes a marker followed by more than a pipe buffer, absent/partial markers, a producer that fails after a valid marker, and a stalled producer. This fixes the observer, not the frame-rate miss.

## Recommended performance correction

1. Add an explicitly identifiable, locally signed production-style benchmark build with bundled, optimized JavaScript and benchmark-only empty-store seeding. Ordinary release builds must not expose that seed capability. Confirm the built artifact is non-debuggable. Keep normal debug smoke unchanged.
2. Capture native frame work, deadlines/overruns, and display cadence separately over sustained scrolling that actually exercises virtualization. The current parser measures differences between `IntendedVsync` values, not rendering work or actual presentation. At approximately 60 Hz, a strict sub-16.667 ms cadence test has virtually no margin and may also count deliberate non-redraw intervals as slow frames. Do not silently reinterpret the public judge or claim that changing metrics fixes the observed jank.
3. Use a representative physical target to distinguish product performance from this emulator's graphics/scheduling overhead. Device availability and any acceptance-contract change require an explicit owner decision; keep Story 4.1 open until the agreed evidence passes.

Primary guidance: [React Native performance](https://reactnative.dev/docs/performance), [Android benchmark setup](https://developer.android.com/topic/performance/benchmarking/macrobenchmark-overview), [Android emulator graphics acceleration](https://developer.android.com/studio/run/emulator-acceleration).

## Verification and scope

- Native marker regression: eight controls pass, including a bounded stalled producer.
- Source-security regression: 30/30 pass on the preserved current-main graph. Secret/PII sweep passes.
- Mobile typecheck passes. Component suite: 305 tests across 31 suites passed both on the cache candidate and after removing the cache and its assertion.
- General mobile Node suite: 323/327 pass. Four existing workflow-wiring tests still require `.github/workflows/*.yml`, which the current owner-approved Actions pause moved to `.github/workflows-disabled/`. No workflow was re-enabled or unrelated test expectation weakened.
- Native performance remains FAIL. No native assistive-technology, representative ARM, production build, full integration, or release claim.
- Final native rerun after removing the cache: three complete trials, aggregate 23.563217483 ms, FAIL. The retained observer completed all readiness/scroll boundaries; source is recorded in `catalog-performance-story-4-1.json`.
- Main integration preserves the already-approved December 12 scanner expiry, its September 12 revalidation record, the current dependency graph, and the Actions pause. The old Story 4.1 dependency receipt now names its historical candidate explicitly; it is not rebound to the newer graph. The current lock binding advances OpenVEX metadata without changing vulnerability dispositions.
- DOX: root documents the retained marker/budget contract and correct current expiry. Security ownership clarifies historical-vs-current evidence. Child scopes/indexes and devcontainer contracts are unchanged.
