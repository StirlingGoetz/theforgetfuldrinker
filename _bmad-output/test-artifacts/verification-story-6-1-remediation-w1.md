# Story 6.1 — Remediation Wave 1 Verification (share entry point & three targets)

- Story: `6-1-share-entry-point-three-targets`, phase remediation wave 1
- Executor route: frozen `primary-high` on opencode; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; effort: null (unavailable); provider usage/turn metrics: null.
- Worktree: `/workspace/.worktrees/agent-6-1-share-entry-point-three-targets-20260919`, branch `agent/6-1-share-entry-point-three-targets-20260919`.
- Before HEAD: `037e805e876921154bb3bfdacbf6df2bd334d52f` (verified == expected HEAD, clean, before writing).
- After HEAD: committed at the single remediation commit (see Change Record below; worktree ends clean).

## Remediated findings (dispositions)

| Finding | Severity | Disposition |
|---|---|---|
| a11y-buy-reason-not-exposed (MEDIUM, blocking) | a11y | FIXED — the disabled buy row's host accessible name composes the target label + the frozen reason (both frozen cells verbatim, punctuation-only join, no new copy cell); named/available rows stay reason-free. Pinned: C02-7 byte-exact composed name + reason-free available rows; C02-4 carries the explicit named-state/disabled-row reason. Native AT traversal stays pending/no-claim. |
| u01-1-rich-base-masking (MEDIUM, blocking) | test-quality | FIXED — U01-1 rewritten over the fact-stripped base (each row isolates its naming fact) + the one-real-fact/whitespace-only-others row (5 rows). Killer-proven: planted name_override-only mutant → RED 463/464 exactly at U01-1 `{"distillery":"Ardbeg"}` (`true !== false`); mutant reverted → green 464/464 (corrections log item 7). |
| c02-3-funnel-claims-unasserted (MEDIUM, blocking) | test-quality | FIXED — all six arms (missing, rejected, 3 unreadable shapes + NEW fail-closed-module-error) now prove: exclusivity census (no target rows; painted texts exactly chrome title + error pair; exactly two pressables), `ERR_ENTRY_NOT_FOUND` never rendered (+ no painted `ERR_` text), and the action routes exactly one `router.back()` / zero push+navigate (pressed inside the QuietError subtree — the frozen "Back" labels collide by design). |
| c02-7-named-control-existential-only (MEDIUM, blocking) | test-quality | FIXED — the unnamed tree is unmounted before the named tree renders (isolated control): `accessibilityState {disabled: false, selected: false}`, bare-label accessible name, `queryByText(reason)` null. C02-4 rider pins `disabled: false` on the named buy row. |
| share-page-uncaught-fact-typeerror + sec-01 (LOW rider, correctness-class) | code-acceptance | FIXED — every decision-module call site lives inside a page-level catch funneling the fail-closed `TypeError` into the EXISTING `errorEntryNotFound` full-page arm (the 5.2 conformant-catcher precedent); the availability decision moved from render-time to COMMIT-time state (a fail-closed render throw is structurally impossible); the switch seam consults the committed decision. The module's fail-closed contract is untouched. Pinned: C02-3's `fail-closed-module-error` arm (readable-shaped row, `distillery: 42` → error arm, never a crash). |
| surplus-reason-key-export (LOW advisory) | risk-shared-api | FIXED — `SHARE_BUY_REASON_KEY` demoted to a module-local const; only the typed `reasonKey` field travels. Zero external consumers (worktree grep confirmed). |
| projection-aliasing-latent (LOW advisory) | risk-shared-api | FIXED, record-only — `pickFields` pass-through semantics UNCHANGED; the consumer obligation recorded in the AGENTS.md Share flow contract and the story file Dev Notes boundary section (6.2/6.3 consumers must never mutate a returned projection in place; `flavor_tags` aliases the held snapshot). |
| c02-2-gate-never-resets-unproven (LOW advisory) | test-quality | FIXED — new C02-2b (sanctioned post-plan case ID, the C02-5b precedent): a param-change landing whose re-read never resolves HOLDS the previous committed body (rows + held selection, no bare-chrome reversion, no recompose). |
| u01-6-purity-clause-narrowed (LOW advisory) | test-quality | FIXED — new U01-7 Node-lane source census: the module declares ZERO runtime value imports (type-only admitted), with teeth proving the matcher recognizes a planted value import and admits a type-only one. |

## Authoritative lane totals (fresh execution, truncated wrappers, from the worktree)

| Lane | Command | Result |
|---|---|---|
| Node | `scripts/dev/test-unit.sh --filter=mobile` | `Spec Tests: 464 total, 464 passed, 0 failed`; reporter `tests 464 / suites 47 / pass 464 / fail 0 / skipped 0`; Turbo `Tasks: 1 successful, 1 total`, 0 cached |
| Render | `scripts/dev/test-unit.sh --render --filter=mobile` | `Test Suites: 34 passed, 34 total; Tests: 505 passed, 505 total`; Turbo `Tasks: 1 successful, 1 total` |
| Full unit | `scripts/dev/test-unit.sh` | `Spec Tests: 559 total, 559 passed, 0 failed`; Turbo `Tasks: 12 successful, 13 total` (1 cached sibling) |
| Lint + typecheck | `pnpm exec turbo run lint typecheck` | `Tasks: 13 successful, 13 total` |
| Integration | `scripts/dev/test-integration.sh` | `INTEGRATION: PASS` (74 PASS lines; sibling gates green untouched incl. `check-externalized-strings.sh`, `check-zero-nag-prompts.sh`) |
| E2E | not applicable | no device/browser lane in 6.1 — the story's native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim; no device work implied by this wave |

