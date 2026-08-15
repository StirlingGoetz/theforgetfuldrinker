---
title: "Platform Requirements: The Forgetful Drinker"
status: ready
created: 2026-07-28
updated: 2026-07-28
phase: 1
agent: Saga (Analyst)
---

# Platform Requirements: The Forgetful Drinker

> Technical boundaries & platform decisions. These constrain what Phase 4 (UX Design) can propose and what Phase 5 (development) must build.

**Related:** [Product Brief](./01-product-brief.md) · [Approved Technology Stack](../../docs/architecture/technology-stack.md) *(removed 2026-08-11 via `a3200a9` — superseded TravelSync doc; canonical: ARCHITECTURE-SPINE.md + project-context.md — annotation per retro action #8 ruling, 2026-08-15)*

---

## 1. Platform Decisions (v1)

Resolved during Phase 1 validation (2026-07-28). These reconcile the Product Brief with the approved Technology Stack document:

| # | Decision | Outcome | Rationale |
|---|----------|---------|-----------|
| F1 | Backend strategy | **Local-only v1.** No backend, no accounts, no cloud sync. Convex + Better Auth deferred. | The brief's core differentiation is zero-friction private capture; a backend adds accounts, sync complexity, and a privacy surface the product explicitly refuses. |
| F2 | Telemetry | **Strict zero telemetry.** No Sentry, no PostHog, no analytics of any kind. Store-provided crash reports only. | The brief bans v1 telemetry outright; honoring it literally makes "collects no data" an enforceable, verifiable store-listing claim. |
| F3 | Web surface | **Mobile-only v1.** No TanStack Start web app, no Vercel deployment. | Shared entries travel as text/images through the OS share sheet; no web destination is needed. |

**Consequence for the stack doc:** `docs/architecture/technology-stack.md` remains the approved *full* reference stack. This document defines the **v1 scoped profile** of it. Deferred sections are listed in §9 and only re-enter scope by explicit decision. *(Stack doc removed 2026-08-11 via `a3200a9`, founder-directed — the v1 scoped profile here stands independently; annotation per retro action #8 ruling, 2026-08-15.)*

---

## 2. Technology Stack (v1 scoped profile)

### Core Platform

**Approach:** Native mobile app via React Native + Expo, one codebase for iOS and Android. All data lives on-device. Distributed through the App Store and Google Play via EAS.

### Key Technologies

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Language** | TypeScript 7.0.2 (pinned exact) | Per approved stack; exact pinning, TS 6 alias only for verified tooling needs |
| **Runtime / Repo** | Node.js Active LTS · pnpm + Corepack · Turborepo | Frozen lockfile in CI; monorepo for app + shared packages |
| **Mobile framework** | React Native + Expo (Expo Router) | Cross-platform from one codebase; development builds via EAS |
| **Build & release** | EAS Build · EAS Submit · EAS Update | Store submission + OTA updates with runtime-version compatibility, release channels, rollback procedure |
| **Local database** | Expo SQLite + SQLCipher + Drizzle ORM | Encrypted local catalog; migrations managed by Drizzle; DB key in Expo SecureStore |
| **Local files** | Expo FileSystem | Backup export/import payloads |
| **Mobile UI** | Uniwind OSS + project-owned RN components | Per approved stack; shared framework-neutral semantic design tokens |
| **Validation** | Zod | Form input + backup-import validation |
| **Code quality** | Biome · TypeScript 7 compiler | Format/lint + full type checking |

### Excluded from v1 (deferred, not rejected)

Convex · Better Auth / Clerk · TanStack Start · Vercel · Sentry · PostHog · push notifications · transactional email · calendar interop · all TravelSync-specific authz roles and conflict policies (inapplicable to this product).

---

## 3. Data & Storage

- **Catalog persistence:** 100% on-device in SQLCipher-encrypted SQLite. No network dependency for any core flow (log, browse, search, palate view, share).
- **Backup (per brief):** *Optional, user-initiated* export to the user's own personal cloud storage. Implemented as a local export file handed to the OS save/share sheet — the user picks Google Drive, iCloud Drive, or anywhere else. **No Drive/iCloud API integration, no OAuth, no app server.** Restore is the symmetric import via the OS document picker, validated with Zod before touching the local database.
- **No sync semantics needed:** single-device, single-writer local DB. The stack doc's outbox/conflict machinery stays deferred with the backend.

---

## 4. Integrations

### Required (v1)

| Integration | Mechanism | Purpose |
|-------------|-----------|---------|
| **OS Share sheet** | React Native / Expo Share API | Send an entry to a friend (WhatsApp etc.) or to an AI assistant with an app-generated discovery prompt (*"find similar peated Islay single malts with strong vanilla and mild smoke"*). Pure client-side; no third-party SDK keys. |
| **OS document picker / save sheet** | Expo FileSystem + native pickers | User-initiated backup export/import (§3). |
| **App stores** | EAS Build/Submit/Update | Distribution and updates. |

### Future integrations (deferred)

- Convex backend (sync/accounts) — only if adoption justifies it (§9)
- Direct Google Drive / iCloud API backup — only if share-sheet export proves too clunky in practice
- Peat-level / cask-type secondary filters (brief addendum caveat)

**Explicitly none:** no social-graph SDKs, no analytics SDKs, no ad SDKs, no payment SDKs.

---

## 5. Contact Strategy

Passion project, no accounts, no server — contact is deliberately thin:

| Channel | Priority | Implementation |
|---------|----------|----------------|
| Store listings (App Store / Google Play) | Primary | Developer contact email on the listing; reviews monitored |
| In-app feedback | Secondary | Simple `mailto:` link (opens user's own mail app — no backend) |

**AI integration:** the only "AI integration" is the share-to-AI prompt hand-off — text generation, client-side, no API.

---

## 6. UX Constraints (input to Phase 4)

These constraints bound what design may propose:

- **Logging speed is the product.** A new entry must be completable in **under 60 seconds** during/right after a pour (brief success criterion). Input is tap-to-select tags + sliders, never typed-first. This constrains information architecture: the log flow is the home-adjacent primary action, not buried in a tab.
- **Offline-always, not offline-first.** Every screen must be fully functional with zero connectivity; there is no loading state that waits on a network. Design may not assume sync spinners, server round-trips, or auth gates anywhere.
- **No account wall, ever.** No sign-up, no onboarding gate. First open → usable.
- **Platform share-sheet differences.** iOS and Android share targets and document pickers behave differently; share and backup flows need per-platform UX verification.
- **One-handed, low-light usage context.** Logging happens at bars and dinners: large tap targets, dark-mode support, minimal precision gestures.
- **Performance targets:**

| Metric | Target | Rationale |
|--------|--------|-----------|
| Cold start to interactive | < 2 s on mid-range Android | Friction is the enemy at the moment of the pour |
| New-entry flow | < 60 s end-to-end | Brief success criterion |
| Catalog list scroll (500+ entries) | 60 fps, no jank | Catalog is the memory surface |
| Palate-view derivation | Instant (< 100 ms) at v1 data volumes | Derived locally from history |
| Accessibility | Screen-reader pass on log/browse/share flows; AA contrast | Per approved stack testing policy |

---

## 7. Multilingual

**English only for v1** (`product_languages: ["en"]` in project config). Flavor taxonomy strings (SWRI wheel categories, rum lexicon shorthand) ship in English but should live in a strings file from day one so localization is additive later, not a refactor.

---

## 8. Discoverability (replaces web SEO)

Not applicable as web SEO — this is a native app with no web surface in v1. The equivalent concern is **App Store Optimization (ASO)**, deferred to launch preparation: title/subtitle/keywords around "whisky tasting notes", "rum journal", "spirit log" territory.

**Privacy posture as a store asset:** with strict zero telemetry (§1/F2), both stores' privacy declarations (App Privacy nutrition label / Data Safety section) can truthfully state *no data collected, no data shared, no tracking* — a concrete, checkable differentiator against Distiller et al.

**Store compliance notes:**
- Alcohol-content age rating: expect **17+ (Apple) / 18+ (Play)** due to frequent alcohol references. Budget for this in listing metadata; it does not gate functionality.
- No accounts → no account-deletion flow required by store policy.

---

## 9. Deferred Decisions & Re-entry Triggers

| Deferred item | Re-entry trigger |
|---------------|------------------|
| Convex backend, accounts (Better Auth), sync/outbox | Adoption signal (brief §Success) justifies multi-device sync; brief would need amendment first |
| Sentry / PostHog | Only via explicit re-decision — the zero-telemetry stance is a product feature, not an oversight |
| TanStack Start web app / Vercel | A web surface gains a defined job (e.g., shared-entry viewer) |
| Direct Drive/iCloud backup APIs | Share-sheet export proves inadequate in real use |
| Transactional email, push, calendar, TravelSync authz/conflict machinery | Permanently out unless the product's scope fundamentally changes |

---

## 10. Maintenance & Ownership

| Aspect | Owner | Notes |
|--------|-------|-------|
| All of it | Stirling (solo founder, all hats) | Per project outline working-relationship profile |
| Dependency updates | Dependabot (weekly grouped; security immediate; no broad auto-merge) | Per stack doc policy |
| Store releases | EAS Submit + manual release gate | Protected release workflow, human approval required |

---

## 11. Development Handoff Notes

*For Phase 5/6.*

### Environment

Devcontainer with pinned Node.js LTS + pnpm via Corepack. Monorepo layout per stack doc, **descoped**: `apps/mobile` only; no `apps/web`, no `convex/` in v1. Shared packages as needed (`design-tokens`, `ui-native`, `validation`, `config-typescript`, `test-utils`).

### CI/CD (scoped from stack doc)

- `ci.yml` — Biome, TS typecheck, unit/component tests, Expo config & bundle smoke test, generated-files check
- `mobile-preview.yml` — EAS internal-distribution builds on PR
- `mobile-e2e.yml` — Maestro: PR smoke (Android), nightly Android+iOS, pre-release full suite
- `codeql.yml`, `dependency-review.yml`, `scheduled-security.yml` — unchanged from stack doc
- `release.yml` — protected environment, native build/promotion, smoke tests, SBOM, provenance
- **Dropped:** `web-e2e.yml`, Convex codegen/deploy steps

### Security baseline

GitHub hardening per stack doc unchanged: protected `main` ruleset, full-SHA action pinning, read-only default `GITHUB_TOKEN`, OIDC, frozen lockfile, SBOM, secret scanning + push protection.

### Key considerations

- SQLCipher key lives only in Expo SecureStore; losing it = losing the catalog. Backup export (§3) is the user's safety net — make it discoverable.
- OTA updates (EAS Update) must respect runtime-version compatibility; DB migrations via Drizzle must survive OTA delivery, not just store releases.
- Verify any AI-proposed package name before install (stack doc process control).

---

## Next Steps

- [x] **Product Brief** — validated, stands as written (2026-07-28)
- [x] **Platform Requirements** — this document
- [ ] **Phase 2: Trigger Mapping** — map business goals to user psychology (full strategic analysis enabled in project outline)

---

_Generated with the Whiteport Design Studio (WDS) methodology_
