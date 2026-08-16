---
workflowStatus: 'complete'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
lastSaved: '2026-08-15'
---

# Test Design: Story 2.1 — Design Tokens & Design-System Chrome Components

**Date:** 2026-08-15
**Author:** Stirling (TEA story-scoped, executed by Kilo per manual loop §3 step 3)
**Status:** Approved (story-scoped; interleave contract — ATDD red-phase scaffolds BEFORE DEV)

---

## Executive Summary

**Scope:** Story-scoped test design for Story 2.1. Systems under test: (a) `packages/design-tokens` — token sets (12 color / 9 spacing / 9 type) + platform-constants module, (b) five chrome components in `packages/ui-native` (global-header, bottom-bar, drill-in-header, action-bar, section-label) against their DS-file mode matrices, (c) the NEW token-only styling gate + purity-gate coverage extension, (d) the NEW test infrastructure itself (jest-expo + RNTL under `apps/mobile`; Uniwind adoption validation). Harnesses: `node --test` (token completeness/contrast — plain-Node), RNTL via jest-expo (render/mode-matrix), bash fixture-driven gate harness (`scripts/tests/` + planted fixtures) for the styling gate. Story-file pin table is registry-verified (2026-08-15); cooling analysis included.

**Risk Summary:**

- Total risks identified: 7
- High-priority (≥6): 2 (Uniwind/SKD-monorepo fit, RN monorepo render-harness config)
- Critical categories: TECH (new toolchain integration × 3), SEC (false-green discipline × 2)

**Coverage Summary:**

- P0: 8 scenario groups (~14 tests)
- P1: 5 scenario groups (~9 tests)
- P2: 3 scenario groups (~5 tests)
- P3: 1 scenario group (~1 test)
- **Total effort:** ~5–8 hours folded into ATDD/DEV (harness installs carry fixed cost)

---

## Not in Scope

| Item | Reasoning | Mitigation |
|---|---|---|
| **Quiet Error + externalized strings module** | Story 2.2 owns; components take all copy/SR labels as props | AC verbatim strings ("Log a pour", "Settings") asserted by passing them as props in render tests |
| **Route/screen wiring & launch routing** | Story 2.4 owns | Component render tests only; no navigation deps; no new route dirs (Maestro tripwire unaffected) |
| **Field components (chip-group, slider, verdict-selector, text-field) & cta-button** | First-used E3/E4 with their own mode matrices (epics out-of-scope line) | DS hub extraction discipline recorded in story notes |
| **Maestro device-farm render proof** | Story 2.6 owns the E2E harness; host-emulator path per actions-minutes DR | Headless proxy stays: `expo export` bundle compile for android+ios with placeholder route consuming a real token |
| **`color-text-disabled` real-device OLED check** | Open question OQ-2 — needs a physical device | Fallback `#7D6F61` recorded verbatim as token comment; exemption documented by a contrast assertion (< 4.5:1, non-interactive signal only) |

---

