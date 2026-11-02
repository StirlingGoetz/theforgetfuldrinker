---
mode: story-delta
runScope: story-delta
story: 5.3
storyKey: 5-3-evidence-honesty-claim-rows
runKey: story-5-3-evidence-honesty-claim-rows
status: design-complete
workflowStatus: completed
sourceHead: 5ad92c26922a145476c231b4aaff8d77f0c11a7b
storySpec: _bmad-output/implementation-artifacts/5-3-evidence-honesty-claim-rows.md
storySpecSha256: a082a5666e712cae623f83634ae16536e789c45c90c36ed714701c5576b8fb02
epicStrategy: _bmad-output/test-artifacts/test-design-epic-5.md
epicStrategySourceHead: 1383a28958c6bcdb1a0b50fe4532f6d4636c0b91
epicStrategySha256: 82de176f27d033050c76c1168ae8c4d4dacda7cc7771487375b69a13e4782b47
specialistTags: [accessibility]
acceptanceTestCount: 3
acceptanceInventory: [5.3-UNIT-001, 5.3-COMP-001, 5.3-COMP-002]
---
# Story 5.3 Test Brief — Evidence Honesty & Claim Rows

Inputs are the Story 5.3 specification (`Status: ready-for-dev`, frozen at worktree HEAD `5ad92c2`, sha256-pinned above) and the Epic 5 strategy bound by the hashes above (its frontmatter `sourceHead 1383a289…`; byte-identical to the hash the 5.1/5.2 briefs bound — the strategy is unchanged since 5.1). This delta elaborates the strategy's `5.3-UNIT-001` (L131), `5.3-COMP-001` (L132), and `5.3-COMP-002` (L149) scenario families and the Cross-Story Coverage Contracts 1–8 without weakening any of them. Every case below is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict. `test-design-epic-5.md`, its progress checkpoint, and all sibling test-design artifacts remain byte-for-byte untouched (hash verified this run).

Story 5.3 owns only evidence-honesty claim rows over the preserved 5.2 five-state body: per-family inline fractions `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator) (k = Loved rows among the family's supporting set read from the ALREADY-READ batch; n = the family's locked 5.1 derivation observations — never re-derived), intensity claim rows in the frozen template `You lean {pole} over {pole} ({k} of {n} answered)`, the forbidden-ornament/adjective rendering gate, and the page-local (UX-DR9) negative-promotion fence. Zero `packages/domain` edits; the `palate-read.ts` read seam stays byte-identical (verdict already present from 5.2). Claim-to-catalog navigation (5.4) and the milestone (5.5) are fenced in the exclusions section.

## Singleton / persistence-arm determination (explicit)

**No boot-scoped singleton persistence is touched; a same-runtime cross-mount persistence arm is NOT required (`singletonArmRequired: no`).** Determination and evidence: the palate page reads and never writes — 5.3 adds ZERO writes: evidence data is page-level display data riding the held display-only unit additively (the 5.2 `lovedCount` precedent), recomputed on every open under the same epoch stale suppression, with no storage write, no meta row, no draft coupling, no route param, no serializer, and no module-level cache (story Task 3 preserves the recompute discipline byte-identically; the 5.2 `palateEntryFromRow` mapping pin stays byte-green — evidence data is NOT derivation input). No schema/migration change exists (story Project Structure Notes); `DraftRuntime`/`StoreRuntime` write paths are untouched; the story file records **no state-transition table required** (no durability/concurrency/persistence content). Lifetime evidence therefore remains the preserved 5.1 recompute-per-open freeze suites (focus-count == recompute-count, nothing persisted, `palate-derivation-result` mounts exactly when a result exists) **extended, never rewritten, through the render wrapper**. Caveat: if implementation introduces persisted evidence state, a cache layer, or any write path, this determination lapses and the state-transition table becomes a blocking prerequisite.

## Frozen AC text (preserved verbatim — no AC dropped, no AC rewritten)

- **Given** claims from the 5.2 states
- **When** any interpretive statement renders
- **Then** its evidence is inline or one tap away as a fraction of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)), and intensity rows show answered-count evidence in the frozen template "You lean {pole} over {pole} ({k} of {n} answered)", with the intensity subsection floor measured as ≥3 entries with that slider answered
- **And** a rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count
- **And** the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native`
- **Out of scope:** claim-to-catalog navigation (5.4), milestone (5.5).

