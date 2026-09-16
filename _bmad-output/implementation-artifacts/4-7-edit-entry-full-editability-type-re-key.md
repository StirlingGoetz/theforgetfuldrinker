---
baseline_commit: 600ca4ecbccc70e50590f8699eb134c4bc5a6361
---
# Story 4.7: Edit Entry — Full Editability & Type Re-Key

Status: ready-for-dev

## Story

As Cole,
I want every field of an entry correctable in place, with the form adapting honestly when I change the type,
so that fixing my record is never a chore and never silently corrupts dependent data.

## Requirements Grounded (FR-23/FR-24, full)

**FR-23 — Full editability with field ownership** (PRD §361–369; epics line 66): every entry field editable, pre-filled; all sections always present (the sparse rule inverts here — empty fields are invitations to enrich, not absent furniture). Testable consequences:
- The page receives only the entry ID and loads fresh from the local store — it never trusts passed-in field values (same contract as 4.3).
- Editable: verdict (4 equal options, current pre-selected), name (plain text — no distillery picker in edit v1), type, origin, flavor tags (closed lexicon), sliders, notes (multiline, line breaks preserved, **no placeholder**), price paid (free-form currency, empty valid, label "Price paid").
- Logged date is read-only and never editable (SR: "Logged 30 July 2026, not editable").
- Name placeholder is type-aware `Untitled {Type}` until the field is touched; clearing to empty is valid everywhere (1.1 fallback applies on save).

**FR-24 — Type re-key integrity** (PRD §371–377; epics line 68): changing Spirit Type re-keys the origin option set. Testable consequences:
- An invalid origin selection is cleared **visibly** (selection lifts in view, never silently) and screen-reader-announced: "Origin options changed. Previous origin cleared." (frozen, founder-level change control).
- Previously unset slider rows stay hollow until touched — editing never fabricates data the user never gave.

Also binding: field components in edit mode (chip-group/bipolar slider/verdict-selector edit modes shipped in E3 — first consumer is this page) · NFR-12 (announced re-keys; ≥44pt/48dp; one scroll container; 130% scaling) · UX-DR4 (SR announcements for dependent-field re-keys) · UX-DR7 (drill-in chrome: bottom bar hidden, back-only header) · UX-DR8 (Quiet Error only error style) · UX-DR6 (2.2↔2.3 parity strings frozen; voice rules) · NFR-9 (codes never user-visible) · NFR-3 (offline, no spinner/network wait).

## Dependencies and Scope

