---
ticket: 3
type: feature
status: done
baseline_revision: 01bb58fde25b4c61056212fe6cd26a81b40116fa
---

# Story 3.3: Expression Capture with Own-Catalog Autocomplete

Original build status: done

## Story

As Drew,
I want expression suggestions drawn from my own catalog as I type,
so that repeat bottlings take a fraction of the effort.

## Requirements Coverage

- FR-4: the user can optionally enter an Expression as free text (≤80 chars); an autocomplete row of the user's own catalog expressions appears above the keyboard and is hidden when the catalog is empty (no dead UI); Return/dismiss keeps the entered text.
- NFR-3 offline-always / AD-1: the autocomplete source is the local `entries` table only — local query, instant, no network, no spinner, no loading state.
- Consistency conventions: expression free-text cap ≤ 80 chars (ARCHITECTURE-SPINE consistency table, ratified OQ-9 defaults); display wraps, never truncates.
- Story 3.1 dependency: consumes the shipped type cascade (log flow shell, five-mode `ChipGroup`) and the `entries` table migration where `expression` is nullable text.
- Story 3.2 dependency: the distillery field/picker is already shipped in the log flow; this story adds the expression field between distillery and Origin, and type re-key must keep resetting dependent capture fields consistently.

## Acceptance Criteria

1. **Given** the log flow with the type cascade, **when** the expression field receives input, **then** an autocomplete row above the keyboard suggests expressions from the user's own `entries` only (local query, instant, no network), and the row is hidden entirely when the catalog is empty. **And** Return or keyboard dismiss keeps the entered text, and the field caps at 80 chars.

**Out of scope:** origin (3.4), flavor tags (3.5), save (3.9).

## Tasks / Subtasks

- [x] Task 1 — Write TEA red-phase acceptance scaffolds before production implementation (AC: 1)
  - [x] Scaffold failing tests for the autocomplete source (suggestions drawn from the user's own `entries` only — never bundled artifacts), the empty-catalog hidden-row behavior, and keyboard behavior (Return/dismiss keeps entered text; 80-char cap at the input boundary).
  - [x] Scaffold a failing page-local extraction-rule test proving the expression field/autocomplete module lives inside the log flow and is not exported from `packages/ui-native`.
  - [x] Reuse the Story 3.1 render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) and hermetic Node lane so every red names only missing Story 3.3 production behavior; zero skips, no false-green guards.

- [x] Task 2 — Deliver the own-catalog expression read seam (AC: 1)
  - [x] Add a narrow app-internal read seam under `apps/mobile/src/data/` (mirroring the Story 3.2 `entry-distillery-read.ts` pattern — one SELECT over `entries`, `RowQuery` injection, no params, distinct non-null/non-blank values) that returns the user's own recorded `expression` values; the screen never queries Drizzle directly.
  - [x] A rejected seam (store not booted) resolves to an empty suggestion set — never an error path (2.4 not-found ownership pattern, retained from 3.2).

- [x] Task 3 — Build the page-local expression field with autocomplete row (AC: 1)
  - [x] Render the Expression input per the authoritative page spec (`log-flow-expression-input`: optional text input, placeholder "Which bottling? (optional)") positioned in the log flow per the 1.1 page layout.
  - [x] Implement the own-catalog autocomplete row above the keyboard: local instant query over the seam, row hidden entirely when the catalog is empty (no dead UI); suggestions match as the user types.
  - [x] Return key and keyboard dismiss keep the entered text; the input caps at 80 chars enforced at the `onChangeText` boundary (slice, plus `maxLength`), never an error — matching the Story 3.2 "Other" input convention.
  - [x] Wire into the 3.1 type cascade: a type re-key/deselect visibly resets the expression value together with the other dependent capture state, consistent with the distillery reset contract.
  - [x] Keep everything page-local (CR-3.2-01 lesson: feature modules live under `apps/mobile/src/log/`, never under the expo-router-scanned `app/`); export nothing new from `packages/ui-native`; externalize all user-facing copy and accessibility labels in `apps/mobile/src/strings/en.ts`; no spinner and no network-capable import.

