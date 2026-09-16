---
runScope: story-delta
runKey: story-4-6-detail-actions-entry-missing-handling
workflowStatus: completed
status: planned-not-executed
sourceHead: b6997c9abce6af69ebe58651e73a8aaebe7b5f38
storySpec: _bmad-output/implementation-artifacts/4-6-detail-actions-entry-missing-handling.md
storySpecSha256: f32892a87df398258c83239d4ad8e5646d462336dd7aa7cb31d35b3109065105
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [accessibility]
acceptanceTestCount: 11
acceptanceInventory: [4.6-C01, 4.6-C02, 4.6-C03, 4.6-C04, 4.6-C05, 4.6-C06, 4.6-C07, 4.6-C08, 4.6-I01, 4.6-G01, 4.6-B01]
---
# Story 4.6 Test Brief — Detail Actions & Entry-Missing Handling

Inputs are the Story 4.6 specification (`Status: ready-for-dev`, `baseline_commit`/frozen pre-scaffold HEAD 236ce9e, REQUIRED state-transition table T1–T10, read-only page) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1–4.5 briefs and `19f1d06` is still the last commit touching it, so no strategy re-pin occurred. This delta elaborates the epic's pre-planned families `4.6-COMP-001` and `4.6-COMP-002` (epic §136–137), the pending device family `4.6-E2E-001` (epic §157), risk E4-R06 (epic §53), and SR-matrix row 4.6 (epic §173) — refined, not duplicated, and never weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.6 owns FR-21's exact action inventory and FR-22's entry-missing/corrupt handling over the shipped 2.4 doorway and 4.5 found-row body: the pinned contextual action bar with exactly "↑ Share" / "✎ Edit" (frozen labels, calm styling, equal width — `ActionBar` consumed UNMODIFIED), entry-ID-only handoffs to the `/edit` and `/share` placeholder stubs (4.7 / E6 own their bodies), notes long-press OS-native copy via `selectable` (never a custom menu), the verified `firstReadLanded` gate replacing the pre-commit placeholder paint, and the full-page Quiet Error `ERR_ENTRY_NOT_FOUND` — frozen "This entry can't be found." + Back (consume `errorEntryNotFound`/`errorEntryNotFoundAction`, never re-add; the code never renders). It leaves the doorway, seam, header chrome, found-row body, Catalog, projection, schema, and `packages/ui-native` untouched.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **2.4 charter fence:** the doorway, `readEntryRow` seam, `DrillInHeader` chrome, and the `useFocusEffect` mount/param/focus-return lifecycle with `cancelled` stale suppression stay byte-compatible. The 2.4 S7-seam/S7-doorway assertions are re-pinned with an explicit 4.6 reason, never weakened silently.
- **4.5 fence:** the found-row body sections and every 4.5 placeholder-arm assertion (render lines ~545/593) are explicitly re-pinned with a 4.6 reason when the placeholder arm is replaced — the one sanctioned change; the 4.5 SR reading order is retained and only gains the Share → Edit interactive tail this story owns.
- **4.7–4.8 / E6 fence:** the edit page body, edit pre-fill/form/save, adjustable sliders, and the share flow itself are out entirely; the stubs prove arrival + params-only consumption, never destination behavior.
- **RQ-4.1 fence:** Catalog performance qualification stays the open pre-release blocker; this brief makes no performance claim and touches no harness/receipt machinery.
- **Priority note:** the epic assigns `4.6-COMP-001`/`4.6-COMP-002` P1 and `4.6-E2E-001` P2; no P0 upgrade is invented here (epic P0 families remain 4.1-INT-001, 4.8-INT-001, E4-JOURNEY-001).

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I; ≥6 is HIGH and must be mitigated green before story close (story-introduced HIGH/MEDIUM remediation rule). R46-1..R46-3 align the story's failure modes with epic risk E4-R06 (Detail trusts passed facts or fails to re-read; missing rows blank or crash — epic §53); R46-4..R46-6 align the copy/menu/decay modes with E4-R10.

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R46-1: False error pre-commit — the uninitialized state paints the full-page Quiet Error (+ Back pressable) on every open before the first read lands, or any false body/error flashes around commits | E4-R06 / DATA | **2×3=6 HIGH** | C03 REQUIRED no-false-error arm (T10 `firstReadLanded` gate: bare chrome only pre-first-commit, flag monotonic, never resets); C02 pins the error strictly post-commit; C04 fences flash around transitions. Mitigated green before close. |
| R46-2: Flash/stale regressions — found↔error transitions repaint stale rows beside the error, or a deferred stale result wins the repaint | E4-R06 / DATA | 2×2=4 | C04 T5/T6 arms (stale rows dropped, never shown beside the error; reappearing entry restores the body) + C08 stale-suppression re-pins (deferred result loses). |
| R46-3: Handoff drift — actions push unencoded/unparameterized paths, or the stubs read anything but route params | E4-R06 / DATA | 2×2=4 | C05 encoded-ID push arms (`/entry/{encodeURIComponent(id)}/share\|edit`) + params-only stub consumption; AD-13 ID-only crossing. |
| R46-4: Copy/vocabulary drift — invented action labels/icons/glyphs, re-added error cells, stub copy invented, or `ERR_ENTRY_NOT_FOUND` rendered | E4-R10 / TECH | 2×2=4 | G01 additive byte-exact cells + consumed-never-re-added pins + copy gate; C01/C02 string-table byte-exact assertions; codes-never-render pin. |
| R46-5: Long-press menu drift — a custom menu or `onLongPress` handler replacing OS-native copy, or read objects turning interactive | E4-R10 / TECH | 2×2=4 | C07 `selectable` seam + C06 negative census (zero custom long-press handlers, zero `Linking`, chips/sliders stay non-interactive read mode). |
| R46-6: Silent placeholder decay — `entryDetailPlaceholderBody` left dead-but-imported or 4.5 placeholder assertions weakened without reason | E4-R10 / TECH | 2×2=4 | G01 recorded remove/tombstone decision with receipts in the same verified change + C08 explicit-4.6-reason re-pins. |

