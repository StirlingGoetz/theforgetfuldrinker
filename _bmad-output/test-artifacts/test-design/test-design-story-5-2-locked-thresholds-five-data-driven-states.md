---
mode: story-delta
runScope: story-delta
story: 5.2
storyKey: 5-2-locked-thresholds-five-data-driven-states
runKey: story-5-2-locked-thresholds-five-data-driven-states
status: design-complete
workflowStatus: completed
sourceHead: 5d16287faabb7230d75f3e2ce4ad19ce510a416a
storySpec: _bmad-output/implementation-artifacts/5-2-locked-thresholds-five-data-driven-states.md
storySpecSha256: ea9e0fbc1f69899bd4999e9842c273fa44702c1b0812d3b29bf8c88a9c6d60a5
epicStrategy: _bmad-output/test-artifacts/test-design-epic-5.md
epicStrategySourceHead: 1383a28958c6bcdb1a0b50fe4532f6d4636c0b91
epicStrategySha256: 82de176f27d033050c76c1168ae8c4d4dacda7cc7771487375b69a13e4782b47
specialistTags: [accessibility]
acceptanceTestCount: 4
acceptanceInventory: [5.2-UNIT-001, 5.2-UNIT-002, 5.2-COMP-001, 5.2-COMP-002]
---
# Story 5.2 Test Brief — Locked Thresholds & Five Data-Driven States

Inputs are the Story 5.2 specification (`Status: ready-for-dev`, frozen at worktree HEAD `5d16287`) and the Epic 5 strategy bound by the hashes above (its frontmatter `sourceHead 1383a289…`; byte-identical to the hash the 5.1 brief bound — the strategy is unchanged since 5.1). This delta elaborates the strategy's `5.2-UNIT-001` (L128), `5.2-UNIT-002` (L129), `5.2-COMP-001` (L116), and `5.2-COMP-002` (L130) scenario families and its Cross-Story Coverage Contracts 1–8 without weakening any of them. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict. `test-design-epic-5.md`, its progress checkpoint, and all sibling test-design artifacts remain byte-for-byte untouched (hash verified this run).

Story 5.2 owns only the app-side threshold/state layer: a NEW pure page-side decision module (`apps/mobile/src/data/palate-states.ts`), the five-state body over the preserved 5.1 `palate.tsx` seam, seven additive frozen copy cells, a dedicated copy gate, and the two failure arms. Evidence rendering detail (5.3), claim navigation (5.4), and the milestone (5.5) are fenced in the exclusions section. Thresholds live app-side ONLY — never in `packages/domain` (epic contract 7 non-leakage; root Palate derivation contract).

## Singleton / persistence-arm determination (explicit)

**No boot-scoped singleton persistence is touched; a same-runtime cross-mount persistence arm is NOT required (`singletonArmRequired: no`).** Determination and evidence: the palate view reads and never writes — the page holds the derivation result as display-only local state (root Palate derivation contract; story Task 3 preserves the recompute discipline byte-identically), and 5.2 adds no storage write, no meta row, no draft coupling, no route param, no serializer, and no module-level cache (readiness `failureModes`: "state is derived from the current derivation + count, never cached separately"). No schema/migration change exists (story Project Structure Notes); `DraftRuntime`/`StoreRuntime` write paths are untouched; the story file records **no state-transition table required** (no durability/concurrency/persistence content). Lifetime evidence therefore remains the 5.1 recompute-per-open freeze suites (focus-count == recompute-count, nothing persisted, `palate-derivation-result` mounts exactly when a result exists) **preserved through the render wrapper — extended, never rewritten**. Caveat: if implementation introduces persisted derivation state, a cache layer, or any write path, this determination lapses and the state-transition table becomes a blocking prerequisite.

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **AC1:** **Given** the derivation engine from 5.1 **When** entry counts vary across fixtures (0, 1–2, 3–9, 10+) **Then** the page renders exactly the matching state — Full (headline + ranked claims), Emerging ("Early signal from {n} pours:" context line + "so far" inside the headline, plus Observations and the sharpening line, patterns visually separated from tallies — not a shrunken Full view), Near-empty (statement + counts + single "Log a pour" CTA), Zero (near-empty minus counts) — with no interpretive claim below 3 supporting entries in any subsection (independent floors) and Observations shown as raw counts labeled as counts at any count **And** a copy gate proves the number 3 never appears in user-facing copy and only threshold copy may mention 10 **And** all palate framing copy renders verbatim and is marked FROZEN (UX-DR6): context line "From your {n} pours:" (Full) / "Early signal from {n} pours:" (Emerging) · sharpening line (Emerging only) "The picture sharpens as you log — around 10 pours it gets genuinely interesting." · Observations label "So far, in counts" · near-empty statement "Your palate emerges from what you log." + "{n} pours logged · {liked} Liked · {loved} Loved` (founder-ruled 2026-10-31: zeros always shown; "1 pour logged" at one pour)" + "Log a pour"
- **AC2:** **Given** a derivation failure **When** the engine throws **Then** `ERR_PALATE_DERIVE_FAILED` renders as a Quiet Error with the frozen verbatim notice "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog" (NFR-9 locked form) — never a blank page, code never user-visible

