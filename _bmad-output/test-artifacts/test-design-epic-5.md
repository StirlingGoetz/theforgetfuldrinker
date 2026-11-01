---
epic: 5
runKey: epic-5
scope: shared-epic-strategy
status: design-complete
updated: '2026-09-17'
sourceHead: 1383a28958c6bcdb1a0b50fe4532f6d4636c0b91
workflowMode: create
executionMode: sequential-single-worker
---
# Test Design: Epic 5 — Palate

**Date:** 2026-09-17
**Author:** Stirling
**Mode:** Epic-level

## Executive Summary

This is the shared risk and coverage strategy for Stories 5.1–5.5: the pure Palate derivation engine, locked thresholds and five data-driven states, evidence-honesty claim rows, claim-to-catalog navigation, and the one-time milestone suggestion. Story-level ATDD plans own exact executable cases and evidence; they must reference this strategy rather than silently weakening its cross-story contracts. The epic's product risk is singular: the palate view is the record's interpretation, and "a wrong palate view is worse than none."

- Risks: 10 total; 4 high (score ≥6), including one score-9 honesty blocker.
- Coverage: 25 atomic scenario families — 6 P0, 17 P1, 2 P2, 0 P3.
- Critical categories: DATA (derivation honesty) and PERF (the < 100 ms budget).
- Estimated test-development effort: ~42–76 hours, or roughly 2–3 weeks for one test engineer with developer pairing.
- Immediate prerequisite: Story 5.1's six red families (purity, recompute, family-grouping, unset-exclusion, retired-exclusion, budget) are committed and observed FAILING through the truncated wrappers before the engine is written; a committed RED scaffold counts as a freeze receipt only after at least one execution.

Inputs: `_bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md`; `_bmad-output/planning-artifacts/epics.md` Epic 5; PRD FR-29–FR-34, NFR-9/NFR-11/NFR-12/NFR-13; Architecture §6 (bundled data / retired taxonomy) and §8 (palate derivation); `packages/domain` pure-module precedent (`entry-name.ts`, locked error vocabulary); `apps/mobile/app/(tabs)/palate.tsx` placeholder; `_bmad/tea/config.yaml`; prior strategies `test-design-epic-3.md` / `test-design-epic-4.md` (structure and conventions only); current source/test seams at `sourceHead`.

## Not in Scope

| Item | Reason | Risk treatment |
|---|---|---|
| Threshold policy, states, evidence rendering, navigation, milestone in 5.1 | 5.1 implements none of the floor/full-view policy and no framing copy; those are 5.2–5.5. | `derivePalate` returns structured claims only; domain owns no visible-language copy (Derived entry naming contract). |
| Native device, frame, or performance lane | Derivation is a pure headless computation; there is no native/frame/component evidence path in Epic 5. | The budget gate is development-integrity only. Never touch the Story 4.1 retained receipts or `RQ-4.1` machinery; never label the benchmark as device evidence. |
| Any `catalog-performance` regression or release-qualification claim | Epic 5 changes no catalog measurement surface. | Catalog contracts (listing, search, filter, states) stay governed by `test-design-epic-4.md`; affected suites rerun as regression only. |
| Backup/restore mechanics and the E7 backup setup flow | 5.5 consumes the existing Settings route and persists one meta flag; the flow itself is E7. | Meta-flag travel-in-snapshots is tested at the meta contract level; flow behavior is its owning epic's. |
| Production implementation or ATDD generation | This workflow creates the strategy only. | Run the separate Story 5.1 ATDD workflow next; no production lifecycle state is changed here. |
| Web, API, Pact, or Playwright suites | The app is native, local-only, no service or browser surface. | Plain-Node domain suites, Jest/RNTL render suites, real SQLite where store reads are involved, static gates. Do not install an irrelevant stack. |
| Final NFR verdict | Implementation evidence does not exist yet. | `nfr-assess` later consumes the named artifacts; this document makes no PASS/CONCERNS/FAIL claim. |

## Cross-Story Coverage Contracts

