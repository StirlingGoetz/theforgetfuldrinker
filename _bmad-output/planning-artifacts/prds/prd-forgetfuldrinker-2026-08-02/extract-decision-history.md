# Extract: Decision History — Forgetful Drinker (WDS Phases 0–4)

**Source:** `/workspace/design-artifacts/_progress/00-design-log.md` + `/workspace/design-artifacts/_progress/validation-report.md`
**Extracted:** 2026-08-02 · For PRD bridge run
**Project state at extraction:** Phase 4 complete — 7/7 pages specified and validated; awaiting Phase 5 (development) routing.

---

## 1. Locked Decisions

### Platform / stack (Phase 0–1, 2026-07-28/29)
- **Approved custom stack:** TypeScript 7 / Turborepo / Expo (React Native) / TanStack Start / Convex; offline-first SQLite + outbox. Component library: custom-hybrid (shadcn/ui web, Uniwind + project-owned native).
- **F1 — Honor the brief: local-only v1.** Stack's Convex + Better Auth contradicted the brief's local-only model → backend/auth **deferred** out of v1.
- **F3 — Mobile-only v1.** Stack's TanStack Start/Vercel web surface contradicted the mobile-only brief → web **deferred**.
- **F5 — TravelSync residue (authz roles, conflict policies, calendar, email) ruled out of scope** for this product.

### Telemetry / nag rulings (Phase 1+, repeated throughout)
- **F2 — Strict zero telemetry.** Stack's Sentry + PostHog rejected; **store crash reports only** (app-store crash reporting is the sole exception).
- **Zero-nag is structural:** no badges, no push notifications, no launch-landing nudges anywhere. Backup "staleness IS the notification" (campfire ruling); the one-time 10-entry milestone CTA is shown once, dismissal = local flag with zero telemetry.
- **No variants / no A/B tests** anywhere — zero telemetry forbids them.

### Backup mechanism (Phase 1 + Phase 4, 5.1 specified 2026-08-01)
- **F4 — Share-sheet export/import via the user's own Drive/iCloud; no OAuth, no app server.**
- **Campfire ruling (founder, locked):** full-snapshot automatic backup **after every save**; entry save always succeeds locally; backup failure is **silent with retry at next save**; worst case = entries since last successful backup; staleness is the only notification (quiet-note exception withdrawn).
- **No-password ruling (founder, locked):** restore requires no password — catalog is personal, not secret; backup file is a **plain file** (SQLCipher key dies with the phone); honesty copy locked: "anyone who can open that folder can read it."
- **Validate-before-touch restore** makes "Your current record was not changed." a guarantee; restore never hidden/disabled.

### Verdict vocabulary lock (1.1, 2026-07-31; re-verified in every audit)
- **4-point even scale, locked vocabulary: Disliked · Fine · Liked · Loved** — icons 👎😐👍⭐ identical across all pages; even scale forces a lean; each verdict encodes a recall-time action; Disliked is a first-class filter target ("never again" retrievability). Verdict gesture = the save action (pinned bottom bar).
- `verdict-selector.md` extracted to the DS with the vocabulary locked across 4 usage contexts.

### Error-code lock (single-error-per-page precedent, locked across specs)
Six codes, each the *only* error its surface can raise:
`ERR_ENTRY_WRITE_FAILED` (1.1) · `ERR_ENTRY_NOT_FOUND` (2.2, quiet) · `ERR_PALATE_DERIVE_FAILED` (3.1) · `ERR_SHARE_COMPOSE_FAILED` (4.1) · `ERR_BACKUP_FAILED` + `ERR_RESTORE_INVALID` (5.1).

### Copy freezes (founder rulings, locked)
- Verdict word appears in the **first sentence** of any share artifact (works across the whole scale, including Disliked = avoid-warning).
- Share preview-is-the-promise: "EXACTLY WHAT SENDS:" verbatim bubble; OS-sheet handoff is **byte-identical** text; no app attribution in the artifact voice.
- 5.1 trust copy must remain literally true to ship: "We never see it," "collects no data," "anyone who can open that folder can read it."
- 2.2/2.3 copy parity rule: byte-identical strings between detail and edit surfaces.
- Palate copy only ever references "~10 entries"; the number 3 exists only in derivation logic, never in user-facing copy.

