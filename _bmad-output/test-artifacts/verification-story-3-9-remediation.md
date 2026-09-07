# Validation receipt — Story 3.9 remediation wave 1 (verdict-as-save)

- Story: `3-9-verdict-as-save-write-failure-handling` — remediation wave 1 (loop step 10), fixing the complete consolidated obligation packet (OB-1…OB-8, ADV-1/ADV-2/ADV-4) from the step-9 review packet.
- Frozen review HEAD (base): `69ad12d4e24be59ef01672f4839ea6db91334256` (clean at wave start, verified).
- **Remediation code HEAD: `777a9c341df3828eb0d59bd5301d1072719a10f8`** — commit `fix(3.9): remediation wave 1 — transaction cleanup + announced outcomes` on branch `agent/3-9-verdict-as-save-write-failure-handling-20260907` (exact SHA pinned per ADV-2; every command below ran against this tree).
- Receipt placement: this receipt lands as the immediately following commit on the same branch (docs-only), so the branch tip is the remediation commit plus this receipt — no code delta between them.
- Story record: `_bmad-output/implementation-artifacts/3-9-verdict-as-save-write-failure-handling.md` (Dev Agent Record → Remediation Wave 1; Unset-Type Save Decision section). Status remains `review`; sprint-status unchanged (story already review).

## Fix summary (obligation → evidence)