- [x] Task 4 — Verify the story without false-green evidence (AC: 1)
  - [x] Run the required capped lanes with positive package/task/suite/test counts: `scripts/dev/test-unit.sh --render --filter=mobile` and targeted Node runs through `scripts/dev/test-unit.sh`; retain `scripts/dev/test-integration.sh` only as terminal regression.
  - [x] End with targeted lint/typecheck/format verification through project wrappers; a skipped or zero-test arm is never green.

## Dev Notes

### ATDD Artifacts

- Checklist: `_bmad-output/test-artifacts/atdd-checklist-3-3-expression-capture-with-own-catalog-autocomplete.md`
- Unit seam tests: `apps/mobile/src/data/entry-expression-read.atdd.test.ts`
- Component/render tests: `apps/mobile/app/log/expression-autocomplete.render.test.tsx`
- Extraction/static-ban tests: `apps/mobile/src/data/expression-extraction.atdd.test.ts`

### Current State and Required Preservation

- `apps/mobile/app/log/new.tsx` ships the Story 3.1 capture scaffold plus the Story 3.2 distillery field/picker: `DrillInHeader` (back-only), one `ScrollView` (`testID="log-flow-scroll"`), the Spirit Type `ChipGroup` with `Other (+)` expansion, the adaptive Origin shell, the renderless `distilleryFilterKey` dependency seam, and the distillery picker wired to cascade reset via `updateType`. Preserve the shell, chrome, cascade, seam contract, picker behavior, and all externalized reset announcements; this story adds the expression field without weakening any 3.1/3.2 regression surface.
- `apps/mobile/src/log/distillery-picker.tsx` is Story 3.2's UX-DR9 page-local feature home. CR-3.2-01 (remediation wave 1): expo-router 57.0.12 registers every nested production file under `app/` as a route — no new production module may be placed under `app/log/`; page-local homes are `apps/mobile/src/log/` with render tests colocated at `apps/mobile/app/log/`.
- `apps/mobile/src/data/entry-distillery-read.ts` is the established own-record read-seam pattern: single SELECT-only statement, injectable `RowQuery` (from `draft-read.ts`), distinct non-null/non-blank values, no direct screen access to Drizzle. The expression seam must mirror it over the `expression` column.
- The `entries` table (Story 3.1 migration) stores `expression` as nullable text; the stored fact is the raw string the user entered.
- `apps/mobile/src/strings/en.ts` owns all user-facing copy (`logTypeLabel`, `logOriginLabel`, `logDistilleryLabel`, …). Add new expression copy and accessibility labels there (`logExpression*`); remove no existing keys; hardcode nothing in JSX — `scripts/gates/check-externalized-strings.sh` gates this.
- `packages/ui-native` exports seven of the ten planned components; no shared text-field exists. DS extraction rule: components stay page-local until second use — the expression autocomplete row is page-local for v1 (Story 4.7 edit-mode reuse will be the extraction decision point, not this story).

### Technical Guardrails

- Stack is pinned locally (Expo `57.0.12`, React Native `0.86.2`, Drizzle `0.45.2`); add no dependency and change no package version.
- UI dependency direction remains screen → `@forgetfuldrinker/ui-native` → `@forgetfuldrinker/design-tokens`; data access stays behind app-internal seams — a screen never queries Drizzle or touches raw JSON.
- Fully offline (NFR-3/AD-1): no `fetch`/`XMLHttpRequest`/`WebSocket`/remote SDK, no spinner, no loading state; autocomplete resolves instantly from the local store.
- The 80-char cap is a ratified consistency convention; enforce it at the input boundary (truncate at input, never an error).
- Token names only; raw dimensions limited to established platform constants (44pt/48dp targets); color is never the sole state signal (NFR-12); expose role/label/state accessibility; internal IDs never appear in rendered text or accessibility trees (F-7-5/F-7-9 contract retained).
- Keep Story 3.3 bounded: no origin behavior (3.4), no flavor tags (3.5), no sliders (3.6), no derived naming (3.7 — display-name derivation at read), no draft persistence (3.8), no save/repository writes (3.9).
- No external technical research is required: the architecture pins the stack and the relevant APIs (RN `TextInput`, `Keyboard`, seam patterns) are installed locally; inspect local declarations before coding.
- Epic-level test strategy is already designed and reused by the next loop step: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (plus `test-design/` house style for the story delta).

### Non-Interactive Decisions Recorded

