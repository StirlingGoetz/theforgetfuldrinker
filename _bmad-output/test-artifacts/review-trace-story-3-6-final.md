# Story 3.6 consolidated acceptance trace

Accepted source/test snapshot: `5386da3602d5629af5dc1572a91ba1c9cabcea82`; base `d3b6690c7c8274d92bfa311d8c354aa5ddeb7d4d`. All mandatory product and device-validation findings are closed.

| AC | Evidence / verdict |
|---|---|
| AC1 | PASS: honest null defaults, order, one scroll container, no fabricated marker, and silent initialization. |
| AC2 | PASS: measured geometry, taps/drags, clamps, malformed input, termination, and independent axes. Native scrolling remains unmeasured. |
| AC3 | PASS: all six modes, static read, precise original values, and strict controlled accessible sequential recovery. |
| AC4 | PASS: pure projection and JSON plus migrated SQLite fixtures selecting values, types, and SQL NULL. |
| AC5 | PASS: exact midpoint/endpoints, all-axis wording, targets, and layout properties. Native speech and 130% appearance remain unmeasured. |
| AC6 | PASS: product continuity and locality gates remain green; the complete 56-script integration inventory and owned-device C1 smoke pass. |

## Device-validation trace

| Criterion | Coverage |
|---|---|
| DV-AC1 | FULL: the host endpoint identifies `Pixel_9_Pro_XL_015` at `emulator-5554`; integration passes 56/56. |
| DV-AC2 | FULL: local smoke verifies the same identity through Maestro's fixed loopback endpoint, runs only C1, and manages no emulator or shared ADB lifecycle. |
| DV-AC3 | FULL: scheduled/manual CI still invokes its separately owned `run-android-smoke.sh` lifecycle directly. |
| DV-AC4 | FULL: absent, wrong, recycled, divergent-loopback, and foreign-package cases fail before prohibited mutation with exact-reason assertions. |

The final real-device capture completes all seven executable assertions and records `COLD_START_TO_INTERACTIVE_MS=2656`. This x86_64 result is diagnostic only; representative ARM qualification remains pending with no compliance claim.

`SHARED-02` remains an accepted nonblocking LOW advisory. Future draft/save work and Epic 4 read-page integration remain excluded.

DOX pass: root `AGENTS.md` owns this trace; no child boundary or index changed.
