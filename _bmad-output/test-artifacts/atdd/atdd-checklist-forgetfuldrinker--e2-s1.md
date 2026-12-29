---
runScope: story
runKey: story-forgetfuldrinker--e2-s1
storyId: '2.1'
storyKey: !!str forgetfuldrinker--e2-s1
ticketRef: 2.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s1.md
workflowType: testarch-atdd
workflowStatus: completed
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-05-validate-and-complete']
lastStep: 'step-05-validate-and-complete'
lastSaved: '2026-08-15'
generatedTestFiles:
  - packages/design-tokens/src/tokens.test.ts
  - packages/design-tokens/src/contrast.test.ts
  - scripts/tests/test-purity.sh (2 arms added)
  - scripts/tests/fixtures/purity-bad-design-tokens/
  - scripts/tests/fixtures/purity-clean-design-tokens/
  - scripts/tests/test-token-only-styling.sh
  - scripts/tests/fixtures/token-only-clean/
  - scripts/tests/fixtures/token-only-bad-hex/
  - scripts/tests/fixtures/token-only-bad-px/
  - scripts/tests/fixtures/token-only-bad-arbitrary/
  - scripts/tests/fixtures/token-only-empty/
  - apps/mobile/jest.config.js
  - apps/mobile/jest.setup.ts
  - packages/ui-native/src/components/global-header.render.test.tsx
  - packages/ui-native/src/components/bottom-bar.render.test.tsx
  - packages/ui-native/src/components/drill-in-header.render.test.tsx
  - packages/ui-native/src/components/action-bar.render.test.tsx
  - packages/ui-native/src/components/section-label.render.test.tsx
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-2-1-design-tokens-design-system-chrome-components.md
  storyId: '2.1'
  storyKey: 2-1-design-tokens-design-system-chrome-components
  storyFile: _bmad-output/implementation-artifacts/2-1-design-tokens-design-system-chrome-components.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-2-1-design-tokens-design-system-chrome-components.md
resolvedSources: []
---

# ATDD Checklist — Story 2.1 (loop §3 step 4; interleave contract)

**Date:** 2026-08-15 · **TDD Phase:** 🔴 RED (verified — all scaffolds fail pre-implementation)

**Execution mode:** sequential. Harnesses: `node --test` (tokens — plain-Node per purity rule), jest-expo + RNTL 13 (render/mode-matrix, new infra installed this step per spine Stack), bash fixture harness (styling gate, Story 1.2 pattern). New harness deps pinned per story-file registry research; `jest-expo@57.0.4` rides one dated `minimumReleaseAgeExclude` entry (remove after 2026-08-17T15:52Z).

## Red-phase verification (run 2026-08-15, pre-implementation, worktree .worktrees/agent-E2-S1)

| Scaffold | AC | Red-state result |
|---|---|---|
| `tokens.test.ts` + `contrast.test.ts` | AC1, AC3 | 🔴 FAIL — `./colors.ts`/`./spacing.ts`/`./type.ts`/`./platform-constants.ts` absent (import error per file) |
| `test-purity.sh` design-tokens arms | AC1 | 🔴 FAIL — planted RN import in design-tokens NOT caught (gate scans domain/validation only today) |
| `test-token-only-styling.sh` | AC2 | 🔴 FAIL — `scripts/gates/check-token-only-styling.sh` absent |
| 5 × `*.render.test.tsx` (23 tests) | AC2, AC3 | 🔴 FAIL — "Element type is invalid … got: undefined. You likely forgot to export your component" ×23 — harness EXECUTES correctly (transform/resolve config proven; failure = missing implementations, R-002 closed) |

## Contract the scaffolds pin down (DEV must satisfy exactly)