Pinned decision carried into the mapping: a store READ failure (`palate-read.ts` seam) consumes the EXISTING `errorStoreRead`/`errorStoreReadAction` pair in its OWN arm; the `ERR_PALATE_DERIVE_FAILED` arm fires ONLY on an engine throw (story Dev Notes "Pinned design decision"; NFR-9 one-code-per-surface).

## Acceptance criteria to planned tests

AC-clause coverage is 7/7 (100%): AC1 Then has three clauses (five-state boundaries; independent per-subsection floors; Observations-at-any-count), AC1 And has two clauses (copy gate; frozen verbatim copy), AC2 has one clause (derivation-failure Quiet Error), plus the AC1 Then Emerging/Near-empty/Zero state sub-shapes decomposed inside the render matrix. Each clause maps to an epic-named family; the inventory decomposes each family into falsifiable executable cases. Wrapper lanes: plain-Node unit via `scripts/dev/test-unit.sh --filter=mobile` (decision module + content pins), Jest/RNTL render via `scripts/dev/test-unit.sh --render --filter=mobile` (page states), static gate via `scripts/dev/test-integration.sh` (auto-glob).

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC1 Then — entry counts 0 / 1–2 / 3–9 / 10+ render exactly the matching state (Full headline + ranked claims; Emerging "Early signal from {n} pours:" + "so far" in headline + Observations + sharpening line, patterns visually separated from tallies — not a shrunken Full view; Near-empty statement + counts + single "Log a pour" CTA; Zero = near-empty minus counts) | 5.2-UNIT-002 (U02-1…U02-3) + 5.2-COMP-001 (C01-1…C01-6) | mobile Node wrapper + mobile render wrapper | Exact decision boundaries at 0, 1, 2, 3, 9, 10, 11 (off-by-one guard at 3/4 and 9/10); render matrix pins each state's frozen copy verbatim and its structural shape; Emerging renders its patterns in a section structurally separated from the tallies with the Full context line absent (structure/semantics evidence, not a pixel claim); Near-empty renders exactly ONE CTA; Zero renders near-empty minus the counts line. |
| AC1 Then — no interpretive claim below 3 supporting entries in any subsection (independent floors) | 5.2-UNIT-001 (U01-1, U01-2) + C01-5 | mobile Node wrapper | PATTERN FLOOR = 3 applied INDEPENDENTLY per subsection: exactly 3 supporting entries keeps the claim, 2 suppresses it; cross-subsection fixture — a subsection at 2 supporting entries suppresses ITS claim while another at 3+ keeps its claim (below floor mutes only itself, never a compliant subsection). |
| AC1 Then — Observations shown as raw counts labeled as counts at any count | 5.2-UNIT-001 (U01-3) + C01-5 | mobile Node wrapper + mobile render wrapper | Observations allowed at ANY count incl. 1 and 2 (below floor): counts pass through and the "So far, in counts" label renders verbatim in every populated state; withholding an interpretive claim never withholds that subsection's Observations. |
| AC1 And — copy gate proves the number 3 never appears in user-facing copy and only threshold copy may mention 10 | GATE-1 (+ GATE-2 externalization regression) | `scripts/dev/test-integration.sh` (auto-glob) + `scripts/check-all.sh` | Dedicated gate `scripts/gates/check-palate-copy-thresholds.sh` + lib: token `3` never in user-facing copy; token `10` allowed ONLY in the whitelisted sharpening-line cell — the sole sanctioned threshold copy; planted violations RED with named `VIOLATION:`; non-vacuous counters; no workflow registration (owner-approved Actions pause preserved). |
| AC1 And — all palate framing copy renders verbatim and is marked FROZEN (UX-DR6): the seven cells | CPIN-1, CPIN-2 + C01-1…C01-4 verbatim assertions | mobile Node wrapper (content pins) + mobile render wrapper | Additive `en.ts` cells pinned verbatim in `strings/content.test.ts` (L36 precedent); render matrix asserts each cell verbatim in its state; the near-empty CTA is a DISTINCT key (catalogEmptyLogCta precedent) with byte-identical wording to `logActionLabel`; the four error cells are consumed, never re-added/reworded; the bounded headline gap composes ONLY from engine leaning through additional externalized frozen template cells under the same freeze discipline. |
| AC2 Then — derivation failure renders the Quiet Error, never a blank page, code never user-visible | 5.2-COMP-002 (C02-1…C02-3) | mobile render wrapper | Engine-throw arm renders the existing `errorPalateDerive`/`errorPalateDeriveAction` cells verbatim ("Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog"); `ERR_PALATE_DERIVE_FAILED` never user-visible; "Go to Catalog" navigates with no params; the store-read failure arm consumes `errorStoreRead`/`errorStoreReadAction` in its OWN arm (pinned decision); both arms share the hold rule (held previous result stays display-only; Quiet Error only when no result is held; no auto-retry). |

