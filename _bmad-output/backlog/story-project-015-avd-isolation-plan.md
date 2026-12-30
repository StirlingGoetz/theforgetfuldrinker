---
ticket: story-project-015-avd-isolation
type: bugfix
status: done
baseline_revision: 1ab2841b227c13d3dbb4ff92fa779ed61a673b72
title: Project 015 Android Device and Metro Isolation
created: '2026-09-02'
review_loop_iteration: 0
context:
- '{project-root}/AGENTS.md'
- '{project-root}/.devcontainer/AGENTS.md'
- '{project-root}/_bmad-output/project-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Multiple devcontainers share one Windows ADB server while multiple project AVDs run concurrently. Project 015 currently accepts any attached emulator and requests generic host Metro port 8081, so commands can fail on ambiguous targets and Metro routing can collide across projects.

**Approach:** Bind project 015 to AVD `Pixel_9_Pro_XL_015` at `emulator-5554`, explicitly target every ADB and Maestro operation, and reserve loopback-only Windows port 8015 for container Metro port 8081. Fail closed before mutation when the assigned serial, AVD identity, or reverse mapping is wrong.

## Boundaries & Constraints

**Always:** Keep one Windows-host ADB server at `tcp:host.docker.internal:5037`; require exact serial plus `ro.boot.qemu.avd_name` identity; publish Metro as `127.0.0.1:8015 -> container:8081`; map assigned-device `tcp:8081 -> host tcp:8015`; preserve CI's separate ephemeral `smoke` AVD; use a dedicated worktree/branch and PR; compare assigned and neighboring AVD state before and after every rollout stage.

**Ask First:** Changing the assigned AVD name/serial, the reserved host Metro port, or the shared-host ADB architecture; rebuilding/restarting the live devcontainer; merging the PR.

**Never:** Target a device implicitly; accept any attached emulator as sufficient; expose Metro beyond host loopback; run project automation that kills/restarts the shared ADB server; mutate or clean another project/worktree.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Assigned AVD ready | `emulator-5554` is `device`; boot property is `Pixel_9_Pro_XL_015` | Project commands target only that serial; reverse is `tcp:8081 tcp:8015` | Report exact identity and mapping |
| Foreign AVD also ready | `emulator-5556` and assigned AVD coexist | All ADB/Maestro operations remain on `emulator-5554` | Never use first/only-device selection |
| Assigned serial absent or offline | Other devices may be healthy | Stop before install, shell mutation, or Maestro | Named missing-target error |
| Serial occupied by wrong AVD | `emulator-5554` reports another AVD name | Stop before mutation | Named identity-mismatch error |
| Metro host port collision | Windows 8015 already bound | Devcontainer startup fails instead of remapping | Preserve the foreign listener; report collision |
| CI smoke lane | Ephemeral AVD name is `smoke` | Operate only after proving smoke ownership | Never kill/install onto the host project AVD |

</frozen-after-approval>

## Code Map

- `.devcontainer/devcontainer.json` -- Project device identity and loopback-only Metro publication contract.
- `.devcontainer/AGENTS.md`, `.devcontainer/README.md`, `docs/devcontainer.md` -- Owning DOX and operator workflow.
- `scripts/e2e/run-store-native-arms.sh`, `scripts/e2e/run-shell-cold-start-arms.sh` -- Host-AVD native evidence runners.
- `scripts/e2e/run-android-smoke.sh` -- Separate CI-owned emulator lane requiring ownership protection.
- `scripts/dev/connect-project-android.sh` -- Fail-closed assigned-AVD validation and Metro reverse setup.
- `scripts/tests/test-adb-connectivity.sh`, `scripts/tests/test-devcontainer-contract.sh`, `scripts/tests/test-project-android-isolation.sh` -- Exact live, structural, and fake-ADB isolation gates.
- `_bmad-output/initiative-forgetfuldrinker/deferred-work.md` -- Deferred native-arm prerequisites.
- `AGENTS.md` -- Durable dedicated-worktree/branch/PR policy.

## Tasks & Acceptance

**Execution:**
- [x] Preserve the recorded pre-change baseline and implement in two reviewable stages: explicit device ownership first, then Metro port isolation.
- [x] `AGENTS.md` -- record the founder's dedicated-worktree, commit, push, and PR workflow.
- [x] `.devcontainer/devcontainer.json` and owning docs -- declare exact AVD identity; publish host 8015 to container 8081; disable generic Metro auto-forwarding; document shared-server-safe setup and reverse mapping.
- [x] `scripts/dev/connect-project-android.sh` -- validate the assigned AVD and idempotently establish/verify its Metro reverse without global ADB lifecycle commands.
- [x] Host native runners -- add explicit serial targeting, exact AVD preconditions, exported child-tool identity, and Maestro `--device` routing.
- [x] CI smoke runner -- pin Maestro and prevent install/kill unless the runner proved ownership of its `smoke` AVD.
- [x] Contract tests -- cover exact identity, foreign-device coexistence, wrong/absent target rejection, reverse mapping, and port isolation.

