---
baseline_commit: f044d82fbb10b0eb251ed5d2cde9f287d589d78d
---

# Story 5.4: Claim-to-Catalog Navigation

Status: in-progress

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

- [ ] Task 1: TEA ATDD red scaffolds — evidence-set filtering, visible-state-only, and non-tappable-row tests exist and FAIL before implementation (AC: 1, 2 — interleave contract)
  - [ ] Node-lane red suite (5.4-UNIT-001) for the intent module: consume-once set/take, fail-closed validation, no storage/route-param/serializer — RED through `scripts/dev/test-unit.sh --filter=mobile`
  - [ ] Render-lane red arms 5.4-COMP-001 (evidence-set filtering + visible-state-only contract + seeded-corpus equality arm) and 5.4-COMP-002 (row doorway + FR-16 continuity regression) — RED through `scripts/dev/test-unit.sh --render --filter=mobile`
  - [ ] Render-lane negative 5.4-COMP-003: intensity answered-count rows AND below-floor demoted family labels carry no pressable/handler and no fabricated filter axis
  - [ ] Freeze-receipt rule: a committed RED scaffold counts only after at least one execution (wrapper or probe)
- [ ] Task 2: Consume-once intent module (AC: 1)
  - [ ] NEW `apps/mobile/src/data/catalog-claim-intent.ts` — pure process-local cell: `setClaimIntent({ queryText, verdict: null })` / `takeClaimIntent()`; take clears atomically (consume-once); fail-closed TypeErrors on malformed payloads; no storage, no route params, no serializer; dies with the process so FR-16 relaunch-starts-empty holds by construction (runtime-accessor module precedent)
- [ ] Task 3: Palate tap affordances over the preserved 5.2/5.3 body (AC: 1, 2)
  - [ ] Tappable: every claimAllowed family claim row AND the rendered headline claim (same composition; the headline's evidence set equals the leaning family's — `headlineAllowed` IS `leaningSubsection.claimAllowed`)
  - [ ] NOT tappable: intensity answered-count rows (no filter axis fabricated), below-floor demoted family labels (not claims), all other body content
  - [ ] Tap writes `{queryText: familyLabel, verdict: null}` composed from the tapped row's HELD subsection label verbatim (never a re-derived value mid-recompute) and pushes `/(tabs)/catalog` with NO params
  - [ ] Merged-element house rule: the host control is the only accessible element carrying the frozen claim text; SR role/hint decision locked at implementation (accessibility risk tag)
  - [ ] Sanctioned re-pins: 5.3's "no tap handlers, no router pushes" render pins re-pinned with explicit 5.4 reasons (4.7→4.8 precedent), never silently edited
- [ ] Task 4: One catalog consumption point (AC: 1, 2)
  - [ ] `apps/mobile/app/(tabs)/catalog.tsx` consumes the intent ONCE at landing into the EXISTING page-local `searchText`/`verdictFilter` state through the SAME `truncateCatalogQuery` path user typing rides; zeroes the captured scroll-offset ref (newest-explicit-action wins, tab-top-scroll precedent); clears the cell atomically; no new filter pathway, no params
  - [ ] The cell is a transient delivery envelope, NOT filter state: empty after landing, no post-landing authority (post-landing mutation is inert — contract test), survives no relaunch
  - [ ] Sequencing pinned: the 4.x focus re-read commits after consumption without overwriting the fresh landing (4.4 restore-on-return-focus discipline holds)
- [ ] Task 5: Seeded-corpus exactness contract + recorded limitation (AC: 1)
  - [ ] Contract test proves exact equality between the landed set and the family's SUPPORTING set (the fraction denominator — the screen must let the user verify k-of-n) on a seeded corpus whose label geography cooperates
  - [ ] The general-corpus limitation is carried as an explicitly recorded deviation (Dev Notes below), parent-dispositioned at acceptance, never silently relabeled as exact
- [ ] Task 6: Strings — ONLY if an SR hint cell is locked at implementation (AC: 2)
  - [ ] Additive `en.ts` cell + `content.test.ts` pin; no digit tokens; the frozen 5.2/5.3 cells byte-unchanged; `check-externalized-strings.sh` and `check-palate-copy-thresholds.sh` stay green
- [ ] Task 7: Terminal loop step (loop canon)
  - [ ] Truncated wrappers green: `scripts/dev/test-unit.sh --filter=mobile` (Node lane) + `--render --filter=mobile` (render lane) + `--filter=@forgetfuldrinker/domain` (5.1/5.2 regression) + `scripts/dev/test-integration.sh`; Biome lint/format, TS typecheck, turbo build `--force`; DOX pass over changed paths; commit in the story worktree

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
- [Source: _bmad-output/implementation-artifacts/5-3-evidence-honesty-claim-rows.md] previous-story intelligence: claim-row/evidence composition, "no tap handlers, no router pushes" pins 5.4 must re-pin, house rules, freeze-receipt rule.

## Dev Agent Record

### Agent Model Used

- (create-story leaf) Route `primary-high`; requested = resolved model `synthetic/hf:zai-org/GLM-5.3-Flash`; effort: null (unavailable).

### Debug Log References

### Completion Notes List

### File List

### Change Log

- 2026-09-18: Story 5.4 context created by create-story leaf (bmad-create-story; readiness ruling encoded verbatim; sprint transition backlog → ready-for-dev).
