---
ticket: 4
type: feature
status: done
baseline_revision: 4dae90d1094bbf0162268fbaf2b3e8ab4063591b
---

# Story 3.4: Adaptive Origin Selection

Original build status: done

## Story

As Drew,
I want origin choices that match the spirit type, pre-selected where the taxonomy makes it obvious,
so that origin capture is one tap or none.

## Requirements Coverage

- FR-5: Origin selection from an option set keyed to Spirit Type per the Glossary taxonomy, shipped as the bundled `origin-options.json` (scotch → region set incl. Islands; bourbon/rye/american_single_malt → style trio; rum → country set + Agricole style chip + Other; irish/japanese/canadian → country sets; world_whisky/other → free kind, empty options). Pre-selected country for Irish/Japanese/Canadian types (tap to change); re-tap deselects an origin chip.
- FR-24 parity: type re-key re-keys the origin option set; a now-invalid origin selection is cleared **visibly** (selection lifts in view, never silently) and screen-reader-announced with the frozen copy "Origin options changed. Previous origin cleared." — verbatim, founder-level change control. The capture-mode re-key behaves consistently with the edit-mode re-key contract (shared).
- NFR-12: accessibility floor — tap targets ≥ 44×44pt / 48×48dp, WCAG AA contrast on the dark baseline, color never the sole state signal, announced dependent-field re-keys.
- UX-DR4: SR announcements for dependent-field re-keys; one scroll container per page; the origin row's disabled/enabled dimming visibility contract from F-7-3 stays binding.
- Story 3.1 dependency: the Origin row machinery already exists — the adaptive Origin `ChipGroup` shell (`mode="adaptive-single-select"` on `log-flow-origin-chips`), the validated bundled adapter `apps/mobile/src/data/origin-options.ts` (`getOriginOptionsForType`), the disabled/dimmed pre-type row, and the type cascade `updateType` (which already clears origin selection on any type change). This story upgrades the shell from scaffold to full FR-5 behavior — it does NOT rebuild it.
- Story 3.2/3.3 dependency: `updateType` also resets the distillery picker and the expression/autocomplete state and fires `logTypeDependentResetAnnouncement` under its existing gating; the origin re-key work must compose with that gating without weakening the pinned 3.2/3.3 announcement arms.

## Acceptance Criteria

1. **Given** a selected type, **when** the origin row is enabled, **then** its option set is keyed to the type from `origin-options.json`, the pre-selected country is applied for Irish/Japanese/Canadian types, and re-tapping a selected origin deselects it. **And** changing the type re-keys the option set and clears a now-invalid origin visibly, with the screen-reader announcement "Origin options changed. Previous origin cleared." (frozen copy — verbatim, founder-level change control).

**Out of scope:** flavor tags (3.5), sliders (3.6), edit-mode origin behavior (E4 — the re-key contract is shared).

## Tasks / Subtasks

- [x] Task 1 — Write TEA red-phase acceptance scaffolds before production implementation (AC: 1)
  - [x] Scaffold failing tests for: the type-keyed option set at the rendered screen (at least three types with disjoint sets), the pre-selection applied for irish/japanese/canadian (exact country per the pinned map; pre-selected chip renders as a normal selected chip — filled state, changeable), tap-to-change away from a pre-selection, re-tap deselect (selection clears to none), and the frozen SR announcement "Origin options changed. Previous origin cleared." firing when a type change re-keys the set and clears a selected origin.
  - [x] Reuse the existing Epic 3 render lane (`scripts/dev/test-unit.sh --render --filter=mobile`) and hermetic Node lane so every red names only missing Story 3.4 production behavior; zero skips, no false-green guards.
  - [x] Preserve all 3.1/3.2/3.3 scaffolds untouched; the new scaffolds assert against shipped contracts (option corpus derived from the bundled artifact through the app adapter, never re-typed literals).