These are the shared contracts every Epic 5 story plan must reference. Later stories extend them additively; breaking one is a strategy violation, not a story-local choice.

1. **`derivePalate` output shape is the shared contract.** Story 5.1 owns and locks the exact TypeScript shape of the structured-claims output (family-grouped leanings, per-subsection observations as counts, intensity leanings with answered counts, malformed-input `TypeError` semantics) through its domain Node-lane ATDD suite. 5.2 (thresholds/states), 5.3 (evidence fractions), and 5.4 (evidence sets) consume that shape additively only — they never fork, mirror, or re-derive the engine.
2. **Retired-taxonomy exclusion (cross-story invariant).** Tag ids absent from the currently bundled lexicon are ignored entirely by derivation — no floor support, no leanings, no observations (Architecture §6:126). This holds in 5.1's engine and stays intact under every later story's consumption; old data never fabricates new claims.
3. **Unset-slider exclusion (cross-story invariant).** Explicit `null` sliders are never counted; `0` is a value (Intensity acceptance contract). 5.3's answered-count evidence (`{k} of {n} answered`) must select the same answered-set semantics — DB NULL is absence, never a midpoint.
4. **Purity / never-write.** `derivePalate` reads entries only and writes nothing; the page holds the latest result as display-only local state and never persists a derivation result (no storage, no meta row, no draft). "Nothing cached" across opens holds for every story.
5. **Copy-free domain.** All framing copy (threshold lines, state statements, evidence templates, milestone copy) is caller-owned frozen copy in 5.2/5.3/5.5. The engine returns structure; the externalized-strings gate covers every rendered word.
6. **Budget-gate inheritance.** 5.1's `check-palate-derivation-performance.sh` (strict `< 100 ms` via `judgeDerivationBudget` over 2.6 v1-volume fixtures, planted-regression arm) stays green for every later story's derivation-adjacent change; only 5.1's ATDD may re-pin it, with a recorded reason.
7. **Threshold-policy non-leakage.** PATTERN FLOOR = 3 and FULL VIEW = 10 enforcement, the copy gate (the number 3 never in user-facing copy; only threshold copy may mention 10), and Observations labeling belong to 5.2. No earlier story implements or references them.
8. **Locked error vocabulary.** `ERR_PALATE_DERIVE_FAILED` already exists in `packages/domain/src/errors.ts` — never re-added; its Quiet-Error UI ("Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog") is 5.2's failure arm. Codes are never user-visible (NFR-9).

## Risk Assessment and Mitigation Plans

Probability and impact use 1–3; score = P×I. Scores 1–3 are documented, 4–5 monitored, 6–8 mitigated, and 9 blocks the affected scope until covered and green. Owners are role owners; timelines are story gates, not calendar guesses.

### High-Priority Risks (Score ≥6)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation and verification | Owner / timeline |
|---|---|---|---:|---:|---:|---|---|
| E5-R01 | DATA | Derivation is dishonest: leanings computed from raw tag counts instead of family groupings, or retired/unknown tag ids counted, so old data fabricates claims and the palate view is wrong while looking authoritative. | 3 | 3 | 9 | Exact engine contract tests: family-grouping boundaries (multi-tag families never multiply), retired/unknown-id negative fixtures (no floor support, no leanings, no observations), malformed-input `TypeError` fail-closed, output-shape lock consumed unchanged by 5.2–5.4. Verify with 5.1-UNIT-001/002/004/005 and 5.2-COMP-001. | DEV + TEA / before 5.1 merge; consumers at 5.2–5.4 review |
| E5-R02 | DATA | Unset sliders are counted (NULL → neutral midpoint) or `0` is treated as unset, corrupting leaning evidence in both directions. | 2 | 3 | 6 | Explicit-null exclusion tests, `0`-is-a-value controls, answered-count selection parity with 5.3's fractions. Verify with 5.1-UNIT-003 and 5.3-UNIT-001. | DEV + TEA / 5.1 and 5.3 review |
| E5-R03 | PERF | Derivation exceeds the < 100 ms budget, or the benchmark passes vacuously (zero rows, missing fixture, wrong judge semantics, equality treated as pass). | 2 | 3 | 6 | `judgeDerivationBudget` strict less-than semantics (exactly 100 ms RED; negative/NaN fail closed); censused v1-volume fixtures; non-vacuous counters; planted-regression arm proving the gate REDs over budget; `VIOLATION:` per offender. Verify with 5.1-INT-001 and E5-EVIDENCE-001. | DEV + TEA / before 5.1 merge |
| E5-R04 | TECH | The engine breaches purity/layering: imports RN/expo/store into `packages/domain`, mutates inputs, writes anywhere, or the page caches/persists a derivation result. | 2 | 3 | 6 | `check-purity.sh` scanned set, read-only purity test (same-in/same-out, input-mutation negative control), page persist/spinner/pull-to-refresh negative inventory, public-entry-only export. Verify with 5.1-UNIT-001, 5.1-COMP-001, E5-REG-001. | DEV + TEA / before 5.1 merge |