Residual boundaries: native navigation/Back state preservation, the native OS notes-copy sheet, native AT traversal, and representative-ARM cold-start stay pending/no-claim until measured on named targets (`4.6-B01` / epic `4.6-E2E-001`); evidence honesty follows E4-R09 (`PRECONDITION-MISSING`, never synthetic substitution).

## Test levels and seams

- **L2 — Jest/RNTL component (primary executable surface):** the real `entry/[id]` route with the mocked `readEntryRow` seam (resolvable/deferred/not-found/unreadable/rejecting) and expo-router param + focus-effect doubles; the two NEW stub routes (`apps/mobile/app/entry/[id]/edit.tsx`, `share.tsx`, `settings.render.test.tsx` precedent) with their own suites. Proves the action inventory, frozen copy, handoffs, notes `selectable` seam, read-only restraints, the gated error arms, and all T1–T10 transitions — not SQLite persistence, native navigation, or the OS copy sheet.
- **L3 — real SQLite integration:** extends the shipped `4.5-INT-001` harness (`apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts`) with the missing-id and unreadable-row arms over the migrated database; the read stays read-only. DB evidence selects seam/projection data shapes and null predicates; it never asserts presentation — the error-surface mapping is L2's.
- **Node unit — judged NOT needed:** 4.6 adds no new pure module (projection, seam, and DS components are consumed unchanged); the frozen-copy and census proofs are render/static. No L1 case is invented; existing projection/seam Node suites stay green as regression.
- **L4 — instrumented device (pending):** the epic's `4.6-E2E-001` (P2) on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`): doorway reuse from parents, Back preserves FR-16 parent state, native OS notes copy. Absent prerequisites are `PRECONDITION-MISSING`, never green.

## State-transition table judgment

**Required and present — story T1–T10 (read-only page; every row: no persisted effects).** The table in the story spec is binding; every row maps to a planned arm: T1→C01, T2/T3→C02 (not-found + unreadable), T4→C08, T5/T6→C04 (found↔error on focus-return), T7/T8→C05 (encoded-ID handoffs), T9→C01/C08 re-pinned back chrome with the native Back/parent-state arm B01-pending, T10→C03 (REQUIRED no-false-error arm).

**Cross-mount/lifetime judgment (recorded explicitly):** this story touches NO boot-scoped singleton — it is a read-only page over the stable `readEntryRow` seam, consumes no `StoreRuntime`/`DraftRuntime`/write-queue surface in any new way, and introduces no session/boot-scoped state (`firstReadLanded` is page-local presentation state, 4.4 precedent). Zero T-rows carry persisted effects. The same-runtime-persistence-arm rule is therefore satisfied by evidence of non-applicability: there is no durability/persistence behavior to trial, and no cross-mount singleton lifetime is created or altered. No persistence arm is scaffolded, and none is owed.