Pinned decisions carried into the mapping (story Dev Notes — consumed, not re-derived): the AC's "inline or one tap away" is satisfied by 5.3 through the **INLINE arm** only — the one-tap claim→filtered-catalog path is 5.4's and no navigation is built; the headline claim's evidence rides the leaning family's claim row rendered on the same screen (the headline itself gains NO separate ornament — the C01-1 re-pin below); pole passes through verbatim from the locked 5.1 engine output (`pole: "low" | "high" | null`, tie → null — no fork, no recomputation), and the `{pole}` tokens are filled positionally (first = leaning pole word, second = opposite pole word) from the EXISTING locked endpoint cells (`logIntensitySweet/Dry/Light/Full/Smooth/Punchy`, en.ts L198–204) mapped per axis (sweetDry → Sweet/Dry, lightFull → Light/Full, smoothPunchy → Smooth/Punchy; engine `low` = left/lower endpoint); the cell text is never altered (a small page-local positional composition; `composeTemplate` replaces one token, so it is not reused for this cell).

## Acceptance criteria to planned tests

AC-clause coverage is 4/4 (100%): AC1 Then decomposes into two clauses (family fraction inline; intensity answered-count template + the ≥3-answered-slider floor), AC1 And has two clauses (forbidden-ornament + adjective rendering gate; page-local UX-DR9 negative promotion). Each clause maps to an epic-named family; the inventory decomposes each family into falsifiable executable cases. Wrapper lanes: plain-Node unit via `scripts/dev/test-unit.sh --filter=mobile` (evidence selection/composition + content pins), Jest/RNTL render via `scripts/dev/test-unit.sh --render --filter=mobile` (claim rows, gates, negative promotion), static gates via `scripts/dev/test-integration.sh` (auto-glob), plus the domain regression lane `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` (5.1/5.2 regression only — full package name; zero domain edits).

