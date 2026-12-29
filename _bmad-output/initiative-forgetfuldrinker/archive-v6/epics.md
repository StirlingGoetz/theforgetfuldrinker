---
status: final
stepsCompleted: ["step-01-validate-prerequisites", "step-02-design-epics", "step-03-create-stories"]
friendsBetaPlanning:
  requirementsConfirmed: "2026-11-16"
  stepsCompleted: ["step-01-validate-prerequisites", "step-02-design-epics", "step-03-create-stories", "step-04-final-validation"]
  nextStep: null
  sourceMain: "120362861becca367cb0e80964d2d300b29a60dc"
  storiesConfirmed: "2026-11-16"
  status: "complete"
  workflowCompleted: "2026-11-16"
  validationOpenChecks: 0
inputDocuments:
  - "_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md"
  - "_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md"
  - "_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE.md"
  - "_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md"
  - "_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/DESIGN.md"
  - "_bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/EXPERIENCE.md"
  - "docs/ci-cd.md"
  - "docs/catalog-performance-release-requirement.md"
  - "docs/catalog-performance-release-requirement.json"
  - "_bmad-output/implementation-artifacts/sprint-status.yaml"
  - "_bmad-output/implementation-artifacts/deferred-work.md"
  - "_bmad-output/test-artifacts/perfetto-performance-20261116.md"
  - "_bmad-output/test-artifacts/perfetto-performance-20261116.json"
---

# The Forgetful Drinker - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for The Forgetful Drinker, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR-1: Instant cold-open capture — user begins logging immediately on app open; no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere on the page.

FR-2: Spirit-type selection with dependency cascade — type chip selection instantly pre-filters the distillery picker, loads the origin option set, and enables the origin row; origin row dimmed/untappable until a type is chosen; re-tap deselects and visibly resets dependent inputs.

FR-3: Distillery/brand selection from bundled offline data — optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity.

FR-4: Expression capture with own-catalog autocomplete — optional free text ≤80 chars; autocomplete row of user's own expressions above the keyboard, hidden when catalog is empty; Return/dismiss keeps entered text.

FR-5: Adaptive origin selection — option set keyed to Spirit Type per Glossary taxonomy (`origin-options.json`); pre-selected country for Irish/Japanese/Canadian types; re-tap deselects.

FR-6: Closed-lexicon flavor tagging — multi-select from locked lexicon (`flavor-lexicon.json`); starter-10 chips by default with "(+ more)" revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags.

FR-7: Unset-by-default intensity sliders — three bipolar axes (Sweet↔Dry · Light↔Full · Smooth↔Punchy) start hollow/dim; any touch sets a value; unset persisted as unset, never serialized as neutral midpoint.

FR-8: Verdict-as-save — the verdict tap performs: haptic tick → local write → ✓ Saved morph → navigation to catalog with new entry at top; no separate Save button, confirmation, or summary; SR labels "Save entry as Liked" etc.; morph respects prefers-reduced-motion; < 60 s end-to-end achievable.

FR-9: Draft continuity — in-progress Draft persisted on every interaction; OS kill + relaunch restores byte-for-byte silently; interrupted save preserves the entire Draft.

FR-10: Discard semantics — ✕ or back gesture: empty Draft exits immediately; dirty Draft confirms "Discard this entry?" [Keep] [Discard].

FR-11: Derived entry naming — Name = `{Distillery/brand} {Expression}`, fallback `Untitled {Type}` (never "Unknown", never blank); skipping identity entirely still saves a valid entry.

FR-12: Log write-failure handling — on local write failure raise `ERR_ENTRY_WRITE_FAILED` as Quiet Error "Couldn't save — free up space and tap again."; entry held in memory; verdict tap retries; discard stays available; the only error this page can raise.

FR-13: Activity-ordered catalog listing — most-recent-activity-first (create or edit save bumps to top); row anatomy: name, meta `{Type} · {Origin} · {Date}`, verdict icon; displayed date is original Logged Timestamp; row is one tappable unit to Entry Detail; ties break by Logged Timestamp; 60 fps at 500+ entries (virtualized list).

FR-14: Live local search — live-filter by typing ("Search name, origin, flavor…"); scope: name, type, origin, flavor tags, expression, notes; in-memory local query, instant, no submit/spinner; input capped at 120 chars; malformed queries degrade to no-results; AND-combines with verdict filter; ✕ clear button visible only when text present.

FR-15: Verdict filter — pinned chip row "All" (default) + 👎 😐 👍 ⭐; single-select, instant apply, re-tap returns to "All"; icons with SR labels; Disliked exactly as retrievable as Loved.

FR-16: Query-state continuity — search text, active filter, and scroll position preserved across drill-in round trips and restored on Back; not persisted across app relaunch (fresh launch = calm default).

FR-17: Catalog states and recovery — four non-populated states with contractual copy: no results (+ [Clear search & filters]), empty catalog ("Nothing here yet" + [Log a pour] + quiet restore deep link to Settings), read error ("Couldn't load your record." + [Try again]); no loading state, no pull-to-refresh.

FR-18: Global navigation and launch routing — bottom bar on home-level pages only (Catalog · ＋Log · Palate); center ＋ opens log flow resuming persisted Draft if one exists; ⚙ header is sole navigation-chrome door to Settings (plus two mandated contextual deep links); bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts (entry-ID in, re-read from store); launch routing: first-ever open → log flow; persisted Draft → resume; otherwise → catalog populated/empty state.

FR-19: Complete, fresh read view — all entry fields displayed, loaded fresh from local store on every open; verdict (icon + word), name, type, origin, logged date, flavor tags, slider values, notes, price paid; identity name never truncates (scales text-3xl → text-2xl); OS font scaling to 130%; slider read mode shows track + dot with endpoint labels, no numeric value; SR announces plain-language position; no network wait, no spinner.

FR-20: Sparse-entry rendering — sections render conditionally; absent data = absent section; no empty furniture, no "Add notes!" CTAs; each slider row renders only if it has a value.

FR-21: Detail actions (and only these) — Back (context preserved per FR-16); Edit → 4.4 with entry loaded; Share → 4.6 (entry-ID handoff); long-press notes → OS-native copy; chips/sliders non-interactive read mode; re-read + re-render on return from Edit; no delete, no inline editing, no related-entries rail, no external deep links, no other long-press menus.

FR-22: Entry-missing handling — missing/corrupt entry raises `ERR_ENTRY_NOT_FOUND` as full-page Quiet Error "This entry can't be found." + Back; never a blank page, never a crash.

FR-23: Full editability with field ownership — every entry field editable, pre-filled; page receives entry ID only and loads fresh from store; editable: verdict, name (plain text, no distillery picker), type, origin, flavor tags, sliders, notes (multiline, no placeholder), price paid (free-form currency, empty valid); Logged date read-only; name placeholder type-aware `Untitled {Type}` until touched; clearing to empty valid everywhere; all sections always present (sparse rule inverts).

FR-24: Type re-key integrity — changing Spirit Type re-keys origin option set; invalid origin cleared visibly with SR announcement "Origin options changed. Previous origin cleared."; previously unset sliders stay hollow until touched.

FR-25: Save semantics — full-width Save never disabled; persists touched fields only (untouched round-trip byte-identical); real save updates Activity Timestamp → entry bumps to top of catalog; confirmation is re-rendered Entry Detail (no toast); no-op save: no writes, no timestamp update, no backup trigger; single-field correction < 15 s.

FR-26: Cancel semantics — ✕ or system back: unchanged → instant exit; dirty → one quiet confirm "Discard changes?" (Discard / Keep editing); cancel performs no writes and no timestamp change.

FR-27: Edit write-failure handling — save failure raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again; changes held in place; entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22.

FR-28: Interruption safety — rotation, keyboard toggle, and backgrounding preserve dirty state; nothing typed ever lost to a layout event; focused field scrolls above keyboard; Save stays pinned.

FR-29: Pure local derivation — palate view computed by reading entries only; never writes; recomputed on every open (no caching); no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted.

FR-30: Threshold policy (locked) — PATTERN FLOOR = 3 (no interpretive Claim without ≥3 supporting entries; independent floors per subsection; the number 3 never in user-facing copy); FULL VIEW = 10 (only threshold copy may mention); Observations (raw counts labeled as counts) allowed at any entry count.

FR-31: Five data-driven states — Full (10+: headline claim + ranked claims); Emerging (3–9: claims framed as early signal with "so far" framing, visually separated from tallies); Near-empty (1–2: statement + counts + single "Log a pour" CTA, no headline/claims); Zero entries (near-empty minus counts); Derivation failure (`ERR_PALATE_DERIVE_FAILED` quiet error + Go to Catalog).

FR-32: Evidence honesty — every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)); percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence.

FR-33: Claim-to-catalog navigation — tapping any claim opens catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip (never hidden structured state); rows open Entry Detail normally; intensity leaning rows not tappable.

FR-34: One-time milestone suggestion — on first reaching Full View, show once: "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7; dismissal persisted as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05); suppressed when automatic backup already configured; sole permitted proactive prompt in the product.

FR-35: Share entry point and data integrity — Share-Out entered only from Entry Detail; receives entry ID, re-reads from local store; flow reads entries only, never writes; session-local payload edits never touch the store.

FR-36: Three share targets — radio targets: Tell a friend (default, pre-selected every open, no target memory) · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when entry unnamed; session-local edits never carry across a target switch.

FR-37: Payload composition (locked templates) — plain-text payloads composed locally from locked templates; `{category}` = `{origin} {type}`; friend artifact: verdict word in line 1 for all four verdicts, identity line omitted if unnamed (date joins intro), experience line ≤3 tags + answered slider poles only, silent omission of absent parts; AI find-similar and buy-this-bottle templates with verbatim anti-fraud instructions; payloads never contain notes, price, app name, attribution, links, hashtags, images; sparse-name note offers Edit link and recomposes on return.

FR-38: Preview-is-the-promise — preview bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to composed payload.

FR-39: Share mechanics — Share… button never disabled; OS share sheet is the only send path and final target picker; no link generation, web preview, share history, inbound receiving, or in-app copy button; sheet dismissal not an error (compose state preserved); calm action-bar styling; send returns to Entry Detail with no toast; `ERR_SHARE_SEND_FAILED` does not exist.

FR-40: Compose-failure handling — compose failure raises `ERR_SHARE_COMPOSE_FAILED` as full-page Quiet Error "This entry can't be read." + "Back to entry"; nothing sent, nothing lost.

FR-41: One-time automatic-backup setup — choose Backup Folder once via OS picker (Android SAF / iOS file provider) with persisted read/write permission; setup validates by test-file round-trip (write → read → delete) and writes first full backup immediately; setup failure shows `ERR_BACKUP_FAILED` inline with plain reason; button stays live; canceled picker is silent no-op.

FR-42: Automatic full-snapshot backup after every save — once configured, backup written automatically after every entry save (create or edit), silently; complete full snapshot, never a delta, written atomically (temp + rename); fire-and-forget (never blocks save path); fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time.

FR-43: Save always succeeds locally — entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of "Last backup" date is the only failure signal (identical styling, no escalation).

FR-44: Change folder — user can change Backup Folder at any time; control never disabled; backup written to new folder immediately; old folder's file left untouched.

FR-45: Plain-file, no-password backup format — Backup Snapshot is a plain file requiring no password; page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it."

FR-46: Manual export — "Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes current catalog to OS save sheet; fire-and-forget; success shows transient "Copy saved ✓" that auto-reverts.

FR-47: Restore entry point — "Restore from backup" always present, fixed position, never hidden or disabled in any state (A–E, including temporary restore-outcome overlays); reachable via all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link), behaving identically.

