# Story 6.3 ATDD RED evidence — mobile Node lane (Run 2: CPIN block)

- **Receipt id:** 6-3-attd-red-node
- **Date:** 2026-09-20 · **Worktree:** /workspace/.worktrees/agent-6-3-preview-is-the-promise-20260920
- **HEAD at run:** `eec1b66b7afc20c1ed11c34e83c33928dd2b0f3a` (same frozen base; scaffolds uncommitted — byte-identical to the committed state)
- **Command:** `scripts/dev/test-unit.sh --filter=mobile` (truncated wrapper; Turbo `node --test` via `mobile#test`)
- **Environment:** Node v24.18.0, pnpm 11.15.0, turbo 2.10.12, linux devcontainer (060-dev).
- **Scaffold bytes at run:** `apps/mobile/src/strings/content.test.ts` sha256 `9c7b937b90d5b3e1…` (583 → 674 lines; strictly additive).
- **Result: RED (behavioral) — `Spec Tests: 489 total, 483 passed, 6 failed` (Turbo fail-fast RED; positive execution).**

## Failing tests

Designed reds (the CPIN-6.3 block, `apps/mobile/src/strings/content.test.ts`):

1. **Story 6.3 CPIN-6.3a** — `AssertionError: 6.3 CPIN-6.3a RED: the frozen cell "sharePreviewLabel" is absent from the seeded table — DEV Task 2 adds the additive cells (expected byte-exact: "EXACTLY WHAT SENDS:")` — the named missing-cell RED via the defensive table lookup (the 6.1/6.2 CPIN pattern; never a load failure).
2. **Story 6.3 CPIN-6.3b** — `AssertionError: 6.3 CPIN-6.3b RED: the share page does not consume the preview cell "sharePreviewLabel" yet — DEV Tasks 2–3 add the additive cells and render them` — the consumed-cells continuity RED; the 6.4-pair-unconsumed half passed (never weakened).

Sanctioned collateral (recorded, the 6.1 precedent — NOT a scaffold defect; resolves when DEV Task 2 lands the cells):

3. **`3.1-INT-011`** (+ its parent `Story 3.1 integration contracts` marker and the `content.test.ts` suite marker) — REGRESSION_GUARDS spawns `content.test.ts` standalone and asserts a clean exit; the new RED scaffolds make that spawn non-clean until the cells land. Identical class to the 6.1 CPIN red receipt; nothing weakened.

All other mobile Node suites stayed green (483 passed).

## RED reason

The three additive preview cells (`sharePreviewLabel` / `sharePreviewEditIcon` / `sharePreviewEditLabel`) do not exist in the seeded table and the share page does not consume them — the CPIN block's named assertions fail behaviorally. The CPIN block is the SANCTIONED pre-implementation phase (story Task 2) and is NOT one of the three binding interleave families; the binding reds ride the render lane (see `render-red.md`).

## Raw log

`node-red.log` (this directory, gitignored `*.log`).
