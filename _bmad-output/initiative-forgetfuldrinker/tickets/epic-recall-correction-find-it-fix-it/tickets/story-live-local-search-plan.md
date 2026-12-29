---
ticket: 2
type: feature
status: done
baseline_revision: 6c61642409842bac1ce356e49cf72c1654897a41
---

# Story 4.2: Live Local Search

Original build status: done

## Story

As Cole,
I want to filter my catalog as I type, across everything I might remember about a pour,
so that any half-memory finds its entry in keystrokes.

## Dependencies and Scope

- Complete sprint-status auto-discovery selected `4-2-live-local-search`, the first backlog story reading top-to-bottom. Epic 4 is already `in-progress` (Story 4.1 done), so only this story transitions `backlog` → `ready-for-dev`.
- Builds directly on Story 4.1's shipped behavior: the single parameterless batched Catalog read (`readCatalogRows`), the authoritative `activity_at DESC → logged_at DESC → id ASC` order, display-ready row projection via `deriveEntryName`, the page-local virtualized row, focus re-read with stale-result suppression, the ID-only detail doorway, and the active-tab top-scroll registry.
- Consumes completed Epic 3 data contracts: the migrated `entries` table including `notes` (nullable, ≤2000) and `flavor_tags` (JSON array of lexicon ids); the bundled flavor lexicon labels; validated Origin slug-to-label projection; the locked Verdict vocabulary (filter composition arrives in 4.3, not here).
- Owns only the live search surface: the pinned search field, the pure in-memory matcher over the already-read batch, the 120-char cap, the ✕ clear control, and calm zero-match degradation.
- Not owned: verdict filter or AND-combination (4.3), query-state persistence across navigation/relaunch and the frozen no-results/empty/read-error copy with `[Clear search & filters]` recovery (4.4), Entry Detail (4.5–4.6), edit behavior (4.7–4.8), schema/migrations/indexes, new dependencies, pull-to-refresh, loading/spinner states, sort controls, row anatomy changes, or any network work.
- Performance qualification for the 500+ row Catalog remains the open pre-release blocker `RQ-4.1` (`docs/catalog-performance-release-requirement.json`); this story must not regress the 4.1 harness and makes no performance compliance claim.

## Acceptance Criteria

1. **Live in-memory filtering across the full scope (FR-14; AD-13).** Given the populated catalog from 4.1, when text is typed into the search field, then the visible list live-filters with no submit, no spinner, and no per-keystroke store access — filtering is a pure in-memory query over the already-read batch. The scope is every user-visible recall fact: `name_override`, `distillery`, and `expression` each independently (an entry with a name override must stay findable by its distillery/expression), the same display-ready Spirit Type label the row renders (the sanctioned `other` id matches as `Other`; unknown/retired type values match verbatim), the display-ready Origin label, flavor-tag labels from the bundled lexicon (stored tag ids absent from the lexicon are ignored, never crash), and `notes`. A row matches when any scoped fact contains the query; matching rows keep the authoritative 4.1 order exactly — search never re-sorts, and `activity_at` is never exposed.
2. **Case- and diacritic-insensitive matching with literal wildcards (FR-14; AD-13).** Given any scoped fact and any query, when matching runs, then both sides are NFD-normalized with combining marks stripped and case-folded, so `Skye` matches `skye`, precomposed and decomposed forms of `é` match each other, and a literal `%` or `_` in the input matches only literal characters (no `LIKE` wildcard semantics exist in the in-memory matcher — proven by test, not assumed).
3. **120-character input cap (AD-13, load-bearing).** Given typing beyond 120 characters, when input is taken, then it is truncated at 120 chars — never an error. The cap holds at the input surface (the field cannot accept more) and defensively in the query state so no code path can observe a longer query.
4. **Pinned search field presentation (FR-14; 2.1 page spec).** Given the populated Catalog, when the page renders, then a single-line search field with a leading 🔍 icon and the byte-exact externalized placeholder "Search name, origin, flavor…" sits as the pinned control unit above the scrolling list (the verdict chips join the same unit in 4.3, never before). The field is page-local (UX-DR9 first use — no `packages/ui-native` extraction), token-styled on the dark baseline, meets the 44pt/48dp minimum touch target, has no autofocus, no submit action, and no loading affordance, and every visible/accessible string is externalized in `apps/mobile/src/strings/en.ts`.
5. **✕ clear button (FR-14; 2.1 page spec).** Given text is present in the field, when the in-field ✕ renders, then it is visible (and only then — hidden on empty); it is a real button with the externalized SR label "Clear search". Given the ✕ is tapped, when the action runs, then the field empties, the filter-only list is restored (the full catalog in 4.2 — no verdict filter exists yet), and the keyboard is dismissed.
6. **Calm no-results degradation (FR-14; 2.1 conditional rules).** Given any query — including malformed, control-character, or regex-significant input — when it matches nothing, then the list renders zero rows calmly: never an error, never a crash, never new user-facing copy. The frozen "No matches — try a different search or clear the filter." copy and the `[Clear search & filters]` recovery CTA are Story 4.4's contract and must not be invented or claimed here.
7. **Catalog contracts preserved (4.1; AD-12/13/14).** Given the search feature lands, when the Catalog operates, then: the read seam remains exactly one parameterless read-only batched `SELECT` per focus with stale-result suppression, its row boundary widened only additively (`notes` as a nullable string, `flavor_tags` as a JSON array of strings parsed defensively from raw SQL text — a malformed row rejects the read exactly as 4.1, with no new error UI); the `FlatList` row-render, key, and momentum callbacks stay stable and display projection is not repeated for query-only changes; the `catalogPerformance*` params, `catalog-performance-ready` gate, receipt, and native-marker paths keep working unchanged on the authorized 512-row seed path; the whole row remains the single ID-only detail doorway; and the `(tabs)` group remains the sole chrome owner with the externalized `Your Record` heading. No schema, migration, index, dependency, or network addition occurs.

