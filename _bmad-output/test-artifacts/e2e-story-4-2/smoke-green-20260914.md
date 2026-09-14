E2E smoke — Story 4.2 (merged main 8a74504; PR #644 merged under ACCEPT ruling 1 of 3)
RESULT: GREEN — real C1 flow completed on Pixel_9_Pro_XL_015 at emulator-5554 (2026-09-14, post host-side AVD restart)
Wrapper: scripts/dev/test-e2e.sh smoke (PREPARE connect-project-android.sh + run-shell-cold-start-arms.sh --smoke-only)

Supersedes: smoke-precondition-missing-20260914.log (same day — the named host-owned prerequisite
was cleared by the founder's host-side restart of the wedged AVD; nothing about the app diff changed).

Evidence:
- Ownership proven (both contract values) through scripts/dev/check-local-project-adb.py rc=0 and
  the host endpoint (emulator-5554 = Pixel_9_Pro_XL_015) before any mutation; foreign emulator-5556 untouched.
- Bridge restoration per the sanctioned E3-A2 procedure: container-local adb server (127.0.0.1:5037)
  + TCP bridge 5555 -> host.docker.internal:5555; the container key remained TRUSTED across the
  restart (E3-A2's persisted authorization); host ADB lifecycle never started/stopped/killed.
- Metro serving merged main (8a74504 tree, includes Story 4.2's catalog/search code) on container
  8081; devcontainer-published 127.0.0.1:8015:8081 host hop verified (packager-status:running);
  reverse device tcp:8081 -> host tcp:8015 established by connect-project-android.sh.
- Session-provisioned evidence tooling (image ships JDK/SDK-less by design): Maestro cli-2.8.0
  (CI-canonical sha256-verified install) + Temurin JDK 17 user-space; ADB budgets 120 s (C-2 lesson).
- C1 flow: maestro rc=0 gated EVERY step — all 7 asserted strings held (counted from the flow
  artifact, never console text); cold open on the P4-provisioned landing; chrome + ＋/⚙ navigation
  exercised (AC3 + FR-1 cold-open). Full capture: c1-smoke-green-20260914.log (this directory).
- Machine counter: COLD_START_TO_INTERACTIVE_MS=2336 (x86_64 diagnostic, development evidence only —
  the representative-ARM rule is untouched; publish authorization stays independently fail-closed on
  E2-A1/E3-A1/RQ-4.1; never a compliance claim).

Ruling note: the release-judge ACCEPT (ruling 1 of 3) rode the PRECONDITION-MISSING result as a
named condition; this post-close green run is new dated evidence completing that arm — the ruling,
its conditions, and the merge of record are unchanged. 4.2-B01 native assistive-technology,
representative ARM, and RQ-4.1 remain pending/no-claim.