**Acceptance Criteria:**
- Given multiple healthy AVDs, when project 015 development or E2E commands run, then every device mutation and Maestro flow targets only `emulator-5554` after verifying `Pixel_9_Pro_XL_015`.
- Given multiple devcontainers, when project 015 starts Metro, then Windows 8015 exclusively and loopback-only forwards to container 8081, and the assigned AVD alone reverses device 8081 to host 8015.
- Given a missing/wrong project AVD or foreign CI target, when automation starts, then it fails before install, force-stop, settings changes, or emulator kill.
- Given the recorded two-AVD baseline, when each rollout stage completes, then project 015 remains usable and project 010's device state and reverse mappings remain unchanged.
- Given the pre-existing native-arm setup failures, when post-change verification runs, then results are no worse than baseline and contain no new ADB, target-selection, or cross-project failure; full native-arm success is not claimed until its separate SQLite and seed-hook prerequisites exist.
- Given completed verification and DOX review, when the change is landed, then only in-scope files are committed on the dedicated branch, pushed, and proposed through a PR to `main`.

**Rollback:** Revert the project branch/PR changes, restore project 015's prior `tcp:8081 -> tcp:8081` reverse, and leave the shared ADB server plus every foreign AVD running. Never use a global ADB restart as rollback.

## Spec Change Log

- 2026-09-02: Approved after BMAD party review; recorded deferred E2E prerequisites, staged implementation, rollback, and pre/post neighboring-AVD proof.
- 2026-09-02: Independent review hardened repeated ownership checks, CI emulator cleanup, exact port contracts, and executable negative tests; the future unrestricted hook interface was deferred explicitly.

## Design Notes

AVD identity must use `adb shell getprop ro.boot.qemu.avd_name`; `adb emu avd name` attempts a direct console connection and fails through the remote host-server bridge. Keep device-side Metro port 8081 canonical while assigning project-specific host port 8015.

## Verification

**Pre-change baseline recorded 2026-09-02:**
- `emulator-5554` was healthy and identified as `Pixel_9_Pro_XL_015`; `emulator-5556` was healthy and identified as `Pixel_9_Pro_XL_010`.
- Project 015's native-arm wrapper was explicitly scoped with `ANDROID_SERIAL=emulator-5554`. It reported only existing prerequisites: missing SQLite and seed hooks. It reported no ambiguous-device, wrong-device, or shared-ADB failure.
- Both AVD identities and reverse mappings were identical before and after the targeted run. Project 010 was not disturbed.
- The integration wrapper passed every gate through `test-adb-connectivity.sh`, then stopped on missing generated BMAD/OpenCode materialization in this linked worktree, unrelated to ADB/AVD behavior.

**Commands:**
- `bash scripts/dev/test-integration.sh` -- all structural and isolation gates pass, including live assigned-AVD checks when host prerequisites are present.
- `ANDROID_SERIAL=emulator-5554 STORE_NATIVE_APK=<apk> bash scripts/dev/test-e2e.sh arms` -- host native arms target only the assigned AVD; compare with the recorded prerequisite-limited baseline.
- Shell syntax plus JSON parsing checks -- all changed automation/config parses.
- Devcontainer contract tests and isolated image build/probe -- rebuild safety verified, or the host-only build/probe is explicitly reported outstanding.
- Before/after read-only snapshots -- assigned and neighboring AVD identities and reverse mappings are unchanged except for project 015's approved Metro mapping.

**Post-implementation evidence:**
- `bash scripts/dev/test-integration.sh` passed every gate, including the live assigned-AVD check, devcontainer contracts, CI smoke structure, and `test-project-android-isolation.sh`.
- The native-arm wrapper reproduced only the deferred SQLite and instrumentation-hook prerequisites. It introduced no ADB, identity, or cross-project failure.
- A bounded before/after run kept both AVD identities and all reverse mappings byte-for-byte unchanged; the running system was not reconfigured.
- Shell parsing and devcontainer JSON parsing passed. Docker is unavailable in this container, so the isolated image build/probe and live rebuild validation remain owner-run pre-merge checks.

## Suggested Review Order

**Device ownership and routing**

- Start with the fail-closed project AVD connector and exact Metro reverse.
  [`connect-project-android.sh:19`](../../scripts/dev/connect-project-android.sh#L19)

- Revalidate ownership before every long-running native-store device operation.
  [`run-store-native-arms.sh:109`](../../scripts/e2e/run-store-native-arms.sh#L109)

- Apply the same repeated ownership guard to shell and Maestro evidence.
  [`run-shell-cold-start-arms.sh:143`](../../scripts/e2e/run-shell-cold-start-arms.sh#L143)

- Own CI emulator launch and cleanup by verified identity and exact process.
  [`run-android-smoke.sh:31`](../../scripts/e2e/run-android-smoke.sh#L31)

**Container isolation**

- Bind project Metro to one loopback-only Windows port and exact AVD environment.
  [`devcontainer.json:55`](../../.devcontainer/devcontainer.json#L55)

- Preserve the dedicated-worktree and pull-request operating policy.
  [`AGENTS.md:87`](../../AGENTS.md#L87)

**Verification and deferred work**

- Exercise absent, wrong, recycled, offline, and failed-cleanup target cases.
  [`test-project-android-isolation.sh:63`](../../scripts/tests/test-project-android-isolation.sh#L63)

- Track incomplete native evidence and future hook-interface hardening separately.
  [`deferred-work.md:7`](../initiative-forgetfuldrinker/deferred-work.md#L7)