Baseline arithmetic: Node 463 (implementation) → 464 (+1 = U01-7); render 503 (implementation) → 504 (automation-expansion C02-5b) → 505 (+1 = C02-2b); full unit 558 → 559.

## Killer-mutant proof (u01-1-rich-base-masking — planted, observed RED, reverted)

1. **Planted** (`entryIsUnnamed` mutated to consult ONLY `name_override`): `scripts/dev/test-unit.sh --filter=mobile` → RED `Spec Tests: 464 total, 463 passed, 1 failed` — the single failure is exactly U01-1, `AssertionError: a present naming fact must name the entry: {"distillery":"Ardbeg"}` (`true !== false`) at the strengthened fact-stripped matrix. The pre-fix matrix could not produce this failure (every row carried `name_override`). Log: `story-6-1-rem1-mutant-u01-1.log`.
2. **Reverted before commit** (diagnostic evidence only): the same lane → green 464/464. Log: `story-6-1-rem1-node.log`.

## First-run digest (render lane)

The first render run of the wave was RED `1 failed, 504 passed`: C02-3's action press used `screen.getByRole("button", { name: errorEntryNotFoundAction })`, but the frozen action label ("Back") is byte-identical with the chrome exit's `backActionLabel` — "Found multiple elements with role: button, name: Back". Fixed by scoping the press to the QuietError subtree (`within(screen.getByTestId("quiet-error")).getByRole("button")` — the error action is that subtree's ONLY button), after which the lane went green 505/505. Log overwritten: `story-6-1-rem1-render.log` (the red cause is recorded here).

## Cheap checks

- `biome check` on the four touched linted files: 0 errors; 25 warnings = the pre-existing house set (22 `noNonNullAssertion` in the render suite + 1 pre-existing unused import) + 2 new `noNonNullAssertion` warnings of the SAME recorded house idiom class (`rows[2]!`, `mockRead61.mock.calls[1]!` in the new pins) − 1 (`within` is now genuinely used).
- Typecheck caught and fixed one new-file defect before the green run: `new URL(..., import.meta.url)` is not a valid `readFileSync` path under the repo's types — switched to the house Node-lane pattern `join(import.meta.dirname, …)` (the `wiring-*.test.ts` precedent).

## Changed paths (committed)

- `apps/mobile/app/entry/[id]/share.tsx` — the composed accessible name for the disabled buy row (both frozen cells verbatim, punctuation-only join); page-level fail-closed `TypeError` catch at the read commit and the switch seam; availability computed at COMMIT (held display state) instead of render-time module calls; error-funnel helper commits snapshot+availability+gate atomically.
- `apps/mobile/src/data/share-decisions.ts` — `SHARE_BUY_REASON_KEY` demoted to a module-local const (comment records the demotion); zero behavior change.
- `apps/mobile/src/data/share-decisions.atdd.test.ts` — U01-1 rewritten over the fact-stripped base + the whitespace-others row (title/comment carry the explicit w1 reason); NEW U01-7 runtime-import source census with teeth.
- `apps/mobile/app/entry/[id]/share.render.test.tsx` — C02-3 rebuilt as the six-arm funnel suite with exclusivity/ERR-code/one-back proofs (+ the fail-closed-module-error arm); C02-7 isolated named tree + composed-name pins; C02-2b gate-hold arm; C02-4 `disabled:false` rider + explicit named-state reason comment.
- `AGENTS.md` (root DOX) — Share flow contract: the composed accessible-name clause, the page-level fail-closed catch + commit-time availability + gate-hold clause, the projection-aliasing consumer obligation, the module-local reason-key note.
- `_bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md` — corrections log items 7–14 (DEV-wave remediation entries).
- `_bmad-output/test-artifacts/verification-story-6-1-remediation-w1.md` — this artifact.
- `_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md` — Dev Notes boundary sentence (aliasing obligation) + Dev Agent Record wave summary + File List.

Evidence logs (ignored control location `/workspace/.git/implementation-loop-015/evidence/`): `story-6-1-rem1-{node,render,unit-full,lint-typecheck,integration,mutant-u01-1}.log`.

## Decisions

- The accessible-name composition rides a local const in the row map (not inline JSX) — the externalized-strings gate's named-prop channel stays clean (the 5.5 lesson); the composition is call-site-owned from the two frozen cells only, no new string cell (integration gate PASS confirms).
- `decideTargetAvailability` moved from render-time to commit-time state to eliminate the fail-closed render-throw class structurally rather than catching mid-render; the recompose seam contract (synchronous, snapshot-only, arity 2) is unchanged and all C02-6 pins stay green.
- The mutant run is diagnostic evidence (planted → observed RED → reverted); no planted arm is committed.
- Zero `packages/domain` or `packages/ui-native` edits; 6.2/6.3/6.4 surfaces untouched (no template text, no preview, no send mechanics; `errorShareCompose` pair still UNCONSUMED); frozen cells byte-unchanged; RQ-4.1 receipts/machinery, Catalog/Palate surfaces, device ownership, and workflow files untouched.
- Pending/no-claim obligations untouched: native assistive-technology traversal, native spoken output, representative-ARM evidence remain outside this story's lanes.