1. **Token export shape:** `colors` = flat record of 12 plain hex-string values (camelCase keys: `bgBase`, `bgSurface`, `bgRaised`, `borderHairline`, `textPrimary`, `textMuted`, `textDisabled`, `accent`, `accentPress`, `onAccent`, `trackDim`, `error`); `spacing`/`typeScale` = flat records of 9 plain numbers (kebab keys `space-3xs..space-3xl` / `text-3xs..text-3xl`); `platformConstants` = `{ tapTarget: { minPt: 44, minDp: 48 }, chromeHeightDp: 56, breakpoint: { compactDp: 360, expandedDp: 480 } }`. All re-exported from the package public entry (`./index.ts`); zero runtime dependencies (purity trivially clean).
2. **Purity extension:** `check-purity` scans `["domain", "validation", "design-tokens"]`; planted `react-native` import inside design-tokens is named in a `VIOLATION:` line; relative + `node:`-builtin-only design-tokens tree stays green.
3. **Token-only styling gate:** `scripts/gates/check-token-only-styling.sh [target-root]` scans `packages/ui-native/src` non-test sources; `VIOLATION:` lines name file+value (#FF00AA · 37 · bg-[#E8A33D]); comments ignored (hex in comments never fires; proven by clean fixture comment); `0`/`1`-free rule = numeric literals on length properties are violations unless identifiers (token refs, `StyleSheet.hairlineWidth`, platform constants); annotated token math = identifiers only; empty scan set fails with `no scannable source files` + counters always printed.
4. **Component contracts (public entry exports):** named exports `GlobalHeader`, `BottomBar`, `DrillInHeader`, `ActionBar`, `SectionLabel`.
   - `GlobalHeader`: `{ title: string; action?: { icon: string; accessibilityLabel: string; onPress: () => void } }` — testIDs `global-header` / `-title` / `-action`.
   - `BottomBar`: `{ activeTab: 'catalog'|'palate'; labels: { catalog; log; palate }; logAccessibilityLabel: string; onTabPress(tab); onLogPress() }` — canonical global-* testIDs (`global-bottom-bar`, `global-tab-catalog`, `global-log-button`, `global-tab-palate`, `-icon`/`-label`/`-indicator` suffixes).
   - `DrillInHeader`: `{ exit: { kind: 'back'|'cancel'; accessibilityLabel: string; onPress: () => void }; title?: string }` — testIDs `drill-in-header`, `drill-in-header-exit`, `drill-in-header-title`; throws/clamps nothing — a missing SR label is impossible by type.
   - `ActionBar`: `{ actions: Array<{ key: string; label: string; icon?: string; accessibilityLabel?: string; onPress: () => void }> }` — 1–3 enforced by runtime throw; testIDs `action-bar`, `action-bar-action-${key}` (+`-icon`/`-label`).
   - `SectionLabel`: `{ label: string }` — testID `section-label`, textTransform uppercase, `accessibilityRole="header"`.
5. **Resolved-value assertions (R-006 canon):** render tests assert the RESOLVED style contract (flattened style values, SR labels via `getByLabelText`, roles via `getByRole`) — never prop plumbing or className passthrough. Interactive elements resolve ≥ `platformConstants.tapTarget.minPt` (44) width+height; chrome = 56dp + `StyleSheet.hairlineWidth` in `colors.borderHairline`; amber confined to active/selected indicators (never fills, never decoration).
6. **Bottom chrome safe-area:** `BottomBar`/`ActionBar` consume `react-native-safe-area-context` insets (jest mock wired in `apps/mobile/jest.setup.ts`); paddingBottom is a number ≥ 0 from insets.
7. **Repo wiring:** `turbo test:render` task exists (mobile only); `pnpm --filter mobile test:render` runs the suite; `scripts/check-all.sh` picks up both new harnesses by glob (no edit needed); `ci.yml` gains a render step in DEV.

## Data factories / fixtures / mocks

- Token tables + DS mode matrices are the fixtures (verbatim-source data, no faker needed — deterministic contract data by design).
- Planted-violation fixture trees committed under `scripts/tests/fixtures/` (excluded from repo sweeps; house convention from Story 1.2).
- Mocks: `react-native-safe-area-context/jest/mock` only. No network exist anywhere (AD-1 — network-first fragment not applicable).
- data-testid equivalents: the canonical*-testID map in contract §4 above (DS `global-*` IDs for bottom-bar per its Phase-5 note).

## Mock requirements for DEV

None beyond the safe-area mock (wired). jest-expo preset handles RN/Expo transforms; `@testing-library/react-native@13.3.3` + `react-test-renderer@19.2.3` declared in `packages/ui-native` devDeps (tests live in-package; run by mobile's jest with `roots` including `../../packages/ui-native/src`).

## Implementation checklist (DEV red→green)

- [ ] design-tokens: `colors.ts` · `spacing.ts` · `type.ts` · `platform-constants.ts` · `index.ts` re-exports → `pnpm --filter @forgetfuldrinker/design-tokens test` green (completeness + contrast)
- [ ] `check-purity.mjs`: add `"design-tokens"` to scanned list; gate header + docs/monorepo.md updated → `test-purity.sh` green
- [ ] `check-token-only-styling.sh` + `.mjs` (tokenizer reusing `scan.mjs` conventions) → `test-token-only-styling.sh` green on all 6 arms
- [ ] 5 components + public-entry exports → `pnpm --filter mobile test:render` green (23 tests)
- [ ] Placeholder swap: remove `tokensVersion`/`uiKitVersion` + their 2 placeholder tests; mobile placeholder route consumes a real token; repo `check-all` green
- [ ] Uniwind maturity evidence (Task 3) + `ci.yml` render step + docs
- [ ] Estimated effort: 5–8h (per test design)

## Red-green-refactor workflow

Red verified above. Green = implement contract sections in order 1→7. Refactor = none needed beyond DEV discipline; test-review + adversarial review at loop steps 6–7.

## Execution commands

- All new scaffolds: `bash scripts/check-all.sh` (currently red on the 3 gate arms; placeholders green)
- Tokens only: `pnpm --filter @forgetfuldrinker/design-tokens test`
- Render only: `pnpm --filter mobile test:render`

## Notes

- Peer warnings at install (`react-native-worklets`, radix `react-dom`) pre-exist on main — unchanged by this story's additions (verified same count on main checkout).
- No-false-green canon honored: every red arm names what is absent; clean fixtures assert PASS so pre-extension coincidental greens can't double as coverage.
