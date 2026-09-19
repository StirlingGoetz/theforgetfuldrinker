---
mode: story-delta
runScope: story-delta
story: 5.4
storyKey: 5-4-claim-to-catalog-navigation
runKey: story-5-4-claim-to-catalog-navigation
status: design-complete
workflowStatus: completed
sourceHead: b7f3fa48d90335c1c07739e8fd8794575fd97e91
storySpec: _bmad-output/implementation-artifacts/5-4-claim-to-catalog-navigation.md
storySpecSha256: 56d56004eb0a16094548ce8a671880a4d7e47db0511d5a4d1d9bb2d9e6f596c4
epicStrategy: _bmad-output/test-artifacts/test-design-epic-5.md
epicStrategySourceHead: 1383a28958c6bcdb1a0b50fe4532f6d4636c0b91
epicStrategySha256: 82de176f27d033050c76c1168ae8c4d4dacda7cc7771487375b69a13e4782b47
specialistTags: [accessibility]
acceptanceTestCount: 3
acceptanceInventory: [5.4-COMP-001, 5.4-COMP-002, 5.4-COMP-003]
---
# Story 5.4 Test Brief — Claim-to-Catalog Navigation

Inputs are the Story 5.4 specification (`Status: ready-for-dev`, frozen at worktree HEAD `b7f3fa4`, sha256-pinned above) and the Epic 5 strategy bound by the hashes above (its frontmatter `sourceHead 1383a289…`; byte-identical to the hash the 5.1/5.2/5.3 briefs bound — the strategy is unchanged since 5.1). This delta elaborates the strategy's `5.4-COMP-001` (L117), `5.4-COMP-002` (L133), `5.4-COMP-003` (L134), `5.4-E2E-001` (L150 — noted as the close orchestrator's smoke arm, pending in this phase), and E5-JOURNEY-001's claim-tap hop (L141), plus the Cross-Story Coverage Contracts 1–8, without weakening any of them. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict. `test-design-epic-5.md`, its progress checkpoint (`test-design-progress-epic-5.md`), and all sibling test-design artifacts remain byte-for-byte untouched (hash verified this run).

Story 5.4 owns only claim-to-catalog navigation over the preserved 5.2/5.3 palate body and the untouched 4.x catalog: tap affordances on every `claimAllowed` family claim row AND the rendered headline claim (same composition), a NEW pure consume-once process-local intent module (`apps/mobile/src/data/catalog-claim-intent.ts`), ONE catalog consumption point at landing into the EXISTING page-local `searchText`/`verdictFilter` state through the SAME `truncateCatalogQuery` path user typing rides, the scroll-offset ref zeroed at landing, and the seeded-corpus exactness contract with its explicitly recorded general-corpus limitation. `catalog-search.ts`, `catalog-read.ts`, `palate-read.ts`, `palate-evidence.ts`, `palate-states.ts`, `packages/domain`, and `packages/ui-native` stay untouched. The milestone suggestion (5.5) is fenced in the exclusions section. `5.4-E2E-001` app-surface smoke belongs to the close orchestrator's full gate — planned here as pending, never executed by this phase.

## Singleton / persistence-arm determination (explicit)

