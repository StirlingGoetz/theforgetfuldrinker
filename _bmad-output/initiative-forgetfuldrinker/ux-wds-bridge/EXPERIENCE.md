---
status: bridge-complete
updated: 2026-08-09
amended: 2026-08-09 — error vocabulary corrected 6 → 7 codes (ERR_STORE_READ_FAILED, approved 2026-08-02, spine AD-11 owns the canonical list); 3.1 milestone dismissal wording aligned to the 2026-08-05 founder ruling (record-owned flag traveling in backup snapshots)
source: WDS (Whiteport Design Studio) Phases 1–4 — 5 scenarios, 7 pages, all specified and validated (AUDIT-stamped 2026-07-31/08-01)
---

# EXPERIENCE — forgetfuldrinker (WDS Bridge Spine)

> **This is a discovery shim, not the source of truth.** The project's UX was designed via WDS, not bmad-ux. Each page summary below **distills and links** to its authoritative WDS page spec under `/workspace/design-artifacts/C-UX-Scenarios/` — those specs (object registries, interaction tables, EN copy, contracts) remain canonical. If anything here conflicts with a WDS spec, the WDS spec wins.
>
> **⚠ Read both halves of this spine.** This pair is one contract split in two: [EXPERIENCE.md](EXPERIENCE.md) owns IA, page states, interactions, accessibility, and journeys; [DESIGN.md](DESIGN.md) owns visual identity, tokens, and components. **Any agent reading this file MUST also read [DESIGN.md](DESIGN.md)** — neither half is sufficient alone, and they never contradict (if they appear to, the WDS artifacts are the arbiter).

---

## Information Architecture

