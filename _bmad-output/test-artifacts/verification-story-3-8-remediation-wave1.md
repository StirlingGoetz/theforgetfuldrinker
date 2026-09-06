---
storyKey: '3-8-draft-continuity-discard'
producedBy: 'dev-story remediation wave 1 (opencode, GLM-5.3-Flash)'
producedOn: '2026-09-06'
reviewPacket: '/workspace/.worktrees/loop-control/3-8-draft-continuity-discard-20260906/review-packet.md'
frozenReviewHead: 'c1fbe5cc'
---

# Story 3.8 remediation wave 1 — verification receipt

All four packet obligations addressed in ONE wave. Runs used the repository
wrappers only; positive totals recorded so zero-work success can never
masquerade as evidence. The discard row-clear semantics, frozen copy, and 3.9
boundaries are unchanged.

## Findings → fixes

| ID | Severity | Fix |
| --- | --- | --- |
| CR-3.8-01 | HIGH | Post-discard suppression is now session-scoped. `draft-writer.ts`: the scheduler's `discard()` also clears the delivered-payload tracking (the delete empties the row, so nothing is "already persisted" — a re-typed byte-identical draft schedules again). `connection.ts`: `DraftRuntime.beginDraftSession()` re-arms the seam; `discarded` holds only until the next session begins. `new.tsx`: each mount opens the draft session (`beginDraftSession()` in the runtime-capture effect), mirroring the `discardRequestedRef` unmount-flush gate. The discarding session stays fully suppressed (schedule, flush, unmount flush); the deliver-or-cancel + FIFO delete guarantees are untouched. |
| TQ-1 | MEDIUM | Restored-draft composition coverage added (`draft-continuity-relaunch.render.test.tsx`): R2 seeds type/origin/flavor/intensity/distillery, changes one new field, advances the debounce window, and asserts the captured payload carries restored AND new fields (plus: a pure restore never re-writes — zero statements at mount); R3 seeds a draft and proves the ✕ exit shows the frozen confirmation once (byte-exact title/buttons) with no immediate `router.back`, and the Android hardware back is consumed on the restored-dirty form. |
| TQ-2 | LOW | The pre-boot-rejection I01 test now also asserts the positive exit arm — `expect(__control.calls).toContainEqual({ method: "back", args: [] })` — so a dead exit handler after a rejected read can no longer pass as "fresh". |
| CR-3.8-02 | LOW | The suggestion-row select routes through the touched-marking handler (`new.tsx` `handleExpressionSuggestionSelect` → `markTouched("expression")`), putting the tapped value on the same restore-race footing as typing. |

## Red proof (no-false-green)

With the three production files reverted to c1fbe5cc behavior (test files kept):

- Render lane: **1 failed / 279 passed** — `3.8-R1` failed exactly per the packet's
  proving check: `Expected: {"type": "scotch"} / Received: undefined` (the
  remounted session's `scheduleWrite` stayed suppressed).
- Node lane: **1 failed / 299 passed** — `3.8-R5` failed (`beginDraftSession is
  not a function`), pinning the seam-level re-arm + delivered-tracking reset.
- R2/R3/R4 and the TQ-2 assertion pass at both states by design: R2/R3 cover
  previously-untested journeys that already worked; R4's pure pre-read-tap race
  is unreachable through the public surface (revealing the suggestion row
  requires a keystroke, which already marks the field touched — the CR-3.8-02
  wiring is the packet's requested instrumentation, proven by R4's tapped-value
  survival + payload composition); TQ-2's addition is oracle completeness
  (packet-verified red via a dead exit handler, not via a production revert).

## Green totals (post-fix, wrappers)

| Lane | Wrapper command | Result |
| --- | --- | --- |
| Node (L1/L3) | `scripts/dev/test-unit.sh --filter=mobile` | **Spec Tests: 300 total, 300 passed, 0 failed** (23 suites; +1 test vs c1fbe5cc baseline 299) |
| Render (L2) | `scripts/dev/test-unit.sh --render --filter=mobile` | **Test Suites: 29 passed, 29 total; Tests: 280 passed, 280 total** (+1 suite, +4 tests vs c1fbe5cc baseline 28/276) |

New/extended suites: `draft-continuity-relaunch.render.test.tsx` (R1–R4,
stateful single-runtime harness — upserts/deletes mutate an in-memory
singleton row and `readRow()` goes through the real `readDraftRow` seam);
`draft-discard-behavior.test.ts` +R5 (session-scoped suppression at the seam);
`draft-continuity-exit.render.test.tsx` I01 +positive exit assertion. No frozen
C-suite pin weakened.

## Quality gates (terminal chain)

| Check | Command | Result |
| --- | --- | --- |
| Lint + format | `pnpm turbo run lint` (biome check) | exit 0 — 13/13 tasks; also repaired two c1fbe5cc-introduced format/typecheck defects in the touched test files (exit-file import shape; U08 indexed-access guard) and widened `setStoreRuntime` to accept the nullable holder state its implementation already keeps |
| Typecheck | `pnpm turbo run typecheck` | exit 0 — 13/13 tasks |
| Externalized strings | `scripts/gates/check-externalized-strings.sh` | PASS (no copy change) |

## Evidence limitations (pending/no-claim)

- No device-kill/relaunch (Journey J6 device arm), no E2E (Maestro), no native
  assistive-technology evidence, no representative-ARM release qualification is
  claimed by this wave; those remain independent pending obligations outside
  the wrappers.
- The save transaction, `ERR_ENTRY_WRITE_FAILED`, and the FR-12 inline notice
  remain Story 3.9's; discard row-clear semantics and the frozen copy are
  byte-unchanged.
