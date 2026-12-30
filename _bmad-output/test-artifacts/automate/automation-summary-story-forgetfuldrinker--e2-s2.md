---
runScope: story
runKey: story-forgetfuldrinker--e2-s2
storyId: '2.2'
storyKey: !!str forgetfuldrinker--e2-s2
ticketRef: 2.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
workflowType: 'testarch-automate'
date: '2026-08-16'
author: 'Murat (TEA, loop step 6a — fresh worktree session)'
inputDocuments:
  - '_bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md'
  - '_bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-2.md'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md'
migratedFrom:
  path: _bmad-output/test-artifacts/automation-expansion-story-2-2.md
  storyId: 2-2
  storyKey: 2-2-quiet-error-externalized-copy-infrastructure
  storyFile: _bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-quiet-error-externalized-copy-infrastructure-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s2.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-2.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-2.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
---

# Automation Expansion — Story 2.2: Quiet Error & Externalized-Copy Infrastructure (loop step 6a)

**Worktree:** `/workspace/.worktrees/agent-E2-S2` (branch `agent/E2-S2`, baseline chain 768427c → e65196f → 52ff859)
**Mode:** BMad-integrated, expand-beyond-ATDD (green-seeking hardening; zero application-code edits, zero manifest/lockfile edits)
**Constraints honored:** no-false-green conventions (loop manual §3 — counters asserted in every added arm; needle/vacuity triple guards on every grep-based proof); no existing arm weakened, skipped, or reworded; no green by config change.

## Pre-expansion baseline (verified this session before any edit)

| Surface | Command | Result |
|---|---|---|
| domain node | `cd packages/domain && node --test` | 11/11 |
| mobile node | `cd apps/mobile && node --test` | 12/12 |
| ui-native node | `cd packages/ui-native && node --test` | 4/4 |
| RNTL render | `cd apps/mobile && jest` | 6 suites, 53/53 |
| strings gate harness | `bash scripts/tests/test-externalized-strings.sh` | PASS |
| full gate+arm sweep | `bash scripts/check-all.sh` | CHECK-ALL: PASS (10/10 gates + 36 harness arms) |
| supply-chain ratchet (F1) | `bash scripts/tests/test-supply-chain-ratchet.sh` | PASS (baseline prune 768427c confirmed; file untouched) |

## Expansion implemented (per-candidate ROI calls)

### (1) Gate hardening fixtures per remaining named prop — IMPLEMENTED

Gate channel 2's maintained prop list is three entries (`accessibilityLabel`, `accessibilityHint`, `placeholder`); ATDD planted only `accessibilityLabel="…"`. Every remaining entry and literal form now has its own red arm; each VIOLATION was empirically proven against the gate before harness wiring (rc=1, value+file named):

- `scripts/tests/fixtures/strings-bad-a11y-hint/` — `accessibilityHint="…"` direct literal (needle `Zephyr mandolin corncob velvet`).
- `scripts/tests/fixtures/strings-bad-placeholder/` — `placeholder="…"` direct literal (needle `Tangerine wheelbarrow opal freight`).
- `scripts/tests/fixtures/strings-bad-brace-form/` — `accessibilityLabel={"…"}` brace form (needle `Kernel harbinger plumbago sonnet`) — the `{…}` cannot launder a direct literal into a keyed reference (design §B channel 2).
- `scripts/tests/fixtures/strings-bad-multiline-jsx/` — multi-line JSX text child (needle `Juniper wagon beacon lullaby`, contiguous in-file fragment; gate reports the whitespace-normalized full value) — copy cannot hide behind a line wrap.
- Harness (`test-externalized-strings.sh`): 8 new `expect_fail_named` arms (value+file × 4 fixtures) driven by the same needles.txt single-source pattern with haystack-present greps.
- **Needle-leak guards** (new): every `strings-bad-*` needle is asserted absent from the gate wrapper, gate lib, and harness source at run time (anti self-match, hardening the authoring-time guard-b discipline into a live arm).
- **Concatenation-evasion record-proof** (new): the gate header's recorded evasion surface must keep documenting string `CONCATENATION` and `template` interpolation smuggling (known evasion owned by constitution + PR review). Asserts the record, never its silent erosion; proven fireable (an over-specified first needle failed red against the wrapped header wording and was corrected).

### (2) Classifier adversarial shapes — IMPLEMENTED (2 arms, domain node suite)

- **Impostor discrimination arm:** stringy `{ canceled: "true" }`, numeric `{ canceled: 1 }`, case-mutated `"DismissedAction"`/`"DISMISSEDACTION"`, nested `{ result: { canceled: true } }`, picker-shaped-without-canceled — all 6 must SURFACE (strict `=== true` / exact-string discrimination; counter printed).
- **Frozen/activityType/primitives arm:** frozen picker-cancel + frozen dismissal still suppress (`Object.isFrozen` asserted first as vacuity guard), dismissal-with-activityType suppresses, success-with-activityType surfaces, 5 primitives (0, false, `""`, `"canceled"`, `"dismissedAction"`) all surface (counter printed). All green against the shipped classifier unchanged — no implementation edit needed.

### (3) Brand-deny-list discipline — IMPLEMENTED (1 arm, mobile node suite)

Deny-list curation arm: entries pre-trimmed, ≥3 chars, case-insensitively de-duplicated, and never mutually subsuming (no entry is a substring of another — a subsumed longer entry is redundant next to the shorter whole-word mark and signals un-curated growth). Counter printed: 4 marks, 12 ordered pairs checked. Entry-length discipline already existed (kept); the dedupe/subsumption classes are the extension (R-005 curation made observable).

