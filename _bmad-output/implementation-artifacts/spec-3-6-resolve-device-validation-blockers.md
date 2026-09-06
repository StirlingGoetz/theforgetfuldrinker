---
title: 'Resolve Story 3.6 device-validation blockers'
type: 'bugfix'
created: '2026-09-06'
status: 'done'
baseline_commit: 'd03d1e0636c97ce201ff134f38194d384f6205e3'
review_loop_iteration: 2
context:
  - '{project-root}/AGENTS.md'
  - '{project-root}/_bmad-output/project-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 3.6 is complete but cannot be merged because device validation first saw a stale/empty AVD identity, while the local E2E wrapper invokes a CI-only runner that owns an ephemeral emulator and therefore conflicts with Project 015's assigned host AVD.

**Approach:** Revalidate the restarted assigned AVD, preserve the CI runner's self-owned lifecycle, and route local smoke through the existing host-safe cold-start runner in a single-smoke mode. Restore ignored BMAD materializations in the linked worktree from the verified main-worktree copy so integration can run without changing tracked tooling.

## Boundaries & Constraints

**Always:** Require `Pixel_9_Pro_XL_015` at `emulator-5554` before every device mutation; target ADB and Maestro explicitly; preserve the shared ADB server, foreign AVDs, Maestro history, Metro routing, CI runner behavior, fail-fast counts, and honest missing-precondition results.

**Ask First:** Any change to the assigned device/serial, shared ADB lifecycle, host port allocation, CI emulator ownership, or Story 3.6 product behavior.

**Never:** Create, delete, boot, kill, or rename a host AVD from the local wrapper; route local smoke through `run-android-smoke.sh`; weaken identity checks; treat an unexecuted arm as green; commit generated `.agents` or `.opencode` materializations.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|---------------------------|----------------|
| Restarted assigned AVD | Correct serial and AVD name | Integration identity gate passes | Stop before mutation on mismatch |
| Local smoke | Assigned AVD, APK, Metro and Maestro bridge ready | Run only C1 against the assigned AVD | Named red for each missing prerequisite |
| CI smoke | GitHub workflow runner | Continue using the self-owned `smoke` AVD lifecycle | Preserve owned cleanup and diagnostics |
| Recycled identity | Serial changes after initial proof | Stop before the next device operation | Never touch the replacement device |

</frozen-after-approval>

## Code Map