## Planned test inventory (executable cases)

**L1 — Node unit, decision module** — `apps/mobile/src/data/palate-states.test.ts` (NEW), lane `scripts/dev/test-unit.sh --filter=mobile`:

- **5.2-UNIT-001 — threshold policy** (strategy L128):
  - **U01-1** PATTERN FLOOR = 3 exact boundary: a subsection with exactly 3 supporting entries keeps its interpretive claim; 2 supporting entries suppresses it.
  - **U01-2** INDEPENDENT per-subsection floors: cross-subsection fixture — one subsection at 2 supporting entries suppresses its claim while another at 3+ keeps its claim; a below-floor subsection mutes ONLY its own interpretive claim.
  - **U01-3** Observations allowed at ANY count incl. 1 and 2 (below floor): counts pass through as raw counts labeled as counts; claim suppression never removes Observations.
  - **U01-4** FULL VIEW = 10 boundary: entry count exactly 10 maps Full, 9 maps Emerging (decision level; render matrix proves the rendered states).
  - **U01-5** 5.1 engine output consumed unmodified: the decision module consumes the locked `PalateDerivation` shape additively (`flavor.families[]` per-family `{family, observations, tags}`, `flavor.leaning`, `intensity[]` over exactly `sweetDry`/`lightFull`/`smoothPunchy`) — no fork, mirror, or re-derivation; the output-shape lock regression stays in the domain suite (RG-2).
- **5.2-UNIT-002 — state decision boundaries** (strategy L129):
  - **U02-1** exact boundary corpus 0 → Zero; 1, 2 → Near-empty; 3, 9 → Emerging; 10, 11 → Full (readiness-pinned off-by-one guard at 3/4 and 9/10).
  - **U02-2** failure mapping: a derivation-failure input maps to the derivation-failure arm decision — never a fabricated state, never a blank.
  - **U02-3** decision-module purity: a pure function of (entry count, derivation | failure); copy-free, store-free; thresholds (3/10) live HERE and never enter `packages/domain` (at most additive type-only consumption there; recommend zero domain edits).

