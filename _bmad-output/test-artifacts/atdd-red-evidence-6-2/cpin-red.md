# Story 6.2 ATDD RED evidence — CPIN block, mobile Node lane (Run 1)

- **Receipt id:** 6-2-attd-red-cpin
- **Date:** 2026-09-20 · **Worktree:** /workspace/.worktrees/agent-6-2-locked-payload-composition-20260919
- **HEAD at run:** 6aadae420f39448a69c9fd7557c9d82b9d8543d4
- **Command:** `scripts/dev/test-unit.sh --filter=mobile` (mobile Node lane; the brief's red-order step 3 sanctions exactly this lane for the CPIN family — recorded here as a third receipt alongside the assignment's two family runs; no product edits, wrapper discipline honored)
- **Environment:** Node v24.18.0, pnpm 11.15.0, turbo 2.10.12, linux devcontainer (060-dev).
- **Result: RED for CPIN-1; CPIN-2 (green-now consumption guard) PASSED.**
- **Authoritative totals: 465 total, 462 passed, 3 failed** (vs the 6.1 baseline 464/464: +1 net test — the two new CPIN tests, one passing).

## Failures (3)

1. **`Story 6.2 CPIN-1` (the intended RED):** `AssertionError: 6.2 CPIN-1 RED: the frozen cell "shareFriendIntroLoved" is absent from the seeded table — DEV Task 4 adds the additive cells (expected byte-exact: "I loved this {category}:")` — actual `'undefined'`, expected `'string'` (defensive table lookup; named missing-cell RED, never a load failure).
2. **`3.1-INT-011` (EXPECTED CASCADE, not an independent defect):** the pre-existing "boot/chrome/taxonomy/key/draft/meta/token/string guards execute cleanly" guard asserts `content.test.ts` executed cleanly (expected 8 clean executions, actual 7). It fails ONLY because CPIN-1 fails inside that file; it returns green automatically when DEV lands the 18 cells. Recorded here so the parent does not misread it as collateral damage.
3. Suite-level echo of the same file failure.

## What the CPIN block pins (scaffold form, byte-exact)

- CPIN-1: all 18 additive cells (17 composer template cells + `shareSparseNameNote`) byte-exact per the story spec's §Frozen-copy inventory (em dash U+2014; ASCII apostrophe in "isn't"), each DISTINCT and EXACTLY-ONCE across the whole table, no `\p{Nd}` digit tokens.
- CPIN-2: consumed-cells guard (`logIntensity{Sweet,Dry,Light,Full,Smooth,Punchy}`, `logTypeScotch`, `catalogTypeOther`, `shareTarget*`, `shareBuyNeedsNameReason`) byte-exact + the 6.1 CPIN-2 negative extended: `errorShareCompose`/`errorShareComposeAction` stay seeded, byte-exact, and UNCONSUMED by `share.tsx` (6.4's pair; D9 — a composer TypeError rides the existing page-level catch into the 4.6 error arm).

## Raw log

`raw-cpin-run1.log` (this directory).