## Tasks / Subtasks

- [x] Task 1 — TEA ATDD freeze before production changes (AC: 1–7; E3-A5/E3-A6 continuation).
  - [x] Extend the Epic 4 test design with the complete Story 4.2 screen-reader/exposure matrix before the first RED (E3-A6): search field accessible name/exposure, ✕ "Clear search" label and visibility states, and the field's empty/focused/filled component states; mark 4.4-scoped announcements (no-results copy, recovery CTA) as out-of-story pending rather than inventing them.
  - [x] Add RED scaffolds covering: the full scope matrix (each scoped fact matches, including distillery/expression findability under a name override, `Other` label, verbatim retired type, origin label, flavor labels, unknown tag id ignored, notes), non-scope exclusion, NFD/mark-stripping both sides (precomposed vs decomposed), literal `%`/`_`, the 120-char cap, zero-match/malformed-input degradation, ✕ visibility/clear/restore/keyboard-dismiss, byte-exact placeholder, the additive widened row boundary with malformed-row rejection, authoritative order preservation under filtering, focus re-read re-applying the active query with stale-result suppression, and `FlatList` callback stability with an active query.
  - [x] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [x] Task 2 — Widen the batched read row boundary additively (AC: 7).
  - [x] Extend `CATALOG_SELECT` and `CatalogRawRow` in `apps/mobile/src/data/catalog-read.ts` with `notes` and `flavor_tags`; validate `notes` as a nullable string and `flavor_tags` as a JSON array of strings (the raw `RowQuery` returns JSON text — parse defensively); malformed rows reject the read exactly as 4.1's boundary does.
  - [x] Keep the seam one parameterless read-only `SELECT` in authoritative order with zero search predicates — no SQL `LIKE`, no second query, no per-row access; the display projection stays untouched (notes/flavor tags are not rendered in rows in 4.2).
- [ ] Task 3 — Add the pure in-memory search matcher (AC: 1–3, 6). IMPLEMENTED; acceptance suite green — wave 1 (989f313) fixed the two scaffold-authoring defects F1/F2, and wave 2 strengthened the degenerate-input, activity_at-exclusion, and dedup pins; U01 (20 assertions), U02, U02b, U03, and G01 fully green.
  - [x] New pure module `apps/mobile/src/data/catalog-search.ts` (no React Native, no store, no I/O imports; plain-Node testable): NFD + mark-strip + case-fold normalization on both sides; per-row searchable facts built from the raw row plus injected display mappings — `name_override`, `distillery`, `expression`, display-ready type label, display-ready Origin label, flavor-tag labels via the bundled lexicon (unknown/retired ids ignored), and `notes`; substring containment; literal `%`/`_`; any degenerate input resolves to no matches, never a throw.
  - [x] The matcher owns no copy, no verdict logic, no persistence, and never changes row order — it only selects a prefix of the authoritative sequence.