**No boot-scoped singleton persistence is touched; a same-runtime cross-mount persistence arm is NOT required (`singletonArmRequired: no`).** Determination and evidence: the new intent cell is a pure PROCESS-LOCAL transient delivery envelope — written once by a tap, consumed once at catalog landing, empty after take, no post-landing authority, dies with the process — so FR-16's relaunch-starts-empty rule holds by construction (module-accessor precedent: `runtime-access.ts`); it is not filter state, not a draft, not a store row, and not boot-scoped. No schema/migration change exists (story Project Structure Notes); no storage, route param, or serializer participates; `DraftRuntime`/`StoreRuntime` write paths are untouched (the draft singleton is the capture flow's row and gains no consumer here); the catalog's page-local query/filter/offset state keeps its 4.4 session-scoped memory semantics unchanged; the story file records **no state-transition table required** (no durability/concurrency work; `concurrency=false` at readiness). Lifetime evidence remains the preserved catalog 4.4 continuity suites and the 5.1 recompute-per-open freeze suites, extended never rewritten through the wrappers. Caveat: if implementation introduces ANY persistence (storage write, route param, serializer, DB/meta row, or module state that survives process death), this determination lapses and the state-transition table becomes a blocking prerequisite.

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **Given** a rendered claim with an evidence set
- **When** the claim is tapped
- **Then** the catalog opens filtered to exactly the claim's evidence set, with the filter state expressed only as visible search text + verdict chip (no hidden structured state — contract test), and rows open Entry Detail normally with query-state continuity per FR-16
- **And** intensity leaning rows are not tappable (negative test)

**Out of scope:** milestone suggestion (5.5).

