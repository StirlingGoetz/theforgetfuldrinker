---
title: The Forgetful Drinker
status: final
created: 2026-08-02
updated: 2026-08-02
---

# PRD: The Forgetful Drinker
*Working title — "The Forgetful Drinker" per WDS brief; store name TBD at launch prep (ASO deferred). `[ASSUMPTION — §11]`*

## 0. Document Purpose

This PRD is the implementation contract for The Forgetful Drinker v1, written for the founder (Stirling, solo — all hats), downstream BMAD workflows (architecture, epics/stories, dev), and any future contributor. It is a **bridge document**: product discovery already happened in WDS Phases 1–4, and this PRD *assembles and locks* that work rather than redoing it. Structure: Glossary-anchored vocabulary (§3), features grouped with globally numbered FRs nested (§4), cross-cutting NFRs encoding the platform constitution (§5), explicit non-goals and deferral triggers (§7–8), qualitative success metrics with counter-metrics (§9). Assumptions are tagged inline and indexed in §11.

**Authoritative sources this PRD builds on (it does not duplicate them — page specs remain the acceptance-grade interaction reference).** All paths in this document are relative to the repository root:

| Source | Path | What it owns |
|---|---|---|
| Product brief + platform requirements ("the constitution") | `design-artifacts/A-Product-Brief/` (`01`, `02`) | Vision, audience, v1 platform rules, deferral triggers |
| Trigger map | `design-artifacts/B-Trigger-Map/` | Business goals BG0–BG4, personas, driving forces, feature priorities |
| UX scenarios + 7 page specs | `design-artifacts/C-UX-Scenarios/` | Acceptance-grade per-screen behavior, states, contractual copy |
| UX spine pair | `_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/` | Design tokens, locked vocabulary, error codes, global rules |
| Design log + validation report | `design-artifacts/_progress/` | Locked decisions, reversals, 7/7 validation PASS record |

Where sources conflict, the later-phase validated artifact wins; conflicts surfaced during this bridge run were ruled on by the founder and are recorded in §11.

## 1. Vision

The Forgetful Drinker is a free mobile app for brown-liquor drinkers — whisky and rum first — who keep losing track of what they tasted, what they liked about it, and how to find it again. Three months after a great dram, the memory has faded: the name, the notes, the bar that poured it. The app closes that gap. You log a spirit with a few taps and sliders, give it an explicit verdict, and over time build a personal catalog of what you like and don't. Sharing rides the phone's native share sheet — to a friend on WhatsApp, or to an AI assistant via a generated discovery prompt. *"No social feed, no paywall, no e-commerce funnel. Just your palate, remembered."* (Brief, verbatim.)

The differentiator is discipline, not technology: a small, free, opinionated app that does one job — the personal memory job — and refuses the bloat that made the alternatives noisy. The moat is what the product declines to do: no accounts, no backend, no telemetry, no social graph, no upsell. Those refusals are load-bearing features — they make the store-listing claim "collects no data" literally true and checkable.

**Vision statement (Trigger Map, verbatim):** *"The Forgetful Drinker becomes the default memory for brown-liquor palates — the app people reach for at the moment of the pour because it's the fastest way to not forget. It stays free and free of bloat."*

Three pillars: **(1) fast flavor capture** — tap curated flavor tags, nudge intensity sliders, verdict as the closing gesture, under 60 seconds; **(2) a living palate record** — explicit per-entry verdict, searchable catalog, and a derived "your palate" view computed from actual history, never a quiz; **(3) native share-out, including to AI** — the OS share sheet is the only mechanism; there is no recommendation backend.

**Design focus (Trigger Map Workshop 4, confirmed and binding):** *"Design every flow for the moment of the pour: eliminate friction and jargon so Drew actually builds the record; guarantee the privacy and bloat-free discipline both primary personas demand; and make recall and confident sharing the payoff — with Cole's fear of loss shaping the catalog and palate view, and Frida's need for a zero-install, actionable share artifact shaping every share-out."*

## 2. Target User

### 2.1 Jobs To Be Done

**🌱 Drew the Developing Enthusiast — PRIMARY** (founder persona, user zero; strongest evidence base). Early thirties, tastes widely, orders the unfamiliar on purpose, logs at bars and dinners in the moment. Enthusiasm outruns vocabulary — knows what he likes in the glass, loses it within months.

- *Functional:* "Capture this pour in under a minute, one-handed, in bad light, mid-conversation — without typing."
- *Functional:* "Weeks later, at a bar or bottle shop: what did I drink that I loved? What must I never order again?"
- *Emotional:* "I want to know my own taste and be able to prove it — without feeling ignorant in a jargon app."
- *Social:* "Send a friend a bottle tip they can actually act on; ask my AI assistant for similar bottles or a fair price."

**📚 Cole the Collector — SECONDARY** (the stress test; inferred evidence — see §10). Late forties, decades of bottles, fluent vocabulary, dozens of memorable pours with no usable record. Privacy by conviction; audits store privacy labels before feature lists.

- *Functional:* "Retrieve one specific months-old dram from a catalog hundreds deep — by flavor, verdict, or name — in seconds, offline."
- *Functional:* "Keep the record true: correct a stale price, a wrong tag, a changed verdict — and never lose the archive to a dead phone."
- *Emotional:* "Thirty years of great drams, and now every single one of them is findable." His dominant fear is loss: great drams fading from memory.
- *Social:* "Recommend from a record, not a hunch." His advocacy line: *"it's the only one that doesn't want anything from you."*

**💬 Frida the Friend — TERTIARY, receiving-only** (never installs the app; her entire product surface is a WhatsApp message).

- *Functional:* "Get a recommendation I can act on — name, profile, reason — inside the message itself, not behind a link."
- *Emotional:* "Happy to be recommended to, allergic to being recruited." No install wall, no sign-up pressure, no growth bait.

### 2.2 Non-Users (v1)

- Users wanting barcode/label scanning or a pre-built bottle database (entries are user-entered, freeform).
- Users wanting social features: feeds, profiles, follows, any in-app social graph.
- Users wanting pricing/collection-value/cellar-inventory tracking.
- Users wanting in-app ML recommendations (discovery is deliberately delegated to the share-to-AI hand-off).
- Users wanting multi-device sync or web access (local-only, mobile-only v1).
- Frida is a *served non-user*: the product has zero Frida-facing screens by design.

### 2.3 Key User Journeys

These mirror the five validated WDS scenarios (`design-artifacts/C-UX-Scenarios/00-ux-scenarios.md`) plus the composite flywheel; page-spec IDs (1.1, 2.1, …) are cited inline and are the acceptance-grade source for each beat.

- **UJ-1. Drew logs the pour — first open to first entry in under 60 seconds.** *(Scenario 01, page spec 1.1 — THE ENGINE, BG0.)*
  - **Entry state:** first-ever open at a bar; glass in hand, low light, mid-conversation; no account, no onboarding.
  - **Path:** cold open lands directly in the log flow → tap spirit type → (optionally) pick distillery, expression, origin → tap flavor tags → nudge intensity sliders → tap a verdict.
  - **Climax:** the verdict tap *is* the save — haptic tick, ✓ morph, entry written, lands on the catalog with the new entry at top. Under 60 seconds; typing never required.
  - **Resolution:** the habit survives a real evening. Edge: OS kill mid-entry → Draft resumes byte-for-byte, silently.

- **UJ-2. Cole proves the record — recall weeks later, then correct it.** *(Scenario 02, page specs 2.1 / 2.2 / 2.3 — BG1.)*
  - **Entry state:** catalog hundreds deep; needs one specific dram, "the briny Campbeltown I loved."
  - **Path:** catalog → live search + verdict filter (offline, instant) → row tap → detail view restores the full memory in verification order (verdict + name dominant) → Edit → fix a stale price → Save.
  - **Climax:** retrieval succeeds without scrolling the full catalog; the corrected entry re-renders and bumps to the top of the activity-ordered catalog.
  - **Resolution:** trust in the archive survives the fix — a correctable record is a trustworthy record. Edge: entry missing/corrupt → quiet full-page notice, never a blank page.

- **UJ-3. Drew meets his palate at ~10 entries.** *(Scenario 03, page spec 3.1 — BG2.)*
  - **Entry state:** ~10 real entries over his first month; curiosity-driven visit, no pour in hand.
  - **Path:** Palate tab → derived view recomputed from history → headline claim with inline evidence ("Smoke — 5 of 8 Loved") → tap a claim → catalog filtered to the proof.
  - **Climax:** recognition — "yes, that IS what I like" — and he gains the vocabulary to say why.
  - **Resolution:** before ~10 entries the view stays honest (counts, not claims); a wrong palate view is worse than none. Edge: derivation failure → quiet notice, pours untouched.

- **UJ-4. Drew shares; Frida acts — zero installs.** *(Scenario 04, page spec 4.1 — BG3 → BG4.)*
  - **Entry state:** Drew at the bar, glass in hand, entry just logged or recalled.
  - **Path:** entry detail → Share → pick target (friend default / AI find-similar / AI buy-this-bottle) → preview shows *exactly* what sends → OS share sheet → WhatsApp.
  - **Climax:** Frida receives a self-contained plain-text message — verdict in the first line, exact bottle identity, his flavor words — and walks into a shop and asks for it by name. No link, no app, no sign-up.
  - **Resolution:** the outer flywheel loop closes; her "found it, buying it" reply rewards his logging habit. Edge: unnamed entry → buy-target disabled with reason; friend share still works with date-in-intro.