### Monitored and Documented Risks (Score 3–4)

| ID | Category | Risk event and consequence | P | I | Score | Mitigation | Owner |
|---|---|---|---:|---:|---:|---|---|
| E5-R05 | TECH | Recompute discipline drifts: caching, a spinner/skeleton/RefreshControl appears, or a blank frame replaces the display-only previous result during async recompute. | 2 | 2 | 4 | Render-lane recompute tests: every open/focus recomputes, stale suppression, display-only hold, negative inventory for loading/refresh chrome. Verify with 5.1-COMP-001. | DEV + TEA |
| E5-R06 | OPS | The headless benchmark or component output is mislabeled as native/device/frame evidence, or Epic 5 work touches the 4.1 retained receipts / `RQ-4.1` machinery. | 2 | 2 | 4 | Development-integrity lane only; typed gate receipt naming corpus/judge/budget; catalog-performance artifacts stay untouched; native claims remain absent by design. Verify with E5-EVIDENCE-001. | TEA |
| E5-R07 | TECH | The shared `derivePalate` output shape drifts after 5.1 (renamed/reshaped fields), silently breaking 5.2/5.3/5.4 consumers. | 2 | 2 | 4 | Output-shape lock tests in the domain suite; later stories reference the contract by story-SHA and extend additively; consumer suites assert the consumed fields. Verify with 5.1-UNIT suites and each consumer's ATDD. | DEV + TEA |
| E5-R08 | BUS | Replacing the palate placeholder breaks preserved 2.4 chrome (scroll registration, group chrome, ScrollView) or regresses shared tabs/components. | 2 | 2 | 4 | Byte-identical chrome preservation assertions in the render lane; existing shell/tab-top-scroll suites rerun; app-surface smoke after each page change. Verify with 5.1-COMP-001 and E5-REG-001. | DEV + TEA |
| E5-R09 | SEC | A network/telemetry primitive or dependency enters palate code, invalidating the local-only privacy promise. | 1 | 3 | 3 | Existing dependency/network/import static gates and the purity scan; no Epic 5 dependency addition is planned. | DEV + Security |
| E5-R10 | TECH | Threshold policy or framing copy leaks into the engine or page before its owning story (invented copy, early floor enforcement). | 1 | 3 | 3 | Copy-free domain contract, externalized-strings gate, 5.2 copy gate when it lands; strategy contract 7 reviewed at each story handoff. | DEV |

## NFR Planning

This section plans later evidence; it does not assign an NFR verdict.