### (4) QuietError a11y hardening — IMPLEMENTED (3 arms, render suite)

- **Color-never-sole-signal (explicit arm, both variants):** the message text resolves to `colors.textPrimary` and not `colors.error`; the recovery action is fully operable label-first (visible label ×1 + SR-labeled control ×1, color-independent). Meaning carrier ≠ hue.
- **Android 48dp platform swap:** non-vacuity guard `minDp !== minPt` (48 ≠ 44), then `jest.isolateModules` + `Platform.select` mocked to the default branch: (a) the component's module-scope `Platform.select` call is captured with spec `{ios: minPt, default: minDp}` (BH-6 precedent), and (b) the isolated component is rendered via an isolation-paired `react-test-renderer` (second-React hooks break and RNTL self-registering `afterAll` mid-test both diagnosed and routed around) — resolved min dims ≥ 48dp on the SR-labeled control.
- **Long-copy wrapping (both variants):** 219-char message (>180 asserted first as non-vacuity guard) renders in full with `numberOfLines` never set (wrap, never truncate), recovery action still exactly one operable control.

### (5) Amendment #1 revisit (composition-suppression pair) — PAIR KEPT (verified, recorded)

Requirement: collapse the two-part proof into a real domain-import arm ONLY if the apps/mobile→domain edge exists. Evidence this session: `apps/mobile/node_modules/@forgetfuldrinker/` = {config-typescript, design-tokens, ui-native} and `packages/ui-native/node_modules/@forgetfuldrinker/` = {config-typescript, design-tokens}; neither manifest `@forgetfuldrinker/domain` — pnpm isolation confirms the edge is absent (2.3's per Design/Amendment #1). Collapse condition unmet → the pair (real §C mapping in `errors.test.ts` + render idiom on the pinned tokens) stands. Re-resolution target: Story 2.3, which declares the edge.

## Non-vacuity / guard discipline on every added arm (loop manual §3)

- Node suites: counters printed and asserted (`impostor discrimination: 6 adversarial shapes`, `2 frozen + 2 activityType`, `5 primitives`, deny-list `4 marks × 12 pairs`); `Object.isFrozen` vacuity guard precedes the frozen-shape assertions.
- Render suite: behavioral assertions carry vacuity guards inline (constants-differ, length>180, getAllBy* exact counts before style reads).
- Harness: needles.txt triple pattern per fixture (lines present, haystack grep of planted file, value+file named fail arms); live needle-leak guards; record-proof proven fireable red-then-green at authoring.
- Green-arm inventory preserved and extended, never touched: every pre-existing arm passes unchanged (counters below).

## Post-expansion terminal inventory (all commands run in this worktree, 2026-08-16)

| Surface | Command | Result |
|---|---|---|
| domain node | `cd packages/domain && node --test` | **13/13** (11 + 2 hardening) |
| mobile node | `cd apps/mobile && node --test` | **13/13** (12 + 1 discipline arm) |
| ui-native node | `cd packages/ui-native && node --test` | **4/4** |
| RNTL render | `cd apps/mobile && jest` | **6 suites, 56/56** (53 + 3 hardening; quiet-error 21) |
| strings gate harness | `bash scripts/tests/test-externalized-strings.sh` | PASS (expanded: 13 fail-named arms total — 5 pre-existing + 8 new across 4 fixtures — plus live needle-leak guards, record-proof arms, counters/idempotence/wiring unchanged) |
| full sweep | `bash scripts/check-all.sh` | **CHECK-ALL: PASS** — 10/10 gates + 36/36 harness arms (supply-chain ratchet green post-prune; CI-behavior live probes green) |
| Biome lint/format | `pnpm lint` | 7/7 turbo tasks (`biome check --write` applied to the 3 edited test files, then clean) |
| typecheck | `pnpm typecheck` | 6/6 (`tsc --noEmit` incl. `@ts-expect-error` probes untouched by these arms) |
| expo export | `cd apps/mobile && pnpm build` | iOS bundled (1179 modules) + Android bundled (1448 modules) |
| workspace tests | `pnpm test` | 6/6 packages FULL TURBO |

## Story bookkeeping performed

- Story file: Task 6 + terminal sub-checkbox ticked `[x]` (the F1-blocked terminal chain now runs fully green — checkbox reality enforced by the evidence table above); Change Log row 1.1 added. No other task state touched (DEV's Completion Notes List / File List untouched — record-shape rule intact).

## Findings for downstream steps

- None at defect severity. Implementation code untouched and all new arms passed against it unchanged — no remediation bounce required.
- For 6b/7 scrutiny: (a) the android swap arm renders via isolation-paired `react-test-renderer` and queries by `accessibilityLabel` prop (RNTL `getByLabelText`-equivalent) — a deliberate pattern, not a regression of RNTL-first convention; (b) gate-harness record-proof asserts honest *documentation* of the concatenation evasion class, never detection — adding detection is a constitution-level gate change, deliberately out of scope.

**Generated by**: BMad TEA Agent — Murat (loop step 6a, manual loop §3)
**Workflow**: `bmad-testarch-automate` · story-scoped, fresh worktree session
**Next**: loop step 6b — `bmad-testarch-test-review` audits quality of this suite + the pre-existing arms
