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

The session thresholds were declared before capture: P95 <= 1000/60 ms and completion-deadline misses <= 1% per trial. The measured APK was an isolated optimized release build on the approved Pixel 9 Pro XL. Its instrumentation is not merged. Fully interactive readiness and final release-owner/candidate reconciliation remain unverified, so this tracker and its machine release gate stay OPEN. The old failed emulator diagnostic remains historical evidence, not the score for this physical session.

## Required closure evidence

- [ ] Build an optimized, non-debuggable, production-style application with bundled JavaScript and explicitly isolated benchmark-only seed authorization; ordinary release builds must not expose the seed capability.
- [ ] Name and justify a representative physical device. Do not relabel the x86_64 emulator/debug-build receipts as physical-device qualification.
- [ ] Exercise the real Catalog with at least 500 entries and sustained scrolling beyond the pre-rendered rows; preserve the one-query, virtualized rendering constraints.
- [ ] Profile native rendering work, deadlines/overruns, and presentation/cadence separately to identify the bottleneck. Any correction to the measurement contract needs an explicit reviewed decision; the scheduling deferral is not that decision.
- [x] Record three independently passing physical trials under the founder-approved percentile/deadline approach, with frame coverage, invalid-data handling and provenance. See the 2026-11-16 assessment; the historical strict diagnostic remains unchanged.
- [x] Implement and test retained-measurement admission in the existing Catalog validator: exact immutable record/projection, complete per-trial census, inclusive percentile/deadline limits and named refusals. This accepts measured benchmark claims only.
- [ ] Supply a supported candidate source/AAB/derived-APK/native/build/target/workload bridge and independently supported fully interactive startup evidence. Existing validators refuse unsupported admission; no new collector is required or authorized by this reconciliation.
- [ ] Release owner verifies and links that evidence before closing this tracker. A status edit or a null/unsupported receipt never opens the release gate.

## Claim and threshold contract

| Field | Value |
| --- | --- |
| candidateEquivalence | UNKNOWN |
| interactiveStartup | UNMEASURED |
| rq4_1 | OPEN |
| qualificationReceipt | null |
| release | HOLD |
| invitations | HOLD |
| p95MaxMs | 1000/60 |
| deadlineMissRatioMax | 0.01 |
| aggregation | each-trial |
| frameCensus | complete |
| excludedFrames | 0 |

## Enforcement

Legacy development-integrity gates may report **DEFERRED performance** only with the valid owner decision and the exact pinned historical diagnostic. They must not relabel that historical diagnostic as PASS. The separate 2026-11-16 physical assessment records PASS under its revised, declared criteria. The ordinary native diagnostic mode remains strict. The existing `--receipt` interface accepts the versioned `retained-perfetto` family only for exact retained first-display and scroll claims. Its single `PERFORMANCE_RESULT` line agrees with human output: measured claims accepted, candidate equivalence UNKNOWN, interactive startup UNMEASURED, RQ-4.1 OPEN, release/invitations HOLD. A non-null or purported equivalent bridge is unsupported and refused. The release mode stays fail-closed while qualification is missing, even if a development emulator run passes. Startup independently refuses Displayed-only evidence as `first-display-not-interactive`, including favorable sub-2000 ms physical ARM metadata. E7-A4 and its E2-A1/E3-A1 lineage remain pending. Human/machine tracker disagreement is a named `release-lineage-mismatch` refusal.

The release workflow definition remains under `.github/workflows-disabled/` during the owner-approved Actions pause. Its qualification checks run before publish-shaped steps when restored. Manual publishing must also run the release gates. Existing representative-ARM cold-start, security, privacy, accessibility, and other release obligations remain independent and unchanged.

Every retained `--receipt` invocation requires both authoritative trackers, including in `--release` and `--require-native` modes. Missing, unreadable, incomplete, duplicate or contradictory declarations refuse with `release-lineage-mismatch` before accepting measured claims. The table, threshold sentence and result summary must all agree with the machine record. P95 and deadline limits apply independently to every trial with complete frame coverage and no exclusions; a cross-trial mean cannot rescue a failure. Retained measured claims never satisfy legacy `--require-native`: the named refusal is `retained-not-legacy-native`.

Current retained diagnostic: three failed emulator trials, 29 intervals, aggregate 23.563217483 ms; no performance compliance claim.

Retained history stays at `_bmad-output/test-artifacts/catalog-performance-story-4-1.json`. Subsequent native runs write the separate `catalog-performance-story-4-1-current.json` in that directory and validate it explicitly in strict native mode; they never replace the retained record or establish physical-release qualification.

## Preparation evidence and current reconciliation

- The production-style build recipe is proven inside the devcontainer: `gradlew assembleRelease` with `android.enableMinifyInReleaseBuilds=true` + `android.enableShrinkResourcesInReleaseBuilds=true` produces an optimized, non-debuggable APK with an embedded Hermes bundle (114,350,114 bytes at worktree HEAD `2687854`; recipe + provisions recorded in `_bmad-output/test-artifacts/cold-start-diagnostic-2026-09-27.md`).
- The 2026-09-27 direct-Babel preparation gap is resolved by Story 8.3: the mobile importer directly declares Babel/Expo peers and the signed code10 build exists. This resolves construction only; it supplies no interactive timing or benchmark-to-candidate equivalence proof.
- The historical debug-only runner cannot qualify a non-debuggable candidate. Retained benchmark first display is accepted separately; no benchmark variant or fresh capture is required by this implementation. Supported interactive endpoint proof and exact ordinary-candidate equivalence remain unavailable, pending HOST. No device action is authorized by this document.
