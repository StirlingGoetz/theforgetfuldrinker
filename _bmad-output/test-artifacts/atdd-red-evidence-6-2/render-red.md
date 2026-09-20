# Story 6.2 ATDD RED evidence — render lane (Run 1)

- **Receipt id:** 6-2-attd-red-render
- **Date:** 2026-09-20 · **Worktree:** /workspace/.worktrees/agent-6-2-locked-payload-composition-20260919
- **HEAD at run:** 6aadae420f39448a69c9fd7557c9d82b9d8543d4 (frozen base; scaffolds uncommitted at run time)
- **Command:** `scripts/dev/test-unit.sh --render --filter=mobile`
- **Environment:** Node v24.18.0, pnpm 11.15.0, turbo 2.10.12, jest-expo (jest 29), linux devcontainer (060-dev).
- **Result: RED (behavioral) — 6 failed / 505 passed / 511 total, 34 suites (33 passed, 1 failed).**
- The 505 passing tests include EVERY pre-existing 6.1 pin in `share.render.test.tsx` — the scaffold is strictly additive (C01-3's re-pin left to DEV as sanctioned).

## Failing tests (all six are the NEW 6.2-COMP-001 scaffold arms)

- C01-1 sparse-name note gating on the locked `entryIsUnnamed` — RED: no note rendered in any state
- C01-2 note bytes + Edit push exactly `/entry/{enc}/edit`, no params — RED: no note, no push
- C01-3 focus-return re-read (first-focus guard, held target, param-change reset) — RED: `Expected number of calls: 2 / Received number of calls: 1` (the 6.1 body never re-reads on focus)
- C01-4 return-from-Edit recompose end-to-end (note disappears, buy unlocks, composer spy called for the HELD target, zero payload bytes in tree) — RED: `Expected number of calls: >= 1 / Received: 0` + note absence
- C01-5 NFR-8 vocabulary parity over the recorded composer output — RED: compose step never runs
- C01-6 C02-8 census extension (note control admitted, all other pressables still fenced) — RED: `Expected: true / Received: false` at `pressables.some(n => n.label === NOTE_BYTES_62)` (share.render.test.tsx L1186)

## RED reason

Behavioral, against the verified 6.1 body: no sparse-name note, no Edit push, no focus-return re-read, no composed-TEXT step exists. No import/compile/skip/zero-work failure masquerading as RED — the suite loads, 505 prior pins stay green, and each new arm fails on its own behavioral expectation.

## Scaffold mechanics recorded

- Second requireActual-wrapped spy over the public-entry `composeSharePayload` (C02-6 precedent) registered via `jest.mock("@forgetfuldrinker/domain")`; at RED the spy wraps `undefined` (the export does not exist — `jest.fn(undefined)` records nothing); once DEV lands the export the spy wraps the REAL composer. Import order frozen with a compile-time-stripped `declare const` statement (jest-hoist rule, AGENTS.md convention).
- `entryIsUnnamed` is imported from the requireActual-spread `share-decisions.ts` mock → the arms gate through the REAL production predicate (consumed, not forked).
- Cell 18 is pinned by LITERAL bytes (`No name logged yet — add one in Edit for a findable share.`, em dash U+2014) — robust to DEV's final key naming; the key itself is pinned in the CPIN block.

## Raw log

`raw-render-run1.log` (this directory).
