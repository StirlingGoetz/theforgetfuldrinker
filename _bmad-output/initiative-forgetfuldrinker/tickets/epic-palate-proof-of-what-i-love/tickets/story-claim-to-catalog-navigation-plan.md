---
ticket: 4
type: feature
status: done
baseline_revision: f044d82fbb10b0eb251ed5d2cde9f287d589d78d
---

# Story 5.4: Claim-to-Catalog Navigation

Original build status: done

<!-- Ultimate context engine analysis completed - comprehensive developer guide created -->

## Story

As a user,
I want to tap a claim and land on exactly the entries behind it,
so that every assertion is one tap from its proof.

**Requirements grounded:** FR-33 (tapping any claim opens the catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip — never hidden structured state; rows open Entry Detail normally; intensity leaning rows not tappable) · E4 dependency (claims open the filtered catalog — the named epic dependency) · FR-14/FR-15 (the catalog's own search/filter machinery carries the state).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — evidence-set filtering, visible-state-only, and non-tappable-row tests exist and fail before implementation.

## Acceptance Criteria

**Given** a rendered claim with an evidence set
**When** the claim is tapped
**Then** the catalog opens filtered to exactly the claim's evidence set, with the filter state expressed only as visible search text + verdict chip (no hidden structured state — contract test), and rows open Entry Detail normally with query-state continuity per FR-16
**And** intensity leaning rows are not tappable (negative test)

**Out of scope:** milestone suggestion (5.5).

## Tasks / Subtasks

- [x] Task 1: TEA ATDD red scaffolds — evidence-set filtering, visible-state-only, and non-tappable-row tests exist and FAIL before implementation (AC: 1, 2 — interleave contract)
  - [x] Node-lane red suite (5.4-UNIT-001) for the intent module: consume-once set/take, fail-closed validation, no storage/route-param/serializer — RED through `scripts/dev/test-unit.sh --filter=mobile` (observed RED: 5 failed of 426 — `_bmad-output/test-artifacts` freeze receipt rides `story-5.4-red-node.log`)
  - [x] Render-lane red arms 5.4-COMP-001 (evidence-set filtering + visible-state-only contract + seeded-corpus equality arm) and 5.4-COMP-002 (row doorway + FR-16 continuity regression) — RED through `scripts/dev/test-unit.sh --render --filter=mobile` (observed RED: 11 failed of 474 across both suites)
  - [x] Render-lane negative 5.4-COMP-003: intensity answered-count rows AND below-floor demoted family labels carry no pressable/handler and no fabricated filter axis
  - [x] Freeze-receipt rule: a committed RED scaffold counts only after at least one execution (wrapper or probe) — the TEA-phase wrapper RED receipts exist (`story-5.4-red-node.log`, `story-5.4-red-render.log`, `story-5.4-red-render-full.log`)
- [x] Task 2: Consume-once intent module (AC: 1)
  - [x] NEW `apps/mobile/src/data/catalog-claim-intent.ts` — pure process-local cell: `setClaimIntent({ queryText, verdict: null })` / `takeClaimIntent()`; take clears atomically (consume-once); fail-closed TypeErrors on malformed payloads; no storage, no route params, no serializer; dies with the process so FR-16 relaunch-starts-empty holds by construction (runtime-accessor module precedent)
- [x] Task 3: Palate tap affordances over the preserved 5.2/5.3 body (AC: 1, 2)
  - [x] Tappable: every claimAllowed family claim row AND the rendered headline claim (same composition; the headline's evidence set equals the leaning family's — `headlineAllowed` IS `leaningSubsection.claimAllowed`)
  - [x] NOT tappable: intensity answered-count rows (no filter axis fabricated), below-floor demoted family labels (not claims), all other body content
  - [x] Tap writes `{queryText: familyLabel, verdict: null}` composed from the tapped row's HELD subsection label verbatim (never a re-derived value mid-recompute) and pushes `/(tabs)/catalog` with NO params
  - [x] Merged-element house rule: the host control is the only accessible element carrying the frozen claim text; SR role/hint decision locked at implementation (accessibility risk tag) — decision: NO new SR hint cell (the accessible name is the composed claim text itself; Task 6 conditional not armed)
  - [x] Sanctioned re-pins: 5.3's "no tap handlers, no router pushes" render pins re-pinned with explicit 5.4 reasons (4.7→4.8 precedent), never silently edited — 4 re-pins applied (5.2 C01-5 header role, 5.3 C01-2 whole-tree no-tap, 5.3 C01-6 button census, 5.3 C02-1 onPress seam)
- [x] Task 4: One catalog consumption point (AC: 1, 2)
  - [x] `apps/mobile/app/(tabs)/catalog.tsx` consumes the intent ONCE at landing into the EXISTING page-local `searchText`/`verdictFilter` state through the SAME `truncateCatalogQuery` path user typing rides; zeroes the captured scroll-offset ref (newest-explicit-action wins, tab-top-scroll precedent); clears the cell atomically; no new filter pathway, no params
  - [x] The cell is a transient delivery envelope, NOT filter state: empty after landing, no post-landing authority (post-landing mutation is inert — contract test), survives no relaunch
  - [x] Sequencing pinned: the 4.x focus re-read commits after consumption without overwriting the fresh landing (4.4 restore-on-return-focus discipline holds)
- [x] Task 5: Seeded-corpus exactness contract + recorded limitation (AC: 1)
  - [x] Contract test proves exact equality between the landed set and the family's SUPPORTING set (the fraction denominator — the screen must let the user verify k-of-n) on a seeded corpus whose label geography cooperates
  - [x] The general-corpus limitation is carried as an explicitly recorded deviation (Dev Notes below), parent-dispositioned at acceptance, never silently relabeled as exact
- [x] Task 6: Strings — ONLY if an SR hint cell is locked at implementation (AC: 2)
  - [x] Decision: no SR hint cell is locked (the host Pressable's accessible name is the composed frozen claim text — merged-element house rule) → no additive `en.ts` cell; the frozen 5.2/5.3 cells stay byte-unchanged; `check-externalized-strings.sh` and `check-palate-copy-thresholds.sh` green
- [x] Task 7: Terminal loop step (loop canon)
  - [x] Truncated wrappers green: `scripts/dev/test-unit.sh --filter=mobile` (Node lane) + `--render --filter=mobile` (render lane) + `--filter=@forgetfuldrinker/domain` (5.1/5.2 regression) + `scripts/dev/test-integration.sh`; Biome lint/format, TS typecheck, turbo build `--force` (the integration turbo-pipeline gate runs lint/typecheck/test/build+caching); DOX pass over changed paths; commit in the story worktree

## Dev Notes

### Binding design ruling (review judges THIS ruling, not a silent weakening)

- **Tappable surfaces:** every claimAllowed family claim row AND the rendered headline claim (same composition; its evidence set equals the leaning family's). NOT tappable: intensity answered-count rows (negative test — no filter axis fabricated), below-floor demoted family labels, everything else.
- **Mechanism:** a new pure consume-once module `apps/mobile/src/data/catalog-claim-intent.ts` (set/take, process-local, no storage, no route params, no serializer). A palate tap writes `{queryText: familyLabel, verdict: null}` and pushes `/(tabs)/catalog` with NO params. `catalog.tsx` consumes it ONCE at landing into its EXISTING page-local `searchText`/`verdictFilter` state, zeroes the captured scroll offset (newest explicit action wins), clears the cell. The cell is a transient delivery envelope, not filter state: empty after landing, no post-landing authority, survives no relaunch (FR-16: relaunch starts empty).
- **"Exactly the claim's evidence set" is lawful as:** the family's SUPPORTING set (the fraction's denominator — the landed screen must let the user verify k-of-n, which the k-subset alone cannot); query := family label; chip stays All. A seeded-corpus contract test proves exact equality where label geography cooperates; the general-corpus limitation (single-substring needle cannot express family membership: "Fruit" misses Citrus/Apple & Pear, over-matches names/notes) is recorded explicitly as a deviation in this story file, never silently relabeled as exact.
- **No state-transition table** (no durability/concurrency work; concurrency=false at readiness).
- **Risk tags:** accessibility ACTIVATES (tap affordance over previously header-role text; possible new SR hint cell → externalized-strings + digit-token gates). shared-api does NOT (catalog-search.ts untouched).

### Pinned semantics

- **Evidence set = supporting set:** entries whose flavor tags resolve to the family under the SAME caller-injected `familyForTag` the derivation consumed (membership set; retired/unknown tags contribute nothing); n = the subsection's observations from the locked 5.1 derivation; k = the Loved subset. The landed screen must let the user verify k-of-n — filtering to the k-subset alone would hide part of the cited evidence.
- **Chip stays All:** the evidence set is the n supporting rows (the leaning's basis); chip=Loved would filter to the k subset. The alternative reading was considered and rejected.
- **Hidden-state prohibition targets the FILTER STATE** (the ongoing determinant of the list). The intent cell is a transient delivery envelope — written once, consumed once, empty after landing, no post-landing authority, carries nothing the visible controls do not display.

### Verified repo facts (read before writing — do not re-derive)

- `apps/mobile/app/(tabs)/palate.tsx` (489 lines) holds the 5.2/5.3 body: evidence rows are display-only today — NO tap handlers, NO router pushes (5.3-pinned; 5.4 adds the affordances and must re-pin those suites with explicit 5.4 reasons). `palate-patterns`/`palate-tallies` structural separation, recompute-on-every-open with epoch stale suppression, and the hold rule stay byte-green.
- `apps/mobile/src/data/palate-evidence.ts` (376 lines): family fraction k/n and intensity inputs; below-floor subsections produce NO row (evidence-or-silence). `apps/mobile/src/data/palate-states.ts`: family subsections carry `subsection.family` — the label word the tap composes into the query.
- `apps/mobile/src/data/catalog-search.ts` (82 lines): `filterCatalogRows` (single-substring containment over display-ready facts, order-preserving prefix), `truncateCatalogQuery`, `CATALOG_QUERY_MAX_LENGTH = 120` — FROZEN, untouched by this story.
- `apps/mobile/app/(tabs)/catalog.tsx` (706 lines): page-local `searchText`/`verdictFilter` state, captured scroll-offset ref zeroed by the tab-top-scroll callback, 4.x focus re-read with stale suppression, FR-16 session continuity, FR-17 four-state matrix — the consumption point rides these existing seams only.
- Size watch (no standing file-size gate exists): palate.tsx +40–70 lines expected; catalog.tsx +25–45; new intent module ~60–90; en.ts +0–2 cells; 2–3 new test suites.

### Failure modes watch list

- Hidden structured state: the intent cell consulted after landing, or a route param/storage/serializer introduced — authority probe fails closed.
- Landing without visible state materializing, or set through a different path than typing — consumption must ride `truncateCatalogQuery` exactly.
- Stale scroll: consumed landing renders at the previously captured offset — the offset ref must be zeroed.
- Focus re-read racing the handoff; non-tappable regression (intensity rows/below-floor labels becoming pressable); headline tappable without claimAllowed (invents a claim); FR-16 relaunch regression (intent surviving process death); stale tap composing from a mid-recompute value; 5.3 freeze-suite breakage.

### Testing requirements

- Interleave is binding: the red families (evidence-set filtering, visible-state-only, non-tappable-row) are committed and observed FAILING through the truncated wrappers before implementation; freeze-receipt rule applies.
- Node lane: 5.4-UNIT-001 intent module + catalog 4.x regressions. Render lane: 5.4-COMP-001/002/003 + preserved 5.2/5.3 re-pins with explicit 5.4 reasons. Domain regression lane green (zero `packages/domain` edits). Integration lane: copy gates stay green.
- E5-JOURNEY-001 composed journey rides the render lane (seeded pours → palate → claim tap → filtered catalog → entry detail round trip). No device/browser lane in this story; `5.4-E2E-001` smoke belongs to the close orchestrator's full gate. Native assistive-technology traversal and representative-ARM evidence stay pending/no-claim.

### Project Structure Notes

- New: `apps/mobile/src/data/catalog-claim-intent.ts` (+ co-located Node-lane test). Modified: `apps/mobile/app/(tabs)/palate.tsx`, `apps/mobile/app/(tabs)/catalog.tsx`, optionally `apps/mobile/src/strings/en.ts` + `content.test.ts` (additive, no digit tokens), test scaffolds.
- NOT touched: `catalog-search.ts`, `catalog-read.ts`, `palate-read.ts`, `palate-evidence.ts`, `palate-states.ts`, `packages/domain`, `packages/ui-native`, the shared Catalog SELECT + RQ-4.1 machinery, workflow files. No schema/migration change, no new dependencies.
- Dependency note: 5.3 (Evidence Honesty & Claim Rows) is the bound dependency — done; PR 661 landed 4d1add2. Epic 5 is already `in-progress` — do NOT touch the epic status.

### References

- [Source: epics.md#Story-5.4] L1127–1144 — verbatim story statement, requirements grounding, interleave contract, ACs, out-of-scope (quoted byte-for-byte above).
- [Source: epics.md] Epic 5 goal L1057; epic dependencies L299 (E4 → E5: claims open filtered catalog); FR-33/FR-14/FR-15.
- [Source: .git/implementation-loop-015/evidence/story-5.4-readiness.json] — full design rationale, tappable-surface ruling, exactness analysis, change surface, failure modes, parent disposition.
- [Source: AGENTS.md (root)] Catalog listing contract · Palate derivation contract · User-facing copy gate · token-optimized protocol.
- [Source: project-context.md] Architecture & navigation (catalog search scope, one-way deps) · testing & performance rules · locked vocabulary & error codes.
- [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-evidence-honesty-claim-rows-plan.md] previous-story intelligence: claim-row/evidence composition, "no tap handlers, no router pushes" pins 5.4 must re-pin, house rules, freeze-receipt rule.

## Dev Agent Record

### Agent Model Used

- (create-story leaf) Route `primary-high`; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; effort: null (unavailable).
- (implementation leaf) Route `primary-high`; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; executor: opencode; effort: null (unavailable).

### Debug Log References

- RED freeze receipts (TEA phase, pre-implementation): `/workspace/.git/implementation-loop-015/evidence/story-5.4-red-node.log` (426 tests, 5 failed), `story-5.4-red-render.log` + `story-5.4-red-render-full.log` (474 tests, 11 failed, 2 suites).
- Implementation lanes: `story-5.4-impl-node.log` (426/426), `story-5.4-impl-render.log` (474/474), `story-5.4-impl-domain.log` (42/42, turbo-cached — zero domain edits), `story-5.4-impl-integration.log` (INTEGRATION: PASS).
- Integration materialization: the worktree lacked the gitignored installer-generated `.opencode/commands/` + `.agents/skills` (untracked generated state, present in the canonical environment); copied from the main workspace to satisfy `test-bmad-toolchain.sh` prerequisites — ignored paths, never committed.
- Render-lane reds needing VERBOSE were not needed: both post-implementation failures were diagnosed from the digest (C02-1 seam-proof method; J01-2 scaffold reset inconsistency).

### Completion Notes List

- NEW `apps/mobile/src/data/catalog-claim-intent.ts` (49 lines): zero-import process-local consume-once cell; `setClaimIntent` validates fail-closed (plain object, nonblank string `queryText`, `verdict` exactly null — nothing stored from a rejected write), stores a clean `{queryText, verdict: null}` copy last-write-wins; `takeClaimIntent` delivers once and clears atomically. No storage/route/serializer surface (U01-4 source scan green).
- `palate.tsx` (489 → 548): every claimAllowed family claim row and the rendered headline claim is now a host `Pressable` (`accessibilityRole="button"`, `accessibilityLabel` = the composed frozen claim text, inner Text `accessible={false}` — merged-element house rule; composed text and styles byte-unchanged; the 5.3 `accessibilityRole="header"` on the claim Text yields to the button host). Tap composes `{queryText: subsection.family, verdict: null}` from the HELD decision (closure over the rendered held subsection — mid-recompute-safe) via `setClaimIntent`, then `router.push("/(tabs)/catalog")` with NO params. Intensity rows, below-floor demoted labels, and all other body content stay non-tappable. Test seams added: `palate-claim-{family}` / `palate-headline-claim` testIDs.
- `catalog.tsx` (706 → 724): ONE consumption point at the top of the focus effect (mount/focus, the 4.4 precedent) — `takeClaimIntent()` drains the cell every landing; a present payload enters `searchText` through the EXISTING `onSearchTextChange` (`truncateCatalogQuery`) path, `verdictFilter` untouched (payload verdict always null → chip stays All), `scrollOffsetRef` zeroed (newest-explicit-action wins); empty takes are no-ops (C02-2's 211-offset restore proves it); T9 trials drain without applying.
- Sanctioned re-pins (explicit 5.4 reasons in-test): 5.2 C01-5 (at-floor claim: header→button role), 5.3 C01-2 (whole-tree no-tap → pressability probe narrowed to the tallies), 5.3 C01-6 (patterns button census = one per claimAllowed row), 5.3 C02-1 (onPress seam → structural one-button-per-family-container + behavioral press). All other 5.1–5.3 freeze suites byte-green.
- Scaffold corrections (recorded, never silent): J01-2's `__control.reset()` erased the journey's first hop its own expectation pins — reset removed with a recorded comment (the arm was RED before that line, so the sequencing was never exercised); C02-1's re-pin originally spied `props.onPress` in the JSON tree, but function props are not serialized there — proven structurally+behaviorally instead; `ProbeNode.props` gained the `children` key and the two 5.4 `navRow` helpers gained the locked verdict-union type (the committed scaffolds carried latent typecheck errors the integration lane exposed).
- Task 6 conditional: NOT armed — no SR hint cell; the accessible name is the composed claim text itself (no new copy, no digit tokens, `en.ts`/`content.test.ts` untouched).
- Recorded deviation (binding ruling, parent-dispositioned): the landed set equals the family's SUPPORTING set exactly only where label geography cooperates (C01-3's seeded corpus); a single-substring needle cannot express family membership in the general corpus (Fruit-class families missed, confusable text over-matches) — carried as an explicitly recorded limitation, never relabeled as exact.
- Size watch: palate.tsx +59 (within +40–70), catalog.tsx +18 (under +25–45), intent module 49 lines (under 60–90), zero en.ts cells.
- Evidence honesty: no native/device/AT/ARM claims; `5.4-E2E-001` smoke stays the close orchestrator's pending arm; the pressability probes are render-lane structure/behavior evidence only.

### File List

- apps/mobile/src/data/catalog-claim-intent.ts (NEW)
- apps/mobile/app/(tabs)/palate.tsx
- apps/mobile/app/(tabs)/catalog.tsx
- apps/mobile/app/(tabs)/palate.render.test.tsx
- apps/mobile/app/(tabs)/catalog.render.test.tsx
- AGENTS.md (root DOX — Palate derivation contract 5.3 clause superseded by the 5.4 tappable-claims + consume-once envelope contract)
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-palate-proof-of-what-i-love/tickets/story-claim-to-catalog-navigation-plan.md
- _bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml

### Change Log

- 2026-09-18: Story 5.4 context created by create-story leaf (bmad-create-story; readiness ruling encoded verbatim; sprint transition backlog → ready-for-dev).
- 2026-09-19: Story 5.4 implemented by the dev-story leaf (bmad-dev-story): consume-once claim-intent envelope, palate claim tap affordances (claims + headline, merged-element host), single catalog landing consumption point, 4 sanctioned re-pins, 3 recorded scaffold corrections, DOX pass; all four wrapper lanes green.

### Remediation Wave 1 (w1, 2026-09-19)

All four blocking review obligations fixed as classes; every plant reverted (final tree plant-free, verified by source scan); falsifiability receipts recorded per obligation:

1. **claim-landing-leaves-nonall-verdict-chip (HIGH)** — `catalog.tsx` drain now ASSIGNS `verdictFilter := null` (the payload's required always-null verdict is an assignment composing the landed state, never leave-untouched): a retained FR-16 chip can no longer intersect the claim's supporting n-set. Envelope validation unchanged. Honesty residue fixed in the drain comment, the `catalog-claim-intent.ts` payload header, and the root AGENTS.md 5.4 bullet. Falsifiability: new arm `5.4-COMP-001 C01-6` (tap Loved → land `{queryText: Fruit, verdict: null}` → assert chip All + full family set incl. e4) RED at start HEAD (received the whole-batch Loved k-subset `[e1,e2,e3,e5,e6]` + All unselected), GREEN after the fix.
2. **pressability-probe-blind-to-pressable-tap-targets (HIGH)** — the impossible `type === "Pressable"` probe half removed (react-test-renderer toJSON serializes host nodes only; RN 0.86.2 Pressable destructures `onPress`); the synthetic planted-teeth arms replaced with REAL-TREE teeth: dispatch-real `fireEvent.press` on the intensity answered-count row and the below-floor demoted label asserting ZERO router pushes AND ZERO envelope writes, plus zero-button-role censuses over the tallies and demoted container. Falsifiability: with a real Pressable wired around the intensity row at start HEAD the whole lane stayed green (89/89 targeted — blindness), and the new arms FAILED under the same plant (dispatch pushed `/(tabs)/catalog`; tallies census 0 vs 1) then PASSED after revert.
3. **claim-tap-touch-target (MEDIUM)** — both claim Pressables carry `minHeight` from `platformConstants.tapTarget` (44pt/48dp, catalog-row precedent) with content centering; composed text/styles ride the child Text unchanged. Falsifiability: new arm `5.4-REM-001 T01-1` pins the serialized host style; RED at start HEAD (received `undefined` vs 44 — the bare line box), GREEN after the fix.
4. **headline-tap-composition-unpinned (MEDIUM)** — `C01-4` extended to land the Catalog after the HEADLINE press and pin the landed field (= leaning family label, never the composed sentence) + chip All + full family set, mirroring the held-label arm. Falsifiability: with the headline onPress composing the sentence itself, the arm FAILED on the landed field while the push-only half stayed green; GREEN after revert. The test-design doc's planned case already stated the SAME-composition requirement — no doc misstatement, no edit.

LOW advisories: `non-cooperative-family-landing-unpinned` fixed (new arm `C01-1b`: tapping the Smoke & Earth claim row lands the frozen no-results state — the recorded limitation observable for the very row the fixture renders); `citrus-limitation-arm-premise-unguarded` fixed (premise guard inside C01-3 via the bundled lexicon projection: flavor-citrus → family Fruit with a label case-folded lacking the word); `negative-probe-real-tree-teeth-unproven` subsumed by obligation 2 (the behavioral+census teeth ARE the real-tree proof; the synthetic probe node is deleted).

Wrappers after changes: render lane 34 suites / 477 tests green (474 + 3 new arms); node lane 426/426 green (41 suites); biome check clean on touched files (pre-existing warnings unchanged); `tsc --noEmit` clean. Root AGENTS.md Palate-derivation 5.4 bullet updated (chip assignment + tap-target floor + real-tree negative evidence).


## Original story contract

As a user,
I want to tap a claim and land on exactly the entries behind it,
so that every assertion is one tap from its proof.

**Requirements grounded:** FR-33 (tapping any claim opens the catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip — never hidden structured state; rows open Entry Detail normally; intensity leaning rows not tappable) · E4 dependency (claims open the filtered catalog — the named epic dependency) · FR-14/FR-15 (the catalog's own search/filter machinery carries the state).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — evidence-set filtering, visible-state-only, and non-tappable-row tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a rendered claim with an evidence set
**When** the claim is tapped
**Then** the catalog opens filtered to exactly the claim's evidence set, with the filter state expressed only as visible search text + verdict chip (no hidden structured state — contract test), and rows open Entry Detail normally with query-state continuity per FR-16
**And** intensity leaning rows are not tappable (negative test)

**Out of scope:** milestone suggestion (5.5).
