# Extract: Scenarios 03–05 — Page Specs 3.1, 4.1, 5.1

**Project:** forgetfuldrinker · **Extracted:** 2026-08-02 · **Purpose:** FR raw material for PRD bridge run
**Sources:** `design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/**`, `04-drew-shares-frida-acts/**`, `05-cole-protects-the-record/**`

---

## 3.1 Your Palate (Scenario 03 — Drew Meets His Palate)

### Purpose & persona
- **Persona:** 🌱 Drew the Developing Enthusiast (Primary), a month in, ~10–12 entries, curiosity-driven visit with no pour in hand.
- **Goal:** Reflect his taste back from real history — recognizably true, in plain language with vocabulary he can keep — without ever fabricating a profile. Business goal: BG2 (A Meaningful Palate View — THE PAYOFF, Priority #3).
- **Route:** top-level tab on global bottom bar (Catalog · ＋Log · Palate); Expo Router candidate `/palate`. Never a launch target (2.1 launch-routing contract); no notifications, badges, or nudges route here (zero-nag constitution).

### Derivation policy (locked 2026-07-31, founder-confirmed) — core FR material
| Name | Value | Rule | User-facing? |
|---|---|---|---|
| **PATTERN FLOOR** | **3** | No "you keep loving X" claim without ≥3 supporting entries | Never as a number |
| **FULL VIEW** | **10** | Page-level completeness anchor | The only threshold copy ever mentions |
| **Observations** | any count | Raw facts phrased as counts ("2 of your 5 pours had vanilla") — honest at any level | Always, labeled as counts |

- **Derivation substrate:** amended flavor lexicon (2026-07-31 — starter-10 + 7 families); leanings compute from **family groupings**, not just raw tag counts (two empirical axes: rum grassy/funky ↔ sweet/fruity/oaky; whisky distillery-character ↔ cask-character).
- **Derivation is pure & local:** reads entries only, never writes; recomputed on every open (no caching, no spinner, no pull-to-refresh).
- **Statistics/aggregations computed:** ranked favored flavor tags with evidence counts (fractions of the relevant verdict set, e.g. `— 5 of 8 Loved`); type/origin leanings from family groupings (e.g. "Scotch · Islay leads — 4"); intensity tendencies from answered sliders only (`You lean punchy over smooth (4 of 6 answered)`); raw observations (verdict counts, tag tallies).
- **Minimum-data thresholds:** claims floor = ≥3 supporting entries per claim (subsections have **independent floors** and self-omit below floor); intensity row floor = ≥3 entries with that slider answered; **unset sliders never counted** (no-fabricated-data rule). Full view anchor = 10 entries.

### States (data-driven; states not variants)
| State | Behavior |
|---|---|
| **Full (10+ entries)** | Header + context line + headline claim + Claims List (all floor-passing subsections) + bottom bar. Claims ranked by evidence strength; every claim tappable. Observations section absent (subsumed by claims). |
| **Emerging (3–9)** | Floor-passing claims framed as early signal + Observations ("So far, in counts") + sharpening line. Patterns and tallies visually separated. Emerging ≠ shrunken full view — framing copy changes ("Early signal from {n} pours:", "so far" inside the headline sentence). |
| **Near-empty (1–2)** | Header + empty statement + observations + single "Log a pour" CTA + bottom bar. No headline claim, no claims list. |
| **Zero entries** | Near-empty minus counts; practically unreachable (launch routing → 1.1). |
| **Derivation failure** | `ERR_PALATE_DERIVE_FAILED` — "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog" link. Quiet, blame-free. |

### User actions → system responses
- **Tap headline claim** (`palate-headline-claim`, whole sentence is ≥48dp tap target) → 2.1 Catalog with claim's filters applied (the evidence set).
- **Tap flavor claim row** → 2.1 with that tag active in search/filter; from there any row → 2.2.
- **Tap leaning row** → 2.1 with type/origin filter applied.
- **Tap "Log a pour" CTA** (near-empty only) → 1.1 Log Flow; post-save lands 2.1 per existing contract.
- **Tap Palate tab (active)** → scroll-to-top (matches 2.1).
- **Android back** → 2.1 Catalog.
- **One-time milestone suggestion (State: first full-view unlock, ≥10 entries):** shows `Your palate is taking shape — protect it` + `Set up automatic backups` → deep link to 5.1 State A. Shown **once**; dismissal persisted as a local flag (zero telemetry). Additive copy + one outbound link only.
- **Explicit non-interactions:** no pull-to-refresh; no share button (Scenario 04 owns share); no tap-to-correct feedback (fix via 2.3; the page never asks for validation); no time-window filters; no scroll-reveal/count-up effects; no charts/radar/percentiles; no social comparison; no gamification; no recommendations/"try next".

### Handoff contracts
- **→ 2.1 (claim taps):** filter state expressed **only** as visible search text + verdict chip — never hidden structured state; query visible and clearable (type in 2.1's search scope per 2026-08-01 amendment). He must always see *why* the list is filtered.
- **← from tabs:** Palate recomputes on every open — no stale derivation after a 2.3 edit.

### Verdict vocabulary & copy rules
- Evidence rendered as **fractions of the relevant verdict set** (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)); never bare counts, **never percentages** ("5-of-8 is checkable, 62% is astrology"), never scores or ranks-as-numbers.
- Verdict words (Disliked/Fine/Liked/Loved) appear in evidence fractions and observation counts (`Loved 4 of 6`).
- **Voice rules:** every interpretive statement carries evidence inline or one tap away (adjectives without counts forbidden); his lexicon never the industry's (real-vocabulary mappings like hogo/esters invisible in v1); emerging honesty is tonal ("Early signal", "so far"); zero-nag extends to derivation (no accuracy prompts, no "Palate unlocked!" chrome).
- Claims are template-composed (`You keep {verb} {tag}`) for future localization; EN-only v1.

### Contractual copy (exact)
- Title: `Your Palate`
- Context line: `From your {n} pours:` (full) / `Early signal from {n} pours:` (emerging)
- Headline pattern: `You keep {loving / reaching for} {tag} — usually with {tag} close behind.` ("keep" encodes the ≥3 floor honestly; emerging adds "so far" inside the sentence)
- Section labels: `What you keep reaching for` · `Your leanings` · `How you drink`
- Claim rows: `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator) · `{Type} · {Origin} leads — {k}`
- Intensity: `You lean {pole} over {pole} ({k} of {n} answered)`
- Observations label: `So far, in counts`
- Sharpening line (emerging only; only user-facing threshold copy): `The picture sharpens as you log — around 10 pours it gets genuinely interesting.`
- Milestone suggestion (one-time): `Your palate is taking shape — protect it` + `Set up automatic backups`
- Near-empty: `Your palate emerges from what you log.` + `{n} pours logged · {liked} Liked · {loved} Loved` (founder-ruled 2026-10-31: zeros always shown; "1 pour logged" at one pour) + `Log a pour`
- Derivation failure: `Your pours are still here — the palate view couldn't be drawn.` + `Go to Catalog`
- Accessibility: SR claim row reads as one link with full evidence ("Smoke — in 5 of your 8 Loved pours, link"); evidence counts are load-bearing and must meet WCAG AA 4.5:1; headline always fully readable on arrival (recognition cannot depend on scrolling).

---

## 4.1 Share-Out Flow (Scenario 04 — Drew Shares, Frida Acts)

### Purpose & persona
- **Personas:** 🌱 Drew (sender, one-handed at the bar); 💬 Frida the Friend (receiver, **never installs the app** — WhatsApp is her entire product surface).
- **Goal:** Turn a logged entry into something actionable on the other side — friend artifact or AI prompt — sent via the OS share sheet. Business: BG3 (Share-Out Gets Used, Priority #4) → BG4 (Organic Adoption, Priority #5). The share artifact is the product's only growth surface.
- **Route:** drill-in child of entry detail; Expo Router candidate `/entry/[id]/share`. Bottom bar hidden (drill-in).

### What is shared (payloads — exact templates)
- **Format:** plain text only, composed locally, template-composed (EN v1, localization owns templates). **No links, no app attribution, no hashtags, no "sent from forgetfuldrinker", no images.**
- **Mechanism:** OS share sheet exclusively. The sheet is the final target picker (WhatsApp vs. AI app). No link generation, no web preview page, no in-app share history, no inbound share receiving, no in-app copy button (the OS sheet owns copying).
- **Payload 1 — Friend artifact** (anatomy: category → identity → experience; less-specific → more-specific):
  - Intro sentence with **verdict word in line 1** (founder rule): Loved → `I loved this {category}:` · Liked → `I liked this {category}:` · Fine → `This {category} was fine:` · Disliked → `I disliked this {category}:` (disliked = honest avoid-warning).
  - Identity line: `{Distillery} {Expression}` — omitted if unnamed.
  - Experience line: `{Tag} and {tag} — {intensity}.` — omits absent parts silently.
  - Rules: `category` = `{origin} {type}` ("Islay single malt"; origin omitted when taxonomy has none); unnamed entry → date joins intro (`I liked this {category}, logged {date}.`); tags = his chip words, **max 3**; intensity = answered slider poles only; **never** notes, price, or app name in payload.
- **Payload 2 — AI · find similar:** `Find me other {type}s similar to one I {verdict word}: {Distillery Expression} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each.` (Composes from type/origin/tags alone when unnamed.)
- **Payload 3 — AI · buy this bottle:** `Find the best current price for {Distillery Expression} ({category}) from reputable online shops. Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status.` (Anti-fraud guidance: phantom stock, bait pricing; full sentences, visible before they protect. **Requires identity** — disabled for unnamed entries.)

### User actions → system responses
- **Tap target radio row** (`Tell a friend` [default, pre-selected every open — no target memory] / `Ask AI · find similar` / `Ask AI · buy this bottle`) → payload bubble recomposes instantly, atomically, locally (no spinner). Session-local edits **not** carried across a target switch.
- **Tap ✎ Edit** → bubble becomes editable multiline field pre-filled with composed payload; done-editing returns to preview with edits. Edits session-local; leaving 4.1 discards. Whitespace-only edit → composed payload reasserts quietly (no validation error; tap Edit again to retry).
- **Tap sparse-name note link** (unnamed entries) → 2.3 Edit Entry; returning recomposes payload (name may now exist).
- **Tap `Share…`** (never disabled — a composed payload always exists) → OS share sheet opens with the bubble's **exact current text** (byte-identical WYSIWYG; nothing appended at send time). Send → return to 2.2 (no confirmation toast — return IS the confirmation). Sheet dismissed → stay on 4.1, payload intact; **a canceled sheet is not an error**.
- **Back (button or Android back)** → 2.2, no dirty-check.

### States
| State | Behavior |
|---|---|
| Default (compose) | Entry readable + named — full artifact, all actions |
| Partial data | No tags and/or no answered sliders — experience line omits absent parts silently |
| Sparse (unnamed) | Date-in-intro payload + sparse note; buy row disabled with inline reason `needs a logged name`; friend + find-similar available |
| Editing | Bubble = editable multiline, keyboard open |
| Sheet open | OS sheet owns screen; dismiss → compose unchanged |
| Compose failure | `ERR_SHARE_COMPOSE_FAILED` — full-page quiet error `This entry can't be read.` + `Back to entry`; nothing sent, nothing lost |
| Loading / Empty | Deliberately absent — local instant compose; unreadable entry = failure state |

### Privacy posture (never shared)
- Never in payload: tasting notes, price, app name/attribution, links, hashtags. Nothing leaves the device except what the user sends through their own chosen app. No telemetry on target choice. Share history surface forbidden.
- **Frida without the app:** receives one self-contained plain-text message (category, exact identity, verdict + his flavor words) — can find the bottle in a store or order it in a bar with zero installs, zero links, zero sign-up. Her questions answered by the artifact itself: What is it? (category) · Which one exactly? (identity) · Why would I like it? (verdict + his words).

### Handoff contracts
- **← 2.2:** entry ID only; 4.1 re-reads the record from local store, never trusts passed data.
- **→ OS sheet:** plain text byte-identical to bubble.
- **→ 2.3 (sparse note):** entry ID; 2.3 opens parent-agnostic; return recomposes.
- Reads entries only; never writes (edits session-local).

### Contractual copy (exact)
- Title `Share` · label `WHO'S IT FOR?` · radios `Tell a friend` / `Ask AI · find similar` / `Ask AI · buy this bottle` · disabled reason `needs a logged name` · preview label `EXACTLY WHAT SENDS:` · `Edit` · `Share…` · sparse note `No name logged yet — add one in Edit for a findable share.` · error `This entry can't be read.` + `Back to entry`
- Non-errors by name: sheet dismissal, sparse entry, disabled buy target, send failure (owned by OS; **no `ERR_SHARE_SEND_FAILED` exists or will**).

---

## 5.1 Settings / Data (Scenario 05 — Cole Protects the Record)

### Purpose & persona
- **Persona:** 📚 Cole the Collector (Secondary) — catalog hundreds of entries deep; setup visit is calm/self-directed, restore visit is urgent (new phone, record gone).
- **Goal:** Make the record survivable with a backup the user controls end-to-end — no account, no OAuth, no app server. Durability guardrail for BG1 + trust posture for BG4. **Every claim on this page is literally true** (5.1 copy freeze).
- **Route:** drill-in child of catalog route; bottom bar hidden. Entry points: 2.1 → ⚙ icon (primary, always one tap away); 3.1 milestone CTA → State A; 2.1 empty state → "Restore from backup" link → State A with restore focused. Never pushed; no notifications.

### Backup semantics (core contract)
1. **Set-and-forget automatic backup** (Microsoft Authenticator model): one-time folder setup via OS folder picker (SAF/file provider) with **persisted read/write permission**; thereafter the app backs up **automatically after every entry save, silently**.
2. **Full snapshots, not deltas:** every backup is the complete encrypted-catalog export written **atomically**; a single successful retry captures everything including offline entries.
3. **Backup failure ≠ data failure:** entry saves **always succeed locally** (SQLCipher); a failed backup write never interrupts the save, never notifies, and retries at the next save. Worst case: entries made since the last successful backup. Save-success hook from 1.1/2.3 is fire-and-forget — the backup writer never blocks or fails the save.
4. **Post-setup backup failures are silent with automatic retry** (campfire ruling) — no quiet-note exception, no push notifications, no badges.
5. **Staleness is the notification:** the status row's "Last backup" date simply stops advancing on persistent failure — identical styling, no color escalation, no badge.
6. **Setup-time folder validation (V1):** persisted permission granted AND test-file round-trip (write → read → delete) succeeds; on selection the first full backup is written **immediately** so the user watches a real timestamp appear (proof at setup, not promises). Failure → `ERR_BACKUP_FAILED` inline panel with plain reason; button stays live. Canceled picker = no change, no message (not an error).
7. **Change folder:** always reachable (never disabled — changing folder is often the fix); backup immediately to new folder; old folder's file left untouched (user's data, user's call).
8. **Backup file is a plain file, no password:** catalog data is personal, not secret; the SQLCipher key dies with the phone, so device-key encryption would make restore impossible. Restoration that succeeds beats encryption that locks out its owner (founder rule 2026-08-01). Copy states plainly: "anyone who can open that folder can read it."
9. **Manual export** (`Export a copy now`): writes current catalog → OS save sheet; independent of automatic backup (works in State A, no folder setup required); fire-and-forget — the OS owns failure; success = transient `Copy saved ✓`, auto-reverts.

### Restore semantics (core contract)
1. `Restore from backup` → OS document picker. **Never hidden, never disabled in any state** — same position in every state (muscle-memory stable for the emergency visit).
2. **Validate before touching (V2 — the critical one):** file parses as app backup AND Zod schema passes AND version compatible AND entry count ≥ 0 — **entirely before any write**.
3. Valid → restore → **State C** (success panel with proof: entry count + backup date; proof count = post-restore DB count) → `View my catalog` → 2.1 Home with restored catalog loaded.
4. Invalid → `ERR_RESTORE_INVALID` → **State D** (failure panel: reason + reassurance `Your current record was not changed.` — a guarantee, not a hope) → `Try another file` re-opens picker; back → origin.
5. Canceled picker → no change, no message (not an error).

### States
| State | Trigger | Visible | Exit |
|---|---|---|---|
| **A — Not set up** | No folder configured | Header, setup copy + `Choose a backup folder`, Export/Restore, About | Setup completes → B; restore → C/D; back → origin |
| **B — Protected** | Folder configured | Header, status row (✓ + last backup + folder) + `Change folder`, Export/Restore, About | Back → origin; restore → C/D |
| **C — Restore success** | Validated restore done | Header + success panel + `View my catalog` (replaces sections 2–3) | Button → 2.1 Home |
| **D — Restore failed** | File failed validation | Header + failure panel + `Try another file` (replaces sections 2–3) | Button → picker; back → origin |
| **E — Working** | Folder write / restore in progress | Spinner on invoked button; page inert (single-operation page, no concurrent actions) | OS picker/sheet dismissal only |

- States C/D are temporary overlays, not destinations; announced on entry via polite live region.
- Stale backup is **not a state** — timestamp ages within State B with identical styling.

### Every settings option present (exhaustive)
1. `Choose a backup folder` (State A, primary CTA) — one-time OS folder picker setup.
2. `Change folder` (State B, quiet text button, never disabled).
3. `Export a copy now` (secondary button, always present).
4. `Restore from backup` (secondary button, always present, never disabled).
5. `Send feedback →` — `mailto:` intent to user's own mail app; no in-app form; nothing leaves the device except what the user sends.
6. Status row (State B readout): `✓ Backed up` / `Last backup: {relative date}, {time}` / `Folder: {display name}` (line 3 truncation-permitted with ellipsis).
- **Deliberately absent (constitution decisions made visible):** account section, cloud-brand picker, backup-frequency control (every save, always), notifications section, telemetry toggle, backup-health scores, password-encrypted backup, push notifications for failure.

### Contractual copy (5.1 copy freeze — verbatim, must remain literally true)
| Object | Exact copy |
|---|---|
| Title | `Settings / Data` |
| Section labels | `AUTOMATIC BACKUP` · `EXPORT / RESTORE` |
| Setup headline | `Protect your record` |
| Setup body | `Back up automatically after every pour you log. Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.` |
| Setup button | `Choose a backup folder` |
| Status row | `✓ Backed up` / `Last backup: {relative date}, {time}` / `Folder: {name}` |
| Change folder | `Change folder` |
| Export | `Export a copy now` (+ transient `Copy saved ✓`) |
| Restore | `Restore from backup` |
| Privacy statement | `This app collects no data. Everything stays on your device and in your backup folder.` |
| Feedback | `Send feedback →` |
| State C | `✓ Record restored` / `{n} entries restored` / `Backup from {date}` + `View my catalog` |
| State D | `Couldn't restore` / `This file isn't a valid backup, or it's from an older app version.` / `Your current record was not changed.` + `Try another file` |
| `ERR_BACKUP_FAILED` panel (setup-time only) | `Couldn't use that folder. It may be read-only or unavailable.` |

- **Voice rules:** no exclamation marks (trust is built with periods); no brand names in UI copy ("a folder you choose," not "Google Drive" — the OS picker shows the brand); "We never see it" and "collects no data" are factual claims (zero telemetry) that **must remain literally true to ship**; failure copy carries two facts: what happened + the existing record is safe.
- Accessibility: status row reads as one announcement ("Backed up. Last backup today, 21:14. Folder: Drive/forgetfuldrinker"); ✓ never carries meaning alone; State D reassurance line weighted above body (`text-md`/500) and included in the announcement.

### The 6 locked error codes (complete vocabulary — never user-visible as codes)
| Code | Page | Trigger | User-facing surface |
|---|---|---|---|
| `ERR_ENTRY_WRITE_FAILED` | 1.1/2.3 | Entry save write failure | Single-error precedent (per 1.1/2.3 specs) |
| `ERR_ENTRY_NOT_FOUND` | 2.2/2.3 | Entry record missing | Per 2.2/2.3 specs |
| `ERR_PALATE_DERIVE_FAILED` | 3.1 | Derivation failure | "Your pours are still here — the palate view couldn't be drawn." + `Go to Catalog` |
| `ERR_SHARE_COMPOSE_FAILED` | 4.1 | Entry unreadable at open/re-read | `This entry can't be read.` + `Back to entry` (full-page quiet error) |
| `ERR_BACKUP_FAILED` | 5.1 | Folder unusable at setup/change (post-setup failures silent-retry) | Inline panel: `Couldn't use that folder. It may be read-only or unavailable.`; retry stays live |
| `ERR_RESTORE_INVALID` | 5.1 | Restore file failed validation | State D panel (reason + `Your current record was not changed.`) |

All six follow the single-error-per-page precedent; none surfaced to users as codes (copy only). A canceled picker/sheet is never an error.

---

## Cross-cutting invariants (Scenarios 03–05)
- Offline-always, dark mode baseline, EN-only v1, zero telemetry (no A/B variants anywhere), no auth concept, native mobile only.
- Verdict vocabulary locked: Disliked / Fine / Liked / Loved (travels into share payload intro lines; appears in palate evidence fractions).
- All three pages are read-mostly: 3.1 and 4.1 read entries only, never write; 5.1 writes only backup files and restores.
- Post-audit amendments pending on other specs: 3.1 milestone CTA (applied 2026-08-01), 2.1 empty-state "Restore from backup" link (amendment #2 pending).
