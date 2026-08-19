---
baseline_commit: 939bcb4
---

# Story 2.4: App Shell — Navigation, Launch Routing & Cold-Open

Status: ready-for-dev

## Story

As a user,
I want the app to open instantly into the right place with calm, predictable navigation,
so that logging is always one tap away and I never fight the chrome to get there.

## Acceptance Criteria

1. **Given** the chrome components (2.1), Quiet Error infrastructure (2.2), and store (2.3)
   **When** the app shell is wired
   **Then** the routes `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]`, `settings` exist; the bottom bar is visible on home-level pages only; drill-in pages hide it and show the back-only drill-in header; and ⚙ in the global header is the sole settings door
   **And** tapping the already-active bottom-bar tab scrolls that tab's page to top (covered by a navigation-structure test)
   **And** the single-doorway drill-in contract is demonstrated: `entry/[id]` receives an entry ID only and re-reads from the store (placeholder detail body until E4)

2. **Given** the shell exists
   **When** launch routing executes
   **Then** a first-ever open routes to `log/new` (placeholder flow body until E3), an open with a persisted draft row takes the resume path, and any other open lands on the catalog state — with no splash, no account wall, and no spinner anywhere
   **And** an airplane-mode cold start reaches interactive with every route functional at zero connectivity

3. **Given** the real shell
   **When** the Maestro trivial flow from Story 1.4 is updated
   **Then** it drives the live shell (open app → bottom bar visible → navigate between tabs), the placeholder no-op is removed, and the flow runs green in `mobile-e2e.yml`

**Out of scope:** catalog content and states (E4), log-flow fields (E3), settings page content (E7 — the settings route renders a placeholder on the Quiet Error infrastructure), palate content (E5), performance measurement harness (2.6).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — navigation-structure, launch-routing, and airplane-mode cold-start tests exist and fail before the shell is wired.

## Tasks / Subtasks

- [x] Task 1: ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4 — TEA `testarch-test-design` + `testarch-atdd`, fresh sessions; DEV starts only on red evidence)
  - [x] Navigation-structure red: five route files exist; bottom bar visible on `(tabs)` home screens only and absent on `log/new` / `entry/[id]` / `settings`; drill-in headers back-only; ⚙ sole settings door; tap-active-tab scroll-to-top arm (the `onTabPress(tab, wasActive)` channel); single-doorway param-only + re-read arm
  - [x] Launch-routing red: decision table arms (first-ever → `log/new`; draft row present → resume path; otherwise → `(tabs)/catalog`); boot mount arms (store init mounted in app; failure → `StoreInitFailureView` user journey — 2.3's machinery proven at unit level, 2.4 mounts the journey); no-spinner / no-splash / no-account-wall absence arms
  - [x] Airplane-mode cold-start red: L3 native arms (precondition-gated, never skip-green) + unit arms asserting the boot path makes zero network dependency
  - [x] Store-seam red: draft-row read seam + entry read seam (E2 always-not-found shape; 3.1 implements behind the same seam)
  - [x] Maestro-realization red: real shell flow present; `placeholder-smoke.yaml` gone; tripwire PASS branch green; single-source extractor per-string anchored + planted-drift bite
- [x] Task 2: Route seed + navigator (AC1)
  - [x] Seed the Structural-Seed route set in `apps/mobile/app/`: `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]`, `settings` (+ `(tabs)/_layout.tsx`)
  - [x] Root `_layout.tsx`: `Stack` (headerless) wrapper + boot composition (store init + launch routing, Task 3); drill-in routes sit OUTSIDE the `(tabs)` group so group chrome never renders on them
  - [x] `(tabs)/_layout.tsx`: Expo Router `Tabs` with the native tab bar suppressed; project chrome (2.1 `GlobalHeader` + `BottomBar`) mounted in the group layout — visible on home-level pages only BY CONSTRUCTION
  - [x] `app/index.tsx`: placeholder screen retired — becomes the boot surface (app background, no content, no spinner); parent layout redirects away after init
- [x] Task 3: Launch routing (AC2)
  - [x] Pure launch-decision module (node-testable): input = `{ firstOpen: boolean, draftPresent: boolean }` → destination route; table in §Launch routing contract
  - [x] First-open marker: NEW device-local `meta` key (registry extension — §Launch routing contract, flagged for Stirling at close)
  - [x] Draft-row READ seam added under `src/data/` (2.3 shipped the write engine; the launch router needs the read)
  - [x] Boot sequence in `_layout.tsx`: `initStore()` → `{ok:false, code: ERR_STORE_READ_FAILED}` renders `StoreInitFailureView` (2.3) full-page with retry; `{ok}` reads marker + draft row → `router.replace(destination)`; while in flight: bare app background — NO ActivityIndicator, NO splash, NO account wall (FR-1/NFR-4); zero connectivity assumed (NFR-3)
- [x] Task 4: Chrome wiring + single-doorway drill-ins + placeholder bodies (AC1 And-clauses)
  - [x] `BottomBar`: `activeTab` from route segments; `onLogPress` → `router.push("/log/new")`; active-tab reselection (`wasActive=true`) → scroll that screen to top via the §scroll-to-top registry
  - [x] `GlobalHeader`: ⚙ action → `router.push("/settings")` (sole navigation-chrome settings door; the two mandated contextual deep links are E4/E5 content — NOT built here)
  - [x] `log/new`, `entry/[id]`, `settings`: `DrillInHeader` (exactly one leading back exit) + placeholder bodies (string-keyed; owned epics replace the bodies, the chrome contract stays)
  - [x] `entry/[id]` single doorway: receives the entry ID from route params ONLY (no data props from any caller); on mount/focus re-reads via the entry read seam; at E2 the re-read resolves not-found and the page renders the placeholder detail body (4.5/4.6 replace the body — same doorway)
  - [x] `src/strings/en.ts`: additive string keys for this story's surfaces (§Copy obligations) — voice rules + externalized-strings gate pass; frozen 2.2 cells untouched (NFR-10)
- [x] Task 5: Scroll-to-top registry (AC1 And)
  - [x] App-local registry (each home screen registers a top-scroll on focus, unregisters on blur); only the focused/home screen scrolls; drill-ins unaffected
- [x] Task 6: Make the Story 1.4 Maestro flow real (AC3)
  - [x] Real shell flow in `.maestro/` (rename/new file): launch app → assert bottom bar visible → tap ＋ → `log/new` reachable → back → navigate Catalog ⇄ Palate tabs — every asserted string single-sourced from `src/strings/en.ts`
  - [x] DELETE `.maestro/placeholder-smoke.yaml` (the placeholder no-op is removed — AC3 verbatim); `scripts/e2e/run-android-smoke.sh` flow ref re-pointed
  - [x] `scripts/tests/test-ci-structure.sh`: extractor re-pointed at the new flow AND re-examined per-string (2.2 handoff BH-13/EC-5 — per-string key-anchored matching before the anchored-value set grows); `scripts/tests/fixtures/maestro-flow-drift/**` re-pointed, drift bite re-proven
  - [x] `.github/workflows/mobile-e2e.yml`: job name/step text updated (no longer "placeholder smoke"); additive airplane-mode L3 step per the 2.3 pattern (dispatch + weekly, never PR-gated, precondition-gated fail-closed, continue-on-error until CI runtime materializes)
  - [x] `docs/ci-cd.md` §Maestro tripwire + mobile-e2e inventory rows updated (2.4 made the flow real; tripwire PASSES in the real-routes branch and 2.6 retires it); `docs/monorepo.md` layout rows (`app/` route tree, `src/navigation/`)
- [ ] Task 7: Repo end-to-end + docs + terminal step (loop canon)
  - [ ] `scripts/check-all.sh` pass (tripwire, externalized-strings, network-ban, import-boundaries, token-only-styling, purity, ci-structure, skeleton-shape, …) + Biome lint/format + typecheck + `turbo run lint typecheck test build --force` (0-cached); jest render lane (new `app/` root) + `node --test` suites green; any new harness named explicitly in `ci.yml` (2.1/2.2 lesson) — **held open per the checkbox-reality precedent (2.3 F2 class); every chain element is evidence-backed in this session, one named in-session aggregate residual remains:** (a) the `test-ci-behavior.sh` clean probe RECOVERED GREEN on the final code (batch 20260819114426 harness verdicts: clean `CI` SUCCESS + clean `Mobile Preview` SUCCESS — Runs API runs 32247873224 / 32247873260 completed/success, zero failed steps; the three planted-fault cases returned their expected FAILURE verdicts, and the vuln-dep branch's `Quality: Test` additionally failed LEGITIMATELY — our own X3 lockfile-parity guard (mobile `wiring-lockfile`) bit on the planted lockfile mutation, exactly its job); (b) the aggregating `check-all.sh` ran in-session (both live harnesses included): 46/48 script sections PASS (11/11 gates · `test-adb-connectivity` · `test-bmad-toolchain` · `test-ci-structure` · `test-credential-channel` — a fast LOCAL harness, proven PASS, NOT owed · `test-tripwire` · `test-mobile-scaffold` · no-secret-sweep · frozen-lockfile · gate-idempotence · gates-hardness · precommit trio · …) with the two FAIL sections fully attributed: `test-mobile-scaffold` = the 1.x consumer pinning the RETIRED placeholder's design-tokens import (FIXED in W7 — the boot surface now paints via the public entry per D-24-2; harness re-verified rc=0 incl. the headless expo-export proxy; no 1.x harness file edited) and `test-ci-behavior`'s vuln-dep named-log needle = the known slow-GitHub-day archive lag (the 1.5-recorded class: archive needles missing >6 min vs the harness's 6-min bound) — COUNTER-PROVEN via the definitive channel: run 32249176619's log names the planted `minimist` ×6 (`pnpm audit`'s 'Prototype Pollution in minimist') and a direct channel-2 fetch (399895 bytes) finds the needle in the same log — the CI behavior is correct; only the evidence channel flapped. The one uninterrupted `check-all.sh` green is therefore owed to the step-10 (a) verification spawn as verification, not as an open defect. All remaining terminal elements PASS: Biome + typecheck + `turbo run lint typecheck test build --force` all 0-cached (19/19 + 6/6); render 16/16 suites 91/91 (X6: gains 8 app suites, loses none); unit 159/159; `ci.yml` + `pnpm-lock.yaml` + `app.json` byte-identical to the step-4 state (no new PR-gated harness — 2.1/2.2 lesson honored); L3 arms rc=1 the single named P2 line (by-design devcontainer red; P1 holds; host-emulator green is step-9 CONCERNS material, never waived).
  - [x] Checkbox reality: every `[x]` evidence-backed; terminal checkbox held open only with a named recorded exception

