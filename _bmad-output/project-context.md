---
project_name: 'forgetfuldrinker'
user_name: 'Stirling'
date: '2026-08-09'
sections_completed:
  ['technology_stack', 'language_rules', 'framework_rules', 'testing_rules', 'quality_rules', 'workflow_rules', 'anti_patterns']
status: 'complete'
rule_count: 47
optimized_for_llm: true
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

**Scope:** The Forgetful Drinker v1 — single Expo/React Native app (iOS + Android). No web, no backend, no auth, no server — by constitution, not by omission.

---

## Technology Stack & Versions

| Layer | Selection | Notes |
|---|---|---|
| Language | TypeScript 7.0.2 (pinned exact) | TS 6 alias only for a verified legacy compiler-API tool |
| Runtime / PM | Node.js Active LTS (24.x) · pnpm + Corepack | Frozen lockfile in CI; `workspace:*`-only internal deps |
| Monorepo | Turborepo | `apps/mobile` only (no `apps/web`, no `convex/`); packages: `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils` |
| App | Expo SDK 57 · React Native · Expo Router | Development builds only — **not Expo Go** (SQLCipher requires it) |
| Data | expo-sqlite + SQLCipher (`useSQLCipher` + `PRAGMA key`) · Drizzle ORM 0.45.2 + drizzle-kit · Expo SecureStore | One long-lived DB connection; key generated at first launch, lives only in SecureStore — never exported, logged, or backed up |
| Validation | Zod | At every system boundary (restore import, snapshot write); form input never blocks save |
| UI styling | Uniwind OSS + project-owned RN components (`packages/ui-native`) · tokens in `packages/design-tokens` | DS hub: `design-artifacts/D-Design-System/00-design-system.md` |
| Tests | jest-expo + React Native Testing Library · Maestro (E2E) | Domain/validation test in plain Node (no Expo/RN imports) |
| Quality | Biome (single root config) · TS compiler typecheck | Optional ESLint only for a rule Biome lacks |
| Release | EAS Build / Submit / Update | Release channels; runtime-version compatibility; migrations must survive OTA delivery |
| Dev tooling | BMAD Method (core/BMM 6.10.0, TEA 1.23.4, BMB 2.2.2, CIS 0.3.2 + pinned community IaC module; Codex/OpenCode) | **Dev tooling only — never an app dependency** |

**Deferred/banned from v1 app code:** Convex, Better Auth, TanStack Start/web, Sentry, PostHog, any analytics/ads/social/payment SDK.

---

## Critical Implementation Rules

### Constitution (binding on all app code)

- **Zero telemetry** — no analytics, crash, or behavioral SDKs; store-provided crash reports only.
- **Zero-nag** — no prompts, nudges, ratings requests, or engagement loops.
- **EN-only** v1 — but all user-facing strings externalized from the first commit.
- **Offline-always** — **no network layer exists**: no `fetch`, `XMLHttpRequest`, `WebSocket`, or network-capable imports in app code (CI-gated via Biome/AST check). Only outward paths are OS-owned: share sheet, save sheet, document/folder pickers, `mailto:`. EAS Update ships code only.
- **No auth** — anywhere.
- **Dark baseline** — the 12-token palette is the dark baseline; no light-mode tokens in v1; amber is scarce; color is never the sole signal.
- **Native mobile only** — iOS + Android; no web surface.

### Locked vocabulary & error codes

- **Verdict values (exact strings):** `Disliked` · `Fine` · `Liked` · `Loved`. No synonyms anywhere in code or copy.
- **PRD §3 Glossary terms used exactly:** Entry, Verdict, Spirit Type, Origin, Flavor Tag, Record, Palate, Claim, Observation, Backup Snapshot, Quiet Error, Draft.
- **Locked internal error codes (exactly seven; never user-visible):** `ERR_ENTRY_WRITE_FAILED` · `ERR_ENTRY_NOT_FOUND` · `ERR_PALATE_DERIVE_FAILED` · `ERR_SHARE_COMPOSE_FAILED` · `ERR_BACKUP_FAILED` · `ERR_RESTORE_INVALID` · `ERR_STORE_READ_FAILED`. Extending the set is a founder-level decision. Users get **Quiet Errors** (plain language + recovery action, factual and blame-free). Canceled OS pickers/sheets are never errors.
- **`ERR_SHARE_SEND_FAILED` does not exist and must never be added** (AD-9).

