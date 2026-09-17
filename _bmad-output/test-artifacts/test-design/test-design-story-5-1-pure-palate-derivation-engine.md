---
runScope: story-delta
story: 5.1
runKey: story-5-1-pure-palate-derivation-engine
workflowStatus: completed
status: planned-not-executed
sourceHead: 8271f12aecbffe7b4af3ca69a94a4533eb5d0692
storySpec: _bmad-output/implementation-artifacts/5-1-pure-palate-derivation-engine.md
storySpecSha256: cd07445688d9be47bd5361dbed4854a8b6ec4ba7c6ca94e28bda6cedc244bb6b
epicStrategy: _bmad-output/test-artifacts/test-design-epic-5.md
epicStrategySha256: 82de176f27d033050c76c1168ae8c4d4dacda7cc7771487375b69a13e4782b47
specialistTags: []
acceptanceTestCount: 7
acceptanceInventory: [5.1-UNIT-001, 5.1-UNIT-002, 5.1-UNIT-003, 5.1-UNIT-004, 5.1-UNIT-005, 5.1-COMP-001, 5.1-INT-001]
---
# Story 5.1 Test Brief — Pure Palate Derivation Engine

Inputs are the Story 5.1 specification (`Status: ready-for-dev`, `sourceHead` 8271f12a) and the Epic 5 strategy bound by the hash above. This delta elaborates the strategy's six named red families — **purity, recompute, family-grouping, unset-exclusion, retired-exclusion, budget** — and its `5.1-UNIT-001…005`, `5.1-COMP-001`, `5.1-INT-001` scenario families without weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict. `test-design-epic-5.md`, its progress checkpoint, and all sibling test-design artifacts remain byte-for-byte untouched.

Story 5.1 owns only the derivation honesty core: the pure `derivePalate` engine in `packages/domain` (additive `index.ts` export), the Palate page's recompute discipline over the preserved 2.4 placeholder chrome, and the development-integrity `< 100 ms` budget gate. Thresholds, states, framing copy, evidence rendering, navigation, and milestone are 5.2–5.5 and are fenced below (epic strategy "Not in Scope"; spec line 26).

## State-transition obligation (explicit determination)

**No durability/concurrency transitions exist; no state-transition table is required.** Determination and evidence: `derivePalate` is a pure read-time function — it reads an entries argument only, writes nothing, touches no store/queue/transaction, and has no persisted state (spec Task 2 "reads entries only, writes nothing"; epic strategy cross-story contract 4). The page holds the latest result as display-only local state and persists nothing (spec Dev Notes "Recompute discipline"); the page's own entry read rides the established focus re-read + stale-suppression pattern already proven by 4.1/4.6 — no new writer, scheduler, singleton, or serializer is introduced. No schema/migration change exists (spec Project Structure Notes). Therefore `concurrency = false` and the readiness rule's state-transition-table precondition is vacuously satisfied. Caveat: if implementation introduces module-scoped mutable state, a persisted derivation result, or any write path, this determination lapses and the table becomes a blocking prerequisite.

## Acceptance criteria to planned tests

