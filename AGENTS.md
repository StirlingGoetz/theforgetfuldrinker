# DOX framework

- DOX is the AGENTS.md hierarchy installed in this repository (source: github.com/agent0ai/dox).
- Agent must follow DOX instructions across any edits.

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## User Preferences

When the user requests a durable behavior change, record it here or in the relevant child AGENTS.md.

- Standing preference: token-optimized operation, recorded as the binding protocol in the section `# Token-Optimized Agent Protocol` below (read caps, truncated test wrappers, concise output, context-resolution hierarchy).
- Standing cost-control preference (2026-09-11, founder): GitHub Actions are temporarily fully disabled during high code churn. Keep workflow definitions outside `.github/workflows/` so no hosted runs start. Local security and configuration checks in the `060-dev-` environment are authoritative during the pause, while GitHub remains in use for pushes, pulls, branches, pull requests, and merge commits. Dependabot configuration remains separate and unchanged unless the founder explicitly pauses it.
- Standing implementation method (2026-09-01, founder; epic approach amended 2026-09-15): `_bmad-output/planning-artifacts/implementation-loop.md` remains the TUI-neutral entry point for Codex or OpenCode. It defines three native agent levels: user-facing epic orchestrator, a fresh story orchestrator using `implementation-loop-story.md`, and fresh non-delegating task agents using `implementation-loop-task.md`. Single-story requests use the same hierarchy; an explicit epic request processes only its approved dependency-ready stories, sequentially, resuming owned work and reporting outside-scope prerequisites without implementing them. The model owns orchestration; `scripts/implementation-loop.mjs` only validates/checkpoints state, packets and structured evidence beneath common Git storage. Before product work, qualify the loop through `scripts/dev/test-loop.sh`, read-only runtime preflight, and a harmless native three-level canary; requalify changed contracts/tools/runtime. Freeze a validated executor-specific per-story route; never silently change executor/model/effort. Retain one BMAD skill per fresh leaf, bounded/cache-stable inputs, durable ownership/retry checkpoints and telemetry, two-layer test design, one initial automation pass, frozen independent review, deterministic packet aggregation/generated evidence summaries, dependency-proven receipt reuse, and targeted revalidation. Readiness splits oversized concurrency-heavy work with reviewed AC/dependency mapping and requires a state-transition table before durability/concurrency ATDD or coding. Validate generated reviewer schemas before return and persistence; allow exactly one fresh formatting replacement without consuming semantic budgets. Run cheap structure/size checks early and the expensive browser/device matrix on the frozen candidate; preserve required post-merge verification and exact release evidence rules. Native stopped-owner/descendant proof is required for replacement; context exhaustion never resets attempts. Post-rebuild preflight checks ownership, tools and loop readiness without automatic repair. Detailed story lifecycle, CI-pause, ten-wave/three-ruling, mobile/release, and optional-retrospective rules remain in the story contract.
- Standing implementation autonomy (2026-09-01, founder): `_bmad-output/planning-artifacts/implementation-loop.md` runs a full epic+story cycle without routine human authorization. A backlog epic is activated by the canonical `bmad-create-story` first-story transition. Every story-introduced HIGH/MEDIUM and consequence-blocking LOW finding is remediated before merge; other LOW findings are advisories. Up to ten completed consolidated remediation waves are allowed, and exhausted remediation or merge bounds fail closed with evidence rather than requesting approval or force-merging.
- Standing strategy (2026-08-20, founder): mobile debug-APK builds run INSIDE the devcontainer via the CI-canonical chain (`expo prebuild --platform android --no-install` → `gradlew assembleDebug`); the Windows host is for emulation/testing only (Android Studio emulator reached over the shared adb bridge `ADB_SERVER_SOCKET=tcp:host.docker.internal:5037`). Project 015 owns only `Pixel_9_Pro_XL_015` at `emulator-5554`; automation verifies both values through the host endpoint and Maestro's loopback bridge, targets the serial explicitly, never manages the shared ADB lifecycle, and routes device/container Metro 8081 through Windows loopback port 8015. Local smoke clears only `com.forgetfuldrinker` app data after ownership proof, then pins the app-scoped React Native server host to `localhost:8081` so every run starts without a retained draft and a wiped AVD uses the owned reverse instead of the stock-emulator `10.0.2.2` default. The image ships JDK/SDK-less by design; build sessions provision OpenJDK 17 + Android SDK (currently `/opt/android-sdk`) on demand.
- Standing preference (2026-08-28, founder): user-facing status reports use EXECUTIVE LANGUAGE — summarized, succinct, jargon-free. Loop/technical terminology stays inside record artifacts; any summary presented to the user is restated in plain business terms.
- Standing release-evidence rule (2026-09-02, founder): complete x86_64 cold-start evidence may satisfy development integrity with an explicit pending/no-compliance-claim result and must not block unrelated story completion. Publish authorization remains fail-closed until a machine-produced result on an explicitly representative ARM target is strictly below 2,000 ms; diagnostic evidence is never relabeled or estimated into qualification.
- Story 4.1 acceptance decision (2026-09-13, founder): Catalog performance qualification is deferred to the tracked pre-release blocker `RQ-4.1` in `docs/catalog-performance-release-requirement.json` and its Markdown companion. Story 4.1 may merge and complete after other required checks pass; subsequent implementation may continue. Preserve failed diagnostics and the strict performance target, report performance as deferred/unverified, and keep release fail-closed until supported representative physical-device qualification is verified. This is not a general waiver for other acceptance or release obligations.
- Standing project-change workflow (2026-09-02, founder): treat the `main` branch and its worktree as read-only for project changes. Create each change on a dedicated short-lived branch in a dedicated Git worktree based on the intended current `main`; preserve unrelated worktrees and edits. Complete verification and the DOX pass there, commit only in-scope changes, push the branch, and open a PR targeting `main`.
- Standing record convention (2026-09-07, founder, Epic-3 retro): a story file's `Status` field is stamped `done` at merge close and verified against `sprint-status.yaml` at retrospective time. A committed ATDD RED scaffold counts as a freeze receipt only after at least one execution (wrapper or probe); never carried committed-but-never-executed as proven.
- Standing merge-observation rule (2026-09-06, founder): on this GitHub Free private repository, supported authenticated branch metadata may prove the enforced protection set empty only when it explicitly reports `protected: false`, `protection.enabled: false`, and empty/off required-status metadata, while the precise rulesets response proves the feature unsupported. Generic endpoint denial never means empty. Derive the expected PR workflow/job set independently from tracked workflow files and the CI contract at the candidate SHA; when `gh pr checks` GraphQL is denied, exact-SHA Actions REST runs/jobs are the equivalent bounded observer. Enabled jobs must appear and succeed; missing, pending, failed, or unknown results fail closed. Tracked GHAS-gated skips require condition and capability proof. Protected or ambiguous branches still require actual rule enumeration; never weaken controls or broaden credentials to obtain a green result.
- Standing editor preference (2026-09-02, founder): keep VS Code extension recommendations disabled. The devcontainer must not install or recommend Kilo Code, Playwright Test for VS Code, or Tailwind CSS IntelliSense.

