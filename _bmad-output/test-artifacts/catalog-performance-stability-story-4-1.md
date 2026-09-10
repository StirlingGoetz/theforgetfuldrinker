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

Pending canonical rebuild and repeated corrected-harness execution.