- **UJ-5. Cole protects the record.** *(Scenario 05, page spec 5.1 — BG1 durability guardrail.)*
  - **Entry state:** setup visit calm and self-directed; restore visit urgent (new phone, record gone).
  - **Path:** ⚙ → Settings → choose a backup folder once (OS picker) → automatic full-snapshot backups after every save, silently. Restore: document picker → file validated entirely before anything is written → proof panel ("{n} entries restored").
  - **Climax:** the record is survivable without an account, a password, or a server — and every sentence on the page is literally true.
  - **Resolution:** staleness of the "Last backup" date is the only failure signal he will ever see. Edge: invalid backup file → failure panel with "Your current record was not changed." — a guarantee, not a hope.

- **UJ-6. The flywheel (composite).** Pour → <60s log (BG0) → catalog grows → recall works (BG1) → palate emerges at ~10 entries (BG2) → find shared to Frida and to AI (BG3) → Frida acts; occasionally a Frida becomes a Drew (BG4). Organic adoption is the only growth channel the product has or wants.

## 3. Glossary

Downstream artifacts must use these terms exactly. No synonyms.

- **Entry** — one logged pour. Fields: `id`, `type`, `distillery/brand`, `expression`, `name` (derived), `origin`, `flavor tags[]`, three `intensity slider` values, `verdict`, `notes`, `price paid`, `logged timestamp`, `activity timestamp`. Photos and ABV are deliberately not fields in v1.
- **Verdict** — the entry's required judgment, from the locked **Verdict Vocabulary**: exactly **Disliked · Fine · Liked · Loved**, in this fixed order, icons 👎 😐 👍 ⭐. An even 4-point scale deliberately forces a lean — there is no neutral middle; "Fine" is the founder-identified middle (*wouldn't seek out, wouldn't refuse*). Encoded meanings: Disliked = *never order again*; Liked = *happy to order again*; Loved = *seek out, recommend, share*. Each verdict encodes a recall-time action; Disliked is first-class everywhere ("never again" is as retrievable as "Loved").
- **Spirit Type** — single-select enum: Scotch · Bourbon · Rye · Rum · Irish · Other (expandable inline to American Single Malt · Japanese · Canadian · World Whisky). Drives the distillery filter and the origin option set.
- **Distillery/brand** — selection from a bundled offline list (type-filtered, own-catalog entries pinned on top), or "Other" → free text ≤80 chars. Optional.
- **Expression** — the specific bottling; free text ≤80 chars, optional, own-catalog autocomplete.
- **Name** — derived as `{Distillery/brand} {Expression}`; fallback `Untitled {Type}` when both are skipped (never "Unknown", never blank).
- **Origin** — adaptive single-select keyed to Spirit Type: Scotch → region (Islay · Speyside · Highlands · Lowlands · Campbeltown · Islands); Bourbon/Rye/American Single Malt → **style** (bourbon · rye · Tennessee, optional — founder-ruled 2026-08-02: a style picker, not a region/state picker; sub-categorization carries state-level specificity); Rum → country + "Agricole" style chip (Jamaica · Barbados · Guyana · Martinique · Venezuela · Panama · Other); Irish/Japanese/Canadian → country pre-selected by type, changeable; World/Other → free country choice.
- **Flavor Tag** — multi-select from a **closed lexicon** (no free-text tags v1): starter-10 chips (Smoke · Vanilla · Caramel · Honey · Citrus · Apple & Pear · Tropical Fruit · Dried Fruit · Spice · Oak) plus "(+ more)" expanding 7 families inline (Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain). Ships as `flavor-lexicon.json`.
- **Intensity Slider** — three bipolar axes: Sweet↔Dry · Light↔Full · Smooth↔Punchy. **Unset by default; unset never masquerades as neutral** and is never counted in derivation.
- **Logged Timestamp** — set automatically at save; displayed as "Logged 30 Jul 2026"; immutable, never editable.
- **Activity Timestamp** — set at create and at every edit save; drives catalog ordering only; never displayed.
- **Record** (a.k.a. the catalog) — the user's complete local entry collection; the memory surface. On-device only, SQLCipher-encrypted SQLite.
- **Palate** — the derived view (page 3.1) computed purely and locally from entry history on every open; reads-only, never cached.
- **Claim** — an interpretive palate statement ("You keep loving Smoke…") permitted only with ≥3 supporting entries (**PATTERN FLOOR = 3**, internal-only, never user-facing).
- **Observation** — a raw fact phrased as a count ("2 of your 5 pours had vanilla"); honest at any entry count; always allowed.
- **FULL VIEW = 10** — the palate page's completeness anchor; the **only** threshold user-facing copy may mention.
- **Share Artifact** — the plain-text payload composed locally for the OS share sheet (friend artifact or AI discovery prompt). Never contains notes, price, app name, links, hashtags, or attribution.
- **Backup Snapshot** — a complete catalog export written as a **plain file** (no password) to the user-chosen **Backup Folder**; full snapshot every time, never deltas.
- **Quiet Error** — the only error style in the product: a full-page or inline plain-language notice with a recovery action; never a blank page, never a crash, never a toast as sole confirmation, never an error code.
- **Draft** — the in-progress log-flow entry; persisted on every interaction; resumes byte-for-byte after OS kill.
- **Zero-Nag** — structural rule: no push notifications, badges, feeds, nudges, splash screens, or gates anywhere. Backup staleness is the only passive signal.
- **Offline-Always** — every screen fully functional at zero connectivity; no loading state ever waits on a network. (Not "offline-first" — there is no online mode.)

## 4. Features

Each subsection maps 1:1 to a validated page spec, which remains the acceptance-grade interaction reference; FRs here are the testable contract. FRs are numbered globally. Priorities (from the UX spine): ⭐P1 = 4.1–4.4 (engine + record); P2 = 4.5, 4.6; P3 = 4.7.

### 4.1 Log Flow — New Entry ⭐P1

**Description:** The engine (BG0). Captures the pour in the glass right now — completely enough to find it weeks later — in under 60 seconds, one-handed, low light, **without typing a word**. Typing is always optional, never a gate. Nothing is required except the verdict, and the verdict tap *is* the save: no Save button, no confirmation, no summary screen. Realizes UJ-1. Driving forces served: #1 (friction kills the habit), #3 (jargon exclusion). Source: `C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md`.

**Functional Requirements:**

#### FR-1: Instant cold-open capture

The user can begin logging immediately on app open under all conditions.

**Consequences (testable):**
- No splash screen, no account wall, no onboarding gate on any launch.
- First-ever open routes directly to the log flow; subsequent opens route per FR-18.
- Cold start to interactive is < 2 s on mid-range Android (NFR-11).
- No spinner appears anywhere on this page — hard rule (nothing waits on a network, ever).

#### FR-2: Spirit-type selection with dependency cascade

The user can select a Spirit Type chip, and dependent inputs react instantly and visibly.

**Consequences (testable):**
- Selecting a type instantly: pre-filters the distillery picker, loads the origin option set, enables the origin row.
- The origin row is dimmed and untappable until a type is chosen (teaches order without blocking).
- Re-tapping a selected type deselects it and visibly resets the distillery filter and origin selection; stale type/origin combinations are unreachable.

#### FR-3: Distillery/brand selection from bundled offline data

The user can optionally pick a distillery/brand from a bundled, offline, type-filtered list (`distilleries.json`).

**Consequences (testable):**
- Distilleries previously used in the user's own Record are pinned above the bundled list.
- Typing in the picker filters the list; selection fills and dismisses in one tap.
- "Other" opens inline free text capped at 80 chars.
- The full flow works at zero connectivity (list is bundled, not fetched).

#### FR-4: Expression capture with own-catalog autocomplete

The user can optionally enter an Expression as free text (≤80 chars).

**Consequences (testable):**
- An autocomplete row of the user's own catalog expressions appears above the keyboard; it is hidden when the catalog is empty (no dead UI).
- Return/dismiss keeps the entered text.

#### FR-5: Adaptive origin selection

The user can select an Origin from an option set keyed to Spirit Type (taxonomy per Glossary; ships as `origin-options.json`).

**Consequences (testable):**
- Option sets follow the Glossary taxonomy exactly, including pre-selected country for Irish/Japanese/Canadian types (tap to change).
- Re-tap deselects an origin chip.

#### FR-6: Closed-lexicon flavor tagging

The user can multi-select Flavor Tags from the locked lexicon (`flavor-lexicon.json`).

**Consequences (testable):**
- Starter-10 chips visible by default; "(+ more)" reveals the 7 grouped families inline — no navigation away.
- No selection limit; selected chips show a filled state + checkmark glyph (never color alone).
- Free-text tags are not possible in v1.

#### FR-7: Unset-by-default intensity sliders

The user can set any of the three bipolar Intensity Sliders.

**Consequences (testable):**
- Sliders start hollow/dim (unset); any touch sets a value (goes solid).
- Unset is persisted as unset — it must never serialize as a neutral midpoint (unset ≠ neutral; drives NFR-correct palate derivation, FR-31).