**L2 — Jest/RNTL render, state matrix** — `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; the 5.1 recompute/derivation-spy/`palate-derivation-result` pins are preserved byte-for-byte, never rewritten), lane `scripts/dev/test-unit.sh --render --filter=mobile`:

- **5.2-COMP-001 — five data-driven states** (strategy L116):
  - **C01-1** Full (10+): context line "From your {n} pours:" verbatim; headline claim + ranked claims render with NO evidence ornaments (fractions/adornment are 5.3's).
  - **C01-2** Emerging (3–9): "Early signal from {n} pours:" verbatim; "so far" inside the headline; sharpening line verbatim "The picture sharpens as you log — around 10 pours it gets genuinely interesting."; patterns rendered in a section structurally separated from the tallies (distinct section container; Full context line absent) — NOT a shrunken Full view.
  - **C01-3** Near-empty (1–2): "Your palate emerges from what you log." + "{n} pours logged · {liked} Liked · {loved} Loved` (founder-ruled 2026-10-31: zeros always shown; "1 pour logged" at one pour)" + exactly ONE CTA [Log a pour] (distinct key, byte-identical wording to `logActionLabel`) → `/log/new`; NO headline, NO claims.
  - **C01-4** Zero (0): near-empty minus counts — statement + single CTA render; the counts line is absent; no headline/claims.
  - **C01-5** Observations label "So far, in counts" renders as raw counts labeled as counts at ANY entry count, including a below-floor subsection (claim withheld, Observations still visible).
  - **C01-6** first-commit gate (4.4 `firstReadLanded` precedent): pre-first-read-commit renders the bare 2.4 chrome — never a false Zero/Near-empty; the flag is monotonic, so return-focus re-reads hold the previous display-only result until the suppressed commit.
- **5.2-COMP-002 — derivation failure arm** (strategy L130):
  - **C02-1** engine-throw arm: frozen `errorPalateDerive` + `errorPalateDeriveAction` verbatim; `ERR_PALATE_DERIVE_FAILED` never user-visible; never a blank page; "Go to Catalog" navigates with no params.
  - **C02-2** store-read failure arm (pinned decision): the read-seam failure consumes the EXISTING `errorStoreRead`/`errorStoreReadAction` pair in its OWN arm — never the derivation pair; `ERR_STORE_READ_FAILED` also never user-visible.
  - **C02-3** shared hold rule: a failure arriving while a previous result is held stays display-only (no Quiet Error swap, no blank); a Quiet Error renders only when no result is held; recovery is exactly one user-initiated action (no auto-retry).

**Frozen-copy pins** — `apps/mobile/src/strings/content.test.ts` (EXTEND; mobile Node lane):

- **CPIN-1** the seven new cells pinned verbatim (both context lines, sharpening line, Observations label, near-empty statement, counts template, near-empty CTA) plus any headline-template cells added for the bounded headline gap (same freeze discipline).
- **CPIN-2** the near-empty CTA is a DISTINCT key from `logActionLabel` with byte-identical wording (catalogEmptyLogCta precedent); the four error cells are consumed, never re-added/reworded.

**Static gate lane:**

- **GATE-1** copy gate (AC1 And): NEW `scripts/gates/check-palate-copy-thresholds.sh` + `scripts/gates/lib/check-palate-copy-thresholds.mjs` — `--selftest` closed cases, planted-violation arm exiting non-zero with named `VIOLATION:`, non-vacuous counters; auto-picked by the integration wrapper's `check-*.sh` glob and `scripts/check-all.sh`; NO workflow registration.
- **GATE-2** externalization regression: `scripts/gates/check-externalized-strings.sh` stays green UNMODIFIED — every new rendered word is an externalized `en.ts` cell and shared components stay copy-free (E5-REG-001). The threshold rule is NOT folded into this gate (mechanics decision below).

