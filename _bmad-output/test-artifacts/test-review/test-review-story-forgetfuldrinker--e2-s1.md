---
runScope: story
runKey: story-forgetfuldrinker--e2-s1
storyId: '2.1'
storyKey: !!str forgetfuldrinker--e2-s1
ticketRef: 2.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowType: testarch-test-review
date: '2026-08-15'
reviewer: 'TEA test-review (executed by Kilo per manual loop §3 step 6)'
migratedFrom:
  path: _bmad-output/test-artifacts/test-reviews/test-review-story-2-1.md
  storyId: '2.1'
resolvedSources: []
---

# Test Review — Story 2.1: Design Tokens & Design-System Chrome Components

## Scope

The story's full test surface: node suites (`packages/design-tokens/src/tokens.test.ts`, `contrast.test.ts`, `packages/ui-native/src/index.test.ts`, `apps/mobile/src/global-css-tokens.test.ts`), the five RNTL mode-matrix suites (27 tests after hardening), and the two gate harnesses touched (`test-token-only-styling.sh` new, `test-purity.sh` extended) plus their fixture trees.

## Automation expansion record (loop §3 step 6, `*automate`)

ATDD contract (23 render + 7 token + 2 structural + 13 gate arms) was AC-complete; expansion therefore targeted **edge cases and negative paths only** (no duplicate coverage):

| Addition | Where | Proves |
|---|---|---|
| Negative raw length (`marginTop: -8`) named | fixture + harness arm | negative-length offenders not exempt |
| Short/alpha hex forms (`#FFF`, `#E8A33DFF`) named | fixture + 2 arms | hex grep isn't 6-digit-only |
| Multi-offender file names BOTH offenders | fixture + 2 arms | violation listing isn't first-hit-only |
| Legal number forms green (flex 2, opacity 0.5, zIndex 3, elevation 4, exact `0` padding/border, identifiers) | `token-only-clean-edge` fixture | no over-broad false positives |
| Relative-unit arbitrary (`w-[50%]`), template-literal classes, comment-only raw values green | same fixture | string-channel discipline per docs |
| Test-file exemption (`edge.test.ts` carrying `#FF00FF` ignored) | same fixture | gates scan styling sources only |
| ActionBar 4 actions throws and names the capacity | action-bar suite | upper bound of 1–3 contract |
| BottomBar `activeTab="palate"` mode mirror | bottom-bar suite | indicator/label logic isn't catalog-biased |

## Quality findings (self-hardening, remediated in-flight)

| # | Issue found | Disposition |
|---|---|---|
| TR-1 | `expect(typeof root.paddingBottom).toBe("number")` on the zero-inset jest mock is green even if insets never flow (mock default `bottom: 0` is a number) — the "safe-area proof" arm was structurally incapable of failing | **Fixed** — both bottom-chrome suites now wrap `SafeAreaProvider initialMetrics` (bottom 24) and assert the exact resolved `paddingBottom: 24`; positive channel, fails on plumbing loss |
| TR-2 | BottomBar suite initially asserted tabs via only one active mode (`catalog`) — an activeTab-direction bug (indicator pinned to the first slot) would pass | **Fixed** — `palate` mode mirror arm (this story's hardening table) |

## Harness hygiene

- node suites: `node:assert/strict` + explicit counters printed (`tokens scanned: 12/9/9`, contrast pairs `5 evaluated`, `sync 12/12`) — vacuity would be visible, never silent; empty-record assertions bound key sets before values (drift loud in either direction).
- Render suites: resolved-value assertions (flattened style props, `getByLabelText`, `getByRole`) — never prop plumbing; safe-area mocked once via the documented `jest.setup.ts` pattern; all suites deterministic (stateless components, no clocks, no randomness, no shared state; `.only`-safe).
- Gate harness: expect.sh conventions (named needles `grep -qF`, accumulated FAILURES list, idempotent read-only runs); needles are the offending VALUES, not exit codes — the wrapper-self-match and racing-grep classes from Epic-1 can't recur (no log greps, no sleeps anywhere).
- Fixture trees: planted-violation fixtures committed under `scripts/tests/fixtures/` (sweep-excluded by standing convention), each named for its deviation class; pre-existing purity fixtures gained the third scanned package additively (scanned-set hardness preserved from the first commit).
- Red-phase provenance intact: every green arm recorded red pre-implementation with a named absence (ATDD checklist §Red-phase verification).

## Residual risks (for the adversarial layers to probe)

- The token-only gate reads `classifySource` string spans; computed className composition (`"p-" + size`, template `${}` bodies) is invisible — known limitation absorbed by constitution/PR review; Edge Case Hunter should probe the recorded limitation line vs gate behavior.
- Gate LENGTH_PROPS list is denylist-shaped (elevation and any RN prop not listed pass numerically) — Edge Case Hunter: `transform: [{ scale: 2 }]` array-form values, `borderWidth: 01` octal-ish forms, CRLF line endings in fixtures.
- The @theme↔design-tokens sync test asserts presence, not absence — extra stale vars in global.css pass; Blind Hunter should weigh whether a stale-token arm is earned now or at 2.4 route consumption.
- Biome-format ↔ maestro-extractor tension resolved by a `biome-ignore format` suppression on `app/index.tsx` — suppression scope is one JSX node; AA layer should verify it doesn't mask sibling lines.
- `classifySource` added to the shared `scan.mjs` (shared-central-file edit): maskedSource semantics unchanged, but AA layer should confirm no behavior shift in the four existing gates consuming the tokenizer.

## Verdict

Test surface is AC-complete with honest provenance (red → green per arm), deterministic, non-vacuous, and hardened at the negative-path edges that matter for a gate-driven design-system story. **PASS** — residual risks handed to the adversarial layers (loop §3 step 7) as probe seeds.
