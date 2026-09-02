# Epic 2 Context: Foundation

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver an installable, offline-first native shell that cold-opens in under two seconds without an account or onboarding wall, renders the dark token-based design system, navigates the three home destinations, and persists encrypted on-device state through OTA-safe migrations. The foundation also establishes externalized copy, quiet failure handling, bundled taxonomy data, automated performance budgets, and a real mobile end-to-end path so later feature stories inherit enforceable product constraints.

## Stories

- Story 2.1: Design Tokens & Design-System Chrome Components
- Story 2.2: Quiet Error & Externalized-Copy Infrastructure
- Story 2.3: Encrypted Local Store & OTA-Safe Schema
- Story 2.4: App Shell — Navigation, Launch Routing & Cold-Open
- Story 2.5: Bundled Data Artifacts
- Story 2.6: Performance Budgets & E2E Harness

## Requirements & Constraints

- Cold start to interactive must remain strictly below 2,000 ms on representative mid-range Android hardware; the baseline must come from machine-produced launch evidence, and CI must fail closed when evidence is absent, invalid, or over budget.
- The app is native iOS/Android only, works without connectivity, contains no network layer or authentication, and never introduces analytics, advertising, social, payment, or engagement-nag SDKs.
- User-facing copy is English-only for v1 but externalized from its first use. Failures use a plain-language Quiet Error with a recovery action; internal error codes never render.
- UI styling uses the project token packages and dark baseline. Amber is reserved for commitment states, color is never the only signal, interactive targets meet the platform accessibility minimums, and font scaling to 130% is supported.
- The local database is SQLCipher-encrypted. Its key stays in SecureStore, is never logged/exported/backed up, and loss of the key fails closed. Forward migrations must preserve data across OTA delivery.
- Distillery, origin, and flavor data are versioned bundled artifacts validated at load. Taxonomy changes require a version bump; retired values remain renderable as text.
- Shared test utilities must expose public-entry render helpers, deterministic 500-plus-entry fixtures, store doubles, and performance assertion hooks. Domain-oriented utilities stay plain-Node compatible.

## Technical Decisions

- UI depends on services, services on domain, and domain on data abstractions; screens do not query Drizzle directly. Cross-package imports use public entry points.
- Expo Router owns the seeded routes for Catalog, Palate, new log, entry detail, and Settings. The bottom bar appears only at home level; drill-ins receive an identifier and re-read current store state.
- Launch routing chooses first-open log flow, persisted-draft resume, or Catalog, with no splash, account wall, onboarding gate, or spinner.
- One long-lived SQLite connection serves store access. The foundation creates only the draft singleton and metadata tables; the entries table belongs to the first capture story.
- Performance evidence is collected by a real device/emulator harness and committed as measurement plus matching baseline data. Static CI validates committed evidence; live mobile execution remains the source of truth for new measurements.
- The Windows-host x86_64 AVD is the accelerated daily-development surface reached through the ADB bridge; it is diagnostic, not representative ARM release evidence. Physical or hosted ARM hardware complements that inner loop for release qualification.
- End-to-end flows run against a development/release runtime capable of loading the app, never Expo Go. The shell flow exercises actual navigation and offline operation.

## UX & Interaction Patterns

- Home navigation is Catalog, ＋Log, and Palate; Settings is reached through the header gear. The log action stays one tap away.
- Dark, calm chrome is inherited from project-owned components. User-visible failures remain in context and offer a factual recovery action rather than blanking or crashing the view.

## Cross-Story Dependencies

- Tokens and chrome precede shell wiring; Quiet Error and externalized-copy infrastructure precede user-visible failure paths.
- The encrypted store and draft state feed launch routing. Bundled taxonomy data feeds later capture and palate work.
- Story 2.6 measures the shell delivered by Story 2.4 and supplies harness utilities consumed by later catalog and palate performance gates.