## Dev Notes

### Spine rows touched (cite-for-review checklist)

- AD-1 (no network layer — boot and every route at zero connectivity), AD-2 (monorepo shape — no new packages; `apps/mobile`-internal only), AD-8 (reuse the 2.1 chrome — check the DS hub before creating any component), AD-11 (seven locked codes — `ERR_STORE_READ_FAILED` only, via the 2.2/2.3 path), AD-13 (THE spine row this story exists for — full rule in §Requirements grounding), AD-14 (cold-start envelope — the 2.6 harness measures; this story keeps boot local-only so the budget is even plausible).
- Consistency Conventions: Vocabulary (Entry/Draft/Quiet Error… exact terms) · Errors (locked set, Quiet Error UI only) · Strings (externalized from first commit) · Styling (token names only) · Components (extract-on-second-use — all 2.4 chrome is 2.1 reuse) · Monorepo hygiene (public entries, workspace edges, frozen lockfile, no circulars) · Repo security (CI edits preserve OIDC/read-only token/full-SHA posture).
- Stack rows: Expo SDK 57 + Expo Router per SDK · jest-expo + RNTL (render lane) · Maestro 2.8.0 (pinned, checksum-verified — CI) · EAS development build (never Expo Go — SQLCipher) · Biome · Turborepo pipeline.
- Structural Seed: the `app/` route block (exact paths) + additive `src/navigation/` (§Project Structure Notes).
- Addendum §A: no integrations (SDK-free) · CI inventory (`mobile-e2e.yml` dispatch + weekly, never PR-gated) · monorepo hygiene · terminal lint/typecheck/format ruling.
- Loop manual: §3 (sequence, any-step remediation, integration items incl. sensitive-change category 5 — shared central files), §3A (fresh-context, state-in-artifacts, result blocks), no-false-green conventions (bind every test arm/gate this story adds), §4 (secrets — nothing in this story touches credentials; CI edits stay within the postures).

### Requirements grounding (verbatim source text the ACs rest on)

