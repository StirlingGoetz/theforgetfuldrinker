# Story 5.5 — Remediation Wave 1 Verification (one-time milestone suggestion)

- Story: `5-5-one-time-milestone-suggestion`, phase remediation wave 1
- Executor route: frozen `primary-high` on opencode; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; effort: null (unavailable); provider usage/turn metrics: null.
- Worktree: `/workspace/.worktrees/agent-5-5-one-time-milestone-suggestion-20260919`, branch `agent/5-5-one-time-milestone-suggestion-20260919`.
- Before HEAD: `9388cc76ea133f4a1d6f32f17eef41e760f07a44` (verified clean, expected HEAD matched).
- After HEAD: committed at the single remediation commit (see Change Record below; worktree ends clean).

## Remediated findings (dispositions)

| Finding | Packet(s) | Severity | Disposition |
|---|---|---|---|
| 5.5-access-dismiss-host-action-undisclosed | access | MEDIUM (blocking) | FIXED — action-composed SR accessible name |
| stale-epoch-gate-commit-window | code + secrecy (same root cause) | MEDIUM (blocking) | FIXED — post-gate-await epoch re-guard + C01-9 pin |
| 5.5-access-host-touch-target-unpinned | access | LOW advisory | FIXED (ride-along) — C01-1 host floor pin |
| u02-3-message-overclaims-travel | migration | LOW advisory | FIXED (ride-along) — honest message scoping |
| 5.5.readgate-write-observation-gap | testquality | LOW advisory | FIXED (ride-along) — U02-3/U02-5 write-silence pins |
| 5.5.schema-pin-first-occurrence | testquality | LOW advisory | FIXED (ride-along) — occurrence-count assertions |
| 5.5.row11-write-half-unpinned | testquality | LOW advisory | FIXED (ride-along) — C01-10 defense-in-depth probe |
| root-dox-cta-page-action-stale | code | LOW advisory | FIXED (ride-along) — AGENTS.md line 197 refreshed |
| milestone-fastpath-write-skips-get-first | code | LOW advisory | FIXED, record-only — clause + module header scoped to the canonical entry point; NO get-first guard added to the fast path (no product behavior change) |
| zero-nag-gate-wrapper-mode-644 | code | LOW advisory | FIXED — mode-only `chmod +x`, git records `100755` |
| 5.5.gate-plant-scratch-leak | testquality | LOW advisory | FIXED — scratch `rmSync` before every terminal `process.exit` inside the try; finally kept for throw paths |

## Authoritative lane totals (fresh execution, truncated wrappers, from the worktree)

| Lane | Command | Result |
|---|---|---|
| Node | `scripts/dev/test-unit.sh --filter=mobile --force` | 441/441 tests, 43 suites, 0 failed / 0 skipped (`Spec Tests: 441 total, 441 passed, 0 failed`) |
| Render | `scripts/dev/test-unit.sh --render --filter=mobile --force` | 488/488 tests, 34/34 suites, 0 failed (fresh run, 0 cached; base 486 + C01-9 + C01-10) |
| Gate selftest | `bash scripts/gates/check-zero-nag-prompts.sh --selftest` | PASS `checked=8` |
| Gate plants ×5 | `bash scripts/gates/check-zero-nag-prompts.sh --plant <kind>` | all five exit 1 with their named VIOLATION (below) |
| Gate direct-exec | `./scripts/gates/check-zero-nag-prompts.sh --selftest` | PASS `checked=8` (mode-fix proof at runtime; `git ls-files -s` shows `100755` at commit) |
| Typecheck | `pnpm --filter mobile typecheck` | exit 0 |
| Sibling gates over changed files | zero-nag main scan; palate-copy-thresholds; externalized-strings | all PASS (65 files / registry 3 / sanctioned 1 / unexplained 0; 133 copy cells; 66 files) |

Named plant VIOLATIONs (offender, never the sanctioned surface): `review` → settings.tsx in-app-review-rating-api (StoreReview); `badge` → catalog.tsx badge-counter (setBadgeCount); `timer` → entry/[id].tsx delayed-prompt-timer (promptAfterDelay); `copy` → en.ts solicitation copy cell "plantedNag"; `drop-sanctioned` → palate.tsx registry drift (fail-closed).

Wrapper digest note: the first Node run of the wave was RED — `check-externalized-strings.sh` flagged the template literal placed directly in the `accessibilityLabel` prop (channel 2 named-prop position). Fixed by composing the two frozen cells into the module-scope constant `MILESTONE_DISMISS_SR_NAME` (punctuation-only join, no inline copy), after which all lanes went green. Log: `story-5.5-rem1-node.log` (final green overwrote the red digest; the red cause is recorded here).

## Red-by-removal proofs (fix temporarily reverted → named failure observed → fix restored; recorded here, not as separate suites)

