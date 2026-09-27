# E7-A4 diagnostic cold-start capture session — 2026-09-27

Machine-produced evidence session on Project 015's owned AVD (`Pixel_9_Pro_XL_015`,
resolved to `emulator-5556` dynamically through the loopback ownership probe; ABI
`x86_64`, model `sdk_gphone16k_x86_64` — **non-representative by definition, so every
number here is diagnostic evidence with no compliance claim; publish stays fail-closed
pending a representative ARM capture**).

## Pinned C1 run (committed measurement shape)

- Runner: `scripts/e2e/run-shell-cold-start-arms.sh --smoke-only` (Maestro 2.10.0,
  in-container, loopback forwarder bridge).
- Build: `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`, built in the
  dedicated worktree at `26878549a99179c90283a2f042779f15e3186580` (origin/main) via the
  CI-canonical chain (`expo prebuild --platform android --no-install` →
  `gradlew assembleDebug --no-daemon --max-workers=2`; 499 actionable: 499 executed;
  BUILD SUCCESSFUL in 6m 5s).
- Debug APK SHA-256: `022aa3f13a418dd0f8e113cafceaf31a327fd60bc7fb76e06f918536f3f1fe3a`
  (252,166,198 bytes).
- Result: **GREEN** — real `.maestro/shell-smoke.yaml` ran to completion, maestro rc=0,
  all 7 asserted strings held; machine counter **`COLD_START_TO_INTERACTIVE_MS=3304`**
  (ActivityTaskManager `Displayed`, launch dispatch → first draw, tooling overhead
  excluded by construction).
- Raw capture retained: `_bmad-output/test-artifacts/cold-start-c1-capture-2026-09-27.txt`
  (the runner's own capture file, byte-preserved).

## Release-style build delta (the debug-software diagnosis)

Production-style APK built from the same worktree HEAD via
`gradlew assembleRelease --no-daemon --max-workers=2
-Pandroid.enableMinifyInReleaseBuilds=true -Pandroid.enableShrinkResourcesInReleaseBuilds=true`
(non-debuggable, embedded Hermes JS bundle, R8 minify + resource shrink; 114,350,114
bytes, SHA-256 `2d9e05e7a2a9ff92869369ac3c638893bc2ad1c6ef641b5f09e6031bc0c4041f`).
Two untracked local provisions were required and are NOT part of the tracked tree:
1. `babel-preset-expo` is not a direct dependency of `apps/mobile`, so pnpm's strict
   layout hides it from the gradle-spawned `@expo/cli export:embed` bundler. A symlink
   `apps/mobile/node_modules/babel-preset-expo → ../../../node_modules/.pnpm/babel-preset-expo@57.0.6_.../node_modules/babel-preset-expo`
   unblocked the build. The durable fix is a tracked `babel-preset-expo` devDependency
   (queued with the RQ-4.1 production-build work, which owns the OpenVEX same-wave and
   release-age rules for any lockfile change).
2. JDK 17 (Temurin 17.0.20.1+1) at `$HOME/.jdk` — session-scoped, per the standing
   on-demand provisioning strategy.

Manual measurement (same machine source — ActivityTaskManager `Displayed`; force-stop →
fail-closed `logcat -c` → launcher-intent launch → `logcat -d` read; NOT the pinned
runner, with the named reason: the runner's smoke normalization seeds
`debug_http_host` through `run-as`, which is structurally impossible on a
non-debuggable build, so a release-style build cannot ride `--smoke-only` yet):

- rel-t1 `+793ms` (09-26 23:38:54.124), rel-t2 `+687ms` (09-26 23:38:58.863),
  rel-t3 `+943ms` (09-26 23:39:04.237) — mean ≈ **808 ms**, all three strictly below
  the 2,000 ms budget, on x86_64 (diagnostic only, no compliance claim).
- Metro bundle delivery is NOT the bottleneck: warm incremental bundles served in
  72 ms / 56 ms; first build 1,962 ms (1,754 modules) paid once per Metro session.

## Debug-build trials for the same session (manual, same machine source)

- dbg-t1 `+2s394ms`, dbg-t2 `+2s529ms`, dbg-t3 `+2s237ms` — mean ≈ 2,387 ms.
- t3 launch timeline decomposition (logcat, pid 4075): START 23:21:45.118 →
  proc start 45.176 → SoLoader init 45.931 (~755 ms of app/ART init) → native libs
  46.068–46.213 → main-thread stall flagged by Choreographer "Skipped 31 frames" at
  46.397 → BridgelessReact startSurface 47.003 (~1.07 s RN init incl. bundle
  fetch+exec) → Displayed 47.350 (~350 ms surface→first draw).
- Conclusion (diagnostic): the debug software stack — `debuggable` build type, RN
  dev-mode initialization, unminified/optimized-out native and JS, no embedded bundle —
  accounts for the dominant share of cold start (~66% in this A/B). The 2026-08-31
  diagnostic (5,191 ms) was captured from the same debug class.

## Environment incidents recorded (harness diagnosis, no product claim)

- Early-session host ADB contention: raw-socket ADB roundtrips measured 2.4–7.7 s and
  `echo ok` 20.7 s; the 2 s socket budget in `check-local-project-adb.py` timed out
  (probe named-red) while the adb client multiplexed fine (0.04 s). Large APK streaming
  over the contended bridge ran at ~0.4 MB/s (~12 min for the 252 MB debug APK) and an
  interrupted `pm install` (client-side timeout kill) crashed `system_server`
  ("Can't find service: package"), recovered by two device-level reboots inside the
  owned AVD only (no shared-server lifecycle command, no foreign AVD touched). After
  recovery the same bridge delivered the 114 MB release APK at 137.6 MB/s in 0.8 s and
  `pm install -r` succeeded in 3.6 s — i.e. the earlier wall was host load, not the
  harness.
- Foreign AVD observed and left untouched: `emulator-5554` reports AVD
  `Pixel_9_Pro_XL_010` (another project's). Every mutation was pinned to
  `emulator-5556` after per-call AVD-name re-proof.
- Cleanup: `/data/local/tmp/fd15-cold-start.apk` and `/data/local/tmp/fd15-release.apk`
  removed after the session.

## Where this leaves E7-A4 and RQ-4.1

- The committed diagnostic row updates to the pinned runner's 3,304 ms event (debug
  build at `2687854`, x86_64, `diagnostic`, `PENDING ARM QUALIFICATION`); the prior
  5,191 ms row moves to the history ledger (procedure in `docs/ci-cd.md`).
- The representative-ARM qualification will need a production-style build (per
  `docs/ci-cd.md` step 3) and a runner path that can measure non-debuggable builds
  (benchmark-variant smoke normalization without `run-as`); the release-style delta
  evidence above shows the 2,000 ms target is plausibly reachable once an approved ARM
  target exists. `docs/performance-targets.json` remains intentionally empty — target
  selection is an explicit release decision.
- RQ-4.1 (catalog, separate obligation) is untouched by this session and stays open.
