---
ticket: 3
type: feature
status: done
---

# Story 5.3: Evidence Honesty & Claim Rows

Original build status: done

<!-- Ultimate context engine analysis completed - comprehensive developer guide created -->

## Story

As a user,
I want every interpretive statement to show its working,
so that I never have to take the app's word for anything.

**Requirements grounded:** FR-32 (every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set — `{Tag} — {k} of {n} Loved`; percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence) · UX-DR9 (claim row built page-local until second use) · UX-DR6 (evidence-or-silence).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — fraction-evidence, forbidden-ornament, and adjective-gate tests exist and fail before implementation.

## Acceptance Criteria

**Given** claims from the 5.2 states
**When** any interpretive statement renders
**Then** its evidence is inline or one tap away as a fraction of the relevant verdict set (`{Tag} — {k} of {n} Loved`), and intensity rows show answered-count evidence in the frozen template "You lean {pole} over {pole} ({k} of {n} answered)", with the intensity subsection floor measured as ≥3 entries with that slider answered
**And** a rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count
**And** the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native`

**Out of scope:** claim-to-catalog navigation (5.4), milestone (5.5).

## Tasks / Subtasks

- [x] Task 1: TEA ATDD red scaffolds — fraction-evidence, forbidden-ornament, and adjective-gate tests exist and FAIL before implementation (AC: 1, 2, 3 — interleave contract)
  - [x] Node-lane red suite for the evidence-selection/composition layer (5.3-UNIT-001 contract): family fraction inputs with the pinned denominators, intensity claim-row inputs with the pinned denominators, answered-set selection parity with the 5.1 unset-exclusion contract, membership-set `k ≤ n` invariant, below-floor / null-pole → no row — run red through `scripts/dev/test-unit.sh --filter=mobile`
  - [x] Render-lane red arms for the forbidden-ornament gate (5.3-COMP-001 contract): planted ornament violations (a percentage, a score, a numeric rank, a chart/radar artifact, a count-up animation) each RED through `scripts/dev/test-unit.sh --render --filter=mobile`
  - [x] Render-lane red arm for the adjective gate (5.3-COMP-001 contract): an interpretive word rendering without its attached count REDs
  - [x] Render-lane red arm for the page-local negative-promotion oracle (5.3-COMP-002 contract): the claim-row render assertions RED at scaffold; after DEV the same arm pins the page-local build AND `packages/ui-native` untouched
  - [x] Freeze-receipt rule: a committed RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe); never carried committed-but-never-executed as proven
- [x] Task 2: Evidence composition with the pinned denominators (AC: 1)
  - [x] Pure page-local evidence selection from the ALREADY-READ rows (no new store round-trip): per-family `{family, loved(k), observations(n)}` — k = rows among the family's supporting set with verdict `Loved` (exact locked-vocabulary equality; absent/`null` verdict is absence, never invented); n = the family's observations from the locked 5.1 derivation — NEVER re-derived
  - [x] Supporting-set membership uses the SAME caller-injected `familyForTag` projection and membership-set semantics as the engine (an entry counts once per family; retired/unknown tags contribute nothing) so `k ≤ n` always holds
  - [x] Intensity claim-row inputs: pole verbatim from the locked 5.1 engine output (never recomputed from rows — no fork, no re-derivation); k = that slider's answered count (the engine's verbatim `answered`); n = entryCount; rendered only while that axis subsection's 5.2 `claimAllowed` (floor measured as ≥3 entries with that slider answered) AND `pole != null`
  - [x] Zero `packages/domain` edits; evidence data rides the held display-only unit additively (the 5.2 `lovedCount` precedent) — page-level display data, NOT derivation input (`palateEntryFromRow` unchanged; the 5.1 mapped-input pin stays byte-green)
- [x] Task 3: Page-local claim row over the preserved 5.2 body (AC: 3)
  - [x] Build the claim row page-local inside `apps/mobile/app/(tabs)/palate.tsx` — family claim rows carry the inline fraction (`{Tag} — {k} of {n} Loved`) and intensity claim rows render the frozen answered-count template in the tallies section; NEVER promoted to `packages/ui-native` (5.3-COMP-002 negative promotion test: no new component/export lands there)
  - [x] Preserve byte-identically: 2.4 chrome, recompute-on-every-open with epoch stale suppression, hold rule, `palate-patterns`/`palate-tallies` structural separation, one plain ScrollView, copy-free container mount-when-result-exists
  - [x] Evidence rows are display-only additions to the existing subsections — no tap handlers, no router pushes from claim rows (navigation is 5.4's), no extra store reads, no caching, no module-level memo
- [x] Task 4: Rendering gate (AC: 2)
  - [x] 5.3-COMP-001 GREEN: negative inventory proves NO percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist in the palate evidence rendering, and NO adjective renders without an attached count (every rendered interpretive word rides its count)
  - [x] `scripts/gates/check-palate-copy-thresholds.sh` and `scripts/gates/check-externalized-strings.sh` stay green (new cells are placeholders-only; no digit tokens)
- [x] Task 5: Frozen copy cells (AC: 1)
  - [x] `apps/mobile/src/strings/en.ts` ADDITIVE after the existing 5.2 palate block: the two AC-verbatim frozen cells (Dev Notes list) — byte-frozen per UX-DR6; consumed cells (`logIntensity*` endpoint words, `errorPalateDerive`/`errorPalateDeriveAction`, `errorStoreRead`/`errorStoreReadAction`, all 5.2 palate cells) never re-added or reworded
  - [x] `apps/mobile/src/strings/content.test.ts`: pin the new cells verbatim (5.2 CPIN-1 additive-extension precedent)
- [x] Task 6: Terminal loop step (loop canon)
  - [x] Truncated wrappers green: `scripts/dev/test-unit.sh --filter=mobile` (Node lane) + `--render --filter=mobile` (render lane) + `--filter=@forgetfuldrinker/domain` (5.1/5.2 regression only — full package name; turbo needs it) + `scripts/dev/test-integration.sh` (auto-picks the copy gate AND `check-palate-derivation-performance.sh`, which MUST stay green and untouched)
  - [x] Biome lint/format, TS typecheck, turbo build `--force`; DOX pass over changed paths; commit in the story worktree

## Dev Notes

### Acceptance Criteria → planned evidence map

| AC clause (verbatim anchor) | Planned evidence | Lane | Test ID |
|---|---|---|---|
| "its evidence is inline or one tap away as a fraction of the relevant verdict set (`{Tag} — {k} of {n} Loved`)" | Fraction selection/composition with the pinned denominators + inline family claim rows | Node + render | 5.3-UNIT-001 (test-design-epic-5.md L131; E5-R02/R07) + render confirmation in the 5.3-COMP-001/002 arms |
| "intensity rows show answered-count evidence in the frozen template \"You lean {pole} over {pole} ({k} of {n} answered)\", with the intensity subsection floor measured as ≥3 entries with that slider answered" | Intensity claim-row inputs (pole/answered/entryCount, 5.2 `claimAllowed` gate, pole != null) + rendered rows | Node + render | 5.3-UNIT-001 + 5.3-COMP-001/002 render arms |
| "a rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count" | Forbidden-ornament + adjective-gate negative inventory (planted arms RED at scaffold, GREEN at DEV) | Render | 5.3-COMP-001 (test-design-epic-5.md L132; E5-R10; DEV + TEA) |
| "the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native`" | Negative promotion test: the row is the page's; `packages/ui-native` untouched | Render | 5.3-COMP-002 (test-design-epic-5.md L149; E5-R10; DEV) |