FR-48: Validate-before-touch, confirm-before-replace restore — file selected via OS document picker validated entirely before any write (parses + Zod schema + version compatible + entry count ≥ 0); restore always replaces, never merges; valid → confirmation gate with count delta ("replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmed → replace as one SQLite transaction (failure rolls back with catalog intact) → draft discarded → success panel with proof "{n} entries restored" + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes (spinner on invoked button, rest inert; polite live region announcements).

FR-49: Exhaustive settings inventory — page contains exactly: Choose a backup folder (State A) / status row + Change folder (State B) · Export a copy now · Restore from backup · Send feedback (mailto: intent) · About/privacy statement; deliberately absent: account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted backup option, push notifications; status row one SR announcement; ✓ never carries meaning alone; 5.1 copy table frozen verbatim (NFR-10).

### NonFunctional Requirements

NFR-1: Zero telemetry (locked) — no Sentry, PostHog, or analytics of any kind; store-provided crash reports only; no analytics/ads/social-graph/payment SDKs in the binary; no A/B tests; store privacy declarations ("no data collected, no data shared, no tracking") must remain literally true.

NFR-2: Zero-nag (structural) — no push notifications, badges, feeds, nudges, splash screens, rating prompts, or gates anywhere; FR-34 one-time milestone suggestion is the sole exception; backup staleness is the only passive failure signal; Quiet Errors are the only error style.

NFR-3: Offline-always — every screen fully functional at zero connectivity; no loading state ever waits on a network; no pull-to-refresh; distillery list bundled; all derivation local.

NFR-4: No auth, ever — no sign-up, sign-in, onboarding gate, or account wall; first open → usable; no backend, no accounts, no cloud sync; single-device, single-writer local database; no sync or conflict semantics; no account-deletion flow required.

NFR-5: Platform — React Native + Expo, one codebase for iOS and Android; all data on-device; distribution via App Store / Google Play via EAS; mobile-only (no web surface); Expo SQLite + SQLCipher + Drizzle ORM; database key in Expo SecureStore only — losing the key loses the catalog.

NFR-6: English-only v1 — all user-facing strings externalized from the first commit so localization is additive later; palate and share copy template-composed.

NFR-7: Dark baseline, token-based values only — dark mode is the baseline; no light-mode tokens in v1; all values reference design-token names; raw dp/pt only as platform constants (44×44pt / 48×48dp touch targets, WCAG 4.5:1, 56dp chrome, 360/480dp breakpoints); one scarce amber accent spent only on commitment moments; optical adjustments as annotated token math.

NFR-8: Verdict vocabulary locked — exactly Disliked · Fine · Liked · Loved, fixed order, icons 👎 😐 👍 ⭐, identical across capture, filter, display, edit, share artifacts, and palate evidence; any change is a founder-level re-decision.

NFR-9: Error vocabulary locked — internal codes only, never user-visible: `ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, plus `ERR_STORE_READ_FAILED` (catalog read error, added as seventh code 2026-08-02); users see Quiet Errors (plain language, factual, blame-free, recovery action); `ERR_SHARE_SEND_FAILED` explicitly does not exist; extending the set is a founder-level decision.

NFR-10: Settings copy freeze — literal truth — every claim on Settings / Data must remain literally true to ship; copy changes require re-verifying literal truth against behavior; behavior changes that would falsify frozen copy are blocked until reconciled; same terms bind the 2.2↔2.3 copy-parity rule and share-artifact byte-identity.

NFR-11: Performance budgets (requirements, not hopes) — cold start to interactive < 2 s on mid-range Android; new-entry flow < 60 s end-to-end in real conditions; catalog scroll 60 fps at 500+ entries; palate derivation < 100 ms at v1 volumes; single-field edit correction < 15 s.

NFR-12: Accessibility floor — tap targets ≥ 44×44pt / 48×48dp; WCAG AA 4.5:1 contrast for all interactive pairs on the dark baseline (muted hint ≥ 3:1, never sole carrier); color never the sole signal; screen-reader pass on log/browse/share flows including announced re-keys and word-form verdicts; one scroll container per page; prefers-reduced-motion respected; OS font scaling to 130%.

NFR-13: Privacy and store compliance — privacy labels truthfully state no data collected/shared/tracked; age rating 17+ (Apple) / 18+ (Play); contact = store listing email + in-app `mailto:` only; releases via EAS Submit with manual release gate; OTA updates respect runtime-version compatibility.

NFR-14: Data integrity — Drizzle migrations must survive OTA (EAS Update) delivery; backup import Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated; backup snapshots write atomically.

### Additional Requirements

- **Git repository initialization:** local repo init, `.gitignore` (RN/Expo/pnpm/Node), initial commit, GitHub remote creation — folded into Epic 1 Story 1.
- **Greenfield repo init (Epic 1 Story 1 driver):** Turborepo monorepo — `apps/mobile` (Expo SDK 57, Expo Router) only, no `apps/web`, no `convex/`; packages: `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils`; TypeScript 7.0.2 exact; Node 24 Active LTS; pnpm + Corepack pinned; frozen lockfile; **Drizzle pinned to the 0.x stable line — decided at planning 2026-08-05** (founder-delegated): exact `drizzle-orm@0.45.2` + matching stable `drizzle-kit`; 1.0 was RC-only at decision time (`latest`=0.45.2 vs `rc`=1.0.0-rc.4); stable line wins per project pinning/stability principles; revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR. (AD-2, spine Stack, addendum §A)
- **Encrypted local store:** SQLCipher via expo-sqlite `useSQLCipher` config plugin + `PRAGMA key`; key generated at first launch, stored in Expo SecureStore, never exported/logged/backed up; requires EAS development build (Expo Go cannot run this app). (AD-3)
- **Database schema (Drizzle, migrations OTA-safe):** `entries` (id UUID, type, distillery?, expression?, name_override?, origin?, flavor_tags JSON, three slider reals NULL=unset, verdict required, notes?, price_paid?, logged_at immutable, activity_at ordering-only) · `draft` singleton row (id=1, JSON, debounced ≤500 ms writes) · `meta` key-value (backup folder ref, last-backup timestamp, milestone-dismissed flag, taxonomy versions). (AD-3/AD-12, §4.2)
- **Save orchestration semantics:** "real save" = non-empty value-diff; touched-fields-only edit persistence; no-op saves perform no write, no `activity_at` bump, no backup trigger; verdict tap IS the capture save; successful capture save atomically clears the draft row. (AD-4)
- **Backup engine application service** (`src/services/backup`) implementing AD-5: persisted folder permission (SAF / security-scoped bookmark), setup proof round-trip, serialized atomic full snapshots (temp + rename, ≤1 queued follow-up coalescing to latest), silent post-setup failure, restore as one SQLite transaction with validate-before-touch and writer-queue drain.
- **Pure domain packages:** entry naming, `derivePalate`, share-payload composition, backup (de)serialization in `packages/domain`; Zod schemas in `packages/validation`; both import nothing outside themselves (plain-Node testable); Data imports Domain driver-only. (AD-2/AD-6/AD-9)
- **Bundled data artifacts compiled from open sources:** versioned `distilleries.json`, `flavor-lexicon.json` (starter-10 + 7 families), `origin-options.json` in `apps/mobile/src/assets/data`; closed taxonomy; retired values preserved and rendered verbatim-as-text, ignored by derivation. (AD-7, OQ-5)
- **Navigation contracts:** Expo Router routes seeded — `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]` (+`/edit`, `/share`), `settings`; single-doorway re-read contracts; launch routing; calm-state query/scroll preservation. (AD-13)
- **Search contract (load-bearing):** live local substring match across `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag labels, and `notes`; AND with verdict filter; case- and diacritic-insensitive (NFD, marks stripped both sides); `LIKE` wildcards escaped; input capped at 120 chars. (AD-13)
- **Locked error vocabulary:** exactly seven internal codes (incl. `ERR_STORE_READ_FAILED`); Quiet Error UI only; canceled OS pickers/sheets never errors. (AD-11)
- **Constitution as dependency policy:** no analytics/crash/ads/social/payment SDKs; no HTTP client in app code; CI `dependency-review.yml` (vulnerability + license gate) plus Biome static gate banning `fetch`, `XMLHttpRequest`, `WebSocket`, and network-capable imports. (AD-1/AD-10)
- **Performance engineering rules:** one long-lived DB connection; batched repository reads; no per-row store/file access in render paths; virtualized list (FlashList/FlatList, never plain map). (AD-14)
- **Timestamps/ordering:** `logged_at` set once, immutable, displayed; `activity_at` drives catalog ordering only, never displayed; ordering `activity_at` desc → `logged_at` desc → `id` asc; restored entries keep stored timestamps. (AD-12)
- **Consistency conventions:** UUID ids (leave device only inside snapshots); ISO 8601 UTC storage, formatted at render; Zod at every system boundary; form input never blocks save; free-text caps (distillery/expression ≤80, notes ≤2000, price ≤40, edit-name ≤160); display wraps, never truncates. (Spine conventions)
- **CI/CD and release machinery:** `ci.yml`, `mobile-preview.yml`, `mobile-e2e.yml` (Maestro), `codeql.yml`, `dependency-review.yml`, `scheduled-security.yml`, `release.yml` (protected environment, SBOM, provenance); protected `main` ruleset where the GitHub Free plan tier permits (compensating controls otherwise), full-SHA action pinning, read-only `GITHUB_TOKEN`, OIDC, secret scanning + push protection; Dependabot weekly grouped; EAS Build/Submit/Update with release channels, runtime-version compatibility, manual release gate. (addendum §A, NFR-13)
- **Test stack:** jest-expo + React Native Testing Library per SDK 57; Maestro for mobile E2E; `packages/test-utils` shared. (spine Stack)
- **Build-loop automation — descoped (2026-08-08); references to the automation tooling retired from project documentation (2026-08-16):** external orchestration of the BMAD Implementation Phase is not part of this project; the manual implementation loop (next bullets) is the standing method.
- **Finding remediation:** the current implementation loop remediates every story-introduced HIGH/MEDIUM finding and every consequence-blocking LOW finding before merge; other LOW findings remain recorded advisories.
- **Git/GitHub configuration validation (DevOps gate):** Git and GitHub configuration is validated by the BMAD Infrastructure & DevOps lead (Alex, community module `matthew-on-git/bmad-module-infrastructure-devops`) after repo/remote setup — protection rules within the GitHub Free plan's limits, hooks, `.gitignore`, CI security posture, secret/PII hygiene, vulnerability scanning, and supply-chain hardening — and every issue found is remediated before implementation proceeds. Validation accounts for the actual plan tier and documents any control that requires a public repo or paid plan to activate.
- **Secret & PII prevention (future-public posture):** Git and GitHub are configured so no secret and no PII (e.g., personal email addresses) can ever reach the remote — the repo may be made public one day, so its full history must stay publishable. Layered controls: `.gitignore` secret/PII patterns; pre-commit secret + PII scanning hook (e.g., gitleaks plus PII rules); a CI secret/PII-scanning job; GitHub secret scanning with push protection enabled **(verified 2026-08-04: GHAS-gated on private repos — deferred-with-trigger, activates free when the repo goes public; the gitleaks pre-commit + CI layers carry enforcement meanwhile)**; credentials held only in EAS / GitHub environments via OIDC — never committed; git author identity configured to the GitHub `noreply` address so commit metadata carries no personal email.
- **Vulnerability & supply-chain security (leading practice):** security checks include software-vulnerability scanning at every level — Dependabot (weekly grouped, security immediate — free on private repos ✓), `dependency-review.yml` (vulnerability + license gate on every PR) and CodeQL SAST **(verified 2026-08-04: both GHAS-gated on private repos — deferred-with-trigger; compensating controls meanwhile: `pnpm audit` + OSV-Scanner in CI for dependency vulns, Semgrep Community Edition (LGPL-2.1, free) for SAST)**, scheduled security audits, package audit in CI. Leading-practice supply-chain attack prevention: full-SHA pinning of all GitHub Actions, frozen lockfile, OIDC with no long-lived tokens, read-only default `GITHUB_TOKEN`, SBOM + build provenance on releases, pnpm hardening (`onlyBuiltDependencies` allowlist; minimum release age for newly published packages), no broad auto-merge of dependency updates.
- **GitHub Free plan constraints:** private-repo enforcement features may be unavailable. The current implementation loop, required local checks, local hooks, one worktree/branch/PR per change, and a human-controlled `main` provide the documented compensating controls while hosted Actions are paused. Controls requiring a public repo or paid plan remain deferred-with-trigger.
- **BMAD Method toolchain (devcontainer-persistent):** BMAD Method (`bmad-code-org/BMAD-METHOD`) installed with modules BMAD core, BMM (AI coding module), TEA, and CIS, plus the community Infrastructure & DevOps module (`matthew-on-git/bmad-module-infrastructure-devops`, MIT — "Alex" DevOps agent, config under `infra` in `_bmad/config.yaml`). BMAD modules are installed via devcontainer configuration (features / postCreateCommand) so they **survive devcontainer rebuilds**.
- **Tool secrets persist across devcontainer rebuilds:** credentials are never baked into the image or repository. Repository access uses the project-scoped `fd-github-creds` volume and `GH_CONFIG_DIR`; other tools use their documented project-scoped volumes, read-only mounts, or environment injection. `GH_TOKEN` is not used for persistent local authentication. Rebuild acceptance includes an image/filesystem sweep proving no secret persists outside those stores.
- **Tooling cost policy (adopted 2026-08-04):** every specified tool is open-source (preferred) or commercial-with-free-tier — full license inventory verified 2026-08-04: MIT (Node, pnpm, Corepack, Turborepo, Biome, Expo SDK, RN, Maestro CLI, BMAD, gitleaks, Windows GCM, bmad-module-infrastructure-devops), Apache-2.0 (TypeScript, Drizzle, OSV-Scanner, Syft, cosign), BSD (SQLCipher community), LGPL-2.1 (Semgrep CE), free-on-GitHub (Actions, Dependabot). **GHAS-gated on private repos (deferred-with-trigger):** GitHub secret scanning/push protection, dependency review, CodeQL. Docker Desktop is free for individuals/small business (<250 employees, <$10M revenue) — free/OSS alternatives (Docker Engine in WSL2, Podman, Rancher Desktop) recorded as fallback. **The only mandatory paid components are the store distribution fees** (Apple Developer Program $99/yr, Google Play $25 one-time) — required by NFR-13, founder-acknowledged.
- **Community-module security audit (2026-08-04):** `matthew-on-git/bmad-module-infrastructure-devops` statically audited at commit `b867f45` — verdict **CLEAN**: no prompt injection, no credential/secret access, no exfiltration endpoints, no obfuscation; merge scripts are network-free and scoped to `_bmad/` config paths. Residual-risk controls adopted: **install pinned to commit SHA `b867f45`** (never track `main`); re-audit with diff review on every update (priority: `scripts/*.py`, `workflows/**/steps/*.md`, `SKILL.md`, `module-setup.md`); agent write permissions scoped to `_bmad/` + `{infra_artifacts}` while module is active; backup `_bmad/` before install/upgrade (scripts perform scoped legacy deletion); `{infra_artifacts}` gitignored if it contains account IDs/CIDRs/topology; one-time non-ASCII byte scan of the vendored copy; never `npm install` inside the module repo (its `prepare` hook + devDependency tree are unnecessary — skills consume markdown/Python directly).
- **Implementation loop:** `_bmad-output/planning-artifacts/implementation-loop.md` is the standing TUI-neutral workflow. It runs through exactly one Codex or OpenCode executor, uses fresh single-skill child agents, and applies bounded consequence-based review and remediation.
- **Story execution sequence (BMAD × TEA interleave):** each story's implementation executes all greenfield BMAD implementation tasks interwoven with all BMAD TEA tasks in the correct sequence — e.g., TEA ATDD (red-phase acceptance test scaffolds) runs **before** DEV develops the story, with test design/review/automation tasks placed at their proper points. The interleaved task sequence is part of every story's executable contract.
- **Terminal lint/typecheck/format step (adopted 2026-08-05):** every run through the chain of BMAD BMM/TEA implementation steps ends with a dedicated step that runs lint, typecheck, and formatting checks (Biome et al. from Story 1.2's toolchain); any issues found are sent back to DEV for remediation before the chain may close. This terminal step is part of the current implementation loop from the start (and of any future build automation).
- **GitHub remote (private, GitHub Free):** the GitHub repo is created and configured as the private repository `https://github.com/StirlingGoetz/theforgetfuldrinker`, wired as the remote during repo init. Configuration is validated by the Infrastructure & DevOps lead (Alex) with all blocking findings remediated, and includes the secret & PII prevention layers above so the history stays publishable if the repo is ever made public.
- **Monorepo hygiene (design-time requirement):** monorepo best practices are part of project design — pnpm workspace with `workspace:*`-only internal dependencies, single root lockfile (frozen in CI), shared base tsconfigs via `packages/config-typescript`, single root Biome config, Turborepo pipeline with explicit task dependencies and caching, package public-entry-point imports only (no deep cross-package imports), no circular dependencies (CI-gated), consistent package scripts and naming.
- **Agent Git workflow:** `main` remains read-only for project changes. Each independently deliverable change uses one short-lived branch, worktree, and pull request; the current implementation loop owns validation, merge-commit landing, and cleanup without routine human approval.

### UX Design Requirements

UX-DR1: Implement `packages/design-tokens` — framework-neutral tokens: 12 color tokens (dark-first palette, warm near-black base + scarce amber accent), 9-token spacing scale (8px grid, `space-md`=16px baseline), 9-token type scale (`text-md`=16px baseline).

UX-DR2: Build the 10 WDS design-system components as project-owned RN components in `packages/ui-native`, implementing the mode matrices in their DS files: chip-group (5 modes: single/adaptive-single/multi/read/edit) · bipolar slider (3 modes: capture/read/edit) · verdict-selector (4 modes: capture/filter/display/edit) · text-field (3 variants: single-line/multiline/numeric-friendly) · action-bar (1–3 actions, calm styling, icon-with-label) · global-header (⚙ sole settings door) · bottom-bar (Catalog · ＋Log · Palate, home-level only) · cta-button (empty-state + page-action variants) · drill-in-header (back-only) · section-label.

UX-DR3: Enforce token-only styling — token names only in spec and implementation; raw dp/pt solely as platform constants (44pt/48dp targets, 56dp chrome, 360/480dp breakpoints); optical adjustments as annotated token math (`base ± correction`); check the DS hub before creating any component; extract on second use, never invent.

UX-DR4: Accessibility implementation — tap targets ≥ 44×44pt / 48×48dp; all interactive pairs ≥ WCAG AA 4.5:1 on dark baseline; color never sole signal (✓ on selected chips, hollow↔solid sliders, greyed disabled text); SR announcements for dependent-field re-keys and word-form verdicts; one scroll container per page; prefers-reduced-motion respected (save morph degrades to instant swap); OS font scaling to 130%.

UX-DR5: Dark-first visual identity — the 12-token palette is the dark baseline; no light-mode tokens in v1; amber spent only on commitment moments (selected chips, set sliders, save morph), never decoration or large fills; `color-text-disabled` real-device OLED + night-shift contrast check with fallback `#7D6F61` recorded (OQ-2).

UX-DR6: Contractual copy and voice — frozen copy surfaces verbatim: 5.1 copy table, share payload templates, verdict vocabulary/icons, error notices, empty/no-results states, palate framing lines, 2.2↔2.3 parity strings; voice rules: factual/actionable/blame-free, no "Oops", no exclamation marks, no brand names, no bare OK/Cancel; first person for user data ("What I tasted", "My notes"); evidence-or-silence for palate claims.

UX-DR7: Navigation chrome per IA — bottom bar visible on home-level pages only (2.1 Catalog, 3.1 Palate); drill-in pages (2.2, 2.3, 4.1, 5.1) hide bottom bar and use back-only drill-in header + contextual action bar; ⚙ in global header is the sole settings door (plus two mandated contextual links); calm chrome: pinned header/action-bar flush with `space-zero` hairline; no badges, feeds, or nudges anywhere.

UX-DR8: Quiet Error pattern as the only error style — full-page or inline plain-language notice with recovery action; never blank pages, never crashes, never toasts as sole confirmation; canceled OS pickers/sheets never errors.

UX-DR9: Page-local extraction candidates — distillery picker (1.1), composite entry row (2.1), claim row (3.1), radio-row target switch (4.1), payload preview bubble (4.1), status row (5.1) built page-local until second use; promote to `packages/ui-native` only on second use.

### Friends-beta release requirements — 2026-11-16

This is an additive BMAD planning continuation, not a reopening of completed Epics 1–7. The founder confirmed the six release requirements with **C — Continue** on 2026-11-16. The previously approved PRD/addendum, architecture spine/full architecture, UX bridge pair, completed stories and release records remain the sources. Story 1.4 provides release machinery but does not deliver store submission. The founder subsequently approved Epic 8 and the reserved, deferred Epic 9 with **C — Approve and continue** on 2026-11-16; all eight Epic 8 stories and their acceptance checks were approved on the same date. Epic 9 remains deferred.

#### Functional requirements

BETA-FR1: Deliver a free, invite-only Android beta of The Forgetful Drinker through Google Play. Restrict eligibility to the founder's invited Google accounts; a non-Gmail address is valid when it is the tester's Google account. Keep the contact list outside Git. No public production release, open testing or audience expansion is authorized.

BETA-FR2: Produce a signed, production-style Android App Bundle with EAS, correct application identity, monotonically increasing Android version codes, and a reproducible build record. Prove normal Play installation and a subsequent data-preserving update. EAS internal distribution is not the Play Internal testing track; do not send an internal-distribution APK to Play as a store bundle.

BETA-FR3: Apply existing release checks to manual submission too. Reuse the recorded passing physical performance measurements, reconcile evidence against the selected release candidate, and verify saving/editing/deletion as applicable, draft continuity, encrypted local storage, backup/export/restore, accessibility, offline use and upgrades. Unsupported or stale evidence does not authorize release.

BETA-FR4: Prepare accurate app description, screenshots, privacy information, age/content-rating answers and a working support contact reflecting the actual candidate. Evaluate Google Play declarations against the real binary and dependencies, including the offline/no-telemetry contract. Use synthetic examples in screenshots. Distinguish mandatory Internal testing setup from fuller listing requirements for later tracks; retain the requested materials even when not required for the first internal test.

BETA-FR5: Give invited friends concise opt-in, installation, update and testing instructions, plus a simple feedback route. Explain using the same Google account in the opt-in page and Play Store, retaining backups, and the beta's limits. Prove access with an invited account and document the exclusion of non-invited accounts. Do not send invitations or feedback on the founder's behalf without the applicable explicit instruction.

BETA-FR6: Keep iPhone development, EAS iOS builds, TestFlight and App Store publication as a separate later phase. Android beta completion does not claim iOS readiness or authorize iOS account creation, spending or publication.

#### Non-functional and operating requirements

BETA-NFR1: Preserve offline operation, zero application telemetry, no app account wall, encrypted on-device records, plain-file owner-controlled backups, and truthful privacy claims. Google-account eligibility is a store distribution requirement, not an in-app login feature.

BETA-NFR2: Preserve existing data during installation/update qualification. Use task-owned synthetic fixtures and self-cleaning tests; never clear the founder's physical-phone app data as a shortcut. Check relevant backup coverage before any additional recovery copy; remove task-created temporary artifacts after verification.

BETA-NFR3: Bind release authorization to the selected source revision, EAS build identity, version code, signed bundle digest, signing-certificate identity and the corresponding Play-delivered installation evidence. Explicitly reconcile benchmark instrumentation and Play-generated APKs with that candidate; an unrelated APK pass is not automatically a bundle qualification.

BETA-NFR4: Keep GitHub Actions paused. Use the project's local check wrappers and required independent reviews, then the branch/worktree/PR and retirement workflow. Implementation uses the qualified native epic → story → task hierarchy. No waiver arises from manual publishing.

BETA-NFR5: Use BMAD TEA for risk-based test design, evidence traceability and release-readiness assessment; use the installed Infrastructure/DevOps module for EAS, signing, credentials and release-operation validation. Scope these to this mobile app; no backend, cloud platform, custom performance-monitoring framework or CI reactivation is implied.

#### Current evidence and reconciliation

- Completed: Epics 1–7 are marked done. Performance results were merged in PR #741 at main `120362861becca367cb0e80964d2d300b29a60dc`: startup first display **374.977 ms** (375 ms rounded); scrolling P95 **9.333 / 8.988 / 9.393 ms**; deadline misses **0.164% / 0% / 0%**. All three 512-entry physical Pixel trials passed their declared percentile/deadline criteria. Do not rerun them merely because old emulator diagnostics failed.
- Release-record boundary: the retained performance assessment explicitly leaves fully interactive readiness unmeasured and final release-owner/candidate reconciliation open. The RQ-4.1 machine record still has a null qualification receipt. Resolve that evidence/authorization boundary using the approved results and the existing release contract; do not relabel the measurements as failed, silently waive a gate, or build custom monitoring to reproduce them.
- Current build configuration: package `com.forgetfuldrinker`, app version `0.0.1`, local EAS version source, development/preview internal profiles and a basic production profile. Expo account/project linkage, signing custody, beta versioning and an actual store bundle remain unverified.
- Source reconciliation: the old FR-6 starter-10/closed-only flavor wording is superseded for the beta by the approved current always-open flavor picker and custom-flavor behavior in root AGENTS.md. Logged-pour deletion was also approved later and supersedes FR-21's no-delete exclusion. At the pinned main, deletion is present on the separate unmerged `delete-logged-pour` branch (`fa6849edff39963f6c98f25249c291a5bbac7d8e`), with an existing founder-approved spec in the primary working copy; it is not yet in this main snapshot. Treat its independently completed/merged delivery as a candidate dependency, preserve its ownership, and do not duplicate or advertise an absent feature. This continuation does not change historical completed-story acceptance records.
- Console observation (Microsoft Edge, 2026-11-16): Personal developer account, first-app creation available, no app created and no outstanding setup banner on Home. Account summary has no incomplete-setup warning; contact email, contact phone and developer email each display verified status. Identity verification is complete per the founder. Check any remaining account/package verification and app-specific tasks before rollout; absence of a banner alone is not a universal compliance claim. The Policy status page explicitly reports **No issues found with your developer account**. No account settings were changed.
- Still needed: chosen Expo owner/project and signing setup; working public support/feedback destination (the app still uses a placeholder); actual tester Google accounts outside Git; final candidate and its release evidence; Play app record and beta rollout. The known physical Pixel is evidence of available hardware, not permission to mutate the owner's data.

#### Distribution choice and current official references

Proposed first track: **Google Play Internal testing** for the invited friends (up to 100 testers). Its limited distribution matches this scope and can start before full app setup. If the invited group or a later production goal requires closed testing, record that separate decision; do not broaden access automatically. New-personal-account production eligibility is distinct from starting an internal beta.

- [Google Play testing tracks and tester eligibility](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en) (checked 2026-11-16).
- [Google Play device verification](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en) (checked 2026-11-16; a completed device-verification task disappears from Home).
- [Expo Android submission](https://docs.expo.dev/submit/android/) and [manual upload](https://docs.expo.dev/submit/android-manual/) (checked 2026-11-16). Use an EAS-built store bundle; choose manual Console upload or a narrowly authorized Submit integration during release design. Do not create persistent service credentials merely to plan the release.

Final planning validation passed with zero open checks, and the founder selected C to complete the workflow on 2026-11-16. Epic 9 stays deferred without stories during this Android phase. Preserve the existing top-level `stepsCompleted` history; `friendsBetaPlanning` tracks this continuation separately.

### FR Coverage Map

**Note:** Epic 1 (Build & Tooling) carries **no FRs by design** — it is a founder-decision tooling epic. Its requirements are the Additional Requirements block above (repo init, monorepo hygiene, devcontainer + toolchain persistence, CI/CD and security posture, manual implementation loop) plus NFR-13 release-machinery groundwork — recorded here so they are not orphaned. External build-automation requirements are descoped (founder decision 2026-08-08; tooling references retired 2026-08-16). (Party-review condition, 2026-08-03; amended 2026-08-08.)

FR-1: Epic 2 — cold-open, no account wall, launch shell; completed by Epic 3 (log flow is the first-open destination)
FR-2: Epic 3 — spirit-type selection with dependency cascade
FR-3: Epic 3 — distillery/brand selection from bundled data
FR-4: Epic 3 — expression capture with own-catalog autocomplete
FR-5: Epic 3 — adaptive origin selection
FR-6: Epic 3 — closed-lexicon flavor tagging
FR-7: Epic 3 — unset-by-default intensity sliders
FR-8: Epic 3 — verdict-as-save
FR-9: Epic 3 — draft continuity
FR-10: Epic 3 — discard semantics
FR-11: Epic 3 — derived entry naming
FR-12: Epic 3 — log write-failure handling
FR-13: Epic 4 — activity-ordered catalog listing
FR-14: Epic 4 — live local search
FR-15: Epic 4 — verdict filter
FR-16: Epic 4 — query-state continuity
FR-17: Epic 4 — catalog states and recovery
FR-18: Epic 2 — global navigation and launch routing; completed by Epic 3 (＋ resumes persisted Draft)
FR-19: Epic 4 — complete, fresh read view
FR-20: Epic 4 — sparse-entry rendering
FR-21: Epic 4 — detail actions (and only these)
FR-22: Epic 4 — entry-missing handling
FR-23: Epic 4 — full editability with field ownership
FR-24: Epic 4 — type re-key integrity
FR-25: Epic 4 — save semantics
FR-26: Epic 4 — cancel semantics
FR-27: Epic 4 — edit write-failure handling
FR-28: Epic 4 — interruption safety
FR-29: Epic 5 — pure local derivation
FR-30: Epic 5 — threshold policy (locked)
FR-31: Epic 5 — five data-driven states
FR-32: Epic 5 — evidence honesty
FR-33: Epic 5 — claim-to-catalog navigation
FR-34: Epic 5 — one-time milestone suggestion
FR-35: Epic 6 — share entry point and data integrity
FR-36: Epic 6 — three share targets
FR-37: Epic 6 — payload composition (locked templates)
FR-38: Epic 6 — preview-is-the-promise
FR-39: Epic 6 — share mechanics
FR-40: Epic 6 — compose-failure handling
FR-41: Epic 7 — one-time automatic-backup setup
FR-42: Epic 7 — automatic full-snapshot backup after every save
FR-43: Epic 7 — save always succeeds locally
FR-44: Epic 7 — change folder
FR-45: Epic 7 — plain-file, no-password backup format
FR-46: Epic 7 — manual export
FR-47: Epic 7 — restore entry point
FR-48: Epic 7 — validate-before-touch, confirm-before-replace restore
FR-49: Epic 7 — exhaustive settings inventory

### Friends-beta requirement coverage

| Requirement | Epic | Outcome |
|---|---|---|
| BETA-FR1 | 8 | Free distribution restricted to invited Google accounts |
| BETA-FR2 | 8 | Signed store build, installation and safe versioned updates |
| BETA-FR3 | 8 | Existing checks and valid candidate-linked release evidence |
| BETA-FR4 | 8 | Accurate store, privacy, rating and support materials |
| BETA-FR5 | 8 | Tester onboarding, checklist and feedback |
| BETA-FR6 | 9 (deferred) | Separate later iPhone/TestFlight/App Store phase |

## Epic List

### Epic 1: Build & Tooling — The Foundation
**[Founder-decision tooling epic — deliberately carries no user-facing FRs; do not merge back into Epic 2. Party-review condition, adopted 2026-08-03.]**
The repo and the toolchain foundation everything after it builds on: Turborepo monorepo skeleton with hygiene conventions; git init + private GitHub remote (Free tier); layered secret & PII prevention; vulnerability scanning and supply-chain hardening; devcontainer installing BMAD (core, BMM, TEA, CIS + Infrastructure & DevOps module) so the tooling survives rebuilds (tool secrets host-injected/host-mounted, never in image or repo); CI/CD + release machinery; Alex validation gate with all blocking findings remediated. **(2026-08-08: the build-automation orchestration stories were removed from this epic — descoped from the project.)**
**FRs covered:** none (see FR Coverage Map note) — covers the Additional Requirements block (excluding the descoped build-automation bullets) + NFR-13 release-machinery groundwork
**Conditions adopted (party review 2026-08-03; amended 2026-08-08):** every S-story is ATDD'd against observable behavior — no test-design skip clause is exercised in E1; each S-story spec cites the spine rows it touches so Alex's S5 validation has a checklist. The build-automation stories (former 1.6–1.8) were removed 2026-08-08 — descoped; the design-tokens package (full UX-DR1 token sets), formerly the 1.8 verification payload, is delivered by Epic 2 Story 2.1.

### Epic 2: Foundation — A Trustworthy App That Opens
The app installs, cold-opens in under 2 s with no account wall, renders the dark-first token-based design system, navigates Catalog / ＋Log / Palate, and persists encrypted data on-device with OTA-safe migrations. Quiet Error infrastructure, externalized strings, bundled data artifacts, launch routing, performance budgets wired into CI.
**FRs covered:** FR-1 (cold-open), FR-18 (navigation + launch routing; draft-resume completes in E3)
**NFRs grounded:** NFR-1, 2, 3, 4, 5, 6, 7, 9, 12, 14 (infrastructure); NFR-11 budgets · **UX-DRs:** DR1, DR3, DR5, DR7, DR8; DR2 partial (chrome components)

### Epic 3: Capture — Log a Pour Between Sips
Drew logs a tasting in under 60 seconds, one-handed in a dark bar: type-chip cascade, bundled distillery picker with own-records pinned, adaptive origins, closed flavor lexicon, unset-by-default sliders, verdict-as-save, byte-for-byte draft continuity, honest discard, quiet failure handling.
**FRs covered:** FR-1…FR-12, FR-18 (draft-resume behavior)
**NFRs grounded:** NFR-8, NFR-11 (capture budget) · **UX-DRs:** DR2 (capture components first-used), DR4, DR6, DR9 (distillery picker page-local)
**Note (party review):** chip-group ships with its full 5-mode matrix at first build — "first use" must not shrink it to capture-mode-only, or Epic 4 pays the refactor.

### Epic 4: Recall & Correction — Find It, Fix It
Cole's archive works end-to-end: activity-ordered catalog at 60 fps with 500+ entries, live local search, verdict filter, calm query-state continuity, complete fresh-read entry detail with sparse rendering — and every field editable in place: touched-fields-only persistence, type re-key integrity, no-op-safe saves, interruption-proof dirty state, quiet failure handling on both surfaces.
**FRs covered:** FR-13…FR-28
**NFRs grounded:** NFR-11 (scroll + 15 s correction budgets), NFR-12, NFR-14 · **UX-DRs:** DR9 (entry row page-local), DR4, DR6

### Epic 5: Palate — Proof of What I Love
Pure local derivation with locked thresholds (floor 3 / full 10), five honest data-driven states, evidence inline or one tap away, claim-to-catalog navigation, the one-time milestone suggestion.
**FRs covered:** FR-29…FR-34
**NFRs grounded:** NFR-11 (< 100 ms), NFR-2 (sole permitted prompt) · **UX-DRs:** DR9 (claim row), DR6

### Epic 6: Share — Tips Frida Can Act On
Three locked share targets with byte-identical preview, session-local edits, OS-sheet-only mechanics, honest compose failure, sparse-entry degradation.
**FRs covered:** FR-35…FR-40
**NFRs grounded:** NFR-8, NFR-13 · **UX-DRs:** DR9 (radio-row switch, preview bubble), DR6

### Epic 7: Protection — Never Lose the Record
One-time backup setup with proof round-trip, silent atomic full-snapshot backup after every save, change folder, manual export, validate-before-touch restore with confirmation gate, exhaustive frozen-copy settings page.
**FRs covered:** FR-41…FR-49
**NFRs grounded:** NFR-10, NFR-13, NFR-14 · **UX-DRs:** DR9 (status row), DR6, DR8

**Epic dependencies (one-way):** E1 → E2 (repo + CI govern all later code) · E3 → E4 (entries exist to browse/edit) · E4 → E5, E6 (claims open filtered catalog; share launches from detail) · E2 under all app epics.

---

### Epic 8: Friends Beta — Install, Use and Update on Android

Invited friends can install The Forgetful Drinker from Google Play, keep their records through updates, and provide useful feedback. Delivers the private Android beta end to end: account/app setup, EAS store bundle and signing, candidate-specific release evidence, truthful store/privacy/support materials, restricted tester access, installation/update verification and operating instructions.
**FRs covered:** BETA-FR1, BETA-FR2, BETA-FR3, BETA-FR4, BETA-FR5. **NFRs:** BETA-NFR1–BETA-NFR5.
**Dependencies:** Existing Epics 1–7; independently owned approved feature work (including logged-pour deletion) reconciled into the candidate; founder-controlled account/credential/tester inputs. Epic 8 does not depend on Epic 9.
**Scope:** Google Play Internal testing proposed for up to 100 invited testers; no production/open release, no CI reactivation, no iOS implementation. TEA and Infrastructure/DevOps assessments are part of release readiness.

### Epic 9: iPhone Beta — Test the Same Record on iOS (Deferred)

Later, invited iPhone users can test an iOS build through EAS and TestFlight, with a separately authorized App Store release afterward.
**FRs covered:** BETA-FR6. **NFRs:** The same privacy, data-preservation, release-evidence and credential principles, revalidated for iOS.
**State:** Reserved future epic only. No iOS stories, implementation, credentials, fees or publication are authorized in the current Android phase. Revisit iOS-specific requirements and device/account readiness at kickoff; do not infer cross-device sync.

## Epic 1: Build & Tooling — Stories

### Story 1.1: Repository Initialization & Secret/PII Hygiene Gates

As a project founder,
I want the Git repository initialized locally with a private GitHub remote, `noreply` commit identity, Windows GCM-bridge git authentication, and enforced secret/PII commit gates,
so that the full history stays publishable from commit zero and no secret or personal data can ever reach the remote.

**Requirements grounded:** Additional Requirements — Git repository initialization · GitHub remote (private, GitHub Free) · Secret & PII prevention layers · Tool-secret persistence (GCM bridge channel) · GHAS-gating classification (deferred-with-trigger, 2026-08-04). **Spine rows cited (for Alex's S5 checklist):** Repo security conventions · GitHub remote.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds run **before** DEV — the blocking-behavior tests below exist and fail before the hook is implemented.

**Acceptance Criteria:**

**Given** this devcontainer does not yet have git credential bridging configured, and the Windows 11 host already runs Git Credential Manager (proven by another devcontainer)
**When** git's `credential.helper` is pointed at the host's Windows GCM binary via the documented WSL interop path
**Then** `git ls-remote https://github.com/StirlingGoetz/theforgetfuldrinker` authenticates without prompting and without any token existing as a file or environment variable inside the container
**And** the manual setup steps are recorded verbatim as input to Story 1.3 (which makes the bridge durable across rebuilds)

**Given** an empty project directory in this devcontainer and the GCM bridge working
**When** the repository is initialized
**Then** a git repository exists with an initial commit, `user.email` set to the GitHub `noreply` address (local repo config), and a `.gitignore` covering RN/Expo/pnpm/Node **plus** secret patterns (`*.pem`, `*.key`, `.env*`, `*credentials*`, `*.keystore`) and PII patterns
**And** the private remote `https://github.com/StirlingGoetz/theforgetfuldrinker` is wired and the initial push succeeds through the GCM bridge

**Given** the pre-commit secret+PII scanning hook (gitleaks with PII rules, repo-local via `core.hooksPath` so it applies to every clone and the devcontainer) is installed
**When** a commit is attempted containing a planted test secret (gitleaks test fixture pattern)
**Then** the commit is rejected with a plain-language message naming the finding
**And** no commit object is created

**Given** the same hook is installed
**When** a commit is attempted containing a planted personal email address (non-`noreply`) in any tracked file
**Then** the commit is rejected with a plain-language message naming the finding
**And** no commit object is created

**Given** the hook is installed
**When** a commit is attempted containing only clean files
**Then** the commit succeeds normally

**Given** any number of commits have been made after initialization
**When** the commit metadata and full history are scanned (CI-equivalent gitleaks run + author-email check)
**Then** no personal email appears in any commit's author/committer fields
**And** no secret or PII finding exists anywhere in history

**Given** the GitHub Free private-repo tier
**When** the repo's security configuration is inspected
**Then** GitHub secret scanning + push protection are recorded in the repo docs as GHAS-gated — deferred-with-trigger (activate on repo going public) — with the gitleaks pre-commit + CI layers named as the compensating enforcement meanwhile

**Out of scope:** monorepo skeleton (1.2), devcontainer image + durable bridge config (1.3), CI workflows (1.4).

### Story 1.2: Monorepo Skeleton & Hygiene Gates

As a project founder,
I want the Turborepo monorepo skeleton established with all packages scaffolded and hygiene conventions enforced by gates,
so that every later epic lands app code in a governed, consistent structure from its first commit.

**Requirements grounded:** Additional Requirements — Greenfield repo init (Turborepo, `apps/mobile` Expo SDK 57 + Expo Router only, no `apps/web`, no `convex/`; packages: `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils`; TS 7.0.2 exact; Node 24 Active LTS; pnpm + Corepack pinned; frozen lockfile; Drizzle pinned 0.x-stable exact per the 2026-08-05 planning decision recorded in AC1) · Monorepo hygiene (`workspace:*`-only internal deps, single frozen root lockfile, shared base tsconfigs, single root Biome config, Turborepo pipeline with explicit task deps + caching, public-entry-point imports only, no circular deps CI-gated, consistent scripts/naming) · Pure domain packages (domain/validation import nothing outside themselves — AD-2/AD-6/AD-9). **Spine rows cited (for Alex's S5 checklist):** Stack (Node/TS/pnpm/Turborepo rows) · Monorepo conventions.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the hygiene-gate tests (AC3–AC5) exist and fail before the skeleton is built.

**Acceptance Criteria:**

**Given** the initialized repository from Story 1.1
**When** the skeleton is created
**Then** the workspace contains `apps/mobile` (Expo SDK 57 + Expo Router scaffold) and packages `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils` — and no `apps/web`, no `convex/`
**And** `package.json` pins TypeScript 7.0.2 exactly, declares Node 24 Active LTS (`engines` + `.nvmrc`/`.node-version`), and pins pnpm via Corepack (`packageManager` field)
**And** `package.json` pins Drizzle to the 0.x stable line exactly (`drizzle-orm@0.45.2` + matching stable `drizzle-kit`) — decision already made at planning (2026-08-05, founder-delegated): stable line over 1.0-RC per project principles (exact pins, stability over novelty, no pre-release in the foundation; 1.0 was RC, not GA, at decision time); revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR — the agent records the pin and this rationale in the repo docs, it does not re-decide

**Given** the skeleton exists
**When** `pnpm install --frozen-lockfile` runs in a clean checkout
**Then** installation succeeds against the single root lockfile with zero drift
**And** all internal cross-package dependencies use `workspace:*` protocol only (verified by script)

**Given** the skeleton exists
**When** a circular dependency is planted between two packages (e.g., `domain` → `validation` → `domain`)
**Then** the circular-dependency gate fails and names the cycle
**And** removing the planted cycle returns the gate to green

**Given** the skeleton exists
**When** a deep cross-package import is planted (e.g., `packages/ui-native` importing `packages/domain/src/internal/...` bypassing the public entry point)
**Then** the import-boundary gate fails and names the offending import
**And** imports through public entry points pass

**Given** the skeleton exists
**When** a forbidden import is planted inside `packages/domain` or `packages/validation` (anything outside the package itself)
**Then** the purity gate fails, proving domain/validation remain plain-Node testable with zero external imports
**And** `packages/config-typescript` base tsconfigs are extended by every package and app (no per-package reinvention)
**And** a single root Biome config lints the entire workspace; Turborepo runs `lint`, `typecheck`, `test`, `build` through the pipeline with explicit task dependencies and caching enabled

**Given** the skeleton exists
**When** package scripts and names are inspected
**Then** every package exposes the same script names (`lint`, `typecheck`, `test`, `build` where applicable) and follows the workspace naming convention
**And** `apps/mobile` cold-starts its Expo scaffold and renders its placeholder screen

**Out of scope:** app navigation routes and data layer (Epic 2), devcontainer (1.3), CI workflow files (1.4 — the hygiene gates here are local scripts that 1.4 wires into CI).

### Story 1.3: Devcontainer Toolchain Persistence & Secret Management

As a project founder,
I want the devcontainer to install the complete BMAD toolchain with durable per-project named-volume git authentication (loop manual §4.4a, amended 2026-08-11 — story statement amended 2026-08-12 per AA-3; the GCM bridge is retired as this project's write path) and zero persisted secrets,
so that every agent and developer gets an identical, rebuild-safe environment and no credential can survive in an image or the repo.

**Requirements grounded:** Additional Requirements — BMAD Method toolchain (devcontainer-persistent: core, BMM, TEA, CIS + community infra-devops module) · Tool secrets persist across rebuilds (GCM bridge for git; env-injection/read-only mounts for `gh`/EAS) · Community-module security audit controls (SHA-pin `b867f45`, re-audit on update, scoped write permissions, `_bmad/` backup before upgrade, never `npm install` inside module repo). **Spine rows cited (for Alex's S5 checklist):** Stack (BMAD/devcontainer rows) · Repo security conventions.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the rebuild-persistence and no-secret-sweep tests exist and fail before the devcontainer is authored.

**Acceptance Criteria:**

**Given** the repository from Story 1.2 and the recorded manual GCM-bridge steps from Story 1.1
**When** the `.devcontainer/` configuration is authored and the container is rebuilt from scratch
**Then** BMAD Method (core, BMM, TEA, CIS) and the community infra-devops module **pinned to commit SHA `b867f45`** are installed and functional
**And** the §4.4a per-project credential channel is configured durably in the image/config (amended 2026-08-12 per AA-3 — the GCM bridge helper is removed in-container; git auth uses the `fd-github-creds` volume file-store helper) — `git ls-remote` authenticates after rebuild with no manual step beyond the founder's one-time volume-token placement

**Given** the rebuilt container
**When** the module-install method is inspected
**Then** the infra-devops module is consumed as vendored markdown/Python only (never `npm install` inside the module repo), a `_bmad/` backup was taken before its install step, and the pin SHA + re-audit-on-update rule are recorded in the repo docs
**And** every tool's secret storage is documented in a per-tool table: git → per-project named Docker volume (`fd-github-creds` → `~/.credentials/`) with file-store credential helper, VS Code Windows-GCM bridge helper removed in-container (loop manual §4.4a, amended 2026-08-11 — the GCM bridge serves this project's read path only if it cannot be fully excluded; the host bridge lookup is cross-devcontainer-shared and must not carry this project's write token); `gh` API → `GH_CONFIG_DIR` on the same volume; EAS → `EXPO_TOKEN` env injection — none baked into image or repo

**Given** the rebuilt container with a developer session active (secrets injected via their channels)
**When** a no-secret sweep runs — filesystem scan of the image layers and container filesystem, plus environment-variable and git-config inspection
**Then** no GitHub token, EAS token, or personal email is found persisted anywhere in the image or repo
**And** the sweep script is committed and repeatable (Story 1.4 wires it into CI)

**Given** the rebuilt container
**When** the toolchain install path is inspected
**Then** every installed tool is pinned to an exact recorded version (recorded in the repo docs), installed from an explicit, tested build context — a contract test asserts the assets exist after build — and any change baked into the image requires a documented rebuild before validation (sibling-implementation lesson: incorrect/incomplete build context caused build failures)

**Given** the founder runs an Android emulator via Android Studio on the Windows 11 host (founder-confirmed 2026-08-11; proven pattern on other devcontainer projects)
**When** the adb-over-TCP connectivity is configured — container-side `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037` and host-assisted adb TCP listener setup (manual host steps recorded verbatim like the 1.1 GCM bridge), with `host.docker.internal` rerouted to the host gateway that actually works from this devcontainer if the default proves wrong
**Then** the container can verify attachment to the host emulator (`adb devices` confirms the device line from inside the container) — providing groundwork for Story 1.4's Maestro E2E stubs and Story 1.2's deferred runtime-render proof
**And** the manual host-side steps are recorded verbatim in the repo docs (same durability rule as the 1.1 GCM bridge), and founder host-side assistance is requested during the story since the listener setup happens off-container

**Out of scope:** CI workflows (1.4), Alex validation gate (1.5).

### Story 1.4: CI/CD & Release Machinery

As a project founder,
I want the full CI/CD and release pipeline wired with supply-chain hardening and Free-tier-appropriate controls,
so that every pull request passes through the current implementation-loop quality gate and releases carry provenance without depending on unavailable GHAS features.

**Requirements grounded:** Additional Requirements — CI/CD and release machinery (`ci.yml`, `mobile-preview.yml`, `mobile-e2e.yml` Maestro placeholder, `scheduled-security.yml`, `release.yml` with protected environment + SBOM + provenance; full-SHA action pinning; read-only `GITHUB_TOKEN`; OIDC; Dependabot weekly grouped/security immediate; EAS channels, runtime-version compatibility, manual release gate) · Vulnerability & supply-chain security with **GHAS-gating classification (2026-08-04)**: `dependency-review.yml` and `codeql.yml` deferred-with-trigger (committed but gated off); compensating controls = `pnpm audit` + OSV-Scanner in CI for dependency vulns, Semgrep CE for SAST · Constitution as dependency policy (Biome static gate banning `fetch`, `XMLHttpRequest`, `WebSocket`, network-capable imports in app code) · GitHub Free compensating controls · Tooling cost policy. **Spine rows cited (for Alex's S5 checklist):** Stack (CI rows) · Repo security conventions.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the CI-behavior tests (AC2–AC4) are scripted assertions against workflow runs and fail before the workflows exist.

**Acceptance Criteria:**

**Given** the repo and skeleton from Stories 1.1–1.3
**When** the workflow set is committed
**Then** `ci.yml` (lint, typecheck, test, build, frozen-lockfile check, hygiene gates from 1.2, no-secret sweep from 1.3, Biome network-import ban gate), `mobile-preview.yml`, `mobile-e2e.yml` (Maestro runs one trivial flow against the Expo placeholder screen from day one — cold-open the app, assert the placeholder screen renders — and carries a **tripwire**: a check that fails loudly at Epic 2 start if the flow was never made real; a placeholder that no-ops green forever is forbidden), `scheduled-security.yml`, and `release.yml` (SBOM via Syft, build provenance via cosign, manual release gate — protected environment with required reviewers if the plan tier allows, else the compensating control from AC5) all exist
**And** every GitHub Action is pinned to a full commit SHA, `GITHUB_TOKEN` defaults to read-only, and OIDC is used with no long-lived tokens
**And** Dependabot is configured (weekly grouped, security immediate, no broad auto-merge)

**Given** the workflows exist
**When** a PR is opened that deliberately breaks the frozen lockfile (modified `pnpm-lock.yaml` without install)
**Then** `ci.yml` fails and names the lockfile drift
**And** a trivial clean PR runs all applicable workflows green

**Given** the workflows exist
**When** a PR is opened adding a dependency with a known vulnerability (planted fixture within legal/test means, e.g., an intentionally ancient package version)
**Then** the OSV-Scanner/`pnpm audit` job fails and names the vulnerable package
**And** a PR introducing a `fetch` call in app code fails the Biome network-import ban gate

**Given** the GHAS-gating classification
**When** the workflow set is inspected
**Then** `dependency-review.yml` and `codeql.yml` are committed but gated off with an in-file comment recording "GHAS-gated on GitHub Free private repos — deferred-with-trigger, activate on repo going public; compensated by OSV-Scanner/pnpm audit/Semgrep CE meanwhile"
**And** the Semgrep CE SAST job runs and passes on the clean PR

**Given** the release machinery
**When** `release.yml` is exercised in dry-run/manual-gate mode
**Then** it requires explicit human confirmation before any publish step, produces an SBOM and provenance attestation as artifacts, and publishes nothing without the confirmation — environment protection rules with required reviewers are **verified against the actual plan tier at implementation**; if unavailable on the Free private tier, the compensating control is `workflow_dispatch` with explicit typed confirmation plus the human-controlled `main` branch (same deferred-with-trigger/compensating-control posture as the GHAS-gated features)
**And** EAS release channels and runtime-version compatibility settings are configured and documented

**Out of scope:** Alex validation of all of the above (1.5), actual store submission (post-E7).

### Story 1.5: Security Posture Completion & Alex Validation Gate

As a project founder,
I want the Infrastructure & DevOps lead (Alex) to validate the entire repo, security, and toolchain configuration against the spine's checklist — with every finding remediated,
so that implementation begins only on a foundation that has passed a checklist-driven DevSecOps validation against an external artifact (the community module's checklist) with evidence-forcing — named honestly: structured self-review against an external checklist, not an independent audit.

**Requirements grounded:** Additional Requirements — Git/GitHub configuration validation (DevOps gate; every finding remediated before implementation proceeds; accounts for actual plan tier, documents deferred-with-trigger controls) · GitHub Free compensating controls · Secret & PII prevention · Vulnerability & supply-chain security · Zero-tolerance remediation · Community-module audit controls (Alex verifies the SHA-pin `b867f45`, vendored-only install, and scoped permissions from 1.3). **Spine rows cited:** this story *is* the checklist review — it verifies the spine rows cited by Stories 1.1–1.4 (Repo security conventions · GitHub remote · Stack toolchain/CI rows).

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds before DEV — the observable behavior is the validation report itself: the ATDD scaffold asserts "validation report exists with zero open findings" and fails until Alex's review + remediation completes.

**Acceptance Criteria:**

**Given** Stories 1.1–1.4 are complete (repo, hooks, skeleton, devcontainer, CI/CD all in place)
**When** Alex runs the full infrastructure validation (community module's 16-section checklist, applied to git/GitHub config, hooks, `.gitignore`, CI security posture, secret/PII hygiene, vulnerability scanning, supply-chain hardening, devcontainer secret management, GCM bridge, module pin/vendoring)
**Then** a validation report is written to the infra-artifacts location covering every spine row cited by Stories 1.1–1.4, with each row marked compliant (with evidence) or non-compliant (with finding)
**And** no checklist item is marked compliant without evidence (the module's own evidence-forcing rule)

**Given** the validation report contains findings
**When** remediation executes under the consequence-based finding policy
**Then** each finding is re-validated by Alex and marked closed with evidence
**And** the final report shows **zero open findings**

**Given** the validation pass
**When** the plan-tier boundary is audited
**Then** every control requiring a public repo or paid plan (branch-protection rulesets, required checks, auto-merge, CODEOWNERS enforcement, GHAS features: secret scanning/push protection, dependency review, CodeQL) is documented as deferred-with-trigger with its compensating control named
**And** environment protection rules with required reviewers are verified against the actual plan tier; if gated, the 1.4 compensating control (`workflow_dispatch` typed confirmation + human-controlled `main`) is verified in place
**And** every control that *is* available on GitHub Free private (Dependabot, Actions) is verified active

**Given** validation completes
**When** the gate decision is recorded
**Then** a "DevOps gate: PASSED" entry with the final report reference is recorded in the repo docs and noted in `sprint-status.yaml` (which exists by then — generated by bmad-sprint-planning at Implementation-phase entry)
**And** all Epic 2+ implementation may proceed — the gate is the explicit go/no-go and Epic 1's closing condition

## Epic 2: Foundation — Stories

**Goal:** The app installs, cold-opens in under 2 s with no account wall, renders the dark-first token-based design system, navigates Catalog / ＋Log / Palate, and persists encrypted data on-device with OTA-safe migrations. Quiet Error infrastructure, externalized strings, bundled data artifacts, launch routing, performance budgets wired into CI.

**Coverage note:** UX-DR1 token values are delivered by Story 2.1 in this epic (returned to Epic 2 on 2026-08-08 — formerly the removed Story 1.8's verification payload). FR-1 and FR-18 are carried to completion by Epic 3 (log-flow destination; ＋ draft-resume behavior).

### Story 2.1: Design Tokens & Design-System Chrome Components

As a user,
I want the app's design-token package delivered and the navigation chrome built from the design system on those token sets,
so that every screen inherits calm, consistent, token-based chrome from the first route.

**Requirements grounded:** UX-DR1 (`packages/design-tokens` — framework-neutral tokens: 12 color tokens, dark-first palette with warm near-black base + scarce amber accent; 9-token spacing scale, 8px grid, `space-md`=16px baseline; 9-token type scale, `text-md`=16px baseline) · UX-DR2 (chrome components: global-header — ⚙ sole settings door · bottom-bar — Catalog · ＋Log · Palate, home-level only · drill-in-header — back-only · action-bar — 1–3 actions, calm styling, icon-with-label · section-label) · UX-DR3 (token-only styling; raw dp/pt solely as platform constants; optical adjustments as annotated token math; check the DS hub before creating any component) · UX-DR5 (dark-first identity; amber spent only on commitment moments, never decoration or large fills) · NFR-7 (dark baseline, token-based values only) · NFR-12 groundwork (44×44pt/48×48dp targets, WCAG AA 4.5:1 interactive pairs) · Pure domain packages groundwork (framework-neutral, plain-Node testable packages importable through public entry points).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — token-set completeness/purity tests and RNTL render and mode-matrix tests for all five components exist and fail before the tokens and components are built.

**Acceptance Criteria:**

**Given** the monorepo skeleton from Epic 1
**When** `packages/design-tokens` is authored
**Then** it implements the **full UX-DR1 token sets** — 12 color tokens (dark-first, warm near-black base + scarce amber), 9-token spacing scale (`space-md`=16px), 9-token type scale (`text-md`=16px) — framework-neutral, plain-Node testable, purity-gate clean (no app-code or network-capable imports), importable through its public entry point, with its tests passing in the monorepo pipeline

**Given** the delivered tokens package and the DS hub component specs
**When** the chrome components are implemented in `packages/ui-native`
**Then** global-header, bottom-bar, drill-in-header, action-bar, and section-label exist, each implementing the mode matrix in its DS file, importing tokens only through the `packages/design-tokens` public entry point
**And** a planted raw color/spacing value (non-token, non-platform-constant) fails the token-only styling gate; optical adjustments appear only as annotated token math (`base ± correction`)

**Given** the components exist
**When** they render on the dark baseline
**Then** all interactive pairs meet WCAG AA 4.5:1, tap targets measure ≥ 44×44pt / 48×48dp, and amber appears only on commitment-moment states (selected/active), never as decoration or large fills
**And** the bottom-bar ＋ action carries the SR label "Log a pour" and the global-header ⚙ carries the SR label "Settings" (FR-18 contract strings), asserted in the RNTL render tests
**And** `packages/ui-native` imports no app code and no network-capable modules (purity + Biome network ban green)

**Out of scope:** screen/route wiring (2.4), Quiet Error component (2.2), field components — chip-group, bipolar slider, verdict-selector, text-field (first-used in E3/E4 with full mode matrices), cta-button (first-used with catalog empty states in E4).

### Story 2.2: Quiet Error & Externalized-Copy Infrastructure

As a user,
I want every failure the app can show me to arrive as a plain-language notice with a recovery action, and every word to live outside the code,
so that errors never blank or crash the app and localization stays additive later.

**Requirements grounded:** UX-DR8 (Quiet Error pattern as the only error style — full-page or inline plain-language notice with recovery action; never blank pages, never crashes, never toasts as sole confirmation; canceled OS pickers/sheets never errors) · NFR-9 (seven locked internal codes incl. `ERR_STORE_READ_FAILED`; codes never user-visible; extending the set is a founder-level decision) · NFR-6 (English-only v1; all user-facing strings externalized from the first commit) · UX-DR6 groundwork (voice rules: factual/actionable/blame-free; no "Oops", no exclamation marks, no brand names, no bare OK/Cancel) · AD-11.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the error-vocabulary set test, Quiet Error render tests, and the hardcoded-string gate test exist and fail before implementation.

**Acceptance Criteria:**

**Given** the foundation from Story 2.1
**When** the error vocabulary module is authored
**Then** exactly seven codes are exported (`ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, `ERR_STORE_READ_FAILED`), codes are internal-only and never rendered, and a test asserts the set is exactly seven — adding an eighth fails loudly as a founder-level decision gate
**And** `ERR_SHARE_SEND_FAILED` is asserted absent (it does not exist, per NFR-9)

**Given** the vocabulary module
**When** the Quiet Error component is built in `packages/ui-native`
**Then** full-page and inline variants render a plain-language message plus a recovery action, token-styled per the 2.1 gates, never a toast as sole confirmation
**And** a canceled OS picker/sheet simulation surfaces no error (contract test)

**Given** the strings scaffold
**When** any user-facing copy is added to the app
**Then** it is referenced by key from the single externalized strings module, and a gate fails on a planted hardcoded user-facing string in app code
**And** voice-rule tests on the strings module reject "Oops", exclamation marks, brand names (against a maintained deny-list fixture), and bare OK/Cancel

**Out of scope:** page-specific copy surfaces (each epic externalizes its own copy through this scaffold), the 5.1 settings copy table (E7), share payload templates (E6).

### Story 2.3: Encrypted Local Store & OTA-Safe Schema

As a user,
I want my record kept in an encrypted on-device database whose upgrades never break my data,
so that my catalog stays private and survives every app update, including OTA.

**Requirements grounded:** NFR-5 (Expo SQLite + SQLCipher + Drizzle ORM; database key in Expo SecureStore only — losing the key loses the catalog) · NFR-14 (Drizzle migrations must survive OTA delivery) · Encrypted local store (SQLCipher via expo-sqlite `useSQLCipher` config plugin + `PRAGMA key`; key generated at first launch, stored in SecureStore, never exported/logged/backed up; requires EAS development build — Expo Go cannot run this app) · Database schema — **this story creates `draft` (singleton row id=1, JSON, debounced ≤500 ms writes) and `meta` (key-value) only; `entries` is created by Epic 3 when the first write needs it** (create-tables-when-needed principle) · Performance engineering rules (one long-lived DB connection — AD-14) · **Drizzle pin: exact `drizzle-orm@0.45.2` + matching stable `drizzle-kit`, decided at planning 2026-08-05 — the agent records the pin and rationale, it does not re-decide** · NFR-3 (offline-always; no network layer — AD-1).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — encryption-at-rest proof, key-lifecycle, and OTA-migration survival tests exist and fail before the store is wired.

**Acceptance Criteria:**

**Given** the monorepo skeleton and the recorded Drizzle decision
**When** the store layer is implemented in `apps/mobile`
**Then** SQLCipher is wired via the config plugin + `PRAGMA key`, `drizzle-orm@0.45.2` exact + matching stable `drizzle-kit` are pinned, and the database key is generated at first launch and stored only in Expo SecureStore — a sweep test proves the key is never logged, exported, or written to any backup path
**And** the EAS-development-build requirement (Expo Go cannot run this app) is documented in the repo docs

**Given** the store exists
**When** the initial migration runs
**Then** `draft` (singleton id=1, JSON payload, `updated_at` ISO 8601 UTC per the spine ER, debounced ≤500 ms write helper) and `meta` (key-value) tables exist, and one long-lived connection serves all access (no per-query open/close)
**And** store-initialization failure raises `ERR_STORE_READ_FAILED` through the 2.2 Quiet Error path — never a crash, never a blank screen

**Given** a populated store
**When** an OTA-update scenario is simulated (migration chain re-applied/forward-only after an update delivery)
**Then** all data survives intact, and a failed/rolled-back migration leaves the prior state readable
**And** without the SecureStore key the database is unreadable and the app fails closed with a Quiet Error, not a crash

**Out of scope:** `entries` table and domain schemas (E3), backup engine (E7), any UI.

### Story 2.4: App Shell — Navigation, Launch Routing & Cold-Open

As a user,
I want the app to open instantly into the right place with calm, predictable navigation,
so that logging is always one tap away and I never fight the chrome to get there.

**Requirements grounded:** FR-1 (instant cold-open — no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere) · FR-18 (bottom bar on home-level pages only — Catalog · ＋Log · Palate; center ＋ opens the log flow; tapping the active tab scrolls that tab's page to top; ⚙ header is the sole navigation-chrome door to Settings plus two mandated contextual deep links; bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts — entry-ID in, re-read from store; launch routing: first-ever open → log flow · persisted Draft → resume · otherwise → catalog populated/empty state) · Navigation contracts (Expo Router routes seeded — `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]`, `settings` — AD-13) · UX-DR7 (navigation chrome per IA; calm chrome, `space-zero` hairline; no badges, feeds, or nudges) · NFR-2, NFR-3, NFR-4 · Story 1.4 tripwire obligation (Maestro flow made real against the live shell).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — navigation-structure, launch-routing, and airplane-mode cold-start tests exist and fail before the shell is wired.

**Acceptance Criteria:**

**Given** the chrome components (2.1), Quiet Error infrastructure (2.2), and store (2.3)
**When** the app shell is wired
**Then** the routes `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]`, `settings` exist; the bottom bar is visible on home-level pages only; drill-in pages hide it and show the back-only drill-in header; and ⚙ in the global header is the sole settings door
**And** tapping the already-active bottom-bar tab scrolls that tab's page to top (covered by a navigation-structure test)
**And** the single-doorway drill-in contract is demonstrated: `entry/[id]` receives an entry ID only and re-reads from the store (placeholder detail body until E4)

**Given** the shell exists
**When** launch routing executes
**Then** a first-ever open routes to `log/new` (placeholder flow body until E3), an open with a persisted draft row takes the resume path, and any other open lands on the catalog state — with no splash, no account wall, and no spinner anywhere
**And** an airplane-mode cold start reaches interactive with every route functional at zero connectivity

**Given** the real shell
**When** the Maestro trivial flow from Story 1.4 is updated
**Then** it drives the live shell (open app → bottom bar visible → navigate between tabs), the placeholder no-op is removed, and the flow runs green in `mobile-e2e.yml`

**Out of scope:** catalog content and states (E4), log-flow fields (E3), settings page content (E7 — the settings route renders a placeholder on the Quiet Error infrastructure), palate content (E5), performance measurement harness (2.6).

### Story 2.5: Bundled Data Artifacts

As a user,
I want distillery, origin, and flavor options available instantly with no connection,
so that logging works fully offline from the very first launch.

**Requirements grounded:** Bundled data artifacts (versioned `distilleries.json`, `flavor-lexicon.json` — starter-10 + 7 families, `origin-options.json` in `apps/mobile/src/assets/data`; closed taxonomy; retired values preserved and rendered verbatim-as-text, ignored by derivation — AD-7, PRD OQ-9 ratified default; artifact contents compiled from open sources — OQ-5) · NFR-3 (offline-always; distillery list bundled) · FR-3/FR-5/FR-6 groundwork (the data these consume; UI lands in E3) · Consistency conventions (Zod at every system boundary).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — artifact schema-validation, taxonomy-structure, and retirement-contract tests exist and fail before the artifacts are compiled.

**Acceptance Criteria:**

**Given** the validation package and the store's `meta` table
**When** the three artifacts are compiled from open sources
**Then** `distilleries.json` (type-tagged), `flavor-lexicon.json` (contents locked per PRD §3 "Flavor Tag": starter-10 Smoke · Vanilla · Caramel · Honey · Citrus · Apple & Pear · Tropical Fruit · Dried Fruit · Spice · Oak, plus the 7 families Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain — frozen; schema test asserts the locked sets), and `origin-options.json` (keyed to Spirit Type per the Glossary taxonomy, including the pre-selected country mapping for Irish/Japanese/Canadian types) exist in `apps/mobile/src/assets/data`, each carrying a version field and validated at load by Zod schemas in `packages/validation`
**And** a malformed artifact fails closed through the Quiet Error path — never a crash

**Given** the artifacts exist
**When** the versioning and retirement contract is exercised
**Then** taxonomy versions are recorded in the `meta` table, a retired-value fixture renders verbatim-as-text and is ignored by derivation (contract test), and adding a value without a version bump fails a CI check
**And** artifact load performs zero network access (Biome network ban + test) and all imports go through public entry points

**Out of scope:** picker/chip UI consuming these artifacts (E3), palate derivation (E5).

### Story 2.6: Performance Budgets & E2E Harness

As the project founder,
I want the performance budgets enforced by automated measurement from the foundation onward,
so that regressions surface in CI rather than in the user's hand.

**Requirements grounded:** NFR-11 (cold start to interactive < 2 s on mid-range Android; budgets are requirements, not hopes) · NFR-12 groundwork · Performance engineering rules (AD-14 — virtualized list, batched reads, no per-row store/file access in render paths: harness groundwork) · Test stack (jest-expo + React Native Testing Library per SDK 57; Maestro for mobile E2E; `packages/test-utils` shared) · Story 1.4 Maestro tripwire retirement (the flow was made real in 2.4; this story retires the tripwire) · Tooling cost policy.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the budget-gate and harness tests exist and fail before the harness is built.

**Acceptance Criteria:**

**Given** the app shell from Story 2.4
**When** the cold-start measurement is wired into CI
**Then** cold-start-to-interactive is measured on a mid-range Android target (detached/EAS build or Maestro-driven harness), the < 2 s budget gate fails the build on regression, and the baseline is recorded in the repo docs

**Given** the harness groundwork
**When** `packages/test-utils` is filled
**Then** it provides RNTL render helpers with token/theme providers (rendering with accessibility-role/label assertions enabled and honoring OS font-scaling to 130% — NFR-12 groundwork), fixture builders (including a 500+-entry catalog fixture generator, plain-Node), and a store test harness — all consumed by at least one existing test suite
**And** the scroll/derivation perf scaffold (frame-timing and assertion hooks) exists, ready for E4's 60 fps @ 500+ entries and E5's < 100 ms budget gates

**Given** the real Maestro flow from 2.4
**When** `mobile-e2e.yml` is inspected
**Then** the flow runs green in CI and the 1.4 tripwire check is retired with a recorded note (the flow is real; the tripwire's purpose is served)

**Out of scope:** the 60 fps and < 100 ms budget gates themselves (wired when E4/E5 surfaces exist), store-release performance work.

## Epic 3: Capture — Stories

**Goal:** Drew logs a tasting in under 60 seconds, one-handed in a dark bar: type-chip cascade, bundled distillery picker with own-records pinned, adaptive origins, closed flavor lexicon, unset-by-default sliders, verdict-as-save, byte-for-byte draft continuity, honest discard, quiet failure handling.

**Coverage note:** completes FR-1 (the log flow is the first-open destination) and FR-18 (＋ resumes the persisted Draft). Party-review note binding this epic: chip-group ships with its full 5-mode matrix at first build — first use must not shrink it to capture-mode-only.

### Story 3.1: Log Flow Shell, Type Cascade & Entries Table

As Drew,
I want to pick the spirit type the instant the log flow opens, with everything downstream reacting immediately,
so that capture starts in under a second and the form never makes me wait.

**Requirements grounded:** FR-2 (type chip selection instantly pre-filters the distillery picker, loads the origin option set, enables the origin row; origin row dimmed/untappable until a type is chosen; re-tap deselects and visibly resets dependent inputs) · FR-1 completion (the log flow is the first-open destination — route exists from 2.4, this story makes it real) · UX-DR2 chip-group first use — **full 5-mode matrix ships now** (single/adaptive-single/multi/read/edit) · Database schema — **`entries` table created here** (first write need): id UUID, type, distillery?, expression?, name_override?, origin?, flavor_tags JSON, three slider reals NULL=unset, verdict required, notes?, price_paid?, logged_at immutable, activity_at ordering-only (AD-3/AD-12) · NFR-11 capture-budget groundwork · UX-DR9 (distillery picker stays page-local — 3.2).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — cascade behavior, chip-group mode-matrix, and entries-schema tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the app shell from Epic 2
**When** `log/new` is implemented
**Then** it renders the capture scaffold with the type chip-group (capture mode) from `packages/ui-native`, and the chip-group's full 5-mode matrix (single/adaptive-single/multi/read/edit) is implemented and covered by tests — not capture-mode-only
**And** the flow opens instantly from ＋ and from first-ever-open launch routing, with no spinner, fully functional at zero connectivity

**Given** the log flow is open
**When** a type chip is selected
**Then** the origin option set loads from `origin-options.json` and the origin row enables instantly; before any selection the origin row is dimmed/untappable; re-tapping the selected chip deselects it and visibly resets every dependent input with a screen-reader announcement of the reset, and a gate test proves stale type/origin combinations are unreachable
**And** the `entries` table migration is created with the exact column contract (logged_at immutable, activity_at ordering-only, sliders NULL=unset, verdict required) and is OTA-safe per the 2.3 machinery

**Out of scope:** distillery picker, expression, origin, flavor, slider fields (3.2–3.6), derived naming (3.7), draft persistence (3.8), save and write-failure (3.9).

### Story 3.2: Distillery Picker from Bundled Data

As Drew,
I want to pick the distillery from an offline list that already knows my own records,
so that identity capture takes two taps and never needs a connection.

**Requirements grounded:** FR-3 (optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; "Other" opens inline free text ≤80 chars; works at zero connectivity) · UX-DR9 (distillery picker built page-local until second use) · NFR-3 · Consistency conventions (distillery free-text cap ≤80).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — filtering, pinning, and Other-path tests exist and fail before the picker is built.

**Acceptance Criteria:**

**Given** the type cascade from 3.1 and the bundled artifacts from 2.5
**When** the distillery picker is used after a type selection
**Then** it lists the bundled distilleries filtered to the selected type, pins distilleries already present in the user's own `entries` on top, type-to-filter narrows the list live, and selecting a distillery fills the field and dismisses the picker in one tap — all at zero connectivity
**And** choosing "Other" opens an inline free-text input capped at 80 chars, and a type re-key visibly resets the picker selection

**Given** the picker
**When** it is inspected against the extraction rule
**Then** it is implemented page-local in the log flow (UX-DR9), not promoted to `packages/ui-native` (no second use exists yet)

**Out of scope:** expression autocomplete (3.3), origin (3.4), save (3.9).

### Story 3.3: Expression Capture with Own-Catalog Autocomplete

As Drew,
I want expression suggestions drawn from my own catalog as I type,
so that repeat bottlings take a fraction of the effort.

**Requirements grounded:** FR-4 (optional free text ≤80 chars; autocomplete row of the user's own expressions above the keyboard, hidden when the catalog is empty; Return/dismiss keeps entered text) · NFR-3 (local only) · Consistency conventions (expression cap ≤80).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — autocomplete-source, empty-catalog, and keyboard-behavior tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow with the type cascade
**When** the expression field receives input
**Then** an autocomplete row above the keyboard suggests expressions from the user's own `entries` only (local query, instant, no network), and the row is hidden entirely when the catalog is empty
**And** Return or keyboard dismiss keeps the entered text, and the field caps at 80 chars

**Out of scope:** origin (3.4), flavor tags (3.5), save (3.9).

### Story 3.4: Adaptive Origin Selection

As Drew,
I want origin choices that match the spirit type, pre-selected where the taxonomy makes it obvious,
so that origin capture is one tap or none.

**Requirements grounded:** FR-5 (option set keyed to Spirit Type per Glossary taxonomy from `origin-options.json`; pre-selected country for Irish/Japanese/Canadian types; re-tap deselects) · FR-24 parity (re-key behavior consistent with edit-mode re-key: cleared visibly with SR announcement) · NFR-12 · UX-DR4 (SR announcements for dependent-field re-keys).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — keying, pre-selection, and deselect tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a selected type
**When** the origin row is enabled
**Then** its option set is keyed to the type from `origin-options.json`, the pre-selected country is applied for Irish/Japanese/Canadian types, and re-tapping a selected origin deselects it
**And** changing the type re-keys the option set and clears a now-invalid origin visibly, with the screen-reader announcement "Origin options changed. Previous origin cleared." (frozen copy — verbatim, founder-level change control)

**Out of scope:** flavor tags (3.5), sliders (3.6), edit-mode origin behavior (E4 — the re-key contract is shared).

### Story 3.5: Closed-Lexicon Flavor Tagging

As Drew,
I want flavor tags from a fixed lexicon that expands only when I ask,
so that my record stays consistent enough to derive a palate from later.

**Requirements grounded:** FR-6 (multi-select from locked `flavor-lexicon.json`; starter-10 chips by default with "(+ more)" revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags) · UX-DR5 (amber on selected chips — commitment moment) · NFR-12 (✓ ensures color is never the sole signal).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — lexicon-source, expansion, and no-free-text gate tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow
**When** the flavor section renders
**Then** it shows the starter-10 chips from `flavor-lexicon.json`, "(+ more)" reveals the 7 families inline without navigation, selection is unlimited, and selected chips show the filled state + ✓ glyph (amber accent — never color alone)
**And** no free-text tag path exists (gate test: tag values can only come from the lexicon artifact)

**Out of scope:** sliders (3.6), palate derivation over tags (E5).

### Story 3.6: Unset-by-Default Intensity Sliders

As Drew,
I want the three intensity axes to stay honestly empty until I touch them,
so that my record never claims a neutrality I never expressed.

**Requirements grounded:** FR-7 (three bipolar axes — Sweet↔Dry · Light↔Full · Smooth↔Punchy — start hollow/dim; any touch sets a value; unset persisted as unset, never serialized as neutral midpoint) · UX-DR2 bipolar slider first use — **full 3-mode matrix ships now** (capture/read/edit) · NFR-12 · UX-DR4 (hollow↔solid sliders — color never the sole signal; SR announces plain-language position).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — unset-default, touch-sets-value, and NULL-persistence tests exist and fail before the slider is built.

**Acceptance Criteria:**

**Given** the log flow
**When** the slider section renders
**Then** all three axes start hollow/dim (unset), any touch sets a value, and the bipolar-slider component in `packages/ui-native` ships its full capture/read/edit mode matrix with tests
**And** an untouched axis persists as NULL in `entries` — a test proves unset is never serialized as a neutral midpoint — and the screen reader announces positions in plain language

**Out of scope:** read-mode rendering on Entry Detail (E4 — the component's read mode ships here, its page usage lands there).

### Story 3.7: Derived Entry Naming

As Drew,
I want my entries named sensibly even when I skip every identity field,
so that my catalog is never littered with blanks or "Unknown".

**Requirements grounded:** FR-11 (Name = `{Distillery/brand} {Expression}`, fallback `Untitled {Type}` — never "Unknown", never blank; skipping identity entirely still saves a valid entry) · Pure domain packages (entry naming lives in `packages/domain`, plain-Node testable, imports nothing outside itself — AD-2/AD-6) · Consistency conventions (display wraps, never truncates).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the naming-function unit tests (all branches) exist and fail before the function is written.

**Acceptance Criteria:**

**Given** the domain package
**When** the naming function is implemented
**Then** it derives `{Distillery/brand} {Expression}` with correct partial-data behavior (either part absent → graceful single-part name) and falls back to `Untitled {Type}` when both are absent — property-tested to never return "Unknown", never return blank
**And** an entry with type and verdict only is provably valid and saveable (schema-level test against the 3.1 table)

**Out of scope:** the save path that consumes this (3.9), edit-mode rename/`name_override` (E4).

### Story 3.8: Draft Continuity & Discard

As Drew,
I want my half-finished pour to survive anything my phone does to it,
so that an interruption never costs me a tasting note.

**Requirements grounded:** FR-9 (in-progress Draft persisted on every interaction; OS kill + relaunch restores byte-for-byte silently; interrupted save preserves the entire Draft) · FR-10 (✕ or back gesture: empty Draft exits immediately; dirty Draft confirms "Discard this entry?" [Keep] [Discard]) · FR-18 completion (center ＋ opens the log flow resuming the persisted Draft if one exists) · Database schema (draft singleton, debounced ≤500 ms writes — from 2.3) · Save orchestration groundwork (draft cleared only on successful save — AD-4; the clear executes in 3.9's transaction).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — kill/restore, debounce, and discard-confirmation tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the log flow with all capture fields (3.1–3.6)
**When** any interaction occurs
**Then** the in-progress form state persists to the `draft` row debounced at ≤500 ms, and an OS kill + relaunch restores the Draft byte-for-byte with no message or fanfare
**And** ＋ from the bottom bar opens the log flow with the persisted Draft restored (FR-18 complete), and an interrupted save preserves the entire Draft

**Given** the log flow
**When** ✕ or the back gesture is used
**Then** an empty Draft exits immediately with no prompt, and a dirty Draft shows the single quiet confirmation "Discard this entry?" with [Keep] [Discard] (frozen copy — verbatim, founder-level change control) — Discard clears the draft row, Keep returns to the intact form
**And** the draft row is cleared only by a successful save (3.9) or an explicit Discard — never by navigation alone

**Out of scope:** the save transaction itself (3.9).

### Story 3.9: Verdict-as-Save & Write-Failure Handling

As Drew,
I want tapping my verdict to be the whole act of saving,
so that logging a pour ends the moment I've judged it.

**Requirements grounded:** FR-8 (verdict tap performs: haptic tick → local write → ✓ Saved morph → navigation to catalog with the new entry at top; no separate Save button, confirmation, or summary; SR labels "Save entry as Liked" etc.; morph respects prefers-reduced-motion; < 60 s end-to-end achievable) · FR-12 (write failure raises `ERR_ENTRY_WRITE_FAILED` as Quiet Error "Couldn't save — free up space and tap again."; entry held in memory; verdict tap retries; discard stays available; the only error this page can raise) · Save orchestration semantics (verdict tap IS the capture save; successful capture save atomically clears the draft row — AD-4) · UX-DR2 verdict-selector first use — **full 4-mode matrix ships now** (capture/filter/display/edit) · NFR-11 (capture budget) · NFR-8 (locked verdict vocabulary/icons) · UX-DR4 (prefers-reduced-motion respected — save morph degrades to instant swap; SR word-form verdict labels).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — save-transaction, draft-clear atomicity, reduced-motion, and failure-retry tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the complete log flow with naming (3.7) and draft continuity (3.8)
**When** a verdict is tapped
**Then** the sequence haptic tick → local write (entry persisted — identity columns only; the display name is derived at read, never stored, per AD §4.3 / 3.7 — `logged_at` set once, `activity_at` set) → ✓ Saved morph on the tapped verdict button → navigation to the catalog with the new entry at top executes as one gesture, with no Save button, confirmation, or summary anywhere in the flow
**And** the draft row is cleared atomically in the same transaction as the entry write, the verdict-selector component ships its full capture/filter/display/edit mode matrix with tests, SR labels read "Save entry as Liked" etc., and the morph degrades to an instant swap under prefers-reduced-motion

**Given** a verdict tap
**When** the local write fails
**Then** `ERR_ENTRY_WRITE_FAILED` surfaces as an inline Quiet Error notice on the verdict bar: "Couldn't save — free up space and tap again." (frozen copy — verbatim, founder-level change control), the entry is held in memory, the verdict tap retries, discard stays available, and no other error can be raised on this page
**And** the end-to-end capture path (open → type → verdict) is measured under the < 60 s budget with the result recorded

**Out of scope:** catalog rendering of the new entry beyond arrival-at-top (E4 owns the catalog), edit-mode verdict changes (E4).

## Epic 4: Recall & Correction — Stories

**Goal:** Cole's archive works end-to-end: activity-ordered catalog at 60 fps with 500+ entries, live local search, verdict filter, calm query-state continuity, complete fresh-read entry detail with sparse rendering — and every field editable in place: touched-fields-only persistence, type re-key integrity, no-op-safe saves, interruption-proof dirty state, quiet failure handling on both surfaces.

### Story 4.1: Activity-Ordered Catalog Listing

As Cole,
I want my catalog ordered by what I touched most recently, rendered fast no matter how large it grows,
so that my latest pour is always at the top and scrolling never stutters.

**Requirements grounded:** FR-13 (most-recent-activity-first — create or edit save bumps to top; row anatomy: name, meta `{Type} · {Origin} · {Date}`, verdict icon; displayed date is the original Logged Timestamp; row is one tappable unit to Entry Detail; ties break by Logged Timestamp; 60 fps at 500+ entries, virtualized list) · Timestamps/ordering (ordering `activity_at` desc → `logged_at` desc → `id` asc — AD-12) · Performance engineering rules (virtualized list — FlashList/FlatList, never plain map; batched repository reads; no per-row store access in render paths — AD-14) · NFR-11 (catalog scroll budget — gate wired via the 2.6 harness) · UX-DR9 (composite entry row built page-local until second use).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — ordering, tie-break, row-anatomy, and 60 fps budget tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** entries created by Epic 3
**When** the catalog renders
**Then** entries list most-recent-activity-first (create or edit save bumps to top), ties break `logged_at` desc then `id` asc, each row shows name, meta `{Type} · {Origin} · {Date}` with the original Logged Timestamp as the displayed date, and a verdict icon — and the whole row is one tappable unit to Entry Detail, with no long-press or swipe actions existing on the row
**And** each row's verdict is announced to screen readers as a word from the locked vocabulary in row context (e.g. "Ardbeg Wee Beastie, loved, Scotch, Islay, 30 July") — never as an icon alone (NFR-12)
**And** the list is virtualized (never a plain map), reads are batched with no per-row store access in render, and the composite entry row is page-local (UX-DR9)

**Given** the 500+-entry fixture from 2.6
**When** the scroll performance test runs in the harness
**Then** scrolling holds the 60 fps budget and the CI gate fails on regression

**Founder scheduling amendment (2026-09-13):** Story 4.1 may merge/complete after its other checks pass, with performance qualification tracked as open pre-release blocker **RQ-4.1** in `docs/catalog-performance-release-requirement.json`. The performance target and honest failing evidence remain unchanged; development integrity is distinct from qualification, and release remains blocked. This does not resequence subsequent epics or waive their acceptance requirements.

**Out of scope:** search (4.2), verdict filter (4.3), empty/error states (4.4), Entry Detail body (4.5).

### Story 4.2: Live Local Search

As Cole,
I want to filter my catalog as I type, across everything I might remember about a pour,
so that any half-memory finds its entry in keystrokes.

**Requirements grounded:** FR-14 (live-filter by typing — "Search name, origin, flavor…"; scope: name, type, origin, flavor tags, expression, notes; in-memory local query, instant, no submit/spinner; input capped at 120 chars; malformed queries degrade to no-results; AND-combines with verdict filter; ✕ clear button visible only when text present) · Search contract (live local substring match across `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag labels, and `notes`; case- and diacritic-insensitive — NFD, marks stripped both sides; `LIKE` wildcards escaped; input capped at 120 chars — AD-13, load-bearing) · NFR-3.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — scope, diacritic, wildcard-escape, and cap tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the catalog from 4.1
**When** text is typed into search
**Then** the list live-filters with no submit and no spinner across name, type, origin, flavor-tag labels, expression, and notes; matching is case- and diacritic-insensitive (NFD, marks stripped on both sides); `LIKE` wildcards in the input are escaped (a literal `%` or `_` searches as text); input is capped at 120 chars; and the field carries the placeholder "Search name, origin, flavor…"
**And** a malformed query degrades to the no-results state (never an error, never a crash), and the ✕ clear button is visible only when text is present — tapping it empties the field, restores the filter-only list, and dismisses the keyboard

**Out of scope:** verdict filter combination (4.3), query-state persistence across navigation (4.4).

### Story 4.3: Verdict Filter

As Cole,
I want to narrow my catalog to a single verdict with one tap — and back to everything with the same tap,
so that my Disliked bottles are exactly as retrievable as my Loved ones.

**Requirements grounded:** FR-15 (pinned chip row "All" default + 👎 😐 👍 ⭐; single-select, instant apply, re-tap returns to "All"; icons with SR labels; Disliked exactly as retrievable as Loved) · NFR-8 (locked verdict vocabulary/icons — identical across capture, filter, display, edit) · verdict-selector filter mode (matrix shipped in 3.9 — first page usage here) · FR-14 (AND-combines with search).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — filter-application, re-tap-reset, and AND-combination tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the catalog with search (4.2)
**When** a verdict chip is tapped
**Then** the list filters instantly to that verdict (single-select), re-tapping the active chip returns to "All", and "All" is the default on every fresh open
**And** the filter AND-combines with any active search text, every chip is icon-only visually with an SR label in the format "Filter: Disliked" etc., and Disliked entries are retrievable through exactly the same path as Loved (parity test)

**Out of scope:** filter-state persistence across drill-ins (4.4).

### Story 4.4: Query-State Continuity & Catalog States

As Cole,
I want my search, filter, and scroll position waiting for me when I come back from an entry — and honest, calm states when there's nothing to show,
so that browsing never loses my place and never pretends to load.

**Requirements grounded:** FR-16 (search text, active filter, and scroll position preserved across drill-in round trips and restored on Back; not persisted across app relaunch — fresh launch = calm default) · FR-17 (four non-populated states with contractual copy: no results + [Clear search & filters] · empty catalog "Nothing here yet" + [Log a pour] + quiet restore deep link to Settings · read error "Couldn't load your record." + [Try again]; no loading state, no pull-to-refresh) · NFR-9 (`ERR_STORE_READ_FAILED`) · UX-DR8 · cta-button first use (empty-state + page-action variants).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — round-trip restoration, relaunch-reset, and the four-state contract tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an active search text, verdict filter, and scroll position
**When** the user drills into an entry and returns
**Then** search text, active filter, and scroll position are restored exactly; an app relaunch starts from the calm default (nothing persisted)
**And** the no-results state shows "No matches — try a different search or clear the filter." (frozen) + [Clear search & filters] (one tap = full recovery) with the ＋ log action still present; the empty-catalog state shows "Nothing here yet" (frozen) / "Log your first pour — it takes less than a minute." (frozen) / [Log a pour] (cta-button) / the quiet link "Restoring from a backup? Open Settings →" (frozen) deep-linking to the Settings restore surface (E7), with the ＋ log action still present; and a store read failure raises `ERR_STORE_READ_FAILED` (internal code, never rendered) as "Couldn't load your record." (frozen) + [Try again] with the log action still available — with no loading state and no pull-to-refresh anywhere

**Out of scope:** Entry Detail (4.5–4.6), edit (4.7–4.8).

### Story 4.5: Entry Detail — Complete Fresh Read View

As Cole,
I want every detail of an entry, freshly read, with absent fields simply absent,
so that what I see is always the current truth and never empty furniture.

**Requirements grounded:** FR-19 (all entry fields displayed, loaded fresh from the local store on every open; verdict icon + word, name, type, origin, logged date, flavor tags, slider values, notes, price paid; identity name never truncates — scales text-3xl → text-2xl; OS font scaling to 130%; slider read mode shows track + dot with endpoint labels, no numeric value; SR announces plain-language position; no network wait, no spinner) · FR-20 (sparse-entry rendering — sections render conditionally; absent data = absent section; no empty furniture, no "Add notes!" CTAs; each slider row renders only if it has a value) · Navigation contracts (single-doorway: entry-ID in, re-read from store — AD-13) · NFR-8, NFR-12 · UX-DR4 (one scroll container per page; OS font scaling to 130%; SR announcements).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — fresh-read, sparse-rendering, and scaling tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an entry in the catalog
**When** Entry Detail opens
**Then** it receives the entry ID only, re-reads from the store on every open, and displays verdict (icon + word), name, type, origin, logged date in the locked format "Logged 30 Jul 2026", flavor tags, slider values, notes, and price paid — with no spinner and no network wait
**And** sections with no data do not render (no empty furniture, no CTAs), each slider row renders only when it has a value (read mode: track + dot, endpoint labels, no numeric value, SR announces plain-language position — "Intensity: closer to Dry" — never percentages, never "adjustable"), the identity name scales text-3xl → text-2xl and never truncates, and the page honors OS font scaling to 130% with one scroll container
**And** sections carry the contractual labels "What I tasted" · "How intense" · "My notes" · "Details" (frozen), and price renders under the label "Price paid" with the currency symbol as entered and no formatting opinions

**Out of scope:** detail actions (4.6), edit (4.7–4.8).

### Story 4.6: Detail Actions & Entry-Missing Handling

As Cole,
I want exactly the actions I need on an entry — and a calm answer when an entry isn't there,
so that the page never surprises me and never dead-ends me.

**Requirements grounded:** FR-21 (Back with context preserved per FR-16; Edit → 4.4 with entry loaded; Share → 4.6 with entry-ID handoff; long-press notes → OS-native copy; chips/sliders non-interactive read mode; re-read + re-render on return from Edit; no delete, no inline editing, no related-entries rail, no external deep links, no other long-press menus) · FR-22 (missing/corrupt entry raises `ERR_ENTRY_NOT_FOUND` as full-page Quiet Error "This entry can't be found." + Back; never a blank page, never a crash) · UX-DR7 (contextual action bar) · UX-DR8.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — action-inventory, handoff, and missing-entry tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an open Entry Detail
**When** the action bar is inspected and used
**Then** it offers exactly Back (query state preserved per FR-16), Edit (entry loaded), and Share (entry-ID handoff to the share flow — destination placeholder until E6) — the action bar shows exactly "Share" and "Edit" (frozen labels, calm styling, equal width) — long-press on notes invokes the OS-native copy, chips/sliders are non-interactive read mode (no press state, no drag handler), and returning from Edit re-reads and re-renders
**And** no delete, inline editing, related-entries rail, external deep links, or other long-press menus exist (negative-inventory test)

**Given** an entry ID that is missing or corrupt
**When** Entry Detail opens
**Then** `ERR_ENTRY_NOT_FOUND` renders as the full-page Quiet Error "This entry can't be found." (frozen) + Back — never a blank page, never a crash

**Out of scope:** the share flow itself (E6), edit page (4.7–4.8).

### Story 4.7: Edit Entry — Full Editability & Type Re-Key

As Cole,
I want every field of an entry correctable in place, with the form adapting honestly when I change the type,
so that fixing my record is never a chore and never silently corrupts dependent data.

**Requirements grounded:** FR-23 (every entry field editable, pre-filled; page receives entry ID only and loads fresh; editable: verdict, name — plain text, no distillery picker, type, origin, flavor tags, sliders, notes — multiline, no placeholder, price paid — free-form currency, empty valid; Logged date read-only; name placeholder type-aware `Untitled {Type}` until touched; clearing to empty valid everywhere; all sections always present — the sparse rule inverts) · FR-24 (changing Spirit Type re-keys the origin option set; invalid origin cleared visibly with SR announcement "Origin options changed. Previous origin cleared."; previously unset sliders stay hollow until touched) · Field components in edit mode (chip-group/bipolar slider/verdict-selector edit modes shipped in E3) · NFR-12 (announced re-keys).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — pre-fill, inverted-sparse, and re-key tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an existing entry
**When** Edit opens
**Then** it receives the entry ID only, loads fresh from the store, and presents every field pre-filled and editable — verdict (4 equal options, current pre-selected), name (plain text, type-aware `Untitled {Type}` placeholder until touched), type, origin, flavor tags (closed lexicon), sliders, notes (multiline, line breaks preserved, no placeholder), price paid (free-form currency, empty valid) — with Logged date read-only and never editable (SR: "Logged 30 July 2026, not editable") and all sections always present (the sparse rule inverted)
**And** clearing any field to empty is valid (the 1.1 `Untitled {Type}` fallback applies on save)

**And** every string shown on Entry Detail (labels, verdict words, date format) is byte-identical on this page, and no helper text exists anywhere on the page (2.2↔2.3 parity, frozen)

**Given** the edit form
**When** the Spirit Type is changed
**Then** the origin option set re-keys, a now-invalid origin is cleared visibly — the selection lifts in view, never silently — with the frozen SR announcement "Origin options changed. Previous origin cleared.", and previously unset sliders stay hollow until touched

**Out of scope:** save/cancel/failure semantics (4.8).

### Story 4.8: Edit Save/Cancel Semantics, Failure & Interruption Safety

As Cole,
I want saving a correction to be instant and honest — and nothing I typed ever lost to a rotation, keyboard, or phone call,
so that I trust the edit page with my record.

**Requirements grounded:** FR-25 (full-width Save never disabled; persists touched fields only — untouched round-trip byte-identical; real save updates Activity Timestamp → entry bumps to top of catalog; confirmation is the re-rendered Entry Detail, no toast; no-op save: no writes, no timestamp update, no backup trigger; single-field correction < 15 s) · FR-26 (✕ or system back: unchanged → instant exit; dirty → one quiet confirm "Discard changes?" — Discard / Keep editing; cancel performs no writes and no timestamp change) · FR-27 (save failure raises `ERR_ENTRY_WRITE_FAILED`: "Couldn't save. Your changes are still here." + Try again; changes held in place; entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22) · FR-28 (rotation, keyboard toggle, and backgrounding preserve dirty state; nothing typed ever lost to a layout event; focused field scrolls above keyboard; Save stays pinned) · Save orchestration semantics (AD-4) · NFR-11 (15 s correction budget).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — touched-fields-only, no-op-safety, failure, and interruption tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the edit form from 4.7
**When** Save is tapped after edits
**Then** only touched fields persist (an untouched field round-trips byte-identical), a real save (non-empty value-diff) updates `activity_at` and bumps the entry to the top of the catalog, confirmation is the re-rendered Entry Detail with no toast, and Save is full-width and never disabled, with the displayed logged date unchanged by any save
**And** a no-op save performs no write, no timestamp update, and no backup trigger, and a single-field correction completes within the 15 s budget (measured, recorded)

**Given** the edit form
**When** cancel, failure, or interruption occurs
**Then** ✕/back exits instantly when unchanged and shows the single quiet "Discard changes?" (Discard / Keep editing) (frozen) when dirty — cancel performs no writes and no timestamp change; a save failure raises `ERR_ENTRY_WRITE_FAILED` as "Couldn't save. Your changes are still here." (frozen) + Try again with changes held in place (entry missing on load → `ERR_ENTRY_NOT_FOUND` per FR-22); and rotation, keyboard toggle, keyboard dismiss (never discards input), and backgrounding preserve dirty state with the focused field scrolled above the keyboard and Save pinned

**Out of scope:** backup trigger consumption of real saves (E7 — the save-emits-real-save-event contract is proven here).

## Epic 5: Palate — Stories

**Goal:** Pure local derivation with locked thresholds (floor 3 / full 10), five honest data-driven states, evidence inline or one tap away, claim-to-catalog navigation, the one-time milestone suggestion.

### Story 5.1: Pure Palate Derivation Engine

As a user,
I want my palate computed fresh from my record every time I look, reading and never writing,
so that what it shows is always derived from exactly what I've logged — nothing cached, nothing invented.

**Requirements grounded:** FR-29 (palate view computed by reading entries only; never writes; recomputed on every open — no caching; no spinner, no pull-to-refresh; < 100 ms at v1 volumes; leanings from flavor-family groupings, not raw tag counts; unset sliders never counted) · retired-taxonomy exclusion (derivation ignores tag ids absent from the currently bundled lexicon entirely — no floor support, no leanings, no observations; ARCHITECTURE §6/§8) · Pure domain packages (`derivePalate` in `packages/domain`, plain-Node testable — AD-2/AD-6) · NFR-11 (< 100 ms budget — gate wired via the 2.6 harness) · NFR-3.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — purity, recompute, family-grouping, unset-exclusion, retired-value-exclusion, and budget tests exist and fail before the engine is written.

**Acceptance Criteria:**

**Given** the domain package and catalog fixtures
**When** `derivePalate` is implemented
**Then** it reads entries only and writes nothing (purity test), computes leanings from flavor-family groupings rather than raw tag counts, never counts unset sliders, and ignores retired taxonomy values (tag ids absent from the bundled lexicon) entirely — no floor support, no leanings, no observations
**And** the Palate page recomputes on every open with no caching, no spinner, and no pull-to-refresh — during async recomputation the previous result renders as display-only (ARCHITECTURE §8), so no spinner and no blank frame

**Given** v1-volume fixtures from 2.6
**When** the derivation benchmark runs in the perf harness
**Then** derivation completes within the < 100 ms budget and the CI gate fails on regression

**Out of scope:** thresholds, states, evidence rendering (5.2–5.3), navigation (5.4), milestone (5.5).

### Story 5.2: Locked Thresholds & Five Data-Driven States

As a user,
I want the page to say only what my data actually supports, in the framing my entry count has earned,
so that I can trust its claims the way I trust my own notes.

**Requirements grounded:** FR-30 (threshold policy locked — PATTERN FLOOR = 3: no interpretive claim without ≥3 supporting entries, independent floors per subsection, the number 3 never in user-facing copy; FULL VIEW = 10: only threshold copy may mention; Observations — raw counts labeled as counts — allowed at any entry count) · FR-31 (five states: Full 10+ — headline claim + ranked claims · Emerging 3–9 — early-signal framing with "so far", visually separated from tallies · Near-empty 1–2 — statement + counts + single "Log a pour" CTA, no headline/claims · Zero entries — near-empty minus counts · Derivation failure — `ERR_PALATE_DERIVE_FAILED` quiet error + Go to Catalog) · NFR-9 · UX-DR6 (evidence-or-silence for palate claims).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — floor-enforcement, per-subsection independence, copy-gate, and all five state tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the derivation engine from 5.1
**When** entry counts vary across fixtures (0, 1–2, 3–9, 10+)
**Then** the page renders exactly the matching state — Full (headline + ranked claims), Emerging ("Early signal from {n} pours:" context line + "so far" inside the headline, plus Observations and the sharpening line, patterns visually separated from tallies — not a shrunken Full view), Near-empty (statement + counts + single "Log a pour" CTA), Zero (near-empty minus counts) — with no interpretive claim below 3 supporting entries in any subsection (independent floors) and Observations shown as raw counts labeled as counts at any count
**And** a copy gate proves the number 3 never appears in user-facing copy and only threshold copy may mention 10
**And** all palate framing copy renders verbatim and is marked FROZEN (UX-DR6): context line "From your {n} pours:" (Full) / "Early signal from {n} pours:" (Emerging) · sharpening line (Emerging only) "The picture sharpens as you log — around 10 pours it gets genuinely interesting." · Observations label "So far, in counts" · near-empty statement "Your palate emerges from what you log." + "{n} pours logged · {liked} Liked · {loved} Loved` (founder-ruled 2026-10-31: zeros always shown; "1 pour logged" at one pour)" + "Log a pour"

**Given** a derivation failure
**When** the engine throws
**Then** `ERR_PALATE_DERIVE_FAILED` renders as a Quiet Error with the frozen verbatim notice "Your pours are still here — the palate view couldn't be drawn." + "Go to Catalog" (NFR-9 locked form) — never a blank page, code never user-visible

**Out of scope:** evidence rendering detail (5.3), claim navigation (5.4), milestone (5.5).

### Story 5.3: Evidence Honesty & Claim Rows

As a user,
I want every interpretive statement to show its working,
so that I never have to take the app's word for anything.

**Requirements grounded:** FR-32 (every interpretive statement carries evidence inline or one tap away; evidence as fractions of the relevant verdict set — `{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator); percentages, scores, numeric ranks, charts, radar plots, count-up animations forbidden; adjectives without counts forbidden; intensity rows show answered-count evidence) · UX-DR9 (claim row built page-local until second use) · UX-DR6 (evidence-or-silence).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — fraction-evidence, forbidden-ornament, and adjective-gate tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** claims from the 5.2 states
**When** any interpretive statement renders
**Then** its evidence is inline or one tap away as a fraction of the relevant verdict set (`{Tag} — {liked} of {n} Liked · {loved} of {n} Loved` (founder-ruled 2026-10-31: BOTH Liked and Loved report, over one shared denominator)), and intensity rows show answered-count evidence in the frozen template "You lean {pole} over {pole} ({k} of {n} answered)", with the intensity subsection floor measured as ≥3 entries with that slider answered
**And** a rendering gate proves no percentages, scores, numeric ranks, charts, radar plots, or count-up animations exist, and no adjective renders without an attached count
**And** the claim row is built page-local (UX-DR9), not promoted to `packages/ui-native`

**Out of scope:** claim-to-catalog navigation (5.4), milestone (5.5).

### Story 5.4: Claim-to-Catalog Navigation

As a user,
I want to tap a claim and land on exactly the entries behind it,
so that every assertion is one tap from its proof.

**Requirements grounded:** FR-33 (tapping any claim opens the catalog filtered to the claim's evidence set; filter state expressed only as visible search text + verdict chip — never hidden structured state; rows open Entry Detail normally; intensity leaning rows not tappable) · E4 dependency (claims open the filtered catalog — the named epic dependency) · FR-14/FR-15 (the catalog's own search/filter machinery carries the state).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — evidence-set filtering, visible-state-only, and non-tappable-row tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a rendered claim with an evidence set
**When** the claim is tapped
**Then** the catalog opens filtered to exactly the claim's evidence set, with the filter state expressed only as visible search text + verdict chip (no hidden structured state — contract test), and rows open Entry Detail normally with query-state continuity per FR-16
**And** intensity leaning rows are not tappable (negative test)

**Out of scope:** milestone suggestion (5.5).

### Story 5.5: One-Time Milestone Suggestion

As a user,
I want exactly one gentle nudge, exactly once, at the one moment it genuinely matters,
so that the product protects my record without ever nagging me.

**Requirements grounded:** FR-34 (on first reaching Full View, show once, frozen verbatim copy (UX-DR6): "Your palate is taking shape — protect it" + [Set up automatic backups] → deep link to 4.7; dismissal persisted as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05 — supersedes the PRD's "device-local" wording): the suggestion never re-fires after a restore; suppressed when automatic backup is already configured; sole permitted proactive prompt in the product) · NFR-2 (zero-nag — this is the sole exception; a gate proves no other prompts exist) · Database schema (milestone-dismissed flag in `meta`).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — show-once, suppression, deep-link, and zero-nag gate tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a catalog reaching Full View (10+) for the first time
**When** the Palate page renders
**Then** the suggestion "Your palate is taking shape — protect it" + [Set up automatic backups] appears exactly once, dismissal persists as a record-owned flag in `meta` that travels in backup snapshots (founder-ruled 2026-08-05), so it never re-fires after a restore, and the suggestion is suppressed entirely when automatic backup is already configured
**And** the deep link routes to the Settings route (which exists from 2.4; the backup control itself lands in E7 — recorded cross-epic note, not a blocked dependency)
**And** a zero-nag gate test proves this prompt is the only proactive prompt in the product (no rating prompts, badges, or nudges anywhere)

**Out of scope:** the backup setup flow the link points at (E7).

## Epic 6: Share — Stories

**Goal:** Three locked share targets with byte-identical preview, session-local edits, OS-sheet-only mechanics, honest compose failure, sparse-entry degradation.

### Story 6.1: Share Entry Point & Three Targets

As a user,
I want to share an entry only from the entry itself, choosing among three honest purposes,
so that what I send always starts from the real record and never from memory.

**Requirements grounded:** FR-35 (Share-Out entered only from Entry Detail; receives entry ID, re-reads from the local store; flow reads entries only, never writes; session-local payload edits never touch the store) · FR-36 (radio targets: Tell a friend — default, pre-selected every open, no target memory · Ask AI · find similar · Ask AI · buy this bottle; payload recomposes instantly and locally; buy-this-bottle disabled with inline reason "needs a logged name" when the entry is unnamed; session-local edits never carry across a target switch) · "Unnamed" defined (ARCHITECTURE §9, OQ-9 defaults): the entry carries no real naming fact (no name_override, no distillery, no expression); the derived `Untitled {Type}` fallback does not qualify as named · the share flow collects no telemetry, including no analytics on target choice (PRD §4.6 privacy posture; NFR-13) · UX-DR9 (radio-row target switch built page-local).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — entry-point integrity, read-only, default-target, and disabled-reason tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** an open Entry Detail
**When** Share is invoked
**Then** the share flow opens with the entry ID only, re-reads from the store, and can be entered from nowhere else (negative test); the flow performs no writes and session-local edits never touch the store
**And** the three radio targets render with Tell a friend pre-selected on every open (no target memory), target switches recompose the payload instantly and locally, buy-this-bottle is disabled with the inline reason "needs a logged name" (frozen verbatim) when the entry is unnamed — and the other two targets remain available, with find-similar composing from type/origin/tags alone (FR-36) — and edits never carry across a target switch

**Out of scope:** payload template content (6.2), preview bubble (6.3), send mechanics (6.4).

### Story 6.2: Locked Payload Composition

As a user,
I want the message composed from locked templates that say exactly what I'd want said — and nothing I wouldn't,
so that sharing never leaks my private notes, prices, or the app's fingerprints.

**Requirements grounded:** FR-37 (plain-text payloads composed locally from locked templates; `{category}` = `{origin} {type}`; friend artifact: verdict word in line 1 for all four verdicts, identity line omitted if unnamed — date joins intro, experience line ≤3 tags + answered slider poles only, silent omission of absent parts; AI find-similar and buy-this-bottle templates with verbatim anti-fraud instructions; payloads never contain notes, price, app name, attribution, links, hashtags, images; sparse-name note offers Edit link and recomposes on return) · Pure domain packages (payload composition in `packages/domain`, plain-Node testable) · NFR-8 (verdict vocabulary identical in share artifacts) · UX-DR6 (share payload templates frozen verbatim) · **Frozen templates (verbatim, FR-37 — copy freeze; changing is a founder-level decision):** friend artifact intro sentence carries the verdict word in line 1 for all four verdicts — Loved → "I loved this {category}:" … Disliked → "I disliked this {category}:"; identity line `{Distillery} {Expression}` (omitted if unnamed — date joins the intro); experience line ≤3 tags + answered slider poles only · AI · find similar: "Find me other {type}s similar to one I {verdict word}: {Distillery Expression} ({category}) — {tags}, {intensity}. Suggest bottles with a one-line reason each." · AI · buy this bottle: price-search prompt embedding verbatim: "…Only include results showing the bottle in stock at the quoted price — exclude listings where the price changes on the product page or stock isn't real. Report shop, price, and stock status." · sparse-name note (frozen): "No name logged yet — add one in Edit for a findable share." — it links to Edit, and returning recomposes the payload.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — template-output, forbidden-content, and sparse-degradation tests exist and fail before the composer is written.

**Acceptance Criteria:**

**Given** an entry and a selected target
**When** the payload composes
**Then** the friend artifact carries the verdict word in line 1 for all four verdicts, omits the identity line when unnamed (date joins the intro), limits the experience line to ≤3 tags + answered slider poles, silently omits absent parts, and computes `{category}` as `{origin} {type}` with origin omitted when the taxonomy has none (degenerate verdict-only entries degrade friend and find-similar payloads to type-or-generic category wording); the AI find-similar and buy-this-bottle templates carry their verbatim anti-fraud instructions (frozen strings per 6.2 grounding)
**And** a forbidden-content gate proves payloads never contain notes, price, app name, attribution, links, hashtags, or images — and a sparse-name entry offers the Edit link and recomposes on return

**Out of scope:** preview bubble (6.3), send mechanics (6.4).

### Story 6.3: Preview-Is-the-Promise

As a user,
I want the preview to be the exact bytes that will send — no more, no less,
so that I can trust what I see before anything leaves my phone.

**Requirements grounded:** FR-38 (preview bubble labeled "EXACTLY WHAT SENDS:" (frozen verbatim — copy freeze; changing is a founder-level decision) is byte-identical to what the OS share sheet sends; nothing appended at send time; ✎ Edit makes the bubble editable multiline, session-local, discarded on exit; whitespace-only edit quietly reverts to the composed payload) · UX-DR9 (payload preview bubble built page-local).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — byte-identity, session-local-edit, and whitespace-revert tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a composed payload from 6.2
**When** the preview renders
**Then** the bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to the payload handed to the OS share sheet (contract test comparing both), and nothing is appended at send time
**And** ✎ Edit makes the bubble editable multiline with edits held session-local and discarded on exit, and a whitespace-only edit quietly reverts to the composed payload

**Out of scope:** send mechanics and failure handling (6.4).

### Story 6.4: Share Mechanics & Compose-Failure Handling

As a user,
I want the OS share sheet to be the whole send path, with calm failure if composition ever breaks,
so that sharing stays simple, private, and never half-sent.

**Requirements grounded:** FR-39 (Share… button never disabled; OS share sheet is the only send path and the final target picker; no link generation, web preview, share history, inbound receiving, or in-app copy button; sheet dismissal not an error — compose state preserved; calm action-bar styling; send returns to Entry Detail with no toast; `ERR_SHARE_SEND_FAILED` does not exist) · FR-40 (compose failure raises `ERR_SHARE_COMPOSE_FAILED` as full-page Quiet Error "This entry can't be read." + "Back to entry"; nothing sent, nothing lost) · NFR-9 · UX-DR8.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — sheet-only-path, dismissal-not-error, and compose-failure tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the preview from 6.3
**When** Share… is tapped
**Then** the OS share sheet is invoked as the only send path and the final target picker, Share… is never disabled, sheet dismissal preserves the compose state with no error, and a completed send returns to Entry Detail with no toast
**And** Share… renders with calm action-bar styling (icon + label), not primary-filled
**And** no link generation, web preview, share history, inbound receiving, or in-app copy button exists (negative-inventory test), and `ERR_SHARE_SEND_FAILED` is asserted absent from the error vocabulary

**Given** a compose failure (unreadable entry)
**When** composition is attempted
**Then** `ERR_SHARE_COMPOSE_FAILED` renders as the full-page Quiet Error "This entry can't be read." + "Back to entry" (frozen verbatim — copy freeze) — nothing sent, nothing lost

**Out of scope:** share-target app integrations beyond the OS sheet (never in scope), backup/export of share artifacts (n/a).

## Epic 7: Protection — Stories

**Goal:** One-time backup setup with proof round-trip, silent atomic full-snapshot backup after every save, change folder, manual export, validate-before-touch restore with confirmation gate, exhaustive frozen-copy settings page.

### Story 7.1: Backup Engine & One-Time Setup

As a user,
I want to point the app at a folder once and have it prove the arrangement works before I rely on it,
so that protection starts verified, not assumed.

**Requirements grounded:** FR-41 (choose Backup Folder once via OS picker — Android SAF / iOS file provider — with persisted read/write permission; setup validates by test-file round-trip: write → read → delete; writes the first full backup immediately; setup failure shows `ERR_BACKUP_FAILED` inline with the frozen plain reason ("Couldn't use that folder. It may be read-only or unavailable."); button stays live; canceled picker is a silent no-op; on success the user watches a real timestamp appear — proof at setup, not promises) · Backup engine application service (`src/services/backup` implementing AD-5: persisted folder permission — SAF / security-scoped bookmark) · NFR-14 (backup snapshots write atomically) · NFR-9 · UX-DR8 (canceled OS pickers never errors).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — permission-persistence, round-trip proof, and failure/cancel tests exist and fail before the engine is built.

**Acceptance Criteria:**

**Given** the store from 2.3 and the settings route placeholder
**When** "Choose a backup folder" is invoked
**Then** the OS picker (Android SAF / iOS file provider) grants a persisted read/write permission (surviving relaunch), setup validates with a test-file round-trip (write → read → delete), the first full snapshot is written immediately, and the page transitions State A → State B: the status row appears showing the real first-backup timestamp (proof at setup, not promises)
**And** a setup failure shows `ERR_BACKUP_FAILED` inline with the frozen reason "Couldn't use that folder. It may be read-only or unavailable." and the button stays live, while a canceled picker is a silent no-op (no error, no message)

**Given** the engine
**When** the snapshot writer is inspected
**Then** snapshots write atomically (temp + rename — a torn write never leaves a partial file, proven by interruption test)

**Out of scope:** post-save automation (7.2), change folder (7.3), export (7.4), restore (7.5), full settings page (7.6).

### Story 7.2: Automatic Snapshot After Every Save

As a user,
I want every save to quietly refresh my backup without ever getting in the way of saving,
so that protection is a byproduct of using the app, not a chore.

**Requirements grounded:** FR-42 (once configured, backup written automatically after every entry save — create or edit — silently; complete full snapshot, never a delta, written atomically; fire-and-forget — never blocks the save path; fires only on saves that persist changes; writers serialized with at most one queued follow-up that reads current DB state at execution time; snapshot content (founder-ruled 2026-08-05): entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record; the transient draft is excluded; device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travels) · FR-43 (entry save succeeds regardless of backup health; failed backup never interrupts save, never notifies, retries at next save; post-setup failures silent; staleness of the "Last backup" date is the only failure signal — identical styling, no escalation) · Save orchestration semantics (no-op saves never trigger backup — AD-4; real-save event contract proven in 4.8) · NFR-2 (staleness is the only passive failure signal).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — full-snapshot, fire-and-forget, serialization, and silence tests exist and fail before automation is wired.

**Acceptance Criteria:**

**Given** a configured backup folder from 7.1
**When** a real save (create or edit value-diff) lands
**Then** a complete full snapshot (never a delta) is written atomically after the save, fire-and-forget — the save path never blocks on backup — and no-op saves trigger nothing
**And** writers are serialized with at most one queued follow-up that reads current DB state at execution time (rapid consecutive saves never interleave partial snapshots — concurrency test)
**And** every snapshot contains entries + record-owned meta — the FR-34 milestone-dismissed flag travels with the record, so the one-time suggestion never re-fires after a restore — while the transient draft and device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travel

**Given** a failing backup destination
**When** saves continue
**Then** every save still succeeds locally, no notification or error surfaces, the failure retries at the next save, and the only signal is the "Last backup" date going stale with identical styling (no escalation)

**Out of scope:** change folder (7.3), manual export (7.4), restore (7.5).

### Story 7.3: Change Folder & Plain-File Format

As a user,
I want to move my backup folder whenever I choose, and to know plainly what the backup file is,
so that my record lives where I decide with no illusions about who can read it.

**Requirements grounded:** FR-44 (change Backup Folder at any time; control never disabled; backup written to the new folder immediately; old folder's file left untouched) · FR-45 (Backup Snapshot is a plain file requiring no password; the page states plainly: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it.") · NFR-10 (literal truth of settings copy).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — re-point, immediate-write, old-file-untouched, and frozen-copy tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** a configured backup folder
**When** the folder is changed
**Then** the control is never disabled, a backup is written to the new folder immediately, and the old folder's file is left untouched (verified, not deleted)
**And** the settings surface states verbatim: "Stored as a plain file in a folder you choose — anyone who can open that folder can read it. We never see it." — and the snapshot file is verifiably a plain file requiring no password

**Out of scope:** export (7.4), restore (7.5).

### Story 7.4: Manual Export

As a user,
I want to export a copy of my record at any moment, folder or no folder,
so that I can always take my data with me on my own initiative.

**Requirements grounded:** FR-46 ("Export a copy now" at any time, independent of automatic backup; works with no folder configured; writes the current catalog to the OS save sheet; fire-and-forget; success shows the transient "Copy saved ✓" that auto-reverts).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — no-folder operation, OS-sheet handoff, and transient-confirmation tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** any catalog state — with or without a configured backup folder
**When** "Export a copy now" is invoked
**Then** the current catalog writes to the OS save sheet fire-and-forget, and success shows the transient "Copy saved ✓" that auto-reverts (and ✓ never carries meaning alone — accompanying text per FR-49)
**And** export works identically with no folder configured, independent of automatic backup health

**Out of scope:** restore (7.5), settings page assembly (7.6).

### Story 7.5: Restore — Validate-Before-Touch, Confirm-Before-Replace

As a user,
I want restore to prove a backup is good before it touches my record, and to ask me plainly before replacing anything,
so that recovery can never destroy what it was meant to save.

**Requirements grounded:** FR-47 ("Restore from backup" always present, fixed position, never hidden or disabled in any state — including temporary restore-outcome overlays; reachable via all three entry paths: ⚙ header, milestone suggestion, empty-catalog restore link — behaving identically) · FR-48 (file selected via OS document picker validated entirely before any write — parses + Zod schema + version compatible (envelope `version` in the app's explicit supported-version set — ARCHITECTURE §5; mismatch → `ERR_RESTORE_INVALID` with plain reason "This backup was made by a different version of the app.") + entry count ≥ 0 (with `entryCount` equal to the actual entry count and all entry ids unique); restore always replaces, never merges — the replace covers entries + record-owned meta (the FR-34 milestone-dismissed flag travels with the record — founder-ruled 2026-08-05); valid → confirmation gate before any write with count delta — frozen verbatim gate copy (5.1 copy table, post-audit amendment #1): "Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded." + [Restore] [Cancel]; an empty backup ({n} = 0) is valid and restorable — the count delta makes its consequence explicit; confirmed → replace as one SQLite transaction — failure rolls back with catalog intact → draft discarded → restored entries keep their stored Logged and Activity Timestamps from the backup file → success panel with proof "{n} entries restored" (n = post-restore database count — proof, not a file echo) + "Backup from {date}" → [View my catalog]; post-restore fresh snapshot if folder configured; invalid → `ERR_RESTORE_INVALID` failure panel with plain reason + "Your current record was not changed." + [Try another file]; canceled picker/gate → no change, no message; single-operation page during writes for write actions — spinner on the invoked button, other write actions inert; entry-point controls (Restore, Change folder) never disable — a tap during an in-flight write queues behind it, spinner on the tapped control (founder-ruled 2026-08-05, resolving FR-47 vs FR-48); polite live-region announcements; restore holds the single-writer lock for its whole duration and the snapshot-writer queue is drained (in-flight + queued) before the replace, the post-restore snapshot enqueued as the final write — a straggler writer can never revert the on-disk backup to pre-restore state (ARCHITECTURE §5)) · NFR-14 (backup import Zod-validated before touching the local database; entries saved under older taxonomy versions preserved as-is, never silently migrated) · NFR-9 · UX-DR8.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — validate-before-touch, transactional-rollback, count-delta-gate, and invalid-file tests exist and fail before implementation.

**Acceptance Criteria:**

**Given** the settings surface in any state
**When** "Restore from backup" is inspected
**Then** it is always present at a fixed position, never hidden or disabled in any state (including restore-outcome overlays), and all three entry paths (⚙ header, milestone suggestion, empty-catalog restore link) invoke identical behavior

**Given** a file chosen via the OS document picker
**When** restore proceeds
**Then** the file is validated entirely before any write (parses + Zod schema + version compatible — envelope `version` in the app's explicit supported-version set, mismatch rejects with `ERR_RESTORE_INVALID` and the plain reason "This backup was made by a different version of the app." — + entry count ≥ 0, `entryCount` equal to the actual count, all ids unique); a valid file shows the confirmation gate with the frozen verbatim copy ("Replace your current record?" / "This will replace your current record ({m} entries) with {n} entries from {date}. Any unsaved log draft will be discarded.") + [Restore] [Cancel]; confirmation replaces as one SQLite transaction (an injected mid-transaction failure rolls back with the catalog intact), discards the draft, replaces entries + record-owned meta (the FR-34 milestone-dismissed flag travels — the one-time suggestion never re-fires), keeps restored entries' stored Logged and Activity Timestamps from the backup file, shows the success panel "{n} entries restored" (n = post-restore database count) + "Backup from {date}" + [View my catalog], and writes a fresh snapshot if a folder is configured (the snapshot-writer queue drains — in-flight + queued — before the replace and the post-restore snapshot is the final write, so a straggler writer can never revert the backup to pre-restore state)
**And** an invalid file shows the `ERR_RESTORE_INVALID` panel with a plain reason + "Your current record was not changed." + [Try another file]; a canceled picker or gate changes nothing and says nothing; entries under older taxonomy versions restore preserved as-is, never silently migrated; and during writes the page is single-operation for write actions (spinner on the invoked button, other write actions inert, polite live-region announcements) while the entry-point controls — Restore and Change folder — never disable: a tap during an in-flight write queues behind it, spinner on the tapped control

**Out of scope:** settings page assembly (7.6).

### Story 7.6: Exhaustive Settings Page

As a user,
I want the settings page to contain exactly what protects my record — and nothing that could ever nag, track, or upsell me,
so that every word on it stays literally true.

**Requirements grounded:** FR-49 (page contains exactly: Choose a backup folder — State A / status row + Change folder — State B · Export a copy now · Restore from backup · Send feedback — mailto: intent · About/privacy statement; deliberately absent: account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted backup option, push notifications; status row one SR announcement (format frozen: "Backed up. Last backup today, 21:14. Folder: {name}"); ✓ never carries meaning alone; 5.1 copy table frozen verbatim — NFR-10) · NFR-10 (every claim must remain literally true to ship; copy changes require re-verifying literal truth against behavior) · NFR-13 (contact = in-app `mailto:` only) · UX-DR9 (status row built page-local) · UX-DR6 (frozen copy surfaces verbatim).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — exact-inventory, deliberate-absence, and literal-truth tests exist and fail before the page is assembled.

**Acceptance Criteria:**

**Given** all protection machinery from 7.1–7.5
**When** the settings page is assembled
**Then** it contains exactly the FR-49 inventory — backup folder control (State A) / status row + Change folder (State B), Export a copy now, Restore from backup, Send feedback (mailto:), About/privacy statement — rendered on the 2.1 chrome with the status row page-local (UX-DR9), one SR announcement in the frozen format ("Backed up. Last backup today, 21:14. Folder: {name}"), and ✓ never carrying meaning alone
**And** a negative-inventory test proves the deliberate absences: no account section, cloud-brand picker, backup-frequency control, notifications section, telemetry toggle, backup-health score, encrypted-backup option, or push notifications

**Given** the assembled page
**When** the 5.1 copy table is verified
**Then** every frozen string renders verbatim, and a literal-truth audit (NFR-10) maps every claim on the page to the behavior that keeps it true — evaluated against NFR-10's stated truth conditions (the app never transmits; a cloud-synced Backup Folder is user-side behavior disclosed by "in a folder you choose") — recorded as the page's shipping gate

**Out of scope:** store listing content (release machinery owns it), any settings beyond the FR-49 inventory (founder-level decision to extend).

## Epic 8: Friends Beta — Install, Use and Update on Android — Stories

Invited friends can install the app through Google Play, trust their records, receive safe updates and report useful feedback. All stories preserve the existing product/UX contracts and the private-beta audience restriction.

### Story 8.1: Establish the private-beta account and audience plan

As the release owner,
I want the store, Expo ownership and invited audience to be ready,
So that I can prepare the beta without accidental public distribution or account surprises.

**Requirements:** BETA-FR1, BETA-FR2, BETA-FR5; BETA-NFR4, BETA-NFR5.
**Dependencies:** Existing completed Epics 1–7; founder account decisions. No future story prerequisite.

**Acceptance Criteria:**

- **Given** the verified personal Play account, **when** its live setup and policy tasks are checked, **then** all remaining account/device/package requirements are either completed with evidence or named as blockers, **and** absence of a task is distinguished from explicit verification.
- **Given** the founder's free friends-beta scope, **when** the Play app record and track are prepared, **then** app identity, language, free pricing and Internal testing are recorded, **and** no production/open release, paid product or broader audience is enabled; any action-time account/declaration checkpoint is presented with the exact proposed values before submission.
- **Given** access to the intended Expo account, **when** ownership and project linkage are checked, **then** the intended owner/project and build entitlement are confirmed without exposing credentials, **and** unavailable access or cost decisions are named before starting a paid build.
- **Given** the invited friends, **when** tester eligibility and support arrangements are prepared, **then** the private list uses their Google Play account identities (non-Gmail permitted), **and** contacts/secrets stay outside Git; no invitation is sent without explicit instruction.
- **Given** separately owned approved feature work, **when** release scope is recorded, **then** logged-pour deletion's reviewed merge is a named candidate prerequisite, **and** its existing worktree is neither duplicated nor modified by this story.

### Story 8.2: Give beta users a working feedback route

As a beta tester,
I want the app's feedback action to reach a real support destination,
So that I can report problems without losing my record or exposing it unexpectedly.

**Requirements:** BETA-FR4, BETA-FR5; BETA-NFR1.
**Dependencies:** 8.1 support destination confirmed.

**Acceptance Criteria:**

- **Given** the founder-approved support destination, **when** Settings → Send feedback is used, **then** the existing OS-owned mail action addresses that destination instead of the placeholder, **and** no automatic send, telemetry, private notes, price or backup attachment is introduced.
- **Given** cancellation or no suitable mail app, **when** the handoff does not complete, **then** the record remains intact and the existing calm failure behavior remains, **and** tester instructions include a usable fallback contact route.
- **Given** the project's secret/PII and copy rules, **when** the public release contact is configured, **then** its intentional public status and approved storage mechanism are documented without weakening broad scans or logging personal tester contacts, **and** focused existing checks prove the address/configuration and handoff behavior.

### Story 8.3: Create a signed Android store build with durable update identity

As the release owner,
I want an identifiable, signed EAS store bundle,
So that friends can install it through Google Play and receive compatible updates.

**Requirements:** BETA-FR2; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR4, BETA-NFR5.
**Dependencies:** 8.1, 8.2; approved deletion and other candidate prerequisites independently merged and verified.

**Acceptance Criteria:**

- **Given** a frozen, reviewed candidate, **when** the EAS Android beta/store build is configured and built, **then** it produces an optimized non-debuggable `.aab` with bundled JavaScript under `com.forgetfuldrinker`, **and** benchmark seed/observation hooks and development-only controls are absent from the ordinary store app.
- **Given** the existing EAS profiles, **when** the beta profile is selected, **then** it is explicitly store-distributed with a recorded app version and unique increasing Android version code, **and** preview/development internal-distribution APK profiles cannot be mistaken for the Play track. Prepare a bounded lower-version baseline and higher-version candidate with compatible test-install signing for the pre-Play update test; retain the source/bundle-derived APK provenance for both. Use task-owned synthetic records and preserve the eventual Play App Signing identity; no earlier public or Play beta release is assumed.
- **Given** signing setup, **when** credentials are selected, **then** upload-key custody, Play App Signing identity and recovery arrangements are documented using least privilege without putting secrets in Git, **and** any signature mismatch with an existing sideloaded app produces a data-preserving migration plan rather than an uninstall/clear-data shortcut.
- **Given** the completed build, **when** the release record is generated, **then** source revision, resolved build settings, EAS build ID, bundle hash, version code and certificate identities are retained, **and** the path from that bundle to Play-generated APKs is explicit; required local security/privacy/build checks remain enforced while Actions stay paused.
- **Given** the installed Infrastructure/DevOps module, **when** the release configuration is reviewed, **then** signing, access, artifact provenance, cost, recovery and promotion controls are assessed, **and** server/cloud/telemetry checklist items that do not apply to this offline mobile app are marked inapplicable with reasons rather than implemented.

### Story 8.4: Reconcile the passing performance evidence with release authorization

As the release owner,
I want the recorded performance passes tied honestly to the store candidate,
So that I can release without repeating resolved work or bypassing an existing gate.

**Requirements:** BETA-FR3; BETA-NFR3, BETA-NFR4, BETA-NFR5.
**Dependencies:** 8.3 candidate identity.

**Acceptance Criteria:**

- **Given** the retained 2026-11-16 Perfetto records, **when** TEA assesses performance evidence, **then** 374.977 ms first display and all three passing scrolling trials remain accepted as measured, **and** the founder-approved percentile/deadline criteria, exact source/APK identities and historical failed diagnostics remain distinguishable.
- **Given** the instrumented benchmark package and ordinary store candidate, **when** their relevant source/native/build inputs are reconciled, **then** every reusable measurement has a documented equivalence boundary and provenance, **and** an unknown or material difference is named rather than silently counted as qualified. Do not recapture resolved trials merely to generate a new report, or introduce a custom monitor/collector framework.
- **Given** the existing startup and catalog release checks, **when** their release authorization is evaluated, **then** saved first-display evidence is not relabeled as fully interactive readiness, **and** any separately required unmeasured criterion is explicitly resolved through the existing contract and supported evidence before authorization.
- **Given** a supported receipt binding, **when** the existing release validator is exercised, **then** valid candidate evidence can satisfy only its documented claims, **and** missing, malformed, threshold-boundary, emulator/debug-only and stale-candidate inputs cannot falsely authorize release; changes to receipt handling receive targeted tests through existing wrappers.
- **Given** the reviewed evidence decision, **when** RQ-4.1 and the E7-A4/E2-A1/E3-A1 lineage are reconciled, **then** human-readable and machine status agree, **and** release remains blocked for any unresolved obligation. A status edit alone never opens a gate.

### Story 8.5: Verify records survive normal beta use and upgrades

As a beta tester,
I want my saved pours and backups to survive everyday use and updates,
So that trying the beta does not risk my record.

**Requirements:** BETA-FR2, BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5.
**Dependencies:** 8.3; reuse 8.4's frozen candidate identity where unchanged.

**Acceptance Criteria:**

- **Given** the installed candidate and synthetic fixtures, **when** save/edit/delete, draft restart and Catalog/Palate flows are exercised, **then** committed data and current derived views match expected records, **and** cancellation/failure paths preserve their documented state; deletion is tested only after its approved implementation is present.
- **Given** backup/export/restore on the actual Android platform, **when** valid, canceled and malformed restore cases run, **then** round-trip contents are verified, invalid inputs perform no replacement and the pre-restore record survives failures, **and** the backup reflects committed deletions without claiming old exports are retroactively changed.
- **Given** the lower-version signed baseline prepared in 8.3 and installed with known synthetic records, **when** the candidate is installed as a compatible higher-version update, **then** record contents, encryption-key access and required device-local preferences survive, **and** the test documents signing/install provenance; an uninstall/reinstall is not update proof.
- **Given** the candidate's local database and task-owned synthetic records, **when** the existing SQLCipher/security verification runs, **then** non-vacuous candidate-linked evidence establishes encryption at rest and legitimate reopen/read access, **and** key material never appears in Git or logs; successful migration alone is not encryption proof.
- **Given** TEA's risk-based test plan and existing suites, **when** evidence is assembled, **then** each data-safety acceptance criterion has a non-vacuous result tied to the candidate, **and** gaps or defects are named; relevant fixes invalidate only affected evidence and cause a new signed candidate where required.
- **Given** any exit path, **when** testing ends, **then** task-owned synthetic state and temporary files are removed and cleanup is verified, **and** the founder's real phone installation, data and existing backup repositories remain preserved.

### Story 8.6: Verify accessible, offline use on the Android candidate

As a beta tester,
I want to use the app offline and with Android accessibility features,
So that the beta works in the conditions where I record and recall pours.

**Requirements:** BETA-FR3; BETA-NFR1, BETA-NFR2, BETA-NFR3, BETA-NFR5; existing UX-DR touch-target, type-scaling, screen-reader, reduced-motion and interruption requirements.
**Dependencies:** 8.3, candidate-changing fixes from 8.5 if any.

**Acceptance Criteria:**

- **Given** the release candidate with networking unavailable, **when** capture, recall/search, editing/deletion, Palate and local backup/restore paths are exercised, **then** they retain the existing offline behavior, **and** OS-provider-dependent external destinations are described accurately rather than claimed as universally offline.
- **Given** TalkBack, 130% font scaling and reduced-motion settings, **when** core capture, detail, edit, settings and recovery paths are traversed, **then** labels/order, touch targets, visible controls and announcements meet the existing contracts, **and** native spoken/geometry evidence is not replaced by component-test claims.
- **Given** keyboard, background/resume and relevant Android navigation changes, **when** the tester edits or saves a record, **then** controls remain reachable and entered data is preserved, **and** known native carryovers from completed stories are reconciled explicitly in the TEA traceability record.
- **Given** a frozen candidate and test exit, **when** results are reviewed, **then** unresolved release-blocking findings prevent rollout, **and** device/test state is restored without altering the founder's data or broadening app permissions.

### Story 8.7: Prepare truthful store materials and simple tester guidance

As an invited friend,
I want clear app information, privacy details and setup instructions,
So that I know what the beta does and how to test it.

**Requirements:** BETA-FR1, BETA-FR4, BETA-FR5; BETA-NFR1, BETA-NFR2, BETA-NFR5.
**Dependencies:** 8.1, 8.2, 8.3; use final verified candidate behavior from 8.5–8.6 where applicable.

**Acceptance Criteria:**

- **Given** the actual candidate, **when** description and screenshots are prepared, **then** every feature claim matches that build, screenshots use synthetic records and the established branding, **and** absent features, device data or unsupported platform claims are excluded.
- **Given** the app's dependency and data-flow inventory, **when** privacy/Data safety, ads, app access, target-audience and content-rating answers are prepared, **then** they reflect actual app and OS-owned behavior, including alcohol-related content and user-initiated exports/shares, **and** the founder reviews any required factual/legal declarations before submission. Do not invent an age rating.
- **Given** a privacy-policy URL and support contact required by the selected track, **when** readiness is checked, **then** links are reachable, wording matches the app and the contact works, **and** a public informational privacy page is distinguished from public app distribution; any new public publishing destination is explicitly approved before publication.
- **Given** the private tester list, **when** the welcome instructions and checklist are prepared, **then** they cover the same Google account in Play and the opt-in page, installation/updates, basic save/recall/edit/delete, backup/restore, offline use and concise feedback steps, **and** explain retaining independent backup copies before updates or replacing a record, the beta's known limits and recovery expectations, and that sharing the link does not grant eligibility or authorize broader invitations.
- **Given** Internal testing, **when** Console tasks are assessed, **then** required items are separated from materials prepared for a later listing, **and** production-testing eligibility is not confused with authorization to expand this beta. Tester details remain outside Git.

### Story 8.8: Deliver and verify the invited Google Play beta

As an invited friend,
I want to install and update the beta directly through Google Play,
So that I can test it without developer tools and keep my saved pours.

**Requirements:** BETA-FR1–BETA-FR5; BETA-NFR1–BETA-NFR5.
**Dependencies:** 8.1–8.7 all complete on the selected candidate; private tester account inputs and release-owner final review.

**Acceptance Criteria:**

- **Given** the candidate bundle and all required checks, **when** the release review is presented, **then** the exact app, track, version, artifact, invited audience and outstanding Console decisions are visible, **and** no upload/rollout bypasses mandatory evidence or an applicable explicit action-time confirmation.
- **Given** the approved Internal testing release, **when** it is uploaded and rolled out, **then** only the selected invited Google accounts are eligible, **and** production/open tracks remain inactive; processing/review delay or rejection is reported without claiming delivery.
- **Given** an eligible account and the opt-in link, **when** the app is installed from Play, **then** package/version/signing identity and a concise core-flow smoke check match the approved release, **and** an authorized non-invited-account check proves it cannot join/install the private test. Do not use an unrelated account or broaden the list to obtain a pass.
- **Given** a Play-installed beta containing known synthetic records, **when** a subsequent approved higher-version Play build is delivered to the same small invited scope, **then** in-place update and record preservation are verified from Play, **and** that build independently carries valid candidate evidence; the pre-Play update check alone does not prove Play delivery.
- **Given** successful delivery or a failed rollout, **when** the owner receives the operating handoff, **then** opt-in/support instructions, feedback triage, safe halt/removal-of-access limits, higher-version recovery and remaining issues are documented, **and** invitations are sent only if explicitly authorized; no rollback promise implies forced downgrade or recovery of already deleted local data.
- **Given** completion or interruption, **when** closeout runs, **then** no test helper/capture, temporary credentials, installer, staging bundle or unneeded scratch copy remains, **and** only necessary final build/evidence records are retained with exact paths; merged task worktrees and branches are retired under the existing guardrail.

### Epic 8 dependency order and coverage

8.1 → 8.2 → 8.3 → 8.4 → 8.5 → 8.6 → 8.7 → 8.8. This conservative execution order avoids parallel writes and binds all final checks to the same candidate. A story may finish its bounded deliverable without a future story being implemented; no story before 8.8 claims the beta has reached friends.

| Requirement | Stories |
|---|---|
| BETA-FR1 | 8.1, 8.7, 8.8 |
| BETA-FR2 | 8.1, 8.3, 8.5, 8.8 |
| BETA-FR3 | 8.4, 8.5, 8.6, 8.8 |
| BETA-FR4 | 8.2, 8.7, 8.8 |
| BETA-FR5 | 8.1, 8.2, 8.7, 8.8 |
| BETA-FR6 | Epic 9 reserved for later; intentionally no current story |

No story reopens completed Epics 1–7. Unmerged externally owned deletion is a hard candidate prerequisite, not permission to take over its delivery. Every implementation story gets its own fresh owner and bounded task agents, required reviews, local checks and cleanup through the project loop. Any oversized story discovered at readiness is decomposed with reviewed acceptance/dependency mapping before coding.


### Friends-beta final planning validation — 2026-11-16

Status: **All six validation groups pass; zero open planning checks.** This is planning readiness, not implementation, store acceptance or release authorization.

| BMAD validation group | Result and evidence |
|---|---|
| Requirement coverage | BETA-FR1–FR5 map to the eight Android stories; BETA-FR6 maps to explicitly approved deferred Epic 9, without iOS stories now. All five beta NFRs have implementation/verification owners. The original 49 FR identifiers, nine UX requirements and completed story bodies are preserved. |
| Architecture fit | Existing Expo/React Native app and storage are reused; no new starter, database table, backend, login or telemetry is introduced. EAS store distribution and Play track selection remain distinct. |
| Story quality | Eight bounded stories with 39 Given/When/Then acceptance checks. Required release inputs are recorded honestly; implementation readiness may split any oversized work through the existing reviewed decomposition process. |
| Epic structure | Epic 8 delivers the complete invited Android journey. Epic 9 is a separate deferred platform phase; it does not block Android. Shared privacy/build principles are intentional rather than duplicated implementation. |
| Dependency flow | No forward story dependency. Story 8.3 explicitly prepares a compatible lower-version synthetic baseline for 8.5; 8.8 separately verifies a real Play-delivered update. External deletion delivery and founder account/tester inputs remain named prerequisites, not presumed completed work. |
| Format and saved state | Existing installed `yaml@2.9.0` parsed the frontmatter; ordered story numbering, all acceptance-check forms, retained history and whitespace checks pass. Top-level status is `final` following the founder's final C selection on 2026-11-16. |

Independent validation used a fresh, read-only BMAD validator. Three findings were corrected and rechecked closed: the update baseline, explicit encryption-at-rest evidence, and tester instructions about retaining backups and beta limits. No app/device tests were rerun for this documentation-only change. The passing performance measurements remain unchanged.

DOX: root AGENTS.md points to this continuation and records the approved audience/privacy/phase boundary; no new child ownership boundary was introduced. The temporary story proposal was removed after its approved content was incorporated. Computer Use was released and the founder confirmed no extra pointer/glow remains; no further UI session was opened. The active planning worktree is retained through the normal PR path and retired after a verified merge; unrelated worktrees and primary-checkout edits remain untouched.