| NFR category | Requirement / threshold | Risk | Planned validation | Evidence expected |
|---|---|---|---|---|
| Performance | Palate derivation strictly `< 100 ms` at v1 volumes (NFR-11) — a requirement, not a hope. | E5-R03/R06 | Headless benchmark over censused 2.6 fixtures judged by `judgeDerivationBudget` (STRICT `<`); planted-regression and invalid-evidence failure controls. | Machine gate receipt naming corpus size, judge, budget, and counters; wrapper result. Never a native/device/frame claim. |
| Reliability | Malformed inputs fail closed (`TypeError`); derivation failure renders 5.2's Quiet Error, never a blank page or raw code (NFR-9). | E5-R01/R10 | Defensive-input negative tests; 5.2 failure-arm render matrix consuming the existing error cell. | Domain suite + render-lane state matrix output. |
| Accessibility | Word-form truthful semantics for 5.2 states and 5.3 evidence rows (NFR-12); native AT traversal and spoken output stay outside Epic 5's evidence. | E5-R08 | RNTL role/label/state checks at component level. | Render-lane semantic assertions; native AT remains pending/no-claim. |
| Privacy/security | Zero network/telemetry; derivation purely local; no data leaves the device (NFR-13, NFR-3 offline-always). | E5-R09/R04 | Dependency/network/import gates, purity scan, no-loading-state inventory. | CI/static gate output. |
| Data integrity | Retired values preserved as-is, never migrated (NFR-14); no schema/migration change in Epic 5. | E5-R01 | Retained-vs-derived boundary tests (storage untouched; derivation excludes). | Domain suite output; migration suites untouched. |
| Maintainability | 100% AC/high-risk traceability and positive wrapper task/test counters; no project-wide line-coverage percentage is defined. | E5-R07/R10 | Story test IDs, public-entry export check, capped wrappers with non-zero counters. | Story plan/evidence artifacts. Generic line coverage stays UNKNOWN. |

## Testability, Environments, and Fixtures

| Level | Environment / seam | Data and fault controls | Evidence limit |
|---|---|---|---|
| Unit (domain, plain-Node) | `scripts/dev/test-unit.sh --filter=domain`; pure `packages/domain/src/palate.ts` + co-located test | Caller-injected tag→family mapping; bundled-lexicon projection with retired/unknown negative ids; explicit-null vs `0` sliders; empty/partial/full/≥v1-volume identities; malformed-input `TypeError` corpus; input-mutation negative controls | No rendered, DB, OS, or native claim |
| Component (render) | `scripts/dev/test-unit.sh --render --filter=mobile`; existing Jest/RNTL route suites | Injected reads/focus/router/announcer; deferred recompute promises; deterministic fixture batches at 0/1–2/3–9/10+ entry counts (5.2); display-only previous-result holds | Props/events/semantics, not real SQLite, native scrolling, OS copy, or spoken output |
| Integration (store) | Real migrated `node:sqlite` harness where a story reads store rows; `scripts/dev/test-integration.sh` gates | Isolated DB; seeded nullable-slider and retired-tag rows; malformed JSON text rows rejected exactly as the catalog-read contract | Host SQLite and static behavior, not device rendering |
| Performance gate | `scripts/gates/check-palate-derivation-performance.sh` + `scripts/gates/lib/` helper, auto-picked by the integration wrapper glob and `check-all.sh` | `generateCatalogFixture`/`censusCatalogFixture` at v1 volume (512 = the ≥500 floor used by the 4.1 work); `judgeDerivationBudget` STRICT `< 100 ms`; planted-regression arm; `VIOLATION:` per offender; non-vacuous counters | Development-integrity benchmark ONLY — never native/device/frame evidence; never a `--require-native`-style claim |
| E2E smoke | `scripts/dev/test-e2e.sh smoke` after app-surface changes | Project 015 verification + C1 cold-start runner through the host-safe path | Regression sanity only; no Epic 5 acceptance claim rests on it |
| Native device/frame | NONE in Epic 5 | No native target, frame series, or device lane is authorized or expected | Native AT traversal, spoken output, and representative-ARM obligations stay pending/no-claim |

Playwright Utils do not apply: the config flags are set, but there is no Playwright dependency or web/API test runner. Pact does not apply: Epic 5 has no service contract (`tea_pact_mcp: none`). The browser exploration step is unavailable and irrelevant to the mobile-only surface.

## Test Coverage Plan

