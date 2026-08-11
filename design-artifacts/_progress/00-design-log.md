# Design Log

**Project:** forgetfuldrinker
**Started:** 2026-07-28
**Method:** Whiteport Design Studio (WDS)

---

## Backlog

> Business-value items. Add links to detail files if needed.

- [x] Complete product brief — Phase 1 (validate/refine existing user-provided brief)
- [x] Define trigger map — Phase 2
- [x] Create user scenarios — Phase 3

---

## Current

| Task | Started | Agent |
|------|---------|-------|
| (none — Phase 4 complete; awaiting Phase 5 routing) | 2026-08-01 | Freya |

**Rules:** Mark what you start. Complete it when done (move to Log). One task at a time per agent.

---

## Design Loop Status

> Per-page design progress. Updated by agents at every design transition.

| Scenario | Step | Page | Status | Updated |
|----------|------|------|--------|---------|
| 01-drew-logs-the-pour | 1.1 | Log Flow (New Entry) | discussed | 2026-07-29 |
| 01-drew-logs-the-pour | 1.1 | Log Flow (New Entry) | wireframed | 2026-07-30 |
| 01-drew-logs-the-pour | 1.1 | Log Flow (New Entry) | specified | 2026-07-31 |
| 01-drew-logs-the-pour | 1.1 | Log Flow (New Entry) | explored | 2026-08-02 |
| 02-cole-proves-the-record | 2.1 | Home / Catalog | discussed | 2026-07-29 |
| 02-cole-proves-the-record | 2.1 | Home / Catalog | wireframed | 2026-07-31 |
| 02-cole-proves-the-record | 2.1 | Home / Catalog | specified | 2026-07-31 |
| 02-cole-proves-the-record | 2.2 | Entry Detail | discussed | 2026-07-29 |
| 02-cole-proves-the-record | 2.2 | Entry Detail | wireframed | 2026-07-31 |
| 02-cole-proves-the-record | 2.2 | Entry Detail | specified | 2026-07-31 |
| 02-cole-proves-the-record | 2.3 | Edit Entry | discussed | 2026-07-29 |
| 02-cole-proves-the-record | 2.3 | Edit Entry | wireframed | 2026-07-31 |
| 02-cole-proves-the-record | 2.3 | Edit Entry | specified | 2026-07-31 |
| 03-drew-meets-his-palate | 3.1 | Your Palate | discussed | 2026-07-29 |
| 03-drew-meets-his-palate | 3.1 | Your Palate | wireframed | 2026-07-31 |
| 03-drew-meets-his-palate | 3.1 | Your Palate | specified | 2026-07-31 |
| 04-drew-shares-frida-acts | 4.1 | Share-Out Flow | discussed | 2026-07-29 |
| 04-drew-shares-frida-acts | 4.1 | Share-Out Flow | wireframed | 2026-08-01 |
| 04-drew-shares-frida-acts | 4.1 | Share-Out Flow | specified | 2026-08-01 |
| 05-cole-protects-the-record | 5.1 | Settings / Data | discussed | 2026-07-29 |
| 05-cole-protects-the-record | 5.1 | Settings / Data | wireframed | 2026-08-01 |
| 05-cole-protects-the-record | 5.1 | Settings / Data | specified | 2026-08-01 |

**Status values:** `discussed` → `wireframed` → `specified` → `explored` → `building` → `built` → `approved` | `removed`

**How to use:**
- **Append a row** when a page reaches a new status (do not overwrite — latest row per page is current status)
- **Read on startup** to see where the project stands and what to suggest next

---

## Log

### 2026-08-02 — Visual Design: 1.1 Log Flow dark-first palette adopted (Freya)