## Child DOX Index

- `security/AGENTS.md` owns exact-source vulnerability dispositions and patch/lock evidence bindings.
- `.devcontainer/AGENTS.md` owns the reproducible development image, persistent tool state, lifecycle services, published ports, and rebuild verification rules.
- Create child AGENTS.md files when a folder gains its own durable rules (e.g., `scripts/`, `packages/*`, `apps/mobile/`); register each here when created.

## Secrets and PII

- Never commit secrets or personal data, or expose them through logs, generated artifacts, images, or container layers.
- Secret/PII history gates define publishable history as HEAD plus every local branch, tag, and remote-tracking ref. Tool-owned `refs/codex/**` and `refs/t3/**` snapshots are non-publishable internal state and are the only ref namespaces excluded from that boundary.
- Inject credentials at runtime from the host environment, read-only mounts, or a project-scoped named volume. Project automation must not bridge shared credential stores.
- Repository credentials must be least-privilege, restricted to this repository, stored with mode `0600`, and revoked when orphaned. Use provider-supported private/noreply identities for commits.
- Rebuild verification must prove credentials are absent from image history and filesystems while runtime-injected tooling still works.

## BMAD Tooling Contract

- `_bmad/custom/config.toml` owns tracked team-level BMAD answers that must survive installer regeneration. `_bmad/config.toml`, `_bmad/config.user.toml`, `.agents/skills`, `.opencode/commands`, and `*.bak` files are installer-owned or generated state; preserve intentional installer updates, but do not treat generated materializations or backups as durable project configuration.
- `.devcontainer/install-bmad.sh` owns rebuild-time BMAD restoration; its more specific safety and verification rules live in `.devcontainer/AGENTS.md`.

