---
ticket: 1
type: feature
status: done
baseline_revision: 685a0ac7467605b2681f76f917cd1167e7630f77
---

# Story 2.1: Design Tokens & Design-System Chrome Components

Original build status: done

## Story

As a user,
I want the app's design-token package delivered and the navigation chrome built from the design system on those token sets,
so that every screen inherits calm, consistent, token-based chrome from the first route.

## Acceptance Criteria

1. **Given** the monorepo skeleton from Epic 1
   **When** `packages/design-tokens` is authored
   **Then** it implements the full UX-DR1 token sets — 12 color tokens (dark-first, warm near-black base + scarce amber), 9-token spacing scale (`space-md`=16px), 9-token type scale (`text-md`=16px) — framework-neutral, plain-Node testable, purity-gate clean (no app-code or network-capable imports), importable through its public entry point, with its tests passing in the monorepo pipeline

2. **Given** the delivered tokens package and the DS hub component specs
   **When** the chrome components are implemented in `packages/ui-native`
   **Then** global-header, bottom-bar, drill-in-header, action-bar, and section-label exist, each implementing the mode matrix in its DS file, importing tokens only through the `packages/design-tokens` public entry point
   **And** a planted raw color/spacing value (non-token, non-platform-constant) fails the token-only styling gate; optical adjustments appear only as annotated token math (`base ± correction`)

3. **Given** the components exist
   **When** they render on the dark baseline
   **Then** all interactive pairs meet WCAG AA 4.5:1, tap targets measure ≥ 44×44pt / 48×48dp, and amber appears only on commitment-moment states (selected/active), never as decoration or large fills
   **And** the bottom-bar ＋ action carries the SR label "Log a pour" and the global-header ⚙ carries the SR label "Settings" (FR-18 contract strings), asserted in the RNTL render tests
   **And** `packages/ui-native` imports no app code and no network-capable modules (purity + Biome network ban green)

**Out of scope:** screen/route wiring (2.4), Quiet Error component (2.2), field components — chip-group, bipolar slider, verdict-selector, text-field (first-used in E3/E4 with full mode matrices), cta-button (first-used with catalog empty states in E4). Localization/strings module lands in 2.2 — components are copy-free and take all labels/SR labels as props; the AC's verbatim SR strings are asserted by passing them in render tests.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — token-set completeness/purity tests and RNTL render and mode-matrix tests for all five components exist and fail before the tokens and components are built.

## Tasks / Subtasks

- [x] Task 1: Author ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4; all ACs)
  - [x] design-tokens completeness + contrast tests red (tokens modules absent)
  - [x] RNTL render/mode-matrix tests for all five chrome components red (components absent)
  - [x] Token-only styling gate + planted-violation fixture harness red against a planted raw value
- [x] Task 2: Author `packages/design-tokens` — full UX-DR1 sets (AC: 1)
  - [x] `src/colors.ts` — 12 tokens, exact hex values from Dev Notes token table (verbatim, source-verbatim)
  - [x] `src/spacing.ts` — 9 tokens: `space-3xs`=2, `space-2xs`=4, `space-xs`=8, `space-sm`=12, `space-md`=16, `space-lg`=24, `space-xl`=32, `space-2xl`=48, `space-3xl`=64
  - [x] `src/type.ts` — 9 tokens: `text-3xs`=10, `text-2xs`=11, `text-xs`=12, `text-sm`=14, `text-md`=16, `text-lg`=18, `text-xl`=20, `text-2xl`=24, `text-3xl`=30
  - [x] `src/platform-constants.ts` — the ONLY home of raw dp/pt constants (UX-DR3): `tapTarget.minPt`=44, `tapTarget.minDp`=48, `chromeHeightDp`=56, `breakpoint.compactDp`=360, `breakpoint.expandedDp`=480
  - [x] `src/index.ts` — public entry re-exporting all four modules; remove the placeholder (`tokensVersion`) and update its consumers (apps/mobile placeholder route, ui-native placeholder fn + both placeholder tests) so the repo stays end-to-end green
  - [x] Completeness test (node --test): exactly 12 colors with the exact hex values, exactly 9 spacing + 9 type tokens with exact values, baselines `space-md`=16 / `text-md`=16 asserted; non-vacuous counters printed
  - [x] Contrast matrix test (pure, node --test): compute WCAG relative-luminance ratios from token hex; assert interactive pairs ≥ 4.5:1 — text-primary/base, text-muted/base, accent/base, on-accent/accent, error/base; assert text-disabled/base < 4.5 by design (AA-exempt, non-interactive signal only — assertion documents the exemption, per token table)
  - [x] Extend `check-purity` scanned-package list `["domain","validation"]` to include `"design-tokens"`; update gate header + `docs/monorepo.md` gate table; keep fixture harness green (additive coverage only — zero deps keep the package trivially pure)
