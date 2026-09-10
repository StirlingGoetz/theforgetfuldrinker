# Story 4.1 Catalog Performance Stability

## Triggering failure — preserved

- Candidate: `8ab81d8bd07fc94eeb6c3408a7e978b7356445f6`
- Command: `scripts/dev/test-e2e.sh catalog-performance`
- Target: `Pixel_9_Pro_XL_015` / `emulator-5554`, Android display verified at 60 Hz
- Corpus: 512 rows
- Result: **FAIL**, 6 JavaScript callback intervals, mean `33.20756666657204 ms`
- Full series: `37.65009999927133`, `28.33600000012666`, `34.35969999991357`, `32.46460000053048`, `33.32149999961257`, `33.11349999997765` ms
- Disposition: retained in Git history and superseded only by a corrected native whole-series harness; this failure is not excluded or relabeled.

## Root-cause diagnostic

The original screen instrumentation started a JavaScript `requestAnimationFrame` loop only at `onMomentumScrollBegin` and stopped it at `onMomentumScrollEnd`. The measured 6–13 callback deltas therefore represented a variable momentum tail, not the complete native gesture. A separate Android `gfxinfo` reset followed by one complete 3,000 ms device swipe captured 119 available native inter-frame intervals: mean `19.747898369747915 ms`, minimum `16.666666 ms`, maximum `33.333332 ms`, with 22 dropped intervals. This proves both an instrumentation defect and real rendering instability.

## Remediation evidence

- Candidate `7af4cd59126872ecee84b27ae21e03a5f6db3c80`, first corrected-harness execution: **FAIL**. Run 1: 70 intervals, mean `25.476189457142873 ms`; run 2: 71 intervals, mean `24.882628112676073 ms`; run 3: 60 intervals, mean `28.611109966666678 ms`; aggregate: 201 intervals, mean `26.20232067661698 ms`. Each full series included one `399.999984 ms` pre-swipe setup gap, exposing that the isolated measurement flow still performed a selector assertion after Android's buffer reset. The remaining `33.333332 ms` intervals also retained real frame misses.
- Follow-up removes every pre-swipe command from the measurement flow, removes the obsolete JavaScript momentum sampler, and reduces off-screen `FlatList` work without assuming fixed row height.
- Candidate `84e1f415ece34e9b3408845275d1569bf8b50c69`, full-buffer execution before native momentum markers: **FAIL**. Run means were `28.10457403921571 ms` over 51 intervals, `27.956988129032272 ms` over 62, and `27.083332250000012 ms` over 64; aggregate `27.683614711864465 ms` over 177. Android rows showed 30 Hz input-injection frames, then contiguous 60 Hz native momentum, then unrelated post-gesture rendering after a 400 ms idle gap. Treating every frame drawn between harness reset and report collection as scrolling conflated three phases.
- The final boundary uses page-emitted native momentum begin/end markers only; Android `IntendedVsync` timestamps inside that interval form the complete judged series. Input injection, readiness, and report rendering stay outside the measurement by construction, not as slow-frame exclusions.
- Candidate `d4b99c1eb3d110305ced5ae0857d54c303180bc7`, first native-momentum-bounded execution: **FAIL**. Runs 1 and 2 were stable at `16.666665999999996 ms` over 41 intervals and `16.666666 ms` over 37. Run 3 measured `17.117116432432432 ms` over 37 because one frame took `33.333332 ms`; aggregate `16.81159353043481 ms` over 115. Android framestats attributes the miss to the preceding frame's `36.001646 ms` completion and `22.880946 ms` issue-draw start, reached only after the third consecutive swipe advanced beyond the three-viewport render window.
- Candidate `cb71396ab5c5550e2a619299c7ffdac39b6f50fc`, five-viewport execution: **FAIL** by one frame. Run 1: 40 intervals at `16.666666 ms`; run 2: 37 at `16.666666 ms`; run 3: 37 at `17.117116432432432 ms`, containing one `33.333332 ms` interval; aggregate `16.81286482456143 ms` over 114. The repeatable third-swipe miss proves window expansion alone only delays the virtualization refill.
- The final product adjustment keeps five viewports and halves each background refill from four rows to two while retaining variable-height row support. This bounds per-frame UI traversal rather than hiding the refill behind a larger window.
- Candidate `61921d7a079b10d75e12da405ef531b51ad4d160` was rebuilt through the canonical 499-task debug chain. Its first execution stopped before measurement when Maestro's Android driver timed out; the wrapper recorded `PRECONDITION-MISSING` and no frame claim. With no stale process/forward present, the unchanged candidate was retried.
- Stability set 1: **PASS**. Run 1: 39 intervals, mean `16.666666 ms`, 69 captured Android rows / 40 bounded timestamps. Run 2: 37 intervals, mean `16.666666 ms`, 74 captured / 38 bounded. Run 3: 38 intervals, mean `16.666666 ms`, 68 captured / 39 bounded. Aggregate: 114 intervals, mean `16.666666000000028 ms`, zero exclusions.
- Stability set 2 on the unchanged `61921d7a079b10d75e12da405ef531b51ad4d160` product bytes: **FAIL**, so set 1 is not accepted as stable alone. Run means were `17.129628944444438 ms` over 36 intervals, `18.686867939393938 ms` over 33, and `18.468467729729728 ms` over 37; aggregate `18.081760283018884 ms` over 106. Each missed interval follows a UI traversal of 18–29 ms while a two-row virtualization batch mounts.
- Final adjustment: retain the five-viewport look-ahead but mount one background row per batch, directly bounding the measured traversal unit without altering the 50 ms scheduler, content, or evidence threshold.
- Candidate `f05f57f4e3a6b94a01e614dbe59a4dd1d2dad317` was rebuilt canonically. Its first harness attempt ended `PRECONDITION-MISSING` before a verdict because repeated forward flings reached a list boundary and one trial exposed fewer than two native momentum frames. Alternating forward/reverse/forward bounded gestures keeps every trial on real 512-row Catalog content; this is a measurement precondition correction, not a frame exclusion.
