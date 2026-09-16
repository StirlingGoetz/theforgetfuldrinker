---
runScope: story-delta
runKey: story-4-7-edit-entry-full-editability-type-re-key
workflowStatus: completed
status: planned-not-executed
sourceHead: 204f03c9d399b9e756b9db91aaa92a1cedd54a1f
storySpec: _bmad-output/implementation-artifacts/4-7-edit-entry-full-editability-type-re-key.md
storySpecSha256: f14d6e24c929efb55d0174879d888dec7c360942a498d62a9cb14577235ef14f
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [accessibility, data-integrity]
acceptanceTestCount: 14
acceptanceInventory: [4.7-C01, 4.7-C02, 4.7-C03, 4.7-C04, 4.7-C05, 4.7-C06, 4.7-C07, 4.7-C08, 4.7-C09, 4.7-U01, 4.7-U02, 4.7-I01, 4.7-G01, 4.7-B01]
---
# Story 4.7 Test Brief — Edit Entry: Full Editability & Type Re-Key

Inputs are the Story 4.7 specification (`Status: ready-for-dev`, `baseline_commit`/frozen pre-scaffold HEAD 600ca4e, REQUIRED state-transition table T1–T8, read-then-local-edit page with zero persisted effects) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1–4.6 briefs and `19f1d06` is still the last commit touching it, so no strategy re-pin occurred. This delta elaborates the epic's pre-planned families `4.7-INT-001`, `4.7-UNIT-001`, `4.7-COMP-001` (epic §138–140), the device family `4.7-E2E-001` (epic §141), risks E4-R06/E4-R07 (epic §53–54), SR-matrix row 4.7 (epic §174), and regression inputs (epic §231) — refined, not duplicated, and never weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.7 owns FR-23's full editability and FR-24's type re-key over the 4.6 stub's preserved chrome: entry-ID-only fresh read with stored-truth pre-fill (verdict pre-selected, derived display name, type/origin/flavors/sliders/notes/price; unknown/retired ids held verbatim; defensive parse), the inverted sparse rule (all sections always present), the read-only logged date with the not-editable SR composition, the type-aware `Untitled {Type}` placeholder until touched, clearing-to-empty validity, byte-identical 2.2↔2.3 copy parity with zero helper text, and the component-owned clear-only-invalid re-key with the frozen announcement through the serializer. It consumes the E3 edit-mode component matrix UNMODIFIED, replaces the stub body, and leaves save/cancel/failure to 4.8 and share to E6.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **4.5/4.6 fence:** the parent `entry/[id].tsx` (4.5 body + 4.6 action chrome) stays UNMODIFIED; the stub's chrome contract is preserved exactly (params-only ID, back-only `DrillInHeader`, title `entryDetailEditLabel`, exit `backActionLabel`, outside `(tabs)`); `edit.render.test.tsx` is re-pinned with an explicit 4.7 reason when the placeholder arms end — the one sanctioned change, never weakened silently.
- **E3 capture fence:** capture's page-local `updateType` cascade (unconditional reset, distillery/expression enumeration, preselection seeding) is NOT imported, forked, or mirrored; edit load never clears or seeds anything — clearing binds to the re-key EVENT only.
- **4.8 fence:** no Save action, no dirty dialog, no failure/retry arms, no touched-only persistence, no activity-timestamp work; the save-side 1.1 fallback is asserted only as out-of-scope. `4.7-E2E-001`'s Save-reachability half lands with 4.8.
- **E6 fence:** `share.tsx` stays UNMODIFIED.
- **RQ-4.1 fence:** no performance claim, harness, or receipt work; Catalog appears only as existing-suite regression input (epic §231, §241–249), never re-planned here.
- **Priority note:** the epic assigns all four 4.7 rows P1 (`4.7-E2E-001` included, epic §141); no P0 upgrade is invented (epic P0 families remain 4.1-INT-001, 4.8-INT-001, E4-JOURNEY-001). P0/P1/P2 = priority, not execution timing.

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I; ≥6 is HIGH and must be mitigated green before story close (story-introduced HIGH/MEDIUM remediation rule). R47-1/R47-2 align with epic E4-R07 (re-key clears/fabricates edits; unset sliders turned into values) and E4-R06 (edit trusts passed facts or fails to re-read; missing rows blank or crash — epic §53–54); R47-4..R47-7 are the story's own independent failure modes.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R47-1: Silent re-key data loss / fabrication — a hand-rolled cascade clears valid origins, seeds preselection, or touches sliders | E4-R07 / DATA | **2×3=6 HIGH** | C05 T4/T5 arms + U01 decision table: clear-only-invalid, valid/empty preserved silently, no `irish→Ireland` seeding, sliders untouched across re-key; the shipped component-owned adaptive effect is consumed, never re-implemented. Mitigated green before close. |
| R47-2: Pre-fill drift — trusting params/derived defaults over the fresh read, dropping unknown/retired ids, treating 0 as unset, or clearing at load | E4-R06 / DATA | **2×3=6 HIGH** | C01 T1 arms over sparse/rich/drift fixtures (name precedence: override → facts-join → empty+placeholder), C06 T8 held-id survival, I01 real-SQLite stored-truth round-trip; load never clears (U01 empty-stays-empty). Mitigated green before close. |
| R47-3: Fabricated data — unset sliders become values, placeholder text becomes a value | E4-R07 / DATA | 2×2=4 | U02 unset-null + cleared-accepted arms; C04 placeholder-is-a-hint census; stored 0 renders set (zero is a value), stored `null` renders hollow. |
| R47-4: Placeholder-after-touch drift — placeholder recomposes after input or shows as a label | BUS / TECH | 2×2=4 | C04 until-touched pin + recompose-on-untouched-re-key arm; census: placeholder never rendered as label/value. |
| R47-5: Copy/vocabulary drift — invented labels, re-added frozen cells, non-parity date/verdict words, helper text anywhere | E4-R10 / TECH | 2×2=4 | C08 byte-parity suite + no-helper-text census + string-table binding (named cells, never literals); G01 additive/consumed pins + copy gate. |
| R47-6: False error / flash — error or form painting before the first read commit; stale deferred result wins | E4-R06 / DATA | 2×2=4 | C07 `firstReadLanded` gate arm (bare chrome pre-commit, monotonic flag, stale `cancelled` read never paints) + T2 post-commit error arms. |
| R47-7: Silent decay — `entryEditPlaceholderBody` left dead-but-imported or stub assertions weakened without reason | TECH | 2×2=4 | G01 recorded remove/tombstone decision with receipts + C09 explicit-4.7-reason re-pins (4.6 tombstone discipline). |

