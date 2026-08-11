# Extract: Brief & Platform Constitution — The Forgetful Drinker

**Sources:**
- `design-artifacts/A-Product-Brief/00-product-brief.md` (index/status)
- `design-artifacts/A-Product-Brief/01-product-brief.md` (validated 2026-07-28, "stands as written")
- `design-artifacts/A-Product-Brief/02-platform-requirements.md` (CONSTITUTION — quoted verbatim below)

**Note on expected constitution items:** The prompt anticipated rules on *zero-nag*, *verdict vocabulary*, *error codes*, and *settings copy freeze*. **None of these appear in 02-platform-requirements.md or the brief.** They likely originate in later-phase artifacts (UX design / design system) not in this extraction scope. Closest hits: verdict is defined in the brief as "like / dislike / rating"; dark mode appears only in the UX constraint "One-handed, low-light usage context … dark-mode support".

---

## 1. Product vision & pitch

The Forgetful Drinker is a free, cross-platform mobile app for brown-liquor drinkers — whisky, rum, and the rest — who keep losing track of what they tasted, what they liked about it, and how to find it again. Three months after a great dram, the memory has faded: the name, the notes, the bar that poured it. The app closes that gap. You log a spirit with a few taps and sliders, give it an explicit verdict, and over time build a personal catalog of what you like and don't. Sharing rides the phone's native Share sheet — to a friend on WhatsApp, or to an AI assistant via a generated discovery prompt. "No social feed, no paywall, no e-commerce funnel. Just your palate, remembered."

Differentiator (verbatim): the app "optimizes for the **personal memory job**" with "a moat of discipline, not patents" — "a small, free, opinionated app that does one job and refuses the bloat that made the alternatives noisy."

Vision: "The Forgetful Drinker becomes the default memory for brown-liquor palates — the app people reach for at the moment of the pour because it's the fastest way to not forget. It stays free and free of bloat."

Three pillars of the solution:
1. **Fast flavor capture** — tap curated flavor tags, nudge intensity sliders (sweet↔dry, light↔full, smoky↔clean); origin captured at flavor-predictive granularity.
2. **A living palate catalog** — explicit per-entry verdict; derived "your palate" view of favored flavor tags from actual history, not a quiz.
3. **Native share-out, including to AI** — OS Share sheet to friends or to an AI assistant via an app-generated discovery prompt; no recommendation backend.

## 2. Target audience

**Primary (in):** Brown-liquor enthusiasts (whisky and rum first) who taste regularly enough that memory is the bottleneck — "from curious newcomers developing a palate to experienced drinkers who've lost track of dozens of bottles." They value recall and personal record over community clout; put off by paywalls and social noise.

**Secondary:** The friends they share finds with — "may never install the app; a shared entry via WhatsApp or an AI prompt is enough. The app serves them as a sender's tool, not a destination."

**Explicitly not for v1 (implied by scope-out):** users wanting barcode/label scanning, a pre-built bottle database, social feeds/profiles/follows, pricing/collection-value/cellar tracking, or in-app ML recommendations.

## 3. THE CONSTITUTION (verbatim from 02-platform-requirements.md)

Platform decisions (§1):

- **F1 — Backend strategy:** "**Local-only v1.** No backend, no accounts, no cloud sync. Convex + Better Auth deferred." Rationale: "The brief's core differentiation is zero-friction private capture; a backend adds accounts, sync complexity, and a privacy surface the product explicitly refuses."
- **F2 — Telemetry:** "**Strict zero telemetry.** No Sentry, no PostHog, no analytics of any kind. Store-provided crash reports only." Rationale: "The brief bans v1 telemetry outright; honoring it literally makes 'collects no data' an enforceable, verifiable store-listing claim."
- **F3 — Web surface:** "**Mobile-only v1.** No TanStack Start web app, no Vercel deployment." Rationale: "Shared entries travel as text/images through the OS share sheet; no web destination is needed."
- **Stack consequence:** "`docs/architecture/technology-stack.md` remains the approved *full* reference stack. This document defines the **v1 scoped profile** of it. Deferred sections are listed in §9 and only re-enter scope by explicit decision."

Technology stack (§2, verbatim key rows):

- "**Approach:** Native mobile app via React Native + Expo, one codebase for iOS and Android. All data lives on-device. Distributed through the App Store and Google Play via EAS."
- Language: "TypeScript 7.0.2 (pinned exact)" — "exact pinning, TS 6 alias only for verified tooling needs"
- Runtime/Repo: "Node.js Active LTS · pnpm + Corepack · Turborepo" — "Frozen lockfile in CI; monorepo for app + shared packages"
- Mobile framework: "React Native + Expo (Expo Router)" — "Cross-platform from one codebase; development builds via EAS"
- Build & release: "EAS Build · EAS Submit · EAS Update" — "Store submission + OTA updates with runtime-version compatibility, release channels, rollback procedure"
- Local database: "Expo SQLite + SQLCipher + Drizzle ORM" — "Encrypted local catalog; migrations managed by Drizzle; DB key in Expo SecureStore"
- Local files: "Expo FileSystem" — "Backup export/import payloads"
- Mobile UI: "Uniwind OSS + project-owned RN components" — "Per approved stack; shared framework-neutral semantic design tokens" ← **design token policy**
- Validation: "Zod" — "Form input + backup-import validation"
- Code quality: "Biome · TypeScript 7 compiler"