# Token-Optimized Agent Protocol

- Tool Discipline:
  * Never perform full-file reads exceeding 100 lines. Always specify line-range spans targeting relevant function scopes.
  * Execute all test runs exclusively through the project's truncated test wrapper scripts.
  * Inspect localized diffs and targeted log outputs rather than repeating broad repository scans.

- Output Format:
  * Provide executable bash commands, targeted file edits, and unified code diffs only.
  * Omit conversational filler, pleasantries, restatements of instructions, and unsolicited narrative explanations.

## Test wrappers (token-capped, fail-fast)

- Unit: `scripts/dev/test-unit.sh [--render]` — Turbo `node --test` by default; `--render` dispatches the existing Jest/RNTL `test:render` task. It halts on the first failed task. Pass `--filter=<pkg>` for targeted runs; the Story 3.1 render lane is `scripts/dev/test-unit.sh --render --filter=mobile`. The wrapper's `Spec Tests` summary sums anchored per-task reporter totals, preserving equal-named executions across suites/packages without counting diagnostic checkmarks.
- A successful `--render` command is still RED unless Turbo reports positive task totals and the child reports positive authoritative Jest suite/test totals or Node test totals; exit-zero zero-work output is never accepted.
- Integration: `scripts/dev/test-integration.sh` — gates + `scripts/tests/`, halts on first failure.
- The integration CI-behavior arm always runs its deterministic target-job helper matrix. When workflow definitions are active, it then proves a clean scratch PR's CI + Mobile Preview before planting lockfile drift, `minimist`, and `network-probe.ts`; each plant must fail its exact intended job and step, and scratch remote state is cleaned on exit. During the owner-approved Actions pause, definitions remain statically verified under `.github/workflows-disabled/` and the remote-mutation arm stays dormant.
- Mobile workflow-wiring assertions use `scripts/tests/lib/workflow-location.sh` like the shell tests; the owner-approved dormant location remains testable, and mixed active/dormant definitions still fail. Do not restore active workflows just to satisfy a stale test path.
- E2E: `scripts/dev/test-e2e.sh [smoke|android-smoke|arms]` — `smoke` verifies Project 015 and runs only C1 through the host-safe cold-start runner; `android-smoke` explicitly selects the CI-owned ephemeral-emulator runner; `arms` selects store-native arms. CI invokes its owned smoke runner directly.
- Shell smoke startup probes require a successful fresh per-attempt UI capture and read; never reuse `/sdcard/window_dump.xml` after a failed capture. The 120-second settle deadline includes ownership checks, ADB work, and sleeps; clean only each probe's exact temporary path and preserve the real flow's assertions.
- Digest on red: failing test names, expected-vs-received lines, final 35 lines of trace, and detected test counters. On green, detected test and Turbo task/counter lines pass through so run counts stay vacuity-visible (loop-manual no-false-green convention).
- Never loop fix→retest blind: if the 35-line tail lacks the root cause, escalate with `VERBOSE=1` on the same wrapper (full stream to the local log) instead of re-running the whole suite.

## User-facing copy gate

- `scripts/gates/check-externalized-strings.sh` scans production app sources and `packages/ui-native/src` using Unicode letter/number semantics; shared components receive localized accessibility wording from callers and may not own hard-coded user-facing copy.

## Context & API Resolution Hierarchy
1. Local Type Definitions (First Priority): For third-party or rapidly evolving FOSS libraries, inspect installed declaration files (`node_modules/<package>/**/*.d.ts`) to verify exact exports, parameters, and type signatures before writing code.
2. Local Workspace Artifacts: Check existing schemas, types, and module contracts in the repository.
3. Graceful Remote Retrieval: If documentation is missing locally, query the Context7 MCP server or fetch targeted `llms.txt` / `llms-full.txt` endpoints for pre-condensed markdown documentation.
4. Raw Web Scraping (Strict Fallback): Fetch standard web pages only as a last resort. Extract and ingest only the relevant API section—never dump full HTML pages or navigation trees into the context window.

