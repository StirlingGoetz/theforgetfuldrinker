---
baseline_commit: 35e5ff123514e87dc46a02031915ab9adaca2019
---
# Story 4.4: Query-State Continuity & Catalog States

Status: ready-for-dev

## Story

As Cole,
I want my search, filter, and scroll position waiting for me when I come back from an entry — and honest, calm states when there's nothing to show,
so that browsing never loses my place and never pretends to load.

## Dependencies and Scope

- Assigned directly (sprint key `4-4-query-state-continuity-catalog-states`); epic 4 is already `in-progress`, so only this story transitions `backlog` → `ready-for-dev`. Epic status is NOT touched.
- **Dependencies verified done (evidence):** Story 4.1 `_bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md` `Status: done`; Story 4.2 `4-2-live-local-search.md` `Status: done`; Story 4.3 `4-3-verdict-filter.md` `Status: done` — matching `sprint-status.yaml` lines 297–299 (`done`) with `epic-4: in-progress` (line 296) and this story `backlog` (line 300). Sprint transition recorded below.
- Builds on 4.1/4.2/4.3's shipped Catalog: the single parameterless batched read (`readCatalogRows`) with focus re-read + stale-result suppression, the authoritative `activity_at DESC → logged_at DESC → id ASC` order, display projection via `deriveEntryName`, the pinned page-local search field (double 120-char cap, ✕ clear, `Keyboard.dismiss`), the pinned verdict-filter chip row (page-local `Verdict | null` toggle, AND-intersection in `visibleRows`, unfiltered path returns the `rows` array identity), stable `FlatList` callback identities, the ID-only row doorway (`router.push("/entry/{id}")`), the tab-top-scroll registry, and the performance-harness path.
- Consumes the 2.2-built Quiet Error infrastructure: `packages/ui-native/src/components/quiet-error.tsx` (props `variant` / `message` / `action {label, onPress}`; no `code` prop) and the already-externalized read-error pair `errorStoreRead: "Couldn't load your record."` + `errorStoreReadAction: "Try again"` (`apps/mobile/src/strings/en.ts:183-184`) — consumed, never re-added.
- **Owns:** FR-16 in-session continuity (search text, verdict filter, scroll position across drill-in round trips, restored on Back; relaunch resets) and FR-17's Catalog states (no-results, empty catalog, read error, and the contractual no-loading / no-pull-to-refresh absence), including the DS-hub-spec'd `cta-button` component's first use (empty-state + page-action variants per `design-artifacts/D-Design-System/components/interactive/cta-button.md`).
- **Not owned:** Entry Detail body (4.5), detail actions / entry-missing (4.6), edit (4.7–4.8), the Settings/Data restore surface itself (E7 — the quiet link only deep-links to the existing `/settings` route, whose placeholder body is future epic work), schema/migrations/indexes, new runtime dependencies, the read seam's shape or row boundary, `catalog-read.ts` / `catalog-search.ts` changes, row anatomy changes, loading/spinner states, pull-to-refresh, sort controls, launch routing (FR-18, already shipped), or any network work.
- Performance qualification for the 500+ row Catalog remains the open pre-release blocker `RQ-4.1` (`docs/catalog-performance-release-requirement.json`); this story must not regress the 4.1/4.2/4.3 harness and makes no performance compliance claim.

## Acceptance Criteria

From `_bmad-output/planning-artifacts/epics.md` §Story 4.4 (lines 946–963), verbatim:

1. **Round-trip continuity + relaunch reset (FR-16).** **Given** an active search text, verdict filter, and scroll position **When** the user drills into an entry and returns **Then** search text, active filter, and scroll position are restored exactly; an app relaunch starts from the calm default (nothing persisted).
2. **No-results state (FR-17).** The no-results state shows "No matches — try a different search or clear the filter." (frozen) + [Clear search & filters] (one tap = full recovery) with the ＋ log action still present.
3. **Empty-catalog state (FR-17).** The empty-catalog state shows "Nothing here yet" (frozen) / "Log your first pour — it takes less than a minute." (frozen) / [Log a pour] (cta-button) / the quiet link "Restoring from a backup? Open Settings →" (frozen) deep-linking to the Settings restore surface (E7), with the ＋ log action still present.
4. **Read-error state + contractual absences (FR-17; NFR-9; UX-DR8).** A store read failure raises `ERR_STORE_READ_FAILED` (internal code, never rendered) as "Couldn't load your record." (frozen) + [Try again] with the log action still available — with no loading state and no pull-to-refresh anywhere.