Data & storage (§3):

- "**Catalog persistence:** 100% on-device in SQLCipher-encrypted SQLite. No network dependency for any core flow (log, browse, search, palate view, share)."
- "**No sync semantics needed:** single-device, single-writer local DB. The stack doc's outbox/conflict machinery stays deferred with the backend."
- Integrations (§4): "**Explicitly none:** no social-graph SDKs, no analytics SDKs, no ad SDKs, no payment SDKs."

Contact (§5): "contact is deliberately thin" — store listings primary (developer contact email, reviews monitored); in-app feedback is a "Simple `mailto:` link (opens user's own mail app — no backend)". "**AI integration:** the only 'AI integration' is the share-to-AI prompt hand-off — text generation, client-side, no API."

UX constraints (§6 — inputs to Phase 4, quoted verbatim):

- "**Logging speed is the product.** A new entry must be completable in **under 60 seconds** during/right after a pour (brief success criterion). Input is tap-to-select tags + sliders, never typed-first. This constrains information architecture: the log flow is the home-adjacent primary action, not buried in a tab."
- "**Offline-always, not offline-first.** Every screen must be fully functional with zero connectivity; there is no loading state that waits on a network. Design may not assume sync spinners, server round-trips, or auth gates anywhere."
- "**No account wall, ever.** No sign-up, no onboarding gate. First open → usable."
- "**Platform share-sheet differences.** iOS and Android share targets and document pickers behave differently; share and backup flows need per-platform UX verification."
- "**One-handed, low-light usage context.** Logging happens at bars and dinners: large tap targets, dark-mode support, minimal precision gestures." ← **dark mode baseline (as stated)**
- **Performance targets (verbatim):** Cold start to interactive "< 2 s on mid-range Android" ("Friction is the enemy at the moment of the pour"); New-entry flow "< 60 s end-to-end" ("Brief success criterion"); Catalog list scroll (500+ entries) "60 fps, no jank" ("Catalog is the memory surface"); Palate-view derivation "Instant (< 100 ms) at v1 data volumes" ("Derived locally from history"); Accessibility "Screen-reader pass on log/browse/share flows; AA contrast" ("Per approved stack testing policy").

Language (§7): "**English only for v1** (`product_languages: ["en"]` in project config). Flavor taxonomy strings (SWRI wheel categories, rum lexicon shorthand) ship in English but should live in a strings file from day one so localization is additive later, not a refactor."

Discoverability/store (§8): "The equivalent concern is **App Store Optimization (ASO)**, deferred to launch preparation: title/subtitle/keywords around 'whisky tasting notes', 'rum journal', 'spirit log' territory." "**Privacy posture as a store asset:** … both stores' privacy declarations … can truthfully state *no data collected, no data shared, no tracking*". Age rating: "expect **17+ (Apple) / 18+ (Play)** due to frequent alcohol references." "No accounts → no account-deletion flow required by store policy."

Maintenance (§10): owner "Stirling (solo founder, all hats)"; "Dependabot (weekly grouped; security immediate; no broad auto-merge)"; "EAS Submit + manual release gate — Protected release workflow, human approval required".

Handoff (§11): monorepo "**descoped**: `apps/mobile` only; no `apps/web`, no `convex/` in v1. Shared packages as needed (`design-tokens`, `ui-native`, `validation`, `config-typescript`, `test-utils`)." CI: `ci.yml`, `mobile-preview.yml`, `mobile-e2e.yml` (Maestro), `codeql.yml`, `dependency-review.yml`, `scheduled-security.yml`, `release.yml` (protected environment, SBOM, provenance); "**Dropped:** `web-e2e.yml`, Convex codegen/deploy steps". Security: "protected `main` ruleset, full-SHA action pinning, read-only default `GITHUB_TOKEN`, OIDC, frozen lockfile, SBOM, secret scanning + push protection."

**Absent from this constitution source (do not invent):** no "zero-nag" rule text, no fixed verdict vocabulary list (brief says "like / dislike / rating"), no error-code registry, no settings copy freeze clause.

## 4. Explicit deferrals / out-of-scope

From 02-platform-requirements.md §2 "Excluded from v1 (deferred, not rejected)":
- "Convex · Better Auth / Clerk · TanStack Start · Vercel · Sentry · PostHog · push notifications · transactional email · calendar interop · all TravelSync-specific authz roles and conflict policies (inapplicable to this product)."

From §9 Deferred Decisions & Re-entry Triggers (verbatim):
- "Convex backend, accounts (Better Auth), sync/outbox" → "Adoption signal (brief §Success) justifies multi-device sync; brief would need amendment first"
- "Sentry / PostHog" → "Only via explicit re-decision — the zero-telemetry stance is a product feature, not an oversight"
- "TanStack Start web app / Vercel" → "A web surface gains a defined job (e.g., shared-entry viewer)"
- "Direct Drive/iCloud backup APIs" → "Share-sheet export proves inadequate in real use"
- "Transactional email, push, calendar, TravelSync authz/conflict machinery" → "Permanently out unless the product's scope fundamentally changes"