- [x] Task 3: Uniwind adoption + validation (AD-8 maturity controls) (AC: 2, 3)
  - [x] Install `uniwind@1.10.1` + peer `tailwindcss` (4.x exact pin verified cooling-clean at install time) per Dev Notes pins
  - [x] Validate against Expo SDK 57, pnpm-monorepo Metro discovery (`metro.config.js` watchFolders), safe-area insets (bottom-bar/action-bar requirement), and `expo export` release-build compile proof for both platforms
  - [x] If validation materially fails: HALT this task, write a decision record under `docs/decisions/`, escalate to Stirling — do NOT silently substitute StyleSheet (AD-8 names Uniwind the styling glue; un-adopting it is a founder-level call)
- [x] Task 4: jest-expo + RNTL render-test harness (AC: 3)
  - [x] Test-harness deps exact-pinned per Dev Notes registry research: in `apps/mobile` devDeps `jest-expo@57.0.4` (+dated `minimumReleaseAgeExclude` entry, remove after 2026-08-17T15:52Z) / `jest@29.7.0` / `@jest/globals@29.7.0`; in `packages/ui-native` devDeps `@testing-library/react-native@13.3.3` / `react-test-renderer@19.2.3` / `@types/react-test-renderer@19.1.0` / `jest` / `@jest/globals` (tests live in-package; runner rooted at mobile); `babel-jest@29.7.0` arrives transitively via jest-expo (AA-7 — recorded, not pinned standalone)
  - [x] `apps/mobile/jest.config.js` — preset `jest-expo`; roots include `../../packages/ui-native/src`; testMatch `*.render.test.tsx`; transformIgnorePatterns tuned for RN/Expo
  - [x] New script `test:render` in apps/mobile only (`test` stays `node --test` — uniform-scripts convention untouched); `turbo.json` gains `test:render` task; `ci.yml` gains a render-test step
  - [x] RNTL render tests pass for all five components
- [x] Task 5: Author the five chrome components in `packages/ui-native` (AC: 2, 3)
  - [x] `src/components/global-header.tsx` — mode matrix per Dev Notes (title text-lg semibold; 0–1 trailing icon action; 56dp; hairline)
  - [x] `src/components/bottom-bar.tsx` — Catalog · ＋Log · Palate; icon+label always both; active = icon+label+indicator (never color alone); center ＋ prominent by size/placement, NOT amber-filled ("never large fills"); safe-area inset; hairline; SR labels via props
  - [x] `src/components/drill-in-header.tsx` — exactly one leading exit action (← back or ✕ cancel), ≥44×44 target, space-md inset, SR label always; optional quiet title text-lg semibold; 56dp; hairline; never trailing actions
  - [x] `src/components/action-bar.tsx` — 1–3 actions, equal-width, text-md, icon+label, calm (not primary-filled); single-action = full-width never-disabled; 56dp + safe-area; hairline top
  - [x] `src/components/section-label.tsx` — text-xs caps, tracking wide, weight 600, heading a11y role, space-md below per DS file
  - [x] Manifest: `peerDependencies` react + react-native (host-provided), `dependencies` stays `@forgetfuldrinker/design-tokens: workspace:*` only; devDeps react/react-native at repo pins for local typecheck/build
  - [x] `src/index.ts` public entry exports all five; ui-native imports tokens ONLY via `@forgetfuldrinker/design-tokens` public entry
- [x] Task 6: Token-only styling gate (AC: 2)
  - [x] `scripts/gates/check-token-only-styling.sh` + `lib/check-token-only-styling.mjs` — scan `packages/ui-native/src` non-test sources; violations: hex color literals (`#rgb`/`#rrggbb`/alpha forms), raw numeric length literals in style contexts (StyleSheet.create values, style props, className arbitrary values like `bg-[#E8A33D]` / `p-[13px]`); allowlist: the platform-constants module itself, annotated token math (`base ± correction` over token identifiers), platform constants imported from design-tokens
  - [x] Gate invariants per monorepo.md: optional `[target-root]`, `VIOLATION:` lines naming file+value, non-zero exit, non-vacuous (fail on zero files scanned, counters printed)
  - [x] `scripts/tests/test-token-only-styling.sh` + planted fixtures under `scripts/tests/fixtures/` — planted raw value fails; clean tree passes; follows existing gate-harness conventions (idempotence, naming)
  - [x] Wire into `scripts/check-all.sh` and `.github/workflows/ci.yml` hygiene steps