### Data, saves & timestamps

- **Single writer.** A save is never blocked by validation, backup health, or network.
- **Real save** = non-empty value-diff. No-op interactions (slider returned to original, re-selecting same chip, focus-and-blur) never write, never bump `activity_at`, never trigger backup.
- **Edit saves persist touched fields only** — untouched round-trip byte-identical.
- **Capture:** the verdict tap IS the save; a successful capture atomically clears the `draft` singleton row.
- `logged_at` — set once at save, immutable, displayed. `activity_at` — ordering only, never displayed. Ordering: `activity_at` desc → `logged_at` desc → `id` asc.
- Entry display name = `name_override` (NULL or non-empty trimmed) else space-join of present [`distillery`, `expression`] else `Untitled {Type}`. No brand field exists.
- Unset sliders persist as NULL — never a neutral midpoint, never counted in derivation.
- Free-text caps: distillery/expression ≤80 · notes ≤2000 · price ≤40 · edit-name ≤160 chars. Display wraps, never truncates.
- Dates stored ISO 8601 UTC; formatted at render; relative dates only in the 5.1 status row.

### Backup & restore (AD-5 contract)

- Persisted folder permission via OS picker (Android SAF / iOS security-scoped bookmark). Setup proves itself: test-file round-trip + immediate first snapshot.
- After every real save: atomic full-snapshot write (temp file + rename; never deltas/partials), fire-and-forget, writers serialized with ≤1 queued follow-up that reads current DB state at execution time.
- Post-setup backup failure is silent, retried at next save — "Last backup" staleness is the only signal.
- Restore: validate **entirely before any write** (parse + Zod + version in the supported set — newer files reject `ERR_RESTORE_INVALID` — + `entryCount == entries.length` + unique ids) → confirmation gate with count delta → **replace, never merge**, in one SQLite transaction → discard draft → write fresh snapshot. Restore holds the single-writer lock for its full duration and drains the snapshot-writer queue before replacing.
- Backup snapshot is a plain JSON file (no password — founder ruling); DB key dies with the phone by design.
- Manual export works unconfigured via OS save sheet; OS owns failure.

### Palate derivation (AD-6)

- `derivePalate(entries) → claims` is a pure function in `packages/domain` — reads only, recomputed on every Palate tab focus, never cached (previous result may render during async compute as display-only).
- **PATTERN FLOOR = 3** (internal only — never in user-facing copy); **FULL VIEW = 10** is the only threshold copy may mention.
- Leanings compute from flavor-family groupings, not raw tag counts. Tag ids absent from the bundled lexicon are ignored entirely.

### Taxonomy & bundled data (AD-7)

- `distilleries.json`, `flavor-lexicon.json`, `origin-options.json` ship as versioned bundled assets. Flavor tags are a closed lexicon — no free-text tags.
- Retired taxonomy values render verbatim as text, never as selectable chips; entries referencing them are preserved as-is, never silently migrated.

### Design system & styling

- **Token-based values only.** Raw dp/pt appears solely as platform constants / a11y minimums: 44pt/48dp touch targets, 56dp chrome, 360/480dp breakpoints. Optical adjustments as annotated token math (`base ± correction`).
- Tokens: 12 color · 9 spacing · 9 type — live in `packages/design-tokens` (framework-neutral).
- The 10 DS components (chip-group, bipolar slider, verdict-selector, text-field, action-bar, global-header, bottom-bar, cta-button, drill-in-header, section-label) are project-owned in `packages/ui-native` with their DS-file mode matrices. **Check the DS hub before creating any component; extract on second use, never invent.**

### Share-out (AD-9)