| AC clause | Planned tests | Wrapper lane | Proving assertion pinned |
|---|---|---|---|
| AC1 Then (a) — evidence inline as a fraction of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)) — INLINE arm (one-tap is 5.4's) | 5.3-UNIT-001 (U01-1…U01-4, U01-9) + 5.3-COMP-001 (C01-2) + 5.3-COMP-002 (C02-1) | mobile Node wrapper + mobile render wrapper | k = rows among the family's supporting set with verdict exactly `Loved` (locked-vocabulary equality; absent/`null` verdict is absence, never invented); n = the family's observations from the locked 5.1 derivation output — never re-derived; membership-set semantics via the SAME caller-injected `familyForTag` projection the engine consumed (an entry counts once per family) so `k ≤ n` always holds; rows render inline per family in engine first-discovery order with no tap handler. |
| AC1 Then (b) — intensity rows show answered-count evidence in the frozen template "You lean {pole} over {pole} ({k} of {n} answered)", with the floor measured as ≥3 entries with that slider answered | 5.3-UNIT-001 (U01-5…U01-8) + 5.3-COMP-001 (C01-3) | mobile Node wrapper + mobile render wrapper | Row inputs produced ONLY while the axis subsection's 5.2 `claimAllowed` (floor = ≥3 entries with that slider answered) AND `pole != null` (a tie invents nothing); k = that slider's answered count (engine `answered` — explicit non-null finite `[0,1]`, `0` is a value, `0.5` answered leans nowhere — 5.1 unset-exclusion parity, E5-R02); n = entryCount (the 5.2 decision's), never the answered count; `{pole}` filled positionally from the existing endpoint cells; rendered example shape "You lean Sweet over Dry (4 of 7 answered)". |
| AC1 And — rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count | 5.3-COMP-001 (C01-4, C01-5) | mobile render wrapper | Forbidden-ornament negative inventory: each planted ornament (a percentage, a score, a numeric rank, a chart artifact, a radar plot, a count-up animation) REDs at scaffold; after DEV the rendered evidence surface contains NONE of them; adjective gate: an interpretive word rendering without its attached count REDs at scaffold, and after DEV every rendered interpretive word rides its count. Planted RED at scaffold → GREEN at DEV on both arms. |
| AC1 And — the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native` | 5.3-COMP-002 (C02-1, C02-2) | mobile render wrapper | Negative promotion test: the claim-row render assertions live on the page body; after DEV `packages/ui-native` is untouched — no new component/export lands there; rows render inside the preserved `palate-patterns`/`palate-tallies` structural separation (5.2), never as a new shared component. |

## Planned test inventory (executable cases)

**L1 — Node unit, evidence selection/composition layer** — NEW pure, copy-free, store-free sibling module (recommended `apps/mobile/src/data/palate-evidence.ts` + co-located Node test; or an additive `palate-states.ts` extension — final naming/shape is the dev agent's under the pinned decisions) + `apps/mobile/src/strings/content.test.ts` (EXTEND), lane `scripts/dev/test-unit.sh --filter=mobile`:

- **5.3-UNIT-001 — evidence fractions with the pinned denominators** (strategy L131; E5-R02/R07):
  - **U01-1** denominator pairing: k = supporting rows with verdict exactly `Loved` (no normalization, no invented matches); n = the family's `observations` from the locked 5.1 derivation output consumed verbatim — a fixture where naive per-tag counting would diverge proves membership-set k and engine-derived n.
  - **U01-2** `k ≤ n` invariant: multi-tag same-family entries count ONCE (membership set, not tag counts); a family whose every supporting row is Loved still satisfies `k == n`; seeded-fixture sweep asserts `k ≤ n` for every family.
  - **U01-3** absent/`null` verdict = absence: such rows stay inside n (supporting membership) but never enter k; nothing is invented as Loved.
  - **U01-4** retired/unknown tags contribute nothing: entries whose tags do not resolve under the caller-injected `familyForTag` join no family — no k, no n, and NO fraction row for a family with zero supporting entries.
  - **U01-5** pole verbatim passthrough: intensity row inputs carry `pole` from the locked engine output verbatim (no recomputation from rows, no fork); the additive `palate-states.ts` axis extension (or the page zip alternative) consumes the locked shape additively; any 5.2 oracle extension carries an explicit 5.3 reason (E5-R07).
  - **U01-6** row-gating predicate: intensity inputs exist ONLY while `claimAllowed` AND `pole != null`; a tie (`pole === null`) yields NO input; a below-floor axis (claimAllowed false) yields NO input regardless of pole.
  - **U01-7** answered denominators: k = that slider's engine `answered` count (explicit non-null finite `[0,1]`; `0` is a value; `0.5` answered leans nowhere — 5.1 unset-exclusion contract parity); n = `entryCount`, never the answered count (E5-R02).
  - **U01-8** positional composition inputs: the composition maps pole+axis to (leaning word, opposite word) from the EXISTING endpoint cells per axis (`low` = left/lower endpoint); the frozen cell text is never altered; zero `packages/domain` edits; evidence data rides the held display-only unit additively — NOT derivation input (`palateEntryFromRow` unchanged).
  - **U01-9** below-floor evidence-or-silence inputs (UX-DR6): a below-floor family subsection produces no fraction input and a below-floor axis produces no intensity input — silence at the data layer, never invented copy.
- **Frozen-copy pins** — `apps/mobile/src/strings/content.test.ts` (EXTEND; mobile Node lane):
  - **CPIN-1** the two AC-verbatim cells (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator); `You lean {pole} over {pole} ({k} of {n} answered)`) pinned byte-frozen, additive AFTER the existing 5.2 palate block (5.2 CPIN-1 precedent).
  - **CPIN-2** consumed cells (`logIntensity*` endpoint words, `errorPalateDerive`/`errorPalateDeriveAction`, `errorStoreRead`/`errorStoreReadAction`, all nine 5.2 palate cells) never re-added or reworded; `{k}`/`{n}`/`{Tag}`/`{pole}` placeholders only — no digit tokens 3 or 10 in static copy.

**L2 — Jest/RNTL render, claim rows over the preserved 5.2 body** — `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; the 5.1 recompute/derivation-spy/container pins and the 5.2 five-state matrix + failure arms are preserved, never rewritten), lane `scripts/dev/test-unit.sh --render --filter=mobile`:

- **5.3-COMP-001 — forbidden-ornament + adjective rendering gate** (strategy L132; E5-R10):
  - **C01-1** SANCTIONED RE-PIN (explicit 5.3 reason): 5.2 C01-1's "no evidence ornaments (fractions/adornment are 5.3's)" clause (L335/L359 fence marker) is re-pinned — family claim rows NOW carry the inline fractions; the headline gains NO separate ornament.
  - **C01-2** family fraction rows render inline: `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator) composed verbatim per family (`{Tag}` = the family word the claim row already renders — engine-verbatim, no new label mapping) in engine first-discovery order; NO tap handler, NO router push from claim rows (5.4 fenced); Observations rows untouched by 5.3.
  - **C01-3** intensity rows render the frozen template positionally ("You lean Sweet over Dry (4 of 7 answered)" shape) only for `claimAllowed` + `pole != null` axes; a tie renders NO intensity row; below-floor arms keep exactly the 5.2 rendering (demoted family name + Observations count; intensity tallies keep counts only).
  - **C01-4** forbidden-ornament negative inventory (planted RED at scaffold → GREEN at DEV): each planted ornament — a percentage, a score, a numeric rank ordinal, a chart artifact, a radar plot, a count-up animation — REDs the gate at scaffold; after DEV the rendered evidence surface contains NONE of the six ornament classes.
  - **C01-5** adjective gate (planted RED at scaffold → GREEN at DEV): an interpretive word rendering without its attached count REDs; after DEV every rendered interpretive word rides its count.
  - **C01-6** NFR-12 word-form truthful semantics at component level: claim rows are readable text with asserted roles/labels (specialist-tag obligation); rows are display-only — no invented announcement for their render.
- **5.3-COMP-002 — page-local negative promotion** (strategy L149; E5-R10):
  - **C02-1** the claim-row render assertions are page assertions (RED at scaffold — no claim rows exist; GREEN after DEV); after DEV `packages/ui-native` is UNTOUCHED — no new component/export lands there (negative promotion oracle).
  - **C02-2** structural preservation: evidence rows render inside the existing `palate-patterns`/`palate-tallies` containers (5.2 separation preserved byte-green); no new shared component mounts anywhere in the page; 2.4 chrome, recompute-on-every-open with epoch stale suppression, hold rule, and the copy-free container mount-when-result-exists stay byte-identical (E5-R08).

**Static gate lane** — `scripts/dev/test-integration.sh` (auto-glob), regression-only obligations:

- **GATE-1** `scripts/gates/check-palate-copy-thresholds.sh` stays GREEN and UNTOUCHED: the new cells carry `{k}`/`{n}`/`{Tag}`/`{pole}` placeholders only — no digit tokens 3 or 10 (epic contract 6).
- **GATE-2** `scripts/gates/check-externalized-strings.sh` stays GREEN: the claim row is page-local and every new rendered word is an externalized `en.ts` cell; shared components stay copy-free (E5-REG-001).
- **GATE-3** `scripts/gates/check-palate-derivation-performance.sh` stays GREEN and UNTOUCHED (epic contract 6; RQ-4.1 machinery untouched).

**Regression pins (obligations, not new families):** RG-1 the 5.2 freeze suites pass through the wrappers (`palate-states.test.ts` U01/U02; the render five-state matrix + both failure arms + C01-6 first-commit gate) with ONLY the sanctioned re-pins carrying explicit 5.3 reasons (C01-1; and, if the additive pole extension is chosen, the decision-module shape assertions gain only the additive `pole` field); RG-2 the locked 5.1 domain suites pass untouched through `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` (E5-R07; zero domain edits); RG-3 the `palate-read.ts` Node regression stays green (read seam byte-identical); RG-4 the 5.1 render recompute/derivation-spy/container suites pass through the render wrapper untouched.

Planned executable-case count: **22** (U01 ×9, C01 ×6, C02 ×2, CPIN ×2, GATE ×3) across the 3 epic strategy families.

## Pinned decisions consumed (not re-derived)

1. Evidence composition lives app-side page-local — never `packages/domain`, never `packages/ui-native` (UX-DR9); the Node lane must be able to test the selection/composition layer.
2. Pole passes through verbatim from the locked engine output; the additive `palate-states.ts` axis extension (variant gains verbatim `pole`; family variant untouched) is the recommended path; the page-zip alternative is acceptable ONLY consuming the locked output verbatim.
3. `{pole}` tokens are filled positionally from the existing endpoint cells; the cell text is never altered.
4. `{Tag}` = the family word the claim row already renders (engine-verbatim).
5. Evidence data rides the held display-only unit additively (5.2 `lovedCount` precedent), recomputed on every open under epoch stale suppression; a failure holds the previous result display-only exactly as 5.2 (the failure arms are 5.2's and stay byte-green).

## Risks and boundaries (review-wave activation)

Epic 5 scale (1–3), score = P×I. Story 5.3 maps to E5-R02 (unset-slider/`0` denominators corrupting evidence — U01-3/U01-7 answered-set selection parity with the 5.1 unset-exclusion contract), E5-R07 (shared `derivePalate` output-shape drift silently breaking consumers — U01-5 verbatim passthrough + RG-2), E5-R08 (preserved 2.4 chrome / 5.2 body regression — C02-2 + RG-1/RG-4 + E5-REG-001), E5-R10 (invented copy, ornaments, or early policy leaking — C01-4/C01-5 + CPIN + GATE-1). Epic scores are reused — no re-scoring. Standard review-wave tags:

- **accessibility — ACTIVATED.** NFR-12 word-form truthful evidence: the new claim rows are screen-reader-exposed interpretive statements; render-lane role/label checks assert each fraction/intensity row is readable as text and rides its count (C01-6). Consequence class = **required accessibility**; native AT traversal and native spoken output remain pending/no-claim.
- **shared-api — NOT activated.** The engine is consumed unchanged (epic contracts 1/7: verbatim additive pole passthrough, no fork/re-derivation) and `packages/ui-native` must stay untouched — that absence is PROVEN by C02-1, not assumed. **Required regression pin:** the locked 5.1 domain suite passes untouched (RG-2) even with the tag inactive.
- **migration-data — NOT activated:** no schema/migration/index change, no store write, the `palate-read.ts` seam is byte-identical (RG-3).
- **security-privacy — NOT activated:** no network/telemetry/credential/dependency path enters palate code (E5-R09 static gates).
- **external-integration — NOT activated:** no service, API, or out-of-app integration exists (`tea_pact_mcp: none`).
- **infrastructure — NOT activated:** no workflow definition is created or restored (owner-approved Actions pause); the existing gate globs cover this story.

Any later activation amends this brief and invalidates dependent ATDD/review receipts.

### Boundary cases (each owned by a planned case)

1. `k > n` honesty breach (denominators not from the locked pairing) — U01-1/U01-2.
2. Multi-tag same-family double counting (tag counts instead of membership set) — U01-2.
3. Absent verdict invented as Loved — U01-3.
4. Retired/unknown tags fabricating a family row — U01-4.
5. Tie pole inventing an intensity row; below-floor axis with a non-null pole — U01-6/C01-3.
6. Answered-count vs entryCount denominator swap (k and n crossed) — U01-7.
7. Positional `{pole}` fill crossed (leaning/opposite swapped) or endpoint-word remapping — U01-8/C01-3.
8. Ornament reintroduced in disguise (rank spelled out, chart replaced by styled bars, count-up via state animation) — C01-4 inventory breadth. 5.3 REMEDIATION WAVE 1 DISPOSITION (explicit, carries a 5.3-remediation reason, NOT an AC waiver): the spelled-ordinal-rank and styled-bars sibling classes are guarded by the extended detectors — `auditText` ordinal tokens (first…tenth) and the sibling bar-height structure audit (≥2 children carrying `style.height`, carrier names irrelevant) — proven by the two planted disguise arms in the C01-4 section (each planted carrier stays green at the remediation base 18949d9, so each arm is its class's proving check); the state-animation count-up sibling rides NO serializable carrier in the static toJSON snapshot and is recorded as a parent-dispositioned residual (a partial rank/adjective-phrase catch remains); the AC gate still proves no animation carrier and no ornament over the audited surface — case 8's inventory breadth is delivered to the provable classes.
9. Adjective drifting free of its count — C01-5.
10. Silent promotion of the row into `packages/ui-native` — C02-1.

## Specialist obligations and exclusions

- **Fenced out (5.4/5.5):** claim-to-catalog navigation and filtered-catalog composition — NO tap handlers or router pushes from claim rows; milestone suggestion and zero-nag gate (5.5).
- **Evidence-boundary exclusions:** NO native/device/frame lane (Epic 5 authorizes none); component simulations never establish native claims; native assistive-technology traversal and native spoken output stay **pending/no-claim**; no browser/device matrix; no database/store suites (no schema change).
- **Untouchable machinery:** Story 4.1 retained receipts (`catalog-performance-story-4-1.json`) and all `RQ-4.1` machinery stay untouched and unconsumed; catalog contracts stay governed by `test-design-epic-4.md`; both palate gates (`check-palate-copy-thresholds.sh`, `check-palate-derivation-performance.sh`) stay green and untouched (GATE-1/GATE-3).
- **Zero-edit fences:** zero `packages/domain` edits (RG-2 proves it); `packages/ui-native` untouched (C02-1 proves it); `palate-read.ts` byte-identical (RG-3 proves it); no new dependencies, no workflow files; `scripts/dev/test-e2e.sh smoke` only as regression sanity after the page-body change (no acceptance claim rests on it).

## Test levels

- **L1 — Node unit (evidence selection/composition + content pins):** the new pure module (+ optional additive `palate-states.ts` pole passthrough) + `strings/content.test.ts`; plain-Node, store-free/copy-free. Lane: `scripts/dev/test-unit.sh --filter=mobile`. No rendered, DB, OS, or native claim.
- **L2 — Jest/RNTL component (claim rows + gates + promotion):** `palate.render.test.tsx` extension with injected reads/focus/derivation-spy harness. Props/events/semantics/structure only — not real SQLite, native scrolling, or spoken output.
- **L3 — Static gates:** the two existing palate gates + externalized-strings via `scripts/dev/test-integration.sh` and `scripts/check-all.sh`.
- **Explicit exclusions:** NO native/device/frame lane, NO Maestro, NO Playwright/Pact, NO store/DB suites, NO `packages/ui-native` change, NO domain logic suites beyond the regression pin.

## ATDD handoff (step 5 red-phase scope)

The interleave contract is binding (story Task 1): the red families — **fraction-evidence, forbidden-ornament, adjective-gate, page-local negative promotion** — are committed and **observed FAILING through the truncated wrappers before implementation**. A committed RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe); committed-but-never-executed is never carried as proven. REDs must be behavioral — import, compile, skip, zero-work, or exit-zero-empty failures are never accepted as RED.

Red scaffolds (suite files + families), execution order:

1. `apps/mobile/src/data/palate-evidence.test.ts` (NEW; or the additive `palate-states.test.ts` extension — dev agent's shape) — `scripts/dev/test-unit.sh --filter=mobile` — families: denominator pairing (U01-1), `k ≤ n` membership set (U01-2), absent-verdict absence (U01-3), retired-exclusion (U01-4), pole passthrough (U01-5), row gating (U01-6), answered denominators (U01-7), positional composition (U01-8), below-floor silence (U01-9). RED reason: the evidence module/inputs do not exist.
2. `apps/mobile/app/(tabs)/palate.render.test.tsx` (EXTEND; 5.1/5.2 pins preserved) — `scripts/dev/test-unit.sh --render --filter=mobile` — families: forbidden-ornament planted arms (C01-4: percentage, score, rank ordinal, chart, radar, count-up), adjective-gate planted arm (C01-5), fraction/intensity render arms (C01-2/C01-3), NFR-12 role/label (C01-6). RED reason: no claim rows render and no gate exists — each planted ornament/adjective arm fails as designed.
3. `apps/mobile/app/(tabs)/palate.render.test.tsx` (same extension) — 5.3-COMP-002 page-local negative-promotion arm (C02-1/C02-2). RED reason: the claim-row render assertions RED at scaffold; after DEV the same arm pins the page-local build AND `packages/ui-native` untouched.
4. `apps/mobile/src/strings/content.test.ts` (EXTEND) — mobile Node lane — CPIN-1/CPIN-2. RED reason: the two new cells do not exist yet.

Recommended red order: 1 → 2 → 3 → 4 (4 may ride the same Node-lane run as 1). The first receipt records exact HEAD, wrapper, environment identity, positive discovered suite/test counts, and each named behavioral RED; independent oracles are the story AC text, the epic strategy contracts, the pinned denominator definitions, the frozen copy cells, and hand-authored expected tables — never solely production helpers. Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-5-3-evidence-honesty-claim-rows.md` (checklist + executed RED receipt) plus the suite files above. Post-implementation loop (story Task 6): `scripts/dev/test-unit.sh --filter=mobile`, `--render --filter=mobile`, `--filter=@forgetfuldrinker/domain` (5.1/5.2 regression only), `scripts/dev/test-integration.sh` (auto-picks the copy gate AND the untouched perf gate), then `scripts/dev/test-e2e.sh smoke` as regression sanity only — positive authoritative counts required on every lane; skipped, zero-work, missing-prerequisite, and partial runs are never green.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `a082a566…` at HEAD `5ad92c2`; one Given/When/Then + two And clauses preserved verbatim above |
| Epic strategy available and unmodified | pass | sha-pinned `82de176f…`; frontmatter `sourceHead 1383a289…` matches; byte-identical to the 5.1/5.2 bindings |
| Requirements testable and unambiguous | pass | AC clause map 4/4; denominators, pole passthrough, positional fill, and inline-arm scoping are already pinned in the story file (no open ambiguity remains) |
| Existing test coverage analyzed | pass | 5.2 freeze suites (decision module 386 lines; render matrix 800 lines with the L335/L359 fence), 5.1 domain suites, read-seam regression, gate precedents |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | NFR-12 covered by C01-6 render assertions; NFR-9/NFR-11 untouched by this story (no new error codes; perf gate regression-only); no NFR verdict claimed |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | E5-R02/R07/R08/R10 mapped with per-risk planned tests; epic scale reused, no re-scoring |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | E5-R02 score 6 re-pin obligations (U01-3/U01-7) before 5.3 merge; per epic exit gates |
| Residual risk documented | pass | native AT/spoken output/ARM pending/no-claim; component-lane honesty boundary stated; C01-4 inventory breadth guards disguised ornaments — 5.3 remediation wave 1: the spelled-ordinal-rank and styled-bars classes are guarded by the extended detectors (`auditText` ordinal tokens; sibling bar-height structure audit), proven by the two planted disguise arms; the state-animation count-up sibling rides no serializable carrier in the static toJSON snapshot and is a recorded parent-dispositioned residual (a partial rank/adjective-phrase catch remains) — never an AC waiver |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 22 planned executable cases over 3 strategy families; L1/L2/L3 split; selection vs render vs gates separated |
| State-transition coverage | pass | no state-transition table required (determination section); persistence-arm evaluated and not required |
| Data prerequisites and tooling documented | pass | 5.1 engine output + 5.2 decision fixtures, injected render harness; project wrapper lanes only |
| Execution order defined | pass | red order 1→2→3→4; post-implementation loop listed |
| Deliverables complete at the correct location | pass | this file; pinned decisions + risk activation + handoff + exclusions included |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 5.3-{U01-1…9,C01-1…6,C02-1…2,CPIN-1…2,GATE-1…3,RG-1…4}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; sibling hashes verified before and after this write |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | exclusions + gate/exclusion boundaries; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the root-DOX Palate derivation contract 5.3 clauses (evidence-honesty claim rows, UX-DR9 page-local build, forbidden ornaments) are implementation-time obligations (story Task 6), not of this planning artifact. The Epic 5 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