- [ ] Task 4 — Compose the pinned search field into the Catalog page (AC: 4–7). IMPLEMENTED; C01–C05 green (wave 1 removed the unreachable C05 line; ae5aebd added the C01b page-side clamp pin).
  - [x] Add a page-local single-line `TextInput` (leading 🔍, externalized placeholder byte-exact, `maxLength` 120) pinned above the `FlatList` per the 2.1 control unit; token-based styling on the dark baseline; platform touch-target floors; no autofocus, submit, or spinner (page-local `TextInput` precedent: `src/log/expression-autocomplete.tsx`).
  - [x] Add the in-field ✕ `Pressable`/button: visible only when text is present, externalized SR label "Clear search", tap empties the field, restores the filter-only list, and dismisses the keyboard (`Keyboard.dismiss()`).
  - [x] Hold the query in page-local `useState` only; keystrokes filter the in-memory batch and never read the store; each focus re-read lands fresh rows with the active query re-applied under the existing stale-result suppression; a zero-match query renders zero rows calmly with no error UI or invented copy.
  - [x] Preserve 4.1 verbatim: stable `renderCatalogRow`/`catalogRowKey`/momentum callback identities, the `catalogPerformance*` param wiring and `catalog-performance-ready`/receipt path, ID-only row doorway, no route-owned chrome, group-owned `Your Record` heading, and the interim read-failure catch (read rejection keeps 4.1's safe outcome; the frozen read-error contract stays with 4.4).
- [ ] Task 5 — Verify and complete records (AC: 1–7). Verification green after waves 1–2 (unit 334/334, render 311/311); the remaining obligations are the standing pending/no-claim evidence items (native assistive-technology, representative ARM, RQ-4.1), not implementation gaps.
  - [x] L1 (Node): matcher matrix plus widened row-boundary validation in `catalog-search.atdd.test.ts` and the extended `catalog-read.atdd.test.ts` — every scoped fact, normalization edges, literal wildcards, cap, degenerate inputs, malformed rows, order preservation, empty-query identity. L2 (render): mocked seam; placeholder/✕/clear/keyboard/live-filter/✕-visibility behavior; focus re-read + stale suppression with an active query; callback stability; performance-ready path intact; no-chrome arm preserved. L3 (real SQLite): migrated database proving the widened selection (`notes`, `flavor_tags` round-trip) with the one-query census unchanged.
  - [x] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, the targeted `@forgetfuldrinker/test-utils` lane through `scripts/dev/test-unit.sh --filter=@forgetfuldrinker/test-utils` when touched, and `scripts/dev/test-integration.sh`; require positive test/task counters. Escalate once with `VERBOSE=1` on the same wrapper when the capped failure digest lacks root cause.
  - [x] Run the DOX pass (root Catalog listing contract gains the search seam), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep native assistive-technology, representative-ARM, and `RQ-4.1` performance evidence named pending/no-claim.

## Dev Notes

### Decisions and Guardrails

- **In-memory local query over the already-read batch.** The 2.1 technical notes say it directly: "live filtering as in-memory local query." Filtering runs over the rows 4.1's single parameterless read already returned — never a SQL search predicate, never a re-query per keystroke, never per-row store access (AD-14 batched reads). At v1 volumes a synchronous filter of ≤512+ rows per keystroke is perceptibly instant; no debounce, no deferred scheduling.
- **The read seam stays single and parameterless.** `readCatalogRows(query)` keeps exactly one `SELECT`; the row boundary widens additively so the matcher can see `notes` and `flavor_tags`. Raw SQL returns `flavor_tags` as JSON text — parse and validate defensively, and let a malformed row reject the read through 4.1's existing catch (safe interim outcome, no new error UI; the frozen read-error state is 4.4's).
- **Search keys are the facts the user can see.** AD-13 names the stored columns (`name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag labels, `notes`) and warns the display name alone is not enough. Match the display-ready projections the page already builds: type via the page's label map (verbatim for unknown/retired ids, `other` → `Other`), origin via `getOriginDisplayLabel`, flavors via the bundled lexicon labels. Raw ids and slugs are never user-visible and are never search keys; unknown/retired flavor ids contribute nothing rather than crashing.
- **Normalization recipe is pinned, both sides.** `value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()` applied to every haystack fact and to the query. Tests must prove precomposed vs decomposed forms match, so an implementation accident (normalizing only one side) fails.
- **Wildcards are literal by construction, proven by test.** The in-memory containment matcher has no `LIKE` engine, so `%`/`_` cannot act as wildcards — but AD-13's clause is load-bearing, so the interleave contract still demands the explicit tests.
- **The cap is enforced twice.** `maxLength={120}` on the input (truncated at the surface, never an error) plus defensive truncation wherever the query state is set, so no programmatic path can bypass it (AD-13 "load-bearing").
- **No-results is a calm zero-row render — and nothing more.** 4.2 must not add the frozen copy ("No matches — try a different search or clear the filter.") or the `[Clear search & filters]` CTA; those are 4.4's and inventing them would preempt a founder-frozen contract. "Malformed query degrades to no-results" is satisfied by the matcher's never-throw contract plus a zero-match render.
- **AND-combination with the verdict filter is 4.3's concern — noted, not built.** The matcher takes (rows, query) and nothing verdict-shaped; 4.3 will compose chip + query over the same batch. Do not pre-build chip state, a filter row, or combination logic.
- **Query-state persistence is 4.4's concern.** Page-local `useState` is the only home for the query. No storage write, no deep-link/search param, no context, no serializer. The query text surviving while the mounted tab round-trips is an implementation side effect, never a claimed FR-16 behavior; a fresh relaunch naturally starts empty (the calm default).
- **Keyboard etiquette is exactly what the spec says.** ✕ dismisses the keyboard; the field has no autofocus and no submit. Do not add return-key behavior opinions, autocapitalize tuning, or focus tricks the 2.1 spec does not name.
- **The performance harness is untouchable.** `catalogPerformance*` params, the seed/reread authorization, `CATALOG_PERFORMANCE_NATIVE_READY/BEGIN/END` markers, `catalog-performance-ready`, the receipt view, and the `check-catalog-performance.sh` receipt/provenance contracts keep working byte-compatibly. Search state starts empty on a fresh mount, so the authorized trials see the identical 4.1 path; `check-catalog-performance.sh` retains its development-integrity / `--require-native` / `--release` separation, and `catalog-performance-story-4-1.json` remains immutable retained history.
- **FlatList stability survives filtering.** Changing `data` is a real data change and is allowed; changing callback identities is not. Keep `renderCatalogRow`, `catalogRowKey`, momentum handlers, and memoized row referentially stable so an active query cannot reconcile prepared cells during a measured scroll (root AGENTS.md Catalog contract).
- **Copy gate and purity.** All new visible/accessible copy lives in `apps/mobile/src/strings/en.ts`; shared packages stay copy-free; the matcher module imports no React Native/Expo/store modules so it stays plain-Node testable; the offline/network ban and import-boundary gates stay green.
- **No scope drift.** No verdict chips, no persistence layer, no pull-to-refresh, no loading states, no new sort choice, no row-anatomy change, no schema/migration/index, no dependency addition, no analytics.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/(tabs)/catalog.tsx` | 4.1 populated body: one `FlatList`, focus re-read with stale suppression, performance param wiring, ID-only row doorway. | Add the pinned search field + ✕ control, page-local query state, and matcher application over the read batch; preserve callback identities, harness path, doorway, and chrome invariants. |
| `apps/mobile/src/data/catalog-read.ts` | One parameterless ordered `SELECT`; strict `CatalogRawRow` validation; display projection; fixture/performance helpers. | Widen the row boundary additively (`notes`, `flavor_tags` parsed from JSON text with defensive validation); keep one read-only query, projection untouched. |
| `apps/mobile/src/data/catalog-search.ts` | Does not exist. | New pure in-memory matcher (normalization, scope assembly, containment, literal wildcards, degenerate-input safety); copy-free, store-free. |
| `apps/mobile/src/strings/en.ts` | Typed externalized copy incl. `catalogHeading`/`catalogTypeOther`. | Add catalog search cells (placeholder, ✕ SR label, field accessible name if the SR matrix pins one); mutate no frozen copy. |
| `apps/mobile/src/data/flavor-options.ts` | Parses the bundled lexicon once; exports `flavorOptions.options` (id → label, family). | Consume read-only for label lookup; retired/unknown stored ids are ignored by the matcher. |
| `apps/mobile/src/data/origin-options.ts` | `getOriginDisplayLabel(type, origin)` validated in 4.1 wave 1. | Consume read-only for the searchable origin label. |
| `apps/mobile/app/(tabs)/catalog.render.test.tsx` | 4.1 render suite incl. no-route-owned-chrome and harness assertions. | Extend for search composition; re-pin changed structure explicitly; never weaken 4.1 assertions silently. |
| `apps/mobile/src/data/catalog-read.atdd.test.ts` | 4.1 seam RED scaffold → frozen suite. | Extend for the widened boundary (notes/flavor_tags validation, malformed rejection, unchanged one-query census). |
| `apps/mobile/src/data/catalog-search.atdd.test.ts` | Does not exist. | New Node matcher suite per Task 1. |
| `apps/mobile/src/log/expression-autocomplete.tsx` | Established page-local `TextInput` precedent (token styling, live behavior). | Reference only — do not modify. |
| `packages/ui-native` | Ten-DS-component home; no `text-field` implementation exists; search field is first use. | Untouched — the search field stays page-local (UX-DR9); extraction is a later second-use decision. |
| Performance/e2e guards (`scripts/gates/check-catalog-performance.sh`, `scripts/tests/test-catalog-native-markers.sh`, `.maestro/catalog-performance*.yaml`) | 4.1 receipts and native marker contracts. | Must remain green and unmodified in behavior; retained history files immutable. |

### ATDD Artifacts

- Checklist and executed RED receipt: `_bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md`
- Node matcher scaffold: `apps/mobile/src/data/catalog-search.atdd.test.ts`
- Node/SQLite boundary scaffolds (4.2 describe appended): `apps/mobile/src/data/catalog-read.atdd.test.ts`
- Component scaffolds (4.2 describe appended): `apps/mobile/app/(tabs)/catalog.render.test.tsx`
- Frozen pre-scaffold HEAD: `ee169113032c2a28ad47bee5a18323b7cc1b914b` (story-pinned baseline `6c61642409842bac1ce356e49cf72c1654897a41` predates the test brief)

### Previous Story Intelligence

- Wave 10 of 4.1 proved `FlatList` callback identity is load-bearing: unstable callbacks reconcile prepared cells and poison frame series. Search filtering changes `data` (allowed) but must never change `renderCatalogRow`/`catalogRowKey`/momentum identities.
- 4.1's native diagnostics failed over budget and were deferred to `RQ-4.1` by founder ruling; never relabel or estimate them, never touch the retained receipt, and keep the fresh-diagnostic file separation (`-current.json`) intact.
- Epic 3's dominant review defect class was accessibility timing/exposure — E3-A6 requires the complete per-story SR matrix before the first 4.2 RED, and E3-A5 requires at least one scaffold execution before any freeze claim.
- Focus re-read with stale-result suppression already exists; the search must ride on top (re-apply the query to whatever read lands), not replace the read lifecycle.
- Origin slug-to-label projection and own-property-safe type lookup were both review-hardened in 4.1; reuse them, never re-derive.
- 3.9 guarantees a nonblank stored type (`other` for verdict-only saves); no blank-type special case exists or may be introduced.

### Testing Requirements

- **L1 Node (matcher + boundary):** every scoped fact matches (override-set distillery/expression findability per AD-13's warning; `Other` label; verbatim retired type id; origin label; flavor labels; unknown flavor id ignored; notes), non-scope facts never match, NFD/mark-strip both sides (precomposed vs decomposed), literal `%`/`_`, 120-char cap, empty query returns the full authoritative sequence unchanged, degenerate/malformed inputs never throw, widened boundary validation (nullable `notes`; `flavor_tags` JSON-text parse; malformed rows rejected with 4.1's semantics), and order preservation is a pure prefix selection.
- **L2 render:** mocked batched seam with deliberately ordered rows; byte-exact placeholder; ✕ hidden→visible transition; clear empties + restores + dismisses keyboard (assert the `Keyboard` seam, not just text state); live filtering on keystroke with no store re-read; focus re-read re-applies the active query; stale-result suppression holds; callback stability with an active query; `catalog-performance-ready`/receipt path intact; ID-only doorway unchanged; no route-owned chrome.
- **L3 real SQLite:** migrated test database; widened selection round-trips `notes` and `flavor_tags`; exactly one batched query per read; authoritative order unchanged with a filter applied above it.
- **Regression:** existing catalog Node/render suites, externalized-strings gate, purity/import boundaries, offline/network ban, wiring/taxonomy gates, and data/store suites stay green. Do not weaken 4.1-era assertions silently; re-pin with an explicit 4.2 reason.
- **Evidence honesty:** native assistive-technology, representative-ARM cold-start, and 500+ row 60 fps qualification remain pending/no-claim obligations outside the wrappers (`RQ-4.1`); component simulations never establish them.

### Architecture and Technical Context

- AD-12 (ordering/timestamps), AD-13 (single doorway, re-read, and the founder-amended search contract quoted verbatim in AC 1–3), and AD-14 (batched reads, virtualization, no per-row I/O) are authoritative; the spine wins conflicts.
- Pinned stack from 4.1: Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new dependency is needed; the matcher uses only ECMAScript `String.prototype.normalize` and `RegExp` Unicode property escapes supported by the pinned Hermes runtime.
- The schema already carries the scope: `notes` is nullable text (≤2000 at write) and `flavor_tags` is a non-null JSON text array of lexicon ids; no migration is required or permitted here.
- Page-local `TextInput` composition follows the existing `expression-autocomplete.tsx`/`distillery-picker.tsx` precedent; `Keyboard.dismiss()` from `react-native` covers the ✕ dismiss.

### References

- [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` — Epic 4 goal, lines 279–283; Story 4.2 statement/requirements/interleave/ACs/out-of-scope, lines 908–925; Story 4.3 AND-combination context, lines 927–944]
- [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` — FR-14 with testable consequences, lines 267–275; notes-in-scope founder ruling, line 809; NFR-3 offline-always, lines 636–639]
- [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md` — AD-13 search contract (columns, NFD both sides, wildcard escaping, 120-char cap), lines 137–141; AD-14 batched-read/performance rules, lines 143–147]
- [Source: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` — search section (leading 🔍, placeholder, ✕ behavior, SR label), lines 179–208; pinned control unit, lines 84–117; page states incl. no-results ownership, lines 331–354; technical notes ("live filtering as in-memory local query"), lines 371–377]
- [Source: `design-artifacts/D-Design-System/components/form/text-field.md` — text-field DS doc (no `packages/ui-native` implementation exists; search field is page-local first use under UX-DR9)]
- [Source: `_bmad-output/project-context.md` — catalog search rule (NFD, marks stripped both sides, LIKE wildcards escaped, ≤120 chars), line 108; taxonomy/lexicon rules, lines 86–89; constitution bans, lines 42–50]
- [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-activity-ordered-catalog-listing-plan.md` — shipped Catalog contracts, callback-stability learning (wave 10), RQ-4.1 deferral, and test-layer boundaries]
- [Source: root `AGENTS.md` — Catalog listing contract (single parameterless batch read, page-local virtualized row, ID-only doorway, focus re-read with stale suppression, FlatList callback stability, performance receipt separation)]
- [Source: `apps/mobile/app/(tabs)/catalog.tsx`, `apps/mobile/src/data/catalog-read.ts`, `apps/mobile/src/data/flavor-options.ts`, `apps/mobile/src/data/origin-options.ts`, `apps/mobile/src/data/schema.ts` (notes/flavor_tags columns), `apps/mobile/src/strings/en.ts` — current implementation seams]

## Dev Agent Record

### Agent Model Used

OpenCode child agent (`bmad-create-story`), frozen route `primary-high = synthetic/hf:zai-org/GLM-5.3-Flash` (effort high) — 2026-09-14.

OpenCode child agent (`bmad-testarch-atdd`), frozen route `primary-high = synthetic/hf:zai-org/GLM-5.3-Flash` (effort high) — 2026-09-14.

OpenCode child agent (`bmad-dev-story`), frozen route `primary-high = synthetic/hf:zai-org/GLM-5.3-Flash` (effort high) — 2026-09-14.

### Debug Log References

- `_bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md` — 11/11 named active REDs, wrapper counts, and expected failure reasons.
- Green-phase wrapper receipts (2026-09-14, this worktree): `scripts/dev/test-unit.sh --filter=mobile` → 333 tests / 28 suites, 331 pass, 2 fail (exactly U01, G01); `scripts/dev/test-unit.sh --render --filter=mobile` → 310 tests / 31 suites, 309 pass, 1 fail (exactly C05). One `VERBOSE=1` escalation on the render wrapper (full stream at `apps/mobile/.turbo/turbo-test$colon$render.log`, local run product).
- Supporting probes (node --experimental-strip-types, scratch, deleted after capture): U01's 15 non-multi scope assertions all pass; `filter("h")` returns the 7-row AC1 superset, `filter("d")` returns exactly the scaffold's expected 3-row array; the G01 regex matches the `export` keyword itself (`/expo/i.test("export const X = 1;") === true`).
- Wave-1 remediation receipt (2026-09-14, step-6 closure, HEAD-after = remediation commit): F1–F3 proven scaffold-authoring defects fixed test-only (U01 query `"h"` → verified `"d"` with the 7-row `"h"` containment superset pinned explicitly; G01 module names word-boundary qualified so the `export` keyword no longer trips the `expo` arm; C05 unreachable bare-route "Your Record" line removed, all other C05 assertions kept). `scripts/dev/test-unit.sh --filter=mobile` → 333 tests, 333 passed, 0 failed (331 prior + U01 + G01); `scripts/dev/test-unit.sh --render --filter=mobile` → 310 tests, 310 passed, 0 failed (C05 green). No production file touched; typecheck/lint receipts from HEAD ec1cf48 remain valid.
- C01b automation-expansion receipt (2026-09-14, commit ae5aebd): page-side 120-char clamp pin (4.2-C01b) added to the render suite; render 310 → 311 tests, 311 passed, 0 failed (receipt recorded in the automation-expansion artifact).
- Wave-2 remediation receipt (2026-09-14, step-10 closure, HEAD-after = remediation commit): OB-1 the degenerate-input loop moved from U02 into its own pinned case 4.2-U02b with explicit per-input expected outcomes — `.*`, `[a-z]+`, regex/control/quote/SQL-comment/emoji/whitespace/oversized inputs all pin `[]` over the fixture set, so a regex-semantics stub returning all rows now fails (negative-control probe verified); OB-2 one fixture row (`row-notes`) carries `activity_at: "2026-09-08T04:00:00.000Z"` (test-fixture type widened; no production type changed), making the `filter("2026-09-08")` → `[]` exclusion pin falsifiable — `searchableFacts` reading `activity_at` would fail it; OB-3 new `row-dual` (distillery `Ardbeg` + notes `dram`) matches `"d"` via two distinct facts and the full ordered id list is pinned (`["row-override", "row-origin", "row-notes", "row-dual"]`), so a per-fact duplicate-emitting matcher fails (probe verified); the `"ardbeg"` and 8-row `"h"` superset pins re-verified against the edited fixture (`row-dual` matches `"h"` via its `Scotch` label). OB-4 this record refreshed: stale blocker narratives rewritten (implementation complete, scaffolds green), the freeze-time 16/17-vs-15/17 bookkeeping superseded by verified counts (19 U01 assertions at the freeze — both old figures were undercounts — 20 at HEAD, all green), and the render receipt updated to 311/311 at ae5aebd. `scripts/dev/test-unit.sh --filter=mobile` → 334 tests, 334 passed, 0 failed (333 prior + U02b); `scripts/dev/test-unit.sh --render --filter=mobile` → 311 tests, 311 passed, 0 failed. Test-only; typecheck/lint/gate receipts from 989f313/ae5aebd remain valid.
- `pnpm --filter mobile typecheck` exit 0; `pnpm --filter mobile lint` exit 0 with a warning baseline byte-identical to the stashed pre-change tree (139 warnings, 1 info). Gates: all 14 `scripts/gates/check-*.sh` exit 0 (including catalog-performance dev-integrity, externalized-strings, purity, import-boundaries, network-ban, token-only-styling). Shell tests: 48/49 green; `test-bmad-toolchain.sh` fails identically at the stashed base (BMAD OpenCode materialization absent in this fresh worktree — environmental); `test-turbo-pipeline.sh` fails identically at the stashed base because the committed RED scaffolds make `mobile#test` red at base (delta 6 → 2 failures).

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- Sprint-status auto-discovery independently selected `4-2-live-local-search` (first backlog story top-to-bottom); Epic 4 already `in-progress`, so only the story transitioned `backlog` → `ready-for-dev`. No production code was implemented in this step.
- ATDD froze and executed all 11 planned Story 4.2 cases: 4 Node matcher, 2 Node/SQLite boundary, and 5 component cases, each red for missing search behavior with positive discovered counts (Node 327/333, render 305/310). No production code was implemented; `4.2-B01` stays a pending/no-claim device obligation with no scaffold.
- Implemented Story 4.2 per the frozen contract: pure matcher module (`filterCatalogRows`/`truncateCatalogQuery`/`CATALOG_QUERY_MAX_LENGTH = 120`; NFD + mark-strip + case-fold both sides, substring containment over the display-ready scope, literal `%`/`_`, never-throw degenerate handling, order-preserving prefix selection, injected display mappings); additive widened read boundary (`notes` nullable string, `flavor_tags` JSON text parsed defensively with already-parsed arrays accepted for the projection re-parse, malformed rows reject as 4.1); pinned page-local search field + conditional ✕ (externalized copy incl. gate-required glyph cells, double 120 cap, `Keyboard.dismiss()`, page-local query state only, live in-memory filtering with zero re-reads, focus re-read re-applying the active query, calm zero-row degradation). 4.1 preserved: one parameterless SELECT (additively widened), authoritative order, callback identities stable across query-only changes and params rerenders, harness/receipt/doorway/chrome paths intact, no schema/migration/dependency/network change.
- FINDING F1 (blocker, scaffold defect — not edited per the no-weakening contract): `catalog-search.atdd.test.ts` 4.2-U01's final scope assertion pins `filter("h")` to exactly `["row-override", "row-origin", "row-notes"]`, which is unsatisfiable: U01's own earlier assertions pin `Other` and the type label as searched facts, and `Other`/`Scotch`/`moonshine`/`The Highlands`/`Birthday pour with Dad` all contain "h" as substrings, so AC1's containment semantic requires the 7-row superset the implementation returns (`row-override`, `row-type-other`, `row-type-retired`, `row-origin`, `row-flavor`, `row-notes`, `row-plain`); `row-override` matches "h" only via its `Scotch` type label, the same fact `row-plain` has, so no scope can include the former and exclude the latter. The unique lowercase letter producing exactly the scaffold's expected triple is `d` (`filter("d")` → `["row-override", "row-origin", "row-notes"]`), indicating an authoring typo. Every other U01 assertion (15/17) passes. RESOLVED (wave 1, 989f313): the pin was corrected to the verified letter "d" with the 7-row "h" containment superset pinned explicitly; wave 2 (step 10) pins row-dual matching "d" via two facts. Correction to the freeze-time bookkeeping: the "16/17" and "15/17" figures were inconsistent undercounts — U01 carried 19 assertions at the freeze and carries 20 at HEAD, all green.
- FINDING F2 (blocker, scaffold defect — not edited): `catalog-search.atdd.test.ts` 4.2-G01 asserts the matcher source `doesNotMatch /react-native|expo|.../i`, but `expo` is a substring of the `export` keyword, so any ES module with the exports U01/U03 require fails the regex. The intent (no React Native/Expo/store/network imports) is satisfied — the module has zero imports. RESOLVED (wave 1, 989f313): module names word-boundary qualified so the `export` keyword no longer trips the `expo` arm; G01 green.
- FINDING F3 (blocker, scaffold defect — not edited): `catalog.render.test.tsx` 4.2-C05's final assertion requires `Your Record` visible in a bare `render(<Catalog />)` tree, but the group-owned heading renders only via `GroupLayout` (the same suite's 4.1 no-chrome test pins that bare Catalog exposes no chrome, and the chrome contract forbids route-owned headings), so the line is unreachable by design. C05 passes every assertion before it (callback/projection stability across query-only changes, params-rerender stability, ID-only doorway push). RESOLVED (wave 1, 989f313): the unreachable bare-route "Your Record" line removed with every other C05 assertion kept; C05 green, and ae5aebd later added the C01b clamp pin.
- Sanctioned 4.2 re-pins (explicit, non-weakening): 4.1-U01's anchored SELECT regex and the shared `rawRow()` fixture re-pinned to the widened 11-column boundary in `catalog-read.atdd.test.ts`; the 4.1 render fixture rows gained the widened fields because 4.1-C04 drives the real widened reader. No 4.1 assertion was weakened or deleted.
- Evidence honesty: native assistive-technology, representative-ARM cold-start, and 500+ row 60 fps qualification remain pending/no-claim (`RQ-4.1` untouched; `catalog-performance-story-4-1.json` untouched); the 4.1 performance harness stays byte-compatible and all performance gates/receipt tests are green. F1–F3 are resolved (wave 1, 989f313) and the scaffolds are green end-to-end; wave 2 (step 10) further strengthened the degenerate/exclusion/dedup pins, and story completion proceeds through the loop's merge gate.

### File List

- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-live-local-search-plan.md`
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml`
- `AGENTS.md`
- `apps/mobile/src/data/catalog-search.ts`
- `apps/mobile/src/data/catalog-read.ts`
- `apps/mobile/src/data/catalog-read.atdd.test.ts`
- `apps/mobile/src/data/catalog-search.atdd.test.ts`
- `apps/mobile/app/(tabs)/catalog.tsx`
- `apps/mobile/app/(tabs)/catalog.render.test.tsx`
- `apps/mobile/src/strings/en.ts`
- `_bmad-output/test-artifacts/atdd-checklist-4-2-live-local-search.md`
- `_bmad-output/test-artifacts/automation-expansion-story-4-2-live-local-search.md`

## Change Log

- 2026-09-14: Story context created from sprint auto-discovery; Story 4.2 marked ready-for-dev. Scope pinned to the in-memory local search over 4.1's single batched read with the AD-13 normalization/wildcard/cap contract; verdict-filter combination (4.3), query-state persistence, and frozen no-results copy (4.4) explicitly excluded.
- 2026-09-14: Implemented live local search (matcher module, additively widened read boundary, pinned search field + ✕, externalized copy incl. gate-required glyph cells, DOX search-seam amendment). Unit 331/333, render 309/310 with the only failures pinned to three proven-unsatisfiable ATDD scaffold assertions (U01 "h" scope line, G01 `expo`-in-`export` regex, C05 bare-route chrome line); typecheck/lint clean at baseline; all 14 gates green; story left in-progress pending scaffold-owner resolution of F1–F3.
- 2026-09-14: Remediation wave 1/10 (step-6 closure): fixed the three proven scaffold-authoring defects test-only (U01 `"h"`→`"d"` unique-letter pin plus explicit 7-row `"h"` superset; G01 word-boundary-qualified module names so `export` no longer matches; C05 unreachable bare-route heading line removed). Unit 333/333, render 310/310; no production code changed.
- 2026-09-14: Remediation wave 2/10 (step-10 closure): falsifiable degenerate-input pins (degenerate loop promoted to its own case 4.2-U02b with per-input expected outcomes), `activity_at` exclusion oracle on one fixture row, two-fact dedup pin (`row-dual`), and record refresh (stale blocker narratives rewritten, 16/17-vs-15/17 reconciled to the verified 19-at-freeze/20-at-HEAD counts, render receipt updated to 311/311 at ae5aebd). Unit 334/334, render 311/311; test-only, no production file touched.

## Merge Ruling (2026-09-14)

Release-judge ACCEPT, ruling 1 of 3 (accept-with-named-conditions; merge-evidence packet
.worktrees/loop-control/4-2-live-local-search-20260914/merge-packet.md, archived at
_bmad-output/implementation-artifacts/merge-packet-story-4-2.md). Conditions riding the accept:
(1) Status stamped done + sprint-status reconciled at merge close; (2) e2e smoke rides only as
PRECONDITION-MISSING/pending-no-claim (receipt _bmad-output/test-artifacts/e2e-story-4-2/
smoke-precondition-missing-20260914.log), never green; (3) advisories TQ-4.2-04, A11Y-4.2-01
(rides 4.2-B01 native AT), INF-4.2-01 remain recorded. Final candidate 6f131b7 (formatter-drift
fix, whitespace-only vs 3eb8b27).

## Post-Close Completion (2026-09-14, after the host-side AVD restart)

The deferred e2e smoke arm is GREEN on the restarted AVD: real C1 flow via
`scripts/dev/test-e2e.sh smoke`, maestro rc=0 gating all 7 asserted strings, cold open on the
P4-provisioned landing, chrome + ＋/⚙ navigation exercised (AC3 + FR-1);
COLD_START_TO_INTERACTIVE_MS=2336 (x86_64 diagnostic — representative-ARM rule untouched,
publish stays fail-closed on E2-A1/E3-A1/RQ-4.1). Receipts:
_bmad-output/test-artifacts/e2e-story-4-2/smoke-green-20260914.md +
c1-smoke-green-20260914.log (local capture; supersedes the same-day PRECONDITION-MISSING receipt; the
founded-wedged AVD was the named prerequisite and nothing about the app diff changed).
Session tooling provisioned per the on-demand rule (Maestro cli-2.8.0 sha256-verified,
Temurin JDK 17 user-space). The merge ruling and its conditions are unchanged; this is new
dated evidence completing the arm. 4.2-B01 native assistive-technology, representative ARM,
and RQ-4.1 remain pending/no-claim.


## Original story contract

As Cole,
I want to filter my catalog as I type, across everything I might remember about a pour,
so that any half-memory finds its entry in keystrokes.

**Requirements grounded:** FR-14 (live-filter by typing — "Search name, origin, flavor…"; scope: name, type, origin, flavor tags, expression, notes; in-memory local query, instant, no submit/spinner; input capped at 120 chars; malformed queries degrade to no-results; AND-combines with verdict filter; ✕ clear button visible only when text present) · Search contract (live local substring match across `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag labels, and `notes`; case- and diacritic-insensitive — NFD, marks stripped both sides; `LIKE` wildcards escaped; input capped at 120 chars — AD-13, load-bearing) · NFR-3.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — scope, diacritic, wildcard-escape, and cap tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the catalog from 4.1
**When** text is typed into search
**Then** the list live-filters with no submit and no spinner across name, type, origin, flavor-tag labels, expression, and notes; matching is case- and diacritic-insensitive (NFD, marks stripped on both sides); `LIKE` wildcards in the input are escaped (a literal `%` or `_` searches as text); input is capped at 120 chars; and the field carries the placeholder "Search name, origin, flavor…"
**And** a malformed query degrades to the no-results state (never an error, never a crash), and the ✕ clear button is visible only when text is present — tapping it empties the field, restores the filter-only list, and dismisses the keyboard

**Out of scope:** verdict filter combination (4.3), query-state persistence across navigation (4.4).