## Mobile flavor capture contract

- `apps/mobile/src/data/flavor-options.ts` validates the bundled lexicon and owns the active selectable projection. Starter order follows public `FLAVOR_STARTER_10`; family order follows `FLAVOR_FAMILIES`, with artifact order inside each family. Retired tags never become choices.
- `apps/mobile/app/log/new.tsx` owns one local flavor-ID selection across starter/family presentations. Type-dependent resets do not clear flavors; expansion is synchronous and introduces no persistence or network work. The expander keeps visible `(+ more)` copy, uses a localized contextual accessible name, and hands screen-reader context to the first revealed family through the page announcement serializer only after the false-to-true expansion has committed. Preserve the adapter and composed flavor acceptance suites through the existing unit/render wrappers.

## Derived entry naming contract

- `packages/domain` owns pure read-time identity precedence only. `EntryNameInput` requires a nonblank display-ready `typeLabel` and a caller-owned `fallbackTemplate` containing `{type}`; optional identity facts accept omitted, `null`, or explicit `undefined` absence.
- Localized callers own complete visible fallback wording, including the English `Untitled {type}` template. Domain code replaces every `{type}` token literally and owns no visible-language copy, storage-key formatting, persistence, or I/O; defensive runtime checks reject malformed dynamically sourced inputs.

## Source dependency mitigation contract

- The root pnpm graph pins both retained js-yaml majors to their first GHSA-2883-xcg3-v3hh fixes (3.15.2 and 4.3.2) and forces BMAD's csv-parse transitive to the first GHSA-8cw4-87c7-c6xx fix (7.0.2). Preserve the empty-merge budget, duplicate `__proto__` column, and ordinary BMAD CSV/YAML regressions with changes to these overrides.
- Root XML parser overrides stay within the existing 0.8 and 0.9 series; the seven-day hold remains enforced.
- Root `js-yaml` 3.x and 4.x consumers resolve to patched 3.15.2 and 4.3.2 releases, and BMAD's `csv-parse` 6.x request resolves to patched 7.0.2. Retain the exact overrides and the source-security regression suite until every upstream requester has moved beyond the vulnerable ranges.
- The root pnpm graph binds the image-size 1.2.1 mitigation through `patchedDependencies`, preserving the decode-uri-component patch. Keep malformed-input and normal-image/XML regressions with changes to these dependencies.
- Existing dated image-size OSV/pnpm ignore entries are not renewed by the patch alone. Revalidated 2026-09-12 (still no fixed upstream release) and renewed to 2026-12-12 on a 90-day cadence; evidence lives in `docs/security-remediation/image-size-revalidation-2026-09-12.md`, and the VEX-consuming scanner migration that would retire the dated halves is deferred-with-trigger in `docs/ci-cd.md`. The source OpenVEX document requires explicit Project 016 consumption and may not be applied to unpatched main/runtime state.

## Intensity acceptance contract

- Story 3.6 acceptance uses normalized `[0, 1]` positions and explicit `null`; zero and answered midpoint must remain distinct from unanswered in shared capture/read/edit behavior and capture projection.
- Preserve the shared and composed intensity render suites through the mobile render wrapper and the production-projection/real migrated SQLite suites through the mobile Node wrapper. Database evidence must select stored values, SQL types and null predicates; component simulations do not establish native scrolling or spoken-output evidence.

- `BipolarSlider` is a public controlled capture/read/edit primitive. Callers own endpoint and accessible wording; read mode has no interaction handlers. Track width is measured, native local coordinates produce clamped positions, stationary taps commit on release, and vertical movement yields without answering. Native scrolling/spoken output remain separate evidence boundaries.
- Capture owns independent `IntensityState` values and consumes `projectIntensity` for explicit nullable entries fields. Type/origin/identity/flavor interactions do not reset these values; no draft/save work is introduced. English intensity templates remain string-table values.

