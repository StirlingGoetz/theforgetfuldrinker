---
runScope: story
runKey: story-forgetfuldrinker--e4-s4
storyId: '4.4'
storyKey: !!str forgetfuldrinker--e4-s4
ticketRef: 4.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s4.md
workflowStatus: completed
workflowType: testarch-atdd
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: step-05-validate-and-complete
lastSaved: '2026-09-15'
generatedTestFiles:
  - 'apps/mobile/app/(tabs)/catalog.render.test.tsx'
  - 'apps/mobile/src/data/catalog-read.atdd.test.ts'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-4-query-state-continuity-catalog-states.md'
  - '_bmad-output/implementation-artifacts/4-4-query-state-continuity-catalog-states.md'
  - '_bmad-output/planning-artifacts/epics.md'
  - 'AGENTS.md'
  - '_bmad/tea/config.yaml'
  - 'apps/mobile/app/(tabs)/catalog.tsx'
  - 'apps/mobile/src/strings/en.ts'
  - 'apps/mobile/src/data/catalog-read.ts'
  - 'apps/mobile/src/data/catalog-search.ts'
  - 'apps/mobile/src/__mocks__/expo-router.ts'
  - 'packages/domain/src/errors.ts'
  - 'packages/ui-native/src/components/quiet-error.tsx'
  - '_bmad-output/test-artifacts/atdd-checklist-4-3-verdict-filter.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-4-query-state-continuity-catalog-states.md
  storyId: '4.4'
  storyKey: 4-4-query-state-continuity-catalog-states
  storyFile: _bmad-output/implementation-artifacts/4-4-query-state-continuity-catalog-states.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-4-query-state-continuity-catalog-states.md
resolvedSources:
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-4-query-state-continuity-catalog-states.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-4-query-state-continuity-catalog-states.md
  status: resolved
- original: _bmad-output/implementation-artifacts/4-4-query-state-continuity-catalog-states.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-query-state-continuity-catalog-states-plan.md
  status: resolved
- original: _bmad-output/planning-artifacts/epics.md
  current: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: apps/mobile/app/(tabs)/catalog.tsx
  current: apps/mobile/app/(tabs)/catalog.tsx
  status: resolved
- original: apps/mobile/src/strings/en.ts
  current: apps/mobile/src/strings/en.ts
  status: resolved
- original: apps/mobile/src/data/catalog-read.ts
  current: apps/mobile/src/data/catalog-read.ts
  status: resolved
- original: apps/mobile/src/data/catalog-search.ts
  current: apps/mobile/src/data/catalog-search.ts
  status: resolved
- original: apps/mobile/src/__mocks__/expo-router.ts
  current: apps/mobile/src/__mocks__/expo-router.ts
  status: resolved
- original: packages/domain/src/errors.ts
  current: packages/domain/src/errors.ts
  status: resolved
- original: packages/ui-native/src/components/quiet-error.tsx
  current: packages/ui-native/src/components/quiet-error.tsx
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-4-3-verdict-filter.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s3.md
  status: resolved
---

# ATDD Checklist — Story 4.4: Query-State Continuity & Catalog States

**Date:** 2026-09-15

**Author:** Stirling / BMad TEA (fresh leaf, single skill `bmad-testarch-atdd`, sequential mode — leaf cannot delegate)