## Risk Assessment

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation |
|---|---|---|---|---|---|---|
| R-001 | TECH | Uniwind (1.10.1) fails materially against Expo SDK 57 + pnpm-monorepo Metro discovery (virtual css, watchFolders, safe-area) → styling glue unadoptable this story | 2 | 3 | 6 | Story Task 3 = explicit maturity-control validation (SDK/monorepo/safe-areas/export compile) BEFORE components are styled; failure → HALT + decision record + Stirling escalation (never a silent StyleSheet substitution — AD-8) |
| R-002 | TECH | jest-expo/RNTL harness misconfigured for monorepo sources outside the app dir (Babel/metro transforms, `projectRoots`, workspace `exports` resolution) → render tests can't run or can't reach CI | 2 | 3 | 6 | ATDD red proves the harness executes (failure mode = missing component export, NOT config error); `test:render` turbo task + ci.yml step added in the same story; pins registry-verified incl. jest-expo/react-test-renderer/react alignment (19.2.3) |
| R-003 | SEC | Token-only gate false-green: vacuous pass on wrong scan root, regex false-fire on comments/strings/doc prose, or allowlist loophole (arbitrary tailwind values `bg-[#E8A33D]`) | 2 | 2 | 4 | Reuse the state-machine tokenizer conventions (`scripts/gates/lib/scan.mjs` classifies comments/strings before matching); planted-fixture harness asserts the named VIOLATION line not just exit code; non-vacuous counters; arbitrary-value brackets explicitly in scope |
| R-004 | OPS | Supply-chain cooling violation: jest-expo@57.0.4 is 5 days old at install; fresh transitive publishes break the ratchet after this week's decays | 2 | 2 | 4 | Dated `minimumReleaseAgeExclude` entry (remove after 2026-08-17T15:52Z); install-time publish-age + OSV audit of ALL new transitives; no pruning of the scheduled 2026-08-15 batch (retro action #6 clock owns it) |
| R-005 | BUS | Token values drift from DS hub (typo'd hex, off-scale value) → wrong visual identity inherited by every screen downstream | 1 | 3 | 3 | Source-verbatim token table embedded in story file; completeness tests assert exact values AND counts (12/9/9) AND baselines; contrast matrix recomputed independently from the hex values |
| R-006 | TECH | a11y false-green: tap-target/contrast assertions read props the renderer never applies (uniwind className indirection) → NFR-12 groundwork "proven" vacuously | 2 | 2 | 4 | Assert the resolved contract, not the prop plumbing: min dimensions/hitSlop on the actual interactive element; token-level contrast matrix is pure (no renderer involved); interactive pairs list enumerated in the test itself |
| R-007 | OPS | `test:render` wired locally but absent from CI/turbo → render suite silently not gating PRs | 1 | 2 | 2 | Same-task wiring of `turbo.json` task + `ci.yml` step; terminal step runs the full `scripts/check-all.sh` which includes everything CI runs locally |

---

## NFR Planning

| NFR Category | Requirement / Threshold | Risk Link | Planned Validation | Evidence Needed |
|---|---|---|---|---|
| Accessibility (NFR-12 groundwork) | Tap targets ≥ 44×44pt / 48×48dp; interactive pairs ≥ WCAG AA 4.5:1 on dark baseline | R-006 | RNTL resolved-style assertions + pure WCAG relative-luminance matrix test | Render test report + node-test contrast output |
| Visual identity (NFR-7) | Token-based values only; dark baseline; amber scarce (commitment only) | R-003, R-005 | Token-only styling gate + planted violation; completeness exact-value tests | Gate output (clean) + fixture harness output (planted fails) |
| Constitution (NFR-1/3, AD-1) | No network layer; offline-always | R-004 | `check-network-ban.sh` + Biome `noRestrictedImports` stay green over new ui-native sources; Uniwind = build-time compile only | Gate outputs in check-all |
| Supply-chain (OPS policy) | minimumReleaseAge 7d; allowBuilds narrowest | R-004 | `test-frozen-lockfile.sh` + `test-supply-chain-ratchet.sh`; install-time publish-age audit recorded in story | Lockfile diff + ratchet test output |

**Unknown thresholds:** none in scope — NFR-7/12 thresholds are explicit in specs (4.5:1, 44/48, 56dp).

---

## Coverage Plan (AC → scenario → priority)

| AC | Scenario | Priority | Test / harness |
|---|---|---|---|
| 1 | Token completeness: exactly 12 color tokens with exact hex, 9 spacing with exact values, 9 type with exact values; `space-md`=16, `text-md`=16 baselines | P0 | `packages/design-tokens/src/*.test.ts` (node --test) |
| 1 | Contrast matrix: text-primary/base, text-muted/base, accent/base, on-accent/accent, error/base all ≥ 4.5:1 recomputed from hex; text-disabled/base < 4.5 by design (exemption documented) | P0 | same suite (pure luminance calc) |
| 1 | Purity: design-tokens added to `check-purity` scanned list; planted RN import in a design-tokens fixture fails; real package green; zero external deps | P0 | `scripts/tests/test-purity.sh` (+ fixtures) |
| 1 | Public entry: package importable through `@forgetfuldrinker/design-tokens` only; placeholder consumers updated (mobile placeholder route, ui-native placeholder fn/tests) | P1 | existing `test-mobile-scaffold.sh` + updated placeholder tests |
| 2 | Mode matrix render — global-header: title text-lg-semibold; 0-action and 1-action modes; 56dp height; hairline separator | P0 | `*.render.test.tsx` under `packages/ui-native/src/**` (jest-expo/RNTL) |
| 2 | Mode matrix render — bottom-bar: 3 tabs icon+label both; active = icon+label+indicator (never color alone); inactive muted/track-dim; ＋ prominent NOT amber-filled; safe-area inset applied | P0 | RNTL |
| 2 | Mode matrix render — drill-in-header: ← mode, ✕ mode, optional-title mode, no-title mode; single leading exit; never trailing actions | P0 | RNTL |
| 2 | Mode matrix render — action-bar: 1-action full-width never-disabled, 2-action equal-width (calm), 3-action; NOT primary-filled | P0 | RNTL |
| 2 | Mode matrix render — section-label: caps/tracking-wide/weight-600/text-xs; heading a11y role | P0 | RNTL |
| 2 | Token-only gate: planted raw hex in StyleSheet.create fails (names file+value); planted raw px arbitrary class (`p-[13px]`, `bg-[#E8A33D]`) fails; clean tree passes; annotated token math (`space.lg - space.xxxs` with comment) passes; platform-constants module exempt | P0 | `scripts/tests/test-token-only-styling.sh` (+ fixtures under `scripts/tests/fixtures/`) |
| 2 | Gate hygiene: zero-files-scanned = RED naming the emptiness; VIOLATION-line naming format; idempotent reruns; `[target-root]` arg honored | P1 | same harness |
| 2 | Components import tokens ONLY via `@forgetfuldrinker/design-tokens` public entry (no relative escapes into the package) | P1 | existing `check-import-boundaries.sh` green over new sources |
| 3 | Tap targets: bottom-bar tabs, ＋, drill-in exit, action-bar actions each resolve ≥ 44×44pt / 48dp (min dims + hitSlop on the interactive element) | P0 | RNTL |
| 3 | SR labels verbatim: ＋ → "Log a pour" (getByLabelText semantics); ⚙ → "Settings"; drill-in exit always carries an SR label from props | P0 | RNTL |
| 3 | Amber discipline: computed colors of inactive tab/icon ≠ accent; active indicator = accent; action-bar buttons NOT accent-filled | P0 | RNTL |
| 3 | ui-native purity: no app-code imports (boundary/circular gates), no network-capable imports (network-ban gate + Biome realm) | P1 | existing gates over new sources |
| 3 | Hairline separators present: pinned chrome components carry hairline border with `colorBorderHairline` | P1 | RNTL |
| 3 | Section-label heading role exposed to assistive tech | P2 | RNTL (folded into mode-matrix file) |
| 2 | Uniwind maturity evidence: `expo export` android+ios compiles the styled placeholder (release-build proof); safe-area noted | P2 | `test-mobile-scaffold.sh` stays green |
| 1 | Mobile placeholder consumes a real token via public entry; repo end-to-end green | P2 | `scripts/check-all.sh` |
| 3 | jest harness self-proof: render suite fails on a missing component export (ATDD red), proving config executes | P0 | ATDD red-phase run record |

**Gate contract (new gate):** identical invariants to existing gates — optional `[target-root]`; `VIOLATION:` per offender naming file+value; non-zero exit; non-vacuous with counters; bash wrapper + `.mjs` lib; no new runtime devDeps for the gate itself.

---

## Entry Criteria

- [x] Story file approved (2-1 ready-for-dev; AC verbatim from epics; pins registry-verified)
- [x] Epic-1 foundation green on main (DevOps gate PASSED 2026-08-14)
- [x] Epic-1 retro gating items settled (7/8 done; #6 open as perpetual clock — today's installment closed on schedule; documented in story notes)
- [ ] Worktree `.worktrees/agent-E2-S1` created before ATDD authoring

## Exit Criteria

- [ ] All P0 tests passing (100%, no waiver)
- [ ] All P1 tests passing; P2 passing or explicitly triaged
- [ ] ATDD red-phase evidence recorded (scaffolds failed before implementation)
- [ ] R-001/R-002 mitigations complete (Uniwind validated or DR escalated; render harness executing in CI)
- [ ] No open high-risk (≥6) items; zero-tolerance remediation done (loop §3 step 8)

## Execution Order

1. **ATDD (red):** token completeness+contrast suite red → styling-gate fixture harness red → RNTL mode-matrix suite red (missing exports)
2. **DEV order:** tokens package → purity extension → templated gates → Uniwind validation → jest harness (green self-proof on placeholder) → five components → repo wiring/docs
3. **Terminal:** `scripts/check-all.sh` (every gate + every scripts/tests harness incl. new ones) + `turbo run lint typecheck test build` + `pnpm --filter mobile test:render`

## Resource Estimates

| Priority | Groups | Tests | Hours (range) | Notes |
|---|---|---|---|---|
| P0 | 8 | ~14 | 3.0–4.5 | Completeness/contrast + 5 mode-matrix suites + gate fixture harness |
| P1 | 5 | ~9 | 1.5–2.5 | Purity extension, boundary/hairline/gate-hygiene checks |
| P2 | 3 | ~5 | 0.5–1.0 | Heading role, export compile, repo wiring |
| P3 | 1 | ~1 | <0.25 | Soft assertions only if earned |
| **Total** | **17** | **~29** | **~5–8h** | Includes harness install fixed cost (jest-expo/RNTL/Uniwind) |

### Prerequisites

**Tooling:** npm registry reachability (pins recorded offline-capable afterwards); Node 24 + Corepack from Epic 1; no emulator required (headless proxy).

**Test data:** none — token tables and DS mode matrices are the fixtures. Planted fixtures for the styling gate live under `scripts/tests/fixtures/` (excluded from repo sweeps, documented in gate headers).

**Environment:** devcontainer from Story 1.3; `.worktrees/agent-E2-S1` worktree per loop §3 rule.

## Quality Gate Criteria

- **P0 pass rate:** 100% (no exceptions) · **P1 pass rate:** ≥95% (waivers recorded in story file)
- **High-risk mitigations:** 100% complete before close (R-001, R-002)
- **Gate decision target:** every AC maps to ≥1 test (trace binds at loop §3 step 9); zero unresolved coverage gaps
- **Non-negotiables:** ATDD red evidence recorded; no-false-green canon honored (counters, fail-not-skip, unique needles); zero-tolerance remediation before close

## Mitigation Owners (score ≥6)

- **R-001 Uniwind fit** — Owner: Kilo (DEV), validate Task 3; escalate to Stirling on material failure. Verification: `expo export` both platforms + class resolution on the placeholder route's real token styles.
- **R-002 render harness config** — Owner: Kilo (DEV), ATDD red self-proof + `ci.yml` step green. Verification: red-phase log shows missing-export failure (not config crash); CI render step executes.

## Assumptions and Dependencies

1. RNTL 13.3.3 + jest-expo 57.0.4 + react 19.2.2-line alignment holds (jext-expo bundles react-test-renderer@19.2.3 exactly; repo react pin 19.2.x) — verified against registry metadata 2026-08-15.
2. Uniwind's virtual-css/metro integration tolerates pnpm strict layout with `watchFolders` — validated in Task 3, escalation path recorded.
3. No cryptographic/platform secrets needed anywhere in this story (gitleaks green by construction).
4. Dependencies: Epic-1 gates remain untouched in behavior except additive purity coverage; `minimumReleaseAgeExclude` edits limited to ADDING one dated jest-expo entry.

## Follow-on Workflows (Manual)

- `*atdd` → generate the failing P0 scaffolds (next loop step).
- `*automate` → broaden coverage post-implementation (hardening step 6).
- `*trace` → AC↔test matrix + gate decision (step 9).

---

**Generated by**: BMad TEA Agent - Test Architect Module (story-scoped, manual loop §3 step 3)
**Workflow**: `bmad-testarch-test-design`
**Version**: 4.0 (BMad v6)
