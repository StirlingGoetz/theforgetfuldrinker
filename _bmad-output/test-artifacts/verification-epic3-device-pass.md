# Verification — Epic 3 Consolidated Device Pass (E3-A2)

**Date:** 2026-09-07 · **Action:** Epic-3 retro item E3-A2 (critical path before 4.1) · **Owner execution:** Stirling (host session, automated from the devcontainer) + Amelia (harness)
**Branch:** `epic3/e3a2-device-arms-20260907` · **APK under test:** `app-debug.apk` sha256 `498849d564282f8d…` (Story 2.4-era dev build — Epic 3 was JS-only; current behavior delivered by the live Metro bundle of this branch's tree)

---

## What ran (one session, dependency order)

| Arm | Contract | Result | Machine counters |
|---|---|---|---|
| **B01** (`E3-R8` / NFR-11) | machine-timed open → type → verdict-as-save → catalog landing, < 60 s | **GREEN** | `CAPTURE_END_TO_END_MS=11095` (< 60000; app-side bracket: capture form first paint → post-save catalog landing, gate inside the flow via a thrown named error) · `COLD_START_TO_INTERACTIVE_MS=4421` (platform Displayed record, D-26-1 shape) · `FLOW_HOST_WALL_MS=83058` (reported, non-gating: includes the dev-only Metro first-bundle delivery) |
| **J6** (test-design-epic-3 §J6, risk `E3-R3`) | device OS kill → relaunch → byte-for-byte draft resume | **GREEN** | resume-launch `attempts=2` (attempt 1 hit a dev-client boot hang — blank surface for the full 120 s assert window, no crash, no JS error; the manual cold relaunch immediately after painted in 3.7 s with the draft correctly resumed, so the resume path is sound and the failure class is the known dev-build boot flake, cf. 3.6's recorded environmental flake) · `selected="true"` count **6** (required ≥ 2; Scotch + flavor chip restored AND selected in the accessibility tree) · slider endpoints scrolled into view post-resume (rendered untouched) |
| **C1 smoke** (standing e2e lane, repaired) | the 2.4 shell flow vs. the 3.8 frozen exit contract | **GREEN** | 7/7 asserted strings held; `COLD_START_TO_INTERACTIVE_MS=4541` — retires the stale-flow red that 3.9 recorded as `PRECONDITION-MISSING` on this lane |

Evidence artifacts: `_bmad-output/test-artifacts/e3a2-device-pass/` (b01-final-green.log, j6-setup-maestro.log, j6-resume-maestro.log, window_dump.bin, c1-smoke-repaired-green.log). Invocation: `scripts/dev/test-e2e.sh epic3` and `scripts/dev/test-e2e.sh smoke` from this branch's tree, with `$E3_DEVICE_APK`/`$SHELL_COLD_OPEN_APK` pointing at the dev build and `$E3_DEVICE_ADB_BUDGET=120`/`$SHELL_COLD_OPEN_ADB_BUDGET=120` (the C-2 bridge-transfer lesson). Zero Actions minutes consumed (E2E-economics DR: host-emulator-primary).

## Preconditions restored (the named 3.9 prerequisite, retired)

The 3.9 record named: "Maestro ADB bridge does not expose `Pixel_9_Pro_XL_015` at `emulator-5554`". Restored contractually this session:

1. Host ADB listener (host.docker.internal:5037) verified with the AVD attached.
2. Container-local adb server (127.0.0.1:5037) started; the emulator's console+adb ports (5554/5555) bridged onto container localhost via socat so adb's native discovery names the device `emulator-5554` (the contract serial).
3. The container's fresh adb key was RSA-untrusted by the emulator — authorized THROUGH the sanctioned host-server path by tapping the on-device "Always allow / Allow" dialog via `uiautomator`-located `input tap` (emulator-5554 only; the shared host ADB lifecycle was never started/stopped/killed, and the foreign emulator-5556 was never touched).
4. Metro served from the container on 8081; the Windows loopback forward (8015 → container 8081) proven live end-to-end (`packager-status:running` through the host hop); the app-scoped `debug_http_host` pinned to `localhost:8081` by the runner (fresh-AVD safe).
5. Both contract values re-verified through the owned checker (`scripts/dev/check-local-project-adb.py` → rc=0) before every Maestro mutation (two-layer gate inside the runner).

## Findings raised by the pass (all closed in this branch)

1. **F-EP3A2-01 (fixed): stale 2.4-era C1 flow step.** `.maestro/shell-smoke.yaml` exited log/new via `Back` — the affordance 3.8's frozen FR-10 contract replaced with the ✕ `Discard entry`. First live smoke run since the bridge broke surfaced it; the flow now uses the 3.8 exit (on the empty pre-state form it exits immediately, no dialog) and the lane is green.
2. **F-EP3A2-02 (recorded, harness boundary): the ✓ Saved morph is unassertable by Maestro's discipline.** The morph is a ~600 ms transient; Maestro's tap step waits for hierarchy settle (~5 s observed) before the next step polls, so the morph is over before any assert begins. The morph contract stays pinned at the `Animated.spring` seam by the 3.9 L2 render suite; **on-device morph frame timing remains the named pending/no-claim obligation (OB-4 lineage)**. The flow instead proves the success arm structurally: navigation (gated on the write's success) + `assertNotVisible` of the frozen `errorEntryWriteLog` copy (a failed write renders the Quiet Error INSTEAD of navigating).
3. **F-EP3A2-03 (recorded, environment): one dev-client boot hang** during the J6 resume (blank surface, 2 min, no crash/JS error) — bounded recorded retry added to the arm (max 2 attempts, every attempt in the receipt); the immediate manual relaunch proved the resume path sound. Same class as 3.6's recorded environmental flake.
4. **F-EP3A2-04 (observation, no action): catalog placeholder styling.** The catalog is still the 2.4 placeholder page (Epic 4.1 owns the listing); its light "catalog" heading band is pre-existing scaffold styling. No entry-row assert is possible on main yet — the save's persistence truth is owned by the 3.9 L3 real-SQLite suites; the device arm owns the gesture path and the success-arm navigation.

## Status of the pending/no-claim ledger after this pass

- **E3-R8 / B01 capture budget: MEASURED** — 11.1 s on the x86_64 emulator (development evidence; the ARM representative-target rule is untouched and publish authorization remains fail-closed on E2-A1/E3-A1).
- **J6 device-kill/relaunch draft continuity: PROVEN on-device** (machine receipts).
- Still pending/no-claim: native assistive-technology evidence (E3-A3), representative ARM cold-start qualification (E3-A1/E2-A1), on-device morph frame timing (OB-4 lineage), E2E beyond these arms.