- The AC's "inline or one tap away" is satisfied by 5.3 through the INLINE arm; the one-tap path (claim → filtered catalog) is 5.4's — build no navigation.
- The headline claim's evidence rides the leaning family's claim row rendered on the same screen (the ranked-claims section directly below the headline carries the fraction inline); the headline itself gains no separate ornament (C01-1 re-pin note below).

### Pinned denominator definitions (the honesty contract 5.4 will navigate against)

- **Family fraction `{Tag} — {k} of {n} Loved`:** k = rows among the family's supporting set with verdict `Loved`; n = the family's observations from the locked 5.1 derivation — never re-derived. The supporting set = entries whose flavor tags resolve to that family under the SAME caller-injected `familyForTag` projection the derivation consumed (membership set: an entry counts once per family even with multiple same-family tags; retired/unknown tags contribute nothing), so `k ≤ n` always holds. A fraction with denominators not produced by this pairing is dishonest and must never render.
- **Intensity claim row `You lean {pole} over {pole} ({k} of {n} answered)`:** k = that slider's answered count; n = entryCount. Rendered ONLY while that axis subsection claim is allowed (floor ≥3 answered, measured as ≥3 entries with that slider answered — the 5.2 subsection `claimAllowed`) AND pole != null (a tie invents nothing).
- **Evidence-or-silence (UX-DR6):** a claim below its floor renders no evidence row and no invented copy; below-floor subsections keep exactly the 5.2 rendering (demoted family name + Observations count; intensity tallies keep counts only). Observations rows are untouched by 5.3.