#### FR-8: Verdict-as-save

The user completes and saves the entry by tapping one of the four Verdict buttons.

**Consequences (testable):**
- The verdict tap performs, in order: haptic tick → local write → ✓ Saved morph on that button → navigation to the catalog (4.2) with the new entry visible at top.
- No separate Save button, confirmation dialog, or summary screen exists.
- End-to-end completion is achievable in < 60 s in real bar conditions (NFR-11).
- Screen-reader labels read "Save entry as Liked" etc.; the morph respects prefers-reduced-motion (instant swap).

#### FR-9: Draft continuity

The system persists the in-progress Draft on every interaction.

**Consequences (testable):**
- OS background/kill followed by relaunch restores the Draft byte-for-byte, silently (no "welcome back").
- A save interrupted by a write error preserves the entire Draft (FR-12).

#### FR-10: Discard semantics

The user can abandon the Draft via ✕ or OS back gesture.

**Consequences (testable):**
- Empty Draft → immediate exit, no dialog.
- Dirty Draft → confirm dialog "Discard this entry?" [Keep] [Discard].

#### FR-11: Derived entry naming

The system derives the entry Name as `{Distillery/brand} {Expression}`.

**Consequences (testable):**
- When both are skipped, Name falls back to `Untitled {Type}` — never "Unknown", never blank.
- Skipping identity entirely still saves a valid entry (type + origin + date + verdict); enrichment happens later via Edit (4.4).

#### FR-12: Log write-failure handling

On local write failure the system raises `ERR_ENTRY_WRITE_FAILED` as a Quiet Error.

**Consequences (testable):**
- Notice on the verdict bar: "Couldn't save — free up space and tap again."; the entry is held in memory; retrying the verdict tap retries the write; discard remains available.
- This is the only error this page can raise (NFR-9).

**Out of Scope (recorded scope-creep guardrails — must NOT appear):** education content; share prompt on save; palate teaser; photo/ABV/price fields; "Log another" affordance. Notes and price are deliberately not collected here (owned by 4.4).

### 4.2 Home / Catalog ⭐P1

**Description:** The memory surface (BG1) — titled "Your Record". Proves the record works: surface one specific months-old dram by name, flavor, origin, or verdict in seconds, in a catalog hundreds deep, fully offline — while keeping "log the next pour" one tap away at all times. Root tab of the bottom bar. Realizes UJ-2. Driving forces served: #2 (fear of loss — great drams fading), #4 (blind re-buying), dead notes. Source: `C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md`.

**Functional Requirements:**

#### FR-13: Activity-ordered catalog listing

The user can browse the full Record as a list.

**Consequences (testable):**
- Ordering is most-recent-**activity**-first: create or an edit save (FR-25) bumps an entry to the top; the displayed date stays the original Logged Timestamp.
- Row anatomy: name (`{Distillery/brand} {Expression}`), meta line `{Type} · {Origin} · {Date}`, verdict icon; verdict announced to screen readers as a word ("Ardbeg Wee Beastie, loved, Scotch, Islay, 30 July").
- Row is one tappable unit → Entry Detail (4.3); no long-press or swipe actions exist.
- Activity Timestamp ties break by Logged Timestamp, newest first.
- Scrolling holds 60 fps at 500+ entries (virtualized list; NFR-11).

#### FR-14: Live local search

The user can live-filter the catalog by typing (placeholder "Search name, origin, flavor…").

**Consequences (testable):**
- Search scope: **name, type, origin, flavor tags, expression, notes** — all local, perceptibly instant at v1 data volumes (in-memory local query; no network wait, no submit, no spinner). Notes are in scope (founder ruling 2026-08-02): users expect free-text recall of their own tasting notes.
- Input capped at 120 chars; malformed queries degrade to the no-results state, never a crash.
- Search combines AND with the verdict filter (FR-15).
- A ✕ search-clear button is visible only when text is present; it empties the field, restores the filter-only list, and dismisses the keyboard.

#### FR-15: Verdict filter

The user can filter by Verdict via a pinned chip row: "All" (default) + 👎 😐 👍 ⭐.

**Consequences (testable):**
- Single-select; selecting a verdict applies instantly; re-tapping the selected verdict returns to "All".
- Chips show icons only visually, with SR labels "Filter: Disliked" etc.
- **Verdict symmetry:** Disliked entries are exactly as retrievable as Loved ones.

#### FR-16: Query-state continuity

The system preserves search text, active filter, and scroll position across drill-in round trips (4.3, 4.4) and restores them on Back.

**Consequences (testable):**
- State does **not** persist across app relaunch — fresh launch opens the calm populated default (no stale queries).

#### FR-17: Catalog states and recovery

The system renders four non-populated states with contractual copy:

**Consequences (testable):**
- **No results:** "No matches — try a different search or clear the filter." + [Clear search & filters] (one tap = full recovery); the ＋ log action remains present.
- **Empty catalog:** "Nothing here yet" / "Log your first pour — it takes less than a minute." / [ Log a pour ] / quiet link "Restoring from a backup? Open Settings →" (deep link to 4.7 restore).
- **Read error:** "Couldn't load your record." + [Try again]; the log action remains available.
- **No loading state and no pull-to-refresh exist** (a refresh gesture over a local store would be a lie).

#### FR-18: Global navigation and launch routing

The system provides fixed navigation chrome and routing.

**Consequences (testable):**
- Bottom bar (home-level pages only): **Catalog · ＋Log · Palate**; center ＋ (SR "Log a pour") opens the log flow — **resuming the persisted Draft if one exists** (FR-9), starting fresh only when no Draft exists; tapping the active tab scrolls to top.
- ⚙ in the global header (SR "Settings") is the sole **navigation-chrome** door to Settings / Data (4.7); Settings is never a tab. Two mandated contextual deep links supplement it: the empty-catalog restore link (FR-17) and the one-time palate milestone suggestion (FR-34).
- Bottom bar hides on drill-in pages (4.3, 4.4, 4.6, 4.7), replaced by drill-in chrome.
- **Single-doorway, parent-agnostic invariant:** each drill-in has exactly one primary entry point with a named handoff contract (row tap → 4.3; Edit → 4.4; Share → 4.6), and drill-ins re-read from the local store rather than trusting passed-in context.
- Launch routing: first-ever open → 4.1 log flow; an open with a persisted Draft resumes the log flow with the Draft intact (FR-9) `[ASSUMPTION — §11, draft-resume precedence]`; otherwise open with existing entries → catalog populated; open with empty catalog → catalog empty state.

**Out of Scope:** discovery/recommendation content; any social surface; sort controls, tag-filter rows, or date facets; pull-to-refresh; badges; a palate teaser.

### 4.3 Entry Detail ⭐P1

**Description:** Restores one memory completely — every captured fact plus later enrichments — so the user can confirm "yes, this is the bottle I meant" and act on it. Read-only; presented in **verification order** (verdict + name dominant, centered) rather than capture order. Realizes UJ-2. Driving forces served: #2 (fear of loss), #4 (blind re-buying/re-recommending). Source: `C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md`.

**Functional Requirements:**

#### FR-19: Complete, fresh read view

The user can view all entry fields, loaded fresh from the local store on every open (never trusting passed-in values).

**Consequences (testable):**
- Displayed: verdict (icon + word), name, type, origin, logged date ("Logged 30 Jul 2026"), flavor tags, slider values, notes, price paid.
- The identity name never truncates (scales text-3xl → text-2xl at most); OS font scaling to 130% is supported.
- Slider read mode shows track + position dot with both endpoint labels and **no numeric value**; SR announces plain-language position ("Intensity: closer to Dry") — never percentages, never "adjustable".
- Renders from the local store with no network wait and no spinner (NFR-3).

#### FR-20: Sparse-entry rendering

The system renders sections conditionally: any section whose data is absent is absent.

**Consequences (testable):**
- No empty furniture, no "Add notes!" CTAs — absence is never framed as deficiency.
- Each slider row renders only if that slider has a value.

#### FR-21: Detail actions (and only these)

The user can: go Back (context preserved exactly per FR-16); Edit → 4.4 with entry loaded; Share → 4.6 (entry-ID handoff); long-press notes → OS-native copy.