### Palate derivation policy (locked 2026-07-31, founder-confirmed)
- **PATTERN FLOOR = 3** (internal; no claim without ≥3 supporting entries; never user-facing).
- **FULL VIEW = 10** (the only user-facing threshold; matches all upstream artifacts).
- **Observations always allowed** (counts phrased as counts at any level).
- States: 1–2 entries near-empty honest state · 3–9 emerging patterns · 10+ full view (every claim still floor-checked).
- Derivation is pure: reads only, recomputes on open. Fractions, not percentages ("5 of 8", not "62%").

### Flavor lexicon (amended from 12-source taxonomy research, founder-confirmed 2026-07-31)
- Starter set 8→**10**: +Honey, +Apple & Pear, +Tropical Fruit; −Leather, −Pepper (demoted to families). Oak/Wood duplication resolved (family = "Aged & Woody"). 7 families: Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain.
- Correction recorded: **no 2022 revision of the SWRI whisky wheel exists** (earlier citation corrected).

### Capture / data model (1.1, locked)
- Validation philosophy: **nothing required; save never blocks.** Skipping identity saves type+origin+date, enrichable later.
- Type chips lead identity; naming rule: *type names the liquid, origin names the place* ("American" rejected as geographic).
- Taxonomy v1: Scotch→region · Bourbon/Rye/Am. Single Malt→state (optional) · Rum→country + Agricole chip · Irish/Japanese/Canadian→country pre-selected · World/Other→country.
- Sliders: third axis locked as **smooth↔punchy** (smoke lives in flavor tags).
- Two-layer identity: bundled offline distillery/brand chip list + optional expression text.
- Data artifacts owned by 1.1: `distilleries.json`, `flavor-lexicon.json`, `origin-options.json`.
- Catalog ordering: **most recent activity** (created *or* last revised); displayed logged date stays the original pour date (immutable). Derived `lastRevisedAt` drives ordering.
- Field ownership: 1.1 captures / 2.2 renders / 2.3 edits — 2.3 owns notes + price (1.1 deliberately collects neither).

### Navigation / chrome (locked)
- Bottom bar: **Catalog · ＋ Log · Palate**; settings is NOT a tab (gear in header, sole door to 5.1).
- Launch routing: first-ever open → 1.1; entries exist → 2.1; empty catalog → 2.1 empty state (no splash, no gate, no routing magic).
- Global bottom bar hides on drill-in pages (2.2/2.3/4.1 use contextual action bars / drill-in chrome).
- Query-state persistence: survives in-app navigation, NOT app relaunch (fresh launch = calm default).