### Pinned design decisions

1. **Evidence composition lives app-side page-local — never `packages/domain`, never `packages/ui-native`.** Recommended shape: a NEW pure, copy-free, store-free sibling data module (the `palate-states.ts` / `catalog-search.ts` precedent — Node-testable under the mobile Node lane) exposing the per-family and per-axis evidence inputs consumed by the page; a co-located page-local helper is acceptable if the dev agent prefers. Final naming/shape is the dev agent's under the house conventions; the 5.3-UNIT-001 suite must be able to test the selection/composition layer in the Node lane.
2. **Pole pass-through (additive).** The engine's intensity claims carry `pole: "low" | "high" | null` (verified: `packages/domain/src/palate.ts` L65) — internal identifiers, never user-facing. The 5.2 decision module's axis subsections carry `{axis, observations(=answered), claimAllowed}` but NOT pole. Recommended: extend `apps/mobile/src/data/palate-states.ts` ADDITIVELY (axis variant gains a verbatim `pole` passthrough; family variant untouched) — the module already mirrors the engine verbatim and pole is another engine field. The alternative (page zips the engine output it already derives) is acceptable ONLY if it consumes the locked output verbatim with no recomputation. Either way, any 5.2 oracle extension carries an explicit 5.3 reason (house rule below).
3. **The two `{pole}` tokens are filled positionally.** The frozen cell is byte-frozen to the AC-verbatim text `You lean {pole} over {pole} ({k} of {n} answered)`; the first `{pole}` = the leaning pole word, the second = the opposite pole word. Pole words come from the EXISTING locked endpoint cells (`logIntensitySweet/Dry/Light/Full/Smooth/Punchy` — en.ts L198–204) mapped per axis exactly as the page's existing endpoint resolution does (sweetDry → Sweet/Dry, lightFull → Light/Full, smoothPunchy → Smooth/Punchy; engine `low` = the left/lower endpoint, `high` = the right/upper endpoint). The page's `composeTemplate` (palate.tsx L80) replaces a token with ONE value, so this cell needs a positional fill (a small page-local composition); the CELL text itself is never altered. Rendered example: "You lean Sweet over Dry (4 of 7 answered)".
4. **`{Tag}` composition.** The fraction cell is byte-frozen to `{Tag} — {k} of {n} Loved`; `{Tag}` = the family word the claim row already renders (`subsection.family`, engine-verbatim — the 5.2 rendering rule; no new label mapping exists or is needed).
5. **Evidence data rides the held display-only unit additively** (the 5.2 `lovedCount` precedent): a page-local per-family evidence map computed from the SAME already-read rows at recompute time; page-level display data, NOT derivation input; recomputed on every open under the same epoch stale suppression; a failure holds the previous result display-only exactly as 5.2 (the failure arms are 5.2's and stay byte-green).

### House rules (encoded)

- **Evidence-or-silence (UX-DR6):** a claim below its floor renders no evidence row and no invented copy; the page never invents interpretive wording beyond the frozen templates.
- **Externalized copy:** all new user-facing copy is additive frozen cells in `apps/mobile/src/strings/en.ts` AFTER the existing palate block (L137–155); no digit tokens 3 or 10 in static copy — `{k}`/`{n}`/`{Tag}`/`{pole}` placeholders only; the dedicated `check-palate-copy-thresholds.sh` gate MUST stay green (its scan covers the strings table); `check-externalized-strings.sh` stays green (shared components stay copy-free — the claim row is page-local).
- **Token-only styling**; one scroll container; no loading/refresh chrome; NFR-9 — no new error codes, `ERR_*` never user-visible; NFR-12 — word-form truthful evidence at component level (render-lane role/label checks); native AT traversal and spoken output stay pending/no-claim.
- **5.2 freeze suites stay intact** — any oracle extension carries an explicit 5.3 reason. Known sanctioned re-pin: `palate.render.test.tsx` C01-1's "no evidence ornaments (fractions/adornment are 5.3's)" clause (L335/L359) was the explicit 5.3 fence marker; 5.3 re-pins it with an explicit reason (family claim rows now carry the inline fractions; the headline gains no separate ornament). The decision-module shape assertions gain only the additive `pole` field if decision path 2 is chosen.
- **Out of scope:** 5.4 (claim-to-catalog navigation — no tap handlers/router pushes from claim rows), 5.5 (milestone). No schema/migration change, no new dependencies.

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/(tabs)/palate.tsx` (371 lines) holds the 5.2 five-state body: `runRecompute` (L119–150) does ONE `readPalateRows` + one `decidePalateState` over one inline `derivePalate({ entries: rows.map(palateEntryFromRow), familyForTag })` (L130) — the derivation object is NOT retained today; `PalateHeldResult = {decision, lovedCount}` (L102–106); `lovedCount` filters `row.verdict === "Loved"` (L124). Patterns render at `testID="palate-patterns"` (L298) with `claimAllowed ? claim : demoted` per family; tallies at `testID="palate-tallies"` (L318) with axis label + Observations count only (no interpretive axis wording exists yet). `composeTemplate` helper at L80; axis endpoint resolution feeding `logIntensityAxis` at ~L99.
- `apps/mobile/src/data/palate-states.ts` (152 lines): exports `PALATE_PATTERN_FLOOR = 3`, `PALATE_FULL_VIEW_MINIMUM = 10`, `PalateStateInput`, `PalateSubsectionDecision` (family variant `{subsection, family, observations, claimAllowed}`; axis variant `{subsection, axis, observations, claimAllowed}`), `PalateStateDecision` (full/emerging carry `entryCount`, `leaning`, `subsections`); `subsectionDecisions` (L138–152) mirrors the engine verbatim — families in first-discovery order, axes in locked order, `claimAllowed = observations/answered >= 3`.
- `packages/domain/src/palate.ts` L65/L202–204: intensity claims are `{axis, answered, pole}` with `pole: "low" | "high" | null` (majority side of `<0.5`/`>0.5`, tie → null); `answered` counts explicit non-null finite values in `[0,1]` (0 IS a value; 0.5 answered, leans nowhere) — the 5.1 unset-exclusion contract 5.3's k inherits.
- `apps/mobile/src/strings/en.ts` (314 lines): palate block L137–155 (the nine 5.2 cells); endpoint cells L198–204; `errorPalateDerive`/`errorPalateDeriveAction` L289–290 and `errorStoreRead`/`errorStoreReadAction` L301–302 consumed, never re-added.
- `apps/mobile/src/data/palate-read.ts` (5.2-widened): returns `flavor_tags` + the three nullable intensity REALs + `verdict` (absent/`null` is absence; a present value must be a locked vocabulary string or the row rejects) — 5.3 needs NO further widening; the read seam stays byte-identical.
- `apps/mobile/src/data/flavor-options.ts` (28 lines): `familyForTag` projection over the validated bundled lexicon (tag id/label/family triples); family values are the lexicon's plain family strings — the same words the claim rows already render.
- `apps/mobile/app/(tabs)/palate.render.test.tsx` (800 lines): the `@forgetfuldrinker/domain` mock keeps `requireActual.derivePalate` (spy seam); C01-1 (L335) pins the Full state with the explicit 5.3 ornament fence (L359); 5.2's five-state matrix + failure arms + 5.1 recompute/derivation-spy re-pins must stay green.
- `apps/mobile/src/data/palate-states.test.ts` (386 lines): the 5.2 U01/U02 freeze suites (threshold policy, boundaries, copy-free output, input immutability).
- Gates on disk: `scripts/gates/check-palate-copy-thresholds.sh` (3-never / 10-whitelist `palateSharpeningLine`) and `scripts/gates/check-palate-derivation-performance.sh` — both MUST stay green and untouched; the integration wrapper's `check-*.sh` glob auto-picks them.

### Testing requirements

- **Interleave is binding:** the red families (fraction-evidence, forbidden-ornament, adjective-gate, page-local negative promotion) are committed and observed FAILING through the truncated wrappers before implementation; a committed RED scaffold counts as a freeze receipt only after at least one execution.
- **Node lane:** `scripts/dev/test-unit.sh --filter=mobile` — 5.3-UNIT-001 + content pins.
- **Render lane:** `scripts/dev/test-unit.sh --render --filter=mobile` — 5.3-COMP-001 gate arms + adjective-gate arm + 5.3-COMP-002 negative promotion + preserved 5.2/5.1 re-pins.
- **Domain regression only:** `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain` — the locked 5.1/5.2 suites stay green (E5-R07); zero domain edits intended.
- **Integration lane:** `scripts/dev/test-integration.sh` — copy gate + perf gate green/untouched; the CI-behavior remote-mutation arm stays dormant under the owner-approved Actions pause.
- Positive authoritative counts required — skipped/zero-work/missing-prerequisite/partial runs are never green. No browser/device matrix and no native/device lane in this story (Epic 5 authorizes none); component simulations never establish native claims. Never touch Story 4.1 retained receipts or `RQ-4.1` machinery.

### Project Structure Notes

- New (recommended): `apps/mobile/src/data/palate-evidence.ts` (+ co-located Node-lane test) — or an additive `palate-states.ts` extension; final naming/shape is the dev agent's under the pinned decisions above.
- Modified: `apps/mobile/app/(tabs)/palate.tsx` (inline evidence rows over the preserved 5.2 body), `apps/mobile/src/strings/en.ts` (two additive frozen cells), `apps/mobile/src/strings/content.test.ts` (verbatim pins), `apps/mobile/app/(tabs)/palate.render.test.tsx` (5.3 arms + sanctioned C01-1 re-pin with explicit reason), optionally `apps/mobile/src/data/palate-states.ts` + `palate-states.test.ts` (additive `pole` passthrough with explicit 5.3 reasons).
- NOT touched: `packages/domain` (zero edits), `packages/ui-native` (the negative-promotion oracle requires it untouched), `apps/mobile/src/data/palate-read.ts` (read seam byte-identical — verdict already present from 5.2), the shared Catalog SELECT + `RQ-4.1` machinery, Story 4.1 retained receipts, both palate gates, workflow files.

### References

- [Source: epics.md#Story-5.3] L1107–1125 — verbatim story statement, requirements grounding, interleave contract, ACs, out-of-scope (quoted byte-for-byte above).
- [Source: epics.md] L84 (FR-32), L204 (UX-DR9), L198 (UX-DR6), L138 (NFR-9), L144 (NFR-12), Epic 5 goal L1057.
- [Source: _bmad-output/test-artifacts/test-design-epic-5.md] rows 5.3-UNIT-001 (L131), 5.3-COMP-001 (L132), 5.3-COMP-002 (L149); E5-R02 (L63), E5-R07 (L73), E5-R10 (L76); NFR planning L86; coverage-plan lane note L163.
- [Source: AGENTS.md (root)] Palate derivation contract · User-facing copy gate · token-optimized protocol.
- [Source: project-context.md] Palate derivation (AD-6) · locked vocabulary & error codes · token-based styling · testing & performance rules.
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-locked-thresholds-five-data-driven-states-plan.md] previous-story intelligence: five-state body, held display-only unit + lovedCount precedent, hold rule, C01-1 ornament fence, additive read-seam widening convention.

## Dev Agent Record

### Agent Model Used

- Requested = resolved route `primary-high` (frozen per-story route); model `hf:zai-org/GLM-5.3-Flash` (synthetic/hf:zai-org/GLM-5.3-Flash); effort high. Usage/turns/wall-clock provider metrics: `null` (unavailable to the leaf). Continuation leaf after a corrupted predecessor (see Completion Notes).

### Debug Log References

- RED probes at preserved base `2c223c9` (freeze-receipt rule; the corrupted predecessor ran no evidenced wrapper loop): `scripts/dev/test-unit.sh --filter=mobile` → 417 total / 408 passed / **9 failed** (exactly U01-1…9, behavioral `RED [case]` assertion failures, 0 skipped/cancelled); `scripts/dev/test-unit.sh --render --filter=mobile` → 458 total / 445 passed / **13 failed** (exactly the 5.3 COMP arms: C01-2, C01-3, C01-4 ×7 incl. inventory, C01-5, C01-6, C02-1, C02-2 — behavioral expected/received mismatches), 34 suites total. Candidate restored byte-identical afterwards (644 insertions/63 deletions re-verified).
- GREEN loop on the candidate (all `--force` fresh executions, `Cached: 0`): `test-unit.sh --filter=mobile --force` → **419/419** (2 new CPIN tests; U01-1…9 now pass); `--render --filter=mobile --force` → **458/458**, 34/34 suites; `--filter=@forgetfuldrinker/domain --force` → **42/42** (5.1/5.2 regression untouched); `test-integration.sh` → `INTEGRATION: PASS`, 30/30 spec tests with `check-palate-copy-thresholds.sh`, `check-palate-derivation-performance.sh`, `check-externalized-strings.sh` all PASS inside the run; `pnpm exec turbo run lint typecheck build --force` → **19/19 successful, 0 cached**.
- Remediation wave 1 leaf `leaf-5-3-remediate-w1-A3` (request `epic5-loop`; parent = story orchestrator) at base `18949d99` — fresh `--force` loop, `Cached: 0` on every lane: `test-unit.sh --filter=mobile --force` → **421/421**, 40 suites (419 + exactly the 2 new arms: U01-1 cross-family membership sibling, U01-gate extended-detector sibling); `--render --filter=mobile --force` → **460/460**, 34/34 suites (458 + exactly the 2 planted disguise arms: spelled ordinal rank, neutral-carrier styled bars); `--filter=@forgetfuldrinker/domain --force` → **42/42** (5.1/5.2 regression untouched); `test-integration.sh` → `INTEGRATION: PASS`, 30/30 spec tests (`check-palate-copy-thresholds.sh`, `check-palate-derivation-performance.sh`, `check-externalized-strings.sh` PASS inside the run); `pnpm exec turbo run lint typecheck build --force` → **19/19 successful, 0 cached**. Wrapper digests: `/workspace/.git/implementation-loop-015/evidence/story-5.3-rem1-{node,render,domain,integration-turbo}.log`.

### Completion Notes List

- **Corruption continuation:** the predecessor leaf's final report was fabricated foreign content and carried no evidence; the story orchestrator preserved its uncommitted work as WIP `3f02e02`. This leaf dissolved the WIP label (`git reset --soft 2c223c9`; SHA retained in reflog as preservation evidence), re-verified the candidate against the red contract from disk line-by-line, executed the missing RED receipts itself, and re-ran the full wrapper loop fresh. No predecessor claim was trusted.
- **Verified vs reused:** reused (line-verified, then proven by fresh wrappers): `palate-evidence.ts` (315 lines; membership-set k, engine-verbatim n/pole/answered, claimAllowed ∧ pole≠null gating, `VIOLATION:` gate classes); the candidate `palate-evidence.test.ts` diff is FORMATTING-ONLY reflow (no assertion/fixture changed — diff reviewed hunk by hunk); the page diff (evidence riding the held display-only unit additively, page-zip pole passthrough over the retained derivation object, positional {pole} fill via two sequential `.replace("{pole}", fn)` calls, no tap seams); the two byte-frozen en.ts cells (em dash verified U+2014 by byte inspection) + CPIN-1/2 pins; three sanctioned 5.2 re-pins each carrying an explicit 5.3 reason (C01-1 claim-order/headline-ornament, C01-2 kept-claim fraction, C01-5 below-floor negative narrowed to the demoted subsection). Fixed/added by this leaf: nothing in production code (candidate was semantically sound); the missing Task-1 RED execution receipts; DOX clauses; story record; evidence JSON; commits.
- Zero-edit fences proven: no diff in `packages/domain`, `packages/ui-native`, `palate-read.ts`, `palate-states.ts`, package manifests/lockfile.
- `scripts/dev/test-e2e.sh smoke` not run: not in the assigned continuation loop; Epic 5 authorizes no native/device lane for this story and no acceptance claim rests on it.
- Native assistive-technology traversal, native spoken output, and representative-ARM evidence stay pending/no-claim (no device/browser lane in this story).
- **Wave disposition (2 obligations closed as classes, 3 advisories recorded):** `ornament-gate-disguise-breadth-gap` (MEDIUM, blocking) — closed as a CLASS: the `auditText` rank branch extended with spelled ordinal tokens (first…tenth) and a NEW sibling bar-height structure audit (≥2 children each carrying `style.height`, carrier names irrelevant) joined the fail-closed `auditEvidenceRendering` gate; the two planted disguise arms ("Second most poured spirit" → `VIOLATION: rank`; a neutral-carrier proportional-bars tree → `VIOLATION: chart`) stay green at the remediation base 18949d9 (review-proven mutation-in-head), so each arm is its class's proving check; the audited surface verified ordinal-free and height-free by inspection at the base (zero `height` keys in `palate.tsx`), so the extended detectors stay clean over the real re-pinned rows (inventory arm green); the state-driven count-up residual rides no serializable carrier in the static toJSON snapshot and is recorded in the test-design brief (case 8 + residual-risk row) — a parent-dispositioned residual, NOT an AC waiver. `membership-set-cross-family-row-unpinned` (MEDIUM, blocking) — closed by PINNING (no production change needed; the delivered builder already counts a cross-family entry in BOTH families' supporting sets): a Node-lane U01-1 cross-family sibling arm (one entry with smoke+oak tags, Loved, counts k in BOTH families: Smoke 2/2, Wood 1/2 — a first-family-wins mutation yields Wood loved 0 and fails) plus the render-lane fixture half: one cross-family Loved row appended to EVIDENCE_ROWS and the four composed oracles re-pinned to the ACTUAL probed engine output (14 pours; "Smoke & Earth — 5 of 7 Loved"; "Aged & Woody — 2 of 4 Loved"; "You lean Dry over Sweet (3 of 14 answered)"); every 5.3 arm consumes the constants and grep found no inline old-string arms to re-pin. Advisories recorded, NOT fixed: `cpin-red-deferred-vs-brief-order`, `emerging-state-intensity-evidence-row-render-arm-gap`, `claimallowed-family-fallback-renders-countless-claim` (the revalidation wave re-dispositions them). Zero-edit fences proven at return: no diff in `packages/domain`, `packages/ui-native`, `palate-read.ts`, `palate-states.ts`, `en.ts`, `content.test.ts`, `flavor-options.ts`, both palate gates, `scripts/gates/**`, `scripts/tests/**`, `sprint-status.yaml`, `.github/**`, manifests/lockfile.

### File List

- apps/mobile/src/data/palate-evidence.ts (NEW)
- apps/mobile/src/data/palate-evidence.test.ts (red scaffold reflow only)
- apps/mobile/app/(tabs)/palate.tsx
- apps/mobile/app/(tabs)/palate.render.test.tsx (5.3 arms preserved; 5.2 sanctioned re-pins + helper hoist)
- apps/mobile/src/strings/en.ts
- apps/mobile/src/strings/content.test.ts
- AGENTS.md (DOX pass — root palate contract 5.3 clauses)
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-evidence-honesty-claim-rows-plan.md (Dev Agent Record + task checkboxes)
- apps/mobile/src/data/palate-evidence.ts (remediation wave 1: extended rank/chart detectors + disguise-residual header note)
- apps/mobile/src/data/palate-evidence.test.ts (remediation wave 1: cross-family membership sibling + extended-gate sibling)
- apps/mobile/app/(tabs)/palate.render.test.tsx (remediation wave 1: cross-family fixture row + oracle re-pins + two planted disguise arms)
- _bmad-output/test-artifacts/test-design/test-design-story-5-3-evidence-honesty-claim-rows.md (remediation wave 1: boundary case 8 + residual-risk dispositions)
- AGENTS.md (remediation wave 1 DOX pass — first 5.3 clause gate contract extended additively)

### Change Log

- 2026-09-18: Story 5.3 implemented (evidence-honesty claim rows over the preserved 5.2 states) by continuation leaf `agent-5-3-evidence-honesty-claim-rows-20260918` after corrupted predecessor; all wrapper lanes green fresh; DOX + record updated.
- 2026-09-18: Remediation wave 1 (review wave at `18949d99`) by leaf `leaf-5-3-remediate-w1-A3`: rendering-gate disguise breadth closed as classes (spelled ordinal ranks in the rank branch; styled-bars sibling structure in the chart class — two planted proving arms that stay green at the base) and cross-family membership pinned (Node U01-1 sibling arm + render fixture row with the four composed oracles re-pinned to the actual probed engine output); 3 LOW advisories recorded; test-design boundary case 8 + residual-risk row dispositioned; worktree-root DOX gate clause extended additively; all wrapper lanes green fresh (421/421, 460/460 · 34 suites, 42/42, INTEGRATION PASS 30/30, turbo 19/19 — `Cached: 0` on every lane).


## Original story contract

As a user,
I want every interpretive statement to show its working,
so that I never have to take the app's word for anything.

**Requirements grounded:** FR-32 (every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set — `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator); percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence) · UX-DR9 (claim row built page-local until second use) · UX-DR6 (evidence-or-silence).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — fraction-evidence, forbidden-ornament, and adjective-gate tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** claims from the 5.2 states
**When** any interpretive statement renders
**Then** its evidence is inline or one tap away as a fraction of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)), and intensity rows show answered-count evidence in the frozen template "You lean {pole} over {pole} ({k} of {n} answered)", with the intensity subsection floor measured as ≥3 entries with that slider answered
**And** a rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count
**And** the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native`

**Out of scope:** claim-to-catalog navigation (5.4), milestone (5.5).