- [x] Task 2 — Deliver pre-selection and full tap behavior on the enabled origin row (AC: 1)
  - [x] Expose the pinned pre-selection through the app-internal origin adapter (`src/data/origin-options.ts`), e.g. a `getPreselectedOriginForType(type)` accessor consuming `PRESELECT_MAP` from `@forgetfuldrinker/validation` (exact pairs: irish→Ireland, japanese→Japan, canadian→Canada) — the screen never imports package internals directly, matching the existing seam direction.
  - [x] On type selection, seed the origin selection with the pre-selected country when the type carries one (single selected chip, rendered as a normal changeable selection — never a gray placeholder); other types start unset.
  - [x] Re-tap a selected origin chip deselects it (FR-5); tap on a different chip moves the selection; both behaviors proven at the rendered screen, not only at the component.

- [x] Task 3 — Deliver the type re-key contract with the frozen announcement (AC: 1)
  - [x] On type change/deselect, keep the existing cascade clearing of origin selection, verify the now-invalid selection lifts **visibly** in the same interaction (stale type/origin combos remain unreachable — the 3.1 guard contract), and fire the frozen `logOriginRekeyAnnouncement` ("Origin options changed. Previous origin cleared.") through the house `AccessibilityInfo.announceForAccessibility` channel when a type re-key re-created the option set and cleared a selected origin.
  - [x] Compose with the 3.3-wave-1 announcement gating: `logTypeDependentResetAnnouncement` keeps its existing trigger and content (origin + distillery + bottling enumeration); the origin re-key announcement is additive on its own named path and must not double-fire from a render re-entry (announce-on-transition idiom, as in the 3.2/3.3 announcement remarks in `new.tsx`).
  - [x] Externalize the new copy and accessibility labels in `apps/mobile/src/strings/en.ts`; remove no existing keys; hardcode nothing in JSX — `scripts/gates/check-externalized-strings.sh` gates this.

- [x] Task 4 — Verify the story without false-green evidence (AC: 1)
  - [x] Run the required capped lanes with positive package/task/suite/test counts: `scripts/dev/test-unit.sh --render --filter=mobile` and targeted Node runs through `scripts/dev/test-unit.sh`; retain `scripts/dev/test-integration.sh` only as terminal regression.
  - [x] End with targeted lint/typecheck/format verification through project wrappers; a skipped or zero-test arm is never green.

## Dev Notes

### ATDD Artifacts

