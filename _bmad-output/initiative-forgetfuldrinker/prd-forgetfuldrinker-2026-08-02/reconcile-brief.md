# Reconciliation Report — INPUT: Product Brief package vs. PRD

**Inputs reconciled:** `design-artifacts/A-Product-Brief/00-product-brief.md`, `01-product-brief.md`, `02-platform-requirements.md`
**Against:** `prd.md` + `addendum.md` (prd-forgetfuldrinker-2026-08-02)
**Date:** 2026-08-02
**Excluded per pipeline ruling:** bridge-summary-by-citation model; tech-stack depth routed to addendum; "Islands" in Scotch origin set (founder-ruled, page spec 1.1 over brief); notes in catalog search scope (founder-ruled 2026-08-02).

---

## COVERED

- F1 local-only (no backend/accounts/sync) → NFR-4 (verbatim quote), §7 non-goals, §8.2 deferral trigger incl. "brief amended first".
- F2 strict zero telemetry, store crash reports only → NFR-1 verbatim, §7, SDK bans, re-decision-only re-entry.
- F3 mobile-only, no web surface → NFR-5, §7 ("a web product").
- §6 logging speed < 60 s, tap-first, log-as-primary-action → NFR-11, FR-1, FR-8, FR-18 (center ＋Log, first-open routing).
- §6 offline-always (no network-waiting loading states, no sync/auth assumptions) → NFR-3 verbatim + no-pull-to-refresh consequences.
- §6 no account wall, first open → usable → NFR-4 verbatim, FR-1.
- §6 one-handed / low-light context → NFR-7 dark baseline, NFR-12 tap targets, NFR-11 "real conditions (one-handed, low-light)", UJ-1. (Partial — see G2.)
- §6 performance table (cold start < 2 s, entry < 60 s, 60 fps @ 500+, palate < 100 ms) → NFR-11, all four budgets plus added < 15 s edit budget.
- §6 accessibility row (SR pass on log/browse/share, AA contrast) → NFR-12, expanded.
- §7 English-only v1 + strings-file-from-day-one → NFR-6 verbatim.
- §8 store: ASO deferred → §8.2; privacy posture as store asset → NFR-13; age rating 17+/18+ → NFR-13; no account-deletion flow → NFR-4/§7.
- §3/§11 backup: no Drive/iCloud API, no OAuth, no app server; OS save/share-sheet export; document-picker import; Zod-validated before DB touch → FR-41–FR-48, §7 non-goals; SQLCipher key in SecureStore, "losing key = losing catalog", backup discoverability-as-requirement → NFR-5; Drizzle migrations survive OTA → NFR-14.
- §9 deferral triggers — all five rows (Convex/accounts/sync, Sentry/PostHog, web/Vercel, direct Drive/iCloud APIs, push/email/calendar/TravelSync machinery) → §8.2 with triggers intact; permanently-out items in §7.
- §4 integrations (OS share sheet, document picker, app stores; "explicitly none" SDK list) → FR-39, FR-41/47/48, NFR-13, NFR-1 consequences, addendum §A.
- §5 thin contact strategy (store email, in-app mailto, no backend) → FR-49 "Send feedback →", NFR-13. (Partial — see G4.)
- §10 ownership (solo founder), Dependabot policy, EAS Submit + manual release gate → addendum §A, NFR-13.
- §2 scoped stack profile (RN+Expo, SQLCipher/Drizzle, Uniwind, Zod, Biome, TS 7.0.2 pinned, EAS, excluded list incl. Clerk) → NFR-5 summary + addendum §A full quoting.
- §11 CI/CD scoping, security baseline (SHA pinning, OIDC, SBOM, frozen lockfile) → addendum §A. (Partial — see G3.)
- Brief vision & differentiator ("moat of discipline, not patents"; refusals load-bearing; "collects no data" checkable claim) → §1 verbatim quote + refusals-as-features framing.
- Brief audience (primary: newcomers-to-experienced enthusiasts put off by paywalls/social noise; secondary: never-install friends as sender's tool) → §2.1 personas, §2.2 Frida as served non-user, §7.
- Brief success criteria (recall, <60 s logging, ~10-entry palate, both share paths exercised, qualitative adoption) → SM-1…SM-5 + counter-metrics honoring "kept qualitative, no numeric threshold".
- Brief v1 scope-in list (logging fields, verdict, search/filter, palate view, share-out incl. AI prompt, RN cross-platform, local persistence, optional backup, store distribution) → §4 features, §8.1.
- Brief v1 scope-out list (barcode, bottle DB, social, pricing/cellar, telemetry, in-app ML, accounts/sync/server) → §7 non-goals, all seven present.
- Brief flavor taxonomy grounding (SWRI 8 categories; Cadwallader 147/22 + four rum axes) → addendum §E (with citation correction recorded in §C).
- Brief origin granularity rationale (region→Scotch, style→American, country+agricole→Rum, country-only→others; agricole AOC captured distinctly) → Glossary Origin + FR-5. (Partial — see C1, C3.)
- Brief addendum caveat (region is tendency not guarantee; peat-level/cask-type filters future) → §8.2 deferral with trigger.
- Brief share-to-AI without backend (generated prompt hand-off, no recommendation engine) → §1 pillar 3, FR-37 locked templates, §7.
- Third-slider change (smoky↔clean → smooth↔punchy) → addendum §C reversal, locked — consistent handling.

## GAPS

- **G1 — Per-platform share-sheet / document-picker UX verification not encoded.**
  Where: constitution §6 ("Platform share-sheet differences. iOS and Android share targets and document pickers behave differently; share and backup flows need per-platform UX verification").
  Severity: **medium.** The PRD has adjacent items (OQ-7 Frida client rendering, OQ-4 backup permission mechanics, Maestro nightly Android+iOS in addendum §A) but none states the §6 requirement: UX verification of share targets and pickers on *both* platforms. FR-39/FR-41/FR-47 consequences are platform-agnostic.
  Suggested fix: add a consequence to FR-39 and FR-41 (or an NFR-13/OQ entry) requiring iOS+Android verification of share-sheet targets and document/folder pickers before release.

- **G2 — "Minimal precision gestures" dropped from the one-handed/low-light constraint.**
  Where: constitution §6 ("One-handed, low-light usage context… large tap targets, dark-mode support, minimal precision gestures").
  Severity: **low.** Tap-target sizes (NFR-12) and dark baseline (NFR-7) carried; the no-precision-gesture rule (no pinch/hover/fine-drag dependence beyond the specified sliders) is not stated anywhere.
  Suggested fix: one clause in NFR-12: "no precision gestures (pinch, hover, fine drag) required for any core flow."

- **G3 — Constitution §11 handoff details lost even in the addendum.**
  Where: constitution §11 — devcontainer with pinned Node LTS + pnpm/Corepack; `ci.yml` "generated-files check"; "verify any AI-proposed package name before install (stack doc process control)".
  Severity: **low.** Addendum §A carries the monorepo descope, CI workflow names, and security baseline but omits these three operational items.
  Suggested fix: add two bullets to addendum §A (devcontainer pinned environment; generated-files check; AI-package-name verification control).

- **G4 — "Reviews monitored" contact channel not carried.**
  Where: constitution §5 (store listings row: "Developer contact email on the listing; reviews monitored").
  Severity: **low** (operational, not product behavior).
  Suggested fix: one clause in NFR-13 or addendum §A noting review monitoring as part of the contact strategy.

- **G5 — "Free, no paywall" never encoded as a requirement or non-goal.**
  Where: brief Executive Summary ("free"), What Makes This Different ("free with no paywall… this app never will [interrupt logging to upsell]"), Vision ("It stays free and free of bloat").
  Severity: **low.** Carried as vision prose (§1 refusals incl. "no upsell") and indirectly via the payment-SDK ban (NFR-1), but unlike every other load-bearing refusal it has no testable anchor; a future monetization proposal would trip no stated rule.
  Suggested fix: add to §7 non-goals ("a paid/paywalled product — no purchase, subscription, or upsell surface") or an explicit line in NFR-1.

## CONTRADICTIONS

- **C1 — American whiskey: brief mandates a style picker, "not a region picker"; PRD specifies a state picker.**
  Brief (01, addendum §Origin granularity): American whiskey → style picker (bourbon / rye / Tennessee), "**not a region picker**"; "Bourbon has no federal geographic requirement… Kentucky micro-regions do not reliably predict flavor." PRD Glossary/FR-5: Bourbon/Rye/American Single Malt → **state** picker (Kentucky · Tennessee · Indiana · Other US, optional). The spirit-type selection does capture the brief's style axis, but the added state row reintroduces exactly the geographic granularity the brief's research explicitly rejected. This presumably originates in page spec 1.1 (later-phase-wins per §0), but — unlike "Islands" — it has **no recorded founder ruling** in §11.
  Severity: **medium.** Suggested fix: record a founder ruling in §11 (page spec stands over brief, as with Islands) or drop the state row to type-as-style only.

- **C2 — Backup initiation model: input says "user-initiated"; PRD encodes automatic-after-every-save.**
  Brief scope ("Optional user-initiated backup… Not a sync service") and constitution §3 ("Optional, user-initiated export… handed to the OS save/share sheet") describe manual export/import as the mechanism. PRD FR-42 mandates automatic full-snapshot backup after every save once a folder is configured (manual export retained, FR-46). This is a validated later-phase evolution (Scenario 05 / page spec 5.1), consistent in spirit (no server, no OAuth, setup optional), but the behavioral change is real and is **not flagged in §11 Assumptions or addendum §C** as a departure from the constitution's wording.
  Severity: **low.** Suggested fix: one line in §11 or addendum §C noting the evolution from constitution §3's user-initiated-only model to the 5.1 automatic model.

- **C3 — Rum country option set diverges from brief examples.**
  Brief addendum cites Puerto Rico/Cuba (light/clean tradition) among the flavor-predictive country examples; PRD Glossary's Rum origin set is Jamaica · Barbados · Guyana · Martinique · Venezuela · Panama · Other — Puerto Rico/Cuba absent (covered only by "Other"). Presumably page-spec curation (later-phase-wins); user impact nil since "Other" exists.
  Severity: **low.** Suggested fix: none required; optionally note provenance of the curated list in `origin-options.json` build notes (OQ-5).

## QUALITATIVE LOSSES

- **Q1 — Named-incumbent competitive texture.** The brief's concrete contrasts — Distiller interrupting logging to upsell Pro ("felt like betrayal", addendum D retains this line), Untappd's shallow check-ins, Whiskeybase's pre-purchase/catalog focus — drop out of the PRD main body; §1 keeps only the abstract "refuses the bloat that made the alternatives noisy." The "never interrupts the pour to upsell" framing is a useful review-gate for future monetization/surface proposals (related to G5). Low.
- **Q2 — "The shape of a palate."** The problem framing that notes apps "capture text but not the *shape* of a palate, and nobody re-reads them" — the *why* behind tags/sliders over freeform and the derived palate view — is not carried. Addendum D has "notes apps tried and abandoned" but not the shape-of-palate insight. Low.
- **Q3 — "Quietly shapes the next bottle."** The brief Vision's forward hint — the catalog may come to shape future purchases without the app ever becoming a social network, shop, or ad surface — is truncated; §1 quotes only the shorter Trigger-Map vision sentence. The aspiration that share-to-AI is the *seed* of that future (not just a v1 mechanism) is thinner in the PRD. Low.
- **Q4 — Tactile-in-the-moment texture, mostly carried.** "Tactile and quick… logging happens during or right after a pour, so friction is the enemy" survives via NFR-11's rationale line and the §1 pillars; the sensory/tactile emphasis (chips, nudges, haptics as product feel) lives only in FR-level mechanics. Acceptable for a bridge document. Low.

---

**Verdict:** Fidelity is high. Every constitution rule (F1–F3, §6 constraints, performance targets, §7 language, §8 store, §3/§11 backup, §9 deferral triggers) is encoded, most verbatim. No critical or high-severity findings. The one item needing a decision record is C1 (American whiskey state picker vs. the brief's explicit "not a region picker").