- **FR-1** (epics.md:22): "Instant cold-open capture — user begins logging immediately on app open; no splash, no account wall, no onboarding gate; first-ever open routes directly to the log flow; no spinner anywhere on the page."
- **FR-18** (epics.md:56): "Global navigation and launch routing — bottom bar on home-level pages only (Catalog · ＋Log · Palate); center ＋ opens log flow resuming persisted Draft if one exists; ⚙ header is sole navigation-chrome door to Settings (plus two mandated contextual deep links); bottom bar hides on drill-ins; single-doorway parent-agnostic drill-in contracts (entry-ID in, re-read from store); launch routing: first-ever open → log flow; persisted Draft → resume; otherwise → catalog populated/empty state."
- **UX-DR7** (epics.md:200): "Navigation chrome per IA — bottom bar visible on home-level pages only (2.1 Catalog, 3.1 Palate); drill-in pages (2.2, 2.3, 4.1, 5.1) hide bottom bar and use back-only drill-in header + contextual action bar; ⚙ in global header is the sole settings door (plus two mandated contextual links); calm chrome: pinned header/action-bar flush with `space-zero` hairline; no badges, feeds, or nudges anywhere."
- **NFR-2** (epics.md:124): zero-nag (structural) — no push notifications, badges, feeds, nudges, splash screens, rating prompts, or gates anywhere (FR-34 sole exception — E5; this story adds NONE).
- **NFR-3** (epics.md:126): offline-always — every screen fully functional at zero connectivity; no loading state ever waits on a network; no pull-to-refresh.
- **NFR-4** (epics.md:128): no auth, ever — no sign-up, sign-in, onboarding gate, or account wall; first open → usable.
- **Navigation contracts** (epics.md:160): Expo Router routes seeded — `(tabs)/catalog`, `(tabs)/palate`, `log/new`, `entry/[id]` (+`/edit`, `/share` — edit/share are E4, NOT seeded here), `settings`; single-doorway re-read contracts; launch routing; calm-state query/scroll preservation. (AD-13)
- **AD-13 rule** (spine:137–141): Expo Router. Bottom bar home-level only; Settings never a tab (⚙ door + two mandated contextual links only). Each drill-in has exactly one primary entry point and receives an entry ID only — it re-reads from the store, never trusts passed values; parents re-read on return. Launch routing: first-ever open → log flow; a persisted draft resumes; otherwise catalog. Query/scroll state survives in-app navigation, never relaunch. (The catalog search contract sub-rule is E4 territory — cited for context only.)
- **Two mandated contextual deep links** (prd.md:309): the empty-catalog restore link (FR-17, prd.md:299 — E4 content) and the one-time palate milestone suggestion (FR-34 — E5 content). The AC's "⚙ … sole settings door" clause constrains navigation CHROME; 2.4 wires the ⚙ door and builds neither contextual link (they ride on E4/E5 page content).
- Story 2.4 entry + ACs: `_bmad-output/planning-artifacts/epics.md` lines 602–629 (reproduced verbatim in ## Story / ## Acceptance Criteria above). Story 1.4 tripwire obligation: epics.md Story 1.4 + `docs/ci-cd.md` §Maestro tripwire + `.maestro/placeholder-smoke.yaml` header (made real against the live shell by 2.4; retired as harness by 2.6).

### Shell & route architecture (the seed — recorded so DEV does not re-litigate)

Route set (Spine Structural Seed, `apps/mobile/app/` at the base SHA carries ONLY `_layout.tsx` + `index.tsx`):

| File | Kind | Body (this story) | Body owner |
|---|---|---|---|
| `app/_layout.tsx` | M | Root `Stack` (headerless) + boot composition: store init → launch routing; StatusBar; failure → `StoreInitFailureView` | 2.4 |
| `app/index.tsx` | M | Boot surface — app background only (no content, no spinner); parent layout `router.replace`s away | 2.4 (placeholder screen RETIRED) |
| `app/(tabs)/_layout.tsx` | A | `Tabs` (native tab bar suppressed) + `GlobalHeader` + `BottomBar` mounted in the group layout | 2.4 |
| `app/(tabs)/catalog.tsx` | A | Placeholder body (string-keyed line(s)) | E4 replaces |
| `app/(tabs)/palate.tsx` | A | Placeholder body (string-keyed line(s)) | E5 replaces |
| `app/log/new.tsx` | A | `DrillInHeader` (back) + placeholder flow body | E3 replaces |
| `app/entry/[id].tsx` | A | `DrillInHeader` (back) + single-doorway re-read + placeholder detail body | E4 replaces (doorway stays) |
| `app/settings.tsx` | A | `DrillInHeader` (back) + placeholder on the 2.2/2.3 infrastructure (strings + tokens) | E7 replaces |

Navigator decisions (recorded — the pinned contracts, not the mechanism, are binding):

- **Drill-ins live OUTSIDE the `(tabs)` group.** Chrome mounted in the group layout therefore renders on home-level pages only and never on drill-ins — AC1's visibility contract holds by construction, not by per-screen conditionals.
- **The project-owned `BottomBar` (2.1) is the ONLY bottom chrome** — the Expo Router native tab bar is never visible (mechanism is DEV's choice, e.g. `tabBar: () => null`; contract is pinned). `BottomBar` props (2.1 public API, locked by its render suite): `activeTab`, `labels: { catalog, log, palate }`, `logAccessibilityLabel` (= "Log a pour", FR-18 contract string — 2.1 RNTL-asserted), `onTabPress(tab, wasActive)` — the 2.1-remediated tap-to-top signal channel: `wasActive === true` is the scroll-to-top trigger, `onLogPress` = center ＋.
- `GlobalHeader` (2.1): pinned 56dp + `space-zero` hairline, title left, 0–1 trailing icon action — one ⚙ action, SR label "Settings" (FR-18 contract string — 2.1 RNTL-asserted), onPress → `router.push("/settings")`. `DrillInHeader` (2.1): exactly one leading exit (back), ≥44×44, SR label always.
- `Tabs` preserves per-tab navigation state (AD-13 "query/scroll state survives in-app navigation, never relaunch"); active-tab derivation for `activeTab` + `wasActive` follows from the current route segments.

Scroll-to-top registry (AC1 And): app-local registry module under `src/navigation/` — each home screen registers a top-scroll callback on focus and unregisters on blur; the `BottomBar` active-tab reselection resolves the REGISTERED (focused) home screen's callback. No cross-screen globals beyond this registry; drill-ins register nothing.

### Launch routing contract (AC2 — decision table + first-open marker)

Pure-logic decision (node-testable; the UI shell executes it, the table is the contract):

| Condition (evaluated in order) | Destination | Meaning |
|---|---|---|
| first-ever open (no first-open marker in `meta`) | `/log/new` | FR-1: first-ever open routes directly to the log flow |
| `draft` singleton row present (id=1, non-empty payload) | `/log/new` (resume path) | FR-18: persisted Draft → resume. At E2 the log-flow body is a placeholder — E3 makes `log/new` actually restore the Draft; the ROUTING branch (not the body) is what this story proves, and the two branches are distinct code paths with distinct test arms |
| otherwise | `/(tabs)/catalog` | the catalog state — at E2 the catalog page is the placeholder body (populated/empty STATES are E4) |

Decisions recorded (flag for Stirling at close where marked):

- **D-24-1 — first-open marker = NEW device-local `meta` key.** 2.3 shipped `META_SEED_ROWS: []` deliberately ("no consumer keys created in 2.3") and its registry splits record-owned (travels in backup snapshots) vs device-local (never travels: backup folder ref · last-backup ts · taxonomy versions — founder-ruled 2026-08-05, binding on 2.5/5.5/7.x). This story EXTENDS that registry with one device-local key — proposed name `first_open_done` (value `"1"`; name is DEV-final within the device-local class) — written when the first launch's routing decision commits. Rationale for a marker over inference (e.g. "meta empty"): 2.3 seeds nothing and E3's `entries` table doesn't exist yet, so at E2 no other persistent "user has been here" signal exists; a fresh install after a RESTORE (E7) keeps device-local keys, so a restored user is correctly NOT first-ever; a crash between detection and the marker write re-routes to the log flow on next open — acceptable (it genuinely is still a first-ever open). **The registry extension is the one judgment call this story makes in a founder-ruled surface — recorded here for the step-10 close chain and the Stirling merge ruling.**
- **D-24-2 — boot sequence & failure journey.** Root `_layout.tsx` mounts `initStore()` (2.3 `src/data/connection.ts` — returns `{ ok: true; runtime: StoreRuntime } | { ok: false; code: typeof ERR_STORE_READ_FAILED }`; 2.3 D1 recorded that 2.3 mounts NOTHING into `app/` — "the boot mount is 2.4's forward-consumer contract"). `{ok:false}` → 2.3's `StoreInitFailureView` (`init-failure-boundary.ts`: REAL `QuietError` full-page + seeded `errorStoreRead` "Couldn't load your record." + "Try again") with the retry re-invoking init — this MOUNTS the user journey 2.3's party dissent (D-ii) named: "machinery-proven, NOT user-journey-proven until 2.4 mounts boot init". While init is in flight: render the bare app background (`colors.bg` token) — NO `ActivityIndicator`/spinner/splash anywhere (FR-1 is absolute); init is local-only (SQLCipher open + migrations) so the in-flight window is milliseconds, never a network wait (NFR-3).
- **D-24-3 — draft READ seam.** 2.3 shipped the draft WRITE engine (`DraftRuntime`, debounced ≤500 ms, singleton id=1) and the `meta` get/set seam (`MetaStore`); no draft READ exists. Launch routing needs one: a read seam under `src/data/` (`readDraftRow() → { … } | null`) lands in this story, colocated with the 2.3 store modules (`apps/mobile` internal; no new package — AD-2).
- **Resume-path observability (E2 shape):** first-ever and draft-resume land on the SAME route (`/log/new`) — distinguishability lives in the routing decision (different branches, different marker/draft preconditions), which the unit arms assert; the native L3 distinguishes them by precondition (fresh vs seeded-draft install). The draft-resume NATIVE arm needs a seeded draft row — see Test-design inputs (fixture-build or unit-level-only evidence is a step-3 call under E2E-economics).
- Airplane-mode cold start (AC2 And): the same boot path with connectivity zero — every seeded route reachable and functional; this is NFR-3's structural guarantee exercised end-to-end, not a second code path.

### What this story consumes (2.1/2.2/2.3 contracts — reference, do not re-verify)

- **2.1** (`2-1-…-chrome-components.md`): six chrome components at `packages/ui-native` public entry — `GlobalHeader` · `BottomBar` · `DrillInHeader` · `ActionBar` · `SectionLabel` · `QuietError`; mode matrices in its §Component mode matrices (global-header: home-level only, 0–1 trailing ⚙ "Settings"; bottom-bar: three tabs, center ＋ prominent, "visually renders when mounted" — VISIBILITY is this story's routing concern); token-only styling; `requireNonEmpty` a11y guards; `testID` props available for Maestro targeting if needed (its 1.2 remediation added the tap-to-top signal channel + tab roles).
- **2.2** (`2-2-…-infrastructure.md`): `QuietError` (variants full-page/inline; `message` + one `{label, onPress}` action; NO `code` prop — codes never rendered), the locked seven codes at `packages/domain` (`errors.ts`), `apps/mobile/src/strings/en.ts` (13 seeded keys → 2.4 ADDS keys through the same scaffold; voice rules ×4 + content sweep auto-cover new keys; the externalized-strings gate scans `apps/mobile/app/**` + `src/**` — all 2.4 user-facing text goes through `strings` by key), and the two handoffs binding on 2.4 (below).
- **2.3** (`2-3-…-store-schema.md`): store machinery under `apps/mobile/src/data/` — `initStore()` (key lifecycle → opened → probed → migrated before any query; fail-closed `{ok:false, code: ERR_STORE_READ_FAILED}`, never silent re-mint), `StoreRuntime` (`database` long-lived connection · `meta` get/set seam · `writeQueue` single-writer · `draft` write engine), `StoreInitFailureView`; `draft` (singleton id=1, `draft_entry` JSON, `updated_at`) + `meta` (key/value) tables, OTA-safe migration chain; `META_SEED_ROWS: []`; EAS development build required (SQLCipher — never Expo Go); `runtimeVersion: appVersion` OTA anchor.
- **2.2 handoffs binding on 2.4 (verbatim, its loop step 8):** (a) "the Maestro single-source extractor (`scripts/tests/test-ci-structure.sh` `maestro_flow_sourced`) was probe-proven at step 7 to anchor on ANY ≥6-char double-quoted span in the module (comment spans included), with a `head -20` cut that can false-red a genuine pair (fail-closed). **2.4 MUST re-examine per-string anchoring when flows gain a second copy surface (page copy lands in flows): switch to per-string key-anchored matching rather than any-value, before the anchored-value set grows**" (BH-13/EC-5). (b) Gate channel-1 blind spot: "JSX text immediately preceding a sibling ELEMENT (terminated by `<Tag`, not `</Tag`) is a recorded blind spot of the externalized-strings gate — page-copy discipline must not rely on the gate for that shape" — 2.4's page copy uses keyed `{strings.x}` expressions (never raw JSX text nodes) so the gate stays the primary control.

### Making the Story 1.4 tripwire obligation real (AC3)

Current state (verified at base): `.maestro/placeholder-smoke.yaml` = launch + one `assertVisible: "The Forgetful Drinker — placeholder"` (title now string-keyed). Consumers: `scripts/e2e/run-android-smoke.sh:87` (`maestro test .maestro/placeholder-smoke.yaml`), `scripts/tests/test-ci-structure.sh` (`req_file` + `maestro_flow_sourced` extractor, planted-drift fixture `scripts/tests/fixtures/maestro-flow-drift/**`), `.github/workflows/mobile-e2e.yml` (job "Maestro placeholder smoke (dev build)"; dispatch + weekly, 120 min budget, swap/reclaim/AVD dance, Maestro 2.8.0 pinned checksum-verified), `docs/ci-cd.md` §Maestro tripwire.

Contract:

- The tripwire gate (`scripts/gates/check-maestro-tripwire.sh`, PR-gated in `ci.yml`) stays as-is (2.6 retires it): once route directories appear under `app/` (2.4 seeds them), it REQUIRES ≥1 non-placeholder flow. So 2.4 must (i) add the real shell flow, (ii) DELETE `placeholder-smoke.yaml` ("the placeholder no-op is removed" — AC3 verbatim; the gate excludes the placeholder name from the real count, so an in-place content swap would TRIP the gate), (iii) repoint all three code consumers + docs (rename is a DEV choice within: real flow replaces the placeholder; exactly one shell flow).
- The new flow's asserted copy is single-sourced: every `assertVisible` string exists by key in `src/strings/en.ts` — and per the 2.2 handoff, the extractor switches to per-string key-anchored matching in this story (the flow's copy surfaces grow past the title).
- CI economics (docs/ci-cd.md governance rulings, binding): the e2e workflow stays dispatch + weekly, never PR-gated; the PR-gated honesty control remains the static tripwire until 2.6; evidence is HOST-EMULATOR-PRIMARY (devcontainer → Stirling's host emulator, zero Actions minutes per iteration); the additive L3 step in `mobile-e2e.yml` follows the 2.3 pattern exactly (precondition-gated fail-closed naming the missing precondition, `continue-on-error` until CI runtime materializes in 6a hardening, never skip-green).
- **Known-defects register for 2.6 (docs/ci-cd.md — carries into 2.4's L3 design!):** "debug variants carry no JS bundle (Maestro flows must run against a release build or live Metro); exact-match asserts break on interpolated copy (use regex forms in `.maestro` flows)" — 2.4's flow asserts static string-keyed copy (exact-match safe today); any debug-variant bundle gap surfaces in the L3 arm as a named finding, not a silent skip.

### Copy obligations (strings)

Additive `src/strings/en.ts` keys for 2.4's surfaces (names DEV-final; the CONTRACT strings below are pinned — 2.1 RNTL suites + FR-18 assert the values):

- `＋` log action SR label: exactly **"Log a pour"** (FR-18 contract string) — feeds `BottomBar.logAccessibilityLabel`.
- ⚙ settings action SR label: exactly **"Settings"** (FR-18 contract string) — feeds `GlobalHeader` action.
- Tab labels "Catalog" / "Palate" (vocabulary-exact; feed `BottomBar.labels`) — the flow + render arms assert them.
- Minimal placeholder body lines for `log/new`, `entry/[id]`, `settings`, and the two home pages (one short line each; voice rules: no "Oops", no `!`, no bare OK/Cancel, no brand names, no `ERR_*` codes — the existing content/voice suites auto-cover the new keys).
- Drift arm: the 2.2 `maestro-flow-drift` fixture re-pointed to the new flow keeps the single-source check live.

### Verified environment facts (team agreement — first-class kickoff section; verified 2026-08-18 UTC against worktree base `939bcb4` = origin/main)

- Worktree `.worktrees/agent-E2-S4`, branch `agent/E2-S4`, base `939bcb4` (clean). `sprint-status.yaml` (READ-ONLY this step): `epic-2: in-progress`, `2-4-app-shell-navigation-launch-routing-cold-open: backlog`, `last_updated: 2026-08-18T16:28Z`.
- `apps/mobile/app/` carries ONLY `_layout.tsx` (7 lines: `Stack` headerShown:false) + `index.tsx` (24-line placeholder screen, string-keyed title) — the route seed is greenfield over one scaffold pair; `app.json` plugins = `["expo-router", ["expo-sqlite", {"useSQLCipher": true}], "expo-secure-store"]`, `scheme: forgetfuldrinker`, `userInterfaceStyle: dark`, `newArchEnabled: true`, `runtimeVersion.policy: appVersion`; `eas.json` `development` profile (`developmentClient: true`, channel `development`) already exists.
- `apps/mobile` deps (all present — NO new runtime deps expected for the shell; if any becomes unavoidable, the supply-chain checks apply per 2.3 precedent): `expo-router@57.0.12`, `react-native@0.86.2`, `react@19.2.3`, `react-native-safe-area-context@5.8.1`, `expo-status-bar@57.0.1`, `expo-sqlite@57.0.1`, `expo-secure-store@57.0.1`, `expo-crypto@57.0.1`, `drizzle-orm@0.45.2`, `uniwind@1.10.1`, `tailwindcss@4.3.3`; devDeps `jest-expo@57.0.4`, `jest@29.7.0`, `@testing-library/react-native@13.3.3`, `@babel/parser@7.29.8`. Supply-chain clock: the 2.1 `jest-expo@57.0.4` dated exclusion and the SDK-57-train batch both LAPSED 2026-08-17 — pruning is founder-owned (retro action #6), OUT of this story; prefer zero new packages.
- Store seams verified by source read: `initStore(): Promise<StoreInitOutcome>` (`{ok:true, runtime} | {ok:false, code: typeof ERR_STORE_READ_FAILED}`) · `StoreRuntime { database, meta, writeQueue, draft }` · `MetaStore { set, get }` · `StoreInitFailureView({ retryInit })` · draft writer (`DRAFT_SINGLETON_ID = 1`, `DRAFT_DEBOUNCE_WINDOW_MS = 500`) — as catalogued in §Launch routing contract.
- jest (apps/mobile): `preset: jest-expo`, `roots: ["<rootDir>/src", "<rootDir>/../../packages/ui-native/src"]`, `testMatch: **/*.render.test.{ts,tsx}` — `app/` is NOT a root; 2.4's route-level render tests either add `"<rootDir>/app"` to roots (small config edit, recorded) or live under `src/` importing the route modules — step-3 call, either keeps `node --test` suites at `src/**` + the workspace lane untouched.
- `apps/mobile/package.json` scripts: `test: node --test` · `test:render: jest` · `lint: biome check .` · `typecheck` · `build: expo export` (android+ios).
- Maestro surface: `.maestro/` = `placeholder-smoke.yaml` only; `run-android-smoke.sh:87` hardcodes the placeholder path; `test-ci-structure.sh:108–134` = `maestro_flow_sourced` (any-≥6-char-span anchor today) + `req_file ".maestro/placeholder-smoke.yaml"` + planted-drift arm (R-003); `mobile-e2e.yml` = dispatch + weekly (Mon 04:41 UTC), 120 min, Maestro 2.8.0 pinned + checksum, 2.3's additive L3 step (continue-on-error) already present as the pattern to copy.
- `packages/ui-native/src/index.ts` public exports (six components + types; `CONTRACT_EXPORTS` surface smoke in its `index.test.ts` — 2.4 takes NO ui-native diff).
- Gating inventory relevant at terminal step: `check-maestro-tripwire.sh` · `check-externalized-strings.sh` · `check-network-ban.sh` · `check-import-boundaries.sh` · `check-token-only-styling.sh` · `check-purity.sh` · `check-no-secrets.sh` (known environmental F1 posture — byte-parity discipline) · `test-ci-structure.sh` (incl. extractor) · `check-skeleton-shape.sh` (exact package set — 2.4 adds none).

### Architecture compliance

- Layered one-way deps (UI → DATA, UI → DOM): `app/` screens → `src/data/` seams + `src/navigation/` + `src/strings/` + `packages/ui-native` (+`design-tokens`, `domain`) — screens never query Drizzle directly (the 2.3 store contracts); public-entry-point imports only (`check-import-boundaries`); workspace graph acyclic.
- AD-1: boot + navigation + all routes make ZERO network contact (local store, bundled nothing yet — the artifacts land in 2.5); no new network-capable import (Biome realm unchanged).
- AD-8/Components: all chrome is 2.1 component REUSE; 2.4 creates no DS component (placeholder bodies are plain token-styled composition; if a second-use pattern emerges, extract per the DS-hub convention and record it).
- Constitution/AD-10: zero new runtime deps planned; any addition gets the constitution check + supply-chain record.
- Sensitive-change classification (loop §3 integration item 6): this story touches shared central files (root workflows, shared `scripts/tests` harness, docs) and is an architecture-visible change (the route tree is the seed's `app/` block materializing) — per-story PR with stricter-evaluation awareness; no cross-story edits.

### Testing standards (repo canon — unchanged from 2.1/2.2/2.3)

- Node tests: `node --test` (TS type-stripping, Node 24), `*.test.ts` colocated, `node:assert/strict`; non-vacuous (counters printed; empty corpus = RED naming the emptiness — no-false-green canon).
- Render tests: jest-expo + RNTL under `apps/mobile`, explicit `@jest/globals`; behavior assertions (labels, roles, visibility, navigation outcomes), never snapshots. Native-only behavior (real emulator, airplane mode, real SQLCipher boot) is NOT provable through mocks alone — evidence paths per the Test-design inputs; mocked arms labeled unit-level, never paraded as native proof.
- Gates: bash wrapper + `.mjs`/stdlib lib under `scripts/`, fixture-driven, `VIOLATION:` per offender, non-zero exit, non-vacuous, optional `[target-root]`; any NEW harness named explicitly in `ci.yml` (2.1/2.2 lesson).
- ATDD order contractual (loop §3 step 4): red scaffolds proven failing BEFORE any implementation; live arms fail loudly naming the precondition — never skip green; the sixth-remediation-bounce bound and the rulings ledger live in this file.

### Test-design inputs for loop step 3 (TEA, story-scoped)

- **P0 (AC-critical, ATDD red first):**
  - AC1/nav-structure: route-existence static arms (five route files at the seed paths); RNTL arms — `BottomBar` rendered on `(tabs)/catalog` + `(tabs)/palate` and ABSENT on `log/new`/`entry/[id]`/`settings`; `DrillInHeader` back-only (exactly one exit) on every drill-in; ⚙ present on home-level headers, absent on drill-in headers; `GlobalHeader` ⚙ press → `/settings`; tap-active-tab arm driving the `wasActive` channel → scroll-to-top registry fires for the focused home screen only; single-doorway arm — `entry/[id]` receives the ID via params only (no data props), re-read seam called with exactly that id, placeholder body rendered for the not-found resolution.
  - AC2/launch-routing: pure decision-table arms (first-ever → `/log/new`; draft-present → resume → `/log/new` via the RESUME branch; neither → `/(tabs)/catalog`; marker-absent-with-draft edge per the table); boot composition arms (init `{ok}` → route replaced, index boot surface never shows content; init `{ok:false}` → `StoreInitFailureView` user journey renders with retry — the 2.3 journey MOUNTED); no-spinner absence arm (no `ActivityIndicator`/progress import in `app/` non-test TS/TSX — a needle/vacuity-guarded static arm per the no-false-green conventions); marker-write arm (first-open key written exactly once, device-local class).
  - AC2 And/airplane: L3 native arms (precondition-gated: host adb bridge + dev build; `setAirplaneMode: on` — verify availability in Maestro 2.8.0 at design, else adb `airplane_mode_on` + broadcast with the substitution recorded; launch → interactive → walk every seeded route → functional asserts; fail CLOSED naming the missing precondition, never skip); unit companion arm: boot module makes zero network calls (spy-free structural proof via the network-ban gate + an arm asserting the boot closure's import surface — TEA shapes it; a mocked "offline works" parade is a vacuity trap per 2.3).
  - AC3/maestro: flow-file arms (new flow present at the repointed paths; `placeholder-smoke.yaml` DELETE); tripwire green in the real-routes branch; extractor per-string key-anchored — legal-pair arm + re-pointed planted-drift arm (must bite); `run-android-smoke.sh`/`mobile-e2e.yml` naming arms (static, via `test-ci-structure.sh` extensions).
- **P1:** `wasActive=false` re-selection navigates (not scrolls); registry unregister-on-blur (stale callback never fires); marker idempotence (second open reads the marker, never re-writes it); draft-read seam null/row semantics; `meta` registry comment documents the new device-local key; jest-roots/config edit stays minimal + recorded; lockfile byte-identical if zero deps change; all scope gates green pre/post.
- **Levels/risk/evidence:** L1 pure node (decision table, registry, seam shapes) · L2 jest-expo/RNTL (route-level chrome + doorway + launch composition; new `app/` root or `src/`-colocated imports — step-3 call) · L3 native (airplane cold start + full-flow smoke — host-emulator-primary, dispatch + weekly in CI, never PR-gated; the draft-resume NATIVE arm's precondition (seeded draft row) either rides a fixture-build or the arm stays L1/L2-only with the native coverage named as a 2.6 harness item — TEA decides and records; never a silent skip).
- Non-vacuity everywhere (loop §3): counters printed; grep proofs carry the three needle/vacuity guards; the extractor re-work itself gets an anti-rot arm (a drifted pair must RED on the NEW anchor).

### Previous-story intelligence (2.1/2.2/2.3 — applied here)

- **2.1:** registry-verified pin discipline (cooling = 7-day minimumReleaseAge; verify at any install) · `CONTRACT_EXPORTS` surface + exactness smoke guards the ui-native boundary · the tap-to-top signal channel + tab roles shipped in its 1.2 remediation (consume, don't re-invent) · render suites assert contract strings — 2.4's app-level wiring must pass `BottomBar`/`GlobalHeader` EXACTLY those values.
- **2.2:** frozen-copy parity (NFR-10 — never touch the 12 seeded cells; additive keys only) · the two handoffs in §What this story consumes bind verbatim · gate channel-1 blind-spot discipline (keyed expressions, never raw JSX text nodes) · Amendment style precedent (extend discovery, never trim promised freedom; record in-flight).
- **2.3:** D1 boot-mount handed to 2.4 (its Completion Notes) · party dissent D-ii named the exact gap 2.4 closes ("machinery-proven, NOT user-journey-proven until 2.4 mounts boot init") · D-PARTY-3 "D1 mount asymmetry" is a 2.4-review watch item · `META_SEED_ROWS: []` + registry split (the D-24-1 extension must respect it) · single-writer seam + OTA-safe chain untouched by 2.4 (boot consumes them, never re-implements) · honest checkbox + carry-not-absorb posture for known environmental findings (F1 `credential.helper` no-secrets parity) · the additive-`mobile-e2e`-L3-step pattern (2.3's) is copied for the airplane arm · supply-chain ticker founder-owned — untouched.
- **Loop canon:** record-shape self-check at close (exactly ONE `### Completion Notes List` + ONE `### File List`) · no-false-green conventions bind every new arm/gate this story adds · probe hygiene (`ci-probe/` prefix, registered-before-fire, trap cleanup) · zero-tolerance remediation, sixth-bounce bound.

### Project Structure Notes

- Seed-aligned: the `app/` block gains exactly the Structural-Seed route files (+ `(tabs)/_layout.tsx` group layout); `src/` gains `src/navigation/` (launch-decision module + scroll-to-top registry + route constants) beside `strings/` and `data/` — additive `src/` subdirectory, NO new package (AD-2 `check-skeleton-shape` enforces the exact package set; `src/` subdirs are app-internal). Store seam additions (draft read) land inside the existing `src/data/` directory.
- Detected variances at step 2: none (the `src/navigation/` addition and the `first_open_done` meta-key extension are DECISIONS recorded above, not variances from the seed; both flagged for close-time visibility — D-24-1 in particular).

### Worktree & loop bookkeeping

- Loop step 2 of §3 on worktree `.worktrees/agent-E2-S4` (branch `agent/E2-S4`, base `939bcb4` = origin/main, clean). This file is the ONLY artifact created by step 2; it is committed to `agent/E2-S4` and the branch pushed to origin per this loop's dispatch convention (recorded deviation from the 2.3 "no commit at step 2" line — the 2.3-generation spec files first committed at their step-5 record commit; this dispatch expressly requires the spec on the branch so the loop record rides the eventual PR).
- TEA (steps 3–4) and DEV (5+) run in fresh subagent sessions on this same worktree; nothing durable lives in conversations (loop §3A.3).
- `sprint-status.yaml` is NOT touched by this step (status writes happen post-merge by the merge-execution spawn; the step-10 finalize spawn stages the intended `backlog → done` transition in this file). The create-story workflow's sprint-status update is consciously overridden by the loop contract.
- Secrets (§4): nothing in this story puts credentials in repo/image/CI — the CI/doc/script edits preserve read-only `GITHUB_TOKEN`, full-SHA action pinning, OIDC posture; commit identity = noreply. No source/test/config code is written at step 2.

### References

- Story 2.4 entry + ACs + requirements inventory (FR-1:22 · FR-18:56 · NFR-2:124 · NFR-3:126 · NFR-4:128 · Navigation contracts:160 · UX-DR7:200 · Epic 2 coverage note:513 · Story 1.4:436) + Story 2.5/2.6 interleave context [Source: `_bmad-output/planning-artifacts/epics.md`]
- AD-13 (137–141) · AD-14 (143–147) · AD-1/AD-2/AD-8/AD-11 · Consistency Conventions (149–166) · Stack (168–195) · Structural Seed route block (199–226) [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md`]
- §309 (settings door + two mandated contextual deep links) + §299 (empty-catalog restore link) [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md`] · empty-catalog restore deep link, state A [Source: `…/extract-scenarios-1-2.md:144,179`]
- §A v1 scoped technology profile + zero-tolerance + interleave + terminal-step rulings [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md`]
- Loop contract §3 (sequence table rows 2/3/4/5 · no-false-green · probe hygiene · integration items) · §3A (subagent contract, clauses 3/4) · §4 (secrets) [Source: `_bmad-output/planning-artifacts/implementation-loop-manual.md`]
- Predecessor contracts + file lists: `2-1-…-chrome-components.md` (component matrices, pins, file list) · `2-2-…-infrastructure.md` (QuietError/strings/gate contracts, handoff notes, Amendments #2/#3) · `2-3-…-store-schema.md` (store design contract, forward-consumer table row "2.4 app shell", key lifecycle, D1 mount decision, L3 CI pattern, party dissent D-ii/D-PARTY-3) [Source: `_bmad-output/implementation-artifacts/`]
- §Maestro tripwire (contract) + §mobile-e2e inventory + governance rulings (host-emulator-primary, CI cadence, known-defects register) [Source: `docs/ci-cd.md`]
- `scripts/gates/check-maestro-tripwire.sh` · `scripts/tests/test-ci-structure.sh` (extractor) · `scripts/e2e/run-android-smoke.sh` · `.github/workflows/mobile-e2e.yml` · `.maestro/placeholder-smoke.yaml` · `apps/mobile/app.json` · `apps/mobile/eas.json` · `apps/mobile/jest.config.js` · `apps/mobile/src/data/{connection,meta,init-failure-boundary,draft-writer,schema}.ts` · `packages/domain/src/{errors,index}.ts` · `packages/ui-native/src/index.ts` (verified at base `939bcb4`)
- `sprint-status.yaml` (read-only: epic-2 in-progress, 2-4 backlog) [Source: `_bmad-output/implementation-artifacts/sprint-status.yaml`]

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-08-18 | 0.1 | Story created (loop step 2) from epics.md §Story 2.4 + spine AD-13 + PRD §309 + 2.1/2.2/2.3 contracts; decisions D-24-1/2/3 recorded (first-open device-local meta key, boot-mount failure journey, draft read seam); verified environment facts at base `939bcb4`; spec-only commit (no source changes) | Kilo (create-story) |
| 2026-08-19 | 0.2 | Loop step 5 (Implement) — clean, one named pending item (T7 sub 1 held open per the checkbox-reality precedent: the uninterrupted `check-all.sh` window, incl. `test-credential-channel`, owed to the step-10 (a) verification spawn). Crash-recovery of the crashed prior session: its committed W1–W3 waves stood; its UNCOMMITTED W4 WIP (flow + placeholder deletion + consumers + docs + the TD-5 checklist pass) was audited arm-by-arm (never blindly trusted) then committed. Waves: W1 launch routing + first-open + scroll registry + read seams (`6e331b9` — recovered partials audited against every red arm; the one production defect found) · W2 registry DEVICE-LOCAL `first_open_done` line (`18de265` — D-24-1, flagged for close/Stirling) + crashed-session render-lane type repairs (`5803bf4` — assertions byte-identical) + app shell seed (`338b2ac` — D-24-2 boot mount, (tabs) group + suppressed native bar + sole ⚙ door, drill-ins, the wiring-routes TD adjustment recorded) · W3 additive strings + render lane green (`a89c52d` — 16/16 suites 91/91; two ATDD test defects found by execution, fixed in STRENGTHENED forms, recorded) · W4 maestro realization (`041b2b1` — the TD-5 real flow, placeholder DELETED, M5/M6/X7 repoints incl. the Fix-#4 refined era rule) · W5 terminal close-out (`c345ae3` — the live CI probe found Biome's 7 fixable errors 92-file-scope; 1 latent TS2345 doorway param typing → `useLocalSearchParams<{id:string}>`, no test touched) · W6 metro blockList (`d6f5741` — LATENT since the 44503c3 ATDD state: expo-router's `require.context` over app/ pulled the co-located render suites into the native bundle (reproduced verbatim in a FRESH c345ae3 checkout — not an environment artifact); shipped .hbc bundles now 0 test-lib references). Terminal: L1 direct census 159/159 (ATDD baseline 119/40 — every designed red down, guards green) · L2 16/16 suites 91/91 (X6: gains 8 app suites, loses none) · gates 11/11 × 2 consecutive + `test-adb-connectivity` + `test-bmad-toolchain` · `test-ci-structure` rc=0 (live single-source 7/7 + legal/drift/trunc triad + negative-fixture VIOLATE) · `test-tripwire` PASS on the REAL-ROUTES branch · mobile typecheck rc=0 · `turbo run lint typecheck test --force` 19/19 0-cached + `build --force` 6/6 0-cached · L3 arms rc=1 the single named P2 line (devcontainer by design; P1 adb bridge holds; host-emulator green = step-9 CONCERNS material, never waived) · clean probe RECOVERED GREEN on the final code via the definitive Runs API (run 32247873224 ci-probe clean `CI` completed/success — Quality incl. Build + Hygiene gates + Semgrep, zero failed steps; run 32247873260 clean `Mobile Preview` completed/success; all three planted-fault cases returned their expected FAILURE verdicts — the first probe of the pair (run 32243827766) failed at `Biome lint`, the W5-found defect) · FINAL wrapper run (`test-integration.sh`, batch 20260819114426): 11/11 gates + adb + toolchain PASS; the harness's own case verdicts — clean `CI` SUCCESS + clean `Mobile Preview` SUCCESS + lockfile-drift / vuln-dep / network-ban all failed as designed; the SOLE verdict failure was `vuln-dep: failure log never named the vulnerable package (6 min retries)` — an artifact of the harness's log channels (Jobs-API logs + run-archive fallback) in that execution context, COUNTER-PROVEN via the definitive channel: run 32249176619's `Dependencies` job log names the planted `minimist` ×6 (pnpm audit's `Prototype Pollution in minimist` table) — CI behavior is correct; the channel flake is the 1.5-recorded evidence-lag class, carried as a low-severity FINDING (harness is 1.4-era — outside this story's edit scope); side observation: the vuln-dep branch's `Quality: Test` also failed legitimately — our own X3 lockfile-parity guard (mobile `wiring-lockfile`) bit on the planted lockfile mutation, exactly its job. · `check-all.sh` aggregating run in-session: 46/48 script sections PASS; the two FAIL sections attributed as above (the `test-mobile-scaffold` 1.x consumer resolved in W7 by the production fix — no harness file edited; the vuln-dep named-log needle = the slow-GitHub-day archive-lag flake, counter-proven via the definitive log channel)  Zero red-test weakening (every ATDD assertion byte-untouched); `ci.yml` + `pnpm-lock.yaml` + `app.json` byte-identical to the step-4 state; `sprint-status.yaml` untouched. Commits `6e331b9` `18de265` `5803bf4` `338b2ac` `a89c52d` `041b2b1` `c345ae3` `d6f5741`; single push at step end | Amelia (bmad-dev) |

## Dev Agent Record

### Agent Model Used

`qwen3.8-27b` (model id `woprlmstudio/qwen3.8-27b`) — this session (W4 WIP audit + commit, W5/W6 waves, terminal battery, record). W1–W3 were committed by the crashed prior session(s); their commit messages are the provenance of record for those waves.

### Debug Log References

- ATDD checklist (step 4 state carrier; red-evidence tables + green map + TD pins + this story's TD-5 final-values pass committed in W4): `_bmad-output/test-artifacts/atdd-checklist-2-4-app-shell-navigation-launch-routing-cold-open.md`
- Per-wave rationale lives in the commit messages: `6e331b9` · `18de265` · `5803bf4` · `338b2ac` · `a89c52d` · `041b2b1` · `c345ae3` · `d6f5741` (see Change Log 0.2)
- Live CI probe evidence (Runs API, definitive channel): first probe run `32243827766` (clean, failed at `Biome lint` — the W5-found defect, 92 files / 7 errors) · run `32247873224` (clean `CI` on `d6f5741`, completed/success, Quality-incl.-Build + Hygiene + Semgrep green) · run `32247873260` (clean `Mobile Preview`, completed/success) · planted-fault cases (lockfile-drift / vuln-dep / network-ban) completed with their expected failure verdicts
- Fresh-checkout reproduction of the W6 latent build defect: `git worktree add /tmp/exp-c345 c345ae3` + `pnpm install --frozen-lockfile` + `pnpm --filter mobile build` → identical `console`-from-@testing-library iOS bundling failure (proves the defect is code-state, not environment); worktree removed post-evidence
- Local raw session logs (`/tmp/*.txt`) are ephemeral by devcontainer design; every evidence line above is reproducible from the recorded commands (this record + ATDD checklist Composite Run Evidence)

### Completion Notes List

(pending — filled at loop step 10 close chain; exactly ONE such section)

### File List

(pending — filled at loop step 10 close chain; exactly ONE such section)