AC-clause coverage is 7/7 (100%): AC1 Then has four honesty clauses (purity; family-grouping leanings; unset-slider exclusion; retired-taxonomy exclusion), AC1 And is the page recompute discipline, AC2 has two clauses (budget met; gate fails on regression). Each clause maps to one epic-named family; the inventory table below decomposes each family into falsifiable executable cases.

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC1 Then — reads entries only, writes nothing (purity) | 5.1-UNIT-001 (P01-1…P01-3) + E5-REG-001 purity gate | `scripts/dev/test-unit.sh --filter=domain` | Same-in/same-out forever (repeated calls deep-equal; no cross-call accumulation); inputs never mutated (deep-freeze negative control); result depends only on the argument, never on module state; `check-purity.sh` scanned set still bans RN/expo imports from `domain`. |
| AC1 Then — leanings from flavor-family groupings, not raw tag counts | 5.1-UNIT-002 (P02-1…P02-3) | `scripts/dev/test-unit.sh --filter=domain` | Multiple tags of one family never multiply that family's contribution; the leaning follows family composition (membership set), not tag count; output shape is the locked structured-claims contract (family-grouped leanings, per-subsection observations as counts, intensity leanings with answered counts) consumed additively by 5.2–5.4. |
| AC1 Then — unset sliders never counted; `0` is a value | 5.1-UNIT-003 (P03-1…P03-3) | `scripts/dev/test-unit.sh --filter=domain` | Explicit `null` sliders appear in no leaning, no answered count; stored `0` counts as answered; answered and unanswered sets are disjoint and jointly complete (no neutral-midpoint fabrication either direction). |
| AC1 Then — retired/unknown tag ids ignored entirely | 5.1-UNIT-004 (P04-1…P04-3) | `scripts/dev/test-unit.sh --filter=domain` | Ids absent from the caller-injected mapping get no floor support, no leaning, no observation; active ids in the same mixed corpus derive normally; unknown (never-bundled) ids behave exactly like retired ids. |
| AC1 And — page recomputes every open, no caching/spinner/pull-to-refresh, previous result display-only during async recompute | 5.1-COMP-001 (P06-1…P06-4) | `scripts/dev/test-unit.sh --render --filter=mobile` | Focus-count equals recompute-count (deferred-promise harness), never cached across opens; during an async recompute the previous result stays rendered (no blank frame); negative inventory proves no spinner/skeleton/RefreshControl/toast/pull-to-refresh anywhere and nothing persisted; 2.4 chrome (scroll registration, group chrome, ScrollView) preserved byte-identically. |
| AC2 Then — derivation completes within < 100 ms at v1 volumes | 5.1-INT-001 (P07-1) + P07-2 | `scripts/dev/test-integration.sh` | Machine-timed benchmark over censused 2.6 `generateCatalogFixture` v1-volume corpus passes `judgeDerivationBudget` STRICT `< 100 ms` with non-vacuous counters; judge semantics pinned (exactly 100 ms RED; negative/NaN fail closed). |
| AC2 Then — the gate fails on regression | 5.1-INT-001 (P07-3) + P07-4 | `scripts/dev/test-integration.sh` | The planted-regression arm proves the gate REDs over budget (non-vacuous gate); receipt records corpus census, judge, budget, counters, result (E5-EVIDENCE-001 shape), development-integrity lane only. |

## Risks and boundaries

Epic 5 scale (1–3), score = P×I. Story 5.1 maps to the four high-priority epic risks; per-risk mitigation tests:

- **E5-R01 (DATA, score 9 — dishonest derivation: raw-tag-count leanings or retired/unknown ids counted; old data fabricates claims).** Mitigated by P02-1…P02-3 (family-grouping boundaries + output-shape lock), P04-1…P04-3 (retired/unknown negative fixtures with active-derivation control in the same corpus), P05-1…P05-3 (malformed input `TypeError` fail-closed, entry-name precedent), and 5.2's consumer suite (out of story). Score-9 rule: complete green mitigation evidence before 5.1 merges.
- **E5-R02 (DATA, score 6 — unset sliders counted or `0` treated as unset).** Mitigated by P03-1…P03-3; the answered-set selection is pinned now so 5.3's `{k} of {n} answered` fractions inherit identical semantics (epic contract 3).
- **E5-R03 (PERF, score 6 — budget exceeded or benchmark passes vacuously).** Mitigated by P07-1…P07-4: censused v1-volume fixtures, STRICT `<` judge with equality/negative/NaN fail-closed, planted-regression arm proving RED, non-vacuous counters and `VIOLATION:` per offender.
- **E5-R04 (TECH, score 6 — purity/layering breach: RN/expo/store in `domain`, input mutation, page caching/persisting a result).** Mitigated by P01-2/P01-3 (mutation negative control, no-state/no-write), P06-3 (page persist/loading negative inventory), and the `check-purity.sh` scanned-set regression (E5-REG-001).
- Inherited, not re-planned: `5.1-COMP-001` also carries E5-R05/R08 (recompute-drift and 2.4-chrome preservation) per the epic's own mapping; E5-R06 (evidence mislabeling) is carried by P07-4's typed dev-integrity-only receipt; E5-R09/R10 stay static-gate obligations (no network/dependency path; copy-free domain — no framing copy exists in 5.1 to leak).

### Boundary cases (enumerated, each owned by a planned case)