- OS share sheet is the sole send path and final target picker. Payload composition is a pure `packages/domain` function from locked templates; preview-bubble edits are session-local; "byte-identical" binds post-edit text to what the OS sheet receives.
- Payloads never contain notes, price, app name, links, hashtags, or attribution. The flow never writes.
- Buy target requires ≥ one of `name_override`/`distillery`/`expression` — the `Untitled {Type}` fallback does not qualify (disabled with reason).

### Architecture & navigation

- Layered monolith, one-way deps down: UI → services → domain → data. `domain`/`validation` never import Expo, React Native, or Node APIs (must test in plain Node). Screens never query Drizzle directly (go through the repository); services never render. Public-entry-point imports only; no deep cross-package imports; no circular deps.
- Bottom bar on home-level pages only: Catalog · ＋Log · Palate. Settings is never a tab (⚙ door + two mandated contextual links).
- Drill-ins receive an entry ID only and re-read from the store; parents re-read on return. Launch routing: first-ever open → log flow; persisted draft resumes; otherwise catalog.
- Catalog search: live, local, instant substring across `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag labels, `notes`; AND-combined with verdict filter; case/diacritic-insensitive (NFD, marks stripped, both sides); `LIKE` wildcards escaped; input capped at 120 chars (truncate, never error).

### Testing & performance

- Mobile unit/component: jest-expo + RNTL. E2E: Maestro. Every implementation-step chain ends with a terminal lint/typecheck/format step.
- Performance envelope is a requirement: cold start < 2 s (mid-range); catalog scrolls 60 fps with 500+ entries (virtualized list — FlashList/FlatList, never a plain map); capture < 60 s; single-field edit < 15 s; palate derivation < 100 ms at v1 volumes. No per-row file/store access in render paths.

**Story 4.1 scheduling decision (founder, 2026-09-13):** Catalog performance qualification is deferred to open pre-release blocker `RQ-4.1` in `docs/catalog-performance-release-requirement.json`. Other required checks still gate story completion/merge. The speed target, honest failed diagnostic records, and independent release obligations remain unchanged; no performance compliance claim until supported physical-device qualification passes.

### Copy freeze

- **All 5.1 backup/restore user-facing claims must remain literally true** (NFR-10). Store privacy labels ("no data collected, no data shared, no tracking") must remain literally true — dependencies are added only against an explicit constitution check; CI `dependency-review.yml` gates vulnerability + license.

### Canonical sources of truth

- **Page specs:** `/workspace/design-artifacts/C-UX-Scenarios/` (7 validated specs)
- **DS hub:** `/workspace/design-artifacts/D-Design-System/00-design-system.md` (+ `components/`)
- **PRD + architecture:** `/workspace/_bmad-output/planning-artifacts/` — PRD at `prds/prd-forgetfuldrinker-2026-08-02/prd.md` (+ `addendum.md`); spine at `architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md` (**spine wins conflicts** with ARCHITECTURE.md); UX contract at `ux-designs/ux-wds-bridge/` (DESIGN.md + EXPERIENCE.md — bridge shim; page detail resolves to the WDS specs above)
- **BMM discovery shims:** `prds/index.md`, `architecture/index.md`, `ux-designs/index.md` — pointer files satisfying default BMM sharded-discovery patterns (`{planning_artifacts}/*prd*/index.md` etc.). Pointers only, never content; canonical paths above remain the source of truth.

**Rule: implement from cited specs; never invent copy, vocabulary, or scope beyond them.** Features specified against by name in v1: delete, version history, photos/ABV fields, push/email/calendar, tablet layouts, localization beyond EN.

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing any code
- Follow ALL rules exactly as documented
- When in doubt, prefer the more restrictive option
- Resolve conflicts upward: page spec / DS hub → PRD → ARCHITECTURE-SPINE (spine wins)
- Update this file if new patterns emerge

**For Humans:**

- Keep this file lean and focused on agent needs
- Update when technology stack changes
- Review quarterly for outdated rules
- Remove rules that become obvious over time

Last Updated: 2026-09-01