**Primary levels:** Jest/RNTL component (folded L1 host per the brief's seam rule), real SQLite integration (L3), static/copy pins, instrumented-device handoff (L4 pending)

## Story and acceptance coverage

The Catalog must gain FR-16 in-session continuity (query, verdict filter, and scroll offset survive drill-in round trips in page-local memory and die with the process) and FR-17's four Catalog states (no-results, empty-catalog, read-error via the 2.2-shared QuietError, and the contractual no-loading/no-pull-to-refresh absence), plus the DS-spec'd `cta-button`'s first use — consuming 4.1/4.2/4.3's shipped page verbatim and leaving the read seam, row anatomy, and chrome untouched.

| Acceptance criterion | Planned scaffolds | Status at scaffold |
|---|---|---|
| AC1a search text + filter restored after round trip | 4.4-C01 (+ B01 pending) | C01 RED (executed) |
| AC1b scroll position restored on Back | 4.4-C01, U02 (+ B01 pending) | C01 RED (executed); U02 guard green |
| AC1c relaunch starts from calm default | 4.4-C02+U03 (+ B01 pending) | guard green (state already page-local; family RED via C01) |
| AC2 no-results + one-tap full recovery + ＋ present | 4.4-C03, C06 | C03 RED (executed); C06 guard green |
| AC3 empty-catalog + cta-button first use + quiet link + ＋ | 4.4-C04, C09, G01 | C04 RED (executed); **C09 deferred to DEV Task 3 (timing below)**; G01 guard green |
| AC4a read error + code never rendered | 4.4-C05, I01 | C05 RED (executed); I01 guard green |
| AC4b log action still available in read-error | 4.4-C05, C03b, C06 | guards green |
| AC4c no loading state and no pull-to-refresh | 4.4-C06 | guard green |

Coverage: 4/4 AC clauses + 8/8 frozen strings (six proposed NEW keys pinned as byte oracles, two consumed cells pinned byte-exact) + both cta-button variants mapped (empty-state consumed at page level here; page-action at component level via deferred C09).

## L1 seam decision (brief-required handoff)

**L1 folds into L2 (default host).** The brief's seam rule makes the L2 fold the default host "with explicit negative-control matrices" unless review extracts a pure derived-state/continuity module — no extraction has occurred (no production change exists at scaffold time), so U01 and U02 are exercised at L2 in the render describe and **U03 is folded into C02's negative-control assertions** exactly as the brief's cross-mount-persistence section prescribes. No `catalog-states.atdd.test.ts` was created; if review later extracts the module, U01–U03 move there without changing their assertions.

## E3-A6 SR matrix acknowledgment

The Story 4.4 screen-reader/exposure matrix was frozen in the test brief before the first RED (no-results body + distinct [Clear search & filters] name; empty-state reading order heading → body → CTA → quiet link with distinct names; [Try again] semantics; no-fabricated-announcement / no-loading-chatter negatives; restored-controls silence). These scaffolds assert that matrix at the RNTL census level only; native TalkBack/VoiceOver traversal stays pending/no-claim (4.4-B01).

## Active RED scaffolds

Following the 4.1/4.2/4.3 sibling convention and the repo's freeze-receipt rule (E3-A5), the behavioral REDs are **deliberately active, not `test.skip()`** — the skill template's skip-scaffold default is superseded by the repo contract that a committed-but-never-executed scaffold is not a freeze receipt and that skip/import/compile failures are not accepted REDs. Each failure below is an acceptance assertion against the current 4.3-era page (no restore machinery, no state containers, no cta-button, no deep link, no scroll listener), not a parser, compiler, fixture, or runner failure.

### Jest/RNTL — `apps/mobile/app/(tabs)/catalog.render.test.tsx` (extended, new "Story 4.4 query-state continuity & catalog states acceptance" describe; 4.1/4.2/4.3 describes untouched — only the shared import lines widened additively)

Behavioral REDs (executed, failing for the right reason):

- `4.4-C01` — doorway round trip (ID-only `push("/entry/fixt-a")` recorded, screen stays mounted) with query "ardbeg" + Loved filter + scroll capture at y=137; on return focus the re-read fires under stale suppression and the controls are already back — but **RED**: `expect(jest.fn()).toHaveBeenCalledWith({"animated": false, "offset": 137})` fails because the 4.3-era page has no `onScroll` capture, no offset ref, and no restore-on-return.
- `4.4-C03` — zero-match AND (Loved × "zzzz") renders calm zero rows — **RED**: `Unable to find an element with text: No matches — try a different search or clear the filter.`; green-phase remainder pins the byte oracle, the distinct key (never sharing `catalogSearchClearLabel`), and one-tap full recovery (query AND filter AND keyboard AND top, zero re-reads, zero announcements).
- `4.4-C04` — zero-row store — **RED**: `Unable to find an element with text: Nothing here yet`; green-phase remainder pins heading→body reading order (Text-node order), the four byte oracles, the distinct-key byte-identical [Log a pour] CTA → `push("/log/new")`, the quiet link → exactly `push("/settings")`, and T6 dominance (empty-catalog over an active query+filter with controls retained).
- `4.4-C05` — mocked seam rejection — **RED**: `Unable to find an element with text: Couldn't load your record.` (the interim silent `.catch` swallows the rejection into empty rows); green-phase remainder pins shared-QuietError consumption (message/action, no `code` prop), code-never-rendered, retained controls, exactly-one re-read on [Try again], success resuming precedence, failure persisting calmly with no auto-retry.
- `4.4-C07b` — with an active query — **RED**: `Expected: "function" / Received: "undefined"` — the FlatList carries no `onScroll` at all; green-phase remainder pins listener identity across query-only, filter-only, offset-restore, and state-only updates with no repeated projection.

Guards (green at scaffold, recorded as guards — never faked into REDs):

- `4.4-C02+U03` — same-runtime unmount→remount (no `resetModules`) starts calm default (empty query, All selected, full list, no non-zero offset restore, empty `__control.calls` = no storage/route-param/serializer persistence channel, one fresh read per mount). U03's no-persistence fold lives here by the brief's explicit instruction.
- `4.4-C03b` — the ＋ log action stays present in the no-results, empty-catalog, and read-error precursors as untouched group chrome (GroupLayout arm; covers C03's/C04's ＋ clauses and AC4b).
- `4.4-C06` — negative census across populated, no-results, empty-catalog, and read-error precursors: no `ActivityIndicator`, no `RefreshControl`, no `refreshControl` prop, no progressbar, no skeleton/toast testIDs, no raw code, no fabricated announcement (with a vacuity-guard probe).
- `4.4-C07a` — inherited callback stability with an active query AND filter across query-only, filter-only, and param-only updates; no repeated display projection.
- `4.4-C08` — authorized-trial harness preservation: default-state precondition (offset 0 / empty query / null filter), byte-compatible FlatList prop set under trial params, continuity no-op on the trial round trip, ID-only doorway, sole page-level chrome (the 512-row receipt/marker path stays pinned by the untouched 4.1 suites).
- `4.4-U01` — derived-precedence negative-control matrix at L2: populated shows no non-populated copy; no-results cell never borrows empty-catalog copy; empty-catalog dominates an active query (never "No matches"); read-error dominates both empty-catalog and no-results copy; controls never mutate across the walk; degenerate input never throws. (Load-bearing the moment any container lands.)
- `4.4-U02` — continuity-ordering suppression negatives: tab-top-scroll registry still owns its channel and offset 0; trial-shaped, read-error-shaped, and empty-list-shaped returns never restore a non-zero offset. The positive ordering pins live in C01 per the brief's fold.

### Node read-seam guards — `apps/mobile/src/data/catalog-read.atdd.test.ts` (extended, new "Story 4.4 catalog states + continuity data acceptance" describe; 4.1–4.3 describes untouched — one import line widened additively)

- `4.4-I01` (protective, green at scaffold): real migrated `node:sqlite` fault injection — the read rejects (never resolves empty, never swallowed) through exactly one batched query attempt; the SELECT stays byte-identical to the 4.1/4.2/4.3 anchored pin (zero new predicates/columns); the store-read failure identity is domain-owned and consumed (connection.ts imports exactly `ERR_STORE_READ_FAILED` from `@forgetfuldrinker/domain`, zero quoted literals).
  - **Recorded I01 oracle decision:** the story fence keeps `catalog-read.ts` unchanged ("read failure already rejects the promise; the page's handling is 4.4's"), so a `code === ERR_STORE_READ_FAILED` attachment at `readCatalogRows` would require a forbidden seam change and could never be green at scaffold — contradicting the brief's guard list which places I01 in the may-be-green class. The guard therefore pins rejection **propagation** + the **domain-owned identity consumed, never re-declared** + census/SELECT-unchanged; the page-level raising of the identity is C05's mocked-rejection arm (L2), and L3 never asserts presentation.
- `4.4-G01` (protective, green at scaffold): the consumed `errorStoreRead`/`errorStoreReadAction` pair stays byte-exact (never re-added); the existing Catalog copy cells stay byte-identical (search ×5, filter ×6, heading); `catalogPlaceholderBody` is still present pending DEV's explicit recorded fate decision; the page source contains no hard-coded 4.4 copy (the frozen quartet can only arrive through the string table). The six ADDITIVE cells are the DEV step's to land — their byte oracles are pinned at L2 through the loose-record accessor, so G01 completes with DEV without weakening.

## Component suite timing decision (brief-required receipt entry)

**`packages/ui-native/src/components/cta-button.render.test.tsx` (4.4-C09) is NOT created in this pass.** Per the brief: it cannot behaviorally fail before the component exists (an import failure is not an accepted RED), it is created in the DEV step alongside `cta-button.tsx` per the repo convention that all ten DS components ship component+render-test together, and its first execution is part of Task 3's freeze. The pre-implementation RED gate for AC3 is **C04's behavioral absence** (executed above). The DS-spec assertions C09 must carry: copy-free, both variants (empty-state centered/below-statement; page-action in-flow), token styling, ≥44pt/48dp target, exactly-one-primary-per-screen, no invented variants/icons/urgency.

## Data factories / fixtures / mocks

No new fixture files: the describe reuses the file's module mocks (`readCatalogRows` jest.fn resolvable/rejectable, `projectCatalogRows`, harness seed double), the `__control` expo-router double (focus model + `routerCalls`), `FlatList.prototype.scrollToOffset` / `Keyboard.dismiss` / `AccessibilityInfo.announceForAccessibility` spies, and the module-level 3-row verdict corpus (`fixtureRows`: Loved/Liked/Fine; "ardbeg" matches exactly fixt-a). No production seam, no testID, and no en.ts change is required by the scaffolds (byte oracles use the typed-loose accessor; the six additive cells are DEV's to land under the proposed key names `catalogNoResultsBody`, `catalogNoResultsClearAction`, `catalogEmptyHeading`, `catalogEmptyBody`, `catalogEmptyLogCta`, `catalogEmptyRestoreLink` — one key per control, A11Y-3.2-01).