1. **Suggestion source data path:** a new narrow read seam over `entries` returning distinct non-null/non-blank `expression` values, following `entry-distillery-read.ts` verbatim; the screen consumes the seam, never Drizzle. Bundled artifacts contain no expressions — own catalog is the only source (FR-4).
2. **Autocomplete presentation:** a page-local row rendered above the keyboard per `log-flow-expression-input`; hidden entirely (unmounted) when the catalog is empty or has no matches — no dead UI, no empty placeholder row.
3. **Placement:** expression field + autocomplete module live page-local under `apps/mobile/src/log/` (UX-DR9 + CR-3.2-01 route-registration lesson); never `packages/ui-native`, never under `app/` except the route and its colocated render tests.
4. **Text input:** page-local React Native `TextInput` styled with design tokens; no shared text-field component is built or promoted in this story (same disposition as Story 3.2 decision 4).
5. **Cascading reset:** expression participates in the existing type-cascade dependent reset (`updateType`) so a type re-key clears the entered value visibly, consistent with the distillery reset; the 3.1 `distilleryFilterKey` observer seam remains untouched.

### Testing Requirements

- TEA ATDD red-phase scaffolds precede implementation per the epic interleave contract: autocomplete-source, empty-catalog, and keyboard-behavior tests exist and fail before implementation.
- Coverage must be non-vacuous: assert suggestions derive only from seeded own-record `expression` values (own catalog seeds both presence and absence cases), the row's entire absence when the catalog is empty, Return/dismiss text retention, the 79/80/81-char boundary at `onChangeText`, visible reset on type re-key, and positive executed test/suite counts through the capped wrappers (zero-work exit-zero output is red).
- Zero-connectivity proof: reuse the hermetic composed-route pattern from Stories 3.1/3.2 (`3.1-INT-012` style, fail-on-call fetch/XMLHttpRequest/WebSocket globals) plus static network/import bans on every new module (extend the picker-extraction-style static-ban test to the expression module).
- Preserve all Story 3.1 and 3.2 regression guards (chrome, cascade, migration, picker, string/token gates); no existing test may be weakened.

### Project Structure Notes