1. **Empty record** (zero entries) — valid structured empty result, never a throw, never an invented leaning (P02-3, P05-3).
2. **Single entry** — minimal non-degenerate corpus derives normally (P05-3).
3. **All-unset sliders** — zero answered counts; no midpoint fabricated (P03-1).
4. **Zero-is-a-value vs null** — stored `0` answered; explicit `null` absent; both distinct in the same corpus (P03-2; Intensity acceptance contract).
5. **Retired tag ids mixed with current ids** — mixed corpus derives from active ids only, retired contribute nothing (P04-2).
6. **Unknown/retired family** — tag id resolving to no bundled family (or ids never in the lexicon) excluded identically to retired (P04-3).
7. **Case/whitespace in tag ids** — mapping resolution is the caller's exact-match projection over the validated lexicon (`flavor-options.ts`); the engine does not case-fold or trim ids; an id that does not resolve exactly is excluded (boundary asserted in P04-3; normalization is never invented).
8. **v1 volume (512-row 2.6 fixture)** — budget benchmark corpus via `generateCatalogFixture(seed, 512)` + `censusCatalogFixture` non-vacuous census (P07-1).
9. **Malformed inputs** — missing/malformed entries, malformed tag arrays, blank/unknown types raise `TypeError` fail-closed (P05-1/P05-2); degenerate corpora never throw falsely (P05-3).

## Test levels

- **L1 — Node unit (domain pure):** `packages/domain/src/palate.ts` + co-located `palate.test.ts`, plain-Node, store-free/RN-free/copy-free, caller-injected tag→family mapping (entry-name/catalog-search injection precedent), defensive `TypeError` (entry-name precedent). Lane: `scripts/dev/test-unit.sh --filter=domain`. No rendered, DB, OS, or native claim.
- **L2 — Jest/RNTL component (page recompute):** `apps/mobile/app/(tabs)/palate.render.test.tsx` extension with injected reads/focus/deferred promises. Proves recompute discipline, display-only hold, chrome preservation, and the loading/persistence negative inventory. Props/events/semantics only — not real SQLite, native scrolling, or spoken output.
- **L3 — Integration/perf gate (budget):** new `scripts/gates/check-palate-derivation-performance.sh` (+ `.mjs` lib under `scripts/gates/lib/`), auto-picked by `scripts/dev/test-integration.sh`'s `scripts/gates/check-*.sh` glob and `scripts/check-all.sh`; gate shape follows the 2.6/bash-wrapper + lib precedent (`check-catalog-performance.sh` separates its lanes; 5.1's gate is the development-integrity benchmark lane ONLY). Red arms co-located as `scripts/tests/test-check-palate-derivation-performance.sh` (precedent `test-check-catalog-performance.sh`).
- **Explicit level exclusions:** NO native/device/frame lane (none is authorized in Epic 5), NO Maestro, NO thresholds/states/copy suites (5.2–5.3), NO navigation/milestone evidence (5.4–5.5), NO database/store evidence (no store change exists), NO `packages/ui-native` change. Native AT traversal, native spoken output, and representative-ARM evidence remain pending/no-claim obligations and are never claimed from component or benchmark output.

## Specialist obligations

**No standard review-wave risk tag is activated for Story 5.1** (`specialistTags: []`), consistent with the epic strategy's Specialist Obligations section:

- `migration-data` — inactive: no schema/migration/index change, no store read/write seam added, no persisted-format change (NFR-14 boundary untouched; derivation never migrates stored values).
- `security-privacy` — inactive: no network/telemetry/credential/dependency path enters palate code; local-only promise unchanged; existing network-ban/dependency gates (E5-REG-001) cover it.
- `shared-api` — inactive: no existing shared surface changes shape. The additive `packages/domain` export is a new self-contained module consumed only by 5.1's own suites; 5.2–5.4 consume it additively per epic contract 1. `packages/ui-native` is untouched (the claim row is 5.3's page-local build).
- `accessibility` — inactive as a review tag: 5.1 adds no copy, no threshold wording, no user-facing string (copy gate/externalized strings stay 5.2's frozen-copy surface). **Flagged obligation:** the recompute harness must add NO new pressable and NO live region — the planned design adds none, and the P06-3 negative inventory proves absence; if implementation introduces either, this brief must be amended and the tag activates.
- `external-integration` — inactive: no service, API, or out-of-app integration exists (`tea_pact_mcp: none`).
- `infrastructure` — inactive: no workflow definition is created or restored (owner-approved Actions pause; the new gate is auto-picked by existing local wrapper globs); harness/receipt paths outside the new gate remain untouched.

Any activation later changes this brief and invalidates dependent ATDD/review receipts.

## Explicit exclusions and evidence cost

- **5.2 fence:** PATTERN FLOOR (3) / FULL VIEW (10), the five data-driven states, Observations labeling, threshold copy, the failure arm's Quiet Error (`errorPalateDerive` copy already in `en.ts`; `ERR_PALATE_DERIVE_FAILED` is never re-added), and the "3"-never-in-copy gate — the engine returns structure only; 5.1 renders no framing copy.
- **5.3 fence:** evidence fractions, `{k} of {n} answered` templates, the no-adjective-without-count rendering gate, the page-local claim row.
- **5.4 / 5.5 fence:** claim-to-catalog navigation, filtered-catalog composition, milestone suggestion, meta-flag persistence, zero-nag gate.
- **Evidence-boundary exclusions:** no native/device/frame/Maestro evidence of any kind; the benchmark is a headless pure-computation development-integrity check and is never labeled as device/frame/native performance evidence; the Story 4.1 retained receipts (`catalog-performance-story-4-1.json`), `RQ-4.1` machinery, and all catalog-performance lanes are untouched and never consumed as 5.1 evidence.
- **Not-tested-by-choice:** numeric latency below the gate (only the 100 ms budget is judged; no finer percentile contract exists), store/DB round-trips (none added), schema/migration (none exists), per-framework code coverage percentages (traceability, not line coverage, is the maintainability bar).
- **Cost containment:** the budget gate REUSES the 2.6 public surface verbatim — `generateCatalogFixture`/`censusCatalogFixture` (deterministic, v1 volume 512) and `judgeDerivationBudget` (`DERIVATION_BUDGET_MS = 100`, STRICT `<`, negative/NaN fail closed) — no fixture, judge, or harness extension; `packages/test-utils` is consumed, never modified (its public-surface census stays at nine names). Reused receipts remain dependency-proven history and never become fresh execution at another SHA.

## ATDD handoff (step 5 red-phase scope)

Interleave contract is binding: all six red families exist and are **observed FAILING through the truncated wrappers before the engine is written**. A committed RED scaffold counts as a freeze receipt only after at least one execution; committed-but-never-run is never carried as proven. REDs must be behavioral (missing/incorrect derivation or gate behavior) — import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as RED.

Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-5-1-pure-palate-derivation-engine.md` (checklist + executed RED receipt), `packages/domain/src/palate.test.ts` (RED scaffold; replaced, never extended, once the engine lands), extension of `apps/mobile/app/(tabs)/palate.render.test.tsx`, `scripts/gates/check-palate-derivation-performance.sh` + lib with its red arms, and `scripts/tests/test-check-palate-derivation-performance.sh`.

Red families and commands:

1. **Purity** (5.1-UNIT-001): `scripts/dev/test-unit.sh --filter=domain` — RED because `palate.ts` does not exist (guards same-in/same-out, no-mutation, no-state after implementation).
2. **Family-grouping** (5.1-UNIT-002): same lane — family-composition vs raw-count controls plus the output-shape lock are RED before the engine.
3. **Unset-exclusion** (5.1-UNIT-003): same lane — null-never-counted and zero-is-a-value controls RED before the engine.
4. **Retired-exclusion** (5.1-UNIT-004): same lane — retired/unknown negative fixtures with mixed-corpus control RED before the engine.
5. **Recompute** (5.1-COMP-001): `scripts/dev/test-unit.sh --render --filter=mobile` — recompute-on-every-open, display-only hold, and the loading/persistence negative inventory RED against the placeholder body (chrome assertions pin the preserved 2.4 seam).
6. **Budget** (5.1-INT-001): `scripts/dev/test-integration.sh` — judge-semantics cases (exactly 100 ms RED; negative/NaN fail closed) and the planted-regression arm (gate REDs over budget) RED until the gate exists; fixture census proves the corpus non-vacuous.

Defensive-input family (5.1-UNIT-005) is created in the same pass. Recommended order: 1–4 (domain) → 5 (render) → 6 (gate). The first receipt records exact HEAD, wrapper, environment, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the epic strategy contracts, the `judgeDerivationBudget`/fixture public surface, and hand-authored expected tables — never solely production helpers. After the engine lands: `scripts/dev/test-unit.sh --filter=domain`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh` (including the new gate), then `scripts/dev/test-e2e.sh smoke` as regression sanity only after the page-body change — positive authoritative totals required on every lane.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules. The Epic 5 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