**Agent:** Freya · **Mode:** [W] Visual Design, HTML Prototype route · **Trigger:** DD-001 pre-flight — color-token gap flagged at handover step 01 (1.1 OQ#5 🔴)
**Result:** 12 color tokens adopted into `D-Design-System/00-design-system.md` — warm near-black "room" surfaces (#14100D base) + one scarce amber "liquid" accent (#E8A33D, commitment moments only: selected chips, set sliders, save morph). All interactive pairs ≥ WCAG AA on the dark baseline; `color-text-disabled` (~3.2:1, AA-exempt) flagged for real-device check, fallback #7D6F61 recorded
**Artifact:** `D-Design-System/01-Visual-Design/design-concepts/1.1-log-flow-prototype-v1.html` — interactive 390px prototype (type→origin cascade, hollow→solid sliders, verdict ✓ morph), founder-approved without iteration
**Spec updates:** 1.1 gains Visual reference; typography contrast note now points at tokens; **OQ#5 resolved 🟢** (OQ#4 tablet layout remains the only 🔴 on 1.1 — deferred, non-blocking)
**Known risk (recorded):** base may read brown on OLED + night-shift — verify on device at build
**Status:** 1.1 → explored ✅ — **color-token gap closed; DD-001 (Scenario 01, Log Flow) unblocked for handover step 02**

### 2026-08-01 — Post-audit amendments applied: 3.1 milestone CTA + 2.1 empty-state restore link (Freya)

**Agent:** Freya · **Trigger:** 5.1 validation next-steps (backup-discoverability designer question #5 resolution)
**Amendment 1 — 3.1 Your Palate (stamp retained):** one-time 10-entry milestone suggestion riding the full-view unlock — "Your palate is taking shape — protect it" + "Set up automatic backups" → 5.1 State A; celebration framing, shown once, dismissal = local flag (zero telemetry). Added to Content & Copy Guidelines + dated post-audit note
**Amendment 2 — 2.1 Home / Catalog (stamp retained):** empty state gains quiet restore link "Restoring from a backup? Open Settings →" → 5.1 (restore-focused); reduced emphasis beside [ Log a pour ]. Header amendments block now lists both post-audit amendments
**Status:** All 5.1 validation next-steps discharged — **Phase 4 fully closed: 7/7 pages specified + validated, all amendments applied**

### 2026-08-01 — Validation: 5.1 Settings / Data audited, PASS — Phase 4 complete (7/7) (Freya)

**Agent:** Freya · **Mode:** [V] Validate steps 01–10, Suggest gates, all confirmed
**Result:** Zero critical, **1 warning (fixed with founder approval)** — cta-button context rule restricted to empty states vs 5.1's mid-page primaries on a populated utility page; fixed both directions (DS: page-action variant with navigation-vs-job test + 5 usage rows; spec: registry 🔁 updated; **section-label extracted** to `content/section-label.md`; index → 10 components, candidates +status-row)
**Metrics:** 15/15 registry (bidirectional, 8 conditional inline) · 100% sketch coverage (A–D + E overlay) · all links resolve · Step 09 PASS post-fix · `ERR_BACKUP_FAILED` + `ERR_RESTORE_INVALID` = fifth & sixth single-error precedents
**Artifacts:** audit stamp on `5.1-settings-data.md`; report appended to `_progress/validation-report.md`
**Status:** 5.1 → validated ✅ — **Scenario 05 complete; PHASE 4 COMPLETE (7/7 pages validated)**. Remaining: post-audit amendments to stamped 3.1 (10-entry milestone CTA) + 2.1 (empty-state restore link, amendment #2)

### 2026-08-01 — 5.1 Settings / Data specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify steps 01–09, Suggest gates, all confirmed (incl. two mid-flight founder rulings)
**Key decisions:** 15-object registry at birth (100% coverage) · **campfire ruling:** full-snapshot backups after every save; entry save always succeeds locally, backup failure silent with retry at next save — worst case = entries since last successful backup; staleness IS the notification (no badges, no push, quiet-note exception withdrawn) · **no-password ruling:** restore requires no password — catalog is personal, not secret; backup file is a *plain* file (SQLCipher key dies with the phone), honesty copy: "anyone who can open that folder can read it" · status row = hero of State B (zero-tap "am I protected?") · restore never hidden/disabled, validate-before-touch makes "Your current record was not changed." a guarantee · `ERR_BACKUP_FAILED` + `ERR_RESTORE_INVALID` → 6 single-error precedents
**Artifacts:** full spec in `5.1-settings-data.md` · wireframe `Sketches/5.1-settings-data-ascii-v1.md` (confirmed without revision) · DS extraction queue: section-label, cta-button secondary variant, status-row candidate
**Status:** 5.1 → `specified`. Next: [V] Validate 5.1; post-audit amendments to stamped 3.1 (10-entry milestone CTA) and 2.1 (empty-state restore link); DS extractions → **Phase 4 complete (7/7)**

### 2026-08-01 — Validation: 4.1 Share-Out Flow audited, PASS (Freya)

**Agent:** Freya · **Mode:** [V] Validate steps 01–10, Suggest gates, all confirmed
**Result:** Zero critical, **1 warning (fixed with founder approval)** — Share button contradicted `action-bar.md` calm-styling + icon rules; fixed both directions (4.1: `↑ Share…` calm full-width; DS usage table now includes 4.1)
**Metrics:** 15/15 registry (bidirectional, 3 conditional inline) · 100% sketch coverage (five states) · 4/4 links · Step 09 PASS (9 components, 0 orphans; 2.2→4.1 deferral fully honored; 4.1→2.3 parent-agnostic) · `ERR_SHARE_COMPOSE_FAILED` = fourth single-error precedent
**Artifacts:** audit stamp added to `4.1-share-out-flow.md`; report appended to `_progress/validation-report.md`; `action-bar.md` usage table updated
**Status:** 4.1 → validated ✅ — **Scenario 04 complete and validated**. Next: Scenario 05 — 5.1 Settings/Data (last Phase 4 page; backup-discoverability question)

### 2026-08-01 — 4.1 Share-Out Flow specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify steps 01–09, Suggest gates, all confirmed
**Key decisions:** 15-object registry at birth (100% coverage) · three payload templates locked (friend artifact with verdict-word intro mapping ×4; find-similar; buy with anti-fraud sentences) · buy target disabled-with-reason when entry unnamed; share button NEVER disabled · empty-edit → composed payload reasserts quietly · no target memory (fresh open = Tell a friend) · `ERR_SHARE_COMPOSE_FAILED` = fourth single-error precedent · bubble is the only scroll container (fixed composition)
**Artifacts:** full spec in `4.1-share-out-flow.md` · DS: **`navigation/drill-in-header.md` extracted** (third use — overdue debt closed; 2.2/2.3 back-referenced 🔁) · index + candidates updated (+radio-row target switch, +payload bubble)
**Status:** 4.1 → `specified`. Next: [V] Validate 4.1, then Scenario 05 (5.1 Settings/Data — backup-discoverability question) completes Phase 4

### 2026-08-01 — 4.1 Share-Out Flow wireframed (Freya)

**Agent:** Freya · **Mode:** Flow C ASCII, v1 confirmed without revision
**Key decisions:** radio-row target switch (three full-label peers; born-here candidate) · "EXACTLY WHAT SENDS:" verbatim bubble (preview-is-promise literal) · action-bar single-action `[ Share… ]` (second use → extraction triggers at specify) · first-person artifact (no account/profile needed), verdict word in line 1 · buy-prompt trust guidance as full sentences inside the payload · sparse = silent omission; unnamed entry → one quiet note + 2.3 link, share never disabled · drill-in chrome throughout
**Artifact:** `Sketches/4.1-share-out-flow-ascii-v1.md` (five states)
**Status:** 4.1 → `wireframed`. Next: [P] Specify 4.1

### 2026-08-01 — 4.1 Share-Out Flow page definition (Freya)

**Agent:** Freya · **Mode:** Suggest steps 08–15, all confirmed (incl. founder's three mid-flight design rulings)
**Key decisions:** single doorway (2.2 Share only, entry-ID-only contract honored) · two mental states designed (sender at screen + receiver designed into the artifact) · **designer question #2 resolved:** artifact anatomy less-specific → more-specific (category → identity → experience; store/bar findability decides inclusion) · **designer question #3 resolved:** human/AI is a payload switch in one compose moment; OS sheet is the final picker · **founder copy rule:** verdict word in the artifact's first sentence (works whole-scale, incl. disliked = avoid-warning) · **founder ruling:** AI has TWO first-class intents — find-similar + buy-this-bottle, the latter carrying succinct anti-fraud guidance (phantom stock, bait pricing) · no variants (three targets ≠ variants) · drill-in chrome (bottom bar hidden)
**Artifacts:** definition written to `4.1-share-out-flow.md` (boilerplate replaced)
**Status:** 4.1 remains `discussed` — next transition `wireframed`. Open for wireframe: target-switch presentation, preview rendering, trust-guidance composition, sparse-entry degradation

### 2026-08-01 — Validation: 3.1 Your Palate audited, PASS (Freya)

**Agent:** Freya · **Mode:** [V] Validate steps 01–10, Suggest gates, all confirmed
**Result:** Zero critical, **1 warning (fixed with founder approval)** — 3.1→2.1 claim-tap contract over-promised (type+origin filter state vs. 2.1's type-less search scope; hidden filter state would violate the contract's own transparency rule). Fixed both directions: 2.1 search scope widened to include **type** (dated post-audit note, stamp retained) + 3.1 contract clarified (visible search text + verdict chip only, never hidden structured state)
**Metrics:** 18/18 registry (bidirectional, 11 conditional with floors inline) · 100% sketch coverage (three states) · 4/4 links · Step 09 DS consistency PASS (8 components, 0 orphans; claim row correctly still a candidate) · `ERR_PALATE_DERIVE_FAILED` = third single-error precedent
**Artifacts:** audit stamp added to `3.1-your-palate.md`; report appended to `_progress/validation-report.md`; `2.1-home-catalog.md` amended (search scope +type)
**Status:** 3.1 → validated ✅ — **Scenario 03 complete and validated**. Next: Scenario 04 — 4.1 Share-Out Flow

### 2026-07-31 — 3.1 Your Palate specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify steps 01–09, Suggest gates, all confirmed
**Key decisions:** 18-object registry at birth (100% coverage) · claim taps → filtered 2.1 (the list IS the evidence; settles 2.2's flagged future link — 2.2 stays single-doorway) · intensity rows not tappable (no filter axis — honest non-link) · fractions not percentages (5-of-8 checkable, 62% astrology) · derivation pure (reads only, recomputes on open) · `ERR_PALATE_DERIVE_FAILED` single error · template-composed claim sentences for future localization
**Artifacts:** full spec in `3.1-your-palate.md`; DS: **born-global chrome extracted** (`navigation/global-header.md`, `navigation/bottom-bar.md` — incl. ＋ log button; 2.1's page-prefixed IDs map onto canonical `global-*`) + `interactive/cta-button.md` extracted (second use); index + candidates updated (claim row now a candidate)
**Status:** 3.1 → `specified` — **Scenario 03 complete (single-page)**. Next: [V] Validate 3.1, then Scenario 04

### 2026-07-31 — 3.1 Your Palate wireframed (Freya)

**Agent:** Freya · **Mode:** Flow C ASCII, v1 confirmed without revision
**Key decisions:** headline sentence not chart (recognition is textual) · evidence counts inline before the tap · sections self-omit below floor (sparse constitution) · emerging state separates pattern from tallies · near-empty = one quiet line + observations + single Log-a-pour CTA · born-global chrome visible (triggers DS extraction at specify)
**Open for specify:** claim-row tap landing target — filtered 2.1 list vs. direct 2.2 chain
**Artifact:** `Sketches/3.1-your-palate-ascii-v1.md`
**Status:** 3.1 → `wireframed`. Next: [P] Specify 3.1

### 2026-07-31 — 3.1 Your Palate page definition (Freya)

**Agent:** Freya · **Mode:** Suggest steps 08–15, all confirmed (incl. founder's two mid-flight concerns: lexicon research + threshold consistency)
**Key decisions:** purpose = reflection with checkable provenance ("derivation you can check, phrased like a friend") · quietest entry in the product (tab-only; no launch-landing, no badges/nudges — curiosity stays voluntary) · recognition before information · derivation policy locked in-spec (PATTERN FLOOR 3 / FULL VIEW 10 / observations always) · leisure context — the product's one surface where lingering is success · born-global chrome extraction triggers at specification
**Status:** 3.1 → `discussed` (definition written; boilerplate replaced). Next: ASCII wireframe iteration

### 2026-07-31 — Flavor lexicon amended from online taxonomy research (Freya)

**Agent:** Freya · **Trigger:** founder concern during 3.1 Step 13 — is the lexicon research-backed?
**Research:** 12 sources fetched and verified via delegated web research — SWRI wheel lineage (1979 Pentlands origin → Lee/Piggott 2001 revision → MacLean/Whisky Magazine consumer wheel; **no 2022 revision exists** — earlier citation corrected) · SMWS 12 flavour profiles (verbatim, via smws.com + th.smws.com) · Council of Whiskey Masters full Scotch-lineage + Bourbon wheels · Distiller 14-point flavor-profile mechanism (structure confirmed; per-category lists bot-blocked, cited as structure only) · Cocktail Wonk hogo/ester + VinePair rum axis map (grassy/funky ↔ sweet/fruity/oaky)
**Amendment (founder-confirmed):** starter 8→**10**: +Honey, +Apple & Pear, +Tropical Fruit (top cross-source misses; Tropical Fruit = the rum-funk axis) · −Leather, −Pepper (demoted to families — low-frequency/high-expertise) · Oak/Wood synonym duplication resolved (family = "Aged & Woody") · families now 7: Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain
**Artifacts:** 1.1 spec amended (lexicon rows + `flavor-lexicon.json` note + open question #3) with dated post-audit note; stamp retained
**Bonus for BG2:** families recreate both empirically useful axes (rum grassy/funky ↔ sweet/fruity/oaky; whisky distillery ↔ cask character) — 3.1 can compute leanings from groupings, not just tag counts

### 2026-07-31 — Palate derivation thresholds locked (Freya)

**Agent:** Freya · **Trigger:** founder concern — entry-count thresholds felt inconsistent
**Audit finding:** all upstream artifacts (brief, trigger map, personas, scenario 03) consistently say **~10 entries**; the apparent drift came from un-named roles in my Step 13 proposal
**Policy locked (founder-confirmed):** **PATTERN FLOOR = 3** (internal derivation rule — no "you keep loving X" claim without ≥3 supporting entries; never user-facing as a number) · **FULL VIEW = 10** (page-level completeness anchor — the only threshold user-facing copy mentions; matches all upstream artifacts, nothing upstream changes) · **Observations always allowed** (counts phrased as counts at any level — "2 of your 5 pours had vanilla")
**States:** 1–2 entries → near-empty honest state · 3–9 → floor-passing patterns framed as emerging · 10+ → full view (every claim still floor-checked)
**Consistency rule:** user-facing copy only ever references ~10; "3" exists only in derivation logic and specs

### 2026-07-31 — Validation: 2.3 Edit Entry audited + Scenario 02 trio complete, PASS (Freya)

**Agent:** Freya · **Mode:** [V] Validate steps 01–10 with full trio cross-page audit
**Result:** Zero critical, zero warnings. 21/21 registry, 100% sketch coverage, 7/7 links, **8/8 round-trip contracts verified** (context preservation, entry-ID-in, save re-read, activity ordering, 1.1 subsumption, error vocabulary, copy parity, field ownership). Trio synthesis: 2.1 (14/14) · 2.2 (18/18) · 2.3 (21/21) — **Scenario 02 fully specified and validated**
**Artifacts:** audit stamp added to `2.3-edit-entry.md`; report + trio synthesis appended to `_progress/validation-report.md`
**Next:** Scenario 03 — 3.1 Your Palate (honest-teaser question first; 3.1 triggers born-global chrome extraction)

### 2026-07-31 — 2.3 Edit Entry specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify steps 01–09, Suggest gates, all confirmed
**Key decisions:** 21-object registry at birth (100% coverage) · no conditional sections (sparse inverts on the edit surface — absence is editable, not hidden) · Save never disabled (disabled-until-dirty teaches doubt) · unset sliders stay unset in edit (no fabricated data) · type re-key clears origin visibly, SR-announced · no autosave/undo/change-summary · no distillery picker in edit (plain name field) · copy parity rule with 2.2 (byte-identical strings)
**Artifacts:** full spec in `2.3-edit-entry.md`; DS: chip-group + slider edit modes (**three-mode family complete**), `verdict-selector.md` extracted (locked vocabulary, 4 contexts), `text-field.md` extracted (3 variants), action-bar single-action variant; index + candidates updated
**Status:** 2.3 → `specified` — **Scenario 02 fully specified** (2.1 ✅ validated · 2.2 ✅ validated · 2.3 pending validation). Next: [V] Validate scenario trio (cross-page: round-trip contracts + 2.1 ordering amendment)

### 2026-07-31 — 2.3 Edit Entry wireframed; 2.1 ordering amended (Freya)

**Agent:** Freya · **Mode:** Flow C ASCII, v1 confirmed with one founder amendment
**Key decisions:** layout mirrors 2.2's verification-order (not 1.1's capture-order) · Cancel in header, Save alone in pinned bar · verdict becomes in-flow selector · logged date read-only (anchor in time) · type re-keys origin (1.1 adaptive rule, edit mode) · dirty-exit: one quiet confirm, unchanged exits instantly · save confirmation = 2.2 re-render, no toast
**Founder amendment:** save bumps the entry in 2.1 — catalog orders by **most recent activity** (created *or* last revised), enabling "re-tasted last week" retrieval; displayed logged date stays the original. 2.1 spec amended in five places with a dated post-audit note (stamp retained; trio validation will re-verify)
**Artifact:** `Sketches/2.3-edit-entry-ascii-v1.md`
**Status:** 2.3 → `wireframed`. Next: [P] Specify 2.3

### 2026-07-31 — 2.3 Edit Entry page definition (Freya)

**Agent:** Freya · **Mode:** Suggest steps 08–15, all confirmed
**Key decisions:** purpose = "keep the record true" (correction + enrichment, one surface; full correctability — no field-picking) · single doorway (2.2 Edit only; no list shortcuts, no deep links) · edit is surgical: pre-filled stability, explicit save the only mutation, calm cancel · owns notes + price fields (1.1 deliberately collects neither) · edit mode completes the chip-group/slider three-mode family · sparse entries open empty-but-editable · no delete / version history / re-log prompts
**Open for wireframe:** save confirmation = 2.2 re-render alone vs. brief toast; Save/Cancel action-bar arrangement
**Status:** 2.3 → `discussed` (definition written to `2.3-edit-entry.md`; boilerplate replaced). Next: ASCII wireframe iteration

### 2026-07-31 — Validation: 2.2 Entry Detail audited, PASS (Freya)

**Agent:** Freya · **Mode:** [V] Validate steps 01–10
**Result:** Zero critical, zero warnings — clean by construction (registry-at-birth and honest-count lessons applied). 18/18 registry coverage, 100% sketch coverage, 5/5 links, Step 09 cross-page PASS across three specified pages
**Artifacts:** audit stamp added to `2.2-entry-detail.md`; report appended to `_progress/validation-report.md`
**Next:** 2.3 Edit Entry (steps 08–15)

### 2026-07-31 — 2.2 Entry Detail specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify steps 01–09, Suggest gates, all confirmed
**Key decisions:** Object Registry at birth (18 objects, honest count, 100% coverage) · read mode added to chip group + slider (one family, capture/read/edit — 2.3 completes it) · Action Bar extracted at birth (drill-in bottom chrome; global bar hides on drill-in) · `space-2xl` detail-section pattern (reading scans wider than filling) · identity block never truncates · ERR_ENTRY_NOT_FOUND quiet error · handoff contracts: →2.3 re-read on return, →4.1 entry ID only, →3.1 parent-agnostic
**Artifacts:** full spec in `2.2-entry-detail.md`; DS: `slider.md` (extracted, second use), `action-bar.md` (new), chip-group read mode extension, `00-design-system.md` index + `space-2xl` pattern row
**Status:** 2.2 → `specified`. Next: 2.3 Edit Entry (owns notes + price fields); then [V] Validate scenario trio

### 2026-07-31 — 2.2 Entry Detail wireframed (Freya)

**Agent:** Freya · **Mode:** Flow C ASCII, v1 confirmed without revision
**Key decisions:** global bottom bar hides on drill-in (contextual action bar: Share · Edit) · centered identity block (the "label" moment) · read-only chip/slider rendering (one component family, read mode) · notes above details · sparse entries omit whole sections
**Artifact:** `Sketches/2.2-entry-detail-ascii-v1.md`
**Status:** 2.2 → `wireframed`. Next: [P] Specify 2.2

### 2026-07-31 — 2.2 Entry Detail page definition (Freya)

**Agent:** Freya · **Mode:** Suggest (steps 08–15), founder-confirmed at each step
**Work:** Page creation for step 2.2 — routing (concept-first), name kept ("Entry Detail" = read mode of the record 2.3 edits), purpose ("restore the memory completely… and act on it"), single entry point (row tap from 2.1; future 3.1 link flagged, parent-agnostic contract), evolved mental state ("is this the one?" / "the archive is wrong"), dual outcome
**Key decisions:**
- Design principle recorded: **a correctable record is a trustworthy record** — edit affordance visible + calm, not menu-buried
- **No delete in v1** — wrong entries corrected, Disliked entries must survive; flagged honestly and confirmed through the chain
- This page's spec will be the canonical "what an entry IS" — full 1.1 shape + 2.3 enrichment fields (notes, price)
- Two calm actions only: Edit (this scenario) + Share (Scenario 04's engine mounts here, unused in 02)
- Bottom-bar presence on detail pages deferred to layout (drill-in pattern candidate)
**Status:** 2.2 remains `discussed` — next transition `wireframed`
**Next:** Wireframe 2.2, then [P] Specify; then 2.3 Edit Entry

### 2026-07-31 — 2.1 Home / Catalog validated (Freya)

**Agent:** Freya · **Mode:** [V] Validate (steps 01–10)
**Result:** ✅ PASS — 0 critical, 2 warnings, both fixed: ① 1.1 Object Registry stale ▸ flags after chip-group extraction (now 🔁 links) ② wireframe/spec row-treatment contradiction (refinement note added to wireframe file)
**Highlight:** Step 09 cross-page consistency ran live for the first time — verdict vocabulary, icon language, chip-group modes, quiet-chrome typography all consistent across 1.1 ↔ 2.1
**Artifact:** `_progress/validation-report.md` (2.1 report appended)
**Next:** 2.2 Entry Detail; re-validate 2.1+2.2+2.3 together once scenario trio complete

### 2026-07-31 — 2.1 Home / Catalog specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify (steps 01–09), founder-confirmed at every gate; validation lessons from 1.1 baked in (registry included at birth, full property tables, token-clean)
**Work:** Complete specification: 5 sections, 14 objects with IDs + Object Registry (100%), EN content (incl. empty/no-results/read-error copy), interactions, 5 page states + component states, spacing objects + typography on adopted scales
**Key decisions:**
- **Parked questions resolved:** empty-catalog edge → land on 2.1 with log-prompt empty state (no routing magic); global nav → bottom bar (Catalog · ＋ Log · Palate), settings via ⚙ only
- Launch-routing rule finalized: first-ever open → 1.1; entries exist → 2.1; empty catalog → 2.1 empty state
- Row anatomy refined: full-width hairline-separated rows (supersedes wireframe's boxed-row markers — calm density at 500+ entries)
- Query-state persistence scoped: survives in-app navigation, NOT app relaunch (fresh launch = calm default)
- Search scope: name, origin, flavor tags, expression; notes join when 2.3 lands (open question #5)
**Design system event:** 🔁 **chip group extracted** on second use → `D-Design-System/components/interactive/chip-group.md` (three modes documented); 1.1 spec updated to reference it; 2 new spacing patterns extracted (search↔filter unit, dense list rows); born-global chrome flagged (header/bottom-bar/log-button formalize when 3.1 references them)
**Artifact:** `2.1-home-catalog/2.1-home-catalog.md`
**Status:** 2.1 → `specified`. Next: 2.2 Entry Detail (then 2.3 Edit Entry — owns notes + price fields); optional [V] Validate 2.1

### 2026-07-31 — 2.1 Home / Catalog wireframed (Freya)

**Agent:** Freya · **Mode:** Flow C ASCII wireframe, v1 confirmed with no revisions
**Work:** Section stack + layout for the dual-job page (front door + recall surface)
**Key decisions:**
- **Global nav settled:** bottom bar — Catalog · (＋ Log) · Palate; settings NOT a tab (gear in header, sole door to 5.1)
- Two-jobs tension resolved spatially: search gets the top, log gets the thumb
- Verdict filter = icon-only chip row reusing 1.1's save-bar icon language; Disliked first-class
- Row anatomy: name / type·origin·date / verdict icon; flavor tags deferred to 2.2
- No sort/tag-filter/date-facets v1 (force-less until recall-in-practice proves need)
**Cross-page note:** 2.3 Edit Entry owns notes + price fields (1.1 capture deliberately collects neither)
**Artifact:** `Sketches/2.1-home-catalog-ascii-v1.md`
**Status:** 2.1 → `wireframed`. Next: [P] Specify 2.1

### 2026-07-31 — 2.1 Home / Catalog page definition (Freya)

**Agent:** Freya · **Mode:** Suggest (steps 08–15), founder-confirmed at each step
**Work:** Page creation for step 2.1 — routing (concept-first, same as 1.1), name kept dual ("Home / Catalog" — front door + recall surface), purpose ("prove the record works" + BG0 guardrail clause), 3 entry points (returning launch / post-save from 1.1 / back-from-detail with preserved search+scroll), page-level mental state, dual outcome, no variants
**Key decisions:**
- Launch routing rule: first-ever open → 1.1; any open with entries → 2.1 (no splash, no gate)
- Verdict symmetry asserted as requirement: Disliked is a first-class filter target ("never again" retrievability, Drew fear #4 / Cole blind re-recommending)
- Scope guardrails recorded: no discovery content, no social surface, no palate teaser (3.1's job); calm/feed-free/badge-free is a requirement
- **Inherited contracts from validated 1.1 spec recorded:** most-recent-first list order, fixed verdict vocabulary (Disliked·Fine·Liked·Loved), entry data shape, global nav undecided (settle at layout)
**Open edge deferred to States:** returning user + empty catalog → land here with log-prompt empty state (Freya instinct, founder to confirm)
**Status:** 2.1 remains `discussed` — next transition `wireframed`
**Next:** Wireframe 2.1 (ASCII iteration), then [P] Specify; then 2.2 Entry Detail, 2.3 Edit Entry

### 2026-07-31 — 1.1 Log Flow validated (Freya)

**Agent:** Freya · **Mode:** [V] Validate (steps 01–10)
**Result:** ✅ PASS — 1 critical (missing Object Registry + 18→21 object miscount it exposed), 5 warnings; all fixed in-spec with founder approval
**Fixes applied:** Object Registry added (21 objects, 100% coverage, spacing objects first-class) · verdict buttons expanded to full property tables · slider renamed `log-flow-slider-smooth-punchy` · sub-sketch nav pair added · pixel restatements removed (platform minimums reframed)
**Accepted deviations (documented in-spec):** ASCII wireframe as linked `.md` (project sketch format); Overview merging User Situation + Page Purpose (current template structure)
**Artifact:** `_progress/validation-report.md`
**Next:** Scenario 02 — 2.1 Home/Catalog (Suggest mode); re-validate cross-page consistency once 02 specs exist

### 2026-07-31 — 1.1 Log Flow specified (Freya)

**Agent:** Freya · **Mode:** [P] Specify (steps 01–09), founder-confirmed at every gate
**Work:** Full page specification compiled from page definition + wireframe: basics, 6 layout sections, 18 objects with IDs, EN content, interactions, page + component states, validation philosophy, spacing objects + typography tokens, final spec document
**Founder-driven changes during specification:**
- **Type chips lead Identity** — one tap filters distillery list AND loads origin set; naming rule: *type names the liquid, origin names the place* ("American" rejected as geographic)
- **Verdict expanded to 4 points** (Disliked · Fine · Liked · Loved) — founder identified the missing middle ("OK but wouldn't seek out again"); even scale forces a lean; each verdict encodes a recall-time action
- **Taxonomy v1 advised by Freya, confirmed:** Scotch→region · Bourbon/Rye/Am. Single Malt→state (optional) · Rum→country + Agricole chip · Irish/Japanese/Canadian→country pre-selected · World/Other→country
- **Third slider:** smoky↔clean → smooth↔punchy (universal axis; smoke lives in flavor tags)
- **Post-save landing resolved:** Home/Catalog (2.1) with new entry at top; "Log another" cut as scope creep
- **Validation philosophy:** nothing required, save never blocks; only error is `ERR_ENTRY_WRITE_FAILED`
**Artifacts:**
- `1.1-log-flow.md` — complete specification (18 objects, 4 page states, data artifacts owned: `distilleries.json`, `flavor-lexicon.json`, `origin-options.json`; open questions: tablet layout + dark palette values → Phase 6)
- `Sketches/1.1-log-flow-ascii-v1.md` — wireframe updated to v1.1 (matches spec)
- `D-Design-System/00-design-system.md` — spacing + type scale pixel values ADOPTED (8px grid); first spacing patterns extracted (space-xl/xl sections, space-sm label pairs, space-xs chips, space-zero pinned chrome)
**Design system check:** component library still empty — chip group (3 behaviors), bipolar slider, pinned action bar, distillery picker flagged ▸ as extraction candidates on second use (expected: 2.3 Edit Entry)
**Status:** 1.1 → `specified`. Next: Scenario 02 (2.1 Home/Catalog — recall surface, next P1), or [V] Validate the 1.1 spec

### 2026-07-30 — 1.1 Log Flow wireframed (Freya)

**Agent:** Freya · **Mode:** Suggest (steps 08–15 + Flow C ASCII wireframe, founder-confirmed at each gate)
**Work:** Page definition confirmed (name, purpose, 2 entry points, mental state, dual outcomes, no variants) → ASCII wireframe iterated to v1 and confirmed
**Key decisions:**
- Verdict bar pinned at bottom = the save action (3-point scale; designer question #1 resolved spatially)
- **Two-layer identity after founder challenge:** original "suggestions from catalog + common bottles" rejected (empty beginner catalog; no purchased bottle data) → distillery/brand via bundled offline chip list (finite open dataset) + optional expression text; **save never blocks on name** — skip both and entry saves as type+origin+date, enrichable later via Edit Entry (2.3)
- Origin locked until type chosen; no photo/ABV/price fields (no driving force)
**Artifacts:** `Sketches/1.1-log-flow-ascii-v1.md` (confirmed layout + decisions + deferred data artifacts: distillery list, flavor lexicon, origin option sets)
**Open decision deferred to specification:** post-save landing (Home/Catalog vs. on-page saved state)
**Status:** 1.1 → `wireframed`. Next: full specification ([P] Specify), then Scenario 02.

### 2026-07-29 — Phase 4 started: 1.1 Log Flow page definition (Freya)

**Agent:** Freya (WDS Designer) · **Mode:** Suggest (steps 08–15), founder-confirmed at every step
**Work:** Page creation for step 1.1 Log Flow (New Entry) — routing (concept-first, no sketch yet), name/slug confirmed from Phase 3, purpose, entry points (cold open + Home primary action; deep links excluded), page-level mental state (triad + 3 arrival questions), dual desired outcome, no variants (zero telemetry forbids A/B), structure written to `1.1-log-flow.md`
**Key decisions:** Verdict gesture confirmed as the save action (designer question #1 resolved in structure); scope-creep guardrails recorded (no education content, no share-on-save, no palate teaser on this page); interrupted-draft resume classed as a page *state* for the specification step, not an entry point
**Status:** 1.1 remains `discussed` — next transition is `wireframed` once a sketch/ASCII layout exists
**Next:** Wireframe 1.1, or go straight to full specification ([P] Specify)

### 2026-07-29 — Phase 3 complete: UX Scenarios (Saga)

**Agent:** Saga (Scenario Outline) · **Mode:** Suggest (founder-approved at Step 2 checkpoint — small-scale project, 7 views) · **Path:** Context load → scope analysis → strategic context chains → scenario plan → 5 outlines → overview → quality review, founder-confirmed at every gate
**Scenarios:** 5 scenarios covering 7 views (100% coverage, no repetition)
**Quality:** Excellent — all 5 scenarios scored 7/7 completeness, 7/7 quality, 7/7 mistakes avoided, 4/4 best practices
**Design intent:** Suggest (S) for all 5 scenarios — agent proposes step by step, founder confirms each; saved as `design_intent: S`, `design_status: not-started` in each scenario frontmatter

**Scenario plan (approved):**
1. **01 Drew Logs the Pour** ⭐P1 — BG0 engine; Log Flow; verdict as closing gesture inside the <60s budget
2. **02 Cole Proves the Record** ⭐P1 — BG1 recall at depth; Home/Catalog → Entry Detail → Edit Entry
3. **03 Drew Meets His Palate** P2 — BG2; derived view + honest pre-10-entries teaser state
4. **04 Drew Shares, Frida Acts** P2 — BG3+BG4; friend artifact and AI prompt as equal first-class targets; Frida served entirely as receiving-end artifact, zero screens of her own
5. **05 Cole Protects the Record** P3 — BG1 durability guardrail; discoverable-without-nagging backup export/import

**Key decisions:**
- **Site classified Dynamic App** → Storyboard format, with Screen Flow reserved for the two multi-step processes (log flow, backup import)
- **Edit Entry assigned to Scenario 02** (recall → detail → correct is one job) rather than its own scenario
- **Single-view sunshine paths for 01/03/04/05** — minimum viable steps; tag taps, slider nudges, verdict gesture, teaser state, artifact preview, export/import all documented as storyboard items within page specs, not separate steps
- **All 5 Phase-2 designer questions routed** into specific scenarios (verdict gesture → 01; share artifact text + share-to-AI placement → 04; pre-10 palate state → 03; backup discoverability → 05); routing table added to `00-ux-scenarios.md`
- **Trigger component added to every mental state** during quality review (checklist requires Trigger/Hope/Worry triad; outlines initially carried Hope/Worry only)

**Artifacts created:**
- `C-UX-Scenarios/00-ux-scenarios.md` — Scenario index: summary table, per-scenario links, 7/7 page coverage matrix, designer-question routing, page index
- `C-UX-Scenarios/01-drew-logs-the-pour/01-drew-logs-the-pour.md` — Scenario 01 outline
- `C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` — Step 1.1 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/02-cole-proves-the-record/02-cole-proves-the-record.md` — Scenario 02 outline
- `C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` — Step 2.1 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md` — Step 2.2 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md` — Step 2.3 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/03-drew-meets-his-palate/03-drew-meets-his-palate.md` — Scenario 03 outline
- `C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md` — Step 3.1 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/04-drew-shares-frida-acts/04-drew-shares-frida-acts.md` — Scenario 04 outline
- `C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md` — Step 4.1 page boilerplate (+ `Sketches/`)
- `C-UX-Scenarios/05-cole-protects-the-record/05-cole-protects-the-record.md` — Scenario 05 outline
- `C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md` — Step 5.1 page boilerplate (+ `Sketches/`)

**Verification:** 5 scenario outlines + 7 step files + index = 13 documents; all overview links verified against the file tree; every scenario cites Trigger Map driving forces per the Phase-2 downstream rule; every page folder has its `Sketches/` subfolder.

**Next:** Phase 4 — UX Design (`wds-4-ux-design`, Freya). Design loop starts from step 1.1 (Log Flow — the engine, designed first).

### 2026-07-29 — Phase 2 complete: Trigger Mapping (Saga)

**Agent:** Saga (Trigger Mapping) · **Path:** Documentation synthesis (validated brief + platform requirements) through all five workshops, founder-confirmed at each gate
**Personas:** 3 — 🌱 Drew the Developing Enthusiast (Primary; founder is user zero), 📚 Cole the Collector (Secondary), 💬 Frida the Friend (Tertiary; never installs the app)
**Business Goals:** 5 qualitative objectives, priority-ordered: ① low-friction logging (THE ENGINE) ② recall works ③ meaningful palate view ④ share-out used (both paths) ⑤ organic adoption signal

**Key decisions:**
- Objectives kept deliberately **qualitative** for MVP (no numeric thresholds) — founder decision; documented in-line so it isn't mistaken for an omission
- Objective priority confirmed: friction leads; recall is the purpose it serves
- Primary user range **split into two personas** (Drew vs. Cole) — different driving forces
- Founder identified as Drew (user zero) — strongest evidence base; Cole and Frida inferred, flagged as future-research gaps
- Persona renamed from "Dev" to **"Drew"** to avoid collision with the BMAD Developer role
- Driving forces mapped: 8 positive + 11 negative; 6 ranked critical (friction #1, fear of loss #2, jargon exclusion #3, blind re-buying #4, paywall/noise resentment #5, vague shares #6)
- Feature impact: 10 v1 features scored vs. persona forces → 7 Must Have (share-out 11, verdict 9, capture/catalog/palate/share-to-AI 8, no account wall via Primary High), 3 Consider (backup, zero-telemetry, origin pickers), 0 Defer
- Numbering deviation: Feature Impact = 05, Key Insights = 06 (workflow default reversed) — consistent across all links
- Design focus statement confirmed: design every flow for the moment of the pour

**Artifacts created:**
- `B-Trigger-Map/00-trigger-map.md` — Hub with mermaid diagram (5 goals → platform → 3 personas → 3×6 drivers), flywheel, focus statement
- `B-Trigger-Map/01-business-goals.md` — Vision (exact), objectives, flywheel, metrics alignment
- `B-Trigger-Map/02-drew-the-developing-enthusiast.md` — Primary persona (full BEFORE/AFTER, champion evolution)
- `B-Trigger-Map/03-cole-the-collector.md` — Secondary persona (validation strategy, adoption path)
- `B-Trigger-Map/04-frida-the-friend.md` — Tertiary persona (organic recognition path, zero-install constraint)
- `B-Trigger-Map/05-feature-impact-analysis.md` — Scoring, tiers, rationale, 5 designer questions
- `B-Trigger-Map/06-key-insights.md` — Strategic implications, design implications per surface, known gaps

**Verification:** 13-dimension quality check passed; mermaid machine-validated (12 nodes, 11 connections, 4 classDefs); 36 cross-links all bidirectional and resolving.

**Next:** Phase 3 — UX Scenarios (`wds-3-scenarios`). Rule for downstream: every scenario must cite a driving force from the trigger map.

### 2026-07-29 — Phase 1 complete: brief validated, Platform Requirements produced (Saga)
- **Brief validation:** All sections complete and high-quality; brief stands **unchanged** — conflicts lived in the stack doc, not the brief. No refinement edits needed.
- **Conflicts found & resolved (validation findings):**
  - F1 backend contradiction (brief: local-only vs stack: Convex+auth) → **Honor the brief: local-only v1**, Convex/Better Auth deferred
  - F2 telemetry (brief: none vs stack: Sentry+PostHog) → **Strict zero telemetry**; store crash reports only
  - F3 web surface (stack has TanStack Start/Vercel; brief is mobile-only) → **Mobile-only v1**, web deferred
  - F4 backup (brief: user's own Drive/iCloud) → share-sheet export/import, no OAuth, no app server
  - F5 TravelSync residue (authz roles, conflict policies, calendar, email) → out of scope for this product
- **Output:** `A-Product-Brief/02-platform-requirements.md` (status: ready)
- **Index updated:** `A-Product-Brief/00-product-brief.md` documents table
- **Routing:** Phase 2 — Trigger Mapping (`wds-2-trigger-mapping`) enabled per outline (strategic_analysis: full)

### 2026-07-28 — Project initialized (Phase 0)
- Type: greenfield
- Complexity: complex (mobile app — iOS + Android)
- Tech stack: Custom approved stack — TypeScript 7 / Turborepo / Expo (React Native) / TanStack Start / Convex; offline-first SQLite + outbox
- Component library: custom-hybrid (shadcn/ui web, Uniwind + project-owned native), design system enabled
- Strategic analysis: Full Trigger Map (Phase 2 enabled)
- Existing materials: Product Brief (ready, 2026-06-23), Technology Stack (approved, 2026-07-26)
- Routing decision: Hand off to Saga (fresh context) for Phase 1 — validate/refine brief, then Platform Requirements

---

## About This Folder

- **This file** — Single source of truth for project progress
- **agent-experiences/** — Compressed insights from design discussions (dated files)
- **wds-project-outline.yaml** — Project configuration from Phase 0 setup

**Do not modify `wds-project-outline.yaml`** — it is the source of truth for project configuration.