- Expected UPDATE paths: `apps/mobile/app/log/new.tsx`, `apps/mobile/app/log/new.render.test.tsx`, `apps/mobile/src/strings/en.ts`, `apps/mobile/src/navigation/wiring-routes.test.ts` only if an additive census entry is required (3.2 lesson: prefer placement that keeps the pinned exact seed set unchanged).
- Expected NEW paths: an own-catalog expression read seam + tests under `apps/mobile/src/data/` (mirroring `entry-distillery-read.ts`), and the page-local expression/autocomplete module + tests under `apps/mobile/src/log/`.
- No new package, no new `packages/ui-native` export, no new dependency.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 3 goal (line 684); Story 3.3 requirements, interleave contract, ACs (lines 735–752); UX-DR9 page-local extraction (line 718/line 204)]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — FR-4 with testable consequences (§4.1, lines 173–179); NFR-3 offline-always]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-1 (no network layer, line 65); AD-3 encrypted local store (line 77); AD-12 timestamps/ordering (line 131); page-local extraction rule (line 111); free-text caps consistency table (line 158); ER `entries.expression` nullable (line 234); repository seam rule (line 63)]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — authoritative `log-flow-expression-input` spec (lines 220–228): optional text input, placeholder "Which bottling? (optional)", own-catalog autocomplete row above keyboard (hidden when empty), Return/dismiss keeps text, ≤80 chars, no format rules]
- [Source: `_bmad-output/initiative-forgetfuldrinker/ux-wds-bridge/EXPERIENCE.md` — 1.1 log flow identity capture narrative]
- [Source: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` — epic-level strategy reused for the story-delta test design]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-log-flow-shell-type-cascade-entries-table-plan.md` — shipped cascade, `entries` migration, seam contract, review findings F-7-5/F-7-9]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-distillery-picker-from-bundled-data-plan.md` — own-record read-seam pattern, `src/log/` placement ruling (CR-3.2-01), 80-char boundary convention, reset wiring]
- [Source: `apps/mobile/src/data/entry-distillery-read.ts` — seam pattern to mirror]
- [Source: `apps/mobile/src/strings/en.ts` — externalized copy ownership (string-keying gate)]

## Loop State

### Rulings Ledger

- Do-not-merge rulings: 0
- Remediation bounces before a clean step-7 adversarial review: 0
- Per-step ledger:
  - Step 1 Select: clean — auto-discovery read the full sprint-status in file order; first backlog key is `3-3-expression-capture-with-own-catalog-autocomplete` (epic-3 in-progress, 3.1 and 3.2 done); worktree `agent/E3-S3` at `01bb58fde25b4c61056212fe6cd26a81b40116fa`.
  - Step 2 Specify: clean — specification created with ACs preserved verbatim from epics.md; story promoted to `ready-for-dev`; epic-3 already `in-progress` (no transition, story 3.3 is not the epic's first story).
  - Step 12.5 Release judge: ACCEPT, verdict class `CONCERNS-with-named-preconditions` — sole red is the external `@xmldom/xmldom` advisory `GHSA-6gmq-8vp8-gcm6` (founder-owned F-V2 standing ledger, identical E3-S2 named deviation; candidate + merged-main CI + local integration probe attribution identical); zero do-not-merge rulings; traceability verdict PASS (P0 10/10 · P1 7/7); founder granted explicit merge authorization.
  - Step 12.6 Merge closeout: PR #382 rebase-merged (no force) — merged main `649e1ea9540741f2f35f35148c101b5dbd279f33`, all 5 story commits patch-equivalent; per-check table for the exact candidate SHA `e6c0615…`: 6 success (Quality/Install/Hygiene/Semgrep + Mobile Preview) · 1 named Dependencies failure (GHSA-6gmq-8vp8-gcm6) · CodeQL + Dependency Review GHAS-gated skipped; post-merge item-5 gate on merged main: lint/typecheck/build `19/19`, unit `322/322`, integration `12/12` gates + adb arm PASS with red ONLY at the named advisory clean-probe baseline; bookkeeping `docs(story-3.3): merge packet + sprint status done` pushed to origin main; worktree `agent-E3-S3` + branch `agent/E3-S3` (local + remote) removed; loop records at `/workspace/.worktrees/loop-control/E3-S3/`.

### Parallel Probe Registration

- None registered for Story 3.3 at specification time.

## Dev Agent Record

### Agent Model Used

Kimi · hf:moonshotai/Kimi-K3 (OpenCode bmad-dev child, implementation-loop step 6).

### Implementation Plan

- Task 1 (TEA red-phase scaffolds): shipped by the prior step as uncommitted artifacts; re-verified RED at baseline before implementation — node lane 251 tests / 5 failed, every red naming the missing seam/module/contracts. Scaffold-repair hygiene only (no assertion touched): removed three lint-error unused bindings (`SUBSTRING`, four unused `user` consts across COMP-001..007) and applied biome formatting to `entry-expression-read.atdd.test.ts`.
- Task 2 (`src/data/entry-expression-read.ts`): SELECT-only seam `'SELECT "expression" FROM "entries"'` with zero params — one statement, distinct non-null/non-blank, first-seen order, shaped verbatim on `entry-distillery-read.ts`. Pin-Down A.3 hardening: the rejected-seam arm (store not booted) resolves to `[]` INSIDE the seam (the 3.2 seam left rejection to the screen; the 3.3 ATDD pins in-seam resolution).
- Task 3 (`src/log/expression-autocomplete.tsx` + `new.tsx` wiring + `strings/en.ts`): page-local expression field + above-keyboard autocomplete row (UX-DR9/CR-3.2-01 — `src/log/`, never `app/`, never ui-native). Controlled `TextInput` (placeholder key `logExpressionPlaceholder`, SR label `logExpressionInputLabel`), 80-char cap sliced at the `onChangeText` boundary + `maxLength`, no clear-on-blur (Return/dismiss keeps text). Row mounts ONLY against a non-empty narrowed census (`expressionActive` flag set on first keystroke, cleared by the cascade reset) and unmounts again on `updateType` re-key/deselect in the same transition as the distillery reset — R-3.3-01. Narrowing is token-PREFIX per keystroke (pinned by 3.3-COMP-001: "1" narrows to "12/18 Year Old" but never bleeds into "Cask Strength 59.1" — plain substring fails that pinned arm; token-prefix is the classic autocomplete rule and satisfies every pinned census exactly). Suggestion rows are 44pt buttons labeled with the own values; tap-to-fill is the row's natural action (not pinned — test-design D-04 records it as uncontracted).
- No new dependencies, no package versions touched, no `packages/ui-native` export, no rendered internal IDs, no Origin/flavor/slider/draft/save behavior (story bounds retained).
- Task 4 (verification): node lane, render lane, externalized-strings gate, and lint/typecheck all green with positive totals; the integration lane stays reserved as merge-loop terminal regression per the step-6 affected-wrappers contract.

### Debug Log References

None — one root-cause event: 3.3-COMP-001 token-prefix narrowing (see Implementation Plan); no blind fix→retest loop.

### Completion Notes List

- ✅ AC1 proven GREEN: 3.3-UNIT-001/002/002b (distinct/first-seen/read-only seam; empty table and rejected seam → empty set), 3.3-COMP-001..007 (own-only source narrowing per keystroke with bundled-census absence arms, empty-catalog unmount, Return/dismiss text retention, 79/80/81 boundary, visible cascade reset + announcement, no-match hidden+retained, a11y roles/labels/44pt targets/no internal IDs), 3.3-INT-001 (hermetic composed route with fail-on-call fetch/XMLHttpRequest/WebSocket, zero calls, no spinner) — render lane 21/21 suites, 151/151 tests through `scripts/dev/test-unit.sh --render --filter=mobile`.
- ✅ Extraction/bans proven GREEN: 3.3-INT-002/002b/004 (module page-local under `src/log/`, zero expression-shaped production files under `app/log/`, no ui-native export, no network/Drizzle/fs/spinner/scheduling primitives in the seam or module); node lane 255/255 (13 suites) through `scripts/dev/test-unit.sh --filter=mobile`, incl. 4 developer seam edge-case tests (`entry-expression-read.test.ts`: zero-param statement, malformed-row tolerance, exact-case dedupe, verbatim whitespace preservation).
- ✅ Gates: `pnpm exec turbo run lint typecheck --force` 13/13 tasks; `scripts/gates/check-externalized-strings.sh` PASS (45 files scanned, 44 keyed references). New copy keys: `logExpressionPlaceholder`, `logExpressionInputLabel`.
- 🔍 Developer tests beyond scaffolds: the brief's 15 scenarios map UNIT-001/002 + COMP-001..007 + INT-001/002/004 to the three scaffolds; INT-003 is the strings gate; INT-005 is wrapper-receipt positivity; INT-006 is the untouched 3.1/3.2 guard set (all green). The only seam edge cases NOT scaffold-pinned are covered by the added `entry-expression-read.test.ts`.
- 🔍 Sprint-status: left at `ready-for-dev` per the step-6 contract (the story file carries the status; the review transition is merge/loop bookkeeping — 3.2 precedent `8e64e45`).
- ✅ Remediation wave 1 (step 10, frozen-HEAD review packet): all 4 mandatory findings closed in ONE wave — F1 (R-3.3-CR-01 ≡ A11Y-3.3-03): `logTypeDependentResetAnnouncement` now enumerates bottling alongside origin and distillery (`"Spirit Type changed. Origin, distillery, and bottling choices were reset."`), all three pinned consumers assert via the copy constant and follow, 3.3-COMP-005 gains the enumeration-content assertion (origin/distillery/bottling, case-insensitive). A11Y-3.3-01: null→first-type reset of a typed expression now announces (expression input is enabled pre-type — one defeated invariant: no destroyed content without an SR signal); empty-form first-selection stays silent. A11Y-3.3-02: `logExpressionSuggestionsAnnouncement` ("Bottling suggestions shown.") fires exactly once on the hidden→visible row transition per activation, never per narrowing keystroke. A11Y-3.3-04: suggestion chips carry `minWidth: MIN_TAP_TARGET` and 3.3-COMP-007 asserts both axes ≥44. Proving arms: new render tests 3.3-A11Y-001/002; wrappers render 21/21 suites 153/153 tests, node 255/255 (13 suites), strings gate PASS (45 files, 45 keyed refs), lint+typecheck 13/13. Advisory TRV-3.3-01 3.3-arm evidence discharged by the 3.3-A11Y-002 appearance-signal assertion.

- ✅ Close-time traceability record (final-wave finding TRC-3.3-01, step 12.3): the per-story durable gate record restored at `_bmad-output/test-artifacts/traceability/traceability-story-3-3.md` — AC1 verdict FULL with per-clause evidence, design-scenario map 15/15+2, risks R-3.3-01..09 closed, gate_decision PASS (P0 10/10, P1 7/7) on force-rerun receipts at `75596a0`; final-wave advisories F-12.2-01 (announcement wording settled to per-materialization semantics), TR-3.3-FINAL-01, TRC-3.3-02/03 recorded with dispositions. Record-only remediation — zero gate invalidation, zero code.

### File List

- `apps/mobile/src/data/entry-expression-read.ts` (NEW) — own-catalog expression read seam (Task 2)
- `apps/mobile/src/data/entry-expression-read.test.ts` (NEW) — developer seam edge-case unit tests (brief gap coverage)
- `apps/mobile/src/log/expression-autocomplete.tsx` (NEW) — page-local expression input + autocomplete row (Task 3); wave-1: `minWidth` 44pt floor (A11Y-3.3-04)
- `apps/mobile/app/log/new.tsx` (MODIFIED) — expression section wiring, mount-time census load, cascade reset, row mount gate (Task 3); wave-1: content-destroy reset announcement gating (A11Y-3.3-01) + row first-appearance announcement (A11Y-3.3-02)
- `apps/mobile/src/strings/en.ts` (MODIFIED) — `logExpressionPlaceholder` / `logExpressionInputLabel` (Task 3); wave-1: bottling enumeration in `logTypeDependentResetAnnouncement` (F1) + new `logExpressionSuggestionsAnnouncement` key (A11Y-3.3-02)
- `apps/mobile/app/log/expression-autocomplete.render.test.tsx` (MODIFIED) — lint-hygiene only (Task 1); wave-1: COMP-005 enumeration-content assertion, COMP-007 both-axes tap-floor assertion, new 3.3-A11Y-001/002 arms
- `apps/mobile/src/data/entry-expression-read.atdd.test.ts` (MODIFIED) — biome formatting only (Task 1)
- `_bmad-output/test-artifacts/traceability/traceability-story-3-3.md` (NEW) — close-time traceability & gate record (TRC-3.3-01)
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-expression-capture-with-own-catalog-autocomplete-plan.md` (MODIFIED) — this record