P0/P1/P2/P3 are business/risk priority, not execution timing. Each row is one atomic scenario family; its boundary table may compile to multiple executable tests. Higher-level cases cover only behavior unavailable below. Story 5.1 scenarios are the current handoff obligation; 5.2–5.5 rows are planned against their epics.md contracts and are refined by each story's ATDD plan without weakening this strategy.

### P0 — Critical

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 5.1-UNIT-001 | `derivePalate` is pure: reads entries only, writes nothing, same-in/same-out forever, never mutates inputs (purity + mutation negative control). | Unit | E5-R01/R04 | DEV + TEA |
| 5.1-UNIT-002 | Leanings compute from flavor-family groupings, never raw tag counts: multiple tags in one family never multiply; family composition drives the leaning; output shape matches the locked contract. | Unit | E5-R01/R07 | DEV |
| 5.1-UNIT-004 | Tag ids absent from the injected lexicon mapping are ignored entirely — no floor support, no leanings, no observations; active ids derive normally in the same corpus. | Unit | E5-R01 | DEV |
| 5.1-INT-001 | Budget benchmark: censused v1-volume 2.6 fixtures derive strictly `< 100 ms` under `judgeDerivationBudget`; equality/over/negative/NaN and the planted regression all RED; counters non-vacuous. | Integration/perf gate | E5-R03/R06 | DEV + TEA |
| 5.2-COMP-001 | Five data-driven states (Full / Emerging / Near-empty / Zero / failure) render exactly once each with frozen framing copy; independent per-subsection floors; Observations always labeled as counts; the copy gate proves "3" never appears and only threshold copy mentions 10. | Component | E5-R01/R10 | DEV + TEA |
| 5.4-COMP-001 | Tapping a claim opens the catalog filtered to exactly its evidence set, expressed only as visible search text + verdict chip (no hidden structured state — contract test). | Component | E5-R01 | DEV + TEA |

**Total P0:** 6 scenario families, ~12–20 hours.

