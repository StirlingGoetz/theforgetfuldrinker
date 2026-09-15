---
runScope: story-delta
runKey: story-4-5-entry-detail-complete-fresh-read-view
workflowStatus: completed
status: planned-not-executed
sourceHead: 59b26182eca50a411d302fa5cf990a083cb20b40
storySpec: _bmad-output/implementation-artifacts/4-5-entry-detail-complete-fresh-read-view.md
storySpecSha256: 497c6609983e5e871e712decf40d9111a39ace39732ead39ea5353a59cccfb70
epicStrategy: _bmad-output/test-artifacts/test-design-epic-4.md
epicStrategySha256: 23fd4181eebaa8d832ba84839c714d03b80d0b0b4ff3d17cd9c0096ecf1fe6b4
specialistTags: [accessibility, shared-api, infrastructure, migration-data]
acceptanceTestCount: 12
acceptanceInventory: [4.5-U01, 4.5-U02, 4.5-C01, 4.5-C02, 4.5-C03, 4.5-C04, 4.5-C05, 4.5-C06, 4.5-C07, 4.5-I01, 4.5-G01, 4.5-B01]
---
# Story 4.5 Test Brief — Entry Detail: Complete Fresh Read View

Inputs are the Story 4.5 specification (`Status: ready-for-dev`, `baseline_commit`/frozen pre-scaffold HEAD 418ffda, state-transition table explicitly judged NOT REQUIRED) and the Epic 4 strategy bound by the hashes above. The epic strategy hash is byte-identical to the one recorded by the Story 4.1–4.4 briefs and `19f1d06` is still the last commit touching it, so no strategy re-pin occurred. This delta elaborates the epic's pre-planned families `4.5-INT-001`, `4.5-UNIT-001`, `4.5-COMP-001`, and `4.5-E2E-001` (epic §132–135), risk E4-R06 (epic §53), and SR-matrix row 4.5 (epic §172) — refined, not duplicated, and never weakening them. Every case is **PLANNED**: this brief makes no implementation, execution, NFR, or release verdict.

Story 4.5 owns FR-19's complete fresh read view and FR-20's sparse rendering over the already-shipped 2.4 doorway: the identity block (decorative verdict icon + verdict word, never-truncating name, type · origin, UTC "Logged {date}"), four conditional sections in verification order ("What I tasted" · "How intense" · "My notes" · "Details"), read-mode DS consumption, identity scaling text-3xl → text-2xl, one scroll container, and OS font scaling to 130% (UX-DR4, NFR-8, NFR-12). It consumes the 2.4 single-doorway infrastructure UNMODIFIED (`readEntryRow` seam, ID-only param, `useFocusEffect` mount/param/focus-return re-read with `cancelled` suppression, `DrillInHeader` chrome, not-found placeholder arm) and the 4.4-proven Catalog round trip, and leaves `entry-read.ts`, `catalog.tsx`, `packages/ui-native`, and the schema untouched.

## Epic-narrowing disclosure (explicit, no silent weakening)

- **2.4 charter fence:** the doorway, seam, chrome, and re-read lifecycle stay byte-compatible — 4.5 replaces ONLY the found-row body slot. The 2.4 S7-seam (`entry-read.test.ts`) and S7-doorway (`entry/[id].render.test.tsx`) assertions are re-pinned with an explicit 4.5 reason, never weakened silently.
- **4.6 fence:** the action bar (Back-behavior changes, Share, Edit), entry-missing/corrupt `ERR_ENTRY_NOT_FOUND` Quiet Error, read-failure error surface, long-press notes copy, and the page-level interaction-restraint enforcement inventory are 4.6's. The epic SR row's `→ Share → Edit` tail is 4.6-owned and NOT scaffolded here; this delta freezes only this story's portion (Back → … → details).
- **4.7–4.8 fence:** edit pre-fill/form/save is out entirely; 4.7's adjustable sliders and `Logged …, not editable` exposure are never asserted here.
- **RQ-4.1 fence:** Catalog performance qualification stays the open pre-release blocker; this brief makes no performance claim and touches no harness/receipt machinery.
- **Priority note:** the epic assigns all four 4.5 families P1 except `4.5-E2E-001` (P1, pending device prerequisites); no P0 upgrade is invented here (epic P0 families remain 4.1-INT-001, 4.8-INT-001, E4-JOURNEY-001).