**Regression pins (obligations, not new families):** RG-1 the 5.1 render recompute/derivation-spy/container suites pass through the render wrapper untouched; RG-2 the locked 5.1 domain output-shape suite passes through `scripts/dev/test-unit.sh --filter=domain` (E5-R07; zero domain edits); RG-3 the `palate-read.ts` Node regression stays green (read seam unchanged); RG-4 `check-palate-derivation-performance.sh` stays green and untouched via `scripts/dev/test-integration.sh` (epic contract 6).

Planned executable-case count: **21** (U01 ×5, U02 ×3, C01 ×6, C02 ×3, CPIN ×2, GATE ×2) across the 4 epic strategy families.

## Copy-gate mechanics decision (pick ONE — decided: dedicated palate gate)

**Decision: a DEDICATED gate (`check-palate-copy-thresholds.sh` + lib), not an extension of `check-externalized-strings.sh`** — this is story Task 5's pinned shape and the brief confirms it. Rationale: the externalized-strings gate owns a permanent repo-wide externalization contract (every rendered word externalized; shared components copy-free); the 3-never/10-whitelist rule is a palate-scoped threshold policy with its own whitelist and selftest semantics — folding it into the shared gate would couple a story-scoped whitelist into a repo-wide gate and force global exceptions for any pre-existing digit-3 outside palate copy.

Contract:

- **Scope:** production app sources + `packages/ui-native/src`; never test files (story Task 5).
- **Semantics:** Unicode digit-token semantics per the `check-externalized-strings.mjs` mechanics — the judged unit is the whole digit token, not the digit character: a `10` inside `100`/`110` is the token `100`/`110` (neither false-RED nor whitelisted); a `3` inside `13`/`30`/`353` is not token `3`.
- **Rules:** token `3` must NEVER appear in user-facing copy; token `10` is allowed ONLY in the whitelisted threshold cell — the sharpening line "The picture sharpens as you log — around 10 pours it gets genuinely interesting." is the sole sanctioned threshold copy; the whitelist names the actual `en.ts` key the dev chooses (final key naming is the dev agent's under the typed accessor contract), and the gate fails closed if the whitelisted key does not exist.
- **Red arms:** `--selftest` closed cases plus planted violations (a literal `3` in user-facing copy; a `10` outside the whitelist) each RED with a named `VIOLATION:`; non-vacuous counters required; a vacuous or zero-scan run can never pass.

## Risks and boundaries (review-wave activation)

Epic 5 scale (1–3), score = P×I. Story 5.2 maps to E5-R01 (score 9 — dishonest derivation; mitigated upstream by 5.1 and re-pinned here by U01-5/RG-2), E5-R07 (shape drift; RG-2 + U01-5), E5-R10 (threshold policy or framing copy leaking into engine/page; U02-3 + GATE-1/CPIN). Standard review-wave tags:

- **accessibility — ACTIVATED.** The story adds new user-facing copy (seven cells + headline templates) and accessible naming for the new controls: RNTL role/label assertions in the render lane — CTA accessible name "Log a pour", the Quiet Error recovery action per the merged-element house rule, context/Observations lines readable as text (epic NFR table: RNTL role/label/state checks at component level; NFR-12 word-form truthful semantics). Consequence class = **required accessibility**; native AT traversal and native spoken output remain pending/no-claim.
- **shared-api — NOT activated.** The engine is consumed unchanged (epic contracts 1/7): additive consumption of the locked shape, no fork/mirror/re-derivation; `packages/ui-native` untouched (CtaButton/QuietError consumed UNMODIFIED; the claim row is 5.3's page-local build). **Required regression pin:** the locked 5.1 domain suite must pass untouched through `scripts/dev/test-unit.sh --filter=domain` (RG-2) — this pin is mandatory even with the tag inactive.
- **migration-data — NOT activated:** no schema/migration/index change, no store write, the `palate-read.ts` seam is unchanged.
- **security-privacy — NOT activated:** no network/telemetry/credential/dependency path enters palate code; local-only promise unchanged (E5-R09 static gates).
- **external-integration — NOT activated:** no service, API, or out-of-app integration exists (`tea_pact_mcp: none`).
- **infrastructure — NOT activated:** no workflow definition is created or restored (owner-approved Actions pause); the new gate rides the existing local wrapper globs.

Any later activation amends this brief and invalidates dependent ATDD/review receipts.

### Boundary cases (each owned by a planned case)

1. State off-by-one (3 vs 4, 9 vs 10) — U02-1.
2. Per-subsection cross-muting (below floor silences a compliant subsection) — U01-2/C01-5.
3. Failure-arm masking at the single catch (palate.tsx L74 funnels read and derive failures) — C02-1…C02-3.
4. False Zero/Near-empty before first read commit — C01-6.
5. Copy-gate false positives/negatives (digits inside larger numbers; unrelated copy) — GATE-1 token semantics + planted arms.
6. Observations degrading into an adjective without a count (5.3 adjacency) — C01-5 + the 5.3 fence.
7. State swap mid-recompute or decision reset on focus return — C01-6 + preserved 5.1 recompute pins (RG-1).

## Specialist obligations and exclusions

- **Fenced out (5.3/5.4/5.5):** evidence fractions and `{k} of {n}`/answered templates, the no-adjective-without-count rendering gate, the page-local claim row (5.3); claim-to-catalog navigation and filtered-catalog composition (5.4); milestone suggestion, meta-flag persistence, zero-nag gate (5.5).
- **Evidence-boundary exclusions:** native assistive-technology traversal, native spoken output, and representative-ARM evidence stay **pending/no-claim** and are never derived from component or gate output; no browser/device matrix and no native/device lane in this story (readiness `evidenceCost`); no database/store evidence (no schema/migration change).
- **Untouchable machinery:** Story 4.1 retained receipts (`catalog-performance-story-4-1.json`) and all `RQ-4.1` machinery stay untouched and unconsumed; catalog contracts stay governed by `test-design-epic-4.md`.
- **Budget-gate inheritance (epic contract 6):** `scripts/gates/check-palate-derivation-performance.sh` MUST stay green and untouched — re-run through `scripts/dev/test-integration.sh` as a regression pin, never re-pinned by this story's plan.
- **No new dependencies, no `packages/ui-native` change, no workflow files**; `scripts/dev/test-e2e.sh smoke` only as regression sanity after the page-body change (no acceptance claim rests on it).

## Test levels

- **L1 — Node unit (decision module + content pins):** `apps/mobile/src/data/palate-states.test.ts` + `strings/content.test.ts`, plain-Node, store-free/copy-free/policy-free where the module is concerned. Lane: `scripts/dev/test-unit.sh --filter=mobile`. No rendered, DB, OS, or native claim.
- **L2 — Jest/RNTL component (state matrix):** `apps/mobile/app/(tabs)/palate.render.test.tsx` extension with injected reads/focus/deferred promises. Props/events/semantics/structure only — not real SQLite, native scrolling, or spoken output.
- **L3 — Static gates:** the new copy gate + existing externalized-strings gate via `scripts/dev/test-integration.sh` and `scripts/check-all.sh`.
- **Explicit exclusions:** NO native/device/frame lane, NO Maestro, NO Playwright/Pact, NO store/DB suites (none added), NO `packages/ui-native` change, NO domain logic suites beyond the regression pin.

## ATDD handoff (step 5 red-phase scope)

The interleave contract is binding: floor-enforcement, per-subsection independence, copy-gate, and all five state tests exist and are **observed FAILING through the truncated wrappers before implementation** (story Task 1; strategy P0 row 5.2-COMP-001 + P1 rows). A committed RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe); committed-but-never-executed is never carried as proven. REDs must be behavioral — import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as RED.

Red scaffolds (suite files + families):

1. `apps/mobile/src/data/palate-states.test.ts` (NEW) — `scripts/dev/test-unit.sh --filter=mobile` — families: floor-enforcement (U01-1), per-subsection independence (U01-2), observations-any-count (U01-3), full-view boundary (U01-4), engine-output-unmodified (U01-5), state boundaries (U02-1), failure mapping (U02-2), decision purity (U02-3). RED reason: `palate-states.ts` does not exist.
2. `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1 pins preserved) — `scripts/dev/test-unit.sh --render --filter=mobile` — families: five-state matrix (C01-1…C01-6) + failure arm (C02-1…C02-3). RED reason: the current body renders no framing copy, no state arms, and no error surfaces.
3. `apps/mobile/src/strings/content.test.ts` (EXTEND) — mobile Node lane — CPIN-1/CPIN-2. RED reason: the new cells do not exist yet.
4. `scripts/gates/check-palate-copy-thresholds.sh` + `scripts/gates/lib/check-palate-copy-thresholds.mjs` (NEW) — `scripts/dev/test-integration.sh` (auto-glob) — GATE-1 red arm: planted `3` and planted un-whitelisted `10` each RED with named `VIOLATION:` until the gate exists and enforces the rules; `--selftest` closed cases; a small `scripts/tests/` addition ONLY if the planted arm is exercised via a wrapper test rather than a `--selftest` flag (story Project Structure Notes).

Recommended red order: 1 → 3 → 2 → 4. The first receipt records exact HEAD, wrapper, environment identity, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the epic strategy contracts, the frozen copy cells, and hand-authored expected tables — never solely production helpers. Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-5-2-locked-thresholds-five-data-driven-states.md` (checklist + executed RED receipt) plus the suite files above. Post-implementation loop (story Task 7): `scripts/dev/test-unit.sh --filter=mobile`, `--render --filter=mobile`, `--filter=domain` (5.1 regression only), `scripts/dev/test-integration.sh` (auto-picks the NEW copy gate AND the untouched perf gate), then `scripts/dev/test-e2e.sh smoke` as regression sanity only — positive authoritative counts required on every lane; skipped, zero-work, missing-prerequisite, and partial runs are never green.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `ea9e0fbc…` at HEAD `5d16287`; AC1 (3 Then clauses + 2 And) + AC2 preserved verbatim above |
| Epic strategy available and unmodified | pass | sha-pinned `82de176f…`; `sourceHead 1383a289…` matches its frontmatter; byte-identical to the 5.1 brief's binding |
| Requirements testable and unambiguous | pass | AC clause map 7/7; the read-failure error-cell decision is already pinned in the story file (no open ambiguity remains) |
| Existing test coverage analyzed | pass | 5.1 render suite (258 lines: recompute/spy/container pins), domain output-shape suite, palate-read regression, gate-shape precedents |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | NFR-9/NFR-12 are covered by C02/GATE + accessibility render assertions; no numeric gate invented; no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | E5-R01/R07/R10 mapped with per-risk planned tests; epic scale reused, no re-scoring |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | E5-R01 score 9 re-pin obligations (U01-5/RG-2) before 5.2 merge; per epic exit gates |
| Residual risk documented | pass | native AT/spoken output/ARM pending/no-claim; component-lane honesty boundary stated |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 21 planned executable cases over 4 strategy families; L1/L2/L3 split; presentation vs decision vs copy-gate separated |
| State-transition coverage | pass | no state-transition table required (determination section); persistence-arm evaluated and not required |
| Data prerequisites and tooling documented | pass | 5.1 engine output fixtures + injected render harness; project wrapper lanes only |
| Execution order defined | pass | red order 1→3→2→4; post-implementation loop listed |
| Deliverables complete at the correct location | pass | this file; mechanics decision + risk activation + handoff + exclusions included |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 5.2-{U01-1…5,U02-1…3,C01-1…6,C02-1…3,CPIN-1…2,GATE-1…2,RG-1…4}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; hash verified this run; story-scoped run_key used |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | exclusions + hold-rule boundaries; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX Palate derivation contract 5.2 clauses (states, copy gate, decision-module ownership) are an implementation-time obligation (story Task 7), not of this planning artifact. The Epic 5 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
