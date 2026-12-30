---
ticket: 6
type: feature
status: done
baseline_revision: 236ce9e35835a62bc13ab23c1cfc758d09215c4b
---

# Story 4.6: Detail Actions & Entry-Missing Handling

Original build status: done

## Story

As Cole,
I want exactly the actions I need on an entry — and a calm answer when an entry isn't there,
so that the page never surprises me and never dead-ends me.

## Dependencies and Scope

- Assigned directly (sprint key `4-6-detail-actions-entry-missing-handling`); epic 4 is already `in-progress`, so only this story transitions `backlog` → `ready-for-dev`. Epic status is NOT touched.
- **Dependencies verified done (evidence recorded, not re-verified):** Story 4.1 (PRs #606/#640; RQ-4.1 deferral of record), Story 4.2 (PR #644), Story 4.3 (PR #649), Story 4.4 (PR #651), Story 4.5 (PR #652, landed `e32cc1ff`) — matching `sprint-status.yaml` development_status lines 297–301 (`done`), `epic-4: in-progress` (line 296), this story `backlog` (line 302). Sprint transition recorded below.
- Builds on the shipped 4.5 read view: `apps/mobile/app/entry/[id].tsx` is the complete fresh read view over the 2.4 single-doorway infrastructure (ID from route params only, `useFocusEffect` mount/param-change/focus-return re-reads with `cancelled` stale suppression, `DrillInHeader` back chrome, `readEntryRow` seam). **4.6 adds the action chrome and replaces the not-found/unreadable placeholder arm — the doorway, the seam, the header chrome, and the found-row body stay.**
- **Owns:** the FR-21 detail action inventory — exactly Back (context preserved per FR-16, verify-only: 4.4 delivered) + the pinned contextual action bar with exactly "Share" and "Edit" (frozen labels, calm styling, equal width) — the entry-ID handoffs to the `/edit` and `/share` destinations (placeholder route stubs until 4.7 / E6), the notes long-press OS-native copy, the re-read/re-render-on-return verification, and the FR-22 entry-missing/corrupt full-page Quiet Error (`ERR_ENTRY_NOT_FOUND` — "This entry can't be found." + Back, never blank, never crash, internal code never rendered).
- **Not owned (recorded out of scope — epics verbatim):** the share flow itself (E6), the edit page body (4.7–4.8), any Catalog/list behavior change, any read-seam/projection/schema change, any new DS component or runtime dependency, any network work, no performance claims (RQ-4.1 remains the open pre-release blocker, untouched), no native AT/copy receipts (pending/no-claim obligations).

## Acceptance Criteria

From `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` §Story 4.6 (lines 995–1006), verbatim:

1. **Action inventory (FR-21; UX-DR7).** **Given** an open Entry Detail **When** the action bar is inspected and used **Then** it offers exactly Back (query state preserved per FR-16), Edit (entry loaded), and Share (entry-ID handoff to the share flow — destination placeholder until E6) — the action bar shows exactly "Share" and "Edit" (frozen labels, calm styling, equal width) — long-press on notes invokes the OS-native copy, chips/sliders are non-interactive read mode (no press state, no drag handler), and returning from Edit re-reads and re-renders.
2. **Negative inventory (FR-21).** No delete, inline editing, related-entries rail, external deep links, or other long-press menus exist (negative-inventory test).
3. **Entry-missing handling (FR-22; UX-DR8).** **Given** an entry ID that is missing or corrupt **When** Entry Detail opens **Then** `ERR_ENTRY_NOT_FOUND` renders as the full-page Quiet Error "This entry can't be found." (frozen) + Back — never a blank page, never a crash.

**Out of scope (epics verbatim):** the share flow itself (E6), edit page (4.7–4.8).

Frozen copy inventory (additive keys; everything else consumed):
| Frozen string | Fate |
|---|---|
| "Share" / "Edit" (action bar labels, PRD FR-22 feature copy block) | NEW keys (additive, one per control — A11Y-3.2-01) |
| "↑" / "✎" (2.2 spec §7 action icons) | NEW glyph keys (additive — `catalogSearchGlyph` precedent: rendered JSX text externalized like any copy) |
| Edit/Share stub placeholder bodies | NEW keys (additive — DEV-final one-liners under the voice rules, `settingsPlaceholderBody` precedent; not founder-frozen) |
| "This entry can't be found." / "Back" (Quiet Error message + recovery action) | EXIST `errorEntryNotFound` / `errorEntryNotFoundAction` (strings lines 200–201) — consume, never re-add |
| "Back" (drill-in chrome exit label) | EXIST `backActionLabel` — consume |
| `entryDetailPlaceholderBody` ("This entry can't be found right now.") | Production consumer ENDS with this story's verified placeholder-arm replacement; the key is removed or tombstoned in that same verified change (never silently dead) — decision + receipts recorded |

## Readiness Gate Results

| Gate | Result | Evidence |
|---|---|---|
| 1. Acceptance coverage | PASS — all 3 AC clauses + the negative inventory + frozen labels mapped in the AC→Evidence Plan | This file, "Acceptance-Coverage Map" |
| 2. Dependencies verified done | PASS — 4.1–4.5 story files `Status: done` + `sprint-status.yaml` lines 297–301; `epic-4: in-progress` (line 296) | Recorded per assignment; PR evidence #606/#640/#644/#649/#651/#652 |
| 3. Change surface enumerated | PASS — one existing page (`[id].tsx` additive chrome + error arm), two NEW route stubs, additive `en.ts` cells, render-suite extensions; no `packages/ui-native`/seam/projection/Catalog diffs expected | This file, "Existing Files and Change Seams" |
| 4. Independent failure modes | PASS — false error paint pre-commit, error flash on every open, handoff without the ID, invented action/icon copy, custom long-press menu, silent placeholder key decay | This file, "Failure Modes (independent)" |
| 5. Evidence cost | PASS — wrappers named per layer; native navigation/copy/AT and representative-ARM arms stay pending/no-claim | This file, "Testing Requirements" |
| 6. Scope-size judgment | NO SPLIT — one bounded page surface (additive chrome + error arm + two stubs); rationale below | This file, "Scope-Size Judgment" |
| 7. State-transition table | REQUIRED and present — the story touches read/error transitions (found ↔ not-found/corrupt; re-read on focus-return) | This file, "State-Transition Table" |
| 8. Cheap checks | PASS — baseline structure/size scan + 6 fast gates green at `baseline_commit` | This file, "Cheap Checks (baseline)" |

## State-Transition Table

The entry detail page is read-only (no writes, no persistence anywhere — every row: no persisted effects). Read lifecycle: `readEntryRow` over `useFocusEffect` (mount/param/focus-return, `cancelled` stale suppression). The page-local monotonic `firstReadLanded` flag (4.4 catalog precedent) is set at the FIRST read commit (success OR failure) and never resets — before it lands, no error and no body may paint (bare drill-in chrome only).

| # | Current state | Event | Precondition | Next state | Persisted effects | Failure recovery | Proving test |
|---|---|---|---|---|---|---|---|
| T1 | Pre-first-commit (bare chrome) | mount/param-change read commits FOUND | valid id, row found | Found body + action bar (Share · Edit) | none | n/a | 4.6-COMP-001 mount arm |
| T2 | Pre-first-commit | read commits NOT-FOUND (seam `null` or rejection) | id absent from store | Full-page Quiet Error "This entry can't be found." + Back | none | Back → parent | 4.6-COMP-002 |
| T3 | Pre-first-commit | read commits UNREADABLE row | corrupt type/verdict or unparseable `logged_at` (projection → `null`) | Same full-page Quiet Error (FR-22 "corrupt") | none | Back → parent | 4.6-COMP-002 unreadable arm |
| T4 | Found body | focus-return re-read (return from Edit/Share/back) | screen stayed mounted | Found body re-rendered from the fresh read (values never assumed) | none | stale `cancelled` result never repaints | 4.6-COMP-001 return arm; 4.5-C07 re-pin |
| T5 | Found body | focus-return re-read commits missing/corrupt | entry vanished (e.g. restore replaced the record) | Full-page Quiet Error + Back (stale rows dropped, never shown beside the error) | none | Back → parent | T5 transition arm |
| T6 | Error | focus-return re-read commits FOUND | entry reappears | Found body + action bar | none | — | T6 transition arm |
| T7 | Found body | Share tap | — | Push `/entry/{id}/share` (entry-ID handoff; placeholder stub until E6) | none | — | 4.6-COMP-001 handoff arm |
| T8 | Found body | Edit tap | — | Push `/entry/{id}/edit` (entry-ID handoff; placeholder stub until 4.7) | none | — | 4.6-COMP-001 handoff arm |
| T9 | Any | Back tap / system back | — | `router.back()` → parent (FR-16 catalog continuity — 4.4 delivered, verify only) | none | — | re-pinned doorway arms |
| T10 | Pre-first-commit | (no commit yet) | — | bare chrome only — never the error, never found furniture, never the action bar | none | — | no-false-error arm (4.4 first-read-landed precedent) |

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD freeze before production changes (AC: 1–3; E3-A5/E3-A6 continuation).
  - [ ] Produce the story test brief (testarch-test-design story-delta, `run_key story-4-6-detail-actions-entry-missing-handling`) + checklist receipt under `_bmad-output/test-artifacts/`, referencing the epic rows of record (never duplicating the epic file).
  - [ ] Extend the SR matrix's 4.6 row into the story delta for THIS story's portion: the 4.5 reading order gains the Share → Edit tail (2.2 spec §260) and the missing-state exposure (message then Back); prohibited: delete/inline/related/external actions, other long-press menus, interactive read objects, invented announcements.
  - [ ] Add RED scaffolds covering: the exact action inventory (exactly two action-bar actions + back chrome; frozen labels; icons; calm/equal-width via DS consumption), ID-only handoffs (encoded id in the pushed path; stubs params-only), notes OS-native copy seam (`selectable`, no custom handler), chips/sliders non-interactive re-assertion, return-from-Edit re-read/re-render, the negative inventory census, the full-page Quiet Error (frozen copy, Back action, no code, no blank/crash), the T10 no-false-error arm, and the T5/T6 transitions.
  - [ ] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [ ] Task 2 — Additive strings + copy gate (AC: 1, 3).
  - [ ] Add the frozen action labels ("Share", "Edit"), the two glyph cells ("↑", "✎"), and the two stub placeholder-body keys to `apps/mobile/src/strings/en.ts` (distinct keys per control — A11Y-3.2-01; byte-exact frozen labels; voice-ruled DEV-final placeholder one-liners; no codes, no "Oops", no "!"); consume `errorEntryNotFound(+Action)`/`backActionLabel`, never re-add.
  - [ ] Resolve `entryDetailPlaceholderBody`'s end-of-life in the same verified change (remove or tombstone per the frozen-copy table; update its strings/voice-suite assertions with an explicit 4.6 reason); run `scripts/gates/check-externalized-strings.sh`.
- [ ] Task 3 — Placeholder route stubs (AC: 1 handoffs).
  - [ ] NEW `apps/mobile/app/entry/[id]/edit.tsx` and `apps/mobile/app/entry/[id]/share.tsx` on the `settings.tsx` precedent: ID from route params only, `DrillInHeader` back chrome (exit label `backActionLabel`; title reuses the same frozen action-label cell — settings precedent: one concept, one key), string-keyed placeholder body, token-only styling. 4.7 replaces the edit body; E6 replaces the share body.
- [ ] Task 4 — The page surface in `apps/mobile/app/entry/[id].tsx` (AC: 1–3).
  - [ ] Found body: render the pinned `ActionBar` (consumed UNMODIFIED — equal-width calm 1–3-action bar, icon-with-label rule satisfied with "↑ Share" / "✎ Edit") after the `ScrollView`; actions push `/entry/{encodeURIComponent(id)}/share|edit`; testIDs ride the component's `action-bar-action-{key}` scheme (spec Object IDs `entry-detail-share`/`entry-detail-edit` map through it — DrillInHeader naming precedent; re-pin at rendered seams).
  - [ ] Notes body: add `selectable` (OS-native selection/copy on long-press — never a custom `onLongPress` menu; never `Linking`, never external).
  - [ ] Replace the placeholder arm with the full-page `QuietError` (variant `"full-page"`, message `errorEntryNotFound`, action label `errorEntryNotFoundAction`, `router.back()`) behind the `firstReadLanded` gate (T1–T10); DrillInHeader chrome stays; the internal code `ERR_ENTRY_NOT_FOUND` is never rendered.
  - [ ] Keep unchanged: ID-only param doorway, `useFocusEffect` lifecycle, `readEntryRow` seam, found-row body sections, one scroll container, token-only styling, OS font scaling.
- [ ] Task 5 — Verify and complete records (AC: 1–3).
  - [ ] L2 (render): action-bar inventory + handoffs + notes seam + negative census + error arms (T2/T3/T5/T6/T10) with frozen copy from the string table; stub suites (back-only chrome, params-only, placeholder body); explicit 4.6 re-pins of every 4.5 placeholder-arm assertion (never weakened silently).
  - [ ] L3 (real SQLite): missing-id read → error surface arm over the migrated test database (extends the `4.5-INT-001` harness); the read stays read-only.
  - [ ] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke`; require positive test/task counters; escalate once with `VERBOSE=1` on the same wrapper when a capped digest lacks root cause.
  - [ ] Run the DOX pass (the entry-detail read-view contract's "no error surfaces (4.6)" clause and the placeholder-charter notes change with this story — update the nearest owning AGENTS.md section), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep `4.6-E2E-001` (parent doorway reuse, Back state preservation, native OS notes copy), native AT traversal, and representative-ARM evidence named pending/no-claim until machine receipts exist.

## Dev Notes

### Decisions and Guardrails

- **The action bar is consumed, not invented.** `ActionBar` (`packages/ui-native`) already implements the born-here 2.2 pattern: 1–3 equal-width calm actions, 56dp + safe-area pinned chrome, hairline boundary, icon-with-label REQUIRED for multi-action rows. Pass exactly two actions — `{key: "share", label: "Share", icon: "↑"}` and `{key: "edit", label: "Edit", icon: "✎"}` (2.2 spec §7; PRD FR-22 copy block: 'action bar "Share" · "Edit", calm styling, equal width'). No `packages/ui-native` diff this story.
- **Handoffs are entry-ID-only, params-only at the destination.** `router.push(\`/entry/${encodeURIComponent(id)}/edit\`)` / `.../share` (catalog doorway precedent). The stubs receive the ID from route params ONLY and read nothing — "Edit (entry loaded)" is 4.7's fresh-read proof; "share flow re-reads" is 6.1's. At this story the destinations are placeholder stubs, so the handoff proof is the encoded-ID arrival + params-only consumption.
- **Back and return-from-Edit are verify-only.** FR-16 query/scroll/filter continuity and the focus-return re-read are 4.4/2.4-delivered contracts riding the unchanged `useFocusEffect`; 4.6 adds re-assertions, never a second mechanism.
- **Notes copy is the OS path.** `selectable` on the notes `Text` gives long-press → OS-native selection/copy exactly as the 2.2 spec states; adding any custom long-press handler/menu would violate the negative inventory. The device copy-sheet itself is OS surface — component proof stays at the `selectable` seam; native proof is `4.6-E2E-001`'s pending obligation.
- **The error arm replaces the placeholder — gated, so opens stay calm.** Today the `display === null` arm paints pre-commit (4.5 pinned behavior). Replacing it unguarded would flash a full-page error + Back pressable on EVERY open — the exact false-state the 4.4 catalog gate exists to prevent. The `firstReadLanded` flag (T10) is therefore part of the verified change; every 4.5-era placeholder assertion is re-pinned with an explicit 4.6 reason. Both not-found AND unreadable rows funnel to the same Quiet Error (FR-22 says "missing/corrupt").
- **Codes never render.** `ERR_ENTRY_NOT_FOUND` is the internal NFR-9 code; `QuietError` physically has no `code` prop. The frozen message + Back are the only exposure; never a blank page, never a crash (the seam's rejection path already resolves to the same rendering).
- **No scope drift.** No delete/inline-edit/related-rail/external links, no other long-press menus, no Catalog diff, no `entry-read.ts`/projection/schema changes, no new DS component, no new runtime dependency, no network, no analytics, no toasts, no Edit/Share payload work (E6/4.7 own their pages).

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/entry/[id].tsx` (335 lines) | 4.5 read view: doorway + focus lifecycle + found body + placeholder arm (lines ~147–167). | Additive: `ActionBar` after the `ScrollView`, `selectable` notes, gated full-page error arm replacing the placeholder. Doorway/seam/chrome/body preserved. |
| `apps/mobile/app/entry/[id].render.test.tsx` (691 lines) | 2.4 doorway arms + 4.5 acceptance suite (placeholder arms pinned at lines ~67/545/593). | Extend + explicitly re-pin the placeholder-arm assertions with a 4.6 reason. |
| `apps/mobile/app/entry/[id]/edit.tsx`, `.../share.tsx` | Do not exist. | NEW placeholder stubs (Task 3; `settings.tsx` precedent) + their render suites. |
| `apps/mobile/src/strings/en.ts` (229 lines) | Typed copy incl. `errorEntryNotFound(+Action)` (lines 200–201), `entryDetailPlaceholderBody` (line 103). | Additive only: 2 labels + 2 glyphs + 2 stub bodies; resolve the placeholder key per the frozen-copy table. |
| `packages/ui-native` (`action-bar.tsx` 118, `quiet-error.tsx` 97, `drill-in-header.tsx` 93) | Public components, mode matrices shipped. | **Consumed unmodified** — no diffs expected. |
| `apps/mobile/src/data/entry-read.ts` (39) / `entry-detail-projection.ts` (196) | Stable seam + projection (defensive parse → unreadable-row `null`). | **Unchanged** — the error arm consumes the existing shapes. |
| `apps/mobile/app/(tabs)/catalog.tsx` (695 lines) | 4.4 state; doorway + FR-16 continuity shipped. | **Unchanged** — Back/return verification only. |
| `apps/mobile/src/data/schema.ts` | `entries` table. | **Unchanged** — read-only page. |

### Acceptance-Coverage Map (AC → evidence plan)

| # | AC clause / frozen copy | Evidence plan |
|---|---|---|
| 1a | Exactly Back + Edit (entry loaded) + Share (entry-ID handoff, placeholder destination) | 4.6-COMP-001 inventory + handoff arms (encoded id in pushed path; stub params-only) |
| 1b | "Share"/"Edit" frozen labels, calm styling, equal width | L2 byte-exact labels from the string table; DS consumption pin (ActionBar props + rendered testIDs/icons) |
| 1c | Long-press notes → OS-native copy | L2 `selectable` seam + no-custom-handler negative; native copy = 4.6-E2E-001 pending |
| 1d | Chips/sliders non-interactive (no press state, no drag handler) | 4.5 read-mode re-assertions + inventory census |
| 1e | Returning from Edit re-reads and re-renders | T4 arm over the unchanged focus lifecycle; 4.5-C07 re-pin |
| 2 | Negative inventory (no delete/inline/related-rail/external links/other long-press) | L2 pressable/handler census (exactly back chrome + 2 actions; `selectable` notes; zero `Linking`) |
| 3 | Missing/corrupt → full-page Quiet Error "This entry can't be found." + Back; never blank/crash/code | 4.6-COMP-002 + L3 real-SQLite missing-id arm + T2/T3/T5/T6/T10 transitions |

### Failure Modes (independent)

1. **False error pre-commit** — the uninitialized state painting the Quiet Error on every open; fenced by T10 (first-read-landed gate).
2. **Flash regressions** — error or action chrome appearing/disappearing around commits; fenced by the transition arms (T1–T6) and stale suppression re-pins.
3. **Handoff drift** — actions pushing unencoded/unparameterized paths or stubs reading anything but params; fenced by the encoded-ID + params-only arms.
4. **Copy/vocabulary drift** — invented labels/icons, re-added error cells, rendered codes; fenced by string-table byte-exact pins + the copy gate.
5. **Long-press menu drift** — a custom menu or handler replacing OS-native copy; fenced by the census (no `onLongPress` outside OS selection).
6. **Silent placeholder decay** — `entryDetailPlaceholderBody` left dead-but-imported or suites weakened without reason; fenced by the recorded remove/tombstone decision + explicit re-pins.

### Cheap Checks (baseline, 2026-09-16, worktree at `baseline_commit`)

- Size/structure scan of the touched surface: `[id].tsx` 335, `[id].render.test.tsx` 691, `en.ts` 229, `entry-read.ts` 39, `entry-detail-projection.ts` 196, `catalog.tsx` 695 (unchanged), `action-bar.tsx` 118, `quiet-error.tsx` 97, `drill-in-header.tsx` 93 (all unchanged). Structure: chrome composition stays in the page route; two NEW stub routes under `app/entry/[id]/`; zero expected `packages/ui-native` diffs.
- Fast gates on the baseline tree (all PASS): `check-externalized-strings.sh`, `check-skeleton-shape.sh`, `check-import-boundaries.sh`, `check-purity.sh`, `check-network-ban.sh`, `check-token-only-styling.sh`.
- Growth watch: if the page route grows past cohesive single-page ownership after the chrome lands, extract pure sub-composition at review time — not before (4.4/4.5 precedent).

### Scope-Size Judgment

**No split.** 4.6 is one bounded page surface: additive action chrome + a gated error arm on one route, two placeholder stubs on the already-contracted route shapes, and additive string cells. The split signal — multiple independently shippable mechanisms or distinct journeys — is absent: the action inventory without the handoff destinations is not FR-21; the error arm without the actions is not FR-22; both share one read lifecycle and one test brief. The adjacent mechanisms that might tempt a split are all out of scope by epics: the edit page (4.7–4.8) and the share flow (E6). All original ACs are preserved through the mapping above; readiness records `originalStory: 4-6` with no decomposition.

### ATDD Artifacts (planned)

- Story test brief: `testarch-test-design` story-delta with `run_key story-4-6-detail-actions-entry-missing-handling`; checklist receipt under `_bmad-output/test-artifacts/` (TEA ATDD child before the first RED, per the interleave contract).
- Epic-level rows of record (referenced, NOT rerun or modified here): `4.6-COMP-001`, `4.6-COMP-002` (`test-design-epic-4.md` lines 136–137), `4.6-E2E-001` (line 157); risk E4-R06 (line 53); SR matrix 4.6 row (line 173).
- Frozen pre-scaffold HEAD: `236ce9e35835a62bc13ab23c1cfc758d09215c4b` (this file's `baseline_commit`).

### Previous Story Intelligence

- 4.5 deliberately deferred this story's surface and pinned the charter: the not-found/unreadable placeholder arms (render lines ~545/593) wait for 4.6 to replace them; the SR matrix 4.5 row already ends at "→ Share → Edit" (test-design line 172) — 4.6 owns that tail.
- 4.4's first-read-landed gate is the sanctioned pattern for not painting false states before the first commit — reuse its semantics, don't reinvent.
- 4.5's wave-1 lesson: composed/merged accessibility exposure is where review findings concentrated — pin the action bar's per-action merged elements and the error arm's message-then-Back exposure in the same pass; A11Y-3.2-01: one key per control, never a shared SR label.
- 4.1's callback-identity lesson applies to the two new `onPress` closures — keep them referentially stable where the harness asserts.
- 2.4 pinned the single-doorway seam with the note "4.5/4.6 replace the body; the doorway and the seam stay" — still this story's charter.

### Testing Requirements

- **L2 render:** action-bar inventory (exactly two actions, frozen labels/icons, calm/equal-width consumption, rendered testIDs), handoff arms (encoded id, params-only stubs), notes `selectable` seam + no-custom-handler negative, read-only re-assertions, negative census, error arms (T2/T3/T5/T6/T10) with frozen copy, message-then-Back exposure, no code/blank/crash; stub suites; explicit 4.6 re-pins of the 4.5 placeholder arms.
- **L3 real SQLite:** missing-id read → error surface (extends the `4.5-INT-001` migrated-DB harness); seam stays read-only.
- **Regression:** existing catalog/entry Node+render suites, `packages/ui-native` suites, externalized-strings gate, purity/import boundaries, network ban, token-only styling, wiring gates stay green. Do not weaken 2.4/4.1–4.5 assertions silently; re-pin with an explicit 4.6 reason.
- **Evidence honesty:** `4.6-E2E-001` (doorway reuse from parents, Back preserves FR-16 state, native OS notes copy), native AT traversal, and representative-ARM cold start remain pending/no-claim obligations outside the wrappers; component simulations never establish them. RQ-4.1 untouched.

### Architecture and Technical Context

- FR-21/FR-22 (PRD §340–353) are authoritative; UX-DR7 (drill-ins hide the bottom bar and use back-only header + contextual action bar; calm chrome, `space-zero` hairline) and UX-DR8 (Quiet Error as the only error style) bind. AD-13 (single doorway, entry-ID-only handoffs, parents re-read on return; routes seeded `entry/[id]` (+`/edit`, `/share`) — epics line 160). NFR-8 (locked vocabulary), NFR-9 (seven codes, never user-visible), NFR-12 (targets ≥44pt/48dp, one scroll, 130% scaling), NFR-3 (offline, no spinner/network wait) — spine wins conflicts.
- Canonical page spec: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md` — §7 Action Bar (lines 194–201: `entry-detail-share` ↑ "Share" / `entry-detail-edit` ✎ "Edit", equal width, text-md, calm), States (line 209: entry missing/corrupt → full-page quiet error + Back), Interactions (lines 218–228: notes long-press → copy, Share/Edit taps, Android system back identical to Back), handoffs (lines 230–236), a11y order (line 260: … → Share → Edit), copy block (line 279: single verbs, no ornament).
- DS spec: `components/interactive/action-bar.md` (pattern born here; multi-action requires icon + label; labels never replaced by icons).
- Pinned stack (unchanged): Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new runtime dependency is needed; the OS copy path is RN's native `selectable` — no share-intent API belongs to this story (E6 owns the sheet).
- Latest-tech research: skipped deliberately — every API this story needs (`ActionBar`, `QuietError`, `selectable`, Expo Router push/params, the unchanged focus lifecycle) is established in-repo under the frozen stack; per the context-resolution hierarchy, local type definitions and workspace artifacts are authoritative.

### Project Structure Notes

- Alignment: page chrome + error arm in `apps/mobile/app/entry/[id].tsx`; two stub routes at `apps/mobile/app/entry/[id]/edit.tsx` / `share.tsx` (AD-13's seeded route shapes); copy in `apps/mobile/src/strings/en.ts`; DS components consumed through public entry points only; token-only styling; no deep cross-package imports.
- Detected variances: none new. The spec's `entry-detail-share`/`entry-detail-edit` Object IDs surface through the shared ActionBar's `action-bar-action-{key}` testID scheme (same situation as DrillInHeader's Back label — pin at the rendered seam, note the mapping, never fork the component).

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md#Story-4.6] (lines 985–1006, verbatim ACs) · [Source: same #FR-21 / FR-22] (lines 62–64) · [Source: same line 160] (routes seeded) · [Source: same #UX-DR7 / #UX-DR8] (lines 200–202)
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md#FR-21 / FR-22] (§340–353, incl. the frozen action-bar copy block)
- [Source: design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md] (§7 action bar, states, interactions, handoffs, a11y order, copy block)
- [Source: design-artifacts/D-Design-System/components/interactive/action-bar.md] · [Source: .../quiet-error consumption precedents: apps/mobile/app/(tabs)/catalog.tsx ~478, apps/mobile/app/log/new.tsx ~855]
- [Source: _bmad-output/test-artifacts/test-design-epic-4.md] (4.6 rows §136–137, §157; E4-R06 §53; SR matrix §173)
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md#AD-13] (lines 137–141)
- [Source: AGENTS.md#Entry-detail-read-view-contract / #Catalog-listing-contract (FR-16 clauses) / #User-facing-copy-gate] + [Source: _bmad-output/project-context.md]
- [Source: apps/mobile/app/entry/[id].tsx] (placeholder charter + body) · [Source: apps/mobile/src/data/entry-read.ts] (seam contract) · [Source: apps/mobile/app/settings.tsx] (placeholder-stub precedent)
- Dependency contracts: [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-entry-detail-complete-fresh-read-view-plan.md] (charter + format exemplar) · [Source: .../4-4-query-state-continuity-catalog-states.md] (first-read-landed precedent)
- Loop contracts: [Source: _bmad-output/planning-artifacts/implementation-loop-story.md#Readiness-before-ATDD-or-coding] · [Source: _bmad-output/planning-artifacts/implementation-loop-task.md]

## Dev Agent Record

### Agent Model Used

opencode / synthetic/hf:zai-org/GLM-5.3-Flash (frozen route primary-high, effort null)

### Debug Log References

- Render lane RED→green: 13 executed REDs (C03@800, C02×3@853/886/912, C01@925, C04×2@1032/1046, C05×2 via testID misses, C07@1169, C08 via testID miss + 2 stub module-absence oracles) flipped green in the first DEV run except two scaffold-oracle defect classes (corrected in-pass per the 4.4/4.5 sibling correction class, reasons recorded in the suites): (a) the C01/4.5-C06 action counts assumed composite-only trees — raw `findAll`/`UNSAFE_queryAllByProps` also visit RN host duplicates of the DS Pressables (6 nodes for 2 actions); counting moved to the deduplicated RNTL query surface (`queryAllByTestId(/^action-bar-action-(share|edit)$/)`), semantics unchanged; (b) jest cannot dynamically `import()` an EXISTING module without `--experimental-vm-modules` (TypeError rethrow — the stub oracle could only ever produce the RED); `loadStubModule` now uses `jest.requireActual` preserving the exact named module-absence semantics (null ⇔ "Cannot find module" for the named route).
- Node lane: first run failed 2 arms of the 2.4 `S1-route-set` guard (edit/share are "NOT seeded, E4-owned") — Story 4.6 IS that E4 story; re-pinned in place with the explicit 4.6 reason (seed table 8→10 files; the negative arm keeps its stray-detection value for non-seeded edit/share siblings). Second run: 351/351 green.
- Wrapper digests: `apps/mobile/.turbo/turbo-test$colon$render.log`, `apps/mobile/.turbo/turbo-test.log` (local run products, not committed).
- `scripts/dev/test-integration.sh`: PASS after provisioning the worktree with the installer-generated `.opencode/` + `.agents/` materializations from the main workspace (installer-owned, untracked state a fresh worktree lacks; provisioned for the run, removed after — the BMAD toolchain arm verifies `REPO_ROOT` generated state and is environment-bound, not product). Final tree clean.
- `scripts/dev/test-e2e.sh smoke`: FAILED on the environment prerequisite "Metro is not reachable through host port 8015" (device/Metro bridge absent in this container session) — recorded as pending/no-claim (`PRECONDITION-MISSING` class; no device work implied by the assignment), never a product pass. `4.6-E2E-001`/B01 stays pending.

### Completion Notes List

- Task 2: additive cells landed byte-exact in `apps/mobile/src/strings/en.ts` — `entryDetailShareLabel` "Share", `entryDetailEditLabel` "Edit", `entryDetailShareIcon` "↑", `entryDetailEditIcon` "✎" (one key per control, A11Y-3.2-01; catalogSearchGlyph precedent for the glyphs), plus DEV-final stub bodies `entryEditPlaceholderBody` "Editing this entry is on the way." and `entrySharePlaceholderBody` "Sharing this entry is on the way." (voice-ruled: no codes, no "Oops", no "!"; voice/content suites green). Consumed `errorEntryNotFound(+Action)`/`backActionLabel`, never re-added.
- Placeholder-key end-of-life DECISION: **TOMBSTONE**. `entryDetailPlaceholderBody` retains its byte-exact value with an explicit 4.6 tombstone comment in `en.ts` (zero production consumers after Task 4's replacement; retained as the never-renders anti-regression oracle — 11 render arms assert it stays unpainted). Rationale: removal would invalidate the executed RED scaffold's oracle contract (compile break across 11 assertion sites) for zero protective gain; the decision is recorded here, in `en.ts`, in `wiring-strings.test.ts` (X1-group2 comment: present+non-empty stays load-bearing for the oracle), and in root AGENTS.md. Receipts: copy gate PASS; voice/content suites green.
- Task 3: NEW `apps/mobile/app/entry/[id]/edit.tsx` and `share.tsx` on the settings.tsx precedent — params-only input (the stub reads nothing; 4.7/E6 own the bodies), back-only `DrillInHeader` chrome (`backActionLabel` exit; title reuses the same frozen action-label cell — one concept, one key), string-keyed placeholder body, token-only styling, zero destination pushes. Both stub suites green (module-absence oracle → requireActual correction recorded).
- Task 4: `apps/mobile/app/entry/[id].tsx` additive only — pinned `ActionBar` consumed UNMODIFIED after the ScrollView with exactly `{key:"share", label:strings.entryDetailShareLabel, icon:strings.entryDetailShareIcon}` / `{key:"edit", …}`; `openShare`/`openEdit` are `useCallback([id])` closures pushing `/entry/${encodeURIComponent(id)}/share|edit` (referentially stable — C08 identity pin green); notes `Text` carries `selectable` (no custom `onLongPress` anywhere — census green); the 4.5 placeholder arm is replaced by the gated arms: monotonic page-local `firstReadLanded` (set at the FIRST commit, success OR failure, never reset) keeps pre-first-commit bare drill-in chrome only (T10), and post-commit `display === null` (not-found, rejected seam, unreadable row) funnels to the full-page `QuietError` (`errorEntryNotFound` + `errorEntryNotFoundAction` → `router.back()`); `ERR_ENTRY_NOT_FOUND` never rendered. Doorway, seam, focus lifecycle, found body, one scroll container, token-only styling unchanged; zero diffs in `packages/ui-native`, `entry-read.ts`, `entry-detail-projection.ts`, `catalog.tsx`, `schema.ts`.
- Task 5 re-pins (all explicit 4.6 reasons, never weakened silently): S7-doorway mount arm (not-found commit now proves the Quiet Error; tombstoned cell never renders), 4.5-C07 doorway preservation, 4.5-C07 cancelled stale suppression (strengthened: error also unpainted), 4.5-C07 unreadable-row arm (funnels to the same QuietError), 4.5-C06 negative inventory (Edit/Share are the sanctioned C01-pinned actions; Delete still absent; exactly two action-bar actions), 2.4 S1-route-set (seed 8→10; stray detection kept). The four 4.5 placeholder-arm sites + 4.5-C06 + placeholder-key register from the checklist is fully satisfied.
- Wrapper evidence: render lane 34 suites / 375 tests, 375 pass, 0 fail, 0 skipped (13 REDs → green; 3 guards stayed green); node lane 32 suites / 351 tests, 351 pass, 0 fail, 0 skipped. Six fast gates + copy gate PASS. Biome: 0 errors on all touched files (pre-existing tolerated `noNonNullAssertion` test warnings only).
- Pending/no-claim obligations untouched: `4.6-E2E-001`/B01 (doorway reuse from parents, Back preserves FR-16 parent state, native OS notes copy — smoke lane blocked on the absent Metro/device bridge this session), native AT traversal, native 130% scaling, representative-ARM cold start, RQ-4.1. Component/simulator output never establishes them; nothing is waived.
- Remediation wave 1 (review obligations, 2026-09-16): obligation 1 fixed at the DS component level (`ActionBar` merged elements) with the two same-class sibling fixes (`QuietError` recovery action, `DrillInHeader` exit) — the identical host-accessible/children-`accessible={false}` pattern, judged zero behavioral risk, all pre-existing suites green; pins added at 4.6-C01 and both sibling suites (RED executed first: 3 failed/374 passed, then green). Obligation 2 fixed test-only (four error arms pin action-bar absence + the exact two-control page census). Advisories fixed: share-encoding-asymmetry, string-cell-binding-unpinned, variant-pin-single-arm, hold-guard-unasserted-tail, file-list-record-accuracy. Advisory recorded, not done: stub-suite-clone-drift (helper extraction would expand the wave). Evidence: render 34/377 green, mobile node 32/351 green, full node lane 429/429 green, six gates + copy gate PASS, Biome 0 errors on touched files.

### File List

- apps/mobile/app/entry/[id].tsx (modified — Task 4 chrome + gated error arm)
- apps/mobile/app/entry/[id]/edit.tsx (new — Task 3 stub)
- apps/mobile/app/entry/[id]/share.tsx (new — Task 3 stub)
- apps/mobile/src/strings/en.ts (modified — Task 2 additive cells + tombstone)
- apps/mobile/app/entry/[id].render.test.tsx (modified — in-place 4.6 re-pins; wave-1 C01 merged-element pin + error-arm furniture census + named-cell binding + share encoding oracle + hold-guard tail)
- apps/mobile/app/entry/[id]/edit.render.test.tsx (new — Task 3 stub suite; oracle correction to green; wave-1 named-cell binding)
- apps/mobile/app/entry/[id]/share.render.test.tsx (new — Task 3 stub suite; oracle correction to green; wave-1 named-cell binding)
- apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts (new — Task 1 ATDD freeze, pre-landed at a9a1dcd)
- _bmad-output/test-artifacts/atdd-checklist-4-6-detail-actions-entry-missing-handling.md (new — Task 1 checklist artifact, pre-landed)
- _bmad-output/test-artifacts/test-design/test-design-story-4-6-detail-actions-entry-missing-handling.md (new — Task 1 test-design artifact, pre-landed)
- packages/ui-native/src/components/action-bar.tsx (modified — wave-1: merged-element composition, host accessible + icon/label children accessible={false})
- packages/ui-native/src/components/quiet-error.tsx (modified — wave-1 sibling fix: recovery-action merged-element composition)
- packages/ui-native/src/components/drill-in-header.tsx (modified — wave-1 sibling fix: exit merged-element composition)
- packages/ui-native/src/components/quiet-error.render.test.tsx (modified — wave-1 sibling merged-element pin)
- packages/ui-native/src/components/drill-in-header.render.test.tsx (modified — wave-1 sibling merged-element pin)
- apps/mobile/src/navigation/wiring-routes.test.ts (modified — S1-route-set 4.6 re-pin)
- apps/mobile/src/navigation/wiring-strings.test.ts (modified — tombstone comment on X1-group2)
- AGENTS.md (modified — DOX pass: entry-detail read-view contract + stub-route contract + wave-1 action-bar merged-element rule)
- _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-detail-actions-entry-missing-handling-plan.md (modified — this record)
- _bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml (modified — lifecycle line 302)

## Change Log

- 2026-09-16: Story 4.6 implemented (Tasks 2–5; Task 1 ATDD freeze pre-landed at a9a1dcd). Additive frozen action cells + glyph cells + DEV-final stub bodies in `en.ts`; `entryDetailPlaceholderBody` tombstoned (decision + receipts recorded); NEW `/edit` + `/share` placeholder stubs on the settings precedent; `[id].tsx` gains the pinned two-action ActionBar (entry-ID-only encoded handoffs), `selectable` notes, and the `firstReadLanded`-gated full-page QuietError replacing the 4.5 placeholder arm (not-found + rejected + unreadable funnel together; codes never render). All 13 executed REDs flipped green with no new failures (render 375/375, node 351/351); six fast gates + copy gate PASS; integration PASS (after worktree provisioning of installer-generated `.opencode/`+`.agents/`, removed after); smoke blocked on the absent Metro/device bridge — recorded pending/no-claim. In-place re-pins with explicit 4.6 reasons: S7 mount arm, 4.5-C07 ×3, 4.5-C06, S1-route-set; two scaffold-oracle defects corrected in-pass (host-duplicate census counts; jest dynamic-import oracle). DOX pass: root AGENTS.md entry-detail read-view contract amended. Status → review.

- 2026-09-16: Ultimate context engine analysis completed - comprehensive developer guide created. Story context created for the assigned sprint key `4-6-detail-actions-entry-missing-handling` (direct assignment, not auto-discovery); Status → ready-for-dev. Scope pinned to FR-21's exact action inventory (Back verify-only + pinned Share/Edit action bar with entry-ID handoffs to placeholder stubs + notes OS-native copy + negative inventory) and FR-22's full-page Quiet Error over the unchanged 2.4 doorway/4.5 body: the gated error arm replaces the placeholder, two route stubs carry the handoffs, all labels/icons externalized additively. Share flow (E6) and edit page (4.7–4.8) stay out — recorded in Dependencies and Scope. Required state-transition table recorded (T1–T10, read-only page). Sprint transition `backlog → ready-for-dev` recorded (one line; everything else verbatim).

- 2026-09-16: Remediation wave 1 (story 4.6 review obligations; Status stays review). OBLIGATION 1 (risk-accessibility/action-bar-merged-element-composition, MEDIUM): `ActionBar` now composes ONE merged accessibility element per action on the chip-group/verdict read-mode precedent (4.5-O1) — host `Pressable` `accessible={true}` carrying the frozen visible label as its accessible name, icon/label `Text` children `accessible={false}` — zero visible/behavioral change, component stays copy-free. Sibling same-class fixes applied (identical pattern, zero behavioral risk, all existing suites green): `QuietError` recovery action + `DrillInHeader` exit (host accessible + single Text child `accessible={false}`). Pins: 4.6-C01 extended at the rendered seam (host accessible/label per action, icon+label children `accessible===false`, bar-subtree accessible census deduplicated by action testID = exactly the two controls) plus equivalent sibling pins in `quiet-error.render.test.tsx` and `drill-in-header.render.test.tsx`. OBLIGATION 2 (test-quality/tq46.error-state-furniture-census, MEDIUM): T2 (not-found), T3 (unreadable), seam-rejection, and T5 (found→error) arms each pin `action-bar` absent plus a page-level role-button census of exactly the drill-in exit + the error Back — subsumes trace advisory trace.4-6.error-arm-actionbar-absence-unpinned. Advisories fixed: tq46.share-encoding-asymmetry (Share arm drives `FIXT_ID_NEEDS_ENCODING` — both closures carry a real encoding oracle), tq46.string-cell-binding-unpinned (C01 + stub suites consume `strings.entryDetailShareLabel/entryDetailEditLabel/entryDetailShareIcon/entryDetailEditIcon`; stub bodies bind to the named `entryEditPlaceholderBody`/`entrySharePlaceholderBody` keys), tq46.variant-pin-single-arm (full-page variant pinned in T3 + rejection arms), tq46.hold-guard-unasserted-tail (post-resolve state asserted), story-4-6-file-list-record-accuracy (File List: 3 missing pre-landed paths added; edit/share suites corrected to new). Recorded-as-advisory (not done, per scope): tq46.stub-suite-clone-drift (shared-helper extraction would expand the wave). RED→GREEN: pins executed RED first (3 failed / 374 passed at 377 total), then components fixed → render lane 34 suites / 377 tests all green (+2 sibling pin tests), mobile node lane 32 / 351 green, full node lane 429/429 green across packages; six fast gates + copy gate PASS; Biome 0 errors on touched files (tolerated test non-null warnings only). DOX: root AGENTS.md entry-detail read-view contract now states the action-bar merged-element rule. tq46.string-cell-binding + File List corrections touch only suites/records — no production behavior change beyond the accessibility composition.


## Original story contract

As Cole,
I want exactly the actions I need on an entry — and a calm answer when an entry isn't there,
so that the page never surprises me and never dead-ends me.

**Requirements grounded:** FR-21 (Back with context preserved per FR-16; Edit → 4.4 with entry loaded; Share → 4.6 with entry-ID handoff; long-press notes → OS-native copy; chips/sliders non-interactive read mode; re-read + re-render on return from Edit; no delete, no inline editing, no related-entries rail, no external deep links, no other long-press menus) · FR-22 (missing/corrupt entry raises `ERR_ENTRY_NOT_FOUND` as full-page Quiet Error "This entry can't be found." + Back; never a blank page, never a crash) · UX-DR7 (contextual action bar) · UX-DR8.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — action-inventory, handoff, and missing-entry tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an open Entry Detail
**When** the action bar is inspected and used
**Then** it offers exactly Back (query state preserved per FR-16), Edit (entry loaded), and Share (entry-ID handoff to the share flow — destination placeholder until E6) — the action bar shows exactly "Share" and "Edit" (frozen labels, calm styling, equal width) — long-press on notes invokes the OS-native copy, chips/sliders are non-interactive read mode (no press state, no drag handler), and returning from Edit re-reads and re-renders
**And** no delete, inline editing, related-entries rail, external deep links, or other long-press menus exist (negative-inventory test)

**Given** an entry ID that is missing or corrupt
**When** Entry Detail opens
**Then** `ERR_ENTRY_NOT_FOUND` renders as the full-page Quiet Error "This entry can't be found." (frozen) + Back — never a blank page, never a crash

**Out of scope:** the share flow itself (E6), edit page (4.7–4.8).