From §4 Future integrations (deferred): "Convex backend (sync/accounts) — only if adoption justifies it"; "Direct Google Drive / iCloud API backup — only if share-sheet export proves too clunky in practice"; "Peat-level / cask-type secondary filters (brief addendum caveat)".

From the brief, **explicitly OUT for v1:**
- Barcode / label scanning.
- A pre-built bottle database / catalog to search from (entries are user-entered, freeform).
- Social feed, profiles, follows, in-app social graph.
- Pricing / collection-value / cellar-inventory tracking.
- Usage analytics / telemetry (none collected in v1).
- A recommendation engine / ML model in-app (discovery is delegated to the AI hand-off).
- User accounts, cloud sync, app-side server.

Also deferred: ASO work ("deferred to launch preparation"); localization beyond English (additive later).

## 5. Backup / data semantics

- "**Backup (per brief):** *Optional, user-initiated* export to the user's own personal cloud storage. Implemented as a local export file handed to the OS save/share sheet — the user picks Google Drive, iCloud Drive, or anywhere else. **No Drive/iCloud API integration, no OAuth, no app server.** Restore is the symmetric import via the OS document picker, validated with Zod before touching the local database." (02 §3, verbatim)
- Brief scope: "Optional user-initiated backup to the user's own personal cloud storage (Google Drive / iCloud). Not a sync service; no app server, no accounts."
- "SQLCipher key lives only in Expo SecureStore; losing it = losing the catalog. Backup export (§3) is the user's safety net — make it discoverable." (02 §11)
- "single-device, single-writer local DB" — no sync/conflict semantics.

## 6. Success criteria / goals (from brief)

- **Recall works.** Users return weeks later and successfully find a past entry by flavor, verdict, or name.
- **Low-friction logging.** A new entry can be completed during/right after a pour in under a minute.
- **Palate view is meaningful.** After ~10 entries the derived "flavor tags you like most" reflects what the user subjectively agrees that their palate is.
- **Share-out is used.** Users send entries to friends or to AI assistants (the share-to-AI path is exercised, not just the friend-share path).
- **Adoption signal.** Beyond the founder's friend group, the app is given away free, and organic interest indicates broader traction worth pursuing. Kept qualitative for v1 — no numeric threshold set at this stage.

Business framing: "passion project testing adoption, so success is calibrated to that — not to revenue."

## 7. FR / NFR candidates not covered above

**Functional (FR-like):**
- FR-log: log a spirit with name, type, origin (granularity per taxonomy), optional freeform notes, tap-to-select flavor tags, intensity sliders.
- FR-verdict: explicit per-entry verdict (like / dislike / rating).
- FR-catalog: personal catalog with search/filter by name, flavor, verdict.
- FR-palate: derived "your palate" view — flavor tags favored most, computed from history.
- FR-share-friend: share an entry via OS Share sheet (WhatsApp etc.).
- FR-share-ai: share to AI assistant via app-generated discovery prompt (e.g. *"find similar peated Islay single malts with strong vanilla and mild smoke"*).
- FR-backup / FR-restore: user-initiated export via OS save/share sheet; symmetric import via OS document picker with Zod validation pre-DB.
- FR-taxonomy: whisky flavor vocab = SWRI wheel 8 primary categories (Cereal, Fruity/estery, Floral/aldehydic, Peaty/phenolic, Feinty, Sulphury, Woody, Winey); rum vocab = Cadwallader lexicon (147 terms/22 categories; shorthand axes sweetness, funk/hogo, oak, spice).
- FR-origin: Scotch → 5 legal Scotland regions picker (Islay, Speyside, Highland, Lowland, Campbeltown; "Islands" excluded — informal/no legal status); American whiskey → style picker (bourbon / rye / Tennessee); rum → country picker + agricole as distinct style; other whisky & all other spirits → country of origin only.
- FR-distribution: App Store / Google Play via EAS Submit; OTA updates via EAS Update.

**Non-functional (NFR-like):**
- NFR-perf: cold start < 2 s mid-range Android; new entry < 60 s end-to-end; 500+-entry list scroll 60 fps no jank; palate derivation < 100 ms at v1 volumes.
- NFR-a11y: screen-reader pass on log/browse/share flows; AA contrast.
- NFR-offline: every screen fully functional at zero connectivity; no network-dependent loading states.
- NFR-security/privacy: strict zero telemetry; SQLCipher encryption at rest; DB key in Expo SecureStore only; no third-party SDK keys for share; store privacy labels must truthfully state no data collected/shared/tracking.
- NFR-i18n: English only v1, strings externalized from day one.
- NFR-data-integrity: Drizzle migrations must survive OTA (EAS Update) delivery, not just store releases; backup import validated with Zod before touching local DB.
- NFR-compliance: alcohol age rating 17+ (Apple) / 18+ (Play); no account-deletion flow required (no accounts).