## RED execution receipt (E3-A5 freeze receipt)

Frozen pre-scaffold HEAD: `1f2b5fa5bae8ef4af56991127bec6e6fb604c415` (branch `agent/4-4-query-state-continuity-20260915`). Production source files were not modified in this pass (only the two test files; shared import lines widened additively). Full machine receipt: `atdd-red-evidence-story-4-4-query-state-continuity-catalog-states.json`.

| Wrapper (final recorded state) | Result | Positive discovery | Named REDs |
|---|---|---|---|
| `scripts/dev/test-unit.sh --filter=mobile` | exit 0 (green) | 339 tests, 30 suites; 339 pass, 0 fail (baseline 337 + I01 + G01) | — |
| `scripts/dev/test-unit.sh --render --filter=mobile` | expected exit 1 | 332 tests, 31 suites; 327 pass, 5 fail; 1 failed suite (`catalog.render.test.tsx`) | C01, C03, C04, C05, C07b |

Observed RED reasons (all behavioral, none import/compile/skip/zero-work):

- C01: `expect(jest.fn()).toHaveBeenCalledWith(...)` — `Expected: {"animated": false, "offset": 137}` — no scroll capture, no offset ref, no restore-on-return.
- C03: `Unable to find an element with text: No matches — try a different search or clear the filter.`
- C04: `Unable to find an element with text: Nothing here yet`
- C05: `Unable to find an element with text: Couldn't load your record.`
- C07b: `expect(received).toBe(expected)` — `Expected: "function"` / `Received: "undefined"` (no `onScroll` prop).