### P1 — High

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 5.1-UNIT-003 | Unset sliders (`null`) are never counted; `0` is a value; answered/unanswered sets are disjoint and complete. | Unit | E5-R02 | DEV |
| 5.1-UNIT-005 | Defensive inputs: malformed/missing entries, malformed tag arrays, blank/unknown types raise `TypeError` (entry-name precedent); degenerate corpora never throw falsely. | Unit | E5-R01 | DEV |
| 5.1-COMP-001 | Palate page recomputes on every open/focus with no caching; 2.4 chrome preserved byte-identically; during async recompute the previous result renders display-only; no spinner/skeleton/RefreshControl/pull-to-refresh/toast anywhere; nothing persisted. | Component | E5-R05/R08 | DEV + TEA |
| 5.2-UNIT-001 | Threshold policy: PATTERN FLOOR = 3 with independent per-subsection floors; Observations allowed at any count; FULL VIEW = 10 anchors the page state; 5.1's engine output feeds it unmodified. | Unit | E5-R01/R07/R10 | DEV |
| 5.2-UNIT-002 | State decision function: exact boundaries at 0, 1–2, 3–9, 10+ entries map to the matching state; failure maps to the derivation-failure arm. | Unit | E5-R01 | DEV |
| 5.2-COMP-002 | Derivation failure renders the Quiet Error: frozen "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog"; `ERR_PALATE_DERIVE_FAILED` never user-visible; no blank page. | Component | E5-R10 | DEV + TEA |
| 5.3-UNIT-001 | Evidence fractions: `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator) over the relevant verdict set; intensity rows show "You lean {pole} over {pole} ({k} of {n} answered)" with the ≥3-answered-slider subsection floor; answered-set selection matches the 5.1 unset-exclusion contract. | Unit | E5-R02/R07 | DEV |
| 5.3-COMP-001 | Rendering gate: no percentages, scores, numeric ranks, charts, radar plots, or count-up animations; no adjective renders without an attached count. | Component | E5-R10 | DEV + TEA |
| 5.4-COMP-002 | From the filtered catalog, rows open Entry Detail normally with query/filter/scroll continuity per FR-16. | Component | E5-R08 | DEV + TEA |
| 5.4-COMP-003 | Intensity leaning rows are not tappable — honest non-links; no filter axis is fabricated for them (negative test). | Component | E5-R10 | DEV + TEA |
| 5.5-UNIT-001 | Milestone shows exactly once on first Full View; dismissal persists as a record-owned `meta` flag that travels in backup snapshots, so it never re-fires after a restore. | Unit | E5-R02-analog (state) | DEV |
| 5.5-UNIT-002 | Suggestion suppressed entirely when automatic backup is already configured. | Unit | E5-R02-analog (state) | DEV |
| 5.5-COMP-001 | Frozen milestone copy ("Your palate is taking shape — protect it" + [Set up automatic backups]) deep-links to the Settings route and to nothing else. | Component | E5-R10 | DEV + TEA |
| 5.5-COMP-002 | Zero-nag gate: this prompt is the sole proactive prompt in the product — no rating prompts, badges, or nudges anywhere (negative inventory). | Component | E5-R10 | DEV + TEA |
| E5-REG-001 | Purity gate, externalized strings, imports, public-entry exports, and existing domain/catalog/tab suites stay green after every story. | CI/static | E5-R04/R08/R09 | DEV + TEA |
| E5-EVIDENCE-001 | Gate receipt shape: corpus census, judge, strict budget, counters, and result recorded; absent prerequisites or a vacuous run can never yield PASS. | Integration/CI | E5-R03/R06 | TEA |
| E5-JOURNEY-001 | Composed component-lane journey: seeded pours → Palate state transition across count boundaries → (5.4) claim tap → filtered catalog → Entry Detail round trip, with derivation honesty asserted at each hop. | Component (composed) | E5-R01/R05 | TEA |

**Total P1:** 17 scenario families, ~26–46 hours.

### P2 — Medium

| Test ID | Atomic scenario | Level | Risk | Owner |
|---|---|---|---|---|
| 5.3-COMP-002 | The claim row is built page-local (UX-DR9) — not promoted to `packages/ui-native` — until a second consumer exists (negative promotion test). | Component | E5-R10 | DEV |
| 5.4-E2E-001 | App-surface smoke after navigation wiring: Project 015 verification and C1 cold-start stay green; deeper native traversal remains pending/no-claim. | E2E smoke | E5-R08 | TEA |

**Total P2:** 2 scenario families, ~4–8 hours.
**P3:** none required; optional exploratory evidence is capped at ~0–2 hours.

## Test Levels per Story Family

| Story family | Dominant levels and wrappers | Notes |
|---|---|---|
| 5.1 derivation engine | Domain unit: `scripts/dev/test-unit.sh --filter=domain` (six red families co-located in `packages/domain`) | Pure/plain-Node; caller-injected mapping; output shape locked here |
| 5.1 page recompute | Render: `scripts/dev/test-unit.sh --render --filter=mobile` | Chrome preservation + display-only recompute hold |
| 5.1 budget | Integration gate: `scripts/dev/test-integration.sh` auto-picks the new `check-palate-derivation-performance.sh` | Planted-regression arm; development-integrity lane only |
| 5.2 thresholds/states | Domain unit (decision function) + render (state matrix, copy gate) | Real migrated SQLite only where store rows feed fixtures |
| 5.3 evidence rows | Domain unit (fractions) + render (forbidden-ornament gate, page-local row) | Claim row stays page-local |
| 5.4 navigation | Render (filter composition, non-links) + smoke | Visible-state-only contract test is the keystone |
| 5.5 milestone | Domain/unit (flag persistence, suppression) + render (copy, deep link, zero-nag gate) | Meta-flag travel asserted at the meta contract level |
| App-surface changes (any story) | `scripts/dev/test-e2e.sh smoke` | Regression sanity; no native lane in Epic 5 |

## Specialist Obligations

None beyond the standard gates. Epic 5 introduces no security-privacy surface (no network, no telemetry, no credentials, no new dependencies), no schema/migration change, and no new shared-component ownership (`packages/ui-native` unchanged; the claim row is page-local). No specialist tag (security, performance-native, device, contract) is activated for Story 5.1; a later story that activates one must record the activation and its evidence boundary in its own ATDD plan.

## ATDD Handoff — Story 5.1

The interleave contract is binding: TEA ATDD red-phase scaffolds for the six families — **purity, recompute, family-grouping, unset-exclusion, retired-exclusion, budget** — exist and are observed FAILING through the truncated wrappers (`test-unit.sh --filter=domain`, `test-unit.sh --render --filter=mobile`, `test-integration.sh` with the new gate) before the engine is written. The budget family includes the strict `judgeDerivationBudget` semantics (exactly 100 ms RED; negative/NaN fail closed) and the planted-regression arm. This strategy is planning evidence, not a RED receipt; the Story 5.1 ATDD plan references this file by path and SHA-256.

## Entry Criteria

- Story requirements and architecture seams are frozen against this strategy's `sourceHead`.
- Story 2.6 `generateCatalogFixture`/`censusCatalogFixture` and `judgeDerivationBudget` (`DERIVATION_BUDGET_MS = 100`, STRICT `<`) remain public and unchanged unless a same-pass reviewed re-pin is recorded.
- `ERR_PALATE_DERIVE_FAILED` remains present in the locked vocabulary; the purity gate's scanned set still covers `domain`.
- The relevant story has a deterministic fixture/fault seam and the project wrapper discovers a positive test count.
- No native/device prerequisite is required for any Epic 5 evidence; an accidental need for one signals strategy drift, not a fixture gap.

## Execution Strategy

Philosophy: everything runs in PRs through the capped wrappers; Epic 5 has no deferred device, frame, or long-running lane. Run the targeted fast smoke, P0, then P1 evidence in existing wrappers; use `VERBOSE=1` on the same wrapper only when the capped red digest lacks the root cause — do not blind-retry a full suite.

Targeted commands are selected by each story plan from:

```bash
scripts/dev/test-unit.sh --filter=domain
scripts/dev/test-unit.sh --render --filter=mobile
scripts/dev/test-integration.sh
scripts/dev/test-e2e.sh smoke
```

Owner-approved Actions pause: workflow definitions stay outside `.github/workflows/`; local gates are authoritative. Do not create active workflows for the derivation gate.

## Resource Estimates

| Priority | Scenario families | Effort |
|---|---:|---:|
| P0 | 6 | ~12–20 hours |
| P1 | 17 | ~26–46 hours |
| P2 | 2 | ~4–8 hours |
| P3 / exploratory | 0 required | ~0–2 hours |
| **Total** | **25** | **~42–76 hours; ~2–3 weeks** |

## Exit and Quality Gates

- P0 pass rate = 100%; P1 pass rate ≥95%, and no known failing in-scope acceptance test may merge; P2/P3 ≥90% when executed.
- Every Epic 5 acceptance criterion and every score-6+ risk has mapped planned evidence; overall mapped scenario coverage is ≥80%. Requirement coverage, not an invented code-line target.
- E5-R01 (score 9) has complete green mitigation evidence before 5.1 merges; every other score-6 risk is mitigated with an owner before its owning story closes.
- The budget gate passes only on strict, non-vacuous, fixture-driven evidence; equality, invalid, empty, planted-regression, or missing evidence cannot pass.
- No zero-work, skipped, mock-only, or synthetic result is promoted beyond its evidence boundary. Native gaps remain pending/no-claim; no Epic 5 artifact claims native/frame/device performance evidence.
- All story-introduced HIGH/MEDIUM and consequence-blocking LOW findings are remediated under the standing implementation loop.

## Assumptions and Dependencies

### Assumptions

1. Story 5.1 lands first; 5.2–5.5 consume its locked engine output and never fork it.
2. The 2.6 fixture/judge public surface is stable; `packages/test-utils` is consumed, not extended, by Epic 5.
3. No schema/migration, no new dependencies, no `packages/ui-native` change is introduced by Epic 5.
4. The owner-approved Actions pause persists; local gates remain authoritative for the derivation budget.

### Dependencies

1. Story 2.6 deterministic fixture generator and derivation judge — required by 5.1's budget ATDD and gate.
2. `packages/domain` purity precedent (`entry-name.ts`), locked error vocabulary, and `check-purity.sh` — required by every story.
3. Flavor lexicon validation (`apps/mobile/src/data/flavor-options.ts`) — the caller resolves stored tag ids against the validated projection before injecting the id→family mapping.
4. Catalog contracts (FR-14/15/16 search, filter, continuity) — 5.4 composes visible filter state on top of them; governed by `test-design-epic-4.md`.
5. Story sequence 5.1 → 5.5 — later scenarios may plan against prior story behavior but cannot report it green before implementation.

### Risks to the Plan

- 2.6 fixture/judge surface changes: re-pin only through the reviewed same-pass mechanism; invalidate only dependent scenarios, preserving unrelated receipts.
- Lexicon evolution mid-epic: re-run the retired-exclusion negatives against the new bundled projection; the exclusion rule itself is stable.
- Story source or architecture changes: re-score affected risks and invalidate only dependent scenarios/evidence.

## Interworking and Regression

| Component | Impact | Required regression scope |
|---|---|---|
| `packages/domain` | Adds `palate.ts` + additive `index.ts` export; purity scanned set unchanged. | Entry-name, errors vocabulary, public-entry/import-boundary, purity suites. |
| `apps/mobile/app/(tabs)/palate.tsx` | Placeholder body replaced; 2.4 chrome (scroll registration, group chrome, ScrollView) preserved. | Shell/chrome, tab-top-scroll registry, bottom-bar suites; existing `(tabs)` render tests. |
| `apps/mobile/src/data/flavor-options.ts` + lexicon | Consumed read-only to build the injected mapping. | Flavor adapter/lexicon validation suites stay green. |
| `scripts/gates/` + integration wrapper | New gate auto-picked by the `check-*.sh` glob and `check-all.sh`. | Gate shape tests; planted-regression arm; `check-all.sh` composition. |
| `packages/test-utils` | Fixture/judge consumers. | Generator determinism/census and judge boundary suites stay green. |
| Catalog (4.x) | 5.4 composes visible filter state; no catalog source change implied. | Catalog search/filter/states suites rerun as regression when 5.4 lands. |

## Follow-on Workflows

- Run `bmad-testarch-atdd` explicitly for Story 5.1 to generate and execute the six failing red families; do not treat this strategy as RED evidence.
- Run `bmad-testarch-automate` after each story implementation for the initial coverage expansion, then later `nfr-assess` and traceability against actual evidence.

## Appendix

### Knowledge References

- `risk-governance.md` and `probability-impact.md` — scoring and mitigation thresholds.
- `test-levels-framework.md` — smallest sufficient evidence boundary.
- `test-priorities-matrix.md` — priority independent of execution cadence.
- `nfr-criteria.md` — objective NFR planning and UNKNOWN-threshold rule.
- `library-integration-mandate.md` (with `playwright-utils-mandate.md` / `pactjs-utils-mandate.md`) — consulted; scope conditions are not met by this native app, and `tea_pact_mcp: none`.

### Canonical Product References

- `_bmad-output/planning-artifacts/epics.md` — Epic 5 Stories 5.1–5.5.
- `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md` — FR-29–FR-34, NFR-9/NFR-11.
- `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md` — §6 (bundled data / retired taxonomy), §8 (palate derivation).
- `_bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md` — current first-story contract and evidence boundaries.
- `test-design-epic-3.md` / `test-design-epic-4.md` — precedent structure and conventions.
- Root `AGENTS.md` — derived entry naming, intensity acceptance, catalog contracts, token-optimized protocol.

DOX pass: root `AGENTS.md` is the nearest owner for both generated artifacts (no child AGENTS.md exists under `_bmad-output/`). It remains unchanged because this run instantiates existing workflow and evidence contracts without changing durable repository purpose, ownership, structure, or operating rules.

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design`