**Consequences (testable):**
- Chips and sliders are non-interactive read mode (no press state, no drag handler).
- On return from Edit, the page re-reads and re-renders from the store.
- No delete affordance exists in v1; no inline editing; no related-entries rail; no external deep links into this page (share artifacts deliberately don't link back); no long-press menus other than notes copy.

#### FR-22: Entry-missing handling

On missing/corrupt entry the system raises `ERR_ENTRY_NOT_FOUND` as a full-page Quiet Error: "This entry can't be found." + Back. Never a blank page, never a crash.

**Feature-specific copy (contractual):** section labels "What I tasted" · "How intense" · "My notes" · "Details"; action bar "Share" · "Edit" (calm styling, equal width); price label "Price paid" (currency symbol as entered, no formatting opinions).

### 4.4 Edit Entry ⭐P1

**Description:** Keeps the record true (BG1's trust half). A pre-filled, fully correctable version of everything an entry holds — stale price, wrong tag, changed verdict fixed in seconds. Design principles: *edit is a surgical act on a trusted record — intended change trivial, unintended change impossible*; and *a correctable record is a trustworthy record*. This page **owns notes and price paid** (the log flow deliberately collects neither). Section order mirrors Entry Detail's verification order, not the log flow's capture order. Realizes UJ-2. Driving forces served: #2 (fear of loss), #4 (blind re-buying/re-recommending). Source: `C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md`.

**Functional Requirements:**

#### FR-23: Full editability with field ownership

The user can edit every entry field, pre-filled; all sections are always present (the sparse rule inverts here — empty fields are invitations to enrich, not absent furniture).

**Consequences (testable):**
- The page receives only the entry ID and loads fresh from the local store — it never trusts passed-in field values (same contract as 4.3).
- Editable: verdict (4 equal options, current pre-selected), name (plain text — no distillery picker in edit v1), type, origin, flavor tags (closed lexicon), sliders, notes (multiline, line breaks preserved, **no placeholder**), price paid (free-form currency, empty valid, label "Price paid").
- Logged date is read-only and never editable (SR: "Logged 30 July 2026, not editable").
- Name placeholder is type-aware `Untitled {Type}` until the field is touched; clearing to empty is valid everywhere (1.1 fallback applies on save).

#### FR-24: Type re-key integrity

Changing Spirit Type re-keys the origin option set.

**Consequences (testable):**
- An invalid origin selection is cleared **visibly** (selection lifts in view, never silently) and screen-reader-announced: "Origin options changed. Previous origin cleared."
- Previously unset slider rows stay hollow until touched — editing never fabricates data the user never gave.

#### FR-25: Save semantics

The user saves via a full-width Save action that is **never disabled**.

**Consequences (testable):**
- Save persists **touched fields only** — untouched fields round-trip byte-identical.
- A save that changes at least one field updates the Activity Timestamp → the entry bumps to the top of the activity-ordered catalog (FR-13); the displayed logged date is unchanged.
- Confirmation is the re-rendered Entry Detail on return — **no toast**.
- Save-with-no-changes is a harmless no-op returning to detail (a disabled-until-dirty button teaches doubt): **no writes, no Activity Timestamp update, and no backup trigger** — catalog position is undisturbed by a no-op save.
- Single-field correction is achievable in < 15 s.

#### FR-26: Cancel semantics

The user cancels via ✕ or Android system back.

**Consequences (testable):**
- Unchanged → instant exit, no dialog.
- Dirty → one quiet confirm: "Discard changes?" (Discard / Keep editing); cancel performs **no writes and no timestamp change** — an abandoned edit never disturbs catalog position.

#### FR-27: Edit write-failure handling

On save failure the system raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again. Changes are held in place; nothing is lost. Entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22.

#### FR-28: Interruption safety

Rotation, keyboard toggle, and backgrounding all preserve dirty state.

**Consequences (testable):**
- Nothing typed is ever lost to a layout event; keyboard dismiss never discards input; the focused field scrolls above the keyboard; Save stays pinned.

**Out of Scope (specified against by name):** autosave (explicit Save is the only mutation — autosave makes Cancel meaningless); undo/redo (the record is the undo); delete; change-summary view; version history/audit trail; re-log prompts; field-picking.

**Copy parity rule (contractual):** any string shown on Entry Detail (labels, verdict words, date format) is byte-identical on Edit Entry. No helper text anywhere on this page.

### 4.5 Your Palate P2

**Description:** The payoff (BG2). Reflects the user's taste back from real history — recognizably true, in plain language, with vocabulary he can keep — without ever fabricating a profile. Learned from actual entries, never a quiz. A wrong palate view is worse than none. Top-level tab; never a launch target. Realizes UJ-3. Driving forces served: #3 (jargon exclusion — he gains vocabulary), dead notes (the record answers questions). Source: `C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md`.

**Functional Requirements:**

#### FR-29: Pure local derivation

The system computes the palate view by reading entries only.

**Consequences (testable):**
- Derivation never writes; recomputed on every open (no caching — a palate view is never stale after an edit); no spinner; no pull-to-refresh.
- Derivation completes in < 100 ms at v1 data volumes (NFR-11).
- Leanings compute from flavor-family groupings, not raw tag counts; unset sliders are never counted.

#### FR-30: Threshold policy (locked)

The system enforces three evidence tiers.

**Consequences (testable):**
- **PATTERN FLOOR = 3:** no interpretive Claim without ≥3 supporting entries; each claims subsection has an independent floor and self-omits below it; the number 3 never appears in user-facing copy.
- **FULL VIEW = 10:** the page-level completeness anchor; the only threshold copy may mention ("The picture sharpens as you log — around 10 pours it gets genuinely interesting.").
- **Observations** (raw counts) are allowed at any entry count, labeled as counts ("So far, in counts").

#### FR-31: Five data-driven states

The page renders exactly one of five states:

- **Full** (10+ entries: headline claim + ranked claims list)
- **Emerging** (3–9: claims framed as early signal — "Early signal from {n} pours:", "so far" inside the headline — plus Observations and the sharpening line)
- **Near-empty** (1–2: statement + counts + single "Log a pour" CTA)
- **Zero entries** (near-empty minus counts — practically unreachable because launch routing sends first-ever opens to the log flow, but reachable via the Palate tab on an empty catalog)
- **Derivation failure** (`ERR_PALATE_DERIVE_FAILED`: "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog").

**Consequences (testable):**
- Emerging is not a shrunken Full view — framing copy changes, and patterns vs. tallies are visually separated.
- Near-empty carries no headline claim and no claims list.

#### FR-32: Evidence honesty

Every interpretive statement carries evidence inline or one tap away.

**Consequences (testable):**
- Evidence renders as **fractions of the relevant verdict set** (`{Tag} — {k} of {n} Loved`); percentages, scores, ranks-as-numbers, charts, radar plots, and count-up animations are forbidden ("5-of-8 is checkable, 62% is astrology").
- Adjectives without counts are forbidden; intensity rows show answered-count evidence (`You lean punchy over smooth (4 of 6 answered)`).

#### FR-33: Claim-to-catalog navigation

The user can tap any claim (headline claim, flavor claim row, type/origin leaning row) to open the catalog filtered to the claim's evidence set.

**Consequences (testable):**
- Filter state is expressed **only** as visible search text + verdict chip — never hidden structured state; the query is visible and clearable (type is in search scope per FR-14).
- From the filtered catalog, any row opens Entry Detail normally.
- Intensity leaning rows ("How you drink") are **not tappable** — honest non-links; no filter axis is fabricated for them.

#### FR-34: One-time milestone suggestion

On first reaching Full View (≥10 entries), the page shows once: "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7 setup.

**Consequences (testable):**
- Shown exactly once; dismissal persisted as a record-owned flag that travels in backup snapshots — the suggestion never re-fires after a restore (founder-ruled 2026-08-05, superseding the original "device-local" wording; zero telemetry — no server state).
- Suppressed entirely when automatic backup is already configured — the suggestion is pointless once the record is protected. (The flag travels with the record, so a restore never re-shows it.)
- This is the sole permitted proactive prompt in the product (NFR-2's single exception).

**Out of Scope:** share button (4.6 owns share); tap-to-correct (fix via Edit — the page never asks for validation); time-window filters; social comparison; gamification; "try next" recommendations; accuracy prompts; badges.

### 4.6 Share-Out Flow P2

**Description:** Turns a logged entry into something actionable on the other side — a friend artifact or an AI discovery prompt — sent via the OS share sheet, which is the **sole** mechanism (BG3 → BG4). The share artifact is the product's only growth surface and is designed for Frida, who never installs: complete, legible, actionable with zero installs, zero links, zero sign-up. Drill-in from Entry Detail only. Realizes UJ-4. Driving forces served: #6 (vague shares / install pressure / spam skepticism). Source: `C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md`.

**Functional Requirements:**

#### FR-35: Entry point and data integrity

The user enters Share-Out only from Entry Detail; the system receives the entry ID and re-reads the record from the local store (never trusts passed-in data). The flow reads entries only; it never writes.

**Consequences (testable):**
- No route other than Entry Detail can open Share-Out (single-doorway invariant, FR-18).
- The re-read happens at open, so the composed payload always reflects the latest saved state — including after a return from Edit via the sparse-name note link.
- Session-local payload edits never touch the store; leaving the flow leaves the entry byte-identical.

#### FR-36: Three share targets

The user picks one of three first-class radio targets, recomposing the payload instantly and locally: **Tell a friend** (default, pre-selected on every open — no target memory) · **Ask AI · find similar** · **Ask AI · buy this bottle**.

**Consequences (testable):**
- Buy-this-bottle is disabled with inline reason "needs a logged name" when the entry is unnamed; the other two targets remain available (find-similar composes from type/origin/tags alone).
- Session-local edits never carry across a target switch.

#### FR-37: Payload composition (locked templates)

The system composes plain-text payloads locally from locked templates.

**Consequences (testable):**
- `{category}` composes as `{origin} {type}` (e.g. "Islay single malt"), with origin omitted when the taxonomy has none — so a share always carries origin when known (Frida's "what is it?").
- **Friend artifact** anatomy (category → identity → experience): intro sentence with the **verdict word in line 1** for all four verdicts (Loved → "I loved this {category}:" … Disliked → "I disliked this {category}:" — an honest avoid-warning); identity line `{Distillery} {Expression}` (omitted if unnamed — date joins the intro instead); experience line ≤3 tags + answered slider poles only, absent parts omitted silently.
- **AI · find similar:** "Find me other {type}s similar to one I {verdict word}: {Distillery Expression} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each."
- **AI · buy this bottle:** price-search prompt embedding anti-fraud instructions verbatim (phantom stock, bait pricing): "…Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status."
- Payloads **never** contain: tasting notes, price, app name, attribution, links, hashtags, or images.
- Sparse entries degrade by silent omission; a sparse-name note offers a link to Edit ("No name logged yet — add one in Edit for a findable share."), and returning recomposes the payload.

#### FR-38: Preview-is-the-promise

The preview bubble (labeled "EXACTLY WHAT SENDS:") is byte-identical to what the OS share sheet sends.

**Consequences (testable):**
- Nothing is appended at send time; WYSIWYG is exact, not approximate.
- ✎ Edit makes the bubble an editable multiline field; edits are session-local and discarded on exit; a whitespace-only edit quietly reverts to the composed payload (no validation error).

#### FR-39: Share mechanics

The user sends via a Share… button that is **never disabled** (a composed payload always exists).

**Consequences (testable):**
- The OS share sheet is the only send path and the final target picker; there is no link generation, web preview page, in-app share history, inbound share receiving, or in-app copy button.
- Sheet dismissal is not an error — compose state is preserved intact.
- Share… uses calm action-bar styling (icon + label), not primary-filled — share is a calm utility, not a growth button.
- Send returns to Entry Detail with no confirmation toast (the return is the confirmation).
- **No `ERR_SHARE_SEND_FAILED` exists or will exist** — send failure is owned by the OS and unknowable to the app.

#### FR-40: Compose-failure handling

On compose failure the system raises `ERR_SHARE_COMPOSE_FAILED` as a full-page Quiet Error: "This entry can't be read." + "Back to entry". Nothing is sent; nothing is lost.

**Privacy posture (requirement, not policy):** nothing leaves the device except what the user sends through their own chosen app; there is no telemetry on target choice.

### 4.7 Settings / Data — Backup & Restore P3

**Description:** Makes the record survivable with a backup the user controls end-to-end — no account, no OAuth, no app server (BG1 durability guardrail; trust posture for BG4). Reached only via the ⚙ header door, the 3.1 one-time milestone suggestion, or the empty-catalog restore link. The setup visit is calm; the restore visit is urgent — controls never move between visits. **Every claim on this page is literally true (copy freeze, NFR-10).** Realizes UJ-5. Driving forces served: #2 (fear of loss — the durability guardrail), #5 (paywall/noise resentment — trust posture). Source: `C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md`.

**Functional Requirements:**

#### FR-41: One-time automatic-backup setup

The user can choose a Backup Folder once via the OS folder picker (Android SAF / iOS file provider) with persisted read/write permission.

**Consequences (testable):**
- Setup validates by test-file round-trip (write → read → delete) **and** writes a first full backup immediately — the user watches a real timestamp appear (proof at setup, not promises).
- Setup failure shows `ERR_BACKUP_FAILED` inline with a plain reason ("Couldn't use that folder. It may be read-only or unavailable."); the button stays live; a canceled picker is a silent no-op, never an error.

#### FR-42: Automatic full-snapshot backup after every save

Once a Backup Folder is configured, the system writes a backup automatically after **every** entry save (create or edit) `[ASSUMPTION — §11, "every save" scope]`, silently.

**Consequences (testable):**
- Every backup is a **complete full snapshot**, never a delta, written **atomically** (no partial files); a single successful write captures everything, including entries made while the folder was unreachable.
- The save→backup hook is fire-and-forget: the backup writer never blocks the save path, and fires only on saves that persist changes (a no-op edit save per FR-25 does not trigger one).
- Backup writes are **serialized** — never concurrent writers to the snapshot file; a save landing during an in-flight backup queues exactly one follow-up snapshot after it completes.
- Snapshot content (founder-ruled 2026-08-05): every snapshot carries entries + record-owned meta (the FR-34 milestone-dismissed flag travels with the record — "shown exactly once" survives restore); the transient Draft is excluded; device-local meta (backup folder reference, last-backup timestamp, bundled-taxonomy versions) never travels.

#### FR-43: Save always succeeds locally

An entry save always succeeds locally regardless of backup health.

**Consequences (testable):**
- A failed backup write never interrupts a save, never notifies, and retries at the next save; worst-case data exposure is bounded to entries made since the last successful backup.
- Post-setup backup failures raise `ERR_BACKUP_FAILED` internally and are otherwise **silent** — no push, no badge, no quiet-note exception.
- **Staleness is the notification:** the "Last backup" date simply stops advancing, with identical styling — no color escalation, no badge. A stale backup is not a distinct page state.

#### FR-44: Change folder

The user can change the Backup Folder at any time; the control is never disabled (changing folder is often the fix).

**Consequences (testable):**
- A backup is written to the new folder immediately; the old folder's file is left untouched (user's data, user's call).

#### FR-45: Plain-file, no-password backup format

The Backup Snapshot is a plain file requiring no password to restore.

**Consequences (testable):**
- Rationale (locked founder ruling): catalog data is personal, not secret; the SQLCipher key dies with the phone, so device-key encryption would make restore impossible — *restoration that succeeds beats encryption that locks out its owner*.
- The page states this plainly and truthfully: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it."

#### FR-46: Manual export

The user can "Export a copy now" at any time, independent of automatic backup.

**Consequences (testable):**
- Works with no folder configured; writes the current catalog to the OS save sheet; fire-and-forget (the OS owns failure); success shows a transient "Copy saved ✓" that auto-reverts.

#### FR-47: Restore entry point

"Restore from backup" is always present, in a fixed position, and **never hidden or disabled in any state** (muscle-memory stability for the emergency visit).

**Consequences (testable):**
- The control renders at the identical position in every page state (A–E), including the temporary restore-outcome overlays.
- It is reachable via all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link) and behaves identically from each.

#### FR-48: Validate-before-touch, confirm-before-replace restore

On file selection via the OS document picker, the system validates **entirely before any write**: file parses as an app backup AND Zod schema passes AND version compatible (the backup envelope's `version` is in the app's explicit supported-version set; mismatch rejects with `ERR_RESTORE_INVALID` and the plain reason "This backup was made by a different version of the app." — founder-ruled 2026-08-05) AND entry count ≥ 0. Restore always **replaces** the Record, never merges (single-device, single-writer — merging would require the sync/conflict machinery the constitution defers). Founder-ruled 2026-08-02.

**Consequences (testable):**
- **Valid** → a **confirmation gate** appears before any write: "Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded." + [Restore] [Cancel]. An empty backup ({n} = 0) is valid and restorable — the count delta makes its consequence explicit rather than silent.
- **Confirmed** → restore executes; any persisted log Draft is discarded (it belongs to the replaced record); record-owned meta is replaced with the record (the FR-34 milestone-dismissed flag travels — founder-ruled 2026-08-05) → success panel with proof: "{n} entries restored" (post-restore database count) + "Backup from {date}" → [View my catalog] → catalog with the restored Record. Restored entries keep their stored Logged and Activity Timestamps from the backup file.
- **Post-restore:** if a Backup Folder is configured, a fresh full snapshot is written immediately (the new state of the record is protected from that moment).
- **Invalid** → `ERR_RESTORE_INVALID` → failure panel with reason + the guarantee "Your current record was not changed." → [Try another file] re-opens the picker. The pre-restore Record is guaranteed untouched — and stays untouched until the confirmation gate is explicitly accepted.
- Canceled picker or canceled gate → no change, no message (not an error).
- During folder writes and restores the page is single-operation for write actions: a spinner on the invoked button, other write actions inert. Entry-point controls are never disabled (founder-ruled 2026-08-05, resolving the conflict with FR-47/FR-44): a tap on Restore or Change folder during an in-flight write queues behind it, spinner on the tapped control. Success/failure panels are temporary overlays announced via polite live region.

#### FR-49: Exhaustive settings inventory

The page contains exactly: Choose a backup folder (State A) / status row + Change folder (State B) · Export a copy now · Restore from backup · Send feedback → (a `mailto:` intent to the user's own mail app — no in-app form; nothing leaves the device except what the user sends) · About/privacy statement.

**Consequences (testable) — deliberately absent (constitution decisions made visible):**
- No account section, no cloud-brand picker, no backup-frequency control (every save, always), no notifications section, no telemetry toggle, no backup-health score, no password-encrypted backup option, no push notifications for failure.
- Status row reads as one SR announcement ("Backed up. Last backup today, 21:14. Folder: {name}"); ✓ never carries meaning alone.

**Copy freeze (contractual, NFR-10):** the 5.1 copy table is frozen verbatim in the page spec — including "Back up automatically after every pour you log.", "This app collects no data. Everything stays on your device and in your backup folder.", and State D's "Your current record was not changed." Voice locks: no exclamation marks; no brand names (the OS picker shows the brand, the copy never does).

## 5. Cross-Cutting Non-Functional Requirements

These encode the platform constitution (`design-artifacts/A-Product-Brief/02-platform-requirements.md`) and the locked UX-spine rules. They apply to every feature in §4 and bind all downstream artifacts. Where a rule originates verbatim in the constitution, it is quoted.

### NFR-1: Zero telemetry (locked)

"**Strict zero telemetry.** No Sentry, no PostHog, no analytics of any kind. Store-provided crash reports only." (Constitution F2, verbatim.) Consequences: no analytics, ads, social-graph, or payment SDKs in the binary; no A/B tests or variants anywhere (zero telemetry forbids them); the store privacy declarations can truthfully state *no data collected, no data shared, no tracking* — and behavior must never contradict the label. Re-entry only via explicit re-decision: "the zero-telemetry stance is a product feature, not an oversight."

### NFR-2: Zero-nag (structural)

No push notifications, badges, feeds, nudges, splash screens, rating prompts, or gates anywhere. The one-time palate milestone suggestion (FR-34) is the sole exception — shown once, dismissal stored as a local flag. Backup staleness (FR-43) is the only passive failure signal. Quiet Errors are the only error style (Glossary).

### NFR-3: Offline-always

"**Offline-always, not offline-first.** Every screen must be fully functional with zero connectivity; there is no loading state that waits on a network. Design may not assume sync spinners, server round-trips, or auth gates anywhere." (Constitution §6, verbatim.) Consequences: no pull-to-refresh anywhere; distillery list bundled; all derivation local.

### NFR-4: No auth, ever

"**No account wall, ever.** No sign-up, no onboarding gate. First open → usable." (Constitution §6, verbatim.) Local-only v1: "No backend, no accounts, no cloud sync." (F1, verbatim.) No account-deletion flow is required (no accounts exist). Single-device, single-writer local database — no sync or conflict semantics.

### NFR-5: Platform

"Native mobile app via React Native + Expo, one codebase for iOS and Android. All data lives on-device. Distributed through the App Store and Google Play via EAS." (Constitution §2, verbatim.) Mobile-only v1 — no web surface (F3). Local persistence: Expo SQLite + SQLCipher + Drizzle ORM; database key in Expo SecureStore only — losing the key loses the catalog, which is why backup discoverability is a requirement, not a nicety. (Full stack pinning and CI/release detail: `addendum.md`.) `[ASSUMPTION — §11, stack-summary level]`

### NFR-6: English-only v1

"**English only for v1** … strings file from day one so localization is additive later, not a refactor." (Constitution §7, verbatim.) All user-facing strings externalized from the first commit; palate and share copy is template-composed for future localization.

### NFR-7: Dark baseline, token-based values only

Dark mode is the baseline, not a variant — no light-mode tokens in v1 (bar-room, low-light context). All spec and implementation values reference design-token names; raw dp/pt values appear only as platform constants (Apple HIG 44×44pt, Material 48×48dp, WCAG 4.5:1, 56dp chrome, 360/480dp breakpoints). One scarce amber accent spent only on commitment moments — never decoration, never large fills. Optical adjustments use annotated token math (`base ± correction`), never raw pixel values.

### NFR-8: Verdict vocabulary locked

Exactly **Disliked · Fine · Liked · Loved** — fixed order, icons 👎 😐 👍 ⭐, identical across capture, filter, display, edit, share artifacts, and palate evidence. Vocabulary, order, icons, and cross-surface consistency are frozen; changing any requires a founder-level re-decision and a sweep of every surface named in §4.

### NFR-9: Error vocabulary locked — seven codes, never user-visible

The product's entire error vocabulary is seven internal codes, each the only error its surface can raise (the seventh, `ERR_STORE_READ_FAILED`, was approved by Stirling on 2026-08-02 and is recorded in the Architecture spine, which owns the canonical list):

| Code | Surface | User-facing form |
|---|---|---|
| `ERR_ENTRY_WRITE_FAILED` | 4.1 Log Flow, 4.4 Edit | "Couldn't save — free up space and tap again." / "Couldn't save. Your changes are still here." + Try again |
| `ERR_ENTRY_NOT_FOUND` | 4.3 Detail, 4.4 Edit | "This entry can't be found." + Back |
| `ERR_PALATE_DERIVE_FAILED` | 4.5 Palate | "Your pours are still here — the palate view couldn't be drawn." + Go to Catalog |
| `ERR_SHARE_COMPOSE_FAILED` | 4.6 Share-Out | "This entry can't be read." + Back to entry |
| `ERR_BACKUP_FAILED` | 4.7 Settings / Data | Setup-time inline panel only; post-setup failures silent (FR-43) |
| `ERR_RESTORE_INVALID` | 4.7 Settings / Data | Failure panel + "Your current record was not changed." |
| `ERR_STORE_READ_FAILED` | 4.2 Home / Catalog | "Couldn't load your record." + Try again (FR-17) |

Codes are internal-only — never rendered to users. Users get Quiet Errors: plain-language, factual, actionable, blame-free ("no 'Oops', no exclamation marks"). `ERR_SHARE_SEND_FAILED` explicitly does not exist and will not (FR-39). Extending the locked set is a founder-level decision.

### NFR-10: Settings copy freeze — literal truth

Every claim on the Settings / Data page must remain **literally true** to ship — "We never see it", "collects no data", "anyone who can open that folder can read it", "Your current record was not changed." Any copy change on that page requires re-verifying literal truth against actual behavior; any behavior change that would falsify a frozen sentence is blocked until copy and behavior are reconciled. Truth conditions, stated explicitly so the freeze survives scrutiny: the app itself never transmits anything (the user's chosen Backup Folder may be cloud-synced by the OS or a provider — that is user-side behavior outside the app, and is exactly what "in a folder you choose" discloses); EAS Update delivers **code** over the air and collects nothing; store-provided crash reports are the only data leaving the device without a user-initiated send, and they are disclosed in the store privacy labels. The 2.2↔2.3 copy-parity rule (§4.4) and share-artifact byte-identity (FR-38) are frozen on the same terms.

### NFR-11: Performance budgets (requirements, not hopes)

Cold start to interactive < 2 s on mid-range Android · new-entry flow < 60 s end-to-end in real conditions (one-handed, low-light) · catalog scroll 60 fps, no jank, at 500+ entries · palate derivation < 100 ms at v1 volumes · single-field edit correction < 15 s.

### NFR-12: Accessibility floor

Tap targets ≥ Apple HIG 44×44pt / Material 48×48dp · WCAG AA 4.5:1 contrast for all interactive pairs on the dark baseline (muted hint text ≥ 3:1, never sole carrier of meaning) · color never the sole signal (✓ on selected chips, hollow↔solid sliders, dimmed disabled states) · screen-reader pass on log/browse/share flows, including announced dependent-field re-keys (FR-24) and word-form verdict announcements · one scroll container per page · prefers-reduced-motion respected (the save morph degrades to an instant swap) · OS font scaling to 130%.

### NFR-13: Privacy and store compliance

Privacy posture is a store asset: privacy labels truthfully state no data collected, no data shared, no tracking. Age rating 17+ (Apple) / 18+ (Play) for frequent alcohol references. Contact is deliberately thin: store listing email + in-app `mailto:` only. Releases via EAS Submit with a manual release gate — human approval required; OTA updates must respect runtime-version compatibility.

### NFR-14: Data integrity

Drizzle migrations must survive OTA (EAS Update) delivery, not just store releases. Backup import is Zod-validated before touching the local database (FR-48). Entries saved under older taxonomy versions are preserved as-is, never silently migrated. Backup snapshots write atomically (FR-42).

## 6. Voice, Tone & Copy Authority

Product-generated text follows locked voice rules, enforced at review:

- **Factual, actionable, blame-free.** No "Oops", no exclamation marks, no brand names in app copy, no "Are you sure?" theater, no bare OK/Cancel.
- **Honest about absence.** Empty fields render honestly empty; sparse data degrades by silent omission; nothing is framed as deficiency; no fabricated data anywhere (unset stays unset).
- **First person where it's the user's data** ("What I tasted", "My notes"); neutral elsewhere ("Details").
- **Evidence or silence.** Palate claims carry counts inline or one tap away; adjectives without counts are forbidden.
- **Frozen copy surfaces** (verbatim in page specs; changing them is a founder-level decision): the 5.1 copy table (NFR-10); share payload templates (FR-37); verdict vocabulary and icons (NFR-8); error notices (NFR-9); empty/no-results states (FR-17); palate framing lines (FR-31/32); 2.2↔2.3 parity strings.
- Contractual per-page copy not reproduced here lives in the page specs, which are the authoritative copy source.

## 7. Non-Goals (Explicit)

The Forgetful Drinker v1 **is not** and **will not**:

- **A web product** — no web surface of any kind (F3; deferred until a web surface gains a defined job, e.g. a shared-entry viewer).
- **An account system** — no sign-up, sign-in, OAuth, profiles, or account deletion flows; no backend, no app server, no cloud sync (F1).
- **A telemetry product** — no analytics, crash SDKs beyond store-provided reports, A/B tests, or behavioral tracking of any kind (F2). This includes no telemetry on share-target choice.
- **A social network** — no feed, profiles, follows, comments, or in-app social graph; no share-history surface.
- **A bottle database** — no pre-built catalog to search from, no barcode/label scanning; entries are user-entered.
- **A collection manager** — no pricing analytics, collection-value, or cellar-inventory tracking (price paid exists only as a personal note field).
- **A recommendation engine** — no in-app ML or "try next"; discovery is delegated deliberately to the share-to-AI hand-off.
- **A notification product** — no push, badges, email, or calendar interop; staleness is the only signal.
- **A deletion tool** — no delete in v1; records are corrected, never deleted; Disliked entries must survive.
- **A paid product** — free forever; no paywall, no upsell surfaces, no premium tier, no ads. This refusal is load-bearing: it anchors Drew's loyalty and Cole's trust as much as the privacy posture does.
- **A Frida-facing product** — zero screens for share recipients; the artifact is the whole experience.
- Also not v1: photos/ABV fields, direct Drive/iCloud API backup integration (share-sheet only), encrypted/passworded backups, localization at build, tablet layouts (§10), **external** deep links into drill-ins (share artifacts deliberately don't link back; the mandated in-app contextual links to Settings / Data per FR-17/FR-34 are not deep links), version history/undo/autosave.

## 8. MVP Scope

v1 **is** the MVP; all ten Trigger-Map features are confirmed v1 scope ("Defer: none"). Tiers guide design attention, not scope cuts.

### 8.1 In Scope

- Log flow: tap-and-slide capture, adaptive origin pickers, closed flavor lexicon, verdict-as-save, draft continuity (4.1). *[Must Have — origin pickers are Consider-tier within it: competence, not excellence]*
- Searchable personal catalog with verdict filter and activity ordering (4.2). *[Must Have]*
- Entry detail read view (4.3) and full edit with notes + price ownership (4.4). *[Must Have]*
- Derived palate view with honest threshold states (4.5). *[Must Have]*
- Share-out to friends and share-to-AI discovery prompts via OS share sheet (4.6). *[Must Have — highest-scoring feature, 11/11]*
- No account wall, instant first use (NFR-4). *[Must Have]*
- Backup export/import: automatic full-snapshot backup, manual export, validate-before-touch restore (4.7). *[Consider — "competence, not excellence"]*
- Zero-telemetry trust baseline with encrypted local storage from day one (NFR-1, NFR-5). *[Consider — guardrail, not afterthought]*
- Build-time data artifacts: `distilleries.json`, `flavor-lexicon.json`, `origin-options.json` (§10 OQ-5).
- Repository initialization: Git repo init with RN/Expo/pnpm `.gitignore` and GitHub remote, landing as part of the repo-init work at build start. `[ASSUMPTION — §11]`
- Implementation-phase execution: stories are implemented via the manual combined BMM×TEA loop (`_bmad-output/planning-artifacts/implementation-loop-manual.md`) from `epics.md` and `sprint-status.yaml`; story execution interleaves BMAD implementation tasks with BMAD TEA tasks in correct sequence (TEA ATDD before DEV); Epic 1 tooling stories are ATDD'd against observable behavior — the test-design skip path is not exercised in Epic 1. Batch PRs on GitHub are evaluated and accepted or rejected by Stirling; rejected PRs loop back into the implementation loop for remediation and re-review (bounded: 3 rejections on the same batch escalate to an explicit Stirling decision); **all** issues found during BMM/TEA tasks are fixed regardless of severity. **Gas City/OpenCode build automation is a separate workstream (founder decision, 2026-08-08)** — dev tooling only, never app dependencies; NFR-1/NFR-3 and the app dependency policy are unaffected. Its adopted decisions (orchestration via `city.toml`, step-per-task mapping, OpenCode as coding CLI, and the 2026-08-05 orchestration hardening contracts from the sibling implementation's lessons-learned report) are retained in `epics.md` Additional Requirements for that workstream. `[ASSUMPTION — §11]`
- BMAD Method toolchain: BMAD Method (`bmad-code-org/BMAD-METHOD`) with modules BMAD core, BMM (AI coding module), TEA, CIS, plus the community Infrastructure & DevOps module (`matthew-on-git/bmad-module-infrastructure-devops`); BMAD modules installed via devcontainer so they survive rebuilds; tool secrets are host-injected or host-mounted (never in image or repo) so they also survive rebuilds. The manual combined BMM×TEA loop (`_bmad-output/planning-artifacts/implementation-loop-manual.md`, with per-story E1 kickoff prompts) is the standing story-implementation method. `[ASSUMPTION — §11]`
- GitHub integration: private repo `github.com/StirlingGoetz/theforgetfuldrinker` (GitHub Free account) with the lean agent-git workflow — agent worktrees → local `integration/<batch>` branch → one CI-cleared PR per coherent batch to `main`, evaluated and accepted or rejected by Stirling via the manual loop (rejection loops back for remediation), merge via `gh` once CI is green (auto-merge where the plan tier permits), rebase-and-merge default. Git/GitHub configuration is validated by the BMAD Infrastructure & DevOps lead (Alex) with all findings remediated. Security posture: layered secret **and PII** prevention (pre-commit scan, CI scan, GitHub secret scanning + push protection — verified 2026-08-04: GHAS-gated on private repos, deferred-until-public, gitleaks pre-commit + CI layers compensate; git authentication via the **Windows Git Credential Manager bridge** so no git credential exists in the devcontainer, OIDC-only credentials, `noreply` commit identity) keeps the full history publishable — the repo may be made public one day; software-vulnerability scanning (Dependabot — free on private repos; dependency-review + CodeQL — GHAS-gated on private repos, deferred-with-trigger, compensated by `pnpm audit` + OSV-Scanner in CI and Semgrep CE SAST, scheduled audits) and leading-practice supply-chain hardening (full-SHA action pinning, frozen lockfile, OIDC, read-only `GITHUB_TOKEN`, SBOM + provenance, pnpm `onlyBuiltDependencies` allowlist and minimum release age). GitHub Free constraints acknowledged: private-repo enforcement features (branch-protection rulesets, required checks, auto-merge, CODEOWNERS enforcement) may be unavailable — compensating controls apply (manual-loop PR evaluation gate, merges wait for green CI via `gh`, local hooks, human-controlled `main` worktree), and any control needing a public repo or paid plan is documented deferred-with-trigger. `[ASSUMPTION — §11]`
- Monorepo hygiene as part of project design: pnpm workspace with `workspace:*`-only internal deps, single frozen root lockfile, shared base tsconfigs (`packages/config-typescript`), single root Biome config, Turborepo pipeline with explicit task dependencies and caching, public-entry-point imports only, no circular dependencies (CI-gated), consistent package scripts/naming. `[ASSUMPTION — §11]`

### 8.2 Out of Scope for MVP (deferred, with re-entry triggers)

- **Convex backend, accounts (Better Auth), sync/outbox** → re-enters only if the adoption signal (SM-5) justifies multi-device sync **and** the brief is amended first.
- **Sentry / PostHog** → only via explicit re-decision; zero telemetry is a product feature, not an oversight.
- **TanStack Start web app / Vercel** → when a web surface gains a defined job (e.g., shared-entry viewer).
- **Direct Drive/iCloud backup APIs** → only if share-sheet export proves inadequate in real use.
- **Push, transactional email, calendar** → permanently out barring fundamental scope change.
- **Peat-level / cask-type secondary filters** → future version (brief addendum caveat).
- **ASO** → deferred to launch preparation (title/subtitle/keywords around "whisky tasting notes", "rum journal", "spirit log").
- **Localization beyond English** → additive later by construction (NFR-6).

## 9. Success Metrics

Business goals are **deliberately qualitative** (founder decision, 2026-07-29) `[ASSUMPTION — §11, qualitative-by-design]`: no numeric thresholds, verifiable in real use and user testing. Zero telemetry (NFR-1) means every metric is measured by direct observation and user testing, never by instrumentation — that constraint is accepted by the founder and shapes every definition below.

**Primary**

- **SM-1 — Logging friction (BG0, THE ENGINE):** end-to-end entry time in real bar/dinner conditions; target < 60 s, one-handed, low-light, first session. A launch property, from first release. Validates FR-1…FR-8. Measurement: observed field tests (founder + friends), not analytics.
- **SM-2 — Recall works (BG1):** a user returns weeks later and retrieves a specific past entry by flavor, verdict, or name — without scrolling the full catalog. Emerges once a catalog spans weeks of tastings. Validates FR-13…FR-17. Measurement: retrieval tasks over matured personal catalogs (Cole-depth is the passing bar).

**Secondary**

- **SM-3 — Palate recognition (BG2):** at ~10 entries the derived view earns "yes, that IS what I like." Achievable within the first month of regular tasting. Validates FR-29…FR-33. Measurement: recognition interviews; a wrong palate view counts as failure, not a miss.
- **SM-4 — Share-out used (BG3):** both share paths exercised in the wild — friend artifacts and AI discovery prompts. From first release. Validates FR-35…FR-39. Measurement: sender self-report + recipient (Frida) actionability checks; artifact quality is assessed by whether a recipient can identify and buy the bottle with zero follow-up questions.
- **SM-5 — Organic adoption signal (BG4):** unprompted installs, mentions, or requests beyond the founder's circle; any genuine signal counts; deliberately no numeric threshold. Post-release: observed, not engineered. Qualitative markers: Cole exports a backup unprompted; Frida re-shares a find onward; occasionally a Frida becomes a Drew. Falsifiability: the absence of any organic signal across an observation window (window set by the founder at launch review) is itself the negative result, and feeds the deferral re-entry decisions in §8.2.

**Counter-metrics (do not optimize)**

- **SM-C1 — Engagement/retention metrics (DAU, session length, streaks):** must not be optimized — the only lawful levers for them (nudges, badges, feeds) violate NFR-2. A user who opens the app twice a month and trusts it is a success. Counterbalances SM-1/SM-2.
- **SM-C2 — Entry volume:** a big catalog of dead notes is failure, not growth; recall success (SM-2) at *any* catalog size outranks raw counts. Counterbalances SM-1.
- **SM-C3 — Share volume:** more shares at the cost of attribution links, growth hooks, or target-choice telemetry violates FR-37/FR-39's privacy posture. One share Frida can act on beats ten she can't. Counterbalances SM-4.
- **SM-C4 — Feature count:** the refusals are features (§7); scope additions that compromise "collects no data" or the 60-second budget regress the product even if they add capability. Counterbalances all.

## 10. Open Questions

1. **OQ-1 — Tablet layout** (from page spec 1.1 OQ#4): deferred, non-blocking; phone-first v1. *Owner: Stirling. Revisit: post-launch device-mix signal.*
2. **OQ-2 — Real-device visual verification:** dark base may read brown on OLED + night-shift; `color-text-disabled` (~3.2:1, AA-exempt) needs on-device contrast verification (recorded fallback `#7D6F61`). *Owner: Stirling. Revisit: first development build.*
3. **OQ-3 — Cole and Frida personas are inferred** (Drew is the only evidence-based persona). *Owner: Stirling. Revisit: first real-world shares and any user research.*
4. **OQ-4 — Backup permission mechanics untested:** persisted folder permissions (Android SAF / iOS file provider) and atomic full-snapshot write are implementation-critical and unproven; the setup-time test-file round-trip (FR-41) is the required proof. *Owner: architect/dev. Revisit: architecture phase — this is the riskiest technical area in v1.*
5. **OQ-5 — Data artifacts to produce:** `distilleries.json`, `flavor-lexicon.json`, `origin-options.json` content must be compiled from open sources at build. *Owner: Stirling. Revisit: asset-generation phase.*
6. **OQ-6 — Claim-row component promotion:** first-use-only design-system candidate; promote on second use or leave page-local. *Owner: architect. Revisit: UI implementation.*
7. **OQ-7 — Frida client rendering:** artifact legibility in real WhatsApp/Messages/mail clients is designed as copy but not test-verified. *Owner: Stirling. Revisit: first beta shares.*
8. **OQ-8 — Per-platform share-sheet and document-picker verification:** constitution §6 requires iOS and Android share targets and document pickers be verified per platform (share-out, manual export, restore). *Owner: Stirling + dev. Revisit: beta testing on both platforms.*
9. **OQ-9 — Composition floors and text caps (from reviewer gate):** degenerate share payloads for verdict-only entries (empty `{category}`, content-free AI prompt), free-text length caps for notes/price/edit-name (none specified; collides with the never-truncate display rule), and retired-taxonomy rendering on restore (old values preserved — how do they display?). *Owner: Stirling + architect. Revisit: architecture phase — defaults to propose: friend/find-similar targets degrade to type-or-generic category wording; buy target already requires a name.*

## 11. Assumptions Index

Every inferred decision in this document, surfaced for explicit confirmation:

- **§0/§4 title:** "The Forgetful Drinker" carried from the brief as working title; store listing name deferred with ASO. `[ASSUMPTION]`
- **§9:** qualitative-only metrics read as a deliberate founder decision (2026-07-29), not missing rigor; measurement-by-observation is the accepted consequence of NFR-1. `[ASSUMPTION]`
- **§5 NFR-5:** stack profile summarized to the level a requirements doc needs; pinned versions, CI workflows, and release machinery live in `addendum.md` and the constitution, not in NFRs. `[ASSUMPTION]`
- **§4.7:** "after every entry save" includes both create (4.1) and edit (4.4) saves, per the campfire ruling's "after every save" wording and the 1.1/2.3 save-success hook — but excludes no-op edit saves (FR-25, no writes). `[ASSUMPTION]`
- **§4.2 FR-18 / FR-9:** launch routing and the ＋ button resume a persisted Draft rather than starting fresh; the page specs specify silent byte-for-byte resume without naming this precedence explicitly. `[ASSUMPTION]`
- **§8.1:** Git repository initialization (init, `.gitignore`, GitHub remote) is in v1 scope as part of repo-init work; the constitution's CI/security posture implies the remote but no source document lists repo creation as a discrete work item. Confirmed at epics-and-stories kickoff, 2026-08-03. `[ASSUMPTION]`
- **§8.1:** Gas City orchestration + OpenCode agentic coding CLI are adopted as development tooling for the BMAD Implementation Phase (automation from `epics.md`/`sprint-status.yaml`); they are dev-environment tools, never app dependencies, so the constitution's dependency policy and privacy posture are unchanged. Confirmed at epics-and-stories kickoff, 2026-08-03. **Amended 2026-08-08: their implementation is a separate workstream, outside the epics in `epics.md`.** `[ASSUMPTION]`
- **§8.1:** BMAD Method toolchain (core, BMM, TEA, CIS + community Infrastructure & DevOps module), devcontainer persistence for all agentic tooling, the BMAD×TEA interleaved story execution sequence, the private GitHub remote `StirlingGoetz/theforgetfuldrinker`, and the lean agent-git worktree workflow (batch integration PRs, auto-merge, rebase-and-merge) are all adopted as build-process decisions. (Gas City step-per-task mapping — no pre-written integrations, inspiration only — is adopted for the separate Gas City workstream.) Confirmed at epics-and-stories kickoff, 2026-08-03; amended 2026-08-08. `[ASSUMPTION]`
- **§8.1:** PR governance and repo-hardening decisions: batch PRs are evaluated and accepted or rejected by Stirling via the manual loop, with rejected PRs looping back into the implementation loop for remediation; all issues found during BMM/TEA tasks are fixed regardless of severity; Git/GitHub configuration is validated by the Infrastructure & DevOps lead (Alex) with all findings remediated; layered secret **and PII** prevention (including `noreply` commit identity) keeps the full git history publishable (repo may be made public one day); security checks include software-vulnerability scanning and leading-practice supply-chain attack prevention (full-SHA action pinning, frozen lockfile, OIDC, read-only `GITHUB_TOKEN`, SBOM + provenance, pnpm hardening); the account is GitHub Free, so private-repo enforcement features (branch protection, required checks, auto-merge, CODEOWNERS) may be unavailable and compensating controls are documented; monorepo hygiene best practices are part of project design. Confirmed 2026-08-03. `[ASSUMPTION]`
- **§8.1:** Execution decisions: the manual combined BMM×TEA implementation loop (`implementation-loop-manual.md`, per-story E1 kickoff prompts) is the standing implementation method, with Stirling evaluating batch PRs; all agentic-tool secrets are host-injected or host-mounted so they survive devcontainer rebuilds and never enter the image or repo. Confirmed 2026-08-03; amended 2026-08-08 (no longer interim — Gas City automation is a separate workstream). `[ASSUMPTION]`
- **§8.1:** Orchestration hardening contracts (one owner per mutation with GitHub as completion authority; guarded provider startup over the standard claim protocol; bounded fail-closed recovery; stopped/running health envelopes; tracked-config/runtime-state/test-state separation; single-authorized-story pilot at concurrency one before scaling; dolt-specific guidance conditional on leaving the file provider) adopted from a sibling Gas City + OpenCode implementation's lessons-learned report — **reassigned 2026-08-08 to the separate Gas City workstream**, which inherits them. Confirmed 2026-08-05. `[ASSUMPTION]`

**Cleared by Stirling, 2026-08-02** (formerly assumptions, now confirmed decisions):
- Scotch origin set **includes "Islands"** (§3 Glossary, FR-5) — page spec 1.1 stands over the brief's earlier wording.
- **Notes are in the catalog search scope** (FR-14) — free-text user input must be searchable for recall; UX docs amended to match (2.1 page spec amendment #3 + OQ#5 resolved; UX spine EXPERIENCE.md).
- **American whiskey origin is a style picker** (bourbon · rye · Tennessee), not a region/state picker — "sub-categorization allows for specifying the state." Here the brief's platform-requirements wording stands over page spec 1.1's state picker; PRD §3 amended and page spec 1.1 amended in place (post-audit amendment #1, 2026-08-02). Final option lists are compiled in `origin-options.json` at build (OQ-5).
- **Restore is replace-with-confirmation** (FR-48), closing the reviewer-found data-loss gap: valid file → count-delta confirmation gate → replace; draft discarded with notice; fresh snapshot post-restore. Page spec 5.1 amended in place (post-audit amendment #1, 2026-08-02); the gate copy joins the frozen 5.1 copy table.