Residual boundaries: native AT traversal of the form and the re-key announcement, 130% scaling/keyboard focus, native spoken output, and representative-ARM cold start stay pending/no-claim until measured on named targets (`4.7-B01` / epic `4.7-E2E-001`); evidence honesty follows E4-R09 (`PRECONDITION-MISSING`, never synthetic substitution).

## Test levels and seams (epic two-layer design)

- **L2 — Jest/RNTL render (primary executable surface):** the real `/entry/[id]/edit` route with the mocked `readEntryRow` seam (resolvable sparse/rich/drift/deferred/not-found/unreadable/rejecting) and expo-router param doubles, via `scripts/dev/test-unit.sh --render --filter=mobile`. Proves the form inventory/order/values, T1–T8 transitions, copy parity, censuses, merged elements, and announcements through the serializer — not SQLite persistence, native AT, or spoken output.
- **L3 — real SQLite integration:** extends the shipped `4.5-INT-001` harness (`apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts`) via `scripts/dev/test-unit.sh --filter=mobile`. Database evidence selects stored values, SQL types, and null predicates; it never asserts presentation — component simulations do not establish stored-truth pre-fill.
- **L1 — plain-Node unit:** the `4.7-UNIT-001` decision logic (RN-free: re-key table, unset-null, cleared-accepted, held-id survival) in the same Node lane; where the DEV extracts a new pure mapping module, the 3.8 `draft-payload.ts` scaffold precedent applies (scaffold is replaced, never extended into production).
- **Static/CI:** `check-externalized-strings.sh` + purity/import-boundary/token-only/network gates + the zero-diff census over `packages/ui-native`, the parent page, seams, and schema.
- **L4 — instrumented device (pending):** epic `4.7-E2E-001` on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`). Referenced, not rerun, by this brief; absent prerequisites are `PRECONDITION-MISSING`, never green.

## State-transition table judgment

**Required and present — story T1–T8 (read-then-local-edit; every row: zero persisted effects).** The table in the story spec is binding; every row maps to a planned arm: T1→C01+I01 (found pre-fill, silent restore), T2→C07+I01 (missing/unreadable → gated QuietError), T3→C05 idempotent arm, T4→C05 valid/empty arms (+C04 untouched-placeholder recompose), T5→C05 visible-clear + frozen announcement exactly once, T6→C06 field-independence arms, T7→C09 stub-exit/unmount discard (zero-write census), T8→C06+U02 held-id survival.

**Cross-mount/lifetime judgment (recorded explicitly):** this story touches NO boot-scoped singleton — page-local form state only, no `DraftRuntime`/write-queue/store-write surface in any new way, no focus-return re-read (uncommitted edits outrank freshness; FR-28 owns durability). Zero T-rows carry persisted effects, so the same-runtime-persistence-arm rule is satisfied by recorded non-applicability; the only lifetime arm is T7's discard-on-exit (C09). No persistence arm is scaffolded, and none is owed.

## Acceptance criteria to planned tests

Verbatim from the story file (epics §Story 4.7, lines 1018–1031): the three ACs (full editability + pre-fill FR-23; copy parity/no helper text UX-DR6; type re-key FR-24) are quoted in the story spec and mapped below by clause.

Frozen-copy inventory (additive keys; everything else consumed; byte-exact wording is binding; exact NEW key names are the DEV step's to finalize):

| Frozen string | Fate | Planned proof |
|---|---|---|
| "Verdict" / "Name" / "Type" / "Origin" (section labels) | NEW additive keys — one per control (A11Y-3.2-01) | G01 additive cells; C01/C08 byte-exact from the string table |
| "What I tasted" / "How intense" / "My notes" / "Details" | EXIST `entryDetail{Tasted,Intensity,Notes,Details}Label` — CONSUME | C08 parity by construction + G01 consumed-never-re-added |
| "Price paid" | EXIST `entryDetailPricePaidLabel` — CONSUME | C08 parity + G01 |
| "Logged 30 Jul 2026" (visible date) | EXIST `entryDetailLoggedTemplate` composition — CONSUME | C03 byte-identical UTC day+short month+full year + C08 parity |
| "Logged 30 July 2026, not editable" (SR) | NEW additive key(s) — full-month `{date}` template composing the PRD string exactly | C03 composition-exact assertion against the PRD string for 30 July 2026 + G01 |
| "Untitled {Type}" (name placeholder) | EXIST `entryNameFallback` — CONSUME; `{type}` = CURRENT type label until touched | C04 type-aware arms + C08 |
| "Origin options changed. Previous origin cleared." | EXIST `logOriginRekeyAnnouncement` — CONSUME through `onResetAnnouncement`, never re-add | C05 exactly-once via serializer + G01 |
| Verdict words + 👎😐👍⭐ | Domain vocabulary + locked NFR-8 icons — consumed, never re-declared | C01 pre-selected arm + C09 merged elements |
| Verdict edit-mode option SR labels | NEW additive keys — one per option (DEV-final, voice-ruled) | C09 merged-element names + G01 additive |
| Slider endpoints + plain-language templates | EXIST `logIntensity*` cells — CONSUME, never re-add | C06 hollow/set arms + G01 |
| "(+ more)" + contextual SR name + expansion announcement | EXIST `logFlavorsMore*` cells — CONSUME | C06 expansion arm (false→true commit only) + G01 |
| Type option labels + "Other (+)" | EXIST `logType*` cells — CONSUME (no new type copy) | C01 type arms (expanded-family opens silently) + G01 |
| `entryEditPlaceholderBody` | Production consumer ENDS with this story's verified stub-body replacement — remove or tombstone in the same verified change (never silently dead) | G01 end-of-life decision + receipts; C09 re-pin with explicit 4.7 reason |
| `errorEntryNotFound` / `errorEntryNotFoundAction` | EXIST — CONSUME (missing/unreadable arm); codes never render | C07 byte-exact message+Back + codes-never-render pin |
| Helper text | NONE — negative constraint: zero new explanatory copy; notes has NO placeholder | C08 page-wide census + copy gate |

| AC clause | Planned tests | Level | Epic family anchor | Coverage intent |
|---|---|---|---|---|
| AC1a — ID-only entry, fresh load, never trusts passed-in values | C01, I01 | L2+L3 | 4.7-INT-001 + 4.7-COMP-001 | Params-only re-pin; seam-fresh stored truth → form state; stale passed values can never win. |
| AC1b — every field pre-filled + editable per FR-23 | C01, C09, I01 | L2+L3 | 4.7-COMP-001 (+4.7-INT-001) | Sparse/rich/drift fixtures; verdict pre-selected; name precedence; flavors/sliders/notes/price round-trip. |
| AC1c — all sections always present (sparse inverted) | C02 | L2 | 4.7-COMP-001 | Empty fields render as empty editable controls under their labels — never absent furniture. |
| AC1d — logged date read-only; SR not-editable composition | C03 | L2 | 4.7-COMP-001 | Visible byte-identical template + single non-interactive merged element; focus order skips the date. |
| AC1e — clearing any field to empty valid (1.1 fallback on save) | C04, U02 | L2+L1 | 4.7-COMP-001 + 4.7-UNIT-001 | Empty accepted in every control; the save-side fallback application asserted only as out-of-scope. |
| AC2 — byte-identical copy; NO helper text anywhere | C08, G01 | L2+static | 4.7-COMP-001 | Edit-rendered cells === detail cells for the same entry; page-wide helper-text census; named-cell binding. |
| AC3a — origin option set re-keys on type change | U01, C05 | L1+L2 | 4.7-UNIT-001 + 4.7-COMP-001 | Artifact-derived corpus per type, never re-typed literals. |
| AC3b — invalid origin cleared VISIBLY + frozen announcement exactly once | C05, U01 | L2+L1 | 4.7-COMP-001 (+4.7-UNIT-001) | Selection lifts in the same transition; serializer single-fire; no utterance on valid/empty/idempotent re-keys. |
| AC3c — previously unset sliders stay hollow until touched | U02, C06 | L1+L2 | 4.7-UNIT-001 + 4.7-COMP-001 | Re-key never touches intensity; stored `null` hollow, stored `0` set. |

Coverage is 3/3 ACs (9 sub-clauses) + the full frozen-copy table + the T1–T8 table, with all four epic families anchored (three elaborated, `4.7-E2E-001` referenced-not-rerun) and zero duplicate IDs invented.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.7-C01 | P1 / L2 | T1 pre-fill arms (sparse + rich + drift fixtures): params-only ID; one fresh seam read with `cancelled` suppression; every field pre-filled from stored truth exactly — verdict current pre-selected, name = derived display name (override → facts-join → empty+placeholder), type chip selected (unknown nonblank type = no chip, value held verbatim; expanded-family type opens Other (+) silently), origin/flavors/sliders/notes/price round-trip; unknown/retired flavor+origin ids held verbatim in stored order (render no chip, never choices); restore is SILENT (no utterance); all sections present in 2.3 verification order. |
| 4.7-C02 | P1 / L2 | Inverted-sparse arm: with every optional field empty, all eleven sections render as empty editable controls under their `SectionLabel`s — never absent; no empty-state furniture, no spinner/toast anywhere. |
| 4.7-C03 | P1 / L2 | Logged-date read-only: visible `entryDetailLoggedTemplate` composition byte-identical to detail (UTC); the SR exposure is the single non-interactive merged element whose name composes "Logged 30 July 2026, not editable" exactly for a 2026-07-30 `logged_at`; no press/adjustable semantics; keyboard focus order skips the date. |
| 4.7-C04 | P1 / L2 | Name placeholder until touched + clearing validity: placeholder = `entryNameFallback` with the CURRENT type label while untouched; recomposes on an untouched re-key (T4); freezes after first input — the executed arm (4.7 wave-1) asserts the hint ABSENT after input AND absent across a type-chip interaction after input (selected-chip re-tap AND a real re-key) with the entered value unchanged, so a dropped until-touched (`nameTouched`) gate fails the arm; placeholder never rendered as label/value; clearing any field to empty is accepted everywhere. |
| 4.7-C05 | P1 / L2 | Re-key component matrix: T3 re-tap = no-op (option set unchanged, nothing cleared, no utterance); T4 valid re-key preserves the selection silently (new chips in artifact order, selected chip stays filled) and empty stays empty (no seeding); T5 invalid re-key (incl. held retired/unknown id) lifts the selection in the same transition — never silently — and fires `logOriginRekeyAnnouncement` EXACTLY once through the page announcement serializer (no double-fire on render re-entry). |
| 4.7-C06 | P1 / L2 | Field independence + hollow preservation: T6 interactions (flavor taps/expansion with `(+ more)` copy + expansion announcement on false→true commit only; slider touch commits from hollow or set; notes/price edits; verdict tap) mutate only the touched field; re-key never touches sliders (set stay, unset stay hollow); T8 held unknown/retired ids survive toggles verbatim, never render as chips, never become choices. |
| 4.7-C07 | P1 / L2 | T2 error arms + no-false-error gate: missing (seam `null`) and unreadable (blank type / verdict outside vocabulary / unparseable `logged_at`) reads render the full-page `QuietError` (`errorEntryNotFound` + `errorEntryNotFoundAction` → `router.back()`) as the ONLY content post-commit; `ERR_ENTRY_NOT_FOUND` never rendered; before the first commit the page is bare drill-in chrome only (monotonic `firstReadLanded` gate; stale `cancelled` read never paints). |
| 4.7-C08 | P1 / L2 | Copy parity + negative censuses: edit-rendered labels/verdict words/date === detail cells for the same entry (byte-identical); page-wide no-helper-text census (zero explanatory copy; notes has NO placeholder); save/cancel-absence census (no Save, no dirty dialog, no spinner/toast); codes-never-render; exactly the form controls + back chrome exist. |
| 4.7-C09 | P1 / L2 | Re-pins + merged elements + T7 discard: stub suite re-pinned with explicit 4.7 reason (params-only, back-only chrome, no-tab-chrome); verdict edit-mode options are ONE merged accessibility element per option (host accessible with caller-owned SR label; children `accessible={false}`); serializer single-fire pin; T7 back-exit/unmount discards page state with a zero-write census (no draft, no store write, no resurrection). |
| 4.7-U01 | P1 / L1 | `4.7-UNIT-001` re-key decision table over the artifact-derived origin corpus: clear-only-invalid; preserve valid; empty stays empty (no preselection seeding); held retired/unknown origin id counts as invalid under the new key (cleared); never throws on degenerate input. |
| 4.7-U02 | P1 / L1 | `4.7-UNIT-001` pre-fill/clearing decisions: unset-sliders-null (`null` → hollow/unanswered state, `0` → set value); cleared-fields-accepted; held flavor/origin id survival through toggles (full array carried); malformed optionals (non-array flavor_tags, non-numeric sliders, null notes/price) resolve to absent — never crash, never fabricate. |
| 4.7-I01 | P1 / L3 | `4.7-INT-001` real migrated `node:sqlite` extension of the `4.5-INT-001` harness: stored values/nulls round-trip into form state exactly for sparse/rich/unknown-id/malformed-optional rows; logged time retained; the read stays read-only (no INSERT/UPDATE/DELETE); selected SQL shapes/types/null predicates prove T1/T2's database side. Never asserts presentation. |
| 4.7-G01 | P1 / CI+static | Frozen-copy table: 4 section-label + date-SR-composition + 4 verdict-option cells added additively (one key per control — A11Y-3.2-01); every `entryDetail*`/`log*`/`entryNameFallback`/`errorEntryNotFound*` cell consumed, never re-added; `entryEditPlaceholderBody` end-of-life resolved with receipts; copy gate + purity/import/token/offline/network gates green; zero diffs in `packages/ui-native`, `entry/[id].tsx`, `share.tsx`, seams, schema; Epic-3 + 4.1–4.6 suites green. |
| 4.7-B01 | P1 / L4-pending | Epic `4.7-E2E-001`: native AT traverses the form and hears the re-key announcement; 130% scaling/keyboard focus (the Save-reachability half lands with 4.8). Native spoken output and representative-ARM cold start stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS. |

## Screen-reader exposure and announcement matrix (Story 4.7 — E3-A6 freeze)

Elaborates the epic's row-4.7 matrix (epic §174) for THIS story's portion before the first RED. Where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| Reading order | Back exit (the 4.7 slot for 2.3's Cancel — the ✕/Cancel chrome itself is 4.8's) → verdict → name → type → Origin → `Logged 30 July 2026, not editable` → flavors → plain-language sliders → notes → price. The Save tail is 4.8's. | Fresh values on open; no toast. | Reordering sections, invented announcements, Save/Cancel chrome arriving early. |
| Verdict | Four equal options, current pre-selected; each option is ONE merged element with its own key (A11Y-3.2-01): caller-owned edit-mode SR label = accessible name; icon/word children `accessible={false}`, never separately traversable. | Selection exposed by control state; no utterance specified, none fabricated. | Icon-only name, one shared label for four controls, re-declared vocabulary. |
| Name / notes / price | Persistent visible label (placeholder is a hint, never the label); notes multiline with NO placeholder; price labeled "Price paid". | Per-field edit announcements ride the field semantics; nothing invented. | Placeholder-as-label, placeholder-as-value, helper text. |
| Type / Origin | Single-select chips + Other (+); adaptive origin re-key with the component-owned clear-only-invalid effect; the re-key utterance is the frozen `logOriginRekeyAnnouncement` EXACTLY once per clearing transition via the serializer. | Valid/empty re-keys are silent; the cleared selection lifts in view in the same frame. | Silent clear, double-fire on render re-entry, seeding announcements, capture-cascade semantics. |
| Logged date | Single non-interactive merged element: visible byte-identical template; SR = the not-editable full-month composition. | Never changes on the page. | Editable date, percentages of time, invented date utterance. |
| Flavors / sliders | Multi-select chips with `(+ more)` + contextual SR name + expansion announcement on false→true commit only; sliders adjustable in edit mode with plain-language position (endpoint/templates consumed). | Held unknown/retired ids stay in state verbatim, never exposed as choices. | Fabricated slider value, chips for held ids, percentages, "adjustable" on read surfaces. |
| Error state (T2) | Message first, then Back (4.6 pattern): frozen `errorEntryNotFound` + `errorEntryNotFoundAction`. | Gated by `firstReadLanded`; no pre-commit exposure. | Raw code `ERR_ENTRY_NOT_FOUND`, blank page, false error, dead-end without Back. |

Evidence boundary: RNTL role/value/order/announcer census now (C01–C09); native AT traversal/keyboard/130% scaling and native spoken output are the pending L4 obligations (B01, epic `4.7-E2E-001`) and are never satisfied by component output.

## Specialist obligations (activate at later review)

- `accessibility` (activated): freeze and review the SR delta above — merged verdict edit-mode elements with one key per option (4.6 wave-1 lesson applied in the same pass), the single not-editable date element with focus-skip, the serializer single-fire re-key utterance, no-fabricated-announcement pins, placeholder-is-a-hint, and the native pending/no-claim line.
- `data-integrity` (activated): stored-truth pre-fill is proven via real SQLite (`4.7-I01`) — DB evidence selects stored values, SQL types, and null predicates; component simulations never establish it; the read-only seam guard and held-id verbatim survival (round-trip-safe for 4.8's touched-only save) are pinned in the same pass.
- Not activated, with reasons recorded: `shared-api` (components consumed UNMODIFIED — the guardrail is G01's zero-diff census; the one sanctioned text-field extraction, if taken, is judged by the DS spec + G01), `migration-data` (zero schema/migration/dependency changes), `infrastructure` (wrapper lanes and `PRECONDITION-MISSING` honesty are unchanged contracts this brief only honors), `security-privacy` / `external-integration` (no network, telemetry, or share-intent surface).

## Explicit exclusions

- **Later stories:** save/cancel/failure semantics (4.8 — FR-25 touched-only persistence, FR-26 dirty confirm, FR-27 write-failure/missing-on-load arms, FR-28 interruption safety), the share flow (E6).
- **Boundaries:** any Catalog/detail-page change, any `packages/ui-native` diff (barring the sanctioned text-field decision), seam/projection/schema changes, draft persistence/`DraftRuntime` use, network/analytics/toasts, performance claims (`RQ-4.1` untouched), any modification to the Epic 4 strategy, its run key, or its progress checkpoint.
- **Regression inputs only:** Catalog and Epic-3 suites appear solely as existing-suite regression inputs (epic §231), never re-planned or re-scoped here.
- **Pending/no-claim obligations:** `4.7-E2E-001`/B01 (native AT form traversal + re-key announcement; 130% scaling/keyboard focus), native spoken output, representative-ARM cold start. Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create scaffolds before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-4-7-edit-entry-full-editability-type-re-key.md` (checklist + executed RED receipt); extension of `apps/mobile/app/entry/[id]/edit.render.test.tsx` (new "Story 4.7 edit entry: full editability & type re-key" describe hosting C01–C09); extension of `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` (I01 pre-fill round-trip arms); NEW `4.7-UNIT-001` plain-Node suite (target file named by the DEV step; scaffold-stub precedent: 3.8 `draft-payload.ts` — replaced, never extended).