## Acceptance criteria to planned tests

Verbatim from the story file (epics §Story 4.6):

1. **Action inventory (FR-21; UX-DR7).** **Given** an open Entry Detail **When** the action bar is inspected and used **Then** it offers exactly Back (query state preserved per FR-16), Edit (entry loaded), and Share (entry-ID handoff to the share flow — destination placeholder until E6) — the action bar shows exactly "Share" and "Edit" (frozen labels, calm styling, equal width) — long-press on notes invokes the OS-native copy, chips/sliders are non-interactive read mode (no press state, no drag handler), and returning from Edit re-reads and re-renders.
2. **Negative inventory (FR-21).** No delete, inline editing, related-entries rail, external deep links, or other long-press menus exist (negative-inventory test).
3. **Entry-missing handling (FR-22; UX-DR8).** **Given** an entry ID that is missing or corrupt **When** Entry Detail opens **Then** `ERR_ENTRY_NOT_FOUND` renders as the full-page Quiet Error "This entry can't be found." (frozen) + Back — never a blank page, never a crash.

Frozen-copy inventory (additive keys; everything else consumed; byte-exact wording is binding; exact NEW key names are the DEV step's to finalize):

| Frozen string | Fate | Planned proof |
|---|---|---|
| "Share" / "Edit" (action bar labels) | NEW additive keys — one per control (A11Y-3.2-01) | C01 byte-exact from the string table; stub titles reuse the same cell (one concept, one key — settings precedent) |
| "↑" / "✎" (2.2 spec §7 action icons) | NEW additive glyph keys (`catalogSearchGlyph` precedent) | C01 rendered glyphs at the ActionBar seam |
| Edit/Share stub placeholder bodies | NEW additive keys (voice-ruled DEV-final one-liners, `settingsPlaceholderBody` precedent) | C05 stub body pins from the string table |
| "This entry can't be found." / "Back" | EXIST `errorEntryNotFound` / `errorEntryNotFoundAction` — consume, never re-add | C02 byte-exact message + Back action |
| "Back" (drill-in chrome exit label) | EXIST `backActionLabel` — consume | C01/C05 chrome pins |
| `entryDetailPlaceholderBody` | Production consumer ENDS with the verified placeholder-arm replacement; key removed or tombstoned in that same verified change, decision + receipts recorded (never silently dead) | G01 end-of-life proof + C08 explicit re-pins |

| AC clause | Planned tests | Epic family anchor | Coverage intent |
|---|---|---|---|
| AC1a — exactly Back + Edit (entry loaded) + Share (entry-ID handoff, placeholder destination) | C01, C05, B01-pending | 4.6-COMP-001 | Action-bar inventory arms; encoded-ID handoffs + params-only stubs; native parent/doorway reuse pending/no-claim. |
| AC1b — "Share"/"Edit" frozen labels, calm styling, equal width | C01, G01 | 4.6-COMP-001 | Byte-exact labels; `ActionBar` consumed UNMODIFIED (equal-width calm 1–3-action bar, icon-with-label rule, `action-bar-action-{key}` testIDs — spec Object IDs `entry-detail-share`/`entry-detail-edit` mapped, never forked). |
| AC1c — long-press notes → OS-native copy | C07, C06, B01-pending | 4.6-COMP-001 | `selectable` seam + no-custom-handler negative; the native copy sheet is `4.6-E2E-001`'s pending obligation. |
| AC1d — chips/sliders non-interactive read mode (no press state, no drag handler) | C06, C08 | 4.6-COMP-001 | 4.5 read-mode re-assertions + the inventory census over the mounted tree. |
| AC1e — returning from Edit re-reads and re-renders | C08, C04 | 4.6-COMP-001 | T4 arm over the unchanged focus lifecycle; 4.5-C07 re-pin with explicit 4.6 reason. |
| AC2 — negative inventory (no delete/inline/related-rail/external links/other long-press) | C06 | 4.6-COMP-001 | Pressable/handler census: exactly back chrome + 2 action-bar actions; zero `Linking`; no other menus. |
| AC3 — missing/corrupt → full-page Quiet Error "This entry can't be found." + Back; never blank/crash/code | C02, C03, C04, I01 | 4.6-COMP-002 (+E4-R06) | T2/T3 post-commit error arms, T10 no-false-error gate, T5/T6 transitions; L3 real-SQLite missing-id/unreadable shapes; seam rejection resolves to the same surface. |

Coverage is 3/3 ACs (9 sub-clauses) + the full frozen-copy table + the negative-inventory census, with all three elaborated epic families anchored and zero duplicate IDs invented; no additive gap beyond this atomic elaboration was found. P0/P1/P2 denote risk/business priority, not execution cadence.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.6-C01 | P1 / L2 | Action-bar inventory (T1 mount arm): after the `ScrollView`, exactly two actions — `↑ Share` / `✎ Edit` — frozen labels byte-exact from the string table, rendered glyphs from the glyph cells, calm/equal-width styling by UNMODIFIED `ActionBar` consumption, rendered testIDs through `action-bar-action-{key}` (spec Object-ID mapping noted, component never forked); exactly one `DrillInHeader` back chrome (exit label `backActionLabel`); found body unchanged. |
| 4.6-C02 | P1 / L2 | Full-page Quiet Error arms (T2 not-found, T3 unreadable/corrupt): frozen `errorEntryNotFound` message + `errorEntryNotFoundAction` Back via `router.back()`; message-then-Back SR exposure; variant `"full-page"`; `ERR_ENTRY_NOT_FOUND` never rendered; never a blank page, never a crash — the seam's rejection path resolves to the same surface; DrillInHeader chrome stays. |
| 4.6-C03 | P1 / L2 | **T10 no-false-error arm (REQUIRED):** before the first read commit the page is bare drill-in chrome only — no error message, no Back pressable, no found furniture, no action bar; the monotonic page-local `firstReadLanded` flag (4.4 precedent) gates every error/body paint, is set at the FIRST commit (success OR failure), and never resets (return-focus re-reads hold previous rows until the suppressed commit). |
| 4.6-C04 | P1 / L2 | Found↔error transition arms (T5/T6): focus-return re-read committing missing/corrupt drops the found body and renders the error (stale rows never shown beside it); focus-return re-read finding a reappeared entry restores the found body + action bar; no flash of either state around commits. |
| 4.6-C05 | P1 / L2 | Handoff arms (T7/T8): Share/Edit taps push exactly `/entry/{encodeURIComponent(id)}/share` / `/entry/{encodeURIComponent(id)}/edit`; NEW stub routes render `DrillInHeader` back-only chrome (exit `backActionLabel`, title reusing the frozen action-label cell), ID from route params ONLY (reads nothing), the string-keyed placeholder body, token-only styling, ≥44pt/48dp back target; no params mutation, no destination logic. |
| 4.6-C06 | P1 / L2 | Negative-inventory census (AC2): mounted-tree pressable/handler census — exactly the back chrome plus the two action-bar actions; zero delete, inline-edit, related-entries rail, external deep links, `Linking`, or any other long-press menu; chips/sliders remain non-interactive read mode (no press state, no drag handler); no spinner/skeleton/toast/loading anywhere. Protective guard — green at scaffold time, load-bearing as the actions land. |
| 4.6-C07 | P1 / L2 | Notes OS-native copy seam: the notes `Text` carries `selectable`; no custom `onLongPress`, menu, or `Linking` anywhere on the page; component proof stays at the `selectable` seam — the native copy sheet is B01-pending. |
| 4.6-C08 | P1 / L2 | Return-from-Edit re-read/re-render (T4) + preservation re-pins: the unchanged `useFocusEffect` mount/param/focus-return lifecycle re-reads with `cancelled` stale suppression (deferred stale result loses); returning from Edit re-renders ONLY fresh truth; the two new `onPress` closures stay referentially stable where the harness asserts (4.1 lesson); every 4.5 placeholder-arm assertion is re-pinned with an explicit 4.6 reason, never weakened silently; 2.4 doorway arms stay green. |
| 4.6-I01 | P1 / L3 | Real migrated `node:sqlite` extension of the `4.5-INT-001` harness: absent id → seam resolves `null`; unreadable row (corrupt verdict / unparseable `logged_at`) → projection `null` (the FR-22 "corrupt" driver); the read stays read-only (no INSERT/UPDATE/DELETE); selected shapes/null predicates prove T2/T3's database side. Never asserts presentation. |
| 4.6-G01 | P1 / CI+static | Frozen-copy table: 2 label + 2 glyph + 2 stub-body cells added additively (one key per control — A11Y-3.2-01); `errorEntryNotFound(+Action)`/`backActionLabel` consumed, never re-added; `entryDetailPlaceholderBody` end-of-life resolved in the same verified change (remove or tombstone, decision + receipts, strings/voice-suite assertions updated with the explicit 4.6 reason); copy gate + purity/import/token/offline/network gates green; zero diffs in `packages/ui-native` (`action-bar.tsx`, `quiet-error.tsx`, `drill-in-header.tsx`), `entry-read.ts`, `entry-detail-projection.ts`, `catalog.tsx`, `schema.ts`; existing Epic-3 + 4.1–4.5 suites green. |
| 4.6-B01 | P2 / L4-pending | Epic `4.6-E2E-001` (P2, device): Catalog/future-claim parents reuse the same Detail doorway; Back preserves parent FR-16 state; the OS-native notes copy works on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`). Native AT traversal and representative-ARM evidence stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS. |

## Screen-reader exposure and announcement matrix (Story 4.6 — E3-A6 freeze)

Elaborates the epic's row-4.6 matrix (epic §173) for THIS story's portion before the first RED. Where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| Reading order | The 4.5 order (Back → verdict → name → type/origin → date → flavors → intensity → notes → details) gains the interactive Share → Edit tail (2.2 spec §260). | Fresh values on return-from-Edit; no toast. | Reordering body sections, action chrome read before the body's content, invented announcements. |
| Action bar | Exactly Back, Share, Edit interactive. Each action is ONE merged accessibility element with its own key (A11Y-3.2-01): visible label = accessible name; the ↑/✎ glyphs are decorative (`accessible={false}`), never a shared SR label, never separately traversable. | Return from Edit exposes refreshed Detail; control state is the only exposure — no utterance is specified, so none is fabricated. | Icon-only names, one shared label for two controls, decorative glyph exposed, delete/inline/related/external actions, other long-press menus, interactive read objects. |
| Notes | Body text supporting OS copy (4.5 semantics unchanged) — `selectable` only. | None. | Custom copy menu, invented affordance label. |
| Missing state (T2/T3) | Message first, then Back: the frozen "This entry can't be found." as the full-page Quiet Error statement, `errorEntryNotFoundAction` as the one recovery control. | No fabricated announcement; control state is the exposure. | Raw code `ERR_ENTRY_NOT_FOUND`, blank page, invented copy, dead-end without Back, missing state exposed before the first commit (T10). |
| Back / system back | Back chrome exits to the parent; system back is identical (2.2 spec). | Parent state preserved per FR-16 (4.4-delivered, verify-only). | Parent reset, lost catalog query/filter/offset. |

Evidence boundary: RNTL order/role/label census now (C01–C08); native navigation/copy, TalkBack/VoiceOver traversal, and 130% scaling are the pending L4 obligations (B01, epic `4.6-E2E-001`) and are never satisfied by component output.

## Specialist obligations (activate at later review)

- `accessibility` (only activated tag): freeze and review the SR delta above — per-action merged elements with one key per control (A11Y-3.2-01), message-then-Back missing-state exposure, the Share → Edit reading-order tail, the T10 no-false-error exposure, no-fabricated-announcement pins, and the native-AT pending/no-claim line (E3-A6 continuation; 4.5's wave-1 lesson: composed/merged exposure is where review findings concentrate — pinned in the same pass).
- Not activated, with reasons recorded: `shared-api` (the DS components are consumed UNMODIFIED with zero expected diffs — the guardrail is G01's zero-diff census and page-level invariants, not a shared-API surface change), `migration-data` (zero schema/migration/index/dependency changes; the read-only L3 census is a guard within the existing harness), `infrastructure` (wrapper lanes, `PRECONDITION-MISSING` honesty, and RQ-4.1 machinery are unchanged contracts this brief only honors), `security-privacy` / `external-integration` (no network, telemetry, or share-intent surface — the OS copy path is RN `selectable`; E6 owns the sheet).

## Explicit exclusions

- **Later stories:** the share flow itself (E6 — the stub destination is a placeholder, never share behavior), the edit page body and pre-fill/form/save (4.7–4.8), relative dates (5.1's alone).
- **Boundaries:** any Catalog/list behavior change, read-seam/projection/schema changes, new DS components or runtime dependencies, network/analytics/toasts, performance claims (`RQ-4.1` untouched), any modification to the Epic 4 strategy, its run key, or its progress checkpoint.
- **Pending/no-claim obligations:** `4.6-E2E-001`/B01 (native doorway reuse from parents, Back parent-state preservation, native OS notes copy), native AT traversal, native 130% scaling, representative-ARM cold-start. Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create scaffolds before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-4-6-detail-actions-entry-missing-handling.md` (checklist + executed RED receipt); extension of `apps/mobile/app/entry/[id].render.test.tsx` (new "Story 4.6 detail actions & entry-missing handling" describe hosting C01–C08); NEW `apps/mobile/app/entry/[id]/edit.render.test.tsx` and `apps/mobile/app/entry/[id]/share.render.test.tsx` (C05 stub suites, `settings.render.test.tsx` precedent); extension of `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` (I01 missing-id/unreadable arms).

**Interleave-contract-required behavioral REDs** (must exist and FAIL before implementation; import/compile/skip/zero-work failures are not accepted REDs):

1. **R1 — Action inventory** (C01): no action bar with exactly `↑ Share` / `✎ Edit`, frozen labels, and rendered `action-bar-action-{key}` testIDs exists — RED because the page renders no `ActionBar`.
2. **R2 — Error arms** (C02): not-found AND unreadable reads render no full-page Quiet Error with the frozen message + Back — RED because the placeholder arm renders `entryDetailPlaceholderBody` only.
3. **R3 — T10 no-false-error gate** (C03): pre-first-commit is not bare chrome — RED because the placeholder arm paints pre-commit (the exact false state the `firstReadLanded` gate fences).
4. **R4 — Found↔error transitions** (C04): no focus-return arm can transition found→error or error→found with stale rows dropped — RED because the error arm does not exist.
5. **R5 — Handoffs + stubs** (C05): no Share/Edit tap pushes an encoded-ID path and no stub route exists with params-only back chrome + placeholder body — RED because neither the actions nor `app/entry/[id]/edit|share.tsx` exist.
6. **R6 — Notes copy seam** (C07): notes render without `selectable` — RED; the no-custom-handler negative half is protective (nothing exists yet).
7. **R7 — Return-from-Edit re-read half** (C08): the return-from-Edit re-render cannot hold — RED because no Edit exists to return from; its lifecycle/stale-suppression/4.5-re-pin halves are green re-pins.

**Protective guards created in the same pass — may be green at scaffold time, recorded as guards, never faked into REDs:** C06 census, I01 (seam `null`/unreadable shapes and read-only census are shipped behavior; its value is the DB-truth side of T2/T3 plus the read-only guard), G01's consumed-key/gate halves, and B01 pending.

**Timing decisions recorded in the checklist receipt (never manufactured into REDs):** the six NEW string cells do not exist at scaffold time, so C01/C02/C05's byte-exact-from-string-table halves execute in the DEV step alongside Task 2 exactly as 4.5 handled its additive cells; the pre-implementation RED gate for the copy surface is the behavioral absence above (R1/R2/R5). G01's `entryDetailPlaceholderBody` end-of-life is proven in the DEV step's verified change, never staged as a pre-implementation RED.

Recommended order: R3 (C03) → R2 (C02) → R1 (C01) → R4 (C04) → R5 (C05) → R6 (C07) → R7 (C08) → I01 → C06 guard → G01 with DEV Tasks 2–4. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED. Independent oracles: the story spec's frozen-copy inventory, AC map, and T1–T10 table; the 2.2 Entry Detail spec (§7 action bar, states, interactions, handoffs, a11y order, copy block); the DS `action-bar.md` spec; and the epic SR matrix — never solely production helpers.

## Execution and quality gates

Run L2/L3/static cases in PR validation through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, and `scripts/dev/test-integration.sh`, plus `scripts/dev/test-e2e.sh smoke` (spec Task 5 lanes); require positive task/suite/test counters and escalate once with `VERBOSE=1` on the same wrapper when the capped digest lacks the root cause. No browser matrix, device arms, native AT traversal, or representative-ARM work belongs to this story — those stay named pending/no-claim obligations; E6 share-flow and 4.7–4.8 edit-page behavior stay out. B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 3/3 ACs + the full frozen-copy table mapped with planned evidence; every T1–T10 row covered (T10's no-false-error arm REQUIRED); R46-1 mitigated green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.6-E2E-001`, native AT, native notes-copy, and representative-ARM evidence named pending/no-claim; no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~5–8 hours total (P1 ~4–6, P2 ~1–2), roughly 1 day with developer pairing. Final NFR status remains owned by the later NFR assessment.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified in this run) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the entry-detail read-view contract's "no error surfaces (4.6)" clause and placeholder-charter notes become a root-DOX amendment obligation of the story implementation, not of this planning artifact. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
