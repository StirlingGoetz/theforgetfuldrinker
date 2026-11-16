# Pixel startup and catalog scrolling — 2026-11-16

BMAD workflow: `bmad-testarch-nfr/Edit`. **All three scrolling trials PASS the declared session criteria.** The founder approved frame percentiles and missed display deadlines in place of an every-frame maximum. Before capture, the session declared **P95 <= 16.667 ms and app completion-deadline misses <= 1% per trial**; these exact numeric cutoffs were an operational interpretation, not separately user-specified.

## Results

Cold launch reached first display in **374.977 ms** (Perfetto); Android `am start -W` corroborated **377 ms**. This startup used a fresh, empty isolated installation. Fully interactive readiness is **unmeasured** because no fully-drawn signal was reported; first display does not establish that separate requirement.

| Trial | Frames | P50 ms | P90 ms | P95 ms | P99 ms | Maximum ms | Completion-deadline misses | Late presentations | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 1218 | 5.860 | 8.212 | 9.333 | 12.010 | 18.709 | 2 (0.164%) | 1 | PASS |
| 2 | 1212 | 5.832 | 8.023 | 8.988 | 11.175 | 13.127 | 0 (0.000%) | 0 | PASS |
| 3 | 1221 | 5.980 | 8.200 | 9.393 | 11.400 | 15.639 | 0 (0.000%) | 0 | PASS |

All 3651 expected/actual frames matched. No missing or negative durations, excluded slow frames, or reported trace errors, data loss, overruns or drops occurred. This covers the recorded trials, not every future frame.

Frame elapsed time is actual app-frame completion minus expected start; a completion after the matched expected end is a missed completion deadline. Both computed misses agree with Perfetto's `on_time_finish`. Trial 1 had one late presentation attributed to App Deadline Missed and 82 Buffer Stuffing frames with on-time presentation; these remain in the evidence. Trials 2 and 3 reported no jank. Percentiles use Perfetto's built-in `PERCENTILE`; standard Android startup and FrameTimeline tables provide the measurements.

## Build, device and workload

- Ordinary project base: `415d6efe4532d396af2795a86ab4d85b3b6ca9c6`, including the oversized-flavor-catalog restoration fix.
- Measured source: `dd4b56845394c0eb5a082a72eb0d29886577640c`; 196 app/source inputs verified without drift.
- Optimized non-debuggable release APK: bundled Hermes, ARM64, R8 minification and resource shrinking. APK SHA256: `0d18e0c2d8913398beeb81685eb682eacedcbc84461ee3428d0bdf7bf001efa1`.
- Separate package `com.forgetfuldrinker.benchmark.p20261113` retained existing synthetic seed/observation hooks; its custom native frame collector was not started. This was an instrumented release build, not the user's ordinary installed APK.
- Physical Google Pixel 9 Pro XL, Android 17, approved by the user as the target; no midrange-device qualification is implied.
- Each trial used 512 synthetic entries and twelve 750 ms upward swipes. Visible rows moved from 0–8 to 83–91, 83–91 and 83–92. No provider polling or ADB snapshots occurred between gestures.
- Google Perfetto 59.1 trace processor, exact qualified checksum verified.

## Durable evidence and scope

[Full-precision results and provenance](perfetto-performance-20261116.json) retain the thresholds, values, APK/source identity, four trace hashes and archive checksum. The raw traces, standard SQL and capture/cleanup receipts are retained locally in `E:\Documents\ChatGPT\Software Development\output\project015-perfetto-20261116\evidence.zip` (28,200,314 bytes; SHA256 `126e44315f35794e5c3d40931d772f43357ac2d0da3424e0eedfda7187d7f2e8`). All 66 manifest members were verified. Raw traces are outside Git.

This results-only merge brings no benchmark hooks, collectors, runners, monitoring framework or new release gates into main. The historical failed emulator diagnostic remains unchanged. [RQ-4.1](../../docs/catalog-performance-release-requirement.md) remains OPEN for distinct interactive-readiness evidence and final release-owner/candidate reconciliation; the scrolling measurements pass the declared session criteria.

The original app and its data were untouched. Existing phone and protected host backups retained the same checksum and 44 entries. The isolated test app and temporary phone captures were removed; the final receipt shows no task Perfetto process. No additional backup copies were created.