**Interleave-contract RED inventory** (story Task 1, in its order; behavioral REDs must exist and FAIL before implementation — import/compile/skip/zero-work failures are not accepted; ★ = the epics §1016 interleave contract's REQUIRED trio):

| # | Group | Planned ids | Wrapper | Executable-fail expectation |
|---|---|---|---|---|
| R1★ | ID-only fresh read + full pre-fill (every field, all sections present; incl. type-aware placeholder + clearing-to-empty arms) | C01, C04, I01 | `--render --filter=mobile` (C01/C04); `--filter=mobile` (I01) | No form exists — the page renders `entryEditPlaceholderBody` only, so every pre-fill/name-precedence/placeholder/clearing assertion fails. |
| R2★ | Inverted-sparse (empty = empty editable control, never absent) | C02 | `--render --filter=mobile` | No sections/controls render — the all-sections-present census fails. |
| R3 | Logged-date read-only (visible byte-identical + not-editable SR merged element) | C03 | `--render --filter=mobile` | No date surface exists — the composition and non-interactive merged-element assertions fail. |
| R4★ | Re-key matrix (valid preserved / invalid cleared visibly + frozen announcement / empty stays empty / held unknown ids survive) | C05, U01 | `--render --filter=mobile` (C05); `--filter=mobile` (U01, against the scaffolded decision seam) | No origin chip surface is mounted, so the adaptive effect never fires and no announcement routes; U01 arms fail against the scaffold stub. |
| R5 | Slider-hollow preservation across re-key | C06, U02 | `--render --filter=mobile`; `--filter=mobile` | No slider rows exist — hollow/set and untouched-across-re-key assertions fail. |
| R6 | Copy parity (byte-identical vs detail) | C08 | `--render --filter=mobile` | No edit-side labels exist to compare — the parity assertion fails; the NEW string cells do not exist at scaffold time (see timing). |
| R7 | No-helper-text census | C08 | `--render --filter=mobile` | Protective: the no-helper-text half is vacuously green pre-implementation and is recorded as a guard (load-bearing as the form lands); the expected-control census half is RED with R1/R2. |
| R8 | T2 error arms (missing/unreadable → gated full-page QuietError) | C07, I01 | `--render --filter=mobile`; `--filter=mobile` (DB shapes) | Placeholder body paints instead of the error surface, and pre-commit paint is the exact false state the `firstReadLanded` gate fences. |

**Protective guards created in the same pass — may be green at scaffold time, recorded as guards, never faked into REDs:** R7's no-helper-text half, the held-id/no-choice negative halves of C06/U02, I01's read-only census (shipped 4.5 behavior), G01's consumed-key/gate halves, and B01 pending.

**Timing decisions recorded in the checklist receipt (never manufactured into REDs):** the nine NEW string cells (4 section labels, date SR composition, 4 verdict option labels) do not exist at scaffold time, so C03/C08/C09's byte-exact-from-string-table halves execute in the DEV step alongside Task 2 exactly as 4.5/4.6 handled additive cells; the pre-implementation RED gate for copy is the behavioral absence (R6). G01's `entryEditPlaceholderBody` end-of-life is proven in the DEV step's verified change, never staged as a pre-implementation RED.

Recommended order: R2 (C02) → R1 (C01/C04) → R4 (C05/U01) → R8 (C07) → R3 (C03) → R5 (C06/U02) → R6 (C08) → I01 remaining arms → C09 re-pins → G01 with DEV Tasks 2–4. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED. Independent oracles: the story spec's frozen-copy inventory, AC map, and T1–T8 table; the 2.3 edit-entry spec (§2–10, states, interactions, accessibility, copy rules); the DS `chip-group`/`slider`/`verdict-selector`/`text-field` specs; the PRD FR-23/FR-24 strings; and the epic SR matrix — never solely production helpers.

## Execution and quality gates

Run L2/L3/L1/static cases in PR validation through exactly the spec Task 5 lanes — `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke` — requiring positive task/suite/test counters and escalating once with `VERBOSE=1` on the same wrapper when the capped digest lacks the root cause. No browser matrix, device arms, native AT traversal, or representative-ARM work belongs to this story; 4.8 save/cancel/failure behavior and E6 share behavior stay out; B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 3/3 ACs + the full frozen-copy table mapped with planned evidence; every T1–T8 row covered; R47-1 and R47-2 mitigated green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.7-E2E-001`, native AT, native spoken output, and representative-ARM evidence named pending/no-claim; no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~6–10 hours total (L2 ~3–5, L3+L1 ~2–3, gates/re-pins ~1–2), roughly 1–2 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | sha-pinned `f14d6e24…`; 3 ACs + frozen-copy inventory + T1–T8 |
| Epic strategy available and unmodified | pass | sha-pinned `23fd4181…`; byte-identical to the 4.1–4.6 briefs' binding; last touched `19f1d06` |
| Requirements testable and unambiguous | pass | AC clause map 1a–1e/2/3a–3c; ambiguities resolved by the story's recorded decisions (name pre-fill, missing-arm scope) |
| Existing test coverage analyzed | pass | `4.5-INT-001` harness, C05 stub suite, E3 edit-mode component suites, Epic-3 regression lanes |
| Knowledge-base fragments loaded | n/a | story-delta adapter: bounded inputs = epic strategy + story spec only; the epic's frozen risk/level/priority scales are applied |
| NFR criteria planning | n/a | no NFR thresholds in scope; pending/no-claim obligations recorded; no numeric gate invented |
| Genuine risks identified, categorized, P/I scored, scores computed | pass | R47-1..R47-7; DATA/TECH/BUS; P,I ∈ 1–3; score = P×I |
| High-priority risks (≥6) flagged with mitigation, owner, story-gate timeline | pass | R47-1, R47-2 flagged HIGH; DEV+TEA / 4.7 review; mitigated-green-before-close rule cited |
| Residual risk documented | pass | native AT/scaling/spoken-output/ARM pending/no-claim; `PRECONDITION-MISSING` honesty |
| ACs → atomic scenarios with levels, priorities, no duplicate coverage | pass | 14 planned tests; L1/L2/L3/static split; P1 per epic, no P0 invented; presentation vs decision vs persistence separated |
| Data prerequisites and tooling documented | pass | migrated test DB + stored-truth fixtures; project wrapper lanes only |
| Execution order defined | pass | RED order + PR-lane wrapper list (spec Task 5) |
| Deliverables complete at the correct location | pass | this file; risk matrix + coverage matrix + execution order + interval effort estimate + exit gates |
| Output validation (unique IDs, valid P/I, correct scores, HIGH marked, realistic counts) | pass | 4.7-{C01..C09,U01,U02,I01,G01,B01}; no duplicate coverage |
| Epic strategy / run key / progress checkpoint untouched | pass | adapter rule honored; hash verified this run; story-scoped `run_key` used |
| No discovery phase, status-file writes, or human checkpoints | n/a | waived by the STORY-DELTA adapter contract |
| Evidence honesty (pending/no-claim kept; no NFR verdicts) | pass | B01 + exclusions; this brief makes no PASS/CONCERNS/FAIL claim |

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the stub-route contract amendment (edit.tsx ceasing to be a placeholder stub) is a root-DOX obligation of the story implementation (spec Task 5), not of this planning artifact. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