| Class | Fix | Proving checks (all PASS post-fix) |
|---|---|---|
| OB-1 HIGH | `entry-write.ts`: COMMIT inside the guarded try; best-effort ROLLBACK of any open transaction (INSERT/DELETE/COMMIT phases) via an `open` flag; BEGIN failure surfaces with nothing to clean; `ERR_ENTRY_WRITE_FAILED` contract unchanged | Node `3.9-U02` failNextCommit arm (ROLLBACK after the failed COMMIT; `saveErrorCount()===1`; held input deep-equal; post-recovery save completes) + BEGIN-failure arm (no ROLLBACK attempt; next save runs its full window) |
| OB-2 HIGH | `new.tsx` failure arms post ONE serialized announcement carrying the frozen `errorEntryWriteLog` via the page serializer | Render `3.9-C10` (frozen copy announced, exactly one announcement); native spoken output pending/no-claim |
| OB-3 MED | `verdict-selector.tsx` saved branch: accessible name = caller's `savedLabel`, `disabled` accessibilityState + Pressable; `completeSave` posts the `logVerdictSavedMorph` confirmation | Render `3.9-C07` (name/state mirrored, one confirmation, no error copy on success, committed control never re-saves); native AT pending/no-claim |
| OB-4 MED | Navigation gates on the morph settle (`onSavedMorphSettled` — spring completion; immediate on the instant-swap arm), restoring morph(4)→navigate(5) | Render C01 (navigate deferred while the morph is held; settle → one catalog navigate); C04 (reduced-motion: immediate navigation) |
| OB-5 MED | Reduced-motion pin proven at the animation seam | Render C01 (`Animated.spring` called exactly once); C04 (NOT called under reduced motion) |
| OB-6 LOW-block | Save pipeline consults `discardRequestedRef` per-attempt (`isCancelled` post-mint pre-enqueue + at job start; completion path suppressed incl. a late morph settle); **seam defect found by the proving arm and fixed:** `discardDraft()` always delivers its singleton DELETE even when a save armed the suppression | Render `3.9-C08` (mint held through ✕→Discard: the DELETE delivers, NO INSERT ever lands, no post-discard navigate, no saved morph) + node seam arms (pre-enqueue cancellation; enqueued transaction skips at job start; no error counted, nothing held) |
| OB-7 LOW-block | Async-minter replay arm (the production SDK crypto seam shape) | Node `3.9-U02` (same BEGIN→INSERT→DELETE→COMMIT window; retry re-mints — mints 1 → 2, retry INSERT carries the re-minted id) |
| OB-8 LOW-block | Unset-type decision recorded: nonblank guaranteed — verdict-only taps persist the sanctioned `other` vocabulary id (see the story record's decision section; blank-type rejected per the derived-entry-naming contract) | Render `3.9-C09` (verdict-only INSERT `type="other"`; selected type verbatim) |
| ADV-1 LOW | Docstrings aligned to the real per-attempt mint BEFORE enqueue (`entry-write.ts` header + runtime docstring, `key.ts`); mint NOT moved (lowest-risk option recorded) | n/a (wording) |
| ADV-2 LOW | Exact SHAs pinned in this receipt | this document |
| ADV-4 LOW | Vacuous counter assert deleted from `packages/ui-native/src/index.test.ts` (the existsSync assert remains the live check) | suite green |
| ADV-3 LOW | Not addressed — display-mode a11y exposure deferred to the 4.2/4.3 consumer stories per the packet | — |

## Commands and totals (wrappers only; all green runs show positive work)

Worktree: `/workspace/.worktrees/agent-3-9-verdict-as-save-write-failure-handling-20260907` @ `777a9c3`.

1. `scripts/dev/test-unit.sh --filter=mobile` → **PASS** — `Spec Tests: 317 total, 317 passed, 0 failed`; mobile:test `tests 317 / pass 317 / fail 0`, `suites 25` (baseline 312 + 5 new arms: 2×OB-1, 2×OB-6 seam, 1×OB-7).
2. `scripts/dev/test-unit.sh --render --filter=mobile` → **PASS** — **31 suites / 297 tests, 297 passed, 0 failed** (documented packet baseline 293 tests + 4 new arms C07/C08/C09/C10 = 297; every pre-existing suite stayed green).
3. `scripts/gates/check-externalized-strings.sh` → **PASS** ("app and shared UI user-facing strings externalized"; no new user-facing copy was added — the wave reuses `errorEntryWriteLog` / `logVerdictSavedMorph`).
4. `pnpm --filter mobile lint` / `pnpm --filter @forgetfuldrinker/ui-native lint` → **0 errors** (49 pre-existing test-idiom warnings + 1 info, unchanged from the implementation baseline).
5. `pnpm --filter mobile typecheck` / `pnpm --filter @forgetfuldrinker/ui-native typecheck` → both **clean** (`tsc --noEmit` exit 0).
6. `scripts/dev/test-integration.sh` → **INTEGRATION: PASS** — all gates + all scripts/tests arms green in this run (58 PASS lines; `Spec Tests: 27 total, 27 passed` in the store-key sweep lane; terminal `INTEGRATION: PASS`). The known unrelated CI-side failure (Dependencies job, GHSA-6gmq-8vp8-gcm6 xmldom attribution) is a GitHub Actions observation and was NOT reproduced by the local wrapper in this run.

## Red-per-proving-check record (honest escalation trail)

- First render run: 6 arms failed (C04, C07, C10, C08, C09, U04). VERBOSE=1 same-wrapper escalation, full stream: `/workspace/.worktrees/loop-control/3-9-verdict-as-save-write-failure-handling-20260907/remediation-wave1-render-verbose.log`. Root causes: (a) the environment's real `AccessibilityInfo.isReduceMotionEnabled` resolves `true` and suite-shared native spies leak across arms → per-arm `pinReduceMotion` now pins the surface deterministically (house precedent 3.2-COMP-005b); (b) the completeSave reduced-motion navigate double-fired with the component's instant-swap arm → navigation unified through the single morph-settle gate; (c) announce spies re-adopted earlier arms' history → `mockClear()` after re-spying; (d) C08 asserted the discard DELETE before any flush → act flush added.
- Second render run: C08 exposed a REAL production defect — the save's `suppressForSave()` shares the draft session flag, so the explicit `discardDraft()` short-circuited and never cleared the row (the OB-6 invariant itself). Fixed in `connection.ts` (discard always delivers its idempotent singleton DELETE; verified against every 3.8 discard pin — none forbids a repeated delete).
- Third render run: C08's node-style two-argument `expect` (Jest takes one) — fixed. Terminal run: all green.
- Node lane re-run after the `connection.ts` fix: 317/317 (no 3.8 regression).

## Evidence boundaries (pending/no-claim — unchanged by remediation)

Native announcement rendering (OB-2/OB-3), on-device morph frame timing and navigation sequencing (OB-4), native display-mode a11y exposure (ADV-3), device budget E3-R8 / cold-start on a representative ARM target — all remain pending/no-claim obligations outside the wrappers per the standing release-evidence rule.

## Artifact paths

- Full logs: `/workspace/.worktrees/loop-control/3-9-verdict-as-save-write-failure-handling-20260907/remediation-wave1-{node,render,render-verbose,integration}.log`
- Review packet (obligations): `/workspace/.worktrees/loop-control/3-9-verdict-as-save-write-failure-handling-20260907/review-packet.md`
- Story record: `_bmad-output/implementation-artifacts/3-9-verdict-as-save-write-failure-handling.md`
- Implementation receipt (wave 0): `_bmad-output/test-artifacts/verification-story-3-9-implementation.md`