- [x] Task 7: Repo-end-to-end + docs (AC: 1, 2, 3)
  - [x] `apps/mobile/app/index.tsx` placeholder consumes a real token (e.g. base background color) through the design-tokens public entry; placeholder screen still renders; `expo export` both platforms still compiles (headless cold-start proxy per monorepo.md)
  - [x] `pnpm install` regenerates `pnpm-lock.yaml`; `test-frozen-lockfile` + `test-supply-chain-ratchet` green; audit new transitives for OSV + publish age (do NOT prune the 2026-08-15 esbuild/browserslist exclusion batch — that prune is scheduled after 23:59Z under retro action #6, out of story scope)
  - [x] `docs/monorepo.md` — design-tokens/ui-native rows updated (real contents), new gate row, `test:render` convention note; `docs/ci-cd.md` — render-test step recorded
  - [x] `scripts/check-all.sh` full pass; Biome lint/format + typecheck across workspace

## Dev Notes

### Spine rows touched (cite-for-review checklist)

AD-2 (monorepo shape — no new packages; existing six only) · AD-8 (design system as project-owned components + tokens; Uniwind styling glue with maturity controls; dark-first; platform constants; extraction rules) · AD-10 (constitution dependency policy — every new dep recorded with role; zero telemetry stays true) · Stack (jest-expo + React Native Testing Library per SDK 57; Uniwind OSS pinned exact; Biome single root) · Consistency Conventions (Styling: token names only, raw values only as platform constants, optical adjustments as annotated token math; Components: DS hub first, extract on second use; Monorepo hygiene) · NFR-7 (dark baseline, token-based values only) · NFR-12 groundwork (44×44pt/48×48dp, WCAG AA 4.5:1 interactive pairs).

### Token table — source-verbatim (DS hub, ADOPTED 2026-08-02)

| Token | Value | Role | Contrast |
|---|---|---|---|
| `colorBgBase` (`color-bg-base`) | #14100D | Page background — warm near-black | — |
| `colorBgSurface` (`color-bg-surface`) | #1E1813 | Fields, sheets | — |
| `colorBgRaised` (`color-bg-raised`) | #26201A | Picker sheet, dialogs | — |
| `colorBorderHairline` (`color-border-hairline`) | #2E2620 | Pinned-chrome separators, field borders | — |
| `colorTextPrimary` (`color-text-primary`) | #F2EAE0 | Warm off-white | ~14:1 on base ✔ AA |
| `colorTextMuted` (`color-text-muted`) | #A89884 | Placeholders, hints (never sole carrier of meaning) | ~7:1 on base ✔ AA |
| `colorTextDisabled` (`color-text-disabled`) | #6B5F53 | Disabled labels (non-interactive signal only; AA-exempt) | ~3.2:1 — monitor on real devices; fallback #7D6F61 |
| `colorAccent` (`color-accent`) | #E8A33D | Amber — selected/active commitment states ONLY | ~8:1 on base ✔ AA |
| `colorAccentPress` (`color-accent-press`) | #C9852A | Pressed state on amber affordances | — |
| `colorOnAccent` (`color-on-accent`) | #1A1208 | Text/glyphs on amber | ~8:1 ✔ AA |
| `colorTrackDim` (`color-track-dim`) | #3A302A | Unset slider tracks, unselected chip borders | — |
| `colorError` (`color-error`) | #D97B6C | Quiet red — error notices, never sole signal | ~4.6:1 on base ✔ AA |

TS export identifiers are the implementer's choice within repo style (camelCase keys mirroring the semantic names above); the semantic names are contract (UX-DR1). Usage rules are contract: amber scarce (commitment moments only, never decoration/large fills); color never sole signal; dark is the baseline (no light-mode tokens); `color-text-disabled` monitor entry preserved as a comment next to the token.

### Component mode matrices (distilled from the five DS files — the sources win conflicts)

- **global-header** (`design-artifacts/D-Design-System/components/navigation/global-header.md`): pinned top, 56dp, hairline separator (space-zero chrome pattern); title left, text-lg semibold; 0–1 trailing icon action (2.1 usage: ⚙ → settings, SR label "Settings"); home-level pages only.
- **bottom-bar** (`components/navigation/bottom-bar.md`): pinned bottom + safe-area inset, hairline; three tabs Catalog / ＋Log / Palate, icon+label always both; active tab = icon + label + indicator (never color alone); center ＋ visually prominent (→ log flow); home-level only (visibility itself is a 2.4 routing concern — the component renders when mounted).
- **drill-in-header** (`components/navigation/drill-in-header.md`): pinned top, 56dp, hairline; exactly one leading exit (← back OR ✕ cancel), ≥44×44, space-md inset, SR label always; optional title text-lg semibold; never more than the exit action.
- **action-bar** (`components/interactive/action-bar.md`): pinned bottom, 56dp + safe-area, hairline top; 1–3 actions, equal-width, text-md, icon+label, calm styling (NOT primary-filled); single action = full-width, never disabled.
- **section-label** (`components/content/section-label.md`): 1–3 words ALL CAPS copy (caller-supplied), text-xs, caps, tracking wide, weight 600, space-md below, exposed as heading to assistive tech, no punctuation styling.

### Registry-verified pins (verified against npm 2026-08-15; cooling = 7-day minimumReleaseAge)

| Package | Pin | Published | Cooling |
|---|---|---|---|
| `uniwind` | 1.10.1 (exact) | 2026-08-03 | ✔ policy-clean |
| `tailwindcss` | 4.x exact at install (verify ≥7d old before pinning; uniwind's own deps pin @tailwindcss/node+oxide 4.3.2) | check at install | add dated exclusion only if fresh |
| `jest-expo` | 57.0.4 (exact — SDK-57 line) | 2026-08-10 | inside cooling → dated `minimumReleaseAgeExclude` entry, remove after 2026-08-17T15:52Z |
| `jest` | 29.7.0 (exact) | old | ✔ |
| `babel-jest` | 29.7.0 (exact) | old | ✔ |
| `@testing-library/react-native` | 13.3.3 (exact) | 2025-08-26 | ✔ (14.x rejected: new `test-renderer@^1.0.0` peer unvalidated; expo-router peer range `>=13.2.0` satisfied) |
| `react-test-renderer` | 19.2.3 (exact — matches repo react pin AND jest-expo's bundled dep) | old | ✔ |
| `@types/react-test-renderer` | 19.1.0 (already in lockfile transitively) | old | ✔ |

Install-time audits required: every new transitive's OSV status (scheduled-security green) and publish age (ratchet test green); `allowBuilds` additions ONLY if a new package actually declares install scripts (uniwind's @tailwindcss/oxide + lightningcss ship prebuilt binaries — expected none; if install output shows a build script, add the narrowest allowBuilds entry and record it). All additions are devDependencies of `apps/mobile` (jest/RNTL/babel-jest) or app-toolchain styling (uniwind + tailwindcss, AD-8 glue) — constitution check: OSS, no telemetry, AD-10 satisfied.

### Architecture compliance

- Public-entry-point imports only (`check-import-boundaries.sh`); no deep cross-package imports; workspace graph stays acyclic: `mobile → ui-native → design-tokens` (and `mobile → design-tokens` today).
- `packages/ui-native/src/index.ts` remains the only public surface; the placeholder `uiKitVersion` fn + its test are replaced by real exports/tests.
- design-tokens ships zero runtime dependencies (purity trivially clean; framework-neutral; plain `node --test`).
- tsconfig: `ui-native` extends `@forgetfuldrinker/config-typescript/react-native.json` already (RN-component packages use that base, per monorepo.md) — devDeps react + `@types/react` at repo pins (`react@19.2.3`, `@types/react@19.2.18`).
- jest in `apps/mobile` only; ESLint remnants forbidden (biome-only stack) — jest config is plain JS, linted by Biome.
- Biome `noRestrictedImports` realm covers `packages/*/src/**` for the network-ban import half — ui-native component sources stay green by construction (no network-capable imports ever).
- Guard: `prefer-const`, tab indent, root Biome format — run `pnpm lint` before any gate run expects clean format.

### Testing standards (repo canon)

- Node-side tests: `node --test` with TS type-stripping (Node 24), `*.test.ts` colocated, explicit `node:assert/strict`; non-vacuous (counters printed; empty corpus = RED naming the emptiness) — no-false-green canon, loop manual §3.
- Render tests: jest-expo + RNTL under `apps/mobile`, mocha-free explicit imports from `@jest/globals`; assert behavior (labels, roles, states), not snapshots.
- Gates: bash wrapper + `.mjs` lib under `scripts/gates/`, fixture-driven harness under `scripts/tests/` with planted-violation fixtures in `scripts/tests/fixtures/`; every gate: optional `[target-root]`, `VIOLATION:` per offender naming file+value, non-zero exit, non-vacuous.
- ATDD order is contractual (loop §3 step 4): red scaffolds land and are proven failing BEFORE implementation.

### Worktree & loop bookkeeping

- Work on worktree `.worktrees/agent-E2-S1` (created with `git worktree add`, branch `agent/E2-S1` off `main`); zero cross-story edits; per-story PR at close (loop §3 integration), merged under the §2 delegation after CI green.
- Register any parallel probe per loop-manual §3 probe-hygiene convention before it fires.
- Epic-2 kickoff note: Epic-1 retro action #6 (supply-chain dated-gates clock) remains open as a perpetual ticker — today's installment (2026-08-07 batch) closed on schedule 2026-08-15; the 2026-08-15 esbuild/browserslist batch prunes after 23:59Z tonight, the image-size allowlist halves REMOVE 2026-09-12, LICENSE decision at go-public. None block this story; all seven other retro items are done and this story honors their codified outcomes (record-shape self-check at close; no-false-green canon; probe hygiene; zod-purity DR; actions-minutes DR; legacy-clutter annotations).

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-08-15 | 0.1 | Story created (loop step 2) from epics.md §Story 2.1 + DS hub + spine; registry-verified pins embedded | Kilo (create-story) |
| 2026-08-15 | 0.2 | ATDD red-phase scaffolds committed + proven failing (loop step 4; 58aea93) | Kilo (testarch-atdd) |
| 2026-08-15 | 1.0 | Implementation complete (loop step 5): tokens package, 5 chrome components + 23 render tests, token-only gate + purity extension, Uniwind + jest-expo/RNTL harness, repo wiring + docs. Status → review | Kilo (dev-story) |
| 2026-08-15 | 1.1 | Test hardening (loop step 6): gate edge fixtures + render contract mirrors (27 render tests); test-review record filed | Kilo (testarch-automate + testarch-test-review) |
| 2026-08-15 | 1.2 | Adversarial review (loop step 7) + zero-tolerance remediation of all 31 findings (loop step 8): DS gaps fixed (ActionBar 56dp, SectionLabel space-md + testID prop, multi-icon rule, tab role, tap-to-top signal channel), gate evasion classes closed (17 new fixture arms), a11y invariant guards, android-branch proof, record drift fixed. 35/35 render + 13/13 node tests | Kilo (code-review BH/EC/AA layers + remediation) |
| 2026-08-15 | 1.3 | Traceability PASS (loop step 9) — AC↔test matrix + quality-gate decision recorded (`_bmad-output/test-artifacts/traceability/traceability-story-2-1.md`). CI-behavior round-trip re-proved after a probe-caught lint miss (machine worked: GitHub Actions caught the unformatted edit, fixed, re-probed green) | Kilo (testarch-trace) |

## Dev Agent Record

### Agent Model Used

Kilo (hf:moonshotai/Kimi-K3) — manual loop §3 steps 1–5, worktree `.worktrees/agent-E2-S1`, branch `agent/E2-S1`.

### Debug Log References

- ATDD checklist (red-phase evidence): `_bmad-output/test-artifacts/atdd-checklist-2-1-design-tokens-design-system-chrome-components.md`
- Test design: `_bmad-output/test-artifacts/test-design/test-design-story-2-1.md`
- Uniwind maturity evidence: `expo export` android+ios Hermes bundles both embed `#14100D` (uniwind-computed `bg-bg-base` class over the @theme palette) and `#F2EAE0` (inline token via style prop) — two independent channels validated in-build.

### Completion Notes List

- design-tokens package delivered: 12 color / 9 spacing / 9 type tokens + `platformConstants` (44pt/48dp, 56dp chrome, 360/480dp breakpoints, tracking-wide), plain values, zero runtime deps, source-verbatim with exact-value completeness tests (7/7) and independently recomputed WCAG contrast matrix (5 interactive pairs ≥ 4.5:1: 15.88 / 6.75 / 8.78 / 8.59 / 6.31; disabled exemption 3.05:1 < 4.5 documented).
- Five chrome components + public-entry exports delivered in ui-native (global-header · bottom-bar · drill-in-header · action-bar · section-label) with resolved-value RNTL mode-matrix suites — **35/35 green** after zero-tolerance remediation (jest-expo 57.0.4 + RNTL 13.3.3 under apps/mobile; safe-area-context mocked; tap targets via Platform.select on platformConstants; amber confined to active indicator; ＋ not amber-filled; action-bar 1–3 throw contract, single full-width never-disabled).
- Adversarial review remediated 31/31 findings (loop §3 steps 7–8): ActionBar now carries the DS-mandated 56dp chrome height (BH-1/EC-9); SectionLabel carries `space-md` below + a `testID` prop (multi-instance by birth — BH-2/BH-8); BottomBar tabs use `accessibilityRole="tab"` and report reselection via `onTabPress(tab, wasActive)` for 2.4 tap-to-top wiring (BH-10a/AA-3); ActionBar multi-action rows require icons while single full-width may omit it (DS usage-row reconciliation — AA-2); `requireNonEmpty` invariant guards every required label/SR label against empty-string a11y holes (EC-11); the vacuous trailing-assert was removed (BH-10b); the Android 48dp Platform.select branch is proven by a registry-isolated spy (BH-6).
- Token-only styling gate hardened against every probed evasion class (BH-3/4/5, EC-1..8): named colors + rgb()/hsl() color functions + numeric processColor ints; quoted/computed style keys; JSX-attribute numerics; hex/scientific/lead-dot numeric forms; template-interpolation raw numerals (token math identifiers stay legal); over-long hex runs; unitless/viewport-unit + named/color-fn className arbitrary values; case-variant props (RN-silent broken code also surfaces); non-zero elevation banned (flat palette — recorded decision; `elevation: 0` remains the legal form). Documented residual classes in the gate header (string-concat composition, shared tokenizer's regex/apostrophe phantom class, nested-template depth, runtime-variable values) per the network-ban limitation precedent. Purity vacuity is now src-scoped (EC-12: config-only package with empty `src/` fails).
- ATDD→DEV contract amendments applied in-flight (recorded for the checklist addendum): BottomBar `onTabPress(tab, wasActive)`; SectionLabel `testID` prop; ActionBar icon-required-in-multi rule; placeholder single-line JSX suppressed via `biome-ignore format` (line-based Maestro extractor) — everything else stands as ATDD-pinned.
- `platformConstants.typography.trackingWidePt` (1pt) is a DS-rule-driven extension beyond the spine's enumeration (AA-8 disclosure): the section-label "tracking wide" rule is a raw pt by nature and UX-DR3 says raw dp/pt appears solely as platform constants — the constants module is the only lawful home for it (gate identifiers-only elsewhere).
- ui-native node suites: export-surface contract made exact (BH-9: parse-and-count exports === 5, not substring presence) + `invariant.ts` guard suite — 4/4 green alongside design-tokens 7/7 and mobile 2/2.
- Token-only styling gate delivered (`scripts/gates/check-token-only-styling.sh` + `.mjs`): string-literal channel for hex + className arbitrary raw values, code channel for numeric literals on length properties (exact 0 allowed as space-zero), comment channel masked; non-vacuous counters; 6/6 fixture arms + real-repo arm green.
- Purity gate extended additively to `design-tokens` (planted RN import named; clean tree green); the four pre-existing fixtures gained a trivial pure design-tokens package (scanned set now requires it from the first commit — hardness holds).
- Uniwind 1.10.1 + tailwindcss 4.3.3 adopted without DR escalation: monorepo Metro discovery (`@source`), Expo SDK 57 compile (export android+ios), `expo-router` unaffected; safe-area stays on `react-native-safe-area-context`; global.css @theme mirrors tokens, sync-locked by `global-css-tokens.test.ts`. Generated `uniwind-types.d.ts` gitignored (regenerable); ambient className types via `uniwind/types`.
- Harness installs: jest 29.7.0 / @jest/globals 29.7.0 / babel-jest transitive / react-test-renderer 19.2.3 (matches react 19.2.3 and jest-expo's bundled dep) / @types/react-test-renderer 19.1.0 / jest-expo 57.0.4 with one dated cooling exclusion (remove after 2026-08-17T15:52Z — no other exclusion edits; scheduled 2026-08-15 batch left untouched per retro action #6 clock).
- Build configs switched `allowImportingTsExtensions: false` → `rewriteRelativeImportExtensions: true` (first story with relative source imports across package files; `.ts`-suffixed imports required by Node type-stripping now emit as `.js`); ui-native build excludes `*.render.test.tsx`.
- Placeholder route modernized (tokensVersion retired): design-tokens public-entry style values + uniwind classes on the @theme palette; Maestro flow re-pinned to the single static assert (flow file + ci-cd.md note + ci-structure harness green).
- ci.yml: render-test step in quality job; `check-token-only-styling` added to the gates loop. Network ban + Biome realm + all existing gates green over new sources; `pnpm audit` zero unignored findings (image-size allowlist halves unchanged).
- doc updates: docs/monorepo.md (package contents, styling convention, scripts note incl. `test:render`, two gate rows, rewriteRelativeImportExtensions note), docs/ci-cd.md (ci.yml inventory, Maestro section).

### File List

- `.github/workflows/ci.yml` (M — render step; 2.1 gate in loop)
- `.gitignore` (M — uniwind-types.d.ts generated-file ignore)
- `.maestro/placeholder-smoke.yaml` (M — single static assert after tokensVersion retirement)
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-design-tokens-design-system-chrome-components-plan.md` (A — story file)
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (M — 2-1 + epic-2 status)
- `_bmad-output/test-artifacts/atdd-checklist-2-1-design-tokens-design-system-chrome-components.md` (A)
- `_bmad-output/test-artifacts/test-design/test-design-story-2-1.md` (A)
- `apps/mobile/app/_layout.tsx` (M — global.css import)
- `apps/mobile/app/index.tsx` (M — real tokens + uniwind classes)
- `apps/mobile/global.css` (A — tailwindcss/uniwind imports, @source, @theme mirror)
- `apps/mobile/jest.config.js` (A), `apps/mobile/jest.setup.ts` (A — safe-area mock)
- `apps/mobile/metro.config.js` (M — withUniwindConfig outermost)
- `apps/mobile/package.json` (M — ui-native dep, safe-area-context dep, jest harness devDeps, `test:render` script)
- `apps/mobile/src/global-css-tokens.test.ts` (A — @theme/tokens sync lock)
- `apps/mobile/src/uniwind.d.ts` (A — ambient className + css module types)
- `docs/ci-cd.md` (M), `docs/monorepo.md` (M)
- `packages/design-tokens/src/colors.ts` (A), `spacing.ts` (A), `type.ts` (A), `platform-constants.ts` (A), `index.ts` (M — real exports)
- `packages/design-tokens/src/tokens.test.ts` (A), `contrast.test.ts` (A)
- `packages/design-tokens/src/index.test.ts` (D — placeholder retired)
- `packages/design-tokens/tsconfig.build.json` (M), `packages/ui-native/tsconfig.build.json` (M — + render-test exclude)
- `packages/ui-native/package.json` (M — peer/dev dep contract)
- `packages/ui-native/src/index.ts` (M — five component exports + types)
- `packages/ui-native/src/index.test.ts` (M — structural contract, placeholder retired, BH-9 exactness)
- `packages/ui-native/src/invariant.ts` (A — `requireNonEmpty` a11y guard, EC-11), `packages/ui-native/src/invariant.test.ts` (A)
- `packages/ui-native/src/components/global-header.tsx` (A), `bottom-bar.tsx` (A), `drill-in-header.tsx` (A), `action-bar.tsx` (A), `section-label.tsx` (A)
- `packages/ui-native/src/components/*.render.test.tsx` (A ×5 — mode-matrix suites, 35 tests after zero-tolerance remediation)
- `biome.json` (M — `!**/*.css` exclusion for Tailwind v4 at-rules; comment-free (strict JSON))
- `scripts/gates/check-purity.sh` (M — header/pass labels for the scanned-set extension)
- `_bmad-output/test-artifacts/test-reviews/test-review-story-2-1.md` (A — loop step 6 record)
- `_bmad-output/test-artifacts/traceability/traceability-story-2-1.md` (A — loop step 9 matrix + gate decision)
- `_bmad-output/implementation-artifacts/review-blind-hunter-story-2-1.md` (A), `review-edge-case-hunter-story-2-1.md` (A), `review-acceptance-auditor-story-2-1.md` (A — loop step 7 layer reports with dispositions)
- `pnpm-lock.yaml` (M), `pnpm-workspace.yaml` (M — one dated jest-expo exclusion)
- `scripts/gates/check-token-only-styling.sh` (A), `scripts/gates/lib/check-token-only-styling.mjs` (A)
- `scripts/gates/lib/check-purity.mjs` (M — scanned set +design-tokens), `scripts/gates/lib/scan.mjs` (M — additive `classifySource` export)
- `scripts/tests/test-purity.sh` (M — design-tokens arms), `scripts/tests/test-token-only-styling.sh` (A)
- `scripts/tests/fixtures/purity-clean*/packages/design-tokens/**` (A), `purity-bad*/packages/design-tokens/**` (A), `purity-declared-*/packages/design-tokens/**` (A — scanned-set fixtures updated additively)
- `scripts/tests/fixtures/purity-bad-design-tokens/**` (A), `purity-clean-design-tokens/**` (A)
- `scripts/tests/fixtures/token-only-clean/**` (A), `token-only-bad-hex/**` (A), `token-only-bad-px/**` (A), `token-only-bad-arbitrary/**` (A), `token-only-empty/**` (A)
- `scripts/tests/fixtures/token-only-clean-edge/**` (A), `token-only-bad-negative/**` (A), `token-only-bad-short-hex/**` (A), `token-only-bad-multi/**` (A — loop step 6 hardening fixtures)
- `scripts/tests/fixtures/token-only-bad-namedcolor/**` (A), `token-only-bad-numericcolor/**` (A), `token-only-bad-colorfn/**` (A), `token-only-bad-arbitrary-more/**` (A), `token-only-bad-nondecimal/**` (A), `token-only-bad-quotedkey/**` (A), `token-only-bad-jsxattr/**` (A), `token-only-bad-interp/**` (A), `token-only-bad-9hex/**` (A), `token-only-bad-case/**` (A), `token-only-bad-elevation/**` (A — loop step 8 evasion-class fixtures)
- `scripts/tests/fixtures/purity-bad-empty-src/**` (A — EC-12 src-scoped vacuity fixture)
- `turbo.json` (M — `test:render` task)


## Original story contract

As a user,
I want the app's design-token package delivered and the navigation chrome built from the design system on those token sets,
so that every screen inherits calm, consistent, token-based chrome from the first route.

**Requirements grounded:** UX-DR1 (`packages/design-tokens` — framework-neutral tokens: 12 color tokens, dark-first palette with warm near-black base + scarce amber accent; 9-token spacing scale, 8px grid, `space-md`=16px baseline; 9-token type scale, `text-md`=16px baseline) · UX-DR2 (chrome components: global-header — ⚙ sole settings door · bottom-bar — Catalog · ＋Log · Palate, home-level only · drill-in-header — back-only · action-bar — 1–3 actions, calm styling, icon-with-label · section-label) · UX-DR3 (token-only styling; raw dp/pt solely as platform constants; optical adjustments as annotated token math; check the DS hub before creating any component) · UX-DR5 (dark-first identity; amber spent only on commitment moments, never decoration or large fills) · NFR-7 (dark baseline, token-based values only) · NFR-12 groundwork (44×44pt/48×48dp targets, WCAG AA 4.5:1 interactive pairs) · Pure domain packages groundwork (framework-neutral, plain-Node testable packages importable through public entry points).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — token-set completeness/purity tests and RNTL render and mode-matrix tests for all five components exist and fail before the tokens and components are built.

**Acceptance Criteria:**

**Given** the monorepo skeleton from Epic 1
**When** `packages/design-tokens` is authored
**Then** it implements the **full UX-DR1 token sets** — 12 color tokens (dark-first, warm near-black base + scarce amber), 9-token spacing scale (`space-md`=16px), 9-token type scale (`text-md`=16px) — framework-neutral, plain-Node testable, purity-gate clean (no app-code or network-capable imports), importable through its public entry point, with its tests passing in the monorepo pipeline

**Given** the delivered tokens package and the DS hub component specs
**When** the chrome components are implemented in `packages/ui-native`
**Then** global-header, bottom-bar, drill-in-header, action-bar, and section-label exist, each implementing the mode matrix in its DS file, importing tokens only through the `packages/design-tokens` public entry point
**And** a planted raw color/spacing value (non-token, non-platform-constant) fails the token-only styling gate; optical adjustments appear only as annotated token math (`base ± correction`)

**Given** the components exist
**When** they render on the dark baseline
**Then** all interactive pairs meet WCAG AA 4.5:1, tap targets measure ≥ 44×44pt / 48×48dp, and amber appears only on commitment-moment states (selected/active), never as decoration or large fills
**And** the bottom-bar ＋ action carries the SR label "Log a pour" and the global-header ⚙ carries the SR label "Settings" (FR-18 contract strings), asserted in the RNTL render tests
**And** `packages/ui-native` imports no app code and no network-capable modules (purity + Biome network ban green)

**Out of scope:** screen/route wiring (2.4), Quiet Error component (2.2), field components — chip-group, bipolar slider, verdict-selector, text-field (first-used in E3/E4 with full mode matrices), cta-button (first-used with catalog empty states in E4).
