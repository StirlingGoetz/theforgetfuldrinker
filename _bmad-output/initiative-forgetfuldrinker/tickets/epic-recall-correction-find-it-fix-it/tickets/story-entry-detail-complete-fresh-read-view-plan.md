---
ticket: 5
type: feature
status: done
baseline_revision: 418ffdaddca589566f26afa8396aff75b1ff2163
---

# Story 4.5: Entry Detail — Complete Fresh Read View

Original build status: done

## Story

As Cole,
I want every detail of an entry, freshly read, with absent fields simply absent,
so that what I see is always the current truth and never empty furniture.

## Dependencies and Scope

- Assigned directly (sprint key `4-5-entry-detail-complete-fresh-read-view`); epic 4 is already `in-progress`, so only this story transitions `backlog` → `ready-for-dev`. Epic status is NOT touched.
- **Dependencies verified done (evidence):** Story 4.1 `4-1-activity-ordered-catalog-listing.md` `Status: done` (founder-approved close through PR #640; original PR #606; RQ-4.1 deferral of record); Story 4.2 `4-2-live-local-search.md` `Status: done` (PR #644); Story 4.3 `4-3-verdict-filter.md` `Status: done` (PR #649); Story 4.4 `4-4-query-state-continuity-catalog-states.md` `Status: done` (PR #651) — matching `sprint-status.yaml` development_status lines 297–300 (`done`), `epic-4: in-progress` (line 296), this story `backlog` (line 301). Sprint transition recorded below.
- Builds on the shipped Catalog: the ID-only row doorway (`router.push("/entry/{id}")` with `encodeURIComponent`, 4.1) and the drill-in round trip it targets (4.4 continuity rides the Catalog tab staying mounted).
- Builds on the 2.4 single-doorway infrastructure, consumed UNMODIFIED: the stable read seam `readEntryRow(query, id)` (`apps/mobile/src/data/entry-read.ts` — id travels as EXACTLY ONE statement parameter, `SELECT *` read-only, not-found ⇒ `null`) and the placeholder route `apps/mobile/app/entry/[id].tsx` whose `useFocusEffect` already implements the fresh-read-on-EVERY-open contract (mount re-read, param-change re-read, focus-return re-read, `cancelled` stale suppression) with `DrillInHeader` back chrome. **4.5 replaces the body slot — the doorway, the seam, and the header chrome stay.**
- **Owns:** the complete read view body for a FOUND entry — identity block (verdict icon + word, name, type · origin, logged date), conditional "What I tasted" / "How intense" / "My notes" / "Details" sections in verification order, read-mode component consumption, sparse-rendering rules, identity name scaling, one scroll container, OS font scaling to 130% (FR-19, FR-20, UX-DR4, NFR-8, NFR-12).
- **Not owned (recorded out of scope — 4.6/4.7–4.8):** the action bar and its inventory — NO Edit button, NO Share button, NO Back-behavior changes (Back chrome already renders; context-preserved-back semantics are 4.6's FR-21 inventory), NO delete, NO long-press notes copy, NO entry-missing/corrupt full-page Quiet Error (`ERR_ENTRY_NOT_FOUND` — 4.6), NO read-failure error surface (4.6), NO edit surfaces (4.7–4.8), NO related-entries rail, NO external deep links, NO schema/migration/index changes, NO read-seam changes, NO Catalog/list behavior changes beyond the already-shipped navigation handoff, NO new runtime dependencies, NO network work, NO performance claims (RQ-4.1 remains the open pre-release blocker, untouched).

## Acceptance Criteria

From `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md` §Story 4.5 (lines 975–983), verbatim:

1. **Fresh read via the single ID-only doorway (FR-19; AD-13).** **Given** an entry in the catalog **When** Entry Detail opens **Then** it receives the entry ID only, re-reads from the store on every open, and displays verdict (icon + word), name, type, origin, logged date in the locked format "Logged 30 Jul 2026", flavor tags, slider values, notes, and price paid — with no spinner and no network wait.
2. **Sparse rendering + slider read semantics (FR-20; FR-19).** Sections with no data do not render (no empty furniture, no CTAs), each slider row renders only when it has a value (read mode: track + dot, endpoint labels, no numeric value, SR announces plain-language position — "Intensity: closer to Dry" — never percentages, never "adjustable").
3. **Identity scaling + page mechanics (FR-19; UX-DR4).** The identity name scales text-3xl → text-2xl and never truncates, and the page honors OS font scaling to 130% with one scroll container.
4. **Frozen section labels + price row (FR-19; 2.2 copy block).** Sections carry the contractual labels "What I tasted" · "How intense" · "My notes" · "Details" (frozen), and price renders under the label "Price paid" with the currency symbol as entered and no formatting opinions.

**Out of scope (epics verbatim):** detail actions (4.6), edit (4.7–4.8). Explicitly excluded here: no Edit/Share buttons, no delete, no long-press copy.

Frozen copy inventory (6 new additive string cells; everything else consumed):
| Frozen string | Fate |
|---|---|
| "What I tasted" | NEW key (additive) |
| "How intense" | NEW key (additive — distinct from capture's `logIntensityLabel` "How intense?"; the detail label is frozen WITHOUT the question mark) |
| "My notes" | NEW key (additive) |
| "Details" | NEW key (additive) |
| "Price paid" | NEW key (additive) |
| "Logged {date}" | NEW template key (additive — date composed in UTC as "30 Jul 2026"; the catalog row's `formatUtcDate` renders day+month without year or prefix, so the detail composes its own UTC format behind this frozen template) |
| Sweet · Dry · Light · Full · Smooth · Punchy (slider endpoint labels) | EXIST `logIntensity{Sweet,Dry,Light,Full,Smooth,Punchy}` — consume, never re-add (copy parity, NFR-10) |
| "closer to {pole}" / "midway between {left} and {right}" (SR plain-language position) | EXIST `logIntensityCloser` / `logIntensityMidway` — consume, never re-add |
| Verdict words `Disliked · Fine · Liked · Loved` | Locked vocabulary (NFR-8) — rendered verbatim from the domain owner, never re-declared |
| "Untitled {type}" identity fallback | Caller-owned localized template (derived entry naming contract — `packages/domain` owns precedence only) |

## Readiness Gate Results

| Gate | Result | Evidence |
|---|---|---|
| 1. Acceptance coverage | PASS — all 4 AC clauses + 6 frozen strings + the negative inventory (no actions, no spinner, no percentages, no empty furniture) mapped in the AC→Evidence Plan below | This file, "Acceptance-Coverage Map" |
| 2. Dependencies verified done | PASS — 4.1/4.2/4.3/4.4 story files `Status: done` + `sprint-status.yaml` lines 297–300; `epic-4: in-progress` (line 296) | Dependency contracts consumed: `4-4-query-state-continuity-catalog-states.md` (doorway round trip), `entry-read.ts` seam contract |
| 3. Change surface enumerated | PASS — one existing route body (`apps/mobile/app/entry/[id].tsx`), one NEW pure projection module, additive `en.ts` cells; catalog/list behavior unchanged (handoff already shipped); NO detail-action/edit/error surfaces (4.6/4.7–4.8 out) | This file, "Existing Files and Change Seams" |
| 4. Independent failure modes | PASS — stale body, false sparse-rendering (present data hidden / absent data painted), name truncation at 130%, slider rows announced as adjustable or as percentages, unknown flavor-tag handling, unparseable field values | This file, "Failure Modes (independent)" |
| 5. Evidence cost | PASS — wrappers named per layer; native scrolling/spoken-output and 130% device arms stay pending/no-claim | This file, "Testing Requirements" |
| 6. Scope-size judgment | NO SPLIT — one bounded read view; rationale below | This file, "Scope-Size Judgment" |
| 7. State-transition table | NOT REQUIRED — judged explicitly below | This file, "State-Transition Table Judgment" |
| 8. Cheap checks | PASS — baseline structure/size scan + 6 fast gates green | This file, "Cheap Checks (baseline)" |

## State-Transition Table Judgment

**Not required.** The root contract requires an approved state-transition table before durability/concurrency ATDD or coding. 4.5 is a pure read view: it introduces **no writes, no queues, no persistence, no caches, no concurrency** — the only state is the already-contracted read lifecycle (`readEntryRow` + `useFocusEffect` mount/param/focus re-read with the existing `cancelled` stale suppression, shipped 2.4 and pinned by the S7-seam arms). There is no state machine to transition: found-row renders the body; not-found (or read rejection, which the seam resolves to the same null) keeps the existing placeholder shape until 4.6 replaces it with the `ERR_ENTRY_NOT_FOUND` Quiet Error. Durability/concurrency scaffolds are therefore not owed here; the sparse-rendering and fresh-read proofs are pure read-order assertions, not state-transition trials.

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD freeze before production changes (AC: 1–4; E3-A5/E3-A6 continuation).
  - [ ] Produce the story test brief (testarch-test-design story-delta, `run_key story-4-5-entry-detail-complete-fresh-read-view`) + checklist receipt under `_bmad-output/test-artifacts/` per the interleave contract, referencing `_bmad-output/test-artifacts/test-design-epic-4.md` (rows of record below) — never duplicating the epic file.
  - [ ] Extend the epic SR matrix's 4.5 row into the story delta for THIS story's portion only: reading order Back → verdict word → name → type · origin → date → grouped flavors → plain-language intensity → notes → details (Share/Edit are 4.6's tail; not scaffolded here); prohibited: decorative icon exposed, chips/sliders as buttons/adjustable, percentages, empty sections, nested scroll.
  - [ ] Add RED scaffolds covering: fresh-read on every open (mount/param/focus-return over real SQLite — `4.5-INT-001`), sparse-rendering matrix (per-section AND per-slider absence), locked format "Logged 30 Jul 2026" (UTC), price row verbatim currency, read-mode slider semantics (no handlers, no numeric value, plain-language SR, never "adjustable"), untruncated scaling name (text-3xl → text-2xl, wraps), one scroll container, decorative verdict icon + word, and the negative action inventory (no Edit/Share/delete/long-press copy).
  - [ ] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [ ] Task 2 — Pure display-projection seam (AC: 1, 2, 4).
  - [ ] New plain-Node-testable, store-free, RN-free module (catalog-projection precedent: `projectCatalogRows` in `catalog-read.ts`) mapping the raw `EntryRow.data` record to display-ready fields: display name via `deriveEntryName` (injected `typeLabels` + caller-owned `"Untitled {type}"` fallback), type · origin line, UTC "Logged {date}" composition, flavor label resolution (verbatim text for ids outside the bundled lexicon — retired taxonomy contract), per-section AND per-slider presence flags, price passthrough.
  - [ ] Defensive display parse: optional fields absent on malformed values; an invalid `logged_at` cannot render the locked format → the row is treated as unreadable (existing null/placeholder shape). The full-page error surface remains 4.6's.
- [ ] Task 3 — The read-view body in `apps/mobile/app/entry/[id].tsx` (AC: 1–4).
  - [ ] Replace ONLY the placeholder body slot (found-row arm) with the read view: identity block (decorative verdict icon + verdict word, name `text-3xl` bold never truncating with text-2xl as the only permitted reduction, type · origin, logged date), then conditional sections in verification order: "What I tasted" (chip-group read mode — filled, no checkmark, grouped SR list, non-interactive), "How intense" (one `BipolarSlider` `mode="read"` row per PRESENT value — track + dot, endpoint labels, caller-owned `getValueText` plain-language, no drag handler), "My notes" (body text preserving author line breaks), "Details" (price row: label "Price paid" left, value right, currency symbol as entered).
  - [ ] Keep unchanged: `DrillInHeader` back chrome, the ID-only param doorway, `useFocusEffect` re-read lifecycle, `readEntryRow` seam, the not-found placeholder arm (4.6 replaces it).
  - [ ] Page mechanics: one scroll container (no nested scroll regions), content column per the 2.2 spec (space-md sides, space-2xl section gaps), token-only styling, respects OS font scaling to 130% without truncation.
- [ ] Task 4 — Additive strings + copy gate (AC: 4).
  - [ ] Add the six new frozen cells to `apps/mobile/src/strings/en.ts` (distinct keys per control — A11Y-3.2-01 lesson; byte-exact wording; no "Oops", no "!", no codes); consume existing keys, never re-add; run `scripts/gates/check-externalized-strings.sh`.
- [ ] Task 5 — Verify and complete records (AC: 1–4).
  - [ ] L1 (Node): projection over fixture rows — identity precedence, UTC date composition, presence matrix, verbatim unknown tags, defensive parse. L2 (render): mocked seam — full/sparse bodies, reading order, read-mode semantics, untruncated name, one scroll, negative inventory. L3 (real SQLite): `4.5-INT-001` fresh read on every open/return; stale-payload negative (passed facts can never win — the doorway is param-only by construction).
  - [ ] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke`; require positive test/task counters; escalate once with `VERBOSE=1` on the same wrapper when a capped digest lacks root cause.
  - [ ] Run the DOX pass (story file creation changes no product contracts — root AGENTS.md contract sections are untouched; record that statement), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep `4.5-E2E-001` (native AT + 130% device scaling), native spoken-output, and representative-ARM evidence named pending/no-claim until machine receipts exist.

## Dev Notes

### Decisions and Guardrails

- **Fresh read is already the doorway's contract — claim it, don't rebuild it.** `entry/[id].tsx` receives the ID from route params ONLY (no data props — AD-13 at the data edge) and `useFocusEffect` re-reads on mount, param change, and focus return with stale suppression. 4.5 replaces the body slot; the doorway, seam, chrome, and re-read lifecycle stay byte-compatible. `4.5-INT-001`'s "stale passed facts cannot win" is proven by the param-only construction.
- **Absent = absent, twice over.** Per-SECTION conditionality (flavors / intensity / notes / details sections render only with ≥1 present item) AND per-SLIDER conditionality (each of `slider_sweet_dry` / `slider_light_full` / `slider_smooth_punchy` renders only when that column is non-null — normalized `[0, 1]` positions with explicit `null` per the intensity acceptance contract; NULL is never a midpoint). No empty furniture, no "Add notes!" CTAs — absence is never framed as deficiency (zero-nag).
- **Read mode is consumed, not invented.** All four DS read-mode surfaces exist: `BipolarSlider` `mode="read"` (non-interactive — `interactive = mode !== "read"` in the component; caller owns endpoint labels, accessible label, and `getValueText`), `ChipGroup` `mode="read"` (filled, static, no checkmark glyph, grouped SR list — not buttons), `SectionLabel` (heading role, all-caps styling), `VerdictSelector` `mode="display"` (word + icon, never pressable, never icon-only). Check the DS hub mode matrices before any deviation; extract nothing new.
- **SR honesty for sliders:** each read row announces as text, not a control — position mapped to plain language via the existing `logIntensityCloser`/`logIntensityMidway` templates exactly as capture composes them (`log/new.tsx` lines ~823–838 pattern); NEVER percentages, NEVER "adjustable", never a drag/adjustable trait. The unanswered template (`logIntensityUnanswered`) is unused on this page — unanswered sliders are absent rows.
- **Verdict icon is decorative.** The verdict word carries the meaning (NFR-8 word-form rule); the icon is exposed to no accessible label of its own. Icons are the locked NFR-8 set (👎 😐 👍 ⭐) — consume the existing display-projection icon map precedent, never re-declare.
- **Identity never truncates.** `text-3xl` bold default; `text-2xl` is the ONLY permitted reduction (when the full name cannot fit at text-3xl, e.g. small screens/long names); otherwise it wraps — no `numberOfLines` ellipsis. OS font scaling to 130% must not reintroduce truncation (identity block keeps priority; sections 3–6 yield space first).
- **The locked date format is UTC-composed.** "Logged 30 Jul 2026" — UTC day + short month + full year behind the frozen "Logged {date}" template, mirroring the catalog's UTC-no-local-drift rule; never local time, never relative dates (relative dates are 5.1's alone).
- **Price has no formatting opinions.** `price_paid` renders verbatim as entered (≤40 chars, free text); label "Price paid" left (muted), value right. No currency parsing, no symbol inference, no numeric reformatting.
- **Unknown/retired flavor ids render verbatim as text.** Taxonomy contract: retired values render verbatim, never as selectable chips, never silently dropped; read-mode chips are non-interactive regardless.
- **Defensive display parse, no invented error UI.** Malformed optional values resolve to absent (tolerant display tradition); an unparseable `logged_at` makes the row unreadable (existing null → placeholder shape). `ERR_ENTRY_NOT_FOUND` / read-failure Quiet Error surfaces are 4.6's — 4.5 adds no error UI.
- **No scope drift.** No action bar, no Share/Edit/delete/long-press copy, no `catalog.tsx` diff (the 4.4-shipped doorway round trip is the whole handoff), no `entry-read.ts`/`catalog-read.ts`/schema changes, no new DS component, no new runtime dependency, no network, no analytics, no toasts.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/entry/[id].tsx` (79 lines) | 2.4 placeholder: `DrillInHeader` back chrome + ID-only param + `useFocusEffect` fresh re-read (mount/param/focus-return, `cancelled` suppression) + string-keyed placeholder body + empty `entry-data-slot`. | Replace the found-row body slot with the read view; doorway/seam/chrome/not-found arm stay. |
| `apps/mobile/app/entry/[id].render.test.tsx` | Placeholder-era render suite (doorway arms). | Extend for the read view; re-pin changed structure explicitly; never weaken 2.4's doorway assertions silently. |
| `apps/mobile/src/data/entry-read.ts` (39 lines) | Stable single-doorway read seam (`readEntryRow`, one param, `SELECT *`, null on missing). | **Unchanged.** |
| `apps/mobile/src/data/entry-detail-projection.ts` | Does not exist. | NEW pure projection module (Task 2) — plain-Node testable, store-free, RN-free, copy-free (localized labels + fallback template injected as options, catalog-projection precedent). |
| `apps/mobile/src/strings/en.ts` (212 lines) | Typed copy incl. `logIntensity*` endpoint/plain-language templates, `entryDetailPlaceholderBody`, capture verdict SR labels. | Additive only: the six new frozen cells; mutate no frozen copy. |
| `packages/ui-native` read-mode components (`bipolar-slider`, `chip-group`, `section-label`, `verdict-selector`) | Public read/display modes shipped. | **Consumed unmodified** — no diffs in `packages/ui-native` this story. |
| `apps/mobile/app/(tabs)/catalog.tsx` (695 lines) | 4.4 state; ID-only doorway + round trip shipped. | **Unchanged** — navigation handoff is already proven; no Catalog/list behavior change. |
| `apps/mobile/src/data/schema.ts` | `entries` columns incl. `slider_sweet_dry`/`slider_light_full`/`slider_smooth_punchy` (nullable REAL), `price_paid`, `notes`, `flavor_tags` (JSON). | **Unchanged** — read-only consumption. |

### Acceptance-Coverage Map (AC → evidence plan)

| # | AC clause / frozen copy | Evidence plan |
|---|---|---|
| 1a | ID-only handoff; re-read from store on EVERY open (mount, param change, focus return) | `4.5-INT-001` (real SQLite), L2 doorway arms (mocked focus channel); stale-payload negative |
| 1b | Verdict icon + word; name; type; origin; date "Logged 30 Jul 2026"; flavor tags; slider values; notes; price paid | `4.5-UNIT-001` (formatting/presence), `4.5-COMP-001` (reading order + roles), L2 body arms |
| 1c | No spinner, no network wait | NFR-3 by construction (local store, no network layer); negative inventory in L2 (no `ActivityIndicator`, no loading arm) |
| 2a | Absent data = absent section; no empty furniture, no CTAs | `4.5-UNIT-001` presence matrix + `4.5-COMP-001` sparse arm (absence census) |
| 2b | Each slider row renders only with a value; read mode track + dot + endpoint labels; no numeric value; SR plain-language position, never percentages/"adjustable" | `4.5-COMP-001` (BipolarSlider read-mode semantics, `getValueText` composition, no handlers) |
| 3a | Name text-3xl → text-2xl, never truncates | `4.5-COMP-001` (long-name wrap/scaling arm) |
| 3b | OS font scaling to 130%; one scroll container | `4.5-COMP-001` static max-font checks; `4.5-E2E-001` native 130% arm — pending/no-claim |
| 4 | "What I tasted" · "How intense" · "My notes" · "Details" frozen; price under "Price paid", currency as entered | L2 byte-exact copy from the string table; G-guard on frozen keys |

### Failure Modes (independent)

1. **Stale body** — a cached/passaged row surviving an open or return; fenced by the param-only doorway + focus re-read (INT-001 negative).
2. **False sparse rendering** — present data hidden or absent data painted as furniture/CTAs; fenced by the presence matrix (per-section AND per-slider).
3. **Truncation** — long names clipped at text-3xl or under 130% scaling; fenced by the never-truncate arm (wrap + the single permitted text-2xl reduction).
4. **Dishonest slider semantics** — rows announced as adjustable, exposing numeric values/percentages, or rendering for unanswered (null) sliders; fenced by read-mode + presence assertions.
5. **Vocabulary drift** — invented flavor labels for unknown ids, re-declared verdict words/icons, or reformatted currency; fenced by verbatim/locked-consumption guards.
6. **Silent wrongness on unparseable data** — an invalid date rendered as garbage instead of the unreadable-row shape; fenced by the defensive-parse arm.

### Cheap Checks (baseline, 2026-09-15, worktree at `baseline_commit`)

- Size/structure scan of the touched surface: `entry/[id].tsx` 79 lines (body replacement projected ≈ +180–230 lines; no documented hard line cap — monitored, not gated), `en.ts` 212, `entry-read.ts` 39, `catalog-read.ts` 229 (unchanged), `flavor-options.ts` 28, `bipolar-slider.tsx` 200, `chip-group.tsx` 299, `verdict-selector.tsx` 269, `section-label.tsx` 35, `drill-in-header.tsx` 93 (all unchanged). Structure: read-view composition stays in the page route; only the pure projection seam lands in `src/data` (plain-Node testable); zero `packages/ui-native` diffs.
- Fast gates on the baseline tree (all PASS): `check-externalized-strings.sh`, `check-skeleton-shape.sh`, `check-import-boundaries.sh`, `check-purity.sh`, `check-network-ban.sh`, `check-token-only-styling.sh`.
- Growth watch: if the page route exceeds cohesive single-page ownership after the body lands, extract pure read-view sub-composition into the projection module at review time — not before (4.4 precedent: no premature module).

### Scope-Size Judgment

**No split.** 4.5 is one bounded read view: a single route container, one additive pure projection seam, and six additive string cells over an already-shipped read lifecycle. The split signal — multiple independently shippable mechanisms or distinct journeys — is absent: there is no sub-slice of the body that ships user value without the rest (identity without sections is not FR-19; sections without the fresh-read lifecycle are not testable). The adjacent mechanisms that might tempt a split are all out of scope by epics: actions (4.6) and edit (4.7–4.8). All original ACs are preserved through the mapping above; readiness records `originalStory: 4-5` with no decomposition.

### ATDD Artifacts (planned)

- Story test brief: `testarch-test-design` story-delta with `run_key story-4-5-entry-detail-complete-fresh-read-view`; checklist receipt under `_bmad-output/test-artifacts/` (TEA ATDD child before the first RED, per the interleave contract).
- Epic-level rows of record (referenced, NOT rerun or modified here): `4.5-INT-001`, `4.5-UNIT-001`, `4.5-COMP-001`, `4.5-E2E-001` (`test-design-epic-4.md` lines 132–135); risk E4-R06 (line 53); SR matrix 4.5 row (line 172).
- Frozen pre-scaffold HEAD: `418ffdaddca589566f26afa8396aff75b1ff2163` (this file's `baseline_commit`).

### Previous Story Intelligence

- 4.4 proved the drill-in round trip end-to-end and that the Catalog tab stays mounted with its controls — the handoff 4.5 consumes is already regression-pinned; do not touch it.
- 4.1's wave-10 lesson (callback identity is load-bearing) applies to any callback the body adds; 4.1's display projection (`projectCatalogRows`) is the exact precedent for a pure, copy-free projection seam with injected localized mappings.
- Epic 3's dominant review defect class was accessibility timing/exposure (E3-A6): extend the SR delta before the first RED; E3-A5: every scaffold executes at least once before any freeze claim. The intensity plain-language templates (`logIntensityCloser`/`Midway`) were AT-proven on-device in the E3-A3 pass — reuse their composition verbatim.
- 2.4 pinned the single-doorway seam (S7-seam arms) with the explicit note "4.5/4.6 replace the body; the doorway and the seam stay" — that note is this story's charter.

### Testing Requirements

- **L1 Node:** projection over fixture rows — identity precedence (`name_override` → distillery+expression → `Untitled {type}`), UTC date composition, per-section/per-slider presence matrix, verbatim unknown flavor ids, price passthrough, defensive parse (malformed optional → absent; invalid date → unreadable row).
- **L2 render:** mocked seam; full and sparse bodies; SR reading order; read-mode semantics (no press handlers on chips/sliders, no numeric slider value, plain-language `getValueText`, decorative verdict icon, grouped flavor list); byte-exact frozen copy from the string table; untruncated long-name arm; one-scroll census; negative inventory (no Edit/Share/delete buttons, no long-press copy handler, no spinner, no empty furniture); doorway unchanged (ID from params only).
- **L3 real SQLite:** migrated test database; `4.5-INT-001` fresh read on every open/return with stale-payload negative; the read stays read-only (no write keywords at the seam).
- **Regression:** existing catalog Node/render suites, `entry/[id].render.test.tsx` doorway arms, `packages/ui-native` suites, externalized-strings gate, purity/import boundaries, offline/network ban, token-only styling, wiring gates stay green. Do not weaken 2.4/4.1–4.4-era assertions silently; re-pin with an explicit 4.5 reason.
- **Evidence honesty:** `4.5-E2E-001` (native AT traversal + 130% device scaling), native spoken-output, and representative-ARM cold-start remain pending/no-claim obligations outside the wrappers; component simulations never establish them.

### Architecture and Technical Context

- FR-19 (PRD §322–330), FR-20 (PRD §332–338) are authoritative; FR-21/FR-22 (PRD §340–349+) belong to 4.6 and are restated above only as exclusions. NFR-3 (offline-always, no spinner/network wait), NFR-8 (locked verdict vocabulary/icons), NFR-12 (a11y floor: targets, contrast, one scroll container, 130% scaling, reduced motion), UX-DR4 (one scroll container per page) — spine wins conflicts.
- Canonical page spec: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md` — seven-section layout + structural rules (§90–109), Object Registry (§111–134, per-slider conditionality note), detailed specs (§138–201), states + long-content rule (§203–211), interaction restraint (§214–237: read-only objects are NOT tappable), responsive "one rule that matters" (§240–252), accessibility table (§255–270), copy block + voice rules (§274–293). Sections 1 (header) and 7 (action bar) of that spec are chrome/4.6-owned; 4.5 owns sections 2–6.
- DS specs consumed: `components/interactive/slider.md` (read mode: track + filled dot, both endpoint labels, no numeric value, never percentages), `components/interactive/chip-group.md` (read mode: filled, no checkmark, grouped SR list), `components/content/section-label.md` (heading role), `components/interactive/verdict-selector.md` (display mode; never icon-only).
- Pinned stack (unchanged): Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new runtime dependency is needed; `VERDICTS`/`deriveEntryName` come from `@forgetfuldrinker/domain` — never re-declare.
- Latest-tech research: skipped deliberately — every API this story needs (Expo Router params/focus, RN `ScrollView` scaling behavior, the four DS read-mode components, `readEntryRow`) is established in-repo under the frozen stack; per the context-resolution hierarchy, local type definitions and workspace artifacts are authoritative and no remote research is required.

### Project Structure Notes

- Alignment: read-view composition in `apps/mobile/app/entry/[id].tsx`; the pure projection seam in `apps/mobile/src/data/` (no RN/Expo imports; plain-Node testable); copy in `apps/mobile/src/strings/en.ts`; DS components consumed through public entry points only; no deep cross-package imports; no circular deps; token-only styling.
- Detected variances: none new. `entryDetailPlaceholderBody` keeps its production consumer (the not-found arm) this story — its fate is 4.6's when the Quiet Error replaces the placeholder; no silent key mutation now.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md#Story-4.5] (lines 965–983, verbatim ACs)
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md#FR-19 / FR-20] (§322–338) + [Source: same prd.md#NFR-3 / NFR-8 / NFR-12] (§126/§136/§144)
- [Source: design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md] (whole spec; sections 2–6 owned)
- [Source: design-artifacts/D-Design-System/components/interactive/slider.md] · [Source: .../chip-group.md] · [Source: .../verdict-selector.md] · [Source: .../content/section-label.md]
- [Source: _bmad-output/test-artifacts/test-design-epic-4.md] (4.5 rows §132–135; E4-R06 §53; SR matrix §172)
- [Source: AGENTS.md#Intensity-acceptance-contract / #Derived-entry-naming-contract / #Catalog-listing-contract / #User-facing-copy-gate] + [Source: _bmad-output/project-context.md]
- [Source: apps/mobile/src/data/entry-read.ts] (seam contract) · [Source: apps/mobile/app/entry/[id].tsx] (placeholder charter) · [Source: apps/mobile/src/data/catalog-read.ts] (projection + UTC date precedent)
- Dependency contracts: [Source: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-activity-ordered-catalog-listing-plan.md] · [Source: .../4-2-live-local-search.md] · [Source: .../4-3-verdict-filter.md] · [Source: .../4-4-query-state-continuity-catalog-states.md]
- Loop contracts: [Source: _bmad-output/planning-artifacts/implementation-loop-story.md#Readiness-before-ATDD-or-coding] · [Source: _bmad-output/planning-artifacts/implementation-loop-task.md]

## Dev Agent Record

### Agent Model Used

`opencode` executor, frozen per-story route `implementation-task-primary-high` (`primary-high`), model `synthetic/hf:zai-org/GLM-5.3-Flash`, effort `null` (provider usage metrics unavailable — recorded `null`). Route unchanged across the implementation, automation, and wave-1 remediation leaves.

### Debug Log References

- `.git/implementation-loop-015/evidence/story-4.5-impl-validation.json` (loop helper store, outside the tree): implementation-leaf receipt — worker `leaf-4.5-impl-ses_f5857efd2ffeJt0bws9jt4oGOo`, route `primary-high`, implementation head `74f20d3`, environment identity + SHA, leaf runs node 350/350, render 357/357, integration PASS, e2e smoke `PRECONDITION-MISSING` (dev-build APK absent; ownership proof passed `Pixel_9_Pro_XL_015` at `emulator-5554`) — pending, never claimed green; parent verification replays at the same head (node 350, render 357, integration 66 PASS / 0 FAIL).
- `.git/implementation-loop-015/evidence/story-4.5-automation-validation.json`: automation-leaf receipt — worker `leaf-4.5-automate-ses_f5829c613ffehZm1onloAtWshv`, route `primary-medium`, automation head `d36ff0f`, node 350/350, render 358/358 (+1 vs impl head); recorded gap comparison (U01 defensive-parse extension, C03 zero-row SR composition, C07 unreadable-row placeholder arm); parent replays at the same head.
- `.git/implementation-loop-015/evidence/story-4.5-parent-replay-*.log`: parent-side replay logs for the node, render, and integration arms.
- Wave-1 remediation leaf (this record's author, worktree at the remediation commit): node 350/350 (0 fail, 0 skipped), render 359/359 (32 suites; +1 = the DS display-merge pin), `INTEGRATION: PASS` with 69 PASS records / 0 FAIL (three shell suites added at the automation head). Red→green digest: two census arms initially matched the composite View and its host element as two accessible nodes (fixed by deduplicating over the composed label value — the C03 house census shape) and two re-render arms used per-render instead of cumulative `mockRead` call counts (fixed: 3).

### Validation Receipts (DEV phase)

- `scripts/dev/test-unit.sh --filter=mobile` — **350/350 pass**, 32 suites, 0 fail, 0 skipped (implementation head, parent-replayed; re-confirmed at the remediation head).
- `scripts/dev/test-unit.sh --render --filter=mobile` — **358/358 pass**, 32 suites at the automation head (parent-replayed); **359/359 pass**, 32 suites at the remediation head (+1 DS display-merge test).
- `scripts/dev/test-integration.sh` — **`INTEGRATION: PASS`** — 66 gates/tests, 0 fail at the implementation/automation heads with parent replays; 69 PASS records, 0 FAIL at the remediation head.
- `scripts/dev/test-e2e.sh smoke` — attempted once at the implementation head → **`PRECONDITION-MISSING`** (dev-build APK absent; ownership proof passed `Pixel_9_Pro_XL_015` at `emulator-5554`) — **pending, never claimed green**.
- Pending/no-claim obligations restated: `4.5-E2E-001` (native assistive-technology traversal + 130% device scaling), native spoken output, representative-ARM cold start, and `RQ-4.1` (open, non-blocking for this story). Component simulations never establish them.

### Completion Notes List

- Implementation leaf (`74f20d3`): the complete fresh read view over the shipped 2.4 doorway — identity block (display verdict, name, type · origin, UTC "Logged {date}"), four conditional sections (grouped flavor read list, per-slider read rows, notes, price), six additive string cells, and the pure display-projection seam (`entry-detail-projection.ts`) with its Node/ATDD suites; `entry-detail-fresh-read.atdd.test.ts` (L3 real-SQLite fresh-read) landed with it.
- Five justified scaffold-oracle corrections (recorded inline, `74f20d3`): (1) the projection ATDD `detailRow` helper merged patch overrides INSIDE the data record, silently asserting the unchanged default row — patch now merges into `data`; (2) the untitled-fallback arm asserted "Untitled Other" while its own injected `typeLabels` yield "Untitled Scotch" — corrected to agree with the injected labels (the sanctioned-unset case stays covered by the type-"other" arm); (3) the C01 table-side oracle for the locked date is the template cell `entryDetailLoggedTemplate` ("Logged {date}") — the composed "Logged 30 Jul 2026" is pinned on the rendered page only; (4) the C01 reading-order anchor for the back chrome is the rendered "←" glyph (DrillInHeader exposes "Back" only as the exit control's accessibilityLabel prop); (5) the C03 original oracle handed a fresh object literal to `UNSAFE_queryByProps` (reference-based matcher could never match) — replaced by the zero-match-safe `root.findAll` house census.
- Automation leaf (`d36ff0f`): U01 defensive-parse extension (blank type + verdict outside the locked vocabulary → unreadable-row null), C03 zero-row SR composition arm, C07 unreadable-row placeholder arm.
- Wave-1 remediation (this leaf): **O1** — class fix in the `VerdictSelector` display branch (one merged accessibility element per display option on the chip-group read-mode precedent: caller label = accessible name, icon/word children `accessible={false}`, no selection state on a read-only element); capture/filter byte-behaviorally unchanged; pinned by a new DS render test and a C01 page-level merged-element pin. The planning-time "no `packages/ui-native` diffs this story" intent is superseded by this review-directed class fix — display mode is production-consumed only by 4.5's page. **O2** — the C04 green-phase remainder landed as the grouped-list exposure pin (page chip-group composed `What I tasted: …` label, `accessible` group, `accessibilityRole="list"`, `accessible={false}` read chips); the checklist receipt remainder line updated to match the landed code; sibling unpinned labels pinned in the same pass (three composed `logIntensityAxis` slider labels; `DrillInHeader` "Back" accessible name). **O3** — this record stamped truthfully. Advisories fixed in the same wave: **A1** default-case name style arm (text-3xl + `fontWeight "700"`; text-2xl exactly the 73-char arm), **A2** U02 copy census extended from the frozen string table + locked `VERDICTS` (six endpoint words, all four verdict words), **A3** all-null-sliders/flavors-present arm ("How intense" absent, "What I tasted" renders). DOX pass: the `Entry detail read-view contract` bullet now states the display-mode SR merge rule; no other AGENTS.md surface affected.
- Status field untouched (merge close stamps it); no history rewritten.

### File List

Reconciled against `baseline_commit 418ffdaddca589566f26afa8396aff75b1ff2163` through the wave-1 remediation commit:

- `apps/mobile/app/entry/[id].tsx` (read-view body; doorway/seam/chrome preserved)
- `apps/mobile/app/entry/[id].render.test.tsx` (2.4 doorway arms + 4.5 acceptance suite + wave-1 pins)
- `apps/mobile/src/data/entry-detail-projection.ts` (NEW — pure display projection)
- `apps/mobile/src/data/entry-detail-projection.atdd.test.ts` (NEW — U01/U02 + wave-1 A2 census)
- `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` (NEW — L3 real-SQLite fresh read)
- `apps/mobile/src/strings/en.ts` (six additive frozen cells)
- `packages/ui-native/src/components/verdict-selector.tsx` (wave-1 O1 display-branch SR merge)
- `packages/ui-native/src/components/verdict-selector.render.test.tsx` (wave-1 O1 DS pin)
- Story artifacts: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-entry-detail-complete-fresh-read-view-plan.md`, `_bmad-output/test-artifacts/atdd-checklist-4-5-entry-detail-complete-fresh-read-view.md`
- DOX: `AGENTS.md` (Entry detail read-view contract — display-mode SR merge rule)

## Change Log

- 2026-09-15: Ultimate context engine analysis completed - comprehensive developer guide created. Story context created for the assigned sprint key `4-5-entry-detail-complete-fresh-read-view` (direct assignment, not auto-discovery); Status → ready-for-dev. Scope pinned to FR-19's complete fresh read view + FR-20's sparse rendering over the already-shipped 2.4 doorway/seam/chrome and 4.4-shipped round trip: identity block, four conditional sections with frozen labels, read-mode DS consumption, identity scaling, one scroll container, 130% font scaling. Detail actions/entry-missing (4.6), edit (4.7–4.8), and all error surfaces stay out — recorded in Dependencies and Scope. Sprint transition `backlog → ready-for-dev` recorded (one line; everything else verbatim).


## Original story contract

As Cole,
I want every detail of an entry, freshly read, with absent fields simply absent,
so that what I see is always the current truth and never empty furniture.

**Requirements grounded:** FR-19 (all entry fields displayed, loaded fresh from the local store on every open; verdict icon + word, name, type, origin, logged date, flavor tags, slider values, notes, price paid; identity name never truncates — scales text-3xl → text-2xl; OS font scaling to 130%; slider read mode shows track + dot with endpoint labels, no numeric value; SR announces plain-language position; no network wait, no spinner) · FR-20 (sparse-entry rendering — sections render conditionally; absent data = absent section; no empty furniture, no "Add notes!" CTAs; each slider row renders only if it has a value) · Navigation contracts (single-doorway: entry-ID in, re-read from store — AD-13) · NFR-8, NFR-12 · UX-DR4 (one scroll container per page; OS font scaling to 130%; SR announcements).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — fresh-read, sparse-rendering, and scaling tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an entry in the catalog
**When** Entry Detail opens
**Then** it receives the entry ID only, re-reads from the store on every open, and displays verdict (icon + word), name, type, origin, logged date in the locked format "Logged 30 Jul 2026", flavor tags, slider values, notes, and price paid — with no spinner and no network wait
**And** sections with no data do not render (no empty furniture, no CTAs), each slider row renders only when it has a value (read mode: track + dot, endpoint labels, no numeric value, SR announces plain-language position — "Intensity: closer to Dry" — never percentages, never "adjustable"), the identity name scales text-3xl → text-2xl and never truncates, and the page honors OS font scaling to 130% with one scroll container
**And** sections carry the contractual labels "What I tasted" · "How intense" · "My notes" · "Details" (frozen), and price renders under the label "Price paid" with the currency symbol as entered and no formatting opinions

**Out of scope:** detail actions (4.6), edit (4.7–4.8).