- **Probe A (SR disclosure composition)** — `accessibilityLabel` reverted to the bare headline cell: render lane RED `4 failed, 484 passed, 488 total`; failures are exactly the re-pinned host-name lookup sites (C01-1, C01-7, C01-8, C01-10; e.g. `palate.render.test.tsx:2188 getByRole(... HOST_SR_NAME)` unable to find). Log: `story-5.5-rem1-rbr-a.log`. Restored; lanes green.
- **Probe B (post-gate-await re-guard)** — second `epochRef.current !== epoch` guard removed: render lane RED `1 failed, 487 passed`; failing test exactly `5.5-COMP-001 C01-9` at `palate.render.test.tsx:2152` (`expect(queryByText(HEADLINE)).toBeNull()` received the stale banner — the superseded epoch's late gate resolution re-rendered over the newer epoch's Near-empty commit). Log: `story-5.5-rem1-rbr-b.log`. Restored; lanes green.
- **Probe 1 (host touch target)** — `styles.milestoneBanner` `minHeight` removed: render lane RED `1 failed, 487 passed`; failing test exactly `5.5-COMP-001 C01-1` on the host `minHeight).toBe(tapTargetFloor)` assertion. Log: `story-5.5-rem1-rbr-1.log`. Restored; lanes green.

## Gate-leak fix proof (advisory 5.5.gate-plant-scratch-leak)

- `/tmp` `zero-nag-gate-plant-*` directory count before the five plant arms: 26 (pre-existing leaks from pre-fix runs); after all five arms: 26 — zero new scratch roots leaked (pre-fix, each arm leaked exactly one). All five arms still exit 1 with their named VIOLATIONs and `--selftest` still reports `checked=8`.

## Changed paths (committed)

- `apps/mobile/app/(tabs)/palate.tsx` — SR name composition (module-scope constant from the two frozen cells) + banner comment disclosing the permanent one-time consequence; post-gate-await epoch re-guard + two-await/two-guard comment.
- `apps/mobile/src/strings/en.ts` — additive third cell `milestoneSuggestionDismissAction` = "Dismisses this suggestion permanently" (SR-only; no digit tokens; block comment updated).
- `apps/mobile/src/strings/content.test.ts` — CPIN-1 re-pinned: three verbatim cells, title updated with the explicit 5.5 remediation w1 reason.
- `apps/mobile/app/(tabs)/palate.render.test.tsx` — every host name lookup re-pinned to the composed SR name with explicit w1 re-pin reasons (C01-1, C01-2, C01-4, C01-5, C01-7, C01-8 ×2); C01-1 host touch-target pin; NEW C01-9 (gate-await re-guard) and C01-10 (row-11 write half) probes.
- `apps/mobile/src/data/milestone-suggestion-sqlite.atdd.test.ts` — U02-3 honest restore-shaped-meta message + populated-read write-silence pin; U02-5 S0/S1 write-silence pins.
- `apps/mobile/src/data/schema.test.ts` — A2 pin occurrence-count assertions (indexOf === lastIndexOf for both key names) before the placement checks.
- `apps/mobile/src/data/milestone-suggestion.ts` — module header comment scoped: exactly-once on the canonical `recordMilestoneDismissed`; gate-informed fast path documented; no code change.
- `scripts/gates/check-zero-nag-prompts.sh` — mode-only fix (100644 → 100755), zero content change.
- `scripts/gates/lib/check-zero-nag-prompts.mjs` — plantedArm scratch cleanup before every terminal exit.
- `AGENTS.md` (root DOX) — 5.5 clause stale-suppression sentence extended with the two-await/two-guard shape; "never re-written" half scoped to the canonical entry point with the gate-informed fast-path statement; line-197 cta-button sentence now names the Story 5.5 milestone suggestion as the page-action consumer.
- `_bmad-output/test-artifacts/verification-story-5-5-remediation-w1.md` — this artifact.

Evidence logs (ignored control location `/workspace/.git/implementation-loop-015/evidence/`): `story-5.5-rem1-{node,render,gate-selftest,gate-plant-review,gate-plant-badge,gate-plant-timer,gate-plant-copy,gate-plant-drop-sanctioned,gate-direct-exec,rbr-a,rbr-b,rbr-1}.log`.

## Decisions

- The `accessibilityLabel` composition rides a module-scope constant (not inline JSX) to satisfy the externalized-strings gate's named-prop channel; the composition is still call-site-owned from the two frozen cells only (no new pre-composed string cell, per the assignment).
- Render-lane baseline arithmetic: the implementation record's 485 predates the automation-expansion leaf's added case (486 at HEAD 9388cc76); +2 this wave = 488.
- `scripts/gates/AGENTS.md` intentionally unchanged: the plantedArm fix is hygiene inside the existing shared wrapper+lib/selftest/plant shape; no shared rule altered.
- No product behavior change beyond the two MEDIUM fixes and the SR-name disclosure (advisory 7 is record-only; the fast path keeps its gate-informed direct upsert).
- Pending/no-claim obligations untouched: native assistive-technology traversal, native spoken output, representative-ARM evidence remain outside this wave.