## Risks and boundaries

Probability and impact use the Epic 4 scale (1–3); score = P×I; ≥6 is HIGH and must be mitigated green before story close (story-introduced HIGH/MEDIUM remediation rule).

| Risk | Category | P×I | Planned mitigation and boundary |
|---|---|---:|---|
| R45-1: Detail trusts passed facts or serves a stale body — a cached/passaged row surviving an open or focus return shows yesterday's truth | E4-R06 / DATA | **2×3=6 HIGH** | I01 (real-SQLite fresh read on every open/return + stale-payload negative), C07 (mocked mount/param/focus-return arms), and the param-only doorway construction (AD-13: the ID is the only thing that crosses). Mitigated green before close. |
| R45-2: False sparse rendering — present data hidden, or absent data painted as empty furniture/CTAs framing absence as deficiency (zero-nag violation) | E4-R06/R10 / DATA | 2×2=4 | U01 (per-section AND per-slider presence matrix), C02 (absence census: absent = absent, no "Add notes!" CTAs, unanswered template unused). |
| R45-3: Dishonest slider read semantics — rows announced as adjustable controls, numeric values/percentages exposed, or unanswered (NULL) sliders rendered as midpoints | E4-R03 / BUS | 2×2=4 | C03 (read mode: track + dot + endpoint labels, `getValueText` composes the consumed `logIntensityCloser`/`logIntensityMidway` exactly as capture does, never percentages, never "adjustable", no handlers); U01 per-slider NULL flags. |
| R45-4: Identity truncation — long names clipped at text-3xl, or 130% OS scaling reintroducing truncation | E4-R03 / BUS | 2×2=4 | C05 (wrap arm; text-2xl is the ONLY permitted reduction; no `numberOfLines`/ellipsis; static max-font checks; sections yield space first); native 130% arm stays B01-pending. |
| R45-5: Vocabulary/copy drift — invented flavor labels for unknown ids, re-declared verdict words/icons, reformatted currency, or mutated frozen keys | E4-R10 / TECH | 2×2=4 | U01 (verbatim unknown/retired ids, price passthrough), C01/C04 byte-exact from the string table, G01 (six additive cells, consumed keys, copy gate). |
| R45-6: Silent wrongness on unparseable data — an invalid `logged_at` rendered as garbage instead of the unreadable-row shape; malformed optionals crashing | E4-R06 / DATA | 2×2=4 | U01 defensive-parse arm: malformed optional → absent; unparseable `logged_at` → unreadable row (existing null → placeholder shape); no invented error UI (4.6's). |
| R45-7: Mock/synthetic or missing-prerequisite output promoted as native AT/130% spoken/visual proof | E4-R09 / OPS | 2×2=4 | B01 typed `PRECONDITION-MISSING`; component/emulator/synthetic output never establishes native AT traversal, 130% device scaling, or spoken output; pending/no-claim named, never waived. |
| R45-8: The body replacement silently regresses the doorway — 2.4 assertions weakened, seam/schema/DS components diffed, Catalog handoff touched | E4-R10 / TECH | 2×2=4 | C07 re-pin with an explicit 4.5 reason; G01 zero-diff census (`entry-read.ts`, `catalog.tsx`, `packages/ui-native`, `schema.ts`); existing 4.1–4.4 + Epic-3 suites stay green. |

Residual boundaries: native assistive-technology traversal, native 130% scaling, native spoken output, and representative-ARM cold-start stay pending/no-claim until measured on named targets; the numeric detail-latency gate remains UNKNOWN (only absence-of-spinner/no-network-wait is contractual, NFR-3).

## Test levels and seams

- **L1 — Node unit:** the NEW pure projection module `apps/mobile/src/data/entry-detail-projection.ts` (Task 2; catalog-projection precedent, store-free/RN-free/copy-free with injected labels + caller-owned fallback) over fixture rows with a fixed UTC clock. Host: NEW `apps/mobile/src/data/entry-detail-projection.atdd.test.ts`. No render, DB, or native claim.
- **L2 — Jest/RNTL component:** the real `entry/[id]` route with the mocked `readEntryRow` seam (resolvable/deferred/not-found) and expo-router param + focus-effect doubles; proves reading order, roles, sparse matrix, read-mode semantics, scaling/one-scroll, negatives, and the re-pinned doorway arms — not SQLite persistence, native scrolling, or spoken output.
- **L3 — real SQLite integration:** migrated `node:sqlite` fault-and-mutation harness; `4.5-INT-001`'s fresh read on every open/return, stale-payload negative, and read-only census. Host: NEW `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts`. DB evidence selects stored values, SQL types (nullable REAL sliders, JSON-text `flavor_tags`, verbatim `price_paid`) and null predicates; component simulations never establish DB truth. Never asserts presentation.
- **L4 — instrumented device (pending):** the epic's `4.5-E2E-001` on the owned target (`Pixel_9_Pro_XL_015` at `emulator-5554`): long/sparse entries readable at 130% and native AT reporting truthful roles/values. Absent prerequisites are `PRECONDITION-MISSING`, never green.

## State-transition table judgment

**Not required — explicitly recorded.** 4.5 is a pure read view: no writes, no queues, no persistence, no caches, no concurrency. The only state is the already-contracted read lifecycle (`readEntryRow` + `useFocusEffect` mount/param/focus-return with `cancelled` stale suppression), shipped 2.4 and pinned by the S7-seam/S7-doorway arms; found-row renders the body, not-found/failed reads keep the existing placeholder shape until 4.6. There is no state machine to transition; the sparse-rendering and fresh-read proofs are read-order assertions, not state-transition trials. No durability/concurrency ATDD scaffolds are owed, and none is created.

## Fresh-read verification arms (REQUIRED — every open is a new truth)

- **(a) L2 lifecycle triple (C07):** with the mocked seam, prove mount re-read, param-change re-read, and focus-return re-read each fire exactly once under `cancelled` stale suppression (deferred stale result loses), ID arrives from route params only (no data props), `DrillInHeader` chrome and the not-found placeholder arm are unchanged. These extend 2.4's doorway arms with an explicit 4.5 re-pin reason.
- **(b) L3 stale-payload negative (I01):** over real migrated SQLite, seed a row → read → mutate that row's stored facts (and write a second row) → re-read through the seam → the projection exposes ONLY current truth; a stale result set captured earlier can never win because the doorway passes the ID and nothing else — the seam re-queries by construction. Select stored values/types/null predicates to prove the presence matrix's database side.

## Acceptance criteria to planned tests

Frozen-copy inventory (6 NEW additive cells + consumed keys; byte-exact wording is binding; exact NEW key names are the DEV step's to finalize):

| Frozen string | Fate / proposed key | Planned proof |
|---|---|---|
| "What I tasted" | NEW additive key | C01 byte-exact, section order 1 |
| "How intense" | NEW additive key — WITHOUT the question mark (distinct from capture's `logIntensityLabel` "How intense?") | C01 byte-exact, section order 2 |
| "My notes" | NEW additive key | C01 byte-exact, section order 3 |
| "Details" | NEW additive key | C01 byte-exact, section order 4 |
| "Price paid" | NEW additive key | C01 price row label (muted, left) |
| "Logged {date}" | NEW additive template — UTC-composed "30 Jul 2026" (never the catalog row's day+month form; never local/relative) | C01 + U01 composition |
| Sweet · Dry · Light · Full · Smooth · Punchy | EXIST `logIntensity{Sweet,Dry,Light,Full,Smooth,Punchy}` — consume, never re-add | C03 endpoint labels |
| "closer to {pole}" / "midway between {left} and {right}" | EXIST `logIntensityCloser` / `logIntensityMidway` — consume, never re-add | C03 `getValueText` composition |
| Verdict words `Disliked · Fine · Liked · Loved` + locked icons 👎 😐 👍 ⭐ | Locked vocabulary (NFR-8) — rendered from the domain owner, never re-declared | C01 word + decorative icon |
| "Untitled {type}" identity fallback | Caller-owned localized template (derived entry naming contract; `packages/domain` owns precedence only) | U01 precedence + injected fallback |

| AC clause | Planned tests | Epic family anchor | Coverage intent |
|---|---|---|---|
| AC1a — ID-only handoff; re-read from the store on EVERY open (mount, param change, focus return) | C07, I01, B01-pending | 4.5-INT-001 | Lifecycle triple + real-SQLite stale-payload negative; param-only doorway construction; native return arm pending/no-claim. |
| AC1b — verdict icon + word, name, type, origin, date "Logged 30 Jul 2026", flavor tags, slider values, notes, price paid | U01, C01, C02–C04, G01 | 4.5-UNIT-001 / 4.5-COMP-001 | Projection formats every field; identity block order; sections render read-mode; byte-exact frozen labels. |
| AC1c — no spinner, no network wait | C06, G01 | 4.5-COMP-001 (negatives) | NFR-3 by construction: no `ActivityIndicator`, no loading arm, network/purity gates green. |
| AC2a — absent data = absent section; no empty furniture, no CTAs | U01, C02 | 4.5-UNIT-001 / 4.5-COMP-001 | Presence matrix (per-section AND per-slider); absence census; unanswered template unused. |
| AC2b — each slider row renders only with a value; read mode track + dot + endpoint labels; no numeric value; SR plain-language position, never percentages/"adjustable" | U01, C03 | 4.5-COMP-001 | Per-slider NULL flags; read-mode semantics and honest SR text proven at component level. |
| AC3a — name text-3xl → text-2xl, never truncates | C05 | 4.5-COMP-001 | Long-name wrap arm; text-2xl is the only permitted reduction; no ellipsis. |
| AC3b — OS font scaling to 130%; one scroll container | C05, B01-pending | 4.5-COMP-001 / 4.5-E2E-001 | Static max-font + one-scroll census (UX-DR4); native 130% arm pending/no-claim. |
| AC4 — frozen section labels; price under "Price paid", currency as entered, no formatting opinions | C01, G01 | 4.5-UNIT-001 | Byte-exact labels from the string table; price passthrough verbatim. |

Coverage is 4/4 AC clauses (8 sub-clauses) + 6/6 frozen strings + the consumed-key inventory, with all four epic families elaborated and zero duplicate IDs invented; no additive gap beyond this atomic elaboration was found. P0/P1/P2 denote risk/business priority, not execution cadence.

## Planned acceptance inventory

| ID | Priority / level | Falsifiable assertion |
|---|---|---|
| 4.5-U01 | P1 / L1 | Projection over fixture rows: identity precedence (`name_override` → distillery+expression → injected `"Untitled {type}"`), UTC "Logged {date}" composition behind the frozen template (fixed clock; never local/relative), per-section AND per-slider presence matrix, verbatim unknown/retired flavor ids, price passthrough with no formatting opinions, defensive parse (malformed optional → absent; unparseable `logged_at` → unreadable row). |
| 4.5-U02 | P2 / L1 | Seam-census protective guard: the projection module stays store-free/RN-free/copy-free (labels + fallback injected as options), never emits `activity_at` or raw ids/slugs as display text, owns no user-facing copy, and is deterministic. Guards implementation drift, not a missing feature. |
| 4.5-C01 | P1 / L2 | Full body renders in reading order Back → verdict word → name → type · origin → "Logged 30 Jul 2026" → grouped flavors → plain-language intensity → notes → details; the verdict word carries the meaning and the icon is decorative (exposed to no accessible label of its own); section labels byte-exact from the string table in verification order; price row "Price paid" left / value right, currency symbol as entered. |
| 4.5-C02 | P1 / L2 | Sparse matrix: each of the four sections renders only with ≥1 present item; each slider row (`slider_sweet_dry`/`slider_light_full`/`slider_smooth_punchy`) renders only when its column is non-null (explicit `null` never a midpoint); absent = absent — no empty furniture, no "Add notes!" CTAs, `logIntensityUnanswered` unused on this page. |
| 4.5-C03 | P1 / L2 | Read-mode slider honesty per present row: track + dot + both endpoint labels (consumed keys); no numeric value, no percentages; `getValueText` composes `logIntensityCloser`/`logIntensityMidway` exactly as capture does ("Intensity: closer to Dry"); announced as text, not a control — never "adjustable", no adjustable trait, no drag handlers. |
| 4.5-C04 | P1 / L2 | Flavor read mode: `ChipGroup mode="read"` — filled, static, no checkmark glyph, grouped SR list, not buttons; unknown/retired ids render verbatim as text, never silently dropped, never selectable. Absence census green until the section lands, then load-bearing. |
| 4.5-C05 | P1 / L2 | Identity + page mechanics: name `text-3xl` bold wraps (no `numberOfLines`/ellipsis); `text-2xl` is the ONLY permitted reduction; static max-font checks; exactly one scroll container (no nested scroll regions); sections yield space to the identity block; token-only styling. |
| 4.5-C06 | P1 / L2 | Negative inventory: no Edit/Share/delete buttons, no long-press copy handler on notes, no spinner/skeleton/toast, no empty furniture, no percentages anywhere, no raw internal codes, no fabricated announcements. Protective guard — green at scaffold time, load-bearing as the body lands. |
| 4.5-C07 | P1 / L2 | Doorway preservation (2.4 re-pin, explicit 4.5 reason): ID from route params only (AD-13), `useFocusEffect` re-reads on mount/param-change/focus-return with `cancelled` stale suppression (deferred stale result loses), `DrillInHeader` back chrome, not-found placeholder arm unchanged; 2.4's doorway assertions never weakened silently. |
| 4.5-I01 | P1 / L3 | Real migrated `node:sqlite` (`entry-detail-fresh-read.atdd.test.ts`): fresh read on every open/return — seed → read → mutate → re-read exposes ONLY current truth; stale-payload negative (passed facts cannot win); the seam issues exactly one SELECT against `entries` with the id as its one parameter; read-only census (no INSERT/UPDATE/DELETE); selected values/SQL types/null predicates prove the presence matrix's DB side. Never asserts presentation. |
| 4.5-G01 | P1 / CI+static | Six additive `en.ts` cells byte-exact; consumed keys never re-added; `entryDetailPlaceholderBody` keeps its production consumer (fate is 4.6's — no silent key mutation); copy gate + purity/import/token/offline/network gates green; zero diffs in `packages/ui-native`, `entry-read.ts`, `catalog-read.ts`, `schema.ts`; all existing Epic-3 + 4.1–4.4 + entry suites green. |
| 4.5-B01 | P2 / L4-pending | Epic `4.5-E2E-001`: long/sparse entries remain readable at 130% scaling and native AT reports truthful roles/values on the owned target; native spoken output and representative-ARM evidence stay pending/no-claim; absent prerequisites are `PRECONDITION-MISSING`, never PASS. |

## Screen-reader exposure and announcement matrix (Story 4.5 — E3-A6 freeze)

Elaborates the epic's row-4.5 matrix (epic §172) for THIS story's portion before the first RED. Where no bespoke announcement is specified, none is invented.

| Element / state | Required exposure / accessible naming | State-change behavior | Prohibited semantics |
|---|---|---|---|
| Identity block | Order: verdict word (meaning carrier) → name → type · origin → "Logged 30 Jul 2026". Section label texts are plain text; the page has no fabricated page heading beyond the spec's sections. | Fresh values exposed on every reopen; no toast. | Decorative verdict icon exposed with its own label; icon-only verdict; truncated name read as partial text. |
| Flavors section | "What I tasted" heading, then one grouped read-mode list; chips are filled static text, not buttons, no checkmark glyph. | None — static read-only group. | Chip button role, checkmark, selectable semantics, unknown ids dropped or relabeled. |
| Intensity rows | "How intense" heading (no question mark); each present row announced as plain-language text via the consumed templates ("Intensity: closer to Dry" / midway form); endpoint labels readable. | Row appears only when its value is non-null. | Adjustable/slider role or trait, numeric value or percentage, unanswered row rendered, drag hint. |
| Notes section | "My notes" heading then body text preserving author line breaks. | Renders only when notes exist. | Long-press copy affordance (4.6), empty furniture, "Add notes!" CTA. |
| Details section | "Details" heading; price row as text: "Price paid" label then verbatim value. | Renders only when price exists. | Currency reformatting, symbol inference, invented rows. |
| Page mechanics | One scroll container; content order matches reading order; focus lands on the screen, not a lost node. | Re-read updates values silently — no bespoke announcement is specified, so none is fabricated. | Nested scroll, spinner/loading chatter, raw codes, percentages. |

Evidence boundary: RNTL order/role/label census now (C01–C06); native TalkBack/VoiceOver traversal and 130% device scaling are the pending L4 obligations (B01) and are never satisfied by component output.

## Specialist obligations (activate at later review)

- `accessibility`: freeze and review the SR matrix above, decorative-icon/word-form rule, read-mode honesty (never adjustable/percentages), one-scroll + 130% boundary, no-fabricated-announcement pins, and the native-AT pending/no-claim line (E3-A6 continuation; activated risk tag for the later review wave).
- `shared-api`: the four `packages/ui-native` read-mode surfaces (`bipolar-slider`, `chip-group`, `section-label`, `verdict-selector`) consumed UNMODIFIED — any diff to any of them invalidates this brief and dependent receipts; `VERDICTS`/`deriveEntryName` from `@forgetfuldrinker/domain` consumed, never re-declared; `entry-read.ts` seam unchanged.
- `migration-data`: zero schema/migration/index/dependency changes; read-only L3 with selected values/types/null predicates; `entry-detail-projection.ts` stays a pure store-free seam.
- `infrastructure`: evidence-boundary honesty (`PRECONDITION-MISSING`, pending/no-claim), wrapper lanes with positive counters, untouched harness/receipt machinery (`RQ-4.1` untouched).
- `security-privacy` activates only if the local-only/network boundary changes (it must not); `external-integration` stays inactive.

## Explicit exclusions

- **Later stories:** detail actions and the Back/Share/Edit action bar, entry-missing/corrupt Quiet Error and every read-failure error surface, long-press notes copy, and the page-level interaction-restraint enforcement inventory (4.6); edit pre-fill, form, and save (4.7–4.8); relative dates (5.1's alone).
- **Boundaries:** read-seam shape changes, `catalog.tsx`/Catalog-list behavior (the 4.4-shipped handoff is complete), schema/migrations/indexes, new DS components or runtime dependencies, network/analytics/toasts, invented error UI, performance claims (`RQ-4.1` untouched).
- **Pending/no-claim obligations:** `4.5-E2E-001` (native AT traversal + 130% device scaling), native spoken-output evidence, representative-ARM cold-start. Component, emulator, and synthetic output never establish them; none is waived.

## ATDD handoff (step 5 red-phase scope)

Create scaffolds before any production change and execute every one at least once (E3-A5: committed-but-never-run is not a freeze receipt). Planned artifacts: `_bmad-output/test-artifacts/atdd-checklist-4-5-entry-detail-complete-fresh-read-view.md` (checklist + executed RED receipt); NEW `apps/mobile/src/data/entry-detail-projection.atdd.test.ts` (U01/U02); NEW `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` (I01); extension of `apps/mobile/app/entry/[id].render.test.tsx` (new "Story 4.5 entry detail complete fresh read view acceptance" describe hosting C01–C07).

**Interleave-contract-required behavioral REDs** (must exist and FAIL before implementation; import/compile/skip/zero-work failures are not accepted REDs):

1. **Sparse arm** (C02): no section container, label, slider row, or grouped chip list exists anywhere in the mounted tree — RED because the placeholder body renders `entryDetailPlaceholderBody` only.
2. **Frozen labels + locked date** (C01): the six new strings appear nowhere and no "Logged 30 Jul 2026" composition exists — RED because the body slot has no read view.
3. **Read-mode slider row** (C03): no slider row with endpoint labels/plain-language text exists — RED because no intensity row is rendered.
4. **Identity scaling** (C05): no name text exists to wrap or scale — RED because the identity block is absent.
5. **I01's body-reflects-re-read half:** the placeholder body exposes no fields, so freshness of displayed facts cannot yet hold — RED; I01's lifecycle/read-only-census halves are green-protective (shipped 2.4).

**Protective guards created in the same pass — may be green at scaffold time, recorded as guards, never faked into REDs:** C04's absence census (no chips exist yet; load-bearing once flavors land), C06, C07 (2.4's arms stay green; the 4.5 extension re-pins them with an explicit reason), U02, G01, B01 pending.

**Timing decisions recorded in the checklist receipt (never manufactured into REDs):** `entry-detail-projection.ts` does not exist at scaffold time, so U01/U02 are created in the DEV step alongside the module (Task 2) exactly as 4.4 handled `cta-button.render.test.tsx`; the pre-implementation RED gate for AC1b/AC2/AC4 is the L2 behavioral absence above. I01's suite file is created at scaffold time (its RED half runs; the green halves execute against the shipped seam).

Recommended order: C02 → C01 → C03 → C05 → C07 re-pin → I01 → C04/C06 guards → U01/U02 with DEV Task 2 → G01. The first receipt records exact HEAD, wrapper/probe, environment, positive discovered suite/test counts, and each named behavioral RED. Independent oracles: the story spec's frozen-copy inventory and AC map, the 2.2 Entry Detail spec (§90–293: layout, Object Registry, read-mode, scaling, copy block), the DS hub mode matrices, and the epic SR matrix — never solely production helpers.

## Execution and quality gates

Run L1/L2/L3/static cases in PR validation through `scripts/dev/test-unit.sh --filter=mobile`, `scripts/dev/test-unit.sh --render --filter=mobile`, and `scripts/dev/test-integration.sh`, plus `scripts/dev/test-e2e.sh smoke` (spec Task 5 lanes); require positive task/suite/test counters and escalate once with `VERBOSE=1` on the same wrapper when the capped digest lacks the root cause. B01 device work waits for named prerequisites and records `PRECONDITION-MISSING` otherwise.

Exit requires: 4/4 ACs + 6/6 frozen strings + the consumed-key inventory mapped with planned evidence; R45-1 mitigated green before story close; no known failing in-scope acceptance test may merge; positive wrapper totals; `4.5-E2E-001`, native AT, native spoken output, and representative-ARM evidence named pending/no-claim; no synthetic, skipped, zero-work, or missing-prerequisite result promoted to PASS. Estimated test work: ~8–14 hours total (P1 ~6–10, P2 ~2–4), roughly 1–2 days with developer pairing. Final NFR status remains owned by the later NFR assessment.

DOX pass: root `AGENTS.md` is the nearest owner for this path (no child AGENTS.md exists under `_bmad-output/`, verified) and remains unchanged because this delta instantiates existing workflow/evidence contracts without changing durable purpose, ownership, structure, or operating rules; the entry-detail read-view contract becomes a root-DOX amendment obligation of the story implementation, not of this planning artifact. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (hash verified).

**Generated by:** BMad TEA Agent — Test Architect Module
**Workflow:** `bmad-testarch-test-design` story-delta adapter