Execution notes (recorded honestly):

- The FIRST render run additionally showed nine one-off 15-second timeouts in unrelated suites (`S2-home-chrome`, 3.2-COMP-001, 3.3-COMP-001, 3.4-COMP-001, 3.5-C01, 3.8-C01, 3.8-R1, 3.9-C01, 4.1-C01) plus one scaffold-oracle defect in `4.4-C02+U03` (two test-helper bugs: `fireScroll`/`listIds` read the shared `view` variable before the first render was assigned to it — test bugs, not missing behavior; C02+U03 is a guard, so no behavioral RED receipt was invalidated). Flake-vs-cause was proven by the immediate re-run with the identical scaffolds: exactly the 5 named REDs, zero timeouts, 13 s wall clock (vs 77 s). The scaffold-oracle defect was corrected in the same pass and the recorded wrapper run above is post-fix (the 4.3 sibling precedent's correction class).
- The Node lane ran green at both intermediate and final states; the recorded final run is at the final scaffold state.
- Authoritative per-test evidence: full wrapper streams at `apps/mobile/.turbo/turbo-test.log` and `apps/mobile/.turbo/turbo-test$colon$render.log` (local run products, not committed evidence artifacts). All 5 RED names appear as failing entries; the 12-test describe + count math (332 = 320 baseline + 12) and the Node lane's 339 = 337 + 2 prove positive discovery of every scaffold.

Freeze-receipt status (E3-A5): all 14 scaffolded cases (12 L2 + 2 L3) were executed at least once through the wrappers above — this checklist is a valid freeze receipt. Nothing is committed-but-never-executed.

## Red → green handoff (DEV)

1. Capture the scroll offset into a ref via a referentially stable `onScroll` (callback-stability clause extends to scroll listeners) and restore it on Back-return focus after the stale-suppressed re-read commits, `scrollToOffset({offset, animated:false})`, suppressed during trials/tab-top-scroll/read-error/empty list — C01 + C07b turn green.
2. Add the six byte-exact additive cells to `en.ts` under the proposed key names (or finalize names and re-pin the L2 oracles with an explicit reason) and record `catalogPlaceholderBody`'s fate + re-pin the 4.1-C06 line-313 absence pin with an explicit 4.4 reason — G01 completes.
3. Add the no-results container (frozen body + [Clear search & filters] one-tap full recovery) — C03 turns green.
4. Ship `cta-button.tsx` + `cta-button.render.test.tsx` (C09, DS spec verbatim) and consume the empty-state variant in the empty-catalog container (heading/body/CTA/quiet link, `/settings`-only deep link) — C04 turns green.
5. Replace the interim silent catch with the read-error state (shared `QuietError`, consumed pair, single-re-read retry) — C05 turns green; all U01/U02/C06/C03b negative controls stay green.
6. Re-run both recorded wrappers after each bounded group; then `scripts/dev/test-integration.sh` before completion. No production diff to `catalog-read.ts`/`catalog-search.ts`/`quiet-error.tsx`/`verdict-selector.tsx` is permitted (any diff invalidates this brief and these receipts).

## Validation and boundaries

- No `.only`, skip, optional assertion, hard wait, raw network, or tautological expectation is present; positive discovered counts prove both scaffold files executed and all 14 planned IDs are accounted for in runner logs.
- Cheap gates re-run at the scaffold tree: `check-externalized-strings.sh`, `check-skeleton-shape.sh`, `check-import-boundaries.sh`, `check-purity.sh` — all PASS; Biome check on both touched files: 0 errors (warnings are the pre-existing tolerated `noNonNullAssertion` test class).
- Pending/no-claim obligations untouched: `4.4-E2E-001` native round trip + relaunch (B01), native assistive-technology traversal, representative-ARM cold-start, `RQ-4.1` 500+ row 60 fps. Component, emulator, and synthetic output never establish them; nothing is waived.
- DOX: no child AGENTS.md exists under `apps/`, `packages/`, or `_bmad-output/` (verified); root `AGENTS.md` remains unchanged — the Catalog listing contract's continuity + four-state amendment and the cta-button first-use note are the story implementation's DOX obligation (DEV), not this scaffold pass's.

**Generated by:** BMad TEA Agent — Test Architect Module (`bmad-testarch-atdd`, sequential mode)