## Catalog listing contract

- `apps/mobile/src/data/catalog-read.ts` owns the single parameterless Catalog batch read and validates its row boundary. SQL order is `activity_at DESC`, then `logged_at DESC`, then `id ASC`; presentation never exposes `activity_at` and never performs per-row store access. The boundary is widened additively (Story 4.2) with validated nullable `notes` and `flavor_tags` (JSON text parsed defensively; already-parsed string arrays accepted for the projection re-parse; malformed rows reject exactly as 4.1).
- `apps/mobile/src/data/catalog-search.ts` owns the pure, copy-free, store-free in-memory search matcher (`filterCatalogRows`, `truncateCatalogQuery`, `CATALOG_QUERY_MAX_LENGTH = 120`): NFD + mark-strip + case-fold on both sides, substring containment over the display-ready scope only (`name_override`, `distillery`, `expression`, type label, Origin label, flavor labels, notes — never raw ids/slugs, Verdict words, or `activity_at`), literal `%`/`_`, degenerate queries never throw, and the result is always an order-preserving prefix of the authoritative sequence. Display mappings (`typeLabels`, `originLabelFor`, `flavorLabelFor`) are injected by the page; verdict-filter composition (4.3) and query persistence plus no-results copy (4.4) stay out.
- `apps/mobile/app/(tabs)/catalog.tsx` owns the pinned page-local search field: externalized placeholder/accessible-name/clear/glyph copy, the 120 cap enforced twice (TextInput `maxLength` plus defensive state truncation), the conditional ✕ that empties the field, restores the filter-only list, and dismisses the keyboard, and page-local query state only. Filtering rides the already-read batch — no SQL predicates, no re-query per keystroke, no debounce, no submit, no spinner; a zero-match query renders the 4.4 no-results state (frozen copy below), never invented copy. Existing display-projection, ID-only doorway, focus re-read with stale suppression, and callback-stability clauses below still hold with an active query.
- `apps/mobile/app/(tabs)/catalog.tsx` owns the pinned verdict-filter chip row (Story 4.3): page-local `Verdict | null` state (default `null` = "All" on every fresh mount; no persistence, route param, or serializer — continuity is 4.4's), the page-local "All" chip (visible externalized word, distinct "Filter: All" accessible name, `accessibilityState.selected` true exactly when null) beside the shared `VerdictSelector` consumed UNMODIFIED in `mode="filter"` with four caller-owned icon-only options (locked NFR-8 icons 👎 😐 👍 ⭐ in `Disliked · Fine · Liked · Loved` order, empty visible word, "Filter: {Verdict}" SR names from the string table). The page owns the toggle (`re-tap active → null`; "All" clears); the component fires `onSelect` on every tap and owns no toggle logic. Filter application is instant in-memory single-select AND-intersection with the query inside `visibleRows` over the already-read batch — exact `verdict` string equality (no normalization/hidden criteria), order-preserving prefix, and the no-filter/no-query path returns the `rows` array identity unchanged. No announcement utterance for chip taps — control state is the only exposure; zero-match filters stay calm (the 4.4 no-results state owns the frozen copy and recovery CTA below). Callback stability, harness path, ID-only doorway, and `(tabs)` chrome are unchanged with an active filter.
- `apps/mobile/app/(tabs)/catalog.tsx` owns FR-16 session-scoped continuity (Story 4.4): query text, verdict filter, and the captured scroll offset live in page-local memory (`useState`/refs) that survives doorway drill-in round trips because the tab screen stays mounted. The offset is captured by one referentially stable `onScroll` into a ref (never state); the tab-top-scroll callback zeroes that ref so the newest explicit re-tap wins; restoration fires only on a return focus, only after the stale-suppressed re-read commits, and never during authorized trials, read-error, or with an empty list (native clamping is the acceptable "exact"). Nothing persists — no storage, route param, context, or serializer: a relaunch/fresh mount starts empty query, `null` filter, scroll top by construction.
- `apps/mobile/app/(tabs)/catalog.tsx` owns the FR-17 four-state matrix (Story 4.4) as derived presentation state with strict precedence read-error > empty-catalog > no-results > populated/active-query. The empty-catalog and no-results arms gate on a monotonic page-local first-read-landed flag set at the first read commit (success OR failure): before it lands, the uninitialized rows never paint a false empty-state — the page is the bare mounted list exactly as 4.1 (no spinner/skeleton/RefreshControl/toast); the flag never resets, so return-focus re-reads hold previous rows until the suppressed commit. The empty-catalog heading carries `accessibilityRole="header"` (byte-exact copy unchanged). No state transition mutates the controls (only the ✕, the re-tap toggle, and [Clear search & filters] clear them); the FlatList stays mounted in every state, and a failed read drops stale rows instead of showing them beside the error (pinned by C05/U01 row-and-list oracle). No-results renders the frozen `catalogNoResultsBody` plus [Clear search & filters] (own key, never `catalogSearchClearLabel`) whose one tap clears query AND filter AND keyboard AND scroll-to-top with no re-read and no announcement (C03 pins the captured-offset zero via a non-zero fireScroll plus the exact `{offset: 0, animated: false}` and U02-shaped restore probe). Empty-catalog renders the frozen heading/body, [Log a pour] as the `cta-button` empty-state variant (`catalogEmptyLogCta`, byte-identical to `logActionLabel` but a distinct control with its own key) → `/log/new`, and the quiet `catalogEmptyRestoreLink` → exactly `/settings` (navigation only, no params, no restore UI). A read failure renders the shared `QuietError` consuming the existing `errorStoreRead`/`errorStoreReadAction` pair (never re-added); [Try again] is exactly one user-initiated re-read (no auto-retry), and `ERR_STORE_READ_FAILED` is never rendered. No loading state, no pull-to-refresh, no skeleton, no toast anywhere.
- `packages/ui-native/src/components/cta-button.tsx` is the tenth DS component (Story 4.4; DS hub §321): copy-free (caller-owned label; SR label = visible label), exactly two variants — `empty-state` (centered below the statement) and `page-action` (in-flow) — token-styled amber fill with the `onAccent` label, ≥44pt/48dp target, exactly-one-primary-per-screen usage rule, no icons/urgency/extra variants. Catalog's empty state is its first use; the page-action variant awaits its 5.1 consumer.
- `apps/mobile/app/(tabs)/catalog.tsx` owns display projection and the page-local virtualized row. It supplies display-ready Spirit Type labels and localized fallback wording to `deriveEntryName`, formats the original `logged_at` date in UTC, preserves unknown nonblank types verbatim, exposes one ID-only row doorway, and re-reads once per focus with stale-result suppression.
- Catalog keeps `FlatList` row-render, key, and momentum callbacks stable across query-only trial updates; changing a debug run token must not reconcile prepared cells or repeat display projection during the measured scroll.
- Native Catalog marker polling reads only `ReactNativeJS` messages, matches complete raw messages, drains the ADB producer, and preserves producer failures. Each wait owns one 120-second wall-clock budget, passed down to each ADB call. Never use early-exit `grep -q` in its pipefail readiness pipeline; retain `test-catalog-native-markers.sh`.
- Catalog performance receipts use the public Story 2.6 fixture/frame/judge contracts. Missing native target or frame prerequisites remain `PRECONDITION-MISSING`; component output and synthetic series never establish native 60 fps, assistive-technology, or representative-ARM evidence.
- Preserve `catalog-performance-story-4-1.json` as immutable retained history for RQ-4.1. New native runs write `catalog-performance-story-4-1-current.json` and validate that output explicitly with `--require-native --receipt`; a diagnostic run must never replace the retained pin.
- `check-catalog-performance.sh` separates development integrity, strict native diagnostics (`--require-native`), and release qualification (`--release`). Only the explicit open `RQ-4.1` decision permits the exact retained failing diagnostic to satisfy development integrity; it never satisfies native or release qualification. Keep the dormant release workflow's Catalog check before publish and retain the independent cold-start release gate.
- The Story 4.1 native performance path is `scripts/dev/test-e2e.sh catalog-performance`: each of three trials clears only the owned app store, uses the explicitly authorized empty-store seed, proves the reread 512-row projection, settles initial virtualization, then triggers one bounded app-native animated Catalog scroll. Android `gfxinfo` IntendedVsync timestamps bounded by exact app BEGIN/END markers are the whole judged series; the rendered/profile census permits only Android's single live extra row and never removes an in-bound timestamp. Every trial must independently pass mean `< 1000/60 ms`, and `check-catalog-performance.sh --require-native` enforces strict receipt shape plus reachable relevant-path byte-equivalent provenance. Only `Pixel_9_Pro_XL_015` at `emulator-5554` is accepted; absent prerequisites retain a zero-frame `PRECONDITION-MISSING` receipt and no native claim.

## Entry detail read-view contract

- `apps/mobile/src/data/entry-detail-projection.ts` owns the pure display-ready projection for the entry detail read view (catalog-projection precedent): store-free/RN-free/copy-free — localized type labels, the `Untitled {type}` fallback, the frozen `Logged {date}` template, and origin/flavor label resolvers are injected options. Identity precedence is consumed from the domain owner (`deriveEntryName`); the locked date composes UTC day + short month + full year behind the injected template (never local time, never the catalog row's day+month form, never relative). Presence is the stored truth — per-section AND per-slider, explicit `null` is absence (never a midpoint), zero is a value; unknown/retired flavor ids render verbatim in stored order; price passes through with no formatting opinions; defensive parse sends malformed optionals to absent and an unparseable `logged_at` (or blank type / verdict outside the locked vocabulary) to the unreadable-row `null` (the placeholder shape — the full-page error surface stays 4.6's).
- `apps/mobile/app/entry/[id].tsx` owns the complete fresh read view body over the shipped 2.4 doorway, consumed UNMODIFIED: ID from route params only, `useFocusEffect` mount/param-change/focus-return re-reads with `cancelled` stale suppression, `DrillInHeader` back chrome, and the not-found placeholder arm until 4.6. The found-row body renders ONLY current truth per open: identity block first (decorative verdict icon + word via `VerdictSelector mode="display"` — the display branch composes ONE merged accessibility element per option on the chip-group read-mode precedent: the verdict word is the accessible name, the icon/word children are `accessible={false}` and never separately traversable, and the read-only element announces no selection state; capture/filter behavior stays byte-unchanged; name `text-3xl` bold wrapping, `text-2xl` the only permitted reduction, never truncating; type · origin; UTC date), then conditional sections in verification order — "What I tasted" (`ChipGroup mode="read"`, one grouped non-interactive list, verbatim retired ids), "How intense" (one `BipolarSlider mode="read"` row per present value; plain-language SR position composed exactly as capture via `logIntensityCloser`/`logIntensityMidway`; never percentages, never "adjustable", `logIntensityUnanswered` unused), "My notes" (author line breaks preserved), "Details" ("Price paid" label left, value right, currency as entered). Absent = absent — no empty furniture, no CTAs, no spinner, no actions, no error surfaces (4.6), no announcements; one scroll container (UX-DR4); OS font scaling never disabled.
- Frozen copy: the six additive cells `entryDetailTastedLabel` ("What I tasted"), `entryDetailIntensityLabel` ("How intense" — WITHOUT the question mark, distinct from capture's `logIntensityLabel`), `entryDetailNotesLabel`, `entryDetailDetailsLabel`, `entryDetailPricePaidLabel`, `entryDetailLoggedTemplate` ("Logged {date}"); slider endpoint and plain-language templates are consumed, never re-added; verdict words/icons are the locked NFR-8 set consumed from the domain/page precedent, never re-declared; `entryDetailPlaceholderBody` keeps its production consumer until 4.6. Preserve the Story 4.5 ATDD freeze suites through the mobile Node and render wrappers; native assistive-technology traversal, 130% device scaling (4.5-B01), native spoken output, and representative-ARM evidence stay pending/no-claim.

## Draft continuity & discard contract

- Story 3.8 pins the draft payload projection: user-entered values only with omit-when-unset semantics and fixed key order; an all-unset form serializes to the empty payload `{}`; parsing is tolerant (missing keys, explicit nulls, unknown/retired ids, malformed payloads never crash and resolve to unset/verbatim analogues); the dirty/content predicate agrees with the read seam's resumable-payload rule and is never derived from presentational state.
- Restore is verbatim and silent: persisted values apply exactly once on mount through the read seam; preselection, dependent reset cascades, and every announcement effect stay gated to user-initiated transitions; user input landing before the async mount read wins over the stale restore.
- Persist-on-interaction rides the existing ≤500 ms trailing-edge draft scheduler with background/unmount boundary flushes; identical payloads never re-schedule and the last payload wins.
- The ✕ exit and both OS back paths gate the same arms: empty exits immediately; dirty shows the frozen confirmation ("Discard entry" label; "Discard this entry?" / Keep / Discard — Keep safe, Discard destructive); the discard path delivers-or-cancels the pending payload, sequences the singleton delete through the single-writer queue, and suppresses further scheduling and the unmount flush, so a pending or in-flight write can never resurrect a cleared row. That suppression is scoped to the discarding session: `DraftRuntime.discardDraft()` also resets the scheduler's delivered-payload tracking (the delete empties the row, so nothing is persisted anymore), and each screen mount opens a draft session via `DraftRuntime.beginDraftSession()`, re-arming the seam so persistence works for every session after a Discard within one boot. The draft row is cleared only by explicit Discard or 3.9's save; draft write failures stay silent, observed, and counted.
- Preserve the Story 3.8 ATDD freeze suites through the mobile Node and render wrappers; the `draft-payload.ts` RED scaffold is not production behavior and must be replaced, not extended. Device-kill/relaunch (J6) holds machine receipts from the 2026-09-07 E3-A2 consolidated device pass (`_bmad-output/test-artifacts/verification-epic3-device-pass.md`); native assistive-technology and representative ARM evidence stay pending/no-claim obligations outside the wrappers.
- Story 3.9 capture-save contract: the verdict tap IS the save — one FIFO transaction on `StoreRuntime.writeQueue` (entry INSERT with identity columns only, read-time naming never stored; draft singleton DELETE via `buildDraftDeleteStatement`), after deliver-or-cancel of the pending payload and save-session suppression via the additive `DraftRuntime.suppressForSave()` (same session-scoped semantics as discard; `beginDraftSession()` re-arms). EVERY failure in the BEGIN→INSERT→DELETE→COMMIT window leaves the shared connection clean: the still-open transaction is rolled back best-effort (a failed rollback never masks the original error; a BEGIN failure has nothing to clean) and raises `ERR_ENTRY_WRITE_FAILED` as the page's ONLY error (inline Quiet Error, frozen `errorEntryWriteLog` copy; verdict-tap and additive "Try again" retry the held write). An explicit user Discard always wins over an in-flight save: the save pipeline consults the page's discard probe (cancels pre-enqueue; an already-enqueued transaction skips at job start) and `DraftRuntime.discardDraft()` always delivers its singleton DELETE even when a save armed the suppression first. Every reachable save outcome is announced through the page announcement serializer, outcome-distinct: the failure speaks the frozen `errorEntryWriteLog`, the success speaks the `logVerdictSavedMorph` confirmation; the saved verdict button exposes the caller's saved copy as its accessible name with a disabled accessibilityState (chip-group precedent). Navigation gates on the tapped button's morph settle (`onSavedMorphSettled` — the spring completion callback; fired immediately on the reduced-motion instant swap), preserving morph(4)→navigate(5); the reduced-motion pin is proven at the `Animated.spring` seam, not inferred from end-state text. The unset-type save decision: `composeSaveInput` guarantees a nonblank type — a verdict-only tap records the sanctioned `other` vocabulary id (never a blank value the read-time naming contract would reject); 4.1 needs no blank-type special case. The shared `VerdictSelector` (`packages/ui-native`) is copy-free with the full capture/filter/display/edit matrix; the ✓ Saved morph is the page's only animation and degrades to an instant swap under prefers-reduced-motion. Preserve the 3.9 freeze suites through the mobile Node/render wrappers; the device budget (E3-R8/B01) holds machine receipts from the 2026-09-07 E3-A2 consolidated device pass (`_bmad-output/test-artifacts/verification-epic3-device-pass.md`; ARM representative-target rule untouched, publish stays fail-closed); native assistive-technology, on-device morph frame timing (OB-4 lineage), and representative ARM evidence stay pending/no-claim.
