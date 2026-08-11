# Extract: UX Scenarios 01 & 02 — PRD Raw Material

**Source files (read in full):**
- `design-artifacts/C-UX-Scenarios/00-ux-scenarios.md` (scenario overview + global conventions)
- `01-drew-logs-the-pour/01-drew-logs-the-pour.md` (scenario 01 outline)
- `01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md` (page spec 1.1)
- `02-cole-proves-the-record/02-cole-proves-the-record.md` (scenario 02 outline)
- `02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` (page spec 2.1)
- `02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md` (page spec 2.2)
- `02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md` (page spec 2.3)

ASCII sketches not consulted — main specs were unambiguous on all extracted points.

**Product:** forgetfuldrinker — mobile (Expo/React Native, iOS+Android), local-first, offline-always, zero telemetry, no account/auth, no onboarding gate, EN-only v1, dark-mode baseline, mobile-only v1 (tablet deferred).

---

## 0. Scenario Overview (00-ux-scenarios.md)

### Full scenario list

| ID | Scenario | Persona | Pages | Priority | One-line summary |
|----|----------|---------|-------|----------|------------------|
| 01 | Drew Logs the Pour | 🌱 Drew (Primary) | 1 (Log Flow) | ⭐ P1 | Capture the in-hand pour completely (name, spirit type, origin, flavor tags, intensity sliders, verdict) in <60s, one-handed, without typing — THE ENGINE (BG0). |
| 02 | Cole Proves the Record | 📚 Cole (Secondary) | 3 (Catalog, Detail, Edit) | ⭐ P1 | Retrieve a months-old dram from a hundreds-deep catalog by search + verdict filter; read the fully restored memory; correct a stale detail — validates recall (BG1) at max depth. |
| 03 | Drew Meets His Palate | 🌱 Drew | 1 (Your Palate) | P2 | At ~10 entries, recognition of his own palate + vocabulary to say why (BG2) — honest teaser state before ~10 entries. |
| 04 | Drew Shares, Frida Acts | Drew → 💬 Frida (Tertiary, zero installs) | 1 (Share-Out Flow) | P2 | Share a self-contained plain-text WhatsApp artifact (name, verdict, flavor, origin) while the glass is in hand (BG3 + BG4). |
| 05 | Cole Protects the Record | 📚 Cole | 1 (Settings / Data) | P3 | Discoverable, unprompted backup export to user's own Drive via OS save sheet; restore via document picker (durability guardrail for BG1). |

**Site type:** Dynamic App (mobile, local-first, offline-always). **Coverage:** 7/7 views.

### Global UX conventions (from overview + cross-page contracts)