## Change Log

- 2026-09-04 — Story 3.3 implemented (step 6): all ATDD scaffolds GREEN without assertion edits; seams, field, row, copy, and developer tests added; status advanced to review.
- 2026-09-04 — Remediation wave 1 (step 10): 4 mandatory findings closed — reset-announcement enumeration (F1), null→first-type reset announcement (A11Y-3.3-01), suggestion-row first-appearance announcement + new copy key (A11Y-3.3-02), 44pt both-axes tap floor (A11Y-3.3-04); two new render arms (3.3-A11Y-001/002) plus COMP-005/007 extensions; all wrappers green; status remains review.
- 2026-09-05 — Merged (step 12.6): PR #382 rebase-merged under the release-judge ACCEPT ruling (CONCERNS-with-named-preconditions; founder-authorized); status advanced `review → done`; merge packet `merge-packet-story-3-3.md`; merged main `649e1ea9540741f2f35f35148c101b5dbd279f33`.


## Original story contract

As Drew,
I want expression suggestions drawn from my own catalog as I type,
so that repeat bottlings take a fraction of the effort.

**Requirements grounded:** FR-4 (optional free text ≤80 chars; autocomplete row of the user's own expressions above the keyboard, hidden when the catalog is empty; Return/dismiss keeps entered text) · NFR-3 (local only) · Consistency conventions (expression cap ≤80).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — autocomplete-source, empty-catalog, and keyboard-behavior tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow with the type cascade
**When** the expression field receives input
**Then** an autocomplete row above the keyboard suggests expressions from the user's own `entries` only (local query, instant, no network), and the row is hidden entirely when the catalog is empty
**And** Return or keyboard dismiss keeps the entered text, and the field caps at 80 chars

**Out of scope:** origin (3.4), flavor tags (3.5), save (3.9).