- Checklist: `_bmad-output/test-artifacts/atdd-checklist-3-4-adaptive-origin-selection.md` (DELIVERED by the TEA step — red evidence + implementation handoff of record)
- Render tests: page-local `apps/mobile/app/log/origin-selection.render.test.tsx` (the checklist's placement decision — 3.4 arms live here; `new.render.test.tsx` stays the untouched 3.1 guard)
- Seam/unit tests: `apps/mobile/src/data/origin-preselection.atdd.test.ts` (mirroring the existing `origin-options.atdd.test.ts` conventions; the 3.1 corpus adapter tests remain untouched) + `apps/mobile/src/data/origin-extraction.atdd.test.ts` (copy/static-ban contracts)

### Current State and Required Preservation

- `apps/mobile/app/log/new.tsx` ships the complete Story 3.1–3.3 capture scaffold: `DrillInHeader` (back-only), one `ScrollView` (`testID="log-flow-scroll"`), the Spirit Type `ChipGroup` with `Other (+)` expansion, the page-local distillery field/picker (3.2), the Expression input + above-keyboard autocomplete row (3.3), and the adaptive Origin section shell: `SectionLabel` (`logOriginLabel` "Where's it from?") + `ChipGroup mode="adaptive-single-select"` on `selectedType ? getOriginOptionsForType(selectedType) : []`, `selectedValues={selectedOrigin}`, `onSelectionChange={setSelectedOrigin}`, `disabled={selectedType === null}`, `testID="log-flow-origin-chips"`. Preserve every 3.1/3.2/3.3 behavior and regression surface; this story raises the origin row to full FR-5 behavior in place.
- `updateType` (new.tsx ~lines 165–184) already clears the origin selection on every type change/deselect (`setSelectedOrigin([])`), resets the distillery picker and expression state, sets the `distilleryFilterKey` observer seam, gates `logTypeDependentResetAnnouncement` on `resetDependencies` or destroyed expression content (A11Y-3.3-01 wave-1 rule), and announces through `AccessibilityInfo.announceForAccessibility`. Extend this transition — never fork it into a second type handler.
- `apps/mobile/src/data/origin-options.ts` is the app-internal adapter: the bundled artifact is parsed once through `OriginOptionsSchema` and `getOriginOptionsForType(type)` returns validated option names in artifact order. Screens never parse JSON or import `@forgetfuldrinker/validation` directly (dependency-direction convention).
- `PRESELECT_MAP` in `packages/validation/src/taxonomy.ts` (line 92) is the pinned pre-selection source of truth: EXACTLY { irish→Ireland, japanese→Japan, canadian→Canada }; no other type key carries a preselection (S7 matrix pins this at the schema boundary). Reuse the exported constant — do NOT re-derive a private map in app code (anti-reinvention).
- `packages/ui-native` `ChipGroup` already ships the single-family toggle (`selected ? [] : [id]`) consumed by the origin row, and the edit-mode adaptive re-key machinery (`adaptiveKey` + `onResetAnnouncement`, chip-group.tsx ~lines 117–141) that the E4 edit flow will use — FR-24 parity means the capture-mode re-key must behave consistently with that contract (invalid selection cleared + announced), not that the edit mode is re-wired here.
- The `origin-options.json` artifact (v1) is frozen schema/validator territory: `world_whisky` and `other` are `freeText: true` with `options: []` (Glossary "free country choice"); the page-spec component inventory ships only the chip row (`log-flow-origin-chips` — adaptive single-select, disabled until type chosen). The shipped adapter already maps empty option sets; a type with an empty set renders the enabled row with zero options.
- `apps/mobile/src/strings/en.ts` owns all user-facing copy. The frozen target copy "Origin options changed. Previous origin cleared." enters as a NEW key (suggested `logOriginRekeyAnnouncement`; key name DEV-final per the voice rules — the VALUE is frozen verbatim); `logTypeDependentResetAnnouncement` ("Spirit Type changed. Origin, distillery, and bottling choices were reset.") stays byte-identical.
- Review lineage to keep honored: F-7-3 (the disabled/fresh origin row must be visibly dimmed AND discoverably disabled), F-7-13 (no vacuous testID assertions — assert the rendered chip inventory), F-7-5/F-7-9 (no rendered internal IDs, real dependency seams), CR-3.2-01 (no new production module under `app/`; render tests colocate there), A11Y-3.3-01/02 (announce on content-destroy / first materialization, announce-on-transition — never per-keystroke).

### Technical Guardrails

- Stack is pinned locally (Expo `57.0.12`, React Native `0.86.2`, Drizzle `0.45.2`); add no dependency and change no package version.
- UI dependency direction remains screen → `@forgetfuldrinker/ui-native` → `@forgetfuldrinker/design-tokens`; origin data access stays behind the app-internal adapter — no Drizzle, no raw JSON, no direct `packages/validation` imports from the screen.
- Fully offline (NFR-3/AD-1): no `fetch`/`XMLHttpRequest`/`WebSocket`, no spinner, no loading state; option keying and pre-selection resolve synchronously from the validated bundled corpus.
- NFR-12/UX-DR4 floors: ≥44pt/48dp targets (chip-group already enforces; assert for the selected/pre-selected presentation), color never the sole state signal (selected chip carries its filled/glyph presentation from the shared component — assert the non-color signal, never recomputed styling), SR announcements on dependent-field re-keys through `AccessibilityInfo.announceForAccessibility`, internal IDs never rendered.
- Keep Story 3.4 bounded: no flavor tags (3.5), no sliders (3.6), no derived naming (3.7), no draft persistence (3.8), no save/repository writes (3.9), no edit-mode origin behavior (E4), no free-text origin input for world_whisky/other (not in the page-spec inventory; see Decisions).
- No external technical research is required: the stack and relevant APIs (`ChipGroup`, `AccessibilityInfo`, the taxonomy validator) are installed locally; inspect local declarations before coding.
- Epic-level test strategy is already designed and reused by the next loop step: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` (plus `test-design/` house style for the story delta).

### Non-Interactive Decisions Recorded

1. **Pre-selection seam:** `PRESELECT_MAP` is consumed through a new narrow accessor on the existing adapter `src/data/origin-options.ts` (e.g. `getPreselectedOriginForType(type): string | null`), seeded into the origin selection when a type carrying a preselection is selected. The pre-selected chip is a real selected chip — changeable by any tap, deselectable by re-tap (FR-5 "tap to change").
2. **Re-key announcement path:** the frozen copy applies when a type change re-keys the option set and clears a *selected* origin. It fires once per transition through the same channel/gating idiom as the existing announcements and is additive to `logTypeDependentResetAnnouncement`, which keeps its wave-1 gating and enumeration content (both announcements name different facts; neither is weakened). Chip taps and narrowing interactions never re-trigger it.
3. **Free-text types:** world_whisky/other ship `freeText: true` + empty options; the AC text and the page-spec object inventory (only `log-flow-origin-chips`) carry no free-text origin input in this story — the enabled row with an empty keyed set renders no chips (no dead interactive UI beyond the enabled section shell; 3.1 disabled/fresh behavior unchanged). If the TEA checklist demands a visible affordance, it must come back to the epic/spec for a story-delta first — do not invent one.
4. **No ui-native work:** all behavior lands in `apps/mobile/app/log/new.tsx`, `apps/mobile/src/data/origin-options.ts`, and `apps/mobile/src/strings/en.ts`. The 5-mode `ChipGroup` matrix (3.1) is complete; re-tap deselect rides the shipped toggle. Nothing new is exported from `packages/ui-native`; no production module is added under `app/` (CR-3.2-01).
5. **Corpus derivation in tests:** asserted option sets are derived from the bundled artifact through the app adapter (F-7-13 lineage — never re-typed test literals), with at least three disjoint type sets covered (e.g. scotch/rum/japanese) plus a preselection-arm type and a free kind.

### Testing Requirements

- TEA ATDD red-phase scaffolds precede implementation per the epic interleave contract: keying, pre-selection, and deselect tests exist and fail before implementation.
- Coverage must be non-vacuous: assert rendered origin chip inventory per type from the artifact-derived corpus, the exact pre-selected value for irish/japanese/canadian, tap-to-change away from pre-selection, re-tap deselect to empty, visible clearing of a selected origin on type change (selection lifts — not merely state null), the frozen announcement byte-exact (verbatim "Origin options changed. Previous origin cleared."), its non-fire on mere selection/deselect-without-clear per the Decision-2 gating, and the untouched 3.2/3.3 announcement arms (reset enumeration, autocomplete first-appearance, sheet-open).
- Zero-connectivity proof: reuse the hermetic composed-route pattern from Stories 3.1–3.3 (fail-on-call fetch/XMLHttpRequest/WebSocket globals, no spinner), and extend the extraction-style static bans to any new/extended modes touched.
- Positive executed test/suite counts through the capped wrappers (zero-work exit-zero output is red); render lane is `scripts/dev/test-unit.sh --render --filter=mobile`.
- Preserve every 3.1/3.2/3.3 regression guard (chrome, cascade, migration, picker, autocomplete, string/token gates); no existing test may be weakened.

### Project Structure Notes

- Expected UPDATE paths: `apps/mobile/app/log/new.tsx` (pre-selection seeding + re-key announcement in `updateType`/transition effects), `apps/mobile/app/log/new.render.test.tsx` (3.4 arms), `apps/mobile/src/data/origin-options.ts` (preselection accessor) + its ATDD/unit tests, `apps/mobile/src/strings/en.ts` (new frozen copy key).
- Expected NEW paths: Story 3.4 ATDD checklist under `_bmad-output/test-artifacts/`; optional page-local origin render test file under `apps/mobile/app/log/` only if the TEA checklist chooses colocation by feature (CR-3.2-01: render tests may live there, production modules may not).
- No new package, no new `packages/ui-native` export, no new dependency, no artifact/validator change.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 3 goal (line 684); Story 3.4 requirements, interleave contract, ACs, out-of-scope (lines 754–771); UX-DR4 definition (line 194); Story 3.1 cascade requirements (lines 688–710)]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — §3 Glossary Origin taxonomy line incl. free kinds (line 117); FR-5 with testable consequences (lines 181–187); FR-24 type re-key + frozen announcement copy (lines 371–376); NFR-12 accessibility floor (lines 684–690)]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-7 bundled versioned artifacts incl. `origin-options.json`, closed-taxonomy preservation (line 105); assets/data placement (line 216)]
- [Source: `design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — type→origin cascade behavior (line 207); Origin section spec `log-flow-origin` (lines 234–245); component inventory `log-flow-origin-chips` adaptive single-select (line 408); state matrix incl. pre-selected (Irish/Japanese/Canadian) (line 444); integrity rules: stale combos unreachable, taxonomy preservation (line 478)]
- [Source: `apps/mobile/src/data/origin-options.ts` — shipped validated adapter to extend (never bypass)]
- [Source: `apps/mobile/src/assets/data/origin-options.json` — v1 bundled corpus incl. Agricole style chip and free kinds]
- [Source: `packages/validation/src/taxonomy.ts` — `PRESELECT_MAP` pinned pre-selection pairs (line 92), schema-enforced]
- [Source: `packages/ui-native/src/components/chip-group.tsx` — shipped single-family toggle (~line 100) and edit-mode adaptive re-key machinery (`adaptiveKey`/`onResetAnnouncement`, ~lines 117–141)]
- [Source: `apps/mobile/app/log/new.tsx` — updateType cascade + announcement gating (~lines 165–184); origin section shell (~lines 262–276)]
- [Source: `apps/mobile/src/strings/en.ts` — externalized copy ownership (string-keying gate); `logOriginLabel`, `logTypeDependentResetAnnouncement` to preserve]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-log-flow-shell-type-cascade-entries-table-plan.md` — shipped cascade shell, review findings F-7-3/F-7-9/F-7-13, keep-bounded note re: full Origin behavior (line 113)]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-expression-capture-with-own-catalog-autocomplete-plan.md` — wave-1 announcement-gating lineage (A11Y-3.3-01/02), announce-on-transition idiom, wrapper/lane conventions]
- [Source: `_bmad-output/test-artifacts/test-design-progress-epic-3.md` — epic-level strategy reused for the story-delta test design]