Three home-level destinations in a persistent **bottom bar: Catalog · ＋Log · Palate**. The center ＋ is the log action (the product's engine), reachable from anywhere the bar is visible. **Settings is never a tab** — the ⚙ in the global header is the sole door to 5.1 Settings / Data.

- **Home-level pages** (bottom bar visible): 2.1 Home / Catalog · 3.1 Your Palate · (1.1 Log Flow is entered via ＋ or first-launch).
- **Drill-in pages** (bottom bar hidden, back-only drill-in header, contextual action bar): 2.2 Entry Detail · 2.3 Edit Entry · 4.1 Share-Out Flow · 5.1 Settings / Data · offline Privacy policy (`/privacy`, back-only, no action bar).
- **Launch routing rule:** first-ever open → 1.1 Log Flow; any open with existing entries → 2.1; empty catalog → 2.1 empty state (no splash, no gate, no routing magic).

---

## Pages (7/7 specified + validated)

### 1.1 Log Flow (New Entry) — Scenario 01 ⭐P1
The engine: capture a pour in under 60 seconds. Type chips lead identity (one tap filters the distillery list and loads the origin set — *type names the liquid, origin names the place*); distillery/brand via bundled offline chip list plus optional expression text; three bipolar sliders (third axis smooth↔punchy); **the verdict tap IS the save action**, morphing to ✓ Saved. Validation philosophy: nothing required, save never blocks — skipping identity entirely still saves type+origin+date, enrichable later in 2.3.
**States (4):** fresh draft · resumed draft (silent continuity) · saving (✓ morph + haptic) · write error (draft held, retry).
Canonical spec: [C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md](/workspace/design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md)

### 2.1 Home / Catalog — Scenario 02 ⭐P1
Dual job: front door + recall surface — search gets the top, log gets the thumb. Most-recent-**activity**-first ordering (created or last revised; displayed logged date stays the original), full-width hairline-separated rows (calm density at 500+ entries), icon-only verdict filter row with **Disliked first-class** ("never again" retrievability). Search scope: name, type, origin, flavor tags, expression, notes (notes confirmed in scope 2026-08-02, founder ruling at PRD bridge). Query state survives in-app navigation but not relaunch (fresh launch = calm default). Empty state carries [ Log a pour ] plus a quiet restore-from-backup link (post-audit amendment #2).
**States (5):** populated · active query · no results (one-tap full recovery) · empty catalog · read error.
Canonical spec: [C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md](/workspace/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md)

### 2.2 Entry Detail — Scenario 02 ⭐P1
"Restore the memory completely… and act on it." Centered identity block (the label moment, never truncated), read-mode chips/sliders, notes above details, sparse entries omit whole sections (11 of 18 objects conditional). Exactly two calm actions in the action bar: Share (4.1's engine mounts here) and Edit. **No delete in v1** — a correctable record is a trustworthy record; Disliked entries must survive. Single doorway (row tap from 2.1); handoffs are named contracts (→2.3 entry-ID-in + re-read on return; →4.1 entry ID only; parent-agnostic).
**States (4):** default (sections absent when data absent) · pressed · entry missing/corrupt (quiet full-page error) · long content (chips wrap, one scroll).
Canonical spec: [C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md](/workspace/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/2.2-entry-detail.md)

### 2.3 Edit Entry — Scenario 02 ⭐P1
"Keep the record true" — correction + enrichment on one surface, full correctability. Layout mirrors 2.2's verification order (not 1.1's capture order); owns notes + price fields (1.1 deliberately collects neither). Sparse inverts on the edit surface: absence is editable, not hidden. Specified *against* every dangerous behavior by name: no autosave, no undo, no change-summary, no disabled-until-dirty (Save never disabled), unset sliders stay unset (no fabricated data), type re-key clears origin visibly + SR-announced. Save confirmation = 2.2 re-rendered, no toast; save bumps the entry in 2.1's activity ordering.
**States (6):** default (pre-filled, empty fields honestly empty) · dirty · save success · save failure (changes held, retry) · entry missing on load · interrupted mid-edit (nothing typed ever lost).
Canonical spec: [C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md](/workspace/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/2.3-edit-entry.md)

### 3.1 Your Palate — Scenario 03 P2
Reflection with checkable provenance — "derivation you can check, phrased like a friend." Headline sentences, not charts; evidence counts inline before the tap; claim taps land on a filtered 2.1 list with filter state expressed only as visible search text + verdict chip (never hidden structured state). Locked floor policy: PATTERN FLOOR 3 (internal only, never user-facing) · FULL VIEW 10 (internal; R5 sharpening: "Patterns reflect the pours already in your record.") · observations always allowed. Derivation is pure: reads only, recomputes on open. Quietest entry in the product — tab-only, no badges, no nudges. Post-audit amendment: one-time 10-entry milestone CTA ("protect it" → 5.1 backup setup), shown once, dismissal = record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05 — never re-fires after a restore).
**States (5):** full (10+) · emerging (3–9) · near-empty (1–2) · zero entries (practically unreachable) · derivation failure.
Canonical spec: [C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md](/workspace/design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md)

### 4.1 Share-Out Flow — Scenario 04 P2
The entry-text sharing surface; chosen file exports/backups and optional feedback are separately disclosed by the offline policy. Single doorway (2.2 Share only, entry-ID-only contract); radio-row target switch across three full-label peers (tell a friend · find similar · buy this bottle — human/AI is a payload switch in one compose moment). **Preview is the promise:** the "EXACTLY WHAT SENDS:" bubble is verbatim, handed to the OS sheet byte-identical. Verdict word in the artifact's first sentence (works whole-scale, including Disliked = avoid-warning). Buy target carries succinct anti-fraud sentences; disabled-with-reason when the entry is unnamed; **share button never disabled**. Sparse data degrades by silent omission. Two-tap budget; bubble is the only scroll container.
**States (6):** compose · partial data · sparse/unnamed · editing · sheet open (dismiss → compose unchanged) · compose failure.
Canonical spec: [C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md](/workspace/design-artifacts/C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md)

### 5.1 Settings / Data — Scenario 05 P3
The trust model rendered as one calm screen. Automatic full-snapshot backups after every save (campfire ruling: backup failure is silent with retry at next save; staleness IS the notification — no badges, no push). Status row is the hero of the protected state (zero-tap "am I protected?"). Restore requires **no password** — the backup is a plain file and the copy says so honestly ("anyone who can open that folder can read it"); validate-before-touch makes "Your current record was not changed." a guarantee. Restore is never hidden or disabled.
**R5 About:** one summary — "No account, tracking or telemetry. Your local record is encrypted. Backups and exports you choose are plain JSON files; shares and feedback use your device's apps." — then Privacy policy → (one `/privacy` push), then Send feedback → (fixed CONTACT-1 recipient-only mailto, no prefill/automatic send). Always live through every overlay; one back returns to held Settings. Policy: bundled strings, one ordinary scroll, heading roles, font scaling, selectable contact, no data/network/effects/browser/CTA. Ordered hosting copy: `docs/privacy-policy.md`; evidence/limits: `docs/privacy-claims.md`. Hosting/Console/inbox/native evidence remain pending; owner reconciles after PR751 is in the EXACT actual release candidate, no integration prerequisite.
**States (5):** A not-set-up · B protected · C restore success · D restore failed · E working (spinner overlay).
Canonical spec: [C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md](/workspace/design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md)

---

## Interaction Patterns

- **Verdict-as-save** — the closing gesture of logging is the verdict tap itself; no separate save button on 1.1.
- **Save never blocks** — nothing is required; disabled-until-dirty and validation walls are specified against by name.
- **Single doorways + parent-agnostic contracts** — each drill-in page has exactly one entry point and names its handoff contracts (entry-ID-in, re-read-on-return, context preservation).
- **Preview is the promise** (4.1) — what the user sees in the bubble is byte-identical to what sends.
- **Recompute on open** (3.1) — derivation is pure; no cached claims, no pull-to-refresh.
- **Quiet errors** — full-page or inline quiet notices with a recovery action; never blank pages, never crashes, never toasts as the only confirmation (2.3's save confirms via re-render).
- **Calm chrome** — pinned header/action-bar chrome is flush (space-zero hairline); amber is scarce; no badges, feeds, or nudges anywhere.

## Accessibility Rules

- Tap targets meet platform minimums (Apple HIG 44×44pt / Material 48×48dp).
- All interactive color pairs ≥ WCAG AA on the dark baseline; `color-text-disabled` is the one AA-exempt token (flagged for real-device check).
- **Color is never the sole signal** — selected chips carry ✓, sliders differ hollow↔solid, disabled greys its text.
- State changes that re-key dependent fields are screen-reader-announced (e.g. type re-key clearing origin).
- One scroll container per page — no nested scroll regions.
- Error and disabled states are never carried by color alone.

---

## Locked Vocabulary (do not drift)

- **Verdict scale (exactly 4 points, in order):** **Disliked · Fine · Liked · Loved** — even scale forces a lean; each verdict encodes a recall-time action; icons 👎😐👍⭐. Used identically in capture (1.1), filter (2.1), display (2.2), and edit (2.3).
- **Error codes (exactly 7; never user-visible — users see plain-language quiet notices only; canonical list owned by Architecture spine AD-11):**
  `ERR_ENTRY_WRITE_FAILED` (1.1, 2.3) · `ERR_ENTRY_NOT_FOUND` (2.2, 2.3) · `ERR_PALATE_DERIVE_FAILED` (3.1) · `ERR_SHARE_COMPOSE_FAILED` (4.1) · `ERR_BACKUP_FAILED` (5.1) · `ERR_RESTORE_INVALID` (5.1) · `ERR_STORE_READ_FAILED` (2.1 — covers the catalog read-error state "Couldn't load your record." + Try again; seventh code approved by Stirling 2026-08-02).
  **`ERR_SHARE_SEND_FAILED` explicitly does not exist and will not** — send failure is owned by the OS, outside what the app can know (4.1 non-error ruling).
- **5.1 copy freeze rule:** every claim on the Settings / Data page must remain literally true to ship — "We never see it," "No account, tracking or telemetry," "anyone who can open that folder can read it." Copy changes on that page require re-verifying literal truth.

---

## User Journeys (5 scenarios)

1. **Drew Logs the Pour** ⭐P1 — the BG0 engine: cold open → type → origin → tags/sliders → verdict-as-save inside the <60s budget. [Outline](/workspace/design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/01-drew-logs-the-pour.md) · pages: 1.1
2. **Cole Proves the Record** ⭐P1 — BG1 recall at depth: find it (2.1) → trust it (2.2) → keep it true (2.3); 8/8 round-trip contracts verified. [Outline](/workspace/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/02-cole-proves-the-record.md) · pages: 2.1, 2.2, 2.3
3. **Drew Meets His Palate** P2 — BG2 payoff: tab → derived view with checkable provenance → claim tap lands on the evidence list; honest emerging/near-empty states pre-10. [Outline](/workspace/design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/03-drew-meets-his-palate.md) · pages: 3.1
4. **Drew Shares, Frida Acts** P2 — BG3→BG4: 2.2 Share → choose target (friend / find-similar / buy) → verbatim preview → OS sheet; Frida is served entirely as receiving-end artifact, zero screens of her own. [Outline](/workspace/design-artifacts/C-UX-Scenarios/04-drew-shares-frida-acts/04-drew-shares-frida-acts.md) · pages: 4.1
5. **Cole Protects the Record** P3 — BG1 durability guardrail: ⚙ → backup folder setup → silent automatic snapshots → validate-before-touch restore; discoverable without nagging. [Outline](/workspace/design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/05-cole-protects-the-record.md) · pages: 5.1

Scenario index + 7/7 coverage matrix: [C-UX-Scenarios/00-ux-scenarios.md](/workspace/design-artifacts/C-UX-Scenarios/00-ux-scenarios.md)