- `scripts/dev/test-e2e.sh` -- local capped E2E selector; currently misroutes smoke to the CI lifecycle runner.
- `scripts/e2e/run-shell-cold-start-arms.sh` -- host-safe exact-identity runner; add a C1-only selector.
- `.maestro/shell-smoke.yaml` -- local C1 flow; replace its retired log-placeholder assertion with the implemented screen anchor.
- `scripts/e2e/run-android-smoke.sh` -- CI-owned emulator lifecycle; preserve unchanged behavior.
- `scripts/tests/test-project-android-isolation.sh` -- device-ownership and runner-routing behavior.
- `scripts/tests/test-ci-structure.sh` -- CI must continue calling its owned runner directly.
- `docs/devcontainer.md`, `docs/ci-cd.md`, `AGENTS.md` -- local/CI runner ownership and verification contracts.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/e2e/run-shell-cold-start-arms.sh` -- add `--smoke-only` selection while preserving default C1/C2/C3 behavior and authoritative counts.
- [x] `scripts/dev/test-e2e.sh` -- connect/verify Project 015 and run the host-safe C1 smoke through the capped wrapper.
- [x] `scripts/tests/test-project-android-isolation.sh`, `scripts/tests/test-ci-structure.sh` -- prove local/CI routing, exact identity, no foreign-device mutation, and one-versus-three arm selection.
- [x] `.maestro/shell-smoke.yaml`, `scripts/e2e/run-shell-cold-start-arms.sh` -- assert the implemented log screen after navigation rather than the retired placeholder.
- [x] `docs/devcontainer.md`, `docs/ci-cd.md`, `AGENTS.md` -- document the durable runner split and executable local prerequisites.
- [x] Re-run integration and local smoke with positive counts; update Story 3.6 evidence and PR #425 without marking blocked arms green.

**Acceptance Criteria:**
- Given the restarted assigned AVD, when integration runs, then exact identity passes and all integration scripts execute successfully.
- Given local `scripts/dev/test-e2e.sh smoke`, when prerequisites hold, then only C1 runs on `Pixel_9_Pro_XL_015` and no emulator or shared ADB lifecycle is managed.
- Given the scheduled/manual CI workflow, when smoke runs, then it still directly uses the self-owned `smoke` runner.
- Given wrong, absent, or recycled identity, when local smoke starts or continues, then it fails before device mutation and never touches another AVD.

## Review Remediation

- [x] Verify `Pixel_9_Pro_XL_015` through the exact loopback ADB endpoint used by Maestro at wrapper entry and immediately before local Maestro execution.
- [x] Normalize local app state after ownership proof so fresh and draft-bearing runs both reach the same measured catalog launch.
- [x] Replace the retired settle marker with `What kind of spirit?` and exercise a first-open-only fake hierarchy.
- [x] Add controlled raw-ADB endpoint tests that distinguish a remote recycled identity from a divergent foreign local bridge.
- [x] Hard-pin production ownership checks to Maestro's actual `127.0.0.1:5037` endpoint; keep ephemeral ports inside direct helper tests.
- [x] Reject any local-smoke package override other than `com.forgetfuldrinker` before the first device operation.

## Spec Change Log

## Design Notes

Keep ownership policies in separate runners. The local wrapper selects the existing host runner's C1 path; the CI workflow continues to bypass the wrapper and invoke its ephemeral runner directly.

A wiped stock emulator also clears React Native's app-scoped debug-server preference. The host-safe runner must seed and verify `localhost:8081` after installing the debug APK; otherwise React Native selects its stock-emulator default (`10.0.2.2:8081`) and bypasses the owned ADB reverse.

## Verification

**Commands:**
- `scripts/dev/test-integration.sh` -- PASS: complete 56-script inventory, including device ownership and deterministic runner execution.
- `scripts/dev/test-e2e.sh smoke` -- PASS after fixed-endpoint and fresh-state validation: one C1 arm, seven assertions, zero failures on `Pixel_9_Pro_XL_015`; final exact-candidate x86_64 diagnostic cold start 2,656 ms.
- `scripts/dev/test-unit.sh --force` -- PASS: 344/344 tests.
- `pnpm exec turbo run lint typecheck build --force` -- PASS: 19/19 tasks.

The x86_64 timing is development evidence only. Representative ARM release qualification remains pending under the existing release contract.

## Suggested Review Order

**Ownership-safe entry point**

- Route local smoke through the assigned-device path and verify Maestro's bridge.
  [`test-e2e.sh:14`](../../scripts/dev/test-e2e.sh#L14)

- Require a live Metro publication before changing the owned reverse.
  [`connect-project-android.sh:40`](../../scripts/dev/connect-project-android.sh#L40)

**Fresh-AVD execution**

- Preserve preferences while atomically pinning the wiped emulator to device loopback.
  [`run-shell-cold-start-arms.sh:191`](../../scripts/e2e/run-shell-cold-start-arms.sh#L191)

- Keep the Metro override exclusive to local smoke mode.
  [`run-shell-cold-start-arms.sh:306`](../../scripts/e2e/run-shell-cold-start-arms.sh#L306)

- Assert the implemented logging form after navigation.
  [`shell-smoke.yaml:46`](../../.maestro/shell-smoke.yaml#L46)

**Evidence and contracts**

- Preserve authoritative E2E counters through capped green output.
  [`lib-filter.sh:57`](../../scripts/dev/lib-filter.sh#L57)

- Exercise one-arm, three-arm, atomic-preference, and identity isolation behavior.
  [`test-project-android-isolation.sh:186`](../../scripts/tests/test-project-android-isolation.sh#L186)

- Lock CI to its separately owned emulator lifecycle.
  [`test-ci-structure.sh:102`](../../scripts/tests/test-ci-structure.sh#L102)

- Record the local runner and wiped-state setup contract.
  [`devcontainer.md:137`](../../docs/devcontainer.md#L137)
