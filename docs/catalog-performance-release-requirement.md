# RQ-4.1 — Catalog performance qualification before release

Status: **OPEN — RELEASE BLOCKER**

Owner: Release owner, supported by engineering and test architecture.
Deadline: Before any production publish/store release. No calendar waiver or automatic expiry.
Machine record: `docs/catalog-performance-release-requirement.json`.

## Authorization and scope

On 2026-09-13, the founder explicitly authorized: “I authorize deferring performance qualification to a tracked pre-release requirement and merging story 4.1 with main”. Story 4.1 may complete and merge once its other required checks pass. This does not assert that scrolling performance passed, change the 60 fps requirement, waive malformed evidence, or authorize release. The prior ten-wave fail-closed result and all failed native receipts remain historical evidence.

This file and its JSON companion are the authoritative tracker. GitHub issue creation was denied by the available repository token; no permission was broadened. PR #640 links this requirement.

## Recorded physical PASS — 2026-11-16

The founder approved percentile/deadline-based assessment instead of an every-frame maximum. The [BMAD Perfetto assessment](../_bmad-output/test-artifacts/perfetto-performance-20261116.md) and [full-precision measurements](../_bmad-output/test-artifacts/perfetto-performance-20261116.json) record a cold first display of **374.977 ms** and three passing 512-entry scrolling trials: **P95 9.333 / 8.988 / 9.393 ms**, with **0.164% / 0% / 0%** completion-deadline misses. All 3651 expected/actual frames matched; one presentation was late.

The session thresholds were declared before capture: P95 <= 16.667 ms and completion-deadline misses <= 1% per trial. The measured APK was an isolated optimized release build on the approved Pixel 9 Pro XL. Its instrumentation is not merged. Fully interactive readiness and final release-owner/candidate reconciliation remain unverified, so this tracker and its machine release gate stay OPEN. The old failed emulator diagnostic remains historical evidence, not the score for this physical session.

## Required closure evidence

- [ ] Build an optimized, non-debuggable, production-style application with bundled JavaScript and explicitly isolated benchmark-only seed authorization; ordinary release builds must not expose the seed capability.
- [ ] Name and justify a representative physical device. Do not relabel the x86_64 emulator/debug-build receipts as physical-device qualification.
- [ ] Exercise the real Catalog with at least 500 entries and sustained scrolling beyond the pre-rendered rows; preserve the one-query, virtualized rendering constraints.
- [ ] Profile native rendering work, deadlines/overruns, and presentation/cadence separately to identify the bottleneck. Any correction to the measurement contract needs an explicit reviewed decision; the scheduling deferral is not that decision.
- [x] Record three independently passing physical trials under the founder-approved percentile/deadline approach, with frame coverage, invalid-data handling and provenance. See the 2026-11-16 assessment; the historical strict diagnostic remains unchanged.
- [ ] Implement and test the supported physical-release collector/validator; bind its machine evidence to the actual release candidate and demonstrate planted missing, invalid, boundary, emulator, debug-build, and stale-candidate evidence cannot authorize publishing.
- [ ] Release owner verifies and links that evidence before closing this tracker. A status edit or a null/unsupported receipt never opens the release gate.

## Enforcement

Legacy development-integrity gates may report **DEFERRED performance** only with the valid owner decision and the exact pinned historical diagnostic. They must not relabel that historical diagnostic as PASS. The separate 2026-11-16 physical assessment records PASS under its revised, declared criteria. The ordinary native diagnostic mode remains strict. The release mode stays fail-closed while qualification is missing, even if a development emulator run passes.

The release workflow definition remains under `.github/workflows-disabled/` during the owner-approved Actions pause. Its qualification checks run before publish-shaped steps when restored. Manual publishing must also run the release gates. Existing representative-ARM cold-start, security, privacy, accessibility, and other release obligations remain independent and unchanged.

Current retained diagnostic: three failed emulator trials, 29 intervals, aggregate 23.563217483 ms; no performance compliance claim.

Retained history stays at `_bmad-output/test-artifacts/catalog-performance-story-4-1.json`. Subsequent native runs write the separate `catalog-performance-story-4-1-current.json` in that directory and validate it explicitly in strict native mode; they never replace the retained record or establish physical-release qualification.

## Preparation evidence (2026-09-27, no checkbox claimed)

- The production-style build recipe is proven inside the devcontainer: `gradlew assembleRelease` with `android.enableMinifyInReleaseBuilds=true` + `android.enableShrinkResourcesInReleaseBuilds=true` produces an optimized, non-debuggable APK with an embedded Hermes bundle (114,350,114 bytes at worktree HEAD `2687854`; recipe + provisions recorded in `_bmad-output/test-artifacts/cold-start-diagnostic-2026-09-27.md`).
- Blocking gap found for that build class: `babel-preset-expo` is not a direct dependency of `apps/mobile`, so pnpm's strict layout hides it from the gradle-spawned `@expo/cli export:embed` bundler — release bundling fails until it is added as a tracked devDependency (with the same-wave OpenVEX re-baseline and the release-age rule any lockfile change carries).
- Harness gap found: the cold-start smoke runner's normalization seeds `debug_http_host` via `run-as`, which is structurally impossible on a non-debuggable build — a benchmark-variant measurement path is required before the E7-A4 ARM capture and this tracker's physical-device work can ride the pinned runner shape.