Pinned decisions carried into the mapping (binding design ruling — consumed, not re-derived): the ruling is consumed **verbatim** — consume-once `catalog-claim-intent.ts` envelope; `query := family label`; **the chip stays All** (the evidence set is the n supporting rows — the leaning's basis; chip=Loved would filter to the k subset and hide part of the cited evidence; the alternative reading was considered and rejected); the evidence set = the family's SUPPORTING set (the fraction's denominator — the landed screen must let the user verify k-of-n, which the k-subset alone cannot); the headline is tappable with the same composition (`headlineAllowed` IS `leaningSubsection.claimAllowed`); intensity rows and below-floor labels are non-tappable; `catalog-search.ts` and all read seams are untouched; candidate (a) (widening `catalog-search.ts`'s searchable facts with family labels) and router params are REJECTED as transports. Parent disposition (encoded verbatim): **the orchestrator accepts the decision in full** — "consume-once catalog-claim-intent.ts envelope, query := family label, chip stays All, evidence set = the family's supporting set (the fraction's denominator; the landed screen must let the user verify k-of-n, which the k-subset alone cannot), headline tappable with the same composition, intensity rows and below-floor labels non-tappable, catalog-search.ts and all read seams untouched, accessibility activates / shared-api does not. The seeded-corpus equality contract test plus the recorded general-corpus limitation is the lawful reading of 'exactly'; the story file must encode this ruling verbatim so review judges the ruling, not a silent weakening."

## Acceptance criteria to planned tests

AC-clause coverage is 3/3 (100%): AC1 Then decomposes into two clauses (landing filtered to exactly the evidence set with visible-state-only filter state; rows open Entry Detail normally with FR-16 query-state continuity), AC1 And is the non-tappable negative. Each clause maps to an epic-named family; the inventory decomposes each family into falsifiable executable cases. Wrapper lanes: Jest/RNTL render via `scripts/dev/test-unit.sh --render --filter=mobile` (the dominant lane — filter composition, visible-state-only contract, non-links, journey; strategy L164 names the visible-state-only contract test the keystone), plain-Node unit via `scripts/dev/test-unit.sh --filter=mobile` (the pure intent module's set/take semantics — the one place a pure module is testable in isolation), static gates via `scripts/dev/test-integration.sh` (auto-glob), plus the domain regression lane `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` (5.1–5.3 regression only — zero domain edits). `scripts/dev/test-e2e.sh smoke` is the close orchestrator's `5.4-E2E-001` arm — planned, pending, not run in this phase.

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC1 Then (a) — the catalog opens filtered to exactly the claim's evidence set, with the filter state expressed only as visible search text + verdict chip (no hidden structured state — contract test) | 5.4-UNIT-001 (U01-1…U01-5) + 5.4-COMP-001 (C01-1…C01-5) + E5-JOURNEY-001 hop (J01-1) | mobile Node wrapper + mobile render wrapper | A tap writes `{queryText: familyLabel, verdict: null}` composed from the tapped row's HELD subsection label verbatim (never a mid-recompute re-derivation) and pushes `/(tabs)/catalog` with NO params; landing consumes the intent ONCE into the EXISTING `searchText`/`verdictFilter` state through the SAME `truncateCatalogQuery` path user typing rides; the intent cell is empty after take and has NO post-landing authority; the chip stays All; the landed screen must let the user verify k-of-n (the evidence set is the supporting set, never the Loved k-subset). |
| AC1 Then (b) — rows open Entry Detail normally with query-state continuity per FR-16 | 5.4-COMP-002 (C02-1, C02-2) + E5-JOURNEY-001 hop (J01-2) | mobile render wrapper | Rows open through the existing ID-only doorway with NO new pathway; the landed query/filter/scroll state survives the drill-in round trip per the preserved 4.4 pins; a relaunch/fresh process starts empty by construction. |
| AC1 And — intensity leaning rows are not tappable (negative test) | 5.4-COMP-003 (C03-1, C03-2, C03-3) | mobile render wrapper | Intensity answered-count rows carry NO pressable/handler, NO router push, and NO fabricated filter axis; below-floor demoted family labels and all other body content stay non-tappable; 5.3's "no tap handlers, no router pushes" pins are re-pinned ONLY with explicit 5.4 reasons (4.7→4.8 sanctioned re-pin precedent), never silently edited. |

## Planned test inventory (executable cases)

**L1 — Node unit, consume-once intent module** — NEW `apps/mobile/src/data/catalog-claim-intent.ts` + co-located `apps/mobile/src/data/catalog-claim-intent.atdd.test.ts`, lane `scripts/dev/test-unit.sh --filter=mobile`:

- **5.4-UNIT-001 — set/take semantics of the transient delivery envelope** (strategy L117; E5-R01/R08):
  - **U01-1** consume-once: `setClaimIntent({queryText, verdict: null})` then `takeClaimIntent()` returns the payload once; the take clears atomically.
  - **U01-2** empty after take / no post-landing authority: a second `takeClaimIntent()` sees nothing; the consumer cannot re-read a consumed intent (the contract test's data-layer half).
  - **U01-3** fail-closed validation: malformed payloads (non-object payload, non-string/blank `queryText`, missing or non-`null` `verdict`) raise `TypeError` — nothing is stored from a rejected write.
  - **U01-4** no persistence surface: the module imports nothing (no storage, no route/serializer machinery); a fresh module instance starts empty — process-local by construction, so FR-16 relaunch-starts-empty holds without a test-time reset ceremony.
  - **U01-5** last-write-wins: a second `setClaimIntent` before any take replaces the first (a single cell, not a queue — newest explicit action wins).

**L2 — Jest/RNTL render, tap affordances over the preserved 5.2/5.3 body + one catalog consumption point** — `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND) and `apps/mobile/app/(tabs)/catalog.render.test.tsx` (EXTEND; the 4.3/4.4 pins are preserved, never rewritten), lane `scripts/dev/test-unit.sh --render --filter=mobile`:

- **5.4-COMP-001 — evidence-set filtering + visible-state-only contract** (strategy L117 — the keystone; E5-R01):
  - **C01-1** claim-row tap composition: tapping a `claimAllowed` family claim row pushes `/(tabs)/catalog` with NO params; the catalog's search field shows the tapped row's family label and the chip row shows All; the composed query is the tapped row's HELD subsection label verbatim — never a re-derived value mid-recompute (fire the tap while the previous result renders display-only during async recompute).
  - **C01-2** THE VISIBLE-STATE-ONLY CONTRACT (keystone): after landing, the catalog's filter state must be EXACTLY what typing the family label into the search field and leaving the chip on All would produce — provable by the parity probe (the typed-input path and the claim-tap landing yield the identical visible controls and identical filtered set). NO hidden structured state: no route param, no storage, no serializer, no context; the intent cell has NO post-landing authority — mutating it after landing changes nothing (authority probe fails closed); clearing the field via the ✕ and toggling the chip behave exactly as they do for typed input; an FR-16 drill-in round trip preserves the landed state (tab screen stays mounted, 4.4 page-local memory); a relaunch/fresh mount starts empty query, `null` filter, scroll top by construction.
  - **C01-3** SEEDED-CORPUS EQUALITY + recorded limitation: on a seeded corpus whose label geography cooperates (every supporting entry carries at least one tag label containing the family label; no non-evidence fact contains it), the landed set equals the claim's evidence set EXACTLY — the family's supporting set under the SAME caller-injected `familyForTag` the derivation consumed (membership set; retired/unknown tags contribute nothing; n = the subsection's observations from the locked 5.1 derivation, never re-derived; k = the Loved subset remains visible as the fraction). The general-corpus limitation is carried as an explicitly recorded DOCUMENTED DEVIATION, never silently relabeled as exact: a single-substring needle cannot express family membership — Fruit-class families (tags like Citrus, Apple & Pear) are missed by the family-label query, and confusable name/notes text over-matches; FR-14/FR-15's machinery "carries the state" and the strategy rules out catalog source changes, so the weaker-but-honest reading is the only lawful one and stays parent-dispositioned at acceptance.
  - **C01-4** headline claim: the rendered headline claim is tappable with the SAME composition (its evidence set equals the leaning family's — `headlineAllowed` IS `leaningSubsection.claimAllowed`); a headline rendered while its leaning subsection is NOT `claimAllowed` stays non-tappable (an affordance there would invent a claim).
  - **C01-5** landing sequencing: consumption rides `truncateCatalogQuery` EXACTLY (no second truncation path); the captured scroll-offset ref is zeroed at landing (newest-explicit-action wins, tab-top-scroll precedent — the filtered list never renders at a stale offset); the 4.x focus re-read commits after consumption WITHOUT overwriting the fresh landing (the 4.4 restore-on-return-focus discipline holds — sequencing pinned in the contract arm).
- **5.4-COMP-002 — row doorway + FR-16 continuity over the landed state** (strategy L133; E5-R08):
  - **C02-1** rows open Entry Detail normally from the filtered catalog through the existing ID-only doorway — no new navigation pathway, no params added.
  - **C02-2** FR-16 continuity round trip: back from Entry Detail restores the landed query/filter/scroll state exactly as the 4.4 pins require (restoration fires only on return focus, after the stale-suppressed re-read commits); a fresh process starts empty (relaunch arm rides C01-2's by-construction emptiness — no duplicate mechanism).
- **5.4-COMP-003 — honest non-links (negative)** (strategy L134; E5-R10):
  - **C03-1** intensity answered-count rows carry NO pressable/handler and NO router push, and NO filter axis is fabricated for them (a planted pressability probe on an intensity row REDs the negative at scaffold and stays green only while nothing is tappable).
  - **C03-2** below-floor demoted family labels are NOT tappable (they are not claims — the interpretive claim is withheld below the floor), and all other body content (context lines, Observations rows, tallies chrome) exposes no tap affordance.
  - **C03-3** SANCTIONED RE-PIN (explicit 5.4 reasons, 4.7→4.8 precedent): 5.3's "no tap handlers, no router pushes" render pins (C01-2) are re-pinned — claim rows and the headline NOW carry the affordance while intensity rows/below-floor labels/other body content keep the prohibition byte-intact.
- **E5-JOURNEY-001 — claim-tap hop of the composed journey** (strategy L141; E5-R01/R05; composed, not duplicate coverage — J01 composes the C01/C02/C03 arms into one end-to-end chain):
  - **J01-1** composed hop: seeded pours → Palate (state transition across count boundaries rides the preserved 5.2 suites) → claim tap → filtered catalog, with derivation honesty asserted at the hop (the landed set matches the C01-3 seeded-corpus equality contract on the same seeded corpus).
  - **J01-2** composed round trip: filtered catalog → Entry Detail → back, with the landed state preserved (composes C02-1/C02-2).

**Frozen-copy pins — `apps/mobile/src/strings/content.test.ts` (EXTEND; mobile Node lane), CONDITIONAL:**

- **CPIN-1** ONLY IF an SR hint cell is locked at implementation (accessibility risk tag; flagged for create/impl — Task 6): the new cell is an additive externalized `en.ts` key pinned byte-frozen after the 5.3 palate block; placeholders only — NO digit tokens in static copy; the visible claim text is never duplicated as a second hard-coded cell.
- **CPIN-2** consumed cells (`palateFamilyFractionTemplate`, `palateIntensityAnsweredTemplate`, the nine 5.2 palate cells, `catalogSearch*` cells, the frozen error pairs) never re-added or reworded; the 5.2/5.3 frozen copy stays byte-unchanged.

**Static gate lane** — `scripts/dev/test-integration.sh` (auto-glob), regression-only obligations:

- **GATE-1** `scripts/gates/check-externalized-strings.sh` stays GREEN: every new rendered word (and any locked SR hint cell) is an externalized `en.ts` cell (E5-REG-001).
- **GATE-2** `scripts/gates/check-palate-copy-thresholds.sh` stays GREEN and UNTOUCHED (epic contract 7 — the digit-token rule rides this gate).
- **GATE-3** `scripts/gates/check-palate-derivation-performance.sh` stays GREEN and UNTOUCHED (epic contract 6; `RQ-4.1` machinery untouched).

**Regression pins (obligations, not new families):** RG-1 the catalog 4.3/4.4 search/filter/states/continuity suites rerun green through both unit lanes when 5.4 lands (epic Interworking row; no catalog source change implied — the absence is PROVEN by the green rerun plus the zero-edit fence, not assumed); RG-2 the 5.2/5.3 freeze suites hold through the wrappers with ONLY the sanctioned explicit-5.4 re-pins (C03-3); RG-3 the locked 5.1 domain suites pass untouched through the domain lane (epic contracts 1–3; zero `packages/domain` edits); RG-4 `catalog-read.ts`, `palate-read.ts`, `palate-evidence.ts`, `palate-states.ts` stay byte-identical (read-seam fences hold; the shared Catalog SELECT gains nothing).

Planned executable-case count: **22** (U01 ×5, C01 ×5, C02 ×2, C03 ×3, J01 ×2, GATE ×3) across the 3 acceptance families, the journey hop, and the gates — plus CPIN ×1–2 only when an SR hint cell is locked at implementation.

## Pinned decisions consumed (not re-derived)

1. The intent cell is a transient delivery envelope, NOT filter state: written once by a tap, consumed once at landing, empty after take, no post-landing authority, survives no relaunch; the hidden-state prohibition targets the FILTER STATE (the ongoing determinant of the list) — the cell carries nothing the visible controls do not display.
2. `query := family label` (the subsection's `family` word the claim row already renders — engine-verbatim from `palate-states.ts`); `verdict` is always `null` — the chip stays All because the evidence set is the n supporting rows.
3. Evidence set = the family's SUPPORTING set under the SAME caller-injected `familyForTag` the derivation consumed; the landed screen must let the user verify k-of-n; filtering to the k-subset alone would hide part of the cited evidence (rejected reading).
4. Tappable: every `claimAllowed` family claim row AND the rendered headline (same composition). NOT tappable: intensity answered-count rows (no filter axis fabricated), below-floor demoted family labels, all other body content. Type/origin leaning rows have no shipped referent (the engine leans on flavor families only) — nothing to wire.
5. One consumption point in `catalog.tsx` at landing into the EXISTING page-local state through the SAME `truncateCatalogQuery` path; scroll-offset ref zeroed; no new filter pathway, no params; sequencing with the 4.x focus re-read pinned.
6. Merged-element house rule at the tap seam: the host control is the only accessible element carrying the frozen claim text; the SR role/hint decision is locked AT IMPLEMENTATION — if a hint cell is needed it must be an externalized `en.ts` key (flagged for create/impl; no digit tokens; frozen cells byte-unchanged).
7. `catalog-search.ts` is FROZEN and untouched; candidate (a) and router params are rejected transports (see the ruling quote above).

## Risks and boundaries (review-wave activation)

Epic 5 scale (1–3), score = P×I. Story 5.4 maps to E5-R01 (derivation dishonesty resurfacing as a dishonest hop — the landed set must be the supporting set with k-of-n verifiable, and the limitation never relabeled as exact: C01-3 + U01 contract), E5-R08 (preserved chrome/continuity regression across the two touched pages — C02-2 + RG-1/RG-2 + E5-REG-001), E5-R05 (recompute discipline drift interacting with the new tap seam — C01-1's held-label composition + the preserved 5.1 recompute suites), E5-R10 (invented copy, fabricated filter axes, or policy leaking — C03-1/C03-2 + CPIN + GATE-1/GATE-2). Epic scores are reused — no re-scoring. Standard review-wave tags:

- **accessibility — ACTIVATED.** Tap affordances land over previously header-role/interpretive text; the merged-element house rule applies at the tap seam (host control is the only accessible element carrying the frozen claim text); the SR role/hint decision is locked at implementation and any hint cell is an externalized `en.ts` key flagged for create/impl (C01-1/C01-4 role-label render checks; CPIN). Consequence class = **required accessibility**; native AT traversal and native spoken output remain pending/no-claim.
- **shared-api — NOT activated.** `catalog-search.ts` is frozen and untouched; the ruling rejected candidate (a); that absence is PROVEN by RG-1's green rerun plus the zero-edit fence, not assumed. It would activate ONLY if the orchestrator overrides toward option (a).
- **migration-data — NOT activated:** no schema/migration/index change, no store write, no storage surface anywhere in the story (U01-4 proves the module is storage-free; the singleton determination above).
- **security-privacy — NOT activated:** no network/telemetry/credential/dependency path enters the story (E5-R09 static gates).
- **external-integration — NOT activated:** no service, API, or out-of-app integration exists (`tea_pact_mcp: none`).
- **infrastructure — NOT activated:** no workflow definition is created or restored (owner-approved Actions pause); the existing gate globs cover this story.

Any later activation amends this brief and invalidates dependent ATDD/review receipts.

### Boundary cases (each owned by a planned case)

1. Hidden structured state creeping in (intent cell consulted after landing; route param/storage/serializer introduced) — C01-2/U01-2/U01-4.
2. Landing without visible state materializing, or set through a different path than typing (`truncateCatalogQuery` bypass) — C01-2/C01-5.
3. Stale scroll: the consumed landing renders the filtered list at the previously captured offset — C01-5.
4. Focus re-read racing the handoff or overwriting the fresh landing — C01-5.
5. Non-tappable regression (intensity rows or below-floor labels becoming pressable) — C03-1/C03-2.
6. Headline rendered tappable without `claimAllowed` (invents a claim) — C01-4.
7. FR-16 relaunch regression (intent surviving process death via storage/params) — C01-2/U01-4.
8. Stale tap composing from a mid-recompute re-derived value — C01-1.
9. Exactness silently relabeled (limitation dropped or softened at review/acceptance) — C01-3.
10. 5.3 freeze-suite breakage (no-tap/no-push pins silently edited instead of re-pinned) — C03-3/RG-2.

## Specialist obligations and exclusions

- **Fenced out (5.5):** the milestone suggestion and the zero-nag gate — no milestone test, copy, or machinery enters this story.
- **Frozen-surface exclusions:** NO change to `catalog-search.ts` (frozen matcher), `catalog-read.ts`, `palate-read.ts`, `palate-evidence.ts`, `palate-states.ts`, `packages/domain`, `packages/ui-native`; no new filter pathway, no SQL predicates, no re-query per keystroke; the shared Catalog SELECT and all `RQ-4.1` machinery stay untouched.
- **Evidence-boundary exclusions:** NO native/device/frame lane (Epic 5 authorizes none); component simulations never establish native claims; native assistive-technology traversal and native spoken output stay **pending/no-claim**; representative-ARM obligations stay pending/no-claim; no browser/device matrix.
- **Lifecycle exclusions:** `5.4-E2E-001` (`scripts/dev/test-e2e.sh smoke` — Project 015 verification and C1 cold-start) is the close orchestrator's arm, planned pending — no smoke execution and no acceptance claim arise from this phase.
- **Copy rules:** NO digit tokens in any user-facing copy proposal; any new SR hint cell must be an externalized string-table key — flagged for create/impl (Task 6 conditional), never inline copy.
- **Untouchable machinery:** Story 4.1 retained receipts (`catalog-performance-story-4-1.json`) stay untouched and unconsumed; catalog contracts stay governed by `test-design-epic-4.md`; both palate gates stay green and untouched (GATE-2/GATE-3); no new dependencies; no workflow files.

## Test levels

- **L1 — Node unit (intent module set/take + content pins):** `catalog-claim-intent.atdd.test.ts` (+ conditional `content.test.ts` extension); plain-Node, store-free/copy-free, fresh-module-instance isolation. Lane: `scripts/dev/test-unit.sh --filter=mobile`. No rendered, DB, OS, or native claim.
- **L2 — Jest/RNTL component (affordances, contract, non-links, journey):** `palate.render.test.tsx` + `catalog.render.test.tsx` extensions with the existing injected reads/focus/derivation-spy and catalog harnesses. Props/events/semantics/structure only — not real SQLite, native scrolling, or spoken output.
- **L3 — Static gates:** externalized-strings + the two palate gates via `scripts/dev/test-integration.sh` and `scripts/check-all.sh`.
- **Explicit exclusions:** NO native/device/frame lane, NO Maestro, NO Playwright/Pact, NO store/DB suites, NO `packages/ui-native` change, NO domain logic suites beyond the regression pin, NO smoke execution in this phase.

## ATDD handoff (step 5 red-phase scope)

The interleave contract is binding (story Task 1): the red families — **evidence-set filtering, visible-state-only, non-tappable-row** — are committed and **observed FAILING through the truncated wrappers before implementation**. A committed RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe); committed-but-never-executed is never carried as proven. REDs must be behavioral — import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as RED.

Red scaffolds (suite files + families), execution order:

1. `apps/mobile/src/data/catalog-claim-intent.atdd.test.ts` (NEW) — `scripts/dev/test-unit.sh --filter=mobile` — families: consume-once set/take (U01-1), empty-after-take authority (U01-2), fail-closed validation (U01-3), no-persistence/fresh-instance (U01-4), last-write-wins (U01-5). RED reason: the intent module does not exist.
2. `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1/5.2/5.3 pins preserved) — `scripts/dev/test-unit.sh --render --filter=mobile` — families: claim-row and headline tap affordances with held-label composition (C01-1/C01-4), non-tappable negatives (C03-1/C03-2), the sanctioned re-pin arm (C03-3). RED reason: no affordance exists — the tap arms fail as designed while the negatives pass against the current display-only body (their planted probes still prove the probes work).
3. `apps/mobile/app/(tabs)/catalog.render.test.tsx` (EXTEND; 4.3/4.4 pins preserved) — same lane — families: landing composition + the visible-state-only contract including the post-landing authority probe and relaunch arm (C01-2), seeded-corpus equality + recorded deviation (C01-3), landing sequencing (C01-5), doorway + FR-16 continuity (C02-1/C02-2). RED reason: no consumption point exists — landing assertions fail.
4. `apps/mobile/app/(tabs)/palate.render.test.tsx` (same extension) — E5-JOURNEY-001 composed hop arms (J01-1/J01-2). RED reason: the hop cannot complete before the affordance and consumption point exist.
5. `apps/mobile/src/strings/content.test.ts` (EXTEND, conditional) — CPIN-1/CPIN-2 ONLY when an SR hint cell is locked at implementation. RED reason (when armed): the new cell does not exist yet.

Recommended red order: 1 → 2 → 3 → 4 (1 may ride the same Node-lane run as the content pins). The first receipt records exact HEAD, wrapper, environment identity, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the epic strategy contracts, the binding design ruling encoded above, the seeded-corpus equality table, and hand-authored expected sets — never solely production helpers. Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-5-4-claim-to-catalog-navigation.md` (checklist + executed RED receipt) plus the suite files above. Post-implementation loop (story Task 7): `scripts/dev/test-unit.sh --filter=mobile`, `--render --filter=mobile`, `--filter=@forgetfuldrinker/domain` (regression only), `scripts/dev/test-integration.sh` (auto-picks the three gates), then the close orchestrator's `5.4-E2E-001` smoke at close — positive authoritative counts required on every executed lane; skipped, zero-work, missing-prerequisite, and partial runs are never green.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `56d56004…` at HEAD `b7f3fa4`; one Given/When/Then + one And clause preserved verbatim above; `Status: ready-for-dev` |
| Epic strategy available and unmodified | pass | sha-pinned `82de176f…`; frontmatter `sourceHead 1383a289…` matches; byte-identical to the 5.1/5.2/5.3 bindings |
| Requirements testable and unambiguous | pass | AC clause map 3/3; the tappable-surface ruling, composition, consume-once semantics, and the exactness reading are pinned in the story file and the readiness ruling (no open ambiguity remains) |
| Existing test coverage analyzed | pass | 5.2/5.3 freeze suites (render matrix), catalog 4.3/4.4 search/filter/states suites, `catalog-search.atdd.test.ts`, 5.1 domain suites, read-seam regressions |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | NFR-12 covered by the accessibility render checks (C01-1/C01-4 role/label); NFR-9 untouched (no new error codes); NFR-11 perf gate regression-only (GATE-3); no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | E5-R01/R05/R08/R10 mapped with per-risk planned tests; epic scale reused, no re-scoring |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | E5-R01 score 9 carries the C01-3 seeded-corpus equality contract + recorded-limitation obligation before 5.4 merge; per epic exit gates |
| Residual risk documented | pass | native AT/spoken output/ARM pending/no-claim; the general-corpus exactness limitation is an explicitly recorded, parent-dispositioned deviation (C01-3) — never relabeled as exact; component-lane honesty boundary stated |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 22 planned executable cases (+ conditional CPIN ×1–2) over 3 strategy families + the journey hop; L1/L2/L3 split; module semantics vs render composition vs gates separated; J01 composes, never duplicates |
| State-transition coverage | pass | no state-transition table required (determination section; `concurrency=false` at readiness); persistence-arm evaluated and not required, with the lapse caveat recorded |
| Data prerequisites and tooling documented | pass | seeded-corpus fixture over the existing injected render harnesses; project wrapper lanes only |
| Execution order defined | pass | red order 1→2→3→4(→5 conditional); post-implementation loop listed; smoke deferred to close |
| Deliverables complete at the correct location | pass | this file; pinned decisions + risk activation + handoff + exclusions included |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 5.4-{U01-1…5,C01-1…5,C02-1…2,C03-1…3,J01-1…2,CPIN-1…2,GATE-1…3,RG-1…4}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; sibling hashes verified before and after this write |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | exclusions + gate/exclusion boundaries; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX Catalog listing / Palate derivation / copy-gate clauses this brief references are implementation-time obligations (story Tasks 2–6), not of this planning artifact. The Epic 5 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