### Visual design (locked 2026-08-02)
- Dark-first palette: warm near-black surfaces (#14100D base) + one scarce amber accent (#E8A33D, commitment moments only). All interactive pairs ≥ WCAG AA on the dark baseline. `color-text-disabled` (~3.2:1, AA-exempt) flagged for real-device check, fallback #7D6F61 recorded. 8px spacing grid + type scale adopted into DS.
- Recorded risk: base may read brown on OLED + night-shift — verify on device at build.

### Business goals (locked, Phase 2)
Five qualitative objectives, priority-ordered (deliberately no numeric thresholds for MVP — founder decision): ① low-friction logging (THE ENGINE) ② recall works ③ meaningful palate view ④ share-out used (both paths) ⑤ organic adoption signal. Log budget: <60 seconds including verdict.
Personas: Drew (Primary, founder = user zero) · Cole (Secondary) · Frida (Tertiary — never installs the app; served entirely as receiving-end artifact, zero screens of her own).

### Share-out (4.1, locked 2026-08-01)
- Three locked payload templates: friend artifact (verdict-word intro mapping ×4), find-similar, buy (with anti-fraud sentences: phantom stock, bait pricing).
- Human/AI is a payload switch in one compose moment; OS sheet is the final picker. No target memory (fresh open = Tell a friend).
- Share button NEVER disabled; buy target disabled-with-reason when entry unnamed. Sparse = silent omission.
- Single doorway: 2.2 Share only (entry-ID-only contract).

---

## 2. Reversals / Course Corrections

| Decision | Changed from → to | Final state |
|---|---|---|
| Backend | Convex + Better Auth in approved stack → **local-only v1** | F1: honor the brief; backend deferred |
| Telemetry | Sentry + PostHog in stack → **strict zero telemetry** | F2: store crash reports only |
| Web surface | TanStack Start/Vercel web app → **mobile-only v1** | F3: web deferred |
| Backup | (implied server/OAuth) → **share-sheet export/import, no OAuth, no app server** | F4 locked; later refined by campfire + no-password rulings |
| Verdict scale | 3-point → **4-point (added "Fine")** | Locked 4-point vocabulary |
| Identity capture | "suggestions from catalog + common bottles" → **bundled offline distillery chip list + optional expression text; save never blocks on name** | Founder challenge: empty beginner catalog made suggestions useless |
| Third slider | smoky↔clean → **smooth↔punchy** (universal axis; smoke → flavor tags) | Locked; slider ID renamed post-audit |
| Post-save landing | "Log another" option → **cut as scope creep; land on 2.1 with new entry at top** | Locked |
| 2.1 row anatomy | boxed rows (wireframe) → **full-width hairline-separated rows** (spec) | Calm density at 500+ entries; wireframe amended with refinement note |
| 2.1 catalog ordering | most-recent-created → **most-recent-activity** (save bumps entry; displayed logged date unchanged) | Founder amendment; 2.1 spec amended in 5 places |
| Lexicon | 8 starters → **10 starters**, 7 families; Leather/Pepper demoted; no-2022-revision citation corrected | Research-backed, founder-confirmed |
| Backup failure notice | "quiet-note exception" considered → **withdrawn; fully silent, retry at next save** | Campfire ruling final |
| Share button styling | full-width primary, no icon → **`↑ Share…` calm styling with icon** (per `action-bar.md`) | Fixed both directions (spec + DS) |
| CTA-button context rule | empty-states-only → **+ page-action variant** for mid-page primaries on populated utility pages | DS widened with navigation-vs-job test |
| 2.1 search scope | name/origin/tags/expression → **+ type** (to honor 3.1 claim-tap contract without hidden filter state) | Fixed both directions; 3.1 contract clarified (visible search text + verdict chip only) |
| Numbering deviation | Feature Impact = 05, Key Insights = 06 (workflow default reversed) | Intentional, consistent across all links |
| Persona name | "Dev" → **"Drew"** (avoid collision with BMAD Developer role) | Final |

---

## 3. Validation Findings

**Seven consecutive [V] Validate audits, all PASS. Phase 4: 7/7 pages validated. Zero unresolved critical issues; zero unresolved warnings.**

| Page | Date | Critical | Warnings | Key metrics |
|---|---|---|---|---|
| 1.1 Log Flow | 2026-07-31 | 1 (missing Object Registry; exposed 18→21 miscount) | 5 (compressed verdict buttons, slider ID/content mismatch, missing nav pair, pixel restatements, section-order deviation accepted) | 21/21 registry · 100% sketch · 7/7 links — all fixed |
| 2.1 Home / Catalog | 2026-07-31 | 0 | 2 (stale 1.1 registry flags post-extraction; wireframe/spec row-treatment contradiction) | 14/14 · 100% · 9/9 links — both fixed |
| 2.2 Entry Detail | 2026-07-31 | 0 | 0 — clean by construction | 18/18 · 100% · 5/5 links · Step 09 PASS |
| 2.3 Edit Entry (+ trio synthesis) | 2026-07-31 | 0 | 0 — clean by construction | 21/21 · 7/7 links · **8/8 round-trip contracts verified** (context preservation, entry-ID-in, save re-read, activity ordering, 1.1 subsumption, error vocabulary, copy parity, field ownership) |
| 3.1 Your Palate | 2026-08-01 | 0 | 1 (claim-tap contract over-promise → 2.1 search +type, contract clarified) | 18/18 (11 conditional) · 4/4 links · Step 09 PASS |
| 4.1 Share-Out Flow | 2026-08-01 | 0 | 1 (Share button vs `action-bar.md` → calm styling fix both directions) | 15/15 · 5 states 100% · 4/4 links · Step 09 PASS |
| 5.1 Settings / Data | 2026-08-01 | 0 | 1 (cta-button context rule → page-action variant; section-label extracted) | 15/15 · 100% (A–D + E overlay) · Step 09 PASS post-fix |

**Standing accepted deviations (documented, not failures):** ASCII wireframe linked as `.md` (project sketch format); Overview merging User Situation + Page Purpose (current template structure); dp values cited as platform minimums (HIG 44pt / Material 48dp / WCAG).

**Post-audit amendments — both applied 2026-08-01, Phase 4 fully closed:** ① 3.1 one-time 10-entry milestone CTA ("Your palate is taking shape — protect it" → 5.1 State A) ② 2.1 empty-state quiet restore link → 5.1.

**Carried forward to Phase 5 (recommendations, not failures):** derived `lastRevisedAt` drives catalog ordering; derivation purity (recompute on open); floors in code not copy; payload composition pure (entry in → text out); persisted-folder-permission mechanics (Android SAF / iOS file provider); atomic full-snapshot write; test-file round-trip at setup as proof-at-setup; real-device check of disabled-text contrast and dark-base-on-OLED.

---

## 4. Open Issues / Deferred Questions (PRD Open Questions)

1. **OQ 1.1#4 — Tablet layout** 🔴 deferred, non-blocking; the only remaining red open question on 1.1.
2. **OQ 1.1#5 — dark palette values** — **RESOLVED** 2026-08-02 (12 color tokens adopted); do not carry.
3. **2.1 OQ#5 — search scope and notes:** notes join the search index when 2.3 lands (implementation detail to confirm in Phase 5).
4. **Real-device visual verification:** dark base may read brown on OLED + night-shift; `color-text-disabled` ~3.2:1 contrast — verify on device at build.
5. **Cole and Frida personas are inferred** — flagged as future-research gaps (Drew is the only evidence-based persona).
6. **Flavor-lexicon data artifact:** `flavor-lexicon.json` (and `distilleries.json`, `origin-options.json`) are deferred data artifacts — content must be produced (Phase 5/6 asset work).
7. **Backup implementation contracts:** persisted-folder-permission mechanics (Android SAF / iOS file provider) and atomic full-snapshot write are implementation-critical and untested; test-file round-trip at setup is the required proof.
8. **Claim-row DS component** remains a first-use extraction candidate (deliberately unpromoted) — promote on second use or leave page-local.
9. **Frida receiving-end rendering** (how the plain-text artifact looks in Messages/WhatsApp/mail clients) is designed as copy but not test-verified on real clients.

---

## 5. Scope Boundaries Confirmed (v1 will NOT include)

- **No backend / no accounts / no auth** — local-only v1 (Convex, Better Auth deferred). No account wall anywhere.
- **No telemetry, analytics, or A/B testing** — strict zero; store crash reports only.
- **No web surface** — mobile-only v1 (TanStack Start/Vercel deferred).
- **No push notifications, no badges, no nags** — staleness-as-notification; one-time milestone CTA is the sole (local, dismissible) exception.
- **No OAuth / no app server for backup** — share-sheet export/import to user's own Drive/iCloud only; no password/encryption on the backup file.
- **No delete in v1** — wrong entries are corrected; Disliked entries must survive (2.2 ruling, confirmed through the chain).
- **No version history, no autosave, no undo, no change-summary, no re-log prompts** (2.3 negative space, specified against by name).
- **No photo / ABV / price capture in the log flow** (no driving force); price + notes are edit-only enrichment fields.
- **No education content, no share-on-save, no palate teaser on the log page** (scope-creep guardrails, 1.1).
- **No discovery content, no social surface, no feed** (2.1 guardrails; calm/feed-free/badge-free is a requirement).
- **No sort options, no tag filters, no date facets in the catalog** (force-less until recall-in-practice proves need).
- **No distillery picker in Edit Entry** — plain name field (picker not promoted).
- **No deep links / no list shortcuts into Entry Detail or Edit Entry** — single-doorway routing (2.1 row tap; 2.2 Edit only).
- **No AI features in-app** — AI is reached only via share-out payload; no AI screens.
- **No Frida-facing screens** — she is served entirely as the receiving-end artifact; zero install requirement.
- **TravelSync residue (roles, conflict policies, calendar, email)** — out of scope entirely.
- **No localization at build** — but palate/share copy is template-composed to enable future localization.
- **No pull-to-refresh / share / tap-to-correct on Your Palate** — tab-only entry, curiosity stays voluntary.