- Verdict is the closing gesture of capture, not an added step (Phase-2 designer question #1).
- Verdict vocabulary is locked product-wide: **Disliked · Fine · Liked · Loved** (even 4-point scale, founder-confirmed — forces a lean; "Fine" is the founder-identified middle).
- Verdict icons locked: 👎 Disliked · 😐 Fine · 👍 Liked · ⭐ Loved.
- Zero telemetry (forbids A/B variants), no account wall, offline-always (no loading states anywhere; no pull-to-refresh over a local store).
- Backup must be discoverable without nagging; Palate view shows an honest teaser before ~10 entries (not hidden).
- Catalog ordering: most-recent-**activity**-first (created OR last revised; an edit save bumps the entry to top; displayed logged date stays the original).
- Global chrome: bottom bar = Catalog · ＋ Log · Palate; settings via ⚙ in the top header. Bottom bar hides on drill-in pages (2.2, 2.3), replaced by a contextual action bar.
- Launch routing rule: first-ever open → 1.1 Log Flow; open with entries → 2.1 Populated; open with empty catalog → 2.1 Empty state.
- Single-error precedent: factual, actionable, blame-free error copy (no "Oops", no exclamation marks).
- Accessibility floor: tap targets ≥ Apple HIG 44×44pt / Material 48×48dp; WCAG AA 4.5:1 content contrast on dark baseline; muted hint text ≥ 3:1 and never sole carrier of meaning; color never the sole signal; prefers-reduced-motion respected.

---

## 1. Page Spec 1.1 — Log Flow (New Entry)

**Scenario 01 — Drew Logs the Pour.** Persona: 🌱 Drew (Primary). BG0 Low-Friction Logging (THE ENGINE, Priority #1).

### Purpose
Capture the pour in the glass right now — completely enough to find it weeks later — in <60 seconds, one-handed, low light, **without typing a word**. Typing always optional, never a gate. Route: Expo Router `/log/new` (confirm Phase 5).

### Data model implied (entry record — fields created here)
- **Spirit type** (single-select enum): Scotch · Bourbon · Rye · Rum · Irish · Other (+ expands: American Single Malt · Japanese · Canadian · World Whisky).
- **Distillery/brand** (selection from bundled offline `distilleries.json`, type-filtered; own previously-used distilleries pinned above; "Other" → inline free text ≤80 chars). Optional.
- **Expression/bottling** (free text ≤80 chars, optional; own-catalog autocomplete row above keyboard, hidden when catalog empty).
- **Name** (derived: `{Distillery/brand} {Expression}`; fallback `Untitled {Type}` when both skipped).
- **Origin** (single-select, adaptive option set keyed to type): Scotch→region (Islay · Speyside · Highlands · Lowlands · Campbeltown · Islands); Bourbon/Rye/Am. Single Malt→state (Kentucky · Tennessee · Indiana · Other US, optional); Rum→country + "Agricole" style chip (Jamaica · Barbados · Guyana · Martinique · Venezuela · Panama · Other); Irish/Japanese/Canadian→country pre-selected by type (Ireland/Japan/Canada), tap to change; World/Other→free country choice.
- **Flavor tags** (multi-select, closed lexicon `flavor-lexicon.json` — no free-text tags v1): starter-10 = Smoke · Vanilla · Caramel (toffee, butterscotch) · Honey · Citrus · Apple & Pear · Tropical Fruit (banana, pineapple) · Dried Fruit · Spice (cinnamon, nutmeg, clove) · Oak (woody, toasted); "(+ more)" expands 7 grouped families inline: Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain. No selection limit. (Amended 2026-07-31: starter 8→10; Leather/Pepper demoted to families; Honey/Apple & Pear/Tropical Fruit added.)
- **Intensity sliders** (3 bipolar axes, each unset-by-default — skipped must never masquerade as neutral): Sweet↔Dry · Light↔Full · Smooth↔Punchy. Start hollow/dim; any touch sets value (goes solid). Never required.
- **Verdict** (REQUIRED — it IS the save): Disliked · Fine · Liked · Loved. Encoded meanings: Disliked=*never order again*; Fine=*wouldn't seek out, wouldn't refuse*; Liked=*happy to order again*; Loved=*seek out, recommend, share*.
- **Timestamp**: automatic and invisible at save; no manual date field.
- **NOT collected here (deliberate):** notes, price, photos, ABV — owned by 2.3 (notes + price) or excluded (photos/ABV/price guardrails).

### User actions → system responses
1. **Cold open app icon** → straight into capture (no splash, no account wall, no onboarding; cold start <2s). App icon IS the log button.
2. **Tap type chip** → selects; instantly ① pre-filters distillery picker, ② loads origin option set, ③ enables origin row. **Re-tap deselects** → resets distillery filter + origin (dependency cascade, instant and visible; stale combos unreachable).
3. **Tap "Other (+)"** → expands extra type chips inline (American Single Malt · Japanese · Canadian · World Whisky).
4. **Tap distillery field** → bottom-sheet chip picker: bundled offline list filtered by type, own catalog pinned on top; typing filters (optional); selection fills + dismisses in one tap; "Other" → inline free text ≤80 chars.
5. **Tap expression input** → keyboard; autocomplete row of own catalog above keyboard (hidden when catalog empty — no dead UI); Return/dismiss keeps text.
6. **Tap origin chip** → selects; re-tap deselects. Origin row is **disabled (dimmed, untappable) until type chosen** — dimming teaches order without blocking.
7. **Tap flavor chip** → toggles (selected = filled + checkmark glyph). "(+ more)" reveals grouped family rows inline — no navigation away.
8. **Touch/drag a slider** → sets value, slider goes solid. Unset stays hollow.
9. **Tap a verdict button** → haptic tick + write entry + ✓ morph on that button → navigate to Home/Catalog (2.1) with new entry visible at top. **Verdict IS the save: no separate Save button, no confirmation, no summary screen.**
10. **Tap ✕ discard** → empty draft: exit immediately, no dialog. Draft with any content: confirm dialog **"Discard this entry?" [Keep] [Discard]**. OS back gesture identical.
11. **OS background/kill** → draft persists locally (every interaction writes to local draft immediately, SQLite); silent resume restores byte-for-byte; no "welcome back".

### States
- **Fresh draft (default):** all unset; origin dimmed; sliders hollow.
- **Resumed draft:** prior values restored exactly; silent continuity.
- **Saving:** verdict button → "✓ Saved" morph + haptic; inputs freeze (~instant local write); transitions immediately to 2.1.
- **Write error:** entry held in memory; notice on verdict bar: **"Couldn't save — free up space and tap again."** (single error `ERR_ENTRY_WRITE_FAILED`); draft intact; retry verdict tap; discard still available.
- **Deliberately absent:** Loading (offline-always — nothing waits on network; **no spinners anywhere on this page, hard rule**), Empty (a capture form IS the empty state).

### Validation / required vs optional
- Nothing required except the verdict (which is the save action itself). Save never blocks.
- Only constraints: ≤80 chars on the two free-text fields (distillery "Other" text, expression). No format rules.
- Origin disabled until type chosen (soft ordering, not a validation gate).

### Exact copy (contractual)
- Header title: "New Entry" · Discard: "✕" (a11y label "Discard entry")
- "What kind of spirit?" · chips: Scotch · Bourbon · Rye · Rum · Irish · Other (+)
- Distillery label "Distillery or brand", placeholder "Tap to choose — or skip"
- Expression placeholder "Which bottling? (optional)"
- "Where's it from?" · origin sets as above
- "What do you taste?" · starter-10 + "(+ more)" expander
- Slider poles: "Sweet"/"Dry", "Light"/"Full", "Smooth"/"Punchy"
- Verdict bar: "Disliked" 👎 · "Fine" 😐 · "Liked" 👍 · "Loved" ⭐ (screen-reader labels "Save entry as Liked" etc.)
- Discard confirm: "Discard this entry?" [Keep] [Discard]
- Write error: "Couldn't save — free up space and tap again."

### Edge cases / integrity rules
- Type change/deselect cascades visibly to distillery filter + origin; stale type/origin combos unreachable.
- Entries saved under older taxonomy versions preserved as-is, never silently migrated.
- Verdict-button ✓ morph respects prefers-reduced-motion (instant swap).
- Haptics: single light tick on verdict tap (+ chip selection if cheap); respects OS haptic settings.
- Performance budget: entry <60s end-to-end; cold start <2s; every interaction local and instant.
- Scope-creep guardrails (recorded, must NOT appear): no education content, no share prompt on save, no palate teaser, no photo/ABV/price fields, no "Log another" affordance.

### Data artifacts to compile at build (owned by this spec)
1. `distilleries.json` — bundled offline list per spirit type, open sources, finite/stable.
2. `flavor-lexicon.json` — full tag set grouped by family (starter-10 + 7 families), plain-language chip faces with real-vocabulary subtitles (e.g. "Funky (overripe fruit)" / hogo).
3. `origin-options.json` — option sets per the taxonomy above (final lists reviewed at build).

### Cross-references
- Next: 2.1 Home/Catalog (post-save landing; new entry at top).
- 2.3 Edit Entry reuses this page's components in edit mode; is the deferred-name enrichment path.
- Chip group component extracted to DS on second use (2.1 verdict filter).

---

## 2. Page Spec 2.1 — Home / Catalog

**Scenario 02 — Cole Proves the Record (step 1 of 3).** Persona: 📚 Cole (Secondary — stress test). BG1 Recall That Works (Priority #2).

### Purpose
Prove the record works: surface one specific months-old dram — by name, flavor, origin, or verdict — in seconds, in a catalog hundreds deep, no network — while keeping "log the next pour" one tap away at all times. Root tab of the bottom bar.

### Data model implied
- Renders entries from the 1.1 entry shape: **name ({Distillery} {Expression}), type, origin, flavor tags, sliders, verdict, timestamp**, plus a **last-activity timestamp** (created OR last revised — updated by 2.3 saves) used for ordering. Row displays: name slot `{Distillery/brand} {Expression}` (e.g. "Ardbeg Wee Beastie"); meta slot `"{Type} · {Origin} · {Date}"` (e.g. "Scotch · Islay · 30 Jul" — displayed date stays the ORIGINAL pour date); verdict slot = icon.

### User actions → system responses
1. **Type in search field** ("Search name, origin, flavor…") → live-filters across **name, type, origin, flavor tags, expression** — local, instant, no submit/spinner; combines AND with verdict filter. ≤120 chars. (Amended 2026-08-01: **type added to search scope** so 3.1 leaning-row taps land on a visible, clearable query.)
2. **Tap ✕ search-clear** (visible only when text present) → empties field, restores filter-only list, dismisses keyboard.
3. **Tap verdict filter chip** ("All" default · 👎 · 😐 · 👍 · ⭐ — icons visible, words SR-only labels "Filter: Disliked" etc.) → applies instantly; re-tap a selected verdict chip → back to "All". Stays pinned while results scroll.
4. **Tap entry row** → 2.2 Entry Detail. No long-press, no swipe actions (edit lives in 2.2 → 2.3).
5. **Tap "Catalog" tab while active** → scrolls list to top.
6. **Tap ＋ (center log button, SR "Log a pour")** → 1.1 Log Flow (fresh draft).
7. **Tap "Palate" tab** → 3.1 Your Palate.
8. **Tap ⚙ (header, SR "Settings")** → 5.1 Settings / Data.
9. **Back from 2.2/2.3** → search text, filters, scroll position preserved.
10. **Empty catalog CTA [ Log a pour ]** → 1.1 (same destination as ＋).
11. **Empty catalog restore link "Restoring from a backup? Open Settings →"** → 5.1 deep link (restore-focused, State A); quiet text button beside/below CTA at reduced emphasis (text-sm). Added 2026-08-01 (founder ruling: restore discoverable exactly when catalog is empty).

### States
- **Populated (default):** most-recent-activity-first list; filter "All"; search empty.
- **Active query:** list live-filters; ✕ visible; chip selected; query state persists across 2.2/2.3 round trips.
- **No results:** **"No matches — try a different search or clear the filter."** + **[Clear search & filters]** (one tap = full recovery). ＋ still present ("not in the record" is a legitimate discovery).
- **Empty catalog:** heading **"Nothing here yet"**; body **"Log your first pour — it takes less than a minute."**; CTA [ Log a pour ]; restore link (above); ⚙ reachable.
- **Read error:** **"Couldn't load your record."** + **[Try again]**; retry; log action preserved.
- **Deliberately absent:** Loading (local+instant), transient error toasts, pull-to-refresh (a refresh gesture over a local store would be a lie).

### Validation / rules
- Search: free text ≤120 chars, no invalid states; malformed queries degrade to "no results", never crash (read-only integrity rule).
- Verdict filter is single-select with "All" as default/selected start.
- State persistence scope: search text + filter + scroll persist across in-app navigation only; NOT across app relaunch (fresh launch = fresh Populated state — deliberate calm, no stale queries).

### Verdict vocabulary here
- Filter chips use icons 👎😐👍⭐ with SR text labels only (no visible words by design). Rows show verdict icon. **Verdict symmetry: Disliked as retrievable as Loved — "never again" is first-class.** Row a11y announces verdict as word: "Ardbeg Wee Beastie, loved, Scotch, Islay, 30 July".

### Exact copy (contractual)
- Title "Your Record" · tabs "Catalog" / "Palate" · ＋ SR "Log a pour" · ⚙ SR "Settings"
- Search placeholder "Search name, origin, flavor…"
- Filter chips: "All" + four verdict icons (SR "Filter: Disliked" etc.)
- Empty state: "Nothing here yet" / "Log your first pour — it takes less than a minute." / [ Log a pour ] / "Restoring from a backup? Open Settings →"
- No-results: "No matches — try a different search or clear the filter." + [Clear search & filters]
- Read error: "Couldn't load your record." + [Try again]

### Performance (requirements, not hopes)
- Virtualized list; live filtering as in-memory local query; **60fps scroll at 500+ entries**; all queries read-only over local store.

### Scope guardrails (recorded, must NOT appear)
No discovery/recommendation content · no social surface · no palate teaser · calm/feed-free/badge-free is a requirement · no sort control, tag filter row, or date facets v1 · no pull-to-refresh.

### Cross-references
- Previous: 1.1 Log Flow (post-save landing contract: new entry visible at top; chip-group second use → DS extraction).
- Next: 2.2 Entry Detail (rows open here).
- 3.1 Your Palate (tab + leaning-row tap contract — query must be visible & clearable); 5.1 Settings/Data (⚙ + empty-state restore deep link); global chrome (header + bottom bar) is the reference implementation reused by 3.1; tab set final for v1: Catalog · ＋ Log · Palate.
- Open question (🟡): extend search scope to notes when 2.3 lands.

---

## 3. Page Spec 2.2 — Entry Detail

**Scenario 02 (step 2 of 3).** Persona: 📚 Cole. Route: Expo Router candidate `/entry/[id]`.

### Purpose
Restore the memory completely — every captured fact about this one pour, plus whatever he added later — so Cole can confirm "yes, this is the bottle I meant" and act on it. Design principle: **a correctable record is a trustworthy record.**

### Data model implied (full entry read view)
Verdict (icon+word) · name (fallback `Untitled {Type}`) · type · origin · logged date (`Logged 30 Jul 2026`) · flavor tags · 3 slider values (per-value conditional) · notes (long text, author line breaks preserved) · price paid (v1's only Details field). Receives **entry ID + return target**; never assumes Catalog as its only parent; loads fresh from local store (never trusts passed-in values).

### User actions → system responses
1. **Tap ← Back** → parent (2.1 in v1) with context preserved exactly (scroll, query, active verdict filter). Android system back identical.
2. **Tap ✎ Edit** → 2.3 with this entry loaded; on save/cancel in 2.3, returns here — 2.2 **re-reads and re-renders** on return.
3. **Tap ↑ Share** → OS share sheet with entry payload (2.2 owns entry point + handoff contract only; payload format/sheet/Frida-experience owned by 4.1).
4. **Long-press notes body** → copy notes text (OS-native selection) — supports share-without-app before 4.1 exists.
5. **No other interactions** — identity block NOT tappable (no hidden gestures); chips and sliders are read mode, non-interactive (no press state, no drag handler); price read-only.

### States
- **Default:** sections 3–6 absent when their data is absent (sparse-entry rule — **no empty furniture, no "Add notes!" CTAs**); only sections 1 (header), 2 (identity), 7 (action bar) guaranteed. Per-slider conditionality: each slider row renders only if that value exists.
- **Pressed:** standard press feedback on Back/Share/Edit; no navigation side effects until release.
- **Entry missing/corrupt:** full-page quiet error `ERR_ENTRY_NOT_FOUND` — **"This entry can't be found."** + Back action. Never blank page, never crash.
- **Long content:** chips wrap; notes scroll with page (one scroll — no nested scroll regions).
- **Load behavior:** local-only read, no spinner, renders instantly.

### Exact copy (contractual)
- Section labels: **"What I tasted" · "How intense" · "My notes" · "Details"** (first-person where it's his data; "Details" neutral).
- Action bar: **"Share" · "Edit"** (↑ and ✎ icons, equal width, calm styling — not primary-filled).
- Verdict words: Disliked · Fine · Liked · Loved (locked from 1.1).
- Untitled fallback: **"Untitled {Type}"** (never "Unknown", never blank).
- Logged date format: **"Logged 30 Jul 2026"**.
- Price row label: **"Price paid"** / value; currency symbol as entered, no formatting opinions.
- Entry-missing error: "This entry can't be found." + "Back".

### Verdict vocabulary here
- Identity block leads with verdict: 40dp verdict-colored icon + `text-xl` semibold verdict word — verdict dominance on arrival (answers "is this the one?"). Verdict icon decorative for a11y; the word carries meaning (never icon-only).

### Layout/structure rules
- 7 sections: Header (pinned, back only — no title text; entry's name is the title) · Identity Block (centered, dominant: verdict icon → verdict word → name `text-3xl` bold **never truncates** → `{Type} · {Origin}` → `Logged …`) · What I Tasted · How Intense · My Notes · Details · Action Bar (pinned 56dp: Share · Edit).
- Fill order inverted vs 1.1 on purpose: capture = experience-order; reading = verification-order (verdict + name first).
- Sections 3–5 render 1.1's components in read mode (one component family, three modes: capture/read/edit).
- Slider read mode: track + position dot, both endpoint labels, **no numeric value**; SR announces position as plain language ("Intensity: closer to Dry" / "midway between Light and Full") — never percentages, never "adjustable".
- Chips read mode (SR): announced as grouped list "Flavors: Smoke, Vanilla, Leather", not separate buttons.
- Responsive: 480dp max centered column on large phones; identity name scales text-3xl→text-2xl only to avoid truncation; **the identity block never truncates**; OS font scaling to 130%.

### Edge cases / out of scope (explicit)
- No delete affordance in v1 (founder-confirmed) — wrong entries get corrected; Disliked entries must survive.
- No tap-to-edit-anywhere / inline editing — all editing flows through 2.3 (one edit surface, one save path).
- No related-entries rail, no rating-history graphs, no bottle photo display.
- No swipe gestures, no pull-to-refresh, no long-press menus except notes copy.
- Excluded entry points: external deep links (share artifacts are plain text, deliberately don't link back), notifications (forbidden).

### Cross-references / handoff contracts
- From 2.1 (only v1 entry point) · → 2.3 Edit (entry ID in; save/cancel returns here; re-read on return) · → 4.1 Share-Out (2.2 passes entry ID; 4.1 owns payload) · → 3.1 Palate (future: may link insights to entries; `/entry/[id]` contract parent-agnostic).
- DS: drill-in header (extracted 2026-08-01), chip-group read mode, slider read mode, action-bar (pattern born on this page).

---

## 4. Page Spec 2.3 — Edit Entry

**Scenario 02 (step 3 of 3 — scenario completes on save).** Persona: 📚 Cole. Route: `/entry/[id]/edit`.

### Purpose
Keep the record true. Pre-filled, fully correctable version of everything an entry holds — stale price, wrong tag, changed verdict fixed in seconds; trust in the archive survives the fix. Design principle: **edit is a surgical act on a trusted record — intended change trivial, unintended change impossible.**

### Data model implied (this page OWNS notes + price)
- All 1.1 fields editable: verdict, name, type, origin, flavor tags, 3 sliders.
- **Owned here (1.1 deliberately collects neither): notes (multiline, line breaks preserved) and price paid (free-form currency, empty valid).**
- Logged date: read-only, never editable — the record's anchor in time.
- **Activity timestamp: updated on save** → bumps entry to top of 2.1 (most-recent-activity ordering; revision often = re-tasting). Displayed logged date stays original.
- Name in edit v1 is a **plain text field** — no distillery/expression picker (surgical correction, not re-identification).

### User actions → system responses
1. **Tap ✕ Cancel (header)** → unchanged: instant exit to 2.2, no dialog. Dirty: one quiet confirm **"Discard changes?" (Discard / Keep editing)** → 2.2 unchanged; **no writes, no timestamp change** (catalog position undisturbed by abandoned edits). Android system back identical (same dirty-check).
2. **Tap a verdict option** → selects it (4 equal options 👎😐👍⭐ + words, current value pre-selected; in-flow selector, not 1.1's pinned save-bar).
3. **Edit name field** → standard editing; pre-filled or empty with placeholder `Untitled {Type}` (type-aware, tracks type chip until field touched); clearing to empty valid — 1.1 fallback applies on save.
4. **Tap a type chip** → selects type; re-keys origin options; **clears invalid origin selection VISIBLY** (selection lifts in view, never silently); SR announces "Origin options changed. Previous origin cleared."
5. **Tap origin chip** → selects; enabled whenever type is set.
6. **Tap flavor chips / "(+ more)"** → toggle selection; expander reveals grouped families (1.1 lexicon, closed vocabulary).
7. **Tap/drag slider** → sets/nudges from recorded position; **unset rows stay hollow until touched** — editing must not fabricate data he never gave.
8. **Edit notes field** → multiline, grows with content, pre-filled or empty, **no placeholder** (empty notes are normal); line breaks preserved on save.
9. **Edit price field** → numeric-friendly keyboard; free-form currency symbol; empty valid; label "Price paid" (parity with 2.2).
10. **Tap Save (full-width action bar, single action, NEVER disabled)** → persist **touched fields only** (byte-identical round-trip for the rest); activity timestamp updates; → 2.2 re-rendered (**the re-render is the confirmation — no toast**). Save-with-no-changes is a harmless no-op returning to 2.2 (a disabled-until-dirty button teaches doubt about whether edits registered).

### States
- **Default:** all 11 sections ALWAYS present (no conditional sections — unlike 2.2, empty fields are invitations to enrich, not absent furniture; sparse-entry rule inverts on the edit surface); pre-filled per data; empty fields empty (no prompts).
- **Dirty:** any field differs from loaded values; only effect is Cancel's confirm dialog (no color-only indicator).
- **Save success:** touched fields persist; activity timestamp updates; → 2.2 re-rendered.
- **Save failure:** `ERR_ENTRY_WRITE_FAILED` — **"Couldn't save. Your changes are still here." + Try again**; changes held in place, nothing lost.
- **Entry missing on load:** `ERR_ENTRY_NOT_FOUND` — "This entry can't be found." + return to 2.2.
- **Interrupted mid-edit:** rotation, keyboard toggle, backgrounding all preserve dirty state — **nothing typed is ever lost to a layout event.** Keyboard dismiss never discards input; focused field scrolls above keyboard; Save stays pinned.

### Validation / required vs optional
- **No field-level validation blocking save** (correctable includes correctable-to-sparse). All fields optional; clearing to empty is valid everywhere.
- Explicit non-interactions: ❌ no autosave (explicit Save is the only mutation; autosave makes Cancel meaningless) · ❌ no undo/redo stack (the record is the undo) · ❌ no delete (v1) · ❌ no change-summary view · ❌ no version history/audit trail · ❌ no re-log prompts (zero-nag) · ❌ no field-picking (every field editable).

### Exact copy (contractual)
- Section labels: **"Verdict" · "Name" · "Type" · "Origin" · "What I tasted" · "How intense" · "My notes" · "Details"** ("Verdict" promoted to a label; in-flow field now).
- Header: ✕ (SR "Cancel") · Action bar: **"Save"**.
- Dirty-exit dialog: **"Discard changes?" · Discard / Keep editing** (both verbs, focus-trapped, no "Are you sure?" theater, never bare OK/Cancel).
- Logged date: "Logged 30 Jul 2026" (byte-identical to 2.2; SR: "Logged 30 July 2026, not editable").
- Name placeholder: "Untitled {Type}" · Notes placeholder: NONE · Price label: "Price paid".
- Save failure: "Couldn't save. Your changes are still here." + "Try again" · Entry missing: "This entry can't be found." + "Back".
- **Copy parity rule:** any string shown on 2.2 (labels, verdict words, date format) is byte-identical on 2.3.
- Voice: no helper text anywhere on this page (2.3 assumes vocabulary 1.1 teaches); absence of content never framed as deficiency.

### Layout/structure rules
- 11 sections in 2.2's **verification order** (not 1.1's capture order): Header(✕) · Verdict · Name · Type · Origin · Logged date (read-only) · What I Tasted · How Intense · My Notes · Details (price) · Action Bar (Save alone, full width).
- Edit-mode distinctness: text fields boxed, chips show selection affordance, sliders carry drag affordance — fields read as editable, not as 2.2's read mode.
- Edit mode completes the chip-group/slider three-mode family (capture / read / edit).
- SR edit-mode announcements include role + current value ("Name, text field, Ardbeg Wee Beastie"); sliders announce "adjustable" with position in plain language.
- Success by construction: only touched fields change; single-field fix <15s; unchanged-exit needs no dialog.

### Cross-references / handoff contracts
- ← from 2.2: receives entry ID only; loads fresh from local store (never trusts passed-in field values).
- → 2.2 (save): 2.2 re-reads + re-renders; activity timestamp updated → 2.1 reorders on next visit.
- → 2.2 (cancel): no writes, no timestamp change.
- → 2.1 (ordering): save bumps entry to top (2026-07-31 amendment, founder decision #7).
- Data artifacts `flavor-lexicon.json` + `origin-options.json` shared with 1.1.
- Only v1 entry point: ✎ Edit on 2.2 (no long-press on 2.1 rows — one doorway = one context contract).

---

## Consolidated Entry Data Model (cross-page synthesis)

| Field | Set by | Required? | Notes |
|---|---|---|---|
| `id` | system | auto | passed between 2.1/2.2/2.3; route `/entry/[id]` |
| `type` (spirit type enum) | 1.1 / 2.3 | optional | drives distillery filter + origin option set |
| `distillery/brand` | 1.1 (picker) | optional | ≤80 chars if "Other" free text; 2.3 edits name as plain text |
| `expression` (bottling) | 1.1 | optional | ≤80 chars; autocomplete from own catalog |
| `name` (derived `{Distillery} {Expression}`) | derived / 2.3 direct edit | optional | fallback `Untitled {Type}` |
| `origin` | 1.1 / 2.3 | optional | adaptive single-select keyed to type; pre-selected for Irish/Japanese/Canadian |
| `flavor tags[]` | 1.1 / 2.3 | optional | closed lexicon; starter-10 + 7 families; no free-text tags v1 |
| `slider: sweet↔dry` | 1.1 / 2.3 | optional | unset-by-default; unset ≠ neutral |
| `slider: light↔full` | 1.1 / 2.3 | optional | same |
| `slider: smooth↔punchy` | 1.1 / 2.3 | optional | same (renamed from smoky↔clean, 2026-07-31) |
| `verdict` (Disliked/Fine/Liked/Loved) | 1.1 (= save) / 2.3 | **required at save** | the verdict gesture writes the entry |
| `notes` | **2.3 only** | optional | multiline; line breaks preserved; long-press copy on 2.2 |
| `price paid` | **2.3 only** | optional | free-form currency; empty valid |
| `logged timestamp` | system at save | auto | invisible in 1.1; shown as "Logged 30 Jul 2026"; never editable |
| `activity timestamp` | system (create + every 2.3 save) | auto | drives 2.1 ordering only |
| ~~photos, ABV~~ | — | — | explicitly excluded v1 (scope guardrails) |

## Error-code vocabulary (product-wide so far)
- `ERR_ENTRY_WRITE_FAILED` — 1.1: "Couldn't save — free up space and tap again." / 2.3: "Couldn't save. Your changes are still here." + Try again
- `ERR_ENTRY_NOT_FOUND` — "This entry can't be found." + Back (2.2, 2.3)
- 2.1 read error (no code given): "Couldn't load your record." + Try again