**Out of scope (epics verbatim):** Entry Detail (4.5–4.6), edit (4.7–4.8).

Frozen copy inventory (8 strings; 6 new externalized cells, 2 already exist):
| Frozen string | Fate |
|---|---|
| "No matches — try a different search or clear the filter." | NEW key (additive) |
| "Clear search & filters" | NEW key (additive; distinct accessible name per the A11Y-3.2-01 one-key-per-control lesson) |
| "Nothing here yet" | NEW key (additive) |
| "Log your first pour — it takes less than a minute." | NEW key (additive) |
| "Log a pour" (empty-state CTA) | NEW key (additive — copy is byte-identical to the bottom bar's `logActionLabel`, but the CTA is a distinct control and gets its own key) |
| "Restoring from a backup? Open Settings →" | NEW key (additive) |
| "Couldn't load your record." | EXISTS (`errorStoreRead`) — consume |
| "Try again" | EXISTS (`errorStoreReadAction`) — consume |

## Readiness Gate Results

| Gate | Result | Evidence |
|---|---|---|
| 1. Acceptance coverage | PASS — all 4 AC clauses + 8 frozen strings + the no-loading/no-refresh negative mapped in the AC→Evidence Plan below | This file, "Acceptance-Coverage Map" |
| 2. Dependencies verified done | PASS — 4.1/4.2/4.3 story files `Status: done` + `sprint-status.yaml` lines 297–299; `epic-4: in-progress` (line 296) | Dependency contracts: `4-2-live-local-search.md`, `4-3-verdict-filter.md` (change seams + guardrails consumed below) |
| 3. Change surface enumerated | PASS — see "Existing Files and Change Seams"; NO detail/edit surfaces (4.5–4.8 out); drill-in restoration is testable through the existing ID-only doorway (`entry/[id].tsx` route already exists) | This file |
| 4. State-transition table | PASS — table below, produced BEFORE ATDD/coding; FR-16 × FR-17 conflict resolved | This file, "State-Transition Table" |
| 5. Cheap checks | PASS — baseline structure/size scan + 4 fast gates green (results below) | "Cheap Checks (baseline)" |
| 6. Scope-size judgment | NO SPLIT — one cohesive mechanism (session-scoped control continuity) + one state matrix over the same container; rationale below | "Scope-Size Judgment" |

## State-Transition Table

**State model (all session-scoped, page-local memory — nothing is ever written to storage):**
- Control state: `searchText: string` (cap 120, enforced twice), `verdictFilter: Verdict | null` (`null` = "All"), captured scroll offset (ref, not state).
- Read outcome: `ok | error` — **no loading state exists** (local store reads are instant; FR-17's fourth non-populated clause is the contractual absence of loading and pull-to-refresh).
- Derived presentation state (never stored), strict precedence: **read-error** → **empty-catalog** (store has zero entries, regardless of controls) → **no-results** (store non-empty, active query and/or filter, zero matches) → **active-query** (store non-empty, matches shown) → **populated** (default).
- FR-16 × FR-17 resolution (both preserved, no conflict): FR-16 governs **control lifetime** — search text, verdict filter, and scroll offset survive drill-in round trips in memory and die with the process (fresh launch = calm default: empty query, `null` filter, scroll top). FR-17 governs **presentation** — the state machine is derived from (read outcome, store count, controls); restoring controls exactly after Back may render any FR-17 state the restored controls + fresh data produce. Relaunch resets controls; FR-17 then renders populated or empty-catalog honestly. Neither requirement may clear the other's obligations: continuity never persists (FR-16) and states never silently mutate controls — the only control-clearing paths are the ✕, the re-tap toggle, and [Clear search & filters].
- State precedence rationale (reviewable decision): on an empty store an active query cannot be honestly answered by "No matches" (it implies a record exists to search), so empty-catalog dominates; controls keep their values (no invented clearing — the pinned search/filter unit stays mounted and operable); reachable in-session via Settings restore replacing the store, then returning to Catalog.

| # | Current state | Event | Precondition | Next state | Persisted effects | Ordering / precedence | Cancellation / abort | Failure recovery | Proving test |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Populated / active-query | Drill-in push (row tap through the ID-only doorway) | ≥1 visible row; doorway active | Entry Detail mounted; Catalog stays mounted in the tab stack holding controls + offset in memory | None (memory only; no storage write, no route param, no serializer) | Doorway stays ID-only; chrome unchanged | Navigation abort leaves state untouched | n/a | 4.4-COMP-001, 4.4-E2E-001 |
| T2 | Away at Entry Detail | Back / OS back (return focus) | Catalog refocuses; one re-read fires | Re-read with stale-result suppression; controls restored verbatim; scroll offset restored after the fresh data settles (native clamping to content bounds) | None | Restoration rides ONLY the return focus; a newer tab re-tap top-scroll wins; never fires during trials, read-error, or empty list | Stale read (superseded focus/unmount) discarded by the existing `current` flag | Read rejection on return → read-error state (T7), controls retained | 4.4-COMP-001, 4.4-UNIT-001 |
| T3 | Active query and/or filter | Filter toggle (chip tap / re-tap-active / "All") | Chip row mounted | Instant in-memory re-filter (existing 4.3 intersection); no scroll reset; native offset clamp applies if the list shortens | None | Existing toggle state machine unchanged; no announcement (control state only) | n/a | n/a | 4.3 suites + 4.4 continuity pins |
| T4 | Active query | Search edit (keystroke) | Field focused | Live in-memory filter over the already-read batch; offset preserved; ✕ visibility follows text presence | None | 120-char cap enforced twice; no debounce/submit/spinner | Degenerate/malformed input → zero rows, never throws | n/a | 4.2 suites + 4.4 continuity pins |
| T5 | No-results | [Clear search & filters] tap | No-results state rendered | Full recovery: `searchText=""`, `verdictFilter=null`, keyboard dismissed, scroll to top — populated default restored | None | One tap = full recovery (controls AND top); ＋ log action still present | n/a | n/a | 4.4-COMP-001, 4.4-COMP-002 |
| T6 | Populated / active-query | Catalog empty transition (store count >0 → 0 in-session, e.g. Settings restore replaces the store, then return focus) | Focus re-read lands zero rows | Empty-catalog state (dominates; controls retain values; ＋ chrome, CTA, quiet restore link render) | None | Empty-catalog > no-results (precedence row above) | Stale suppression applies | Read failure during transition → read-error | 4.4-COMP-002 |
| T7 | Any (no loading state ever existed) | Store read failure (`readCatalogRows` rejects with `ERR_STORE_READ_FAILED` internally) | Any focus re-read | Read-error state: "Couldn't load your record." + [Try again]; controls retained; list region replaced; the code is never rendered; ＋ log action still available | None | Read-error dominates every other state | No auto-retry loop | [Try again] = one user-initiated re-read; success → normal precedence resumes with controls intact; failure → state persists calmly | 4.4-COMP-002 (negatives: no spinner, no refresh, no raw code) |
| T8 | Any session state | App relaunch (process death) | — | Fresh mount: `searchText=""`, `verdictFilter=null`, offset top; populated or empty-catalog rendered per store content | **Nothing** — continuity is memory-only by construction; the only persisted app data (draft singleton, entries) is untouched by this story | Calm default per FR-16 | n/a | n/a | 4.4-UNIT-001 (fresh runtime starts empty/All/top), 4.4-E2E-001 relaunch arm |
| T9 | Calm default | Authorized performance trial (seed 512 + runner authorization) | Default state precondition holds | Harness path byte-identical to 4.1/4.2/4.3 (offset 0, empty query, `null` filter, `rows` identity fast path) | None | Trials always run from the default state; continuity restore must never fire during a trial | Trial cancellation/`cancelAnimationFrame` path untouched | n/a | 4.1/4.2 harness suites + 4.4 regression pins |

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD freeze before production changes (AC: 1–4; E3-A5/E3-A6 continuation).
  - [ ] Extend the Epic 4 test design's Story 4.4 SR/exposure matrix before the first RED: no-results body + [Clear search & filters] accessible name; empty-state reading order (heading → body → CTA → quiet link, each distinct accessible name); [Try again] name; the "no fabricated heading announcement / no loading chatter" negatives from the epic matrix (`test-design-epic-4.md` line 171).
  - [ ] Add RED scaffolds covering: round-trip restoration (query + filter + exact offset through the doorway round trip), relaunch-reset (fresh runtime starts empty/All/top), clear-all full recovery (controls cleared AND top), the four-state exact-copy/action matrix with byte-exact frozen copy from the string table, quiet-link deep-link target, read-error retry re-read, quiet-error reuse (code never rendered), and the negative inventory (no spinner, no RefreshControl, no fabricated announcements).
  - [ ] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [ ] Task 2 — Session-scoped continuity in the Catalog page (AC: 1).
  - [ ] Capture scroll offset into a ref via a referentially stable `onScroll` callback (callback-stability clause extends to scroll listeners — 4.1 wave-10 lesson); no offset in React state.
  - [ ] On Back-return focus, after the stale-suppressed re-read commits, restore the captured offset (`scrollToOffset`, non-animated, native clamping); never restore during trials, tab-top-scroll, read-error, or empty list; no storage write, no route param, no context, no serializer.
  - [ ] Prove relaunch reset by construction: fresh runtime mount = empty query, `null` filter, top (nothing persisted anywhere).
- [ ] Task 3 — Ship the DS-spec'd `cta-button` (AC: 3).
  - [ ] New `packages/ui-native/src/components/cta-button.tsx` + render test implementing `design-artifacts/D-Design-System/components/interactive/cta-button.md` verbatim: copy-free (caller-owned label), token-styled, ≥44pt/48dp, exactly-one-primary-per-screen rule, empty-state (centered, below the statement) + page-action (in-flow) variants; first consumption is the Catalog empty state — the page-action variant awaits its 5.1 consumer.
  - [ ] Respect copy-free gate position: no wording in the component; `check-externalized-strings.sh` stays green.
- [ ] Task 4 — The four-state matrix in the Catalog page (AC: 2–4).
  - [ ] Replace 4.1/4.2's interim silent read-failure catch with the read-error state: shared `QuietError` consuming the existing `errorStoreRead`/`errorStoreReadAction` keys; [Try again] performs one user-initiated re-read; the internal code is never rendered; controls retained; no auto-retry.
  - [ ] Add the no-results container (frozen body + [Clear search & filters] clearing query, filter, keyboard, and scroll — one-tap full recovery) and the empty-catalog container (frozen heading/body, [Log a pour] cta-button → log flow, quiet "Restoring from a backup? Open Settings →" link → `/settings`); ＋ log action (bottom-bar chrome) untouched in every state.
  - [ ] Implement the derived-state precedence (read-error > empty-catalog > no-results > active-query/populated) without mutating controls; state changes render instantly (no loading state, no pull-to-refresh, no toasts).
  - [ ] Additive `en.ts` cells for the six new frozen strings (distinct keys per control); decide the orphaned `catalogPlaceholderBody` key's fate explicitly (no production consumer; retire with a recorded reason or leave with one); voice rules (no "Oops", no "!", no codes); run `scripts/gates/check-externalized-strings.sh`.
- [ ] Task 5 — Verify and complete records (AC: 1–4).
  - [ ] L1 (Node): continuity decision logic and derived-state precedence over fixture rows/offsets (fresh-runtime default, restore-after-read, precedence matrix, no-storage invariant). L2 (render): mocked seam; doorway round-trip restoration; clear-all recovery; byte-exact state copy; retry re-read; deep-link target; negatives (spinner/refresh/raw code); callback stability with an active query and scroll listener; harness path intact; ID-only doorway unchanged; no route-owned chrome. L3 (real SQLite): read-failure injection proves the error state over the real store; one-query census unchanged.
  - [ ] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, the targeted `@forgetfuldrinker/test-utils` lane when touched, and `scripts/dev/test-integration.sh`; require positive test/task counters. Escalate once with `VERBOSE=1` on the same wrapper when the capped failure digest lacks root cause.
  - [ ] Run the DOX pass (root Catalog listing contract gains continuity + the four-state matrix and the cta-button first-use note), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep `4.4-E2E-001` (native round trip + relaunch), native assistive-technology, representative-ARM, and `RQ-4.1` performance evidence named pending/no-claim until machine receipts exist.

## Dev Notes

### Decisions and Guardrails

- **Continuity is page-local memory, deliberately.** `useState`/refs in `catalog.tsx` are the only home; the state survives because the tab screen stays mounted under the pushed drill-in route. 4.2/4.3 called that survival an unclaimed side effect — 4.4 claims it: the mechanism (offset capture + restore-on-return, controls verbatim) becomes asserted behavior, while the relaunch reset is proven by construction (memory dies with the process; nothing is persisted). Do NOT add storage, route params, context, or serializers — FR-16 forbids cross-relaunch persistence, and a persisted-then-cleared design would be strictly worse.
- **Scroll restoration must respect the re-read lifecycle.** The focus effect re-reads on every focus with stale-result suppression; restoring the offset before the fresh data lands loses it. Restore after the suppressed commit settles. Content may have changed (edit/restore) — native clamping to content bounds is acceptable "exact" restoration (the offset is restored exactly; the list bounds are the list's truth).
- **Precedence interactions are user-intent-ordered:** the newest explicit user action wins — tab re-tap top-scroll beats restoration; [Clear search & filters] beats everything it touches (controls + top); a returned focus never overrides a newer in-flight action. Never let restoration fight the performance trials (they pin offset 0 from the default state) or the tab-top-scroll registry.
- **The four states are data-driven arms of one container, not four pages.** One derived-state computation (precedence: read-error > empty-catalog > no-results > active-query/populated) renders either the list or one state container. No loading arm exists to build — its absence is pinned by negative tests (no `ActivityIndicator`, no `RefreshControl`, no skeleton, no toast).
- **QuietError is consumed, not re-invented.** The read-error state is the 2.2-shared `QuietError` component with the existing frozen pair; UX-DR8 (Quiet Error as the only error style — no blank pages, no crashes, no toasts as sole confirmation) is satisfied by construction. The `ERR_STORE_READ_FAILED` code stays internal, never rendered (NFR-9).
- **cta-button is DS-hub-spec'd, not invented.** `design-artifacts/D-Design-System/components/interactive/cta-button.md` pins anatomy, the exactly-one-primary rule, and both variants; the DS hub registers Catalog's empty state as its declared first use. Implement verbatim, copy-free, token-styled; do not add variants, icons, or urgency the spec lacks (zero-nag).
- **The ＋ log action is chrome, never a state casualty.** All three non-populated states keep the bottom bar's ＋ (SR "Log a pour") present — it is group chrome owned by `(tabs)/_layout`, so the states must only fill the list region and must not alter chrome.
- **The deep link is navigation only.** "Restoring from a backup? Open Settings →" pushes the existing `/settings` route; the restore surface itself (E7 / PRD 4.7) is future work. Do not build restore UI, do not add a settings section param, do not modify `settings.tsx`.
- **The performance harness is untouchable.** `catalogPerformance*` params, seed/reread authorization, native markers, `catalog-performance-ready`, the receipt view, and `check-catalog-performance.sh` contracts keep working byte-compatibly; authorized trials always run from the default state, so continuity must be a no-op there; `catalog-performance-story-4-1.json` stays immutable; `RQ-4.1` remains the open release blocker with no performance claim.
- **FlatList stability survives everything.** Data changes are real and allowed; callback identity changes are not. `renderCatalogRow`, `catalogRowKey`, momentum handlers, the new stable `onScroll`, and memoized rows stay referentially stable across query-only, filter-only, offset-restore, and state-only updates (root AGENTS.md Catalog contract; 4.1 wave-10 lesson).
- **Copy gate and purity.** All new visible/accessible copy is additive in `apps/mobile/src/strings/en.ts`, one key per control (A11Y-3.2-01); shared packages stay copy-free; the offline/network ban, import boundaries, purity, and token-only-styling gates stay green.
- **No scope drift.** No read-seam/`catalog-read.ts`/`catalog-search.ts` change, no schema/migration/index, no new runtime dependency, no loading/spinner states, no pull-to-refresh, no row-anatomy change, no sort control, no detail/edit surface, no `settings.tsx` change, no analytics.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/(tabs)/catalog.tsx` (468 lines) | 4.3 state: pinned search unit + chip row, page-local `searchText`/`verdictFilter`, `visibleRows` AND-intersection with `rows`-identity fast path, focus re-read + stale suppression, interim silent read-failure catch (`.catch` → empty rows), tab-top-scroll registration, harness wiring, ID-only doorway. | Add offset capture (stable `onScroll` → ref) + restore-on-return; replace the interim catch with the read-error state; add no-results + empty-catalog containers and the derived-state precedence; preserve callback identities, harness path, doorway, chrome, `rows` identity. |
| `packages/ui-native/src/components/cta-button.tsx` | Does not exist (9 of the 10 DS components built). | NEW per `design-artifacts/D-Design-System/components/interactive/cta-button.md` (empty-state + page-action variants, copy-free) + render test. |
| `packages/ui-native/src/components/quiet-error.tsx` | 2.2-shipped Quiet Error (message + one action; no `code` prop). | **Unchanged** — consumed for the read-error state. |
| `apps/mobile/src/strings/en.ts` (196 lines) | Typed copy incl. `catalogSearch*`, `catalogFilter*`, `catalogPlaceholderBody` (no production consumer), `errorStoreRead`/`errorStoreReadAction` (2.2, frozen). | Additive only: the six new frozen-string cells with distinct per-control keys; mutate no frozen copy; record `catalogPlaceholderBody`'s fate explicitly. |
| `apps/mobile/src/data/catalog-read.ts` / `catalog-search.ts` | One parameterless ordered read; pure verdict-free matcher. | **Unchanged.** Read failure already rejects the promise; the page's handling is 4.4's. |
| `apps/mobile/app/entry/[id].tsx` | Existing ID-only detail route (the doorway's target). | **Unchanged** — the round trip under test. |
| `apps/mobile/app/(tabs)/catalog.render.test.tsx` | 4.1–4.3 render suite incl. `catalogPlaceholderBody`-absent pin (line 313), harness, no-chrome, callback-stability arms. | Extend for continuity + state matrix; re-pin changed structure explicitly (the placeholder-absent pin's fate follows the key's recorded decision); never weaken 4.1–4.3 assertions silently. |
| `packages/ui-native` (other) | Ten-DS-component home. | No other diff; `cta-button` joins as the tenth built component per the DS hub. |
| Performance/e2e guards (`scripts/gates/check-catalog-performance.sh`, `scripts/tests/test-catalog-native-markers.sh`, `.maestro/catalog-performance*.yaml`) | 4.1 receipts and native marker contracts. | Remain green and unmodified in behavior; retained history immutable. |

### Acceptance-Coverage Map (AC → evidence plan)

| # | AC clause / frozen copy | Evidence plan |
|---|---|---|
| 1a | Search text + filter restored exactly after drill-in round trip | 4.4-COMP-001 render arm (mocked doorway round trip), 4.4-E2E-001 native arm (pending/no-claim) |
| 1b | Scroll position restored exactly on Back | 4.4-COMP-001 (offset capture/restore through the re-read seam); native arm pending |
| 1c | Relaunch starts from calm default (nothing persisted) | 4.4-UNIT-001 (fresh runtime = empty/All/top; no-storage invariant), 4.4-E2E-001 relaunch arm (pending) |
| 2 | "No matches — try a different search or clear the filter." + [Clear search & filters] one-tap full recovery + ＋ present | 4.4-COMP-002 byte-exact copy + recovery action; 4.4-COMP-001 full-recovery-returns-to-top; SR matrix |
| 3 | "Nothing here yet" / "Log your first pour — it takes less than a minute." / [Log a pour] cta-button / "Restoring from a backup? Open Settings →" → `/settings` + ＋ present | 4.4-COMP-002 byte-exact copy + deep-link target; cta-button render test (DS spec); SR reading order |
| 4a | `ERR_STORE_READ_FAILED` internal, never rendered; "Couldn't load your record." + [Try again] | 4.4-COMP-002 with L3 read-failure injection (real SQLite); quiet-error reuse; code-never-rendered negative |
| 4b | Log action still available in read-error | 4.4-COMP-002 chrome arm |
| 4c | No loading state and no pull-to-refresh anywhere | 4.4-COMP-002 negative inventory (no `ActivityIndicator`, no `RefreshControl`, no skeleton, no toast) |

### Cheap Checks (baseline, 2026-09-15, worktree at `baseline_commit`)

- Size/structure scan of the changed surface: `catalog.tsx` 468 lines (largest mobile page; growth projected ≈ +150–190 lines for continuity + state matrix; no documented hard line cap — monitored, not gated), `en.ts` 196, `catalog-read.ts` 229, `catalog-search.ts` 82. Structure: page logic stays in the page (UX-DR9 page-local precedent); only the DS-spec'd `cta-button` lands in `packages/ui-native`.
- Fast gates on the baseline tree (all PASS): `check-externalized-strings.sh`, `check-skeleton-shape.sh`, `check-import-boundaries.sh`, `check-purity.sh`.
- Growth watch: if the Catalog page exceeds cohesive single-page ownership after the state matrix lands, extract pure derived-state/continuity decision logic into a plain-Node-testable `src/data`/`src/navigation` module at review time — not before (no premature module).

### Scope-Size Judgment

**No split.** The story is one cohesive mechanism (session-scoped control continuity — a single state field set: query, filter, offset) plus one state matrix (four FR-17 clauses over the same container and read lifecycle). The split signal — multiple independently shippable mechanisms or distinct journeys — is absent: continuity without the states ships no FR-17 acceptance; the states without continuity leave FR-16 unclaimed; both render from the same `catalog.tsx` container and the same re-read lifecycle. The only adjacent component (`cta-button`) is small, DS-spec'd, and consumed only here. All original ACs are preserved through the mapping above; readiness records `originalStory: 4-4` with no decomposition.

### ATDD Artifacts (planned)

- Story-scoped test design extension + checklist receipt: `_bmad-output/test-artifacts/test-design/test-design-story-4-4-query-state-continuity-catalog-states.md` and `_bmad-output/test-artifacts/atdd-checklist-4-4-query-state-continuity-catalog-states.md` (TEA ATDD child before the first RED, per the interleave contract).
- Epic-level test rows of record: `4.4-UNIT-001`, `4.4-COMP-001`, `4.4-COMP-002`, `4.4-E2E-001`, risk rows E4-R08/R09/R11, and the SR matrix row — in `_bmad-output/test-artifacts/test-design-epic-4.md` (referenced, NOT rerun or modified here).
- Frozen pre-scaffold HEAD: `35e5ff123514e87dc46a02031915ab9adaca2019` (this file's `baseline_commit`).

### Previous Story Intelligence

- 4.1 wave 10 proved `FlatList` callback identity is load-bearing (unstable callbacks reconcile prepared cells and poison frame series). The new `onScroll` obeys the same rule as `renderCatalogRow`/momentum handlers.
- 4.2 pinned: query state is page-local only; focus re-read re-applies the active query under stale suppression — ride on top of that lifecycle, never replace it.
- 4.3 pinned: filter state page-local only; the `rows`-identity fast path keeps trials byte-compatible; zero-match stays calm and copy-free — 4.4 now adds the frozen copy exactly where 4.2/4.3 deliberately refused to invent it.
- Epic 3's dominant review defect class was accessibility timing/exposure (E3-A6): extend the SR matrix before the first RED; E3-A5: every scaffold executes at least once before any freeze claim.
- The 4.2/4.3 e2e smoke arms executed only after host-side AVD work (post-merge completion records); the same pending/no-claim honesty applies to `4.4-E2E-001` until a machine receipt exists.
- 2.2 built the QuietError infrastructure and the read-error string pair precisely for this page state — consume, never re-add.

### Testing Requirements

- **L1 Node:** continuity/precedence decision logic over fixture rows and offsets — fresh-runtime default (empty/All/top), restore-after-read ordering, precedence matrix (read-error > empty-catalog > no-results), no-storage invariant, degenerate states never throw.
- **L2 render:** mocked batched seam; doorway round trip restores query/filter/offset; clear-all full recovery (controls + top + keyboard); byte-exact frozen copy from the string table in every state; [Try again] triggers exactly one re-read; deep-link target; cta-button empty-state consumption; negatives (no spinner, no `RefreshControl`, no raw code, no fabricated announcements); callback stability with an active query AND scroll listener; `catalog-performance-ready`/receipt path intact; ID-only doorway unchanged; no route-owned chrome.
- **L3 real SQLite:** migrated test database; injected read failure proves the error state over the real store; one-query census unchanged; the SELECT gains nothing.
- **Regression:** existing catalog Node/render suites, `packages/ui-native` suites, externalized-strings gate, purity/import boundaries, offline/network ban, wiring/taxonomy gates, token-only styling, and data/store suites stay green. Do not weaken 4.1/4.2/4.3-era assertions silently; re-pin with an explicit 4.4 reason.
- **Evidence honesty:** `4.4-E2E-001` (native round trip + relaunch), native assistive-technology, representative-ARM cold-start, and 500+ row 60 fps qualification remain pending/no-claim obligations outside the wrappers (`RQ-4.1`); component simulations never establish them.

### Architecture and Technical Context

- FR-16 (PRD §286–292: continuity across drill-in round trips; "State does **not** persist across app relaunch — fresh launch opens the calm populated default"), FR-17 (PRD §293–301: the four non-populated clauses with contractual copy), FR-18 (chrome/launch routing context), NFR-9 (`ERR_STORE_READ_FAILED` — the only error this page can raise; codes never rendered), UX-DR8 (Quiet Error as the only error style — epics.md §202), and the frozen-copy-surfaces rule (PRD §706) are authoritative; the spine wins conflicts.
- Canonical page spec: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` — Empty State object (§250–260), Page States table (§331–343: five states + "Deliberately absent: Loading … pull-to-refresh"), post-audit amendment #2 (§21: quiet restore link, reduced-emphasis quiet-text-button pattern, founder ruling "restore discoverable at the exact moment the catalog is empty").
- DS hub: `design-artifacts/D-Design-System/00-design-system.md` §321 registers "CTA button (empty-state + page-action variants)" → `components/interactive/cta-button.md` (extracted 2026-07-31; Catalog empty state is the declared first use).
- Pinned stack (unchanged): Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new runtime dependency is needed; `ERR_STORE_READ_FAILED` comes from `@forgetfuldrinker/domain` — never re-declare it.
- Latest-tech research: skipped deliberately — every API this story needs (`FlatList` `onScroll`/`scrollToOffset`, Expo Router focus/push/back, `QuietError`, `VerdictSelector`) is established in-repo under the frozen stack; per the context-resolution hierarchy, local type definitions and workspace artifacts are authoritative and no remote research is required.

### Project Structure Notes

- Alignment: page logic in `apps/mobile/app/(tabs)/catalog.tsx`; the tenth DS component in `packages/ui-native/src/components/` per the DS hub; copy in `apps/mobile/src/strings/en.ts`; pure logic stays plain-Node testable (no RN/Expo imports outside the page); public-entry imports only.
- Detected variances: none new. `catalogPlaceholderBody` is a pre-existing orphaned key (2.4 placeholder, no production consumer since 4.1; only a render-test absence pin references it) — its fate is an explicit recorded decision in Task 4, not silent drift.
- The read seam, matcher, and row boundary stay untouched; failure presentation is page-level (the seam keeps rejecting with 4.1 semantics).

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-4.4] (lines 946–963, verbatim ACs) + [Source: _bmad-output/planning-artifacts/epics.md#UX-DR8] (line 202)
- [Source: _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#FR-16 / FR-17 / FR-18 / NFR-9 / frozen-copy-surfaces] (§286–311, §660–674, §706)
- [Source: design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md#Empty-State / Page-States / amendment-2] (§250–260, §331–343, §21)
- [Source: design-artifacts/D-Design-System/00-design-system.md] (§321) + [Source: design-artifacts/D-Design-System/components/interactive/cta-button.md] (whole spec)
- [Source: _bmad-output/test-artifacts/test-design-epic-4.md] (4.4 rows §129–131, §156, §171; risks E4-R08/R09/R11 §60–63; interworking §245)
- [Source: AGENTS.md#Catalog-listing-contract / #User-facing-copy-gate] + [Source: _bmad-output/project-context.md]
- Dependency contracts: [Source: _bmad-output/implementation-artifacts/4-2-live-local-search.md], [Source: _bmad-output/implementation-artifacts/4-3-verdict-filter.md], [Source: _bmad-output/implementation-artifacts/4-1-activity-ordered-catalog-listing.md]
- Loop contracts: [Source: _bmad-output/planning-artifacts/implementation-loop-story.md#Readiness-before-ATDD-or-coding] (§3), [Source: _bmad-output/planning-artifacts/implementation-loop-task.md]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

- 2026-09-15: Ultimate context engine analysis completed - comprehensive developer guide created. Story context created for the assigned sprint key `4-4-query-state-continuity-catalog-states` (direct assignment, not auto-discovery); Status → ready-for-dev. Scope pinned to FR-16 in-session continuity (query/filter/scroll across drill-in round trips, relaunch reset by construction) + FR-17's four-state matrix (no-results, empty catalog, read error via shared QuietError, and the contractual no-loading/no-refresh absence) + the DS-spec'd cta-button first use. Detail/edit surfaces (4.5–4.8), the Settings restore body (E7), and the read seam stay out. Sprint transition `backlog → ready-for-dev` recorded (one line; everything else verbatim).