- Assigned directly (sprint key `4-7-edit-entry-full-editability-type-re-key`); epic 4 is already `in-progress` (sprint-status.yaml line 296), so only this story transitions `backlog` → `ready-for-dev`. Epic status is NOT touched.
- **Dependencies verified done (evidence recorded, not re-verified):** Stories 4.1–4.6 (sprint-status.yaml lines 297–302 all `done`; 4.6 landed via PR #653, merge 600ca4e = this worktree's base). E3 capture machinery (3.1 type cascade, 3.2 distillery picker — explicitly NOT consumed here, 3.4 origin re-key, 3.5 flavor lexicon, 3.6 intensity) and the E3-shipped DS edit modes are in-repo and suite-pinned.
- **Owns:** the 2.3 edit form body in `apps/mobile/app/entry/[id]/edit.tsx` — replacing the 4.6 placeholder stub: entry-ID-only fresh read + pre-fill from stored truth, the full eleven-section field inventory minus the save/cancel actions (2.3 §2–10; §1 Cancel semantics and §11 Save are 4.8's), the inverted sparse rule (all sections always present), the type re-key cascade with the frozen announcement, logged-date read-only, type-aware name placeholder, clearing-to-empty validity, and the byte-identical 2.2↔2.3 copy parity + no-helper-text rules.
- **Consumed UNMODIFIED:** the E3 edit-mode component matrix (`ChipGroup mode="edit"` — single-select type with Other (+) expansion, adaptive-single-select origin with the component-owned clear-only-invalid re-key + `onResetAnnouncement` hook, multi-select flavors), `BipolarSlider mode="edit"` (`value: number | null` — hollow unset), `VerdictSelector mode="edit"` (copy-free; caller-owned option labels), `SectionLabel`, `DrillInHeader` (the stub's back chrome), `QuietError` (the 4.6 full-page pattern), the `readEntryRow` seam, `origin-options.ts`/`flavor-options.ts` adapters, and the parent `apps/mobile/app/entry/[id].tsx` (4.6 action chrome; zero diffs).
- **Not owned (recorded out of scope — epics verbatim):** save/cancel/failure semantics (4.8 — FR-25 full-width Save + touched-fields-only persistence + activity timestamp; FR-26 ✕/back dirty confirm; FR-27 `ERR_ENTRY_WRITE_FAILED` arms + missing-on-load ownership; FR-28 interruption safety), the share flow (E6), any Catalog/detail page change, any `packages/ui-native` diff, any seam/projection/schema change, draft-persistence invention (page-local form state only — no draft scheduler, no `DraftRuntime` use), no network, no performance claims (RQ-4.1 untouched), no native AT/scaling/ARM receipts (pending/no-claim obligations).

## Acceptance Criteria

From `_bmad-output/planning-artifacts/epics.md` §Story 4.7 (lines 1018–1031), verbatim:

1. **Full editability + pre-fill (FR-23).** **Given** an existing entry **When** Edit opens **Then** it receives the entry ID only, loads fresh from the store, and presents every field pre-filled and editable — verdict (4 equal options, current pre-selected), name (plain text, type-aware `Untitled {Type}` placeholder until touched), type, origin, flavor tags (closed lexicon), sliders, notes (multiline, line breaks preserved, no placeholder), price paid (free-form currency, empty valid) — with Logged date read-only and never editable (SR: "Logged 30 July 2026, not editable") and all sections always present (the sparse rule inverted) **And** clearing any field to empty is valid (the 1.1 `Untitled {Type}` fallback applies on save).
2. **Copy parity, no helper text (UX-DR6).** Every string shown on Entry Detail (labels, verdict words, date format) is byte-identical on this page, and no helper text exists anywhere on the page (2.2↔2.3 parity, frozen).
3. **Type re-key (FR-24).** **Given** the edit form **When** the Spirit Type is changed **Then** the origin option set re-keys, a now-invalid origin is cleared visibly — the selection lifts in view, never silently — with the frozen SR announcement "Origin options changed. Previous origin cleared.", and previously unset sliders stay hollow until touched.

**Out of scope (epics verbatim):** save/cancel/failure semantics (4.8).

Frozen copy inventory (additive keys; everything else consumed):
| Frozen string | Fate |
|---|---|
| "Verdict" / "Name" / "Type" / "Origin" (2.3 §Content section labels) | NEW keys (additive, one per control — A11Y-3.2-01; values are 2.3-contract) |
| "What I tasted" / "How intense" / "My notes" / "Details" | EXIST `entryDetailTastedLabel` / `entryDetailIntensityLabel` / `entryDetailNotesLabel` / `entryDetailDetailsLabel` — CONSUME (parity by construction) |
| "Price paid" | EXIST `entryDetailPricePaidLabel` — CONSUME (2.3: parity with 2.2's display label) |
| "Logged 30 Jul 2026" (visible date) | EXIST `entryDetailLoggedTemplate` composition — CONSUME (byte-identical UTC day + short month + full year) |
| "Logged 30 July 2026, not editable" (PRD FR-23 SR) | NEW key(s) (additive) — not-editable SR composition; full-month UTC date behind a `{date}` template; must compose the PRD string exactly for 30 July 2026 |
| "Untitled {Type}" (name placeholder) | EXIST `entryNameFallback` ("Untitled {type}") — CONSUME; `{type}` replaced with the display-ready label of the CURRENT type selection until the field is touched |
| "Origin options changed. Previous origin cleared." | EXIST `logOriginRekeyAnnouncement` (3.4 frozen) — CONSUME through `onResetAnnouncement`, never re-add |
| Verdict words + 👎😐👍⭐ | Domain vocabulary + locked NFR-8 icons — consumed from the page precedent, never re-declared |
| Verdict edit-mode option SR labels | NEW keys (additive, one per option; DEV-final voice-ruled — capture's "Save entry as X" cells are capture-specific and stay untouched) |
| Slider endpoints + plain-language templates | EXIST `logIntensity*` cells — CONSUME, never re-add |
| "(+ more)" + contextual SR name + expansion announcement | EXIST `logFlavorsMore` / `logFlavorsMoreAccessibilityLabel` / `logFlavorsExpandedAnnouncement` — CONSUME |
| Type option labels + "Other (+)" | EXIST `logType*` cells — CONSUME (no new type copy) |
| `entryEditPlaceholderBody` ("Editing this entry is on the way.") | Production consumer ENDS with this story's verified stub-body replacement — remove or tombstone in the same verified change (4.6 tombstone precedent; decision + receipts recorded; never silently dead) |
| `errorEntryNotFound` / `errorEntryNotFoundAction` | EXIST — CONSUME (missing/unreadable arm); codes never render |
| Helper text | NONE — a negative constraint: zero new explanatory copy anywhere; notes has NO placeholder |

## Readiness Gate Results

| Gate | Result | Evidence |
|---|---|---|
| 1. Acceptance coverage | PASS — all 3 AC clauses + the frozen-copy inventory + re-key/slide-hollow clauses mapped in the AC→Evidence Plan | This file, "Acceptance-Coverage Map" |
| 2. Dependencies verified done | PASS — 4.1–4.6 `done` (sprint-status.yaml lines 297–302), `epic-4: in-progress` (line 296), this story `backlog` (line 303); E3 edit-mode component matrix shipped and suite-pinned | Recorded per assignment; 4.6 PR #653 merge 600ca4e = base |
| 3. Change surface enumerated | PASS — one existing stub page (`edit.tsx` body replacement), its stub suite re-pinned, additive `en.ts` cells; zero expected `packages/ui-native`/seam/projection/parent-page diffs | This file, "Existing Files and Change Seams" |
| 4. Independent failure modes | PASS — silent re-key data loss, fabricated slider/name data, placeholder-after-touch drift, non-parity copy, unknown-id drop, false error pre-commit | This file, "Failure Modes (independent)" |
| 5. Evidence cost | PASS — wrappers named per layer; native AT/scaling (`4.7-E2E-001`) and representative-ARM arms stay pending/no-claim | This file, "Testing Requirements" |
| 6. Scope-size judgment | NO SPLIT — one bounded form surface; the save/cancel half is already the recorded 4.8 split | This file, "Scope-Size Judgment" |
| 7. State-transition table | REQUIRED and present — FR-24 re-key and the pre-fill load are UI-state transitions with data-integrity implications | This file, "State-Transition Table" |
| 8. Cheap checks | PASS — baseline structure/size scan + all 14 `scripts/gates/check-*.sh` green at `baseline_commit` | This file, "Cheap Checks (baseline)" |

## State-Transition Table

The edit page is a **read-then-local-edit** surface: exactly one fresh store read per landing; every form transition below is page-local state with ZERO persisted effects (no draft write, no store write — 4.8 owns persistence and exit semantics). The monotonic page-local `firstReadLanded` flag (4.4/4.6 precedent) is set at the FIRST read commit (success OR failure) and never resets — before it lands, no form and no error may paint (bare drill-in chrome only).

| # | Current state | Event | Precondition | Next state | Visible effects | SR announcement effects | Slider-hollow behavior | Cancellation-abort bounds | Proving test |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Pre-first-commit (bare chrome) | mount/param-change read commits FOUND (readable row) | valid id; required fields parse (nonblank type, verdict in locked set, parseable `logged_at`); malformed optionals → absent (never crash) | Full form body (2.3 §2–10) pre-filled from stored truth | Every section present (sparse inverted); values = stored truth exactly; unknown/retired flavor+origin ids held verbatim in stored order (render no chip, never choices); unknown nonblank type = no chip selected, value held verbatim; stored expanded-family type opens Other (+) silently; name field = derived display name (name_override else distillery+expression join) or empty + type-aware placeholder | SILENT — verbatim restore never announces (3.8 restore precedent) | Stored slider values render set; stored `null` renders hollow; stored `0` renders set at the endpoint (zero is a value) | `cancelled` stale read never paints; zero writes | 4.7-INT-001; 4.7-COMP-001 mount arm |
| T2 | Pre-first-commit | read commits MISSING (seam `null`) or UNREADABLE (blank type / verdict outside vocabulary / unparseable `logged_at`) | — | Full-page `QuietError` (`errorEntryNotFound` + `errorEntryNotFoundAction` → `router.back()`) | Error page is the ONLY content (no form, no action bar); `ERR_ENTRY_NOT_FOUND` never rendered | Message then Back (4.6 exposure) | n/a | Back exits; zero writes | 4.7-COMP-001 missing/unreadable arms (4.6 T2/T3 precedent) |
| T3 | Found form | type chip tap selects the CURRENT type | re-tap / no-op selection | No transition | Option set unchanged; nothing cleared | none | untouched | page-local only | 4.7-UNIT-001 idempotence arm |
| T4 | Found form | type re-key (different type selected) | current origin VALID under the new option set (incl. empty selection — empty stays empty) | Option set re-keys; selection PRESERVED | New chips render in artifact order; selected chip stays filled; untouched name placeholder recomposes to the new type-aware `Untitled {Type}` | none — nothing cleared, no utterance (empty stays empty per 4.7-UNIT-001) | Sliders untouched: set values stay, unset stay hollow — a type change never touches intensity | page-local; no store/draft write; exit bounds = 4.8 | 4.7-UNIT-001 valid + empty arms |
| T5 | Found form | type re-key | current origin INVALID under the new option set (incl. held retired/unknown id) | Option set re-keys; selection LIFTS VISIBLY in the same transition (component-owned `adaptiveKey` effect → `onSelectionChange([])` + `onResetAnnouncement`) | Stale selection gone from the chips in the same frame — never silently; untouched name placeholder recomposes | Frozen `logOriginRekeyAnnouncement` EXACTLY once per clearing transition through the page announcement serializer (no double-fire on render re-entry; no utterance when nothing cleared) | Sliders untouched: set stay, unset stay hollow | page-local; no persistence; the cleared selection is not recoverable by the cascade (re-pick from the new set) — 4.8 owns exit/undo bounds | 4.7-COMP-001 re-key arm; 4.7-UNIT-001 invalid arm |
| T6 | Found form | independent field interactions (flavor taps/expansion, slider touch, name/notes/price edits, verdict tap) | — | Only the touched field's state mutates | Per-field visible change; NO cross-field cascade (type/origin unaffected — the 3.1 distillery/expression resets have no edit surface) | Per-component edit-mode announced state (pre-filled values announced WITH role; slider position in plain language); flavor expansion announcement on the false→true commit only | Touched slider commits its value from hollow or set; untouched rows stay hollow | page-local only | 4.7-COMP-001 field arms |
| T7 | Found form | stub back exit / unmount | — | State discarded | Nothing survives (no draft, no store write, no resurrection) | none | n/a | Nothing persisted; 4.8 owns dirty-exit semantics | Stub-chrome re-pin + unmount arm |
| T8 | Any | flavor chip toggle with held unknown/retired ids in selection | — | Selection mutates; held ids SURVIVE | Held ids never render as chips and never become choices; toggles append/filter around them | none | n/a | Held ids ride in state verbatim (round-trip-safe for 4.8's touched-only save) | 4.7-UNIT-001 held-ids arm |

## Tasks / Subtasks

- [ ] Task 1 — TEA ATDD freeze before production changes (AC: 1–3; interleave contract: pre-fill, inverted-sparse, and re-key tests exist and fail before implementation).
  - [ ] Produce the story test brief (testarch-test-design story-delta, `run_key story-4-7-edit-entry-full-editability-type-re-key`) + checklist receipt under `_bmad-output/test-artifacts/`, referencing the epic rows of record (never duplicating the epic file).
  - [ ] Extend the SR matrix's 4.7 row into the story delta for THIS story's portion: SR order Cancel → verdict → name → type → Origin → `Logged 30 July 2026, not editable` → flavors → plain-language sliders → notes → price (2.3 §Accessibility; the 4.8 Save tail stays 4.8's); prohibited: placeholder-as-label, fabricated slider value, editable date, silent clear, invented announcements.
  - [ ] Add RED scaffolds covering: ID-only fresh read + full pre-fill from stored truth (every field, all sections present), inverted-sparse (empty fields render as empty editable controls, never absent), logged-date read-only (visible byte-identical form + not-editable SR composition), type-aware placeholder until touched, clearing-to-empty validity, the re-key matrix (valid preserved / invalid cleared visibly + frozen announcement / empty stays empty / held unknown ids survive), slider-hollow preservation across re-key, copy parity (byte-identical vs detail), no-helper-text census, and the T2 error arms.
  - [ ] Execute every scaffold at least once through the appropriate wrapper/probe and record positive discovered-test counts plus the named REDs; committed-but-never-run is not a freeze receipt (E3-A5).
- [ ] Task 2 — Additive strings + copy gate (AC: 1–2).
  - [ ] Add the four section-label cells ("Verdict", "Name", "Type", "Origin"), the not-editable logged-date SR composition key(s), and the four verdict edit-mode option SR labels to `apps/mobile/src/strings/en.ts` (one key per control — A11Y-3.2-01; voice-ruled DEV-final values for the verdict labels; the date composition must render the PRD string exactly; no codes, no "Oops", no "!", no helper text).
  - [ ] Resolve `entryEditPlaceholderBody`'s end-of-life in the same verified change (remove or tombstone per the frozen-copy table; update its stub-suite/voice assertions with an explicit 4.7 reason); run `scripts/gates/check-externalized-strings.sh`.
- [ ] Task 3 — The page body in `apps/mobile/app/entry/[id]/edit.tsx` (AC: 1–3).
  - [ ] Keep the stub's chrome contract EXACTLY: ID from route params only, `DrillInHeader` back-only chrome (exit `backActionLabel`; title `entryDetailEditLabel`), outside `(tabs)`. Replace the placeholder body with the form.
  - [ ] One fresh read on mount/param-change through `readEntryRow` (`createStoreQuery()`) with `cancelled` stale suppression; NO focus-return re-read (uncommitted user state outranks freshness — FR-28 owns durability); `firstReadLanded` gate keeps pre-commit bare chrome; missing/unreadable rows funnel to the full-page `QuietError` (T2).
  - [ ] Pre-fill (T1) exactly: verdict via `VerdictSelector mode="edit"` (current pre-selected; caller-owned edit-mode SR labels); name plain text field — value = derived display name (name_override else distillery/expression join) or empty; placeholder composed from `entryNameFallback` + current type label until touched; type `ChipGroup mode="edit"` single-select (PRIMARY corpus + Other (+) expansion; stored expanded-family type opens it silently); origin `ChipGroup mode="edit"` `selectionMode="adaptive-single-select"` `adaptiveKey={type}` with `onResetAnnouncement` announcing `logOriginRekeyAnnouncement` through the page announcement serializer (component-owned clear-only-invalid); logged date read-only merged element (visible `entryDetailLoggedTemplate` composition; SR = the not-editable full-month composition); flavors `ChipGroup mode="edit"` multi-select over `flavorOptions` (starter + families + "(+ more)"; stored ids verbatim, held through toggles); three `BipolarSlider mode="edit"` rows (stored values / hollow null; endpoint + plain-language cells consumed); notes multiline field (no placeholder, grows, line breaks preserved); price single-line field (label `entryDetailPricePaidLabel`, numeric-friendly keyboard, free-form currency, empty valid).
  - [ ] All sections always present in 2.3 verification order under `SectionLabel`s; one scroll container (UX-DR4); token-only styling; OS font scaling honored; no Save/cancel actions, no dirty dialog, no helper text, no spinner, no toast.
- [ ] Task 4 — Suites: replace + re-pin, then extend (AC: 1–3).
  - [ ] Re-pin `apps/mobile/app/entry/[id]/edit.render.test.tsx` with an explicit 4.7 reason (the stub-body/placeholder assertions end with the verified body replacement — 4.6 placeholder-arm precedent); keep the params-only + back-only chrome + no-tab-chrome pins.
  - [ ] Extend with the 4.7 render suite: pre-fill arms over stored-truth fixtures (sparse, rich, unknown/retired ids, unreadable row), the T3–T8 transition arms, byte-parity assertions against the detail cells, no-helper-text census, verdict edit-mode merged elements (4.6 wave-1 house rule), and the announcement-serializer single-fire pin.
  - [ ] Add the L3 real-SQLite pre-fill suite (`4.7-INT-001` shape) over the migrated test database: stored values/nulls round-trip into the form state exactly; logged time retained; the read stays read-only (extends the `4.5-INT-001`/`entry-detail-fresh-read` harness).
  - [ ] Add the pure unit suite for the re-key/pre-fill decision logic (`4.7-UNIT-001` shape): clear-only-invalid, preserve valid/empty, held-id survival, unset-sliders-null, cleared-fields-accepted (plain Node where the logic is RN-free).
- [ ] Task 5 — Verify and complete records (AC: 1–3).
  - [ ] Run only `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke`; require positive test/task counters; escalate once with `VERBOSE=1` on the same wrapper when a capped digest lacks root cause.
  - [ ] Run the DOX pass (the stub-route contract in root AGENTS.md changes — edit.tsx is no longer a placeholder stub; record the edit-body ownership), keep one truthful Completion Notes List and one File List reconciled against `baseline_commit`, and keep `4.7-E2E-001` (native AT form traversal + re-key announcement; 130% scaling/keyboard focus), native spoken output, and representative-ARM evidence named pending/no-claim until machine receipts exist.

## Dev Notes

### Decisions and Guardrails

- **The re-key cascade is component-owned, not re-implemented.** The E3-shipped `ChipGroup` edit-mode adaptive effect already implements FR-24 exactly: on `adaptiveKey` (type) change it clears the selection ONLY when a selected id is not in the new option set (`onSelectionChange([])` + `onResetAnnouncement()`), preserves valid selections silently, never fires at mount (the ref initializes to the first key — load never clears anything), and requires the announcement hook by API. The page supplies the frozen cell through `onResetAnnouncement` and routes it through `createAnnouncementSerializer()` (ADV-3.4-02 house rule). Capture's page-local `updateType` (unconditional reset + distillery/expression enumeration + `getPreselectedOriginForType` seeding) is NOT imported, forked, or mirrored — those are capture-mode semantics with no edit surface (FR-23: no distillery picker; FR-24: conditional clearing). **No preselection seeding in edit:** re-seeding `irish→Ireland` on re-key would fabricate a change to stored data; `4.7-UNIT-001`'s "preserves valid/empty facts" pins empty-stays-empty.
- **Pre-fill reads stored truth exactly (T1).** Required-field integrity gates the form: blank type, verdict outside the locked vocabulary, or unparseable `logged_at` = unreadable row → T2 QuietError (the detail projection's exact unreadable shapes; FR-22 "corrupt" parity). Malformed optionals (flavor_tags not an array, non-numeric sliders, null notes/price) resolve to absent/empty — never crash, never fabricate. Stored `0` sliders are values; stored `null` renders hollow. Unknown/retired flavor ids and retired origin wire values are HELD verbatim in stored order — never choices, never silently dropped (`ChipGroup` `nextSelection` carries the full array through toggles — component-verified), round-trip-safe for 4.8's touched-only save. An unknown nonblank stored type renders no selected chip with the value held verbatim; only an explicit user tap replaces it. **Load never clears or mutates anything** — clearing is bound to the re-key EVENT only.
- **Name field decision (interpretive, readiness-recorded).** The name field pre-fills the entry's DISPLAY-READY name per the locked identity precedence — `name_override` (nonblank trimmed) if present, else the space-join of present `distillery`/`expression`, else EMPTY with the type-aware placeholder. Rationale: FR-23 "presents every field pre-filled" + the 2.3 SR example ("Name, text field, Ardbeg Wee Beastie") require the visible name fact in the field; a name_override-only pre-fill would show an empty field for entries named via capture's distillery/expression facts. Editing is plain text (no distillery picker — FR-23/2.3 §Driving Forces). How a saved name maps back to the identity columns (and untouched round-trip byte-identity) is 4.8's save-semantics problem — explicitly out of scope here.
- **Read lifecycle: one fresh read per landing.** Mount/param-change reads with `cancelled` suppression; NO focus-return re-read — a re-read would clobber uncommitted dirty edits (FR-28's durability contract) and no nested flow exists in 4.7. The parent detail page keeps its own 4.6 lifecycle UNMODIFIED (it re-reads on return FROM edit).
- **The missing/unreadable arm ships now (interpretive, readiness-recorded).** 4.7's page must render something calm for a vanished/corrupt row: the 4.6 full-page `QuietError` pattern (consumed cells, `router.back()`, gated by `firstReadLanded` so opens stay calm) is already-shipped machinery and E4-R06 expects the "missing/corrupt Quiet Error paths" by the 4.5–4.7 review. FR-27's SAVE-failure arms and the missing-on-load ownership clause stay 4.8's; nothing here writes, so no failure semantics are invented.
- **Edit labels consume the shared parity cells.** The four shared section labels, the price label, and the visible logged-date template CONSUME the `entryDetail*` cells — the 2.3 copy-parity rule ("same record, opened up") makes them the same vocabulary; byte-identity holds by construction and a parity assertion pins it. A11Y-3.2-01 governs SR labels of CONTROLS (fields, buttons, options), not static section text; the edit-specific NEW keys are the four labels 2.2 never shows ("Verdict"/"Name"/"Type"/"Origin"), the not-editable date composition, and the verdict edit-mode option labels. The stub's title cell (`entryDetailEditLabel`) and exit (`backActionLabel`) are consumed unchanged.
- **No scope drift.** No Save action bar, no dirty confirm, no failure arms, no draft scheduler/`DraftRuntime`, no schema/seam/projection change, no `packages/ui-native` diff, no parent-page diff, no Catalog diff, no network, no analytics, no toasts, no performance claims. The 4.6 tombstone discipline applies to `entryEditPlaceholderBody` (zero production consumers after Task 3; remove or tombstone with receipts — never silently dead).
- **Text fields have no shipped RN component.** DS `form/text-field.md` is spec-only (no `packages/ui-native` primitive exists; capture used page-local components; catalog built its field page-local). Three fields on one page is past the second-use threshold — the DEV either extracts a copy-free `text-field` primitive per the DS spec or composes token-styled `TextInput`s on the catalog-search-field precedent; record the decision in the story record. Either way: persistent visible labels (placeholder is a hint, never the label — 2.3 §Accessibility), boxed boundaries visible on the dark baseline, ≥44pt/48dp targets.
- **Detected variance (recorded):** the 2.3 spec says flavor "starter-8"; the shipped bundled lexicon owns `FLAVOR_STARTER_10` and the binding flavor contract fixes starter order to it. The shipped adapter wins (AD-7 data artifacts shared with 1.1); no lexicon change.

### Existing Files and Change Seams

| Path | Current state | Change / preserve |
|---|---|---|
| `apps/mobile/app/entry/[id]/edit.tsx` (34 lines) | 4.6 placeholder stub: params-only ID, back-only `DrillInHeader`, string-keyed body. | Body REPLACED by the 4.7 form (Task 3); chrome contract preserved exactly. |
| `apps/mobile/app/entry/[id]/edit.render.test.tsx` (114 lines) | C05 stub suite (params-only, chrome, title cell, placeholder body, module-absence oracle). | Re-pin with an explicit 4.7 reason; extend into the 4.7 render suite (Task 4). |
| `apps/mobile/src/strings/en.ts` (253 lines) | Typed table; all consumed cells present (`entryDetail*` 89–94, `entryNameFallback` 132, `logOriginRekeyAnnouncement` 174, `logIntensity*` 137–147, `logType*` 149–160, `logFlavorsMore*` 134–136, `errorEntryNotFound*` 224–225, `entryEditPlaceholderBody` 127). | Additive only: 4 section labels + date SR composition + 4 verdict edit-mode labels; resolve `entryEditPlaceholderBody` per the frozen-copy table. |
| `apps/mobile/app/entry/[id].tsx` (406 lines) | 4.5 read view + 4.6 action chrome. | **UNMODIFIED** — consumed precedent for `TYPE_LABELS`, projection options, verdict icons. |
| `apps/mobile/app/entry/[id]/share.tsx` | 4.6 stub. | **UNMODIFIED** — E6 owns it. |
| `packages/ui-native` (`chip-group` 299, `bipolar-slider`, `verdict-selector`, `section-label`, `drill-in-header`, `quiet-error`) | Public components; E3 edit modes shipped (adaptive edit re-key effect at chip-group 133–150). | **Consumed UNMODIFIED** — no diffs expected (text-field extraction would be the one sanctioned additive component, per the decision above). |
| `apps/mobile/src/data/*` (`entry-read.ts` 39, `origin-options.ts` 52, `flavor-options.ts`, `intensity-state.ts`, `schema.ts`) | Stable seams/adapters/schema. | **Unchanged** — the page consumes public entry points only. |
| `apps/mobile/app/log/new.tsx` (958 lines) | Capture page (3.1–3.9). | **Unchanged** — its cascade is capture-mode; referenced as precedent only. |

### Acceptance-Coverage Map (AC → evidence plan)

| # | AC clause / frozen copy | Evidence plan |
|---|---|---|
| 1a | ID-only entry, fresh load, never trusts passed-in values | L3 real-SQLite pre-fill suite (stored truth → form state; params-only pin retained from the stub suite) |
| 1b | Every field pre-filled + editable; verdict current pre-selected; name plain text; type/origin/flavors/sliders/notes/price per FR-23 | 4.7-COMP-001 form-order/roles/values arms over sparse + rich + drift fixtures; 4.7-INT-001 stored nulls/values |
| 1c | All sections always present (sparse inverted) | Inverted-sparse RED → green arms (empty fields render as empty editable controls, never absent) |
| 1d | Logged date read-only; SR "Logged 30 July 2026, not editable" | L2: visible byte-identical `entryDetailLoggedTemplate` composition + not-editable merged element (full-month SR composition asserted against the PRD string); keyboard-focus-skip pin |
| 1e | Clearing any field to empty valid (1.1 fallback on save) | L2 cleared-fields arms (empty accepted in every control; the SAVE-side fallback application is 4.8's, asserted only as out-of-scope) |
| 2 | Byte-identical labels/verdict words/date format; NO helper text anywhere | Parity suite (edit-rendered cells === detail cells for the same entry) + page-wide helper-text/copy census + string-table binding (named cells, never literals) |
| 3a | Origin option set re-keys on type change | 4.7-UNIT-001 corpus arms (artifact-derived sets per type, never re-typed literals) |
| 3b | Invalid origin cleared VISIBLY + frozen announcement exactly once | 4.7-COMP-001 re-key arm (selection lifted in the same transition; serializer single-fire; no utterance on valid/empty/idempotent re-keys) |
| 3c | Previously unset sliders stay hollow until touched | 4.7-UNIT-001 slider arms (re-key never touches intensity; stored null hollow, stored 0 set) |

### Failure Modes (independent)

1. **Silent re-key data loss / fabrication** — a hand-rolled cascade clearing valid origins, seeding preselection, or touching sliders; fenced by the component-owned adaptive effect + T4/T5 arms (clear-only-invalid, empty-stays-empty, sliders untouched).
2. **Pre-fill drift** — trusting params/derived defaults over the fresh read, dropping unknown/retired ids, treating 0 as unset, or clearing at load; fenced by the T1 arms + held-id survival (T8) + L3 stored-truth round-trip.
3. **Placeholder-after-touch drift** — placeholder recomposing after user input or showing as a label; fenced by the until-touched pin + placeholder-is-a-hint census.
4. **Copy/vocabulary drift** — invented labels, re-added frozen cells, non-parity date/verdict words, helper text; fenced by named-cell binding, the parity suite, and the copy gate.
5. **False error / flash regressions** — error or form painting pre-commit; fenced by the `firstReadLanded` gate (T1/T2) and stale-suppression re-pins.
6. **Codes or save surfaces leaking in** — `ERR_*` rendered, Save/dirty-dialog arriving early; fenced by the negative census (exactly the form controls + back chrome; save/cancel inventory asserted ABSENT).

### Cheap Checks (baseline, 2026-09-16, worktree at `baseline_commit`)

- Size/structure scan of the touched surface: `edit.tsx` 34, `edit.render.test.tsx` 114, `en.ts` 253, `[id].tsx` 406 (unchanged), `chip-group.tsx` 299, `bipolar-slider.tsx`, `verdict-selector.tsx`, `section-label.tsx`, `drill-in-header.tsx`, `quiet-error.tsx` (all unchanged), `entry-read.ts` 39, `origin-options.ts` 52, `schema.ts`. Structure: the form stays in the single page route; zero expected `packages/ui-native` diffs (barring the recorded text-field decision).
- Fast gates on the baseline tree (all 14 PASS): `check-catalog-performance.sh`, `check-circular-deps.sh`, `check-cold-start-budget.sh`, `check-consistency.sh`, `check-devcontainer-qualification.sh`, `check-externalized-strings.sh`, `check-import-boundaries.sh`, `check-network-ban.sh`, `check-no-secrets.sh`, `check-purity.sh`, `check-skeleton-shape.sh`, `check-taxonomy-version.sh`, `check-token-only-styling.sh`, `check-workspace-protocol.sh`.
- Growth watch: the eleven-section form is the page's cohesive ownership (2.3's structure); if a later slice pushes the route past single-page cohesion, extract pure sub-composition at review time — not before (4.4/4.5 precedent).

### Scope-Size Judgment

**No split.** 4.7 is one bounded form surface on one route with one read and one cascade; the epics already split the save/cancel/failure half into 4.8 (its ACs open "Given the edit form from 4.7"). The split signal — multiple independently shippable mechanisms or distinct journeys — is absent: pre-fill without the re-key is not FR-23; the re-key without the form is not FR-24; both share one read lifecycle and one test brief. All original ACs are preserved through the mapping above; readiness records `originalStory: 4-7` with no decomposition.

### ATDD Artifacts (planned)

- Story test brief: `testarch-test-design` story-delta with `run_key story-4-7-edit-entry-full-editability-type-re-key`; checklist receipt under `_bmad-output/test-artifacts/` (TEA ATDD child before the first RED, per the interleave contract).
- Epic-level rows of record (referenced, NOT rerun or modified here): `4.7-INT-001`, `4.7-UNIT-001`, `4.7-COMP-001` (`test-design-epic-4.md` lines 138–140), `4.7-E2E-001` (line 141); risks E4-R06/E4-R07 (lines 53–54); SR matrix 4.7 row (line 174); regression inputs (line 231).
- Frozen pre-scaffold HEAD: `600ca4ecbccc70e50590f8699eb134c4bc5a6361` (this file's `baseline_commit`).

### Previous Story Intelligence

- 4.6's wave-1 lesson: merged accessibility exposure is where review findings concentrated — pin the verdict edit-mode options as ONE merged element per option (host accessible, children `accessible={false}`) and the not-editable date as a single non-interactive element in the same pass; A11Y-3.2-01: one key per control.
- 4.6's tombstone discipline (`entryDetailPlaceholderBody`) is the template for `entryEditPlaceholderBody`'s end-of-life — decide (remove/tombstone), record, re-pin suites with the explicit reason.
- 4.5/4.4's first-read-landed gate is the sanctioned pattern for not painting false states pre-commit — reuse its semantics, don't reinvent.
- 4.1's callback-identity lesson applies to the form callbacks — keep them referentially stable where the harness asserts.
- 3.8's restore lesson applies to pre-fill: silent, verbatim, once — and 3.4's announcement gating (announce-on-transition, never render re-entry) binds the re-key utterance.
- 2.4 pinned the single-doorway seam with the note "4.5/4.6 replace the body; the doorway and the seam stay" — 4.7 continues that charter on the `/edit` destination (4.8 will add the exit semantics).

### Testing Requirements

- **L2 render:** pre-fill arms (sparse/rich/drift fixtures; every section present; verdict pre-selected; placeholder type-aware until touched; logged date visible+SR), re-key matrix (T3–T5 + T8), slider-hollow preservation, copy parity vs detail, no-helper-text census, verdict merged elements, serializer single-fire, error arms (T2) with frozen copy, params-only/back-chrome re-pins, save/cancel-absence census.
- **L3 real SQLite:** `4.7-INT-001` over the migrated test database (stored values/nulls → form state; logged time retained; read-only seam). Database evidence selects stored values, SQL types and null predicates; component simulations do not establish it.
- **Unit (plain Node where RN-free):** `4.7-UNIT-001` decision logic (clear-only-invalid, preserve valid/empty, held-id survival, unset-null, cleared-accepted).
- **Regression:** existing catalog/entry Node+render suites, `packages/ui-native` suites, externalized-strings gate, purity/import boundaries, network ban, token-only styling, wiring gates stay green. Do not weaken 3.x/4.1–4.6 assertions silently; re-pin with an explicit 4.7 reason.
- **Evidence honesty:** `4.7-E2E-001` (native AT traverses the form and hears the re-key announcement; 130% scaling/keyboard focus keep Save reachable — the Save half lands with 4.8), native spoken output, and representative-ARM cold start remain pending/no-claim obligations outside the wrappers; component simulations never establish them. RQ-4.1 untouched.

### Architecture and Technical Context

- FR-23/FR-24 (PRD §361–377) are authoritative; the 2.3 page spec (`design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md`) is the canonical page contract — §Layout Sections (eleven sections; verification order), §Detailed Specification (§2–10 owned here; §1 Cancel semantics + §11 Save are 4.8's), States, Interactions, Handoff contracts (entry ID in; "loads fresh from local store"), Accessibility (SR order with the not-editable date; edit-mode announcements; focus order skips the date), Content & Copy (voice rule 1: NO helper text; rule 3: byte-parity), Structural commitments (edit mode ≠ capture mode; sparse inverted). Spine wins conflicts.
- Pinned stack (unchanged): Expo SDK 57.0.12, React Native 0.86.2, Expo Router 57.0.12, expo-sqlite 57.0.1, Drizzle ORM 0.45.2, React 19.2.3. No upgrade or new runtime dependency is needed.
- Component contracts (verified in-repo): `ChipGroup` `mode="edit"` requires `selectionMode`; adaptive edit additionally requires `adaptiveKey` + `onResetAnnouncement` and implements the clear-only-invalid re-key effect (chip-group.tsx 133–150); `nextSelection` carries held ids through multi-select toggles (91–101); single-select throws on >1 selected value. `BipolarSlider` `mode="edit"` accepts `value: number | null` (hollow unset; [0,1] normalized positions; zero is a value). `VerdictSelector` is copy-free with the capture/filter/display/edit matrix (caller-owned option labels; merged-element composition per the 4.6 wave-1 rule).
- Latest-tech research: skipped deliberately — every API this story needs (the E3 edit-mode component matrix, the read seam, the adapters, the announcement serializer, Expo Router params) is established in-repo under the frozen stack; per the context-resolution hierarchy, local type definitions and workspace artifacts are authoritative.

### Project Structure Notes

- Alignment: the form body in `apps/mobile/app/entry/[id]/edit.tsx` (the seeded AD-13 route shape, outside `(tabs)`); copy in `apps/mobile/src/strings/en.ts`; DS components consumed through public entry points only; token-only styling; no deep cross-package imports; screens never query Drizzle directly.
- Detected variances: 2.3's "starter-8" vs the shipped `FLAVOR_STARTER_10` (shipped lexicon wins — recorded above); the 2.3 §1 ✕-Cancel header and §11 Save bar are 4.8's chrome (this page keeps the 4.6 back-only stub chrome until then); the DS text-field component is spec-only (decision recorded above).

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-4.7] (lines 1008–1031, verbatim ACs) · [Source: same #FR-23 / FR-24 / FR-25] (lines 66/68/70) · [Source: same #NFR-12] (line 144) · [Source: same #UX-DR4/DR6/DR7/DR8] (lines 194–204)
- [Source: _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md#FR-23 / FR-24] (§361–377, incl. the not-editable SR string and the frozen re-key announcement)
- [Source: design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md] (eleven sections; object registry; detailed spec §1–11; states; interactions; accessibility; copy guidelines; structural commitments)
- [Source: design-artifacts/D-Design-System/components/interactive/chip-group.md] · [Source: .../slider.md] · [Source: .../verdict-selector.md] · [Source: .../form/text-field.md] (spec-only) · [Source: .../action-bar.md] (single-action variant = 4.8's)
- [Source: _bmad-output/test-artifacts/test-design-epic-4.md] (4.7 rows §138–141; E4-R06/R07 §53–54; SR matrix §174; regression inputs §231)
- [Source: _bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md#AD-13] (single doorway, entry-ID-only handoffs, routes seeded `entry/[id]/edit`)
- [Source: AGENTS.md#Entry-detail-read-view-contract / #Derived-entry-naming-contract / #Intensity-acceptance-contract / #Mobile-flavor-capture-contract / #User-facing-copy-gate] + [Source: _bmad-output/project-context.md]
- [Source: apps/mobile/app/entry/[id]/edit.tsx] (stub contract being replaced) · [Source: apps/mobile/src/data/entry-read.ts] (seam) · [Source: apps/mobile/src/data/origin-options.ts] · [Source: apps/mobile/src/data/flavor-options.ts] · [Source: apps/mobile/src/log/intensity-state.ts] · [Source: packages/ui-native/src/components/chip-group.tsx] (edit-mode re-key effect)
- Dependency contracts: [Source: _bmad-output/implementation-artifacts/4-6-detail-actions-entry-missing-handling.md] (format exemplar; stub chrome; tombstone discipline; wave-1 merged-element rule) · [Source: .../3-4-adaptive-origin-selection.md] (re-key contract shared with edit mode) · [Source: .../3-8-draft-continuity-discard.md] (silent-restore precedent)
- Loop contracts: [Source: _bmad-output/planning-artifacts/implementation-loop-story.md#Readiness-before-ATDD-or-coding] · [Source: _bmad-output/planning-artifacts/implementation-loop-task.md]

## Dev Agent Record

### Agent Model Used

opencode / synthetic/hf:zai-org/GLM-5.3-Flash (frozen route primary-high, effort null)

### Debug Log References

### Completion Notes List

### File List

## Change Log

- 2026-09-16: Ultimate context engine analysis completed - comprehensive developer guide created. Story context created for the assigned sprint key `4-7-edit-entry-full-editability-type-re-key` (direct assignment, not auto-discovery); Status → ready-for-dev. Scope pinned to FR-23's full editability (ID-only fresh read, stored-truth pre-fill with defensive parse and verbatim unknown/retired ids, inverted sparse rule, read-only logged date, type-aware placeholder, clearing validity, byte-parity + no-helper-text) and FR-24's type re-key (component-owned clear-only-invalid via the E3-shipped adaptive edit effect, frozen announcement through the serializer, slider-hollow preservation) over the 4.6 stub's preserved chrome; save/cancel/failure semantics stay 4.8; share flow stays E6; the parent detail page and all shared packages stay UNMODIFIED. Readiness decisions recorded: derived-name pre-fill for the name field (save mapping = 4.8), no preselection seeding in edit, load never clears, no focus-return re-read, missing/unreadable arm ships the 4.6 QuietError pattern, shared parity cells consumed with four new section-label keys. Required state-transition table recorded (T1–T8, read-then-local-edit; zero persisted effects). Sprint transition `backlog → ready-for-dev` recorded (one line; everything else verbatim).