## Loop State

### Rulings Ledger

- Do-not-merge rulings: 0
- Remediation bounces before a clean step-7 adversarial review: 0
- Per-step ledger:
  - Step 1 Select: clean — auto-discovery read the full sprint-status in file order; first backlog key is `3-4-adaptive-origin-selection` (epic-3 in-progress, 3.1/3.2/3.3 done); worktree `agent/E3-S4` at `4dae90d1094bbf0162268fbaf2b3e8ab4063591b`.
  - Step 2 Specify: clean — specification created with ACs preserved verbatim from epics.md; story promoted to `ready-for-dev`; epic-3 already `in-progress` (no transition — story 3.4 is not the epic's first story).
  - Step 5 ATDD: clean — red-phase scaffolds BEFORE implementation (`_bmad-output/test-artifacts/atdd-checklist-3-4-adaptive-origin-selection.md` is the evidence of record): Node lane 260 tests / 15 suites — 3 intended reds (`3.4-UNIT-001/002` missing `getPreselectedOriginForType` export; `3.4-INT-002` missing verbatim `logOriginRekeyAnnouncement` key); render lane 22 suites / 162 tests — 6 intended reds (`3.4-COMP-002/003/004/005/007`, `3.4-INT-001`: preselection seeding absent + frozen copy key undefined); all 21 pre-existing render suites and 250 pre-existing Node tests green, zero skips; every red names a missing Story 3.4 contract, never a harness error. DEV starts on this red evidence.
  - Step 12.4 Release judge: ACCEPT (ruling 1 of 3), verdict class `CONCERNS-with-named-preconditions` — sole red is the external `@xmldom/xmldom` advisory `GHSA-6gmq-8vp8-gcm6` (founder-owned F-V2 class, NOT story-introduced — the story diff touches zero dependency files; remediation founder-owned outside the loop; identical attribution at candidate CI and the integration clean-baseline probe); zero do-not-merge rulings; traceability verdict PASS (P0 8/8 · P1 7/7, 16 executions); founder granted explicit merge authorization.
  - Step 12.5 Merge closeout: PR #386 rebase-merged (no force) — merged main `d00469020a7b4054c4dc78fb75f6429fb303cbcb`; drift-refusal pre-checks PASS (headRefOid == frozen `6912488d…`, state OPEN, MERGEABLE, origin/main == recorded base); per-check table for the exact candidate SHA `6912488…`: 4 CI success (Quality/Install/Hygiene/Semgrep) + Mobile Preview success · 1 named Dependencies failure (GHSA-6gmq-8vp8-gcm6) · CodeQL + Dependency Review GHAS-gated skipped; post-merge item-5 gate on merged main: lint/typecheck/build `19/19` (`--force`, 0 cached), unit `327/327` (`--force`), render `22/22` suites · `163/163` tests, integration `12/12` gates + adb/bmad/harness arms PASS with red ONLY at the named advisory clean-probe baseline (scratch run `33946317030`; Mobile Preview `33946317018` success; planted cases not executed — standing behavior); bookkeeping `docs(story-3.4): merge packet + sprint status done` pushed to origin main; worktree `agent-E3-S4` + branch `agent/E3-S4` (local + remote) removed; loop records finalized at `/workspace/.worktrees/loop-control/E3-S4/`.

### Parallel Probe Registration

- None registered for Story 3.4 at specification time.

## Dev Agent Record

### Agent Model Used

Kimi · hf:moonshotai/Kimi-K3 (OpenCode bmad-dev child, implementation-loop step 6).

### Implementation Plan

- Task 2 (`src/data/origin-options.ts`): ONE narrow accessor `getPreselectedOriginForType(type): string | null` added beside the shipped `getOriginOptionsForType`, consuming the exported `PRESELECT_MAP` from `@forgetfuldrinker/validation` (`PRESELECT_MAP[type] ?? null`) — the adapter stays the sole package-internals consumer; screens and the strings module never import or re-derive the map (R-3.4-02, Pin-Down A).
- Task 2/3 (`app/log/new.tsx` `updateType` — extended in place, never forked): on every type re-key/deselect the cascade still clears through the same transition; the pinned pre-selected country is seeded as the chip id (`originId(label)`, e.g. `ireland`) so it renders through the shipped `ChipGroup` single-family toggle as a REAL selected chip (selected a11y state + `chip-checkmark-<id>`, changeable and re-tap deselectable). The frozen re-key announcement is event-driven inside `updateType` (announce-on-transition — never render-effect), gated on `selectedType !== nextType && selectedOrigin.length > 0` (a selected origin is actually cleared); additive to the unchanged `logTypeDependentResetAnnouncement` wave-1 gating. Chip taps, fresh null→type selections, no-clear re-keys, and prop re-entries never fire it.
- Task 3 (`src/strings/en.ts`): NEW key `logOriginRekeyAnnouncement: "Origin options changed. Previous origin cleared."` — verbatim, founder-level change control; `logTypeDependentResetAnnouncement` byte-identical; no key removed.
- Test-surface changes (scaffold-repair + pre-existing census extension, zero assertion weakening): (1) `origin-selection.render.test.tsx` COMP-004/005/INT-001 gained `announce.mockClear()` after spying — the suite-shared native `AccessibilityInfo.announceForAccessibility` singleton re-adopts earlier tests' recorded calls (house precedent: 3.2-COMP-005b); the reds now count only their own transitions. (2) `new.render.test.tsx` 3.1-COMP-011 census extended `toHaveBeenCalledTimes(1) → 2` plus the pinned `logOriginRekeyAnnouncement` assertion: its deselect flow now clears a SELECTED origin (3.4 behavior), so the additive frozen arm joins the same transition — both pinned copies asserted, each exactly once; the reset arm is preserved byte-for-byte, not weakened.
- No new dependencies, no package versions touched, no `packages/ui-native` export, no production module under `app/log/`, no free-text origin affordance for world_whisky/other (Decision 3), no flavor/slider/draft/save/edit-mode behavior (story bounds retained).

### Debug Log References

None — one root-cause event (suite-shared announcement-mock state leakage into the 3.4 census arms, see Implementation Plan → `announce.mockClear()`); the 35-line wrapper digest named the cause directly, no blind fix→retest loop.

### Completion Notes List

- ✅ AC1 proven GREEN: keying (3.4-COMP-001 rendered inventory swaps scotch→rum→japanese from the artifact-derived corpus), pre-selection seeding (3.4-COMP-002/007 irish→Ireland, japanese→Japan, canadian→Canada as real selected chips with checkmark + 44pt target + no internal IDs), tap-to-change and re-tap deselect (3.4-COMP-003), visible re-key clear + frozen announcement once per transition additive to the reset enumeration incl. the deselect arm (3.4-COMP-004), no-fire gating for chip taps/no-clear re-keys/render re-entries (3.4-COMP-005), free-kind enabled zero-chip rows with no invented input (3.4-COMP-006), hermetic composed route with fail-on-call fetch/XMLHttpRequest/WebSocket, zero calls (3.4-INT-001).
- ✅ Seam/extraction proven GREEN: 3.4-UNIT-001 (exact three PRESELECT_MAP pairs, null for every other/unknown key), 3.4-UNIT-002 (pinned preselections are corpus members; inventories derive from the artifact), 3.4-INT-002 (new verbatim en.ts key; existing keys byte-identical, none removed; no PRESELECT_MAP in strings), 3.4-INT-003 (network/Drizzle/IO/spinner/scheduling bans on `new.tsx` + `origin-options.ts`; screen imports no validation internals; no CR-3.2-01 app/ leak; no ui-native export).
- 🧪 Developer tests beyond the ATDD scaffolds: none required — the brief's 13 scaffolded IDs cover every 3.4 contract at unit/component/integration levels; INT-004 rides the strings gate; INT-005 is the wrapper positivity receipts below; every 3.1/3.2/3.3 guard suite stayed green unweakened (21 pre-existing render suites + full node lane).
- ✅ Validation receipts (frozen implementation HEAD = the commit of this record, byte-identical tree):
  - Node lane — `scripts/dev/test-unit.sh --filter=mobile` → PASS; **260 tests / 15 suites / 260 passed / 0 failed / 0 skipped / 0 cancelled**, turbo 1/1 task, 2026-09-05.
  - Render lane — `scripts/dev/test-unit.sh --render --filter=mobile` → PASS; **Jest 22/22 suites, 162/162 tests**, turbo 1/1 task, 2026-09-05.
  - Lint/typecheck — `pnpm exec turbo run lint typecheck --force` → **13/13 tasks successful**; touched-file check `biome check new.tsx new.render.test.tsx origin-selection.render.test.tsx origin-options.ts en.ts` → clean.
  - Copy gate — `scripts/gates/check-externalized-strings.sh` → PASS (45 files scanned, 46 keyed references, 0 literals).
- 🔍 Integration lane observed (terminal-regression probe, 2026-09-05): 13 gate scripts + bmad-toolchain + adb + cold-start/taxonomy self-tests all PASS after one installer-owned provisioning pass (`.opencode/commands` is gitignored generated state absent from the fresh worktree; `.devcontainer/install-bmad.sh ensure --workspace .` restored materialization, then `test-bmad-toolchain.sh` PASS). The CI-behavior arm halted RED on the clean scratch PR (run 33940745908) for two causes BOTH external to the story surface: (a) the scratch PR was built from the ATDD red baseline `968c90f` (implementation uncommitted at probe time), so the seeded 3.4 reds failed the Quality job exactly as the step-5 ledger predicts; (b) `pnpm audit` fails on NEWLY PUBLISHED GHSA-6gmq-8vp8-gcm6 (`@xmldom/xmldom` via expo→xcode→plist) against the frozen lockfile — an external time-of-check advisory, no dependency touched. Reserved as merge-loop terminal regression per Task 4/step-6 affected-wrappers contract (3.3 precedent).
- 🔍 Sprint-status: `ready-for-dev → in-progress` at start, `in-progress → review` at completion per the skill; `last_updated` advanced.

### File List

- `apps/mobile/src/data/origin-options.ts` (MODIFIED) — `getPreselectedOriginForType(type)` accessor over the exported `PRESELECT_MAP` (Task 2)
- `apps/mobile/app/log/new.tsx` (MODIFIED) — `updateType`: preselection seeding + gated frozen re-key announcement, additive to the preserved cascade (Tasks 2–3)
- `apps/mobile/src/strings/en.ts` (MODIFIED) — NEW frozen `logOriginRekeyAnnouncement` key, verbatim value (Task 3)
- `apps/mobile/app/log/origin-selection.render.test.tsx` (MODIFIED) — suite-shared singleton `announce.mockClear()` in COMP-004/005/INT-001 census arms (harness hygiene)
- `apps/mobile/app/log/new.render.test.tsx` (MODIFIED) — 3.1-COMP-011 announce census extended to the two pinned additive copies (FR-24 consequence, no weakening)
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-adaptive-origin-selection-plan.md` (MODIFIED) — this record
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (MODIFIED) — status transitions + `last_updated`

## Change Log

- 2026-09-05 — Merged (step 12.5): PR #386 rebase-merged under the release-judge ACCEPT ruling (ruling 1 of 3, CONCERNS-with-named-preconditions; founder-authorized); status advanced `review → done`; merge packet `merge-packet-story-3-4.md`; merged main `d00469020a7b4054c4dc78fb75f6429fb303cbcb`.
- 2026-09-05 — Remediation wave 1 (O-1, TQ-3.4-001 ≡ TRC-3.4-01, MEDIUM test-only): COMP-006 gained its `other` free-kind render arm as a second equal-named `3.4-COMP-006` execution (house equal-named-execution convention) — `expandTypes` presses the `logTypeOtherExpanded` chip (selection lands on `other`), then the same four contracts as the world_whisky arm (enabled origin row; `originChipLabels()` `=== []`; zero `TextInput` under `log-flow-origin-section`; section not dimmed). No production code, other tests, or assertion semantics touched; artifact-derived corpus discipline preserved (F-7-13). Receipt: `scripts/dev/test-unit.sh --render --filter=mobile` → PASS, Jest 22/22 suites, **163/163 tests** (162→163), turbo 1/1 task, 0 cached; `biome check apps/mobile/app/log/origin-selection.render.test.tsx` → clean. Remediation HEAD recorded at commit time.
- 2026-09-05 — Story 3.4 implemented (step 6): preselection adapter accessor + seeded pinned countries (irish/japanese/canadian), additive frozen re-key announcement on origin-clearing type transitions, externalized verbatim copy key; all lanes green with positive totals; status advanced to review.

- 2026-09-05 — Story 3.4 specification created (implementation-loop step 2): ACs verbatim from epics.md; context pulled from PRD FR-5/FR-24/NFR-12, UX-DR4, ARCHITECTURE-SPINE AD-7, the 1.1 page spec, the shipped 3.1–3.3 scaffold, `PRESELECT_MAP`, and the frozen SR copy; sprint-status promoted `backlog → ready-for-dev`.
- 2026-09-05 — Loop step 5 (ATDD red phase): three scaffolds authored per the test-design ATDD handoff (`origin-preselection.atdd.test.ts`, `origin-selection.render.test.tsx`, `origin-extraction.atdd.test.ts`) + ATDD checklist delivered; both wrapper lanes verified red on exactly the named missing contracts (adapter preselect accessor, preselection seeding, re-key announcement path, frozen copy key); 3.1/3.2/3.3 suites green and unweakened.


## Original story contract

As Drew,
I want origin choices that match the spirit type, pre-selected where the taxonomy makes it obvious,
so that origin capture is one tap or none.

**Requirements grounded:** FR-5 (option set keyed to Spirit Type per Glossary taxonomy from `origin-options.json`; pre-selected country for Irish/Japanese/Canadian types; re-tap deselects) · FR-24 parity (re-key behavior consistent with edit-mode re-key: cleared visibly with SR announcement) · NFR-12 · UX-DR4 (SR announcements for dependent-field re-keys).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — keying, pre-selection, and deselect tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a selected type
**When** the origin row is enabled
**Then** its option set is keyed to the type from `origin-options.json`, the pre-selected country is applied for Irish/Japanese/Canadian types, and re-tapping a selected origin deselects it
**And** changing the type re-keys the option set and clears a now-invalid origin visibly, with the screen-reader announcement "Origin options changed. Previous origin cleared." (frozen copy — verbatim, founder-level change control)

**Out of scope:** flavor tags (3.5), sliders (3.6), edit-mode origin behavior (E4 — the re-key contract is shared).
