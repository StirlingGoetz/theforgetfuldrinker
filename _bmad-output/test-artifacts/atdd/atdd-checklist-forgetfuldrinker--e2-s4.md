---
runScope: story
runKey: story-forgetfuldrinker--e2-s4
storyId: '2.4'
storyKey: !!str forgetfuldrinker--e2-s4
ticketRef: 2.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s4.md
stepsCompleted: ['step-c-01', 'step-c-02', 'red-phase-scaffolds', 'red-execution-evidence', 'recovery-repair']
lastStep: 'recovery-repair'
lastSaved: '2026-08-19'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - apps/mobile/src/navigation/launch-decision.test.ts
  - apps/mobile/src/navigation/boot.test.ts
  - apps/mobile/src/navigation/first-open.test.ts
  - apps/mobile/src/navigation/scroll-registry.test.ts
  - apps/mobile/src/navigation/wiring-routes.test.ts
  - apps/mobile/src/navigation/wiring-chrome.test.ts
  - apps/mobile/src/navigation/wiring-consumers.test.ts
  - apps/mobile/src/navigation/wiring-config.test.ts
  - apps/mobile/src/navigation/wiring-docs.test.ts
  - apps/mobile/src/navigation/wiring-nodeclosure.test.ts
  - apps/mobile/src/navigation/wiring-spinner.test.ts
  - apps/mobile/src/navigation/wiring-strings.test.ts
  - apps/mobile/src/navigation/wiring-maestro.test.ts
  - apps/mobile/src/navigation/wiring-lockfile.test.ts
  - apps/mobile/src/data/draft-read.test.ts
  - apps/mobile/src/data/entry-read.test.ts
  - apps/mobile/src/__mocks__/expo-router.ts
  - apps/mobile/jest.css-stub.js
  - apps/mobile/app/_layout.render.test.tsx
  - apps/mobile/app/index.render.test.tsx
  - apps/mobile/app/(tabs)/_layout.render.test.tsx
  - apps/mobile/app/(tabs)/catalog.render.test.tsx
  - apps/mobile/app/(tabs)/palate.render.test.tsx
  - apps/mobile/app/log/new.render.test.tsx
  - apps/mobile/app/entry/[id].render.test.tsx
  - apps/mobile/app/settings.render.test.tsx
  - scripts/tests/test-ci-structure.sh
  - scripts/tests/fixtures/maestro-flow-drift/
  - scripts/tests/fixtures/maestro-flow-legal/
  - scripts/tests/fixtures/maestro-flow-trunc/
  - scripts/tests/fixtures/tripwire/negative-routes-no-flow/
  - scripts/e2e/run-shell-cold-start-arms.sh
inputDocuments:
  - _bmad-output/implementation-artifacts/2-4-app-shell-navigation-launch-routing-cold-open.md
  - _bmad-output/test-artifacts/test-design/test-design-story-2-4.md
  - _bmad-output/planning-artifacts/implementation-loop-manual.md
  - docs/ci-cd.md
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-2-4-app-shell-navigation-launch-routing-cold-open.md
  storyId: '2.4'
  storyKey: 2-4-app-shell-navigation-launch-routing-cold-open
  storyFile: _bmad-output/implementation-artifacts/2-4-app-shell-navigation-launch-routing-cold-open.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-2-4-app-shell-navigation-launch-routing-cold-open.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-4-app-shell-navigation-launch-routing-cold-open.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-app-shell-navigation-launch-routing-cold-open-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-4.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-4.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
- original: docs/ci-cd.md
  current: docs/ci-cd.md
  status: resolved
---

# ATDD Checklist — Story 2.4: App Shell: Navigation, Launch Routing & Cold-Open

**Date:** 2026-08-19
**Author:** Murat (bmad-tea, loop §3 step 4 — session 2: recovery + wave-by-wave re-proof of session 1's committed scaffolds)
**Primary Test Levels:** L1 `node --test` (static + pure + recording-double), L2 jest-expo/RNTL (UNIT-LEVEL labeled, mocked expo-router), L3 bash+adb+Maestro native-live (precondition-gated, host-emulator-primary)
**Worktree:** `/workspace/.worktrees/agent-E2-S4` (branch `agent/E2-S4`; committed design baseline `8f218cb`)
**Status:** RED PHASE COMPLETE — every 39-arm scaffold PROVEN red/guard by execution this session (this artifact is the step-4 durable state carrier; loop §3A.3)

**Ordering rule honored:** red-phase scaffolds authored and PROVEN red BEFORE any implementation. Scaffold-only invariant: no route *source* file, no `src/navigation/*.ts` production module, no `src/data/{draft,entry}-read.ts` read seam, no `.maestro/shell-smoke.yaml` flow (the re-pointed inventory/extractor arms name its absence as the ATDD red), no `package.json`/`pnpm-lock.yaml`/`app.json`/workflow edit, no consumer/doc re-point was made by this step. The placeholder flow + consumers + docs stay in baseline state — DEV flips them (step 5). Recorded TEST-lane + repair-side edits only: the TD-1 jest-config/CSS-stub config edits, the TD-4 mock (placement refined in recovery, see In-Flight Fixes), the §J extractor rework + fixtures in the test harness, the M3 negative-fixture wiring line in `test-tripwire.sh`, the L3 script, and the `check-maestro-tripwire.sh` era-detector refinement (the only non-test-file edit; the unchanged catch's contract is preserved — every 2.x fixture outcome verified identical).

**RECOVERY note (FINDINGS, verbatim per dispatch):** "prior step-4 attempt crashed on context overflow (orchestrator-observed); partial scaffolds recovered per wave review." Corrected inventory: the ticket's expected ~12 uncommitted partials did not materialize — session 1 committed its waves as two LOCAL (unpushed) commits (`03d83db` = waves 1+2, `76960ee` = waves 3+4) and left only this checklist skeleton untracked. This session treated every committed file as draft, proved every arm by execution, and repaired three defects session 1 either mis-authored or never evidence-verified (In-Flight Fixes #2–#4). No draft was blindly trusted; the `expo-router` mock was re-verified against the installed `expo-router@57.0.12` d.ts before L2.

---

## Story Summary

App shell: materialize the Structural-Seed `app/` route block, mount the 2.1 chrome (`BottomBar` sole bottom bar / `GlobalHeader` with the sole ⚙ door / `DrillInHeader` back-only) so chrome visibility is by construction, the single-doorway `entry/[id]` (params-only re-read seam), active-tab scroll-to-top registration, launch routing (first-ever → `/log/new` · draft → resume `/log/new` · otherwise → `/(tabs)/catalog` with a `branch` discriminator), the first-open device-local `meta` marker, the two `src/data/` read seams, the root `_layout` boot composition (in-flight bare background → `StoreInitFailureView` mount → recovery), and the Maestro realization (real `shell-smoke.yaml` flow replaces-and-deletes `placeholder-smoke.yaml`, per-string single-source extractor rework, airplane-mode L3). Red scaffolds precede all implementation (interleave contract).

---

## Environment Actions Taken (recorded per dispatch ticket)

| Action | Command | Result |
|---|---|---|
| Dep install (env precondition; 2.3 precedent) | `pnpm install --frozen-lockfile` (redirected) | rc=0 — "Already up to date", frozen, no lockfile change (X3 byte-identical precondition holds; `node_modules` was preserved from session 1) |
| Remote tip verification | `git fetch origin; git rev-parse origin/agent/E2-S4` | origin tip `8f218cb` (step-3 design); local carries session 1's two unpushed ATDD commits |
| TD-4 expo-router mock verification | installed `expo-router@57.0.12` (version confirmed) — `main build/index`, `types build/index.d.ts`, exports map EMPTY ⇒ NO official jest preset/mock subpath in this version | manual `__mocks__/expo-router.ts` node-module auto-mock adopted (no `jest.mock()` call); surface cross-checked against the real export names — `router` (recording) · `useRouter/useSegments/useLocalSearchParams/useIsFocused/useFocusEffect` (faithful focus model) · `Stack/Tabs` render-through doubles (NO native tab bar rendered — a structural property of the double) · `Link`. **Placed at `apps/mobile/src/__mocks__/`** (inside a declared jest root) — see In-Flight Fix #2: a rootDir-level `__mocks__/` is NOT discovered once TD-1's `roots` removes the project root from the haste roots. |

---

## Acceptance Criteria

- **AC1 — navigation (chrome placement, single doorway, launch routing, state):** bottom bar on home-level pages only (Catalog/＋Log/Palate); ⚙ sole settings door; drill-ins `DrillInHeader` back-only; active-tab press → focused screen's registered top-scroll.
- **AC2 — launch routing & cold-open:** first-ever open → `/log/new`; persisted draft → resume `/log/new`; otherwise `/(tabs)/catalog` (branch discriminator distinguishes the shared destination); instant cold-open (no splash/account wall/spinner anywhere); cold start at zero connectivity still interactive.
- **AC3 — shell flow realization:** the real Maestro `shell-smoke.yaml` flow replaces AND DELETES `placeholder-smoke.yaml` (in-place swap trips the tripwire), all three consumers repointed, the 2.2 `maestro_flow_sourced` extractor reworked to per-string key-anchored matching (2.2 handoff BH-13/EC-5).

---

## Red-Phase Verdict Table (arm × expected-red × observed-red — non-vacuous evidence)

Baseline = `agent/E2-S4` @ `8f218cb` (step-3 committed design). Legend: **RED = fails at baseline for the NAMED reason** (module/file absent or contract state not yet built); **GREEN GUARD = passes at baseline, value is drift prevention** (honestly classified); **NEUTRAL = baseline-era honest PASS** (the M3 tripwire before the flow is real). Counters printed per arm (loop §3 no-false-green #2). Observed = this session's execution (w1–w4).

### Group ① L1 decision & orchestration (pure modules; RED = module-absent — observed verbatim: `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '…/src/…` per importing test file)

| Arm (file) | Level | Expected red at baseline | Observed (this session) | Counter / evidence |
|---|---|---|---|---|
| B1×4 — `launch-decision.test.ts` | L1 | RED: `Cannot find module './launch-decision.ts'` per table row | ✅ RED ×4: `B1-table-1st-ever` · `B1-table-resume` (TD-2 distinctness) · `B1-table-catalog` · `B1-table-order`; cause `ERR_MODULE_NOT_FOUND …/launch-decision.ts` | 4/4 subtests in the 40-fail census |
| B2 — `boot.test.ts` (TD-3 factory) | L1 | RED: module absent | ✅ RED ×4: `B2-boot-ok first-ever` · `B2-boot-ok resume` · `B2-boot-fail` (exact code `ERR_STORE_READ_FAILED`, no replace, outcome surfaces) · `B2-boot-fail retry`; cause `ERR_MODULE_NOT_FOUND …/boot.ts` | 4/4 subtests |
| B9 — `data/draft-read.test.ts` | L1 | RED: module absent | ✅ RED ×3: absent-row ⇒ null (SELECT-only seam) · sealed id=1 non-empty ⇒ row · id=1 EMPTY payload ⇒ null (D-24-3 edge); cause `ERR_MODULE_NOT_FOUND …/draft-read.ts` | 3/3 subtests |
| S7-seam — `data/entry-read.test.ts` | L1 | RED: module absent | ✅ RED ×2: exactly-one-id seam / E2 not-found shape; cause `ERR_MODULE_NOT_FOUND …/entry-read.ts` | 2/2 subtests |

### Group ② L1 first-open + registry (pure modules; RED = module-absent / needle)

| Arm (file) | Level | Expected red | Observed | Counter / evidence |
|---|---|---|---|---|
| B7-registry — `first-open.test.ts` (static, reads `schema.ts`) | L1 | RED: key absent from registry | ✅ RED: verbatim `AssertionError: schema.ts registry block: device-local key "first_open_done" (proposed name; DEV-final within the class) must be documented — absent at baseline (D-24-1 registry extension pending)` | needle absent; haystack (registry block) present |
| B7-seedrows — `first-open.test.ts` (static, reads `meta.ts`) | L1 | GREEN GUARD: `META_SEED_ROWS: []` intact | ✅ GREEN: `[B7-seedrows] META_SEED_ROWS = [] held (guard; honestly green at baseline)` | — |
| B7-module — `first-open.test.ts` | L1 | RED: module absent (export + value pin "1", TD-9) | ✅ RED: cause `ERR_MODULE_NOT_FOUND …/first-open.ts` (also imported by `first-open.test.ts` for the B8 double) | — |
| B8-idempotence — `first-open.test.ts` (via `./boot.ts`) | L1 | RED: `Cannot find module './boot.ts'` | ✅ RED: `B8-idempotence` (marker exactly-once across two orchestrated boots); cause `ERR_MODULE_NOT_FOUND …/boot.ts` | — |
| S6-registry-lifecycle — `scroll-registry.test.ts` | L1 | RED: module absent | ✅ RED ×4: `S6-register` · `S6-unregister` (stale callback never resolves, R-007) · `S6-focus-cycle` · `S6-one-per-tab`; cause `ERR_MODULE_NOT_FOUND …/scroll-registry.ts` | 4/4 subtests |

### Group ③ L1 static wiring (fs-only; file/needle reds + honest green-guards)

| Arm (file) | Level | Expected red/green | Observed | Counter / evidence |
|---|---|---|---|---|
| S1-route-set — `wiring-routes.test.ts` | L1 | RED: seed paths absent | ✅ RED: per-file `AssertionError: route file ABSENT — the arm's scanning precondition is not met: app/(tabs)/_layout.tsx | …/catalog.tsx | …/palate.tsx | app/log/new.tsx | app/entry/[id].tsx | app/settings.tsx (named per no-false-green #2)` + `app/ file set is EXACTLY the Structural-Seed table (8 files)` subtest | census `files seen: 10 (expected: 8)` — 10 = 2 baseline routes + 8 co-located render tests (the set assert runs on the non-test subset; corpus non-empty guard: present) |
| S1-chrome-place — `wiring-chrome.test.ts` | L1 | RED: group layout / home / drill-in boundaries | ✅ RED ×6: group layout imports BottomBar+GlobalHeader · home catalog/palate import neither · 3 drill-ins import DrillInHeader exactly once, NO BottomBar/GlobalHeader (each names its absent route file) | 6/6 subtests |
| S3-settings-door (static) — `wiring-chrome.test.ts` | L1 | RED: push sites = 0 | ✅ RED: verbatim `⚙ sole settings door: /settings push sites = 0 (exactly 1 required — the ⚙ action wiring; sites: none) — 0 = the door is unwired (baseline state); >1 = a second navigation-chrome settings door (forbidden)` | counter sites: 0, expected 1 |
| B4-spinner-absence — `wiring-spinner.test.ts` | L1 | GREEN GUARD | ✅ GREEN: `[B4-spinner] app/ non-test corpus: files scanned: 2` · `ActivityIndicator matches: 0 across 2 files (guard held)` | corpus > 0 (non-vacuous) |
| B5-splash / B5-anchors — `wiring-config.test.ts` | L1 | GREEN GUARD | ✅ GREEN ×2: `[B5-splash] expo-splash-screen absent (guard held)` · `[B5-anchors] scheme + runtimeVersion anchors intact (guard held)` | — |
| B11-boot-closure — `wiring-nodeclosure.test.ts` | L1 | RED precondition + GREEN closure guard | ✅ RED (precondition, NAMED): `app/_layout.tsx imports the boot module` — absent ⇒ closure precondition unmet; ✅ GREEN GUARD (sweep): `closure: repo modules: 2 · external roots: expo-router, tailwindcss, uniwind` + ZERO network-capable modules/call-sites | guard over the present 2-file scaffold |
| X1 strings parity — `wiring-strings.test.ts` | L1 | RED: new keys absent; GREEN GUARD: 12 ERROR cells + appTitle | ✅ RED ×2: 4 FR-18 contract keys (exact values) absent · 5 placeholder-body keys (verbatim diff: `catalogPlaceholderBody, palatePlaceholderBody, logPlaceholderBody, entryDetailPlaceholderBody, settingsPlaceholderBody` vs `[]`); ✅ GREEN GUARD: `[X1-group3] frozen ERROR cells byte-identical: 12/12 (guard held — additive-only, R-010)` | per-cell counter 12/12 |
| X2-jest-roots — `wiring-config.test.ts` | L1 | baseline RED → **TD-1 config edit applied at ATDD → GREEN** | ✅ GREEN: `[X2-jest-roots] roots + testMatch verified (after the recorded config edit: GREEN)` — roots `src + app + ui-native`, `testMatch **/*.render.test.{ts,tsx}` unchanged | render lane still RED (module-absent, Group ④) |
| X3-lockfile-parity — `wiring-lockfile.test.ts` | L1 | GREEN GUARD (frozen no-op install) | ✅ GREEN: `pnpm-lock.yaml bytes 400017; sha256 ab483cc5…2aa7e6c (baseline ab483cc5…2aa7e6c) — byte-identical` | — |
| X5-appjson-pins — `wiring-config.test.ts` | L1 | GREEN GUARD | ✅ GREEN: `[X5-appjson-pins] plugin set exact + useSQLCipher held (guard held)` | — |
| X7-docs-monorepo — `wiring-docs.test.ts` | L1 | RED: layout rows absent | ✅ RED: `docs/monorepo.md layout: the src/navigation/ row (launch decision · first-open · scroll registry · boot) is absent (layout row pending — step 5)` + `app/` route-tree row absent | — |
| M1-flow-exists — `wiring-maestro.test.ts` | L1 | RED: flow ABSENT (DEV step-5 artifact) | ✅ RED: verbatim `M1: .maestro/shell-smoke.yaml ABSENT (the AC3 real shell flow is DEV's step-5 artifact) — the named ATDD red; post-DEV this parses as a com.forgetfuldrinker Maestro flow`; corpus non-empty guard holds (`.maestro/` = 1 file: the placeholder) | — |
| M2-placeholder-deleted — `wiring-maestro.test.ts` | L1 | RED: placeholder PRESENT at baseline | ✅ RED: `M2-placeholder-deleted` — `.maestro/placeholder-smoke.yaml` present (must be DELETED by DEV, not swapped — AC3) | corpus non-empty guard holds |
| M5-consumers-repoint — `wiring-consumers.test.ts` | L1 | RED: consumers un-repointed; GREEN GUARD: trigger block | ✅ RED ×4: `run-android-smoke.sh` still references the placeholder flow + does not target the TD-5 name · `mobile-e2e.yml` "placeholder smoke" text present · additive shell-cold-start L3 step absent; ✅ GREEN GUARD: the `on:` trigger block is `workflow_dispatch` + `schedule` only (never PR-gated, structural) | — |
| M6-docs-cicd — `wiring-docs.test.ts` | L1 | RED: rows placeholder-era; GREEN GUARD: register intact | ✅ RED ×2: `§Maestro tripwire` row · mobile-e2e inventory row still placeholder-era; ✅ GREEN GUARD: KNOWN-DEFECTS REGISTER intact verbatim (both 2.6-entries) | — |

### Group ④ L2 mocked-native render suites (jest-expo + RNTL; `src/__mocks__/expo-router.ts` (TD-4, relocated — Fix #2); UNIT-LEVEL labeled in ALL 8 files (verified per-file, R-003) — never cited as native nav proof)

Lane counters: **Test Suites: 8 failed, 8 passed, 16 total; Tests: 5 failed, 74 passed, 79 total** (rc=1). The 8 passed are the pre-existing 2.1/2.2/2.3 suites (ui-native chrome ×6 · `quiet-error` · `init-failure-boundary` · `secure-store-options`) — the render lane GAINS the app suites without losing one (X6 non-vacuity).

| Arm (file) | Level | Expected red | Observed | Counter / evidence |
|---|---|---|---|---|
| B3-boot-mount — `app/_layout.render.test.tsx` | L2 | RED: mount absent + baseline-inverted | ✅ RED ×3: `in-flight: initStore invoked ONCE on mount; the tree is the bare background (NO ActivityIndicator, NO title, NO content)` · `failure: {ok:false, code: ERR_STORE_READ_FAILED} ⇒ the REAL 2.3 StoreInitFailureView MOUNTED with the seeded copy` (1 button, `quiet-error`, no code leak, no spinner) · `retry: TRY AGAIN re-invokes the init seam … the RETIRED placeholder is NO MORE` — baseline: composition absent, each arm names the missing piece (not a config crash) | 3/3 subtests |
| B3-index — `app/index.render.test.tsx` | L2 | RED: baseline-inverted (placeholder present / content present) | ✅ RED ×2: `T1 (baseline-inverted): the seeded appTitle placeholder is ABSENT` — verbatim `Expected substring: not "The Forgetful Drinker — placeholder" / Received … "children":["The Forgetful Drinker — placeholder"]` · `T3 (baseline-inverted): the boot surface has NO content — the rendered tree carries no non-empty text`; ✅ GREEN GUARD `T4: a styled bare root renders (non-vacuous tree)` — after Fix #3 (mechanism-agnostic styling signal: `style` prop OR token `className`); the guard pins the styled non-empty root post-retirement | 2 red + 1 guard subtest |
| S2/S3/S4/S5 — `app/(tabs)/_layout.render.test.tsx` | L2 | RED: module absent | ✅ RED (suite import crash): `Cannot find module '../../src/navigation/scroll-registry.ts'` (route modules + registry absent — group chrome, ⚙ door, active/inactive tab arms all ride this suite) | suite-level |
| S2-home-chrome — `app/(tabs)/{catalog,palate}.render.test.tsx` | L2 | RED: routes absent | ✅ RED ×2 (suite import crashes): `Cannot find module './catalog.tsx'` · `Cannot find module './palate.tsx'` | suite-level |
| S2-drillin-chrome — `app/{log/new,settings}.render.test.tsx` | L2 | RED: routes absent | ✅ RED ×2 (suite import crashes): `Cannot find module './new.tsx'` · `Cannot find module './settings.tsx'` (BottomBar absent, DrillInHeader back-only) | suite-level |
| S7-doorway — `app/entry/[id].render.test.tsx` | L2 | RED: seam absent (params-only doorway) | ✅ RED (suite import crash): `Cannot find module '../../src/data/entry-read.ts'` | suite-level |
| Prior suites (X6 render-lane counter) | L2 | GREEN (unchanged) | ✅ GREEN ×8 (see lane counters) — 8 passed suites intact | vacuity-visible via jest counters |

### Group ⑤ L1 harness rework + fixtures (M4 extractor §J/TD-6; M3 negative tripwire)

`bash scripts/tests/test-ci-structure.sh` (direct, redirected — the design's proving-fail command): **rc=1, named**.

| Arm (harness/fixture) | Level | Expected red/green | Observed | Counter / evidence |
|---|---|---|---|---|
| M4 live-flow single-source (re-pointed inventory + arm → `.maestro/shell-smoke.yaml`) | L1/bash | RED: flow ABSENT — named precondition | ✅ RED verbatim: `inventory: missing file .maestro/shell-smoke.yaml` + `maestro flow single-source (M4): .maestro/shell-smoke.yaml ABSENT — the AC3 real flow is DEV's step-5 artifact; the named precondition red at ATDD (never skip-green)` | — |
| M4 legal-pair fixture (`fixtures/maestro-flow-legal/`) | L1/bash | GREEN (anti-false-red) | ✅ GREEN verbatim: `maestro flow: OK — 3/3 asserted value(s) all resolve to module keys [catalogPlaceholderBody, logActionLabel, settingsActionLabel]; module values walked: 3 (per-string key-anchored, TD-6; head -20 removed)` — the anchor is the resolved module KEY, provably not an anonymous value | 3/3 checked/resolved |
| M4 re-pointed planted-drift fixture (`fixtures/maestro-flow-drift/`) | L1/bash | RED/BITE: drifted value named in full | ✅ RED/BIte verbatim: `maestro flow DRIFT (…/maestro-flow-drift/.maestro/shell-smoke.yaml): asserted value not sourced from any module key: "Zephyr drift loom calculist never shipped"` + `3 asserted, 2 resolved to module keys, 1 DRIFTED (named above) — not single-sourced` | 3/2/1 counters |
| M4 anti-truncation fixture (`fixtures/maestro-flow-trunc/`, 26 values, last-only) | L1/bash | GREEN (old `head -20` would false-red) | ✅ GREEN verbatim: `maestro flow: OK — 1/1 asserted value(s) all resolve to module keys [trunc26]; module values walked: 26 (per-string key-anchored, TD-6; head -20 removed)` — the removed truncation is pinned dead | 26 values walked |
| M3 negative tripwire fixture (`fixtures/tripwire/negative-routes-no-flow/`) | L1/bash-gate | VIOLATE: routes present + NO non-placeholder flow | ✅ VIOLATION verbatim: `VIOLATION: maestro-tripwire: .maestro/: tripwire fired — app shell has real routes but only the placeholder smoke flow exists; a placeholder that no-ops green forever is forbidden (epics.md Stories 1.4 / 2.4 / 2.6)` (rc=1) | catch demonstrably live post-repoint |
| M3 baseline tripwire over the live tree | L1/bash-gate | NEUTRAL: placeholder-era honest PASS | ✅ NEUTRAL verbatim: `PASS: maestro-tripwire: placeholder era — trivial smoke flow present` (rc=0) — classified, not a story green; the placeholder flow stays until DEV deletes it with the real flow (step 5) | — |
| M3 gate regression (all fixture arms) | L1/bash-gate | UNCHANGED vs 2.x expectations | ✅ `bash scripts/tests/test-tripwire.sh` rc=0 `PASS [maestro tripwire gate (AC1)]` — epic2-real PASS · epic2-stale VIOLATE · epic2-nomaestro VIOLATE · epic2-fileroute VIOLATE · placeholder-era PASS (verified individually: rc 0/1/0/1/0) | 6 targets |

### Group ⑥ L3 native-live scaffold (glob-EXEMPT `scripts/e2e/`, never auto-picked; precondition-gated fail-closed)

`bash scripts/e2e/run-shell-cold-start-arms.sh` in the devcontainer (direct, redirected): **rc=1**. Verbatim (each named precondition printed exactly once; no arm body ever runs vacuously):

> `PRECONDITION-MISSING: dev build artifact absent — expected a development-build APK at /workspace/.worktrees/agent-E2-S4/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk (override with $SHELL_COLD_OPEN_APK); the app is dev-build-only (SQLCipher — Expo Go cannot run it)`
>
> `L3 shell cold-start arms: RED — preconditions unsatisfied (devcontainer: no host adb listener / no dev build artifact); the named PRECONDITION-MISSING lines above are the honest step-4 red. Run on the host emulator (adb bridge + dev build) for green evidence. Never skip-green.`

| Arm (script) | Level | Expected red at ATDD (devcontainer) | Observed | Counter / evidence |
|---|---|---|---|---|
| C1 shell-smoke flow (AC3 + FR-1 cold-open) | L3 | RED: named precondition | ✅ RED by P2 (dev build artifact absent — the single named line above — the P2 wording is UNCHANGED by the step-8 repair; P1 (host adb listener) HOLDS in this environment (no P1 line emitted). Arm body not run (preconditions gate every body) | counters are MACHINE-PRODUCED (step-8 EC-2 repair — the console-text greps they used are gone): EXPECTED = the flow artifact's assert count (file-counted; zero = named vacuity red) · ACTUAL = the run's EXIT CODE + the captured run output the arm writes itself (a green rc with no capture = NAMED red) · the P4 provisioned-state precondition (first_open_done marker committed) is named in the arm contract + red wording (step-8 EC-3) · the arm force-stops after its settle boot so the flow launch is a true cold start from the provisioned pre-state |
| C2 airplane-mode cold start + 4-route walk (AC2 And / NFR-3) | L3 | RED: named precondition | ✅ RED by the same P2 (both arms gated by P1+P2; native `setAirplaneMode`, Maestro 2.8.0 — TD-7 verified at design; adb fallback recorded-in-script) | same machine-produced counter pair (routes_walked = the generated flow artifact's assert count, gate >= 4 · actual = exit code + capture) · the walk is the design-pinned chain TD-5/§H (＋ → log/new → BACK → ⚙ → settings → back), every step reachable from the P4-provisioned pre-state (step-8 EC-1 repair: the shipped flow asserted the catalog labels on a first-ever landing and tapped a Settings door that only the (tabs) header carries — infeasible from every device state) · the arm's force-stop makes the flow launch a true zero-connectivity cold start |
| C3 scheme-URI entry deep-link (P2, optional) | L3 | RED: named SUB-precondition | ✅ RED by P2 (P3 sub-check `scheme_resolves` requires the dev build to probe `$SCHEME://` — `PRECONDITION-MISSING: scheme deep-link unresolved — dev build artifact absent, cannot probe`); deferral to 4.5 on flakiness, never a silent skip (R-012) | — |

**HOST-EMULATOR GREEN CAPTURE OBLIGATION** (step-8 EC-2 repair, binding on the close chain's host evidence): a green run must capture (a) the flow's exit code (0), (b) the full run output — the arms write it themselves to a private mktemp dir and print the path on the GREEN line (RETAINED; attach it to the close packet's evidence), (c) the flow file the run executed. Absence of any of the three on a green run is a NAMED red — never a console-text guess (no-false-green #2; the 2.3 device-side-observable discipline). A per-run 1800 s budget (`$SHELL_COLD_OPEN_MAESTRO_TIMEOUT`) makes a wedged device a named red. The devcontainer state is UNCHANGED by the repair: rc=1, the single named P2 line above, arm bodies never run (P4 is arm-scoped like P3 — reached only after P1+P2 hold).

---

## Composite Run Evidence

### Wave 1 — L1 node --test (mobile lane)

- `pnpm install --frozen-lockfile` → **rc=0** ("Already up to date"; frozen; lockfile untouched).
- `bash scripts/dev/test-unit.sh --filter=mobile` → **rc=1** (wrapper digest: 20 failing names + expected/received + tail-35; digest name list is structurally capped at `MAX_NAME_LINES=20` and `VERBOSE=1` passes through only GREEN runs — `lib-filter.sh` design).
- Lane census (one-off direct `node --test`, redirected — the wrapper cannot emit a full RED census; no fix→retest loop): **rc=1; `ℹ tests 159 / pass 119 / fail 40 / cancelled 0 / skipped 0`**. The 40 failing subtests = EXACTLY the designed red-arm set (Group ①/②/③ lists above: B1×4, B2×4, B7-registry, B7-module, B8, B9×3, S6×4, S7-seam×2, S1-route-set, S1-chrome-place×6, S3, B11-precondition, X1×2, X7, M1, M2, M5×4, M6×2) — no unexplained failures, no passing designed red. The 119 pass = the 2.1/2.2/2.3 existing suites (keep-green) + the honestly-classified guards (B4, B5×2, B7-seedrows, B11-closure, X1-group3, X2 post-edit, X3, X5).
- Module-absent causes verbatim (design "module-absent reds, never config crashes"): `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '…/src/navigation/{launch-decision,boot,first-open,scroll-registry}.ts'` · `…/src/data/{draft-read,entry-read}.ts'`.

### Wave 2 — L2 jest-expo + RNTL (`pnpm test:render`, redirected)

- **rc=1; Test Suites: 8 failed, 8 passed, 16 total; Tests: 5 failed, 74 passed, 79 total.**
- 7 suites crash at import with NAMED module-absent causes (Group ④). `_layout` + `index` load the baseline tree and fail at assertion level: 3 B3-boot-mount behavioral reds + 2 B3-index baseline-inverted reds (`T1` placeholder-present verbatim diff · `T3` content-present).
- Pre-existing 8 suites GREEN (X6 render-lane non-vacuity): the render lane gains the 8 app suites without losing one.

### Wave 3 — harness + gates

- `bash scripts/dev/test-integration.sh` (canonical) → all **11 gates PASS** (`check-circular-deps` · `check-consistency` · `check-externalized-strings` · `check-import-boundaries` · `check-maestro-tripwire` (post-refinement) · `check-network-ban` · `check-no-secrets` · `check-purity` · `check-skeleton-shape` · `check-token-only-styling` · `check-workspace-protocol`) then `test-adb-connectivity` PASS · `test-bmad-toolchain` PASS · halted at `test-ci-behavior.sh`.
- **Live CI probes excluded from single-session ATDD evidence (2.3 precedent, verbatim in the 2.3 checklist): `test-ci-behavior.sh`/`test-credential-channel.sh` push live `ci-probe/*` branches + poll GH Actions — beyond a session window.** The observed `clean` probe reading (expected SUCCESS, got failure) is the EXPECTED TRANSIENT: the probe branches from story HEAD, which carries the intentionally-red lanes at ATDD (ci.yml runs `pnpm test` + `pnpm --filter mobile test:render` — the design's red lives in exactly those lanes; `test-ci-structure.sh` itself is NOT in ci.yml, so the M4 harness red does not leak to CI). The probe recovers at step 5's green lanes. Probe hygiene verified: `git ls-remote origin 'refs/heads/ci-probe/*'` empty (self-cleaned by the trap); open PRs = the founder's dependabot set only (no `ci-probe` PRs).
- `bash scripts/tests/test-ci-structure.sh` (direct, the design's proving-fail command) → **rc=1, named** (M4 live-flow precondition) with the FULL fixture triad provable at ATDD (Group ⑤ verbatim).
- `bash scripts/tests/test-tripwire.sh` → **rc=0 PASS** (live NEUTRAL + negative fixture VIOLATE + all 2.x fixture outcomes unchanged).

### Wave 4 — L3 + tripwire (see Group ⑥ / ⑤ tables for verbatim lines)

- `bash scripts/e2e/run-shell-cold-start-arms.sh` → **rc=1**, the single named `PRECONDITION-MISSING` line above (P2; P1 holds in this environment); arms vacuously never run.

### Existing gates + keep-green contract

- Keep-green set verified in the ATDD state (Wave 3 sweep, all PASS). Terminal (`check-all.sh` + Biome + typecheck + `turbo run lint typecheck test build --force`) belongs to step 5/terminal per design — the ATDD state's lane reds make `check-all` red BY DESIGN at this window and green at the terminal. No flow/test file leaks a red into the `ci.yml` surface except the two test lanes (named above, transient by construction).

---

## Pinned Contract Points (DEV implements TO these; recorded TD refinements)

- **TD-1** — `jest.config.js`: roots GAIN `<rootDir>/app`, RETAIN `src` + `ui-native/src`; `testMatch **/*.render.test.{ts,tsx}` UNCHANGED (node-lane discovery stays TS; R-009). APPLIED at ATDD (recorded config edit — the X2 arm now reads GREEN).
- **TD-2** — `launch-decision.ts`: the `branch` field (`firstEver`/`draftResume`/`catalog`) is the CONTRACT discriminator; `destination` shared by design; the 4-row table ORDER is pinned (first-ever beats orphan draft).
- **TD-3** — `boot.ts` factory: injectable deps (`initStore`, marker read/commit, `readDraftRow`, `RouterLike`) returning the `BootOutcome` kind (scaffold's verified refinement: the L1 arms exercise the returned kind, not a bare `Promise<void>`); destination/branch table, failure journey, in-flight bareness pins unchanged.
- **TD-4** — `__mocks__/expo-router.ts` manual node-module auto-mock (recording `router` · render-through `Stack`/`Tabs` with NO native tab bar · faithful `useFocusEffect` · `__control` surface), verified against installed `expo-router@57.0.12` (no official preset in this version). **REFINED PLACEMENT (Fix #2): `apps/mobile/src/__mocks__/expo-router.ts`** — TD-1's `roots` removes the project root from the haste roots, so a rootDir-level `__mocks__/` is NOT discovered for node-module auto-mock (observed: the baseline `_layout`'s REAL `Stack` ran and threw `useLinkPreviewContext must be used within a LinkPreviewContextProvider` pre-repair). Mechanism (manual mock, auto-applied, no `jest.mock()` call) retained; the three suites that drive the double import `__control` from the mock's path (repointed).
- **TD-5** — flow pinned name `.maestro/shell-smoke.yaml` (step contract per design §H; the shell wires `testID` props through — final values recorded in the step-5 flow pass: the 2.1 chrome's fixed testIDs are the flow's final values — `global-bottom-bar` · `global-tab-catalog` · `global-tab-palate` · `global-log-button` · `global-header` · `global-header-action` · `drill-in-header` · `drill-in-header-exit`; the flow itself targets by visible text / accessible label — Maestro's reliable channel on the RN host; the ⚙ icon has no visible text and surfaces as the "Settings" SR label). Flow step chain as §H: `launchApp` → assert `Catalog`/`Palate` + the catalog placeholder body → `tapOn "Log a pour"` → assert the log placeholder body → "Back" → tab pair (assert both bodies) → `tapOn "Settings"` → assert the settings placeholder body → "Back". Every `assertVisible` value single-sources to a `src/strings/en.ts` key (M4 per-string; the four FR-18 contract values + two placeholder-body values).
- **TD-6** — `maestro_flow_sourced` REWORKED: PASS iff ≥1 asserted string AND EVERY asserted value resolves to ≥1 module key (per-string, not any-value); anchor = the module KEY (named in the PASS line); FAIL names EVERY drifted value in full (no cap); `checked/resolved/drifted` counters; `head -20` DELETED (all values walked — the trunc fixture pins it dead); `req_file` re-pointed to the TD-5 flow (absent flow = named ATDD red). PROVEN by the fixture triad at ATDD.
- **TD-7** — L3 airplane arm uses Maestro-native `setAirplaneMode: enabled|disabled` (verified available at 2.8.0 — introduced 1.37.0, Android-only matches the target); the adb `airplane_mode_on` fallback is a recorded-in-script contingency only.
- **TD-8** — C3 optional deep-link arm (`forgetfuldrinker://entry/<FIXT-id>`); P3 sub-precondition named; on flakiness ⇒ named finding + deferral to 4.5, never a silent skip (R-012).
- **TD-9** — `FIRST_OPEN_META_KEY` value pinned `"1"`; the key NAME is DEV-final within the device-local class (proposed `first_open_done`); registry comment classifies it DEVICE-LOCAL (never travels in backups); written EXACTLY ONCE on the first launch's committed decision; `META_SEED_ROWS: []` stays byte-unchanged.
- **TD-10** — `scripts/e2e/run-shell-cold-start-arms.sh` self-contained (2.3 precedent — no cross-story refactor), GLOB-EXEMPT, preconditions P1/P2 (+P3 for C3) fail-closed with exact named wording, `--burn-in N` flake accounting copied from 2.3.
- **NEW pin (Fix #4, this session)** — `check-maestro-tripwire.sh` era detector REFINED (only non-test-file edit of this step): a route DIRECTORY under `app/` counts as a real route only if it holds ≥1 NON-TEST file, and the top-level file scan skips `*.test.*`. Rationale: the 2.4 co-located render suites create `app/(tabs)/`, `app/entry/`, `app/log/` holding ONLY `*.render.test.tsx` — the pre-refinement detector (any dir = real routes) flipped the placeholder-era gate to a FALSE real-routes VIOLATION in the ATDD state (observed, then repaired). Production route files can never be named `*.test.*` under the repo's lane-discovery conventions (R-009), so the catch cannot be evaded; all six 2.x/2.4 fixture outcomes verified byte-identical (Group ⑤). **HANDOFF:** the M6 `docs/ci-cd.md` §Maestro tripwire row update (step 5) must document the refined era rule.

---

## Implementation Checklist (DEV green-phase map — loop step 5, ordered per design Exec Order §2)

Per-group red inventory DEV turns green (each row red PROVEN above):

- **Group ① (4 L1 suites, 13 red subtests):** implement `src/navigation/launch-decision.ts` (B1×4 — table + branch discriminator, TD-2) · `src/navigation/boot.ts` (B2×4 — TD-3 factory: ok/retry/failure journey; the module's ABSENCE is what B2/B8 red on) · `src/data/draft-read.ts` (B9×3 — non-empty-payload semantics, TD-5 seam) · `src/data/entry-read.ts` (S7-seam×2 — one-id seam, E2 not-found shape).
- **Group ② (3 L1 suites, 8 red subtests):** implement `src/navigation/first-open.ts` (B7-module — exports + "1" pin, TD-9) + the `schema.ts` registry DEVICE-LOCAL line (B7-registry) + via `boot.ts` (B8 exactly-once) · `src/navigation/scroll-registry.ts` (S6×4 — §F contract: focus register / blur unregister / stale-never-fires / one-per-tab).
- **Group ③ (6 L1 wiring suites, 20 red subtests):** seed the `app/` route block per the §B table EXACTLY (S1-route-set + S1-chrome-place×7: `app/(tabs)/_layout.tsx` group chrome w/ native bar suppressed · `(tabs)/catalog.tsx` · `(tabs)/palate.tsx` · `log/new.tsx` · `entry/[id].tsx` · `settings.tsx` · the ⚙ `router.push('/settings')` sole door — S3). **Step-5-owned exclusions (per dispatch + design):** delete `.maestro/placeholder-smoke.yaml` (M2 — deletion, NOT in-place swap) · author the `src/navigation/boot.ts` production module · author `.maestro/shell-smoke.yaml` (M1, TD-5 — records final testID values in this checklist in the same pass) · repoint `run-android-smoke.sh` + `mobile-e2e.yml` (M5×4) · update `docs/ci-cd.md` rows (M6×2 — incl. the refined tripwire-era rule, TD-refinement #4) + `docs/monorepo.md` rows (X7) · `src/strings/en.ts` ADDITIVE keys only (X1 reds — the 4 FR-18 contract keys with exact values + 5 placeholder-body keys; the 12 ERROR cells + `appTitle` stay byte-touched-NOT).
- **Group ④ (8 L2 suites, 5 red tests + 7 suite-level import crashes):** the route seed + registry/seam modules make the import crashes disappear; the behavioral reds then exercise: B3-boot-mount×3 (boot composition in the root `_layout` — in-flight bare / `StoreInitFailureView` mount / retry recovery) + B3-index T1/T3 (boot surface bare — placeholder RETIRED; T4 guard must stay GREEN). **Note:** the TD-1 jest `app/` root + the TD-4 mock (at `src/__mocks__/`) are ALREADY in place — DEV needs no config work for the L2 lane.
- **Group ⑤ (harness — already green where it must be):** the extractor rework + triad + negative tripwire fixture are the step-4 deliverable and PROVEN this session; step 5's flow simply makes the live single-source arm resolvable (M4 live red → green) and the placeholder deletion + flow keep the real-routes tripwire green (M3).
- **Group ⑥ (L3 — host-emulator evidence):** run `bash scripts/e2e/run-shell-cold-start-arms.sh` on Stirling's host emulator over the adb bridge with the dev build (or `$SHELL_COLD_OPEN_APK`) — C1 flow green IS the FR-1 cold-open proof; C2 airplane walk with `routes_walked ≥ 4` + `airplane_confirmed`; C3 optional (P2) — on flakiness record the named finding + deferral to 4.5, never a silent skip. The devcontainer stays precondition-red BY DESIGN (recorded; trace step 9 may carry it as a NAMED precondition CONCERN — never skip-green).
- **Terminal (design):** full `scripts/check-all.sh` + Biome + typecheck + `turbo run lint typecheck test build --force` (0-cached) + wrapper lanes with vacuity-visible counters (X6: node-lane count unchanged; render lane gains the app suites) + `test-ci-behavior.sh` clean probe recovers green once both test lanes are green (named transient above).

**Guard list DEV must keep green (honestly classified, Group tables):** B4 spinner-absence (corpus 2 files, 0 matches) · B5 splash-absence + scheme/runtimeVersion anchors · B7-seedrows `META_SEED_ROWS: []` · B11 closure zero-network (post-impl: the closure GROWS with `src/navigation/` — the sweep must still name zero network-capable modules) · X1-group3 12/12 frozen ERROR cells + `appTitle` untouched · X3 lockfile byte-identical (zero new deps — zero new runtime deps are planned; any diff must be baseline-attributed) · X5 app.json plugin set · X2 jest roots shape · T4 styled-bare-root (index) · M5 `on:` trigger block dispatch+schedule only · M6 known-defects register verbatim (2.6's to close).

---

## Green-at-Baseline (honestly classified — guards, NOT story contract greens)

| Guard | Justification (non-vacuous) |
|---|---|
| B4 spinner-absence | `app/` non-test corpus = 2 files scanned, 0 `ActivityIndicator` matches — catches boot in-flight creep (FR-1 absolute) |
| B5 splash / B5 anchors | `app.json` has no `expo-splash-screen`; `scheme: forgetfuldrinker` + `runtimeVersion policy appVersion` intact (deep-link + OTA anchors) |
| B7-seedrows | `META_SEED_ROWS = []` — the first-open key is a runtime write, never a seed row (2.3 invariant) |
| B11 closure (sweep half) | the present 2-module closure names zero network-capable modules (AD-1/NFR-3 structural companion; the precondition half is the NAMED red) |
| X1-group3 | 12/12 frozen ERROR cells byte-identical additive-only (R-010) + `appTitle` untouched |
| X2 jest-roots | GREEN by CONSTRUCTION at ATDD (the TD-1 recorded config edit applied this step) — shape `src + app + ui-native`, `testMatch` unchanged |
| X3 lockfile | sha256 byte-identical to baseline (`ab483cc5…`) — frozen no-op install, zero new deps |
| X5 app.json pins | exact SDK-pinned plugin set (`expo-router` · `expo-sqlite`+`useSQLCipher` · `expo-secure-store`) held |
| T4 styled-bare-root (index) | after Fix #3 the styling signal is mechanism-agnostic (`style` OR token `className`): baseline root paints via uniwind `className` ⇒ GREEN at baseline; its value post-implementation = the root view survives the placeholder retirement styled + non-vacuous (not an empty/error tree) |
| M5 structural trigger | `mobile-e2e.yml` `on:` block = `workflow_dispatch` + `schedule` only — never PR-gated |
| M6 known-defects register | both 2.6-entries (debug-variant bundle · exact-match/interpolated copy) intact verbatim — this story closes neither |

None is a story-contract green; each guards a real invariant over a non-empty target.

---

## In-Flight Fixes Recorded at ATDD (scaffold self-detected; never shipped broken)

1. **(session 1, claimed, UNVERIFIED)** session 1's checklist claimed two crash-recovery repairs; its Observed cells were left blank (it died before proving any arm), and this session could not reproduce its claimed defects, so the two repairs ride along UNAUDITED. Provenance only — no defect re-observed.
2. **(session 2) TD-4 mock placement + imports.** Pre-repair, the `_layout` suite rendered the baseline `Stack` from the REAL `expo-router` (mock undiscovered) and threw `useLinkPreviewContext must be used within a LinkPreviewContextProvider` — a crash the B3 arm names as "the journey arms each name the missing piece; never a config crash", and which the design's TD-4 rationale ("jest uses rootDir `__mocks__/` automatically") did not anticipate: **TD-1's `roots` (src + app + ui-native) removes the project root from the haste roots, so a rootDir-level `__mocks__/` is not discovered.** Fix: `git mv apps/mobile/__mocks__ apps/mobile/src/__mocks__` (inside a declared root — auto-mock discovery restored, verified) + repointed the three `__control` imports (`app/_layout` · `app/(tabs)/_layout` · `app/entry/[id]`) + recorded the substitution in the mock header. Post-repair: the `_layout` suite fails on its three DESIGNED behavioral reds (Group ④).
3. **(session 2) T4 mechanism pin.** `app/index.render.test.tsx` T4 asserted `root.props.style` truthy — pinning the styling MECHANISM, which the design leaves DEV-final (§G pins the bare-background OUTCOME); the baseline paints via uniwind `className` (no `style`), so T4 reded for the wrong reason. Fix: accept a style prop OR a token `className` (non-vacuity retained: the root type + a styling signal). T4 is now GREEN at baseline as its NAME says (guard), and cannot false-red a legitimate DEV implementation.
4. **(session 2) `check-maestro-tripwire.sh` era-detector refinement (the only non-test-file edit).** Pre-refinement the detector ("any directory under `app/` = real routes") flipped to a FALSE real-routes VIOLATION in the ATDD state — the co-located render suites create `app/(tabs)/`, `app/entry/`, `app/log/` holding ONLY `*.render.test.tsx` — breaking the design's neutral-baseline classification + the keep-green contract while naming a reason (real routes) that is untrue (no PRODUCTION route exists). Fix: a route dir counts only if it holds ≥1 non-`*.test.*` file; the file scan skips `*.test.*` — production routes can never match that pattern under the repo's lane conventions. Verified: live tree = `PASS: … placeholder era — trivial smoke flow present` (rc=0, NEUTRAL as designed); `fixtures/tripwire/negative-routes-no-flow` = VIOLATION (the 2.4 post-repoint proof); all six 2.x fixture outcomes byte-identical (Group ⑤). **HANDOFF (step 5, M6):** `docs/ci-cd.md` §Maestro tripwire row must document the refined era rule.

The TD-1 jest-root/CSS-stub TEST-side edits stand as session 1 authored them (verified: roots `src + app + ui-native`, `testMatch` unchanged, css stub mapped).

---

## R-001/R-002/R-003/R-004 Mitigation Check (design-mandated, this step's halves)

| Risk | This step's half | Live? |
|---|---|---|
| R-001 extractor rework integrity | the fixture triad (legal PASS anti-false-red · planted-drift BITE named-in-full · 26-value trunc PASS anti-false-red against the removed `head -20`) is PROVEN at ATDD on the reworked harness (Group ⑤) | ✅ |
| R-002 branch-discriminator collapse | the TD-2 distinctness arm (`B1-table-resume` — result NOT structurally identical to the first-ever row) + all 4 table rows red at baseline, green post-impl | ✅ |
| R-003 mocked-evidence labeling | ALL 8 L2 files carry the UNIT-LEVEL label (verified per-file, 1–2 occurrences each) — "never cited as native navigation/routing proof"; native proof is L3-only (precondition-gated, host-emulator-primary) | ✅ |
| R-004 absence guards | B4 spinner / B5 splash / M2 placeholder-deleted (assertion of ABSENCE, not in-place swap) / M1 corpus-non-empty / every static arm's haystack-present + needle-unique + counter discipline — all live (Groups ③/⑤) | ✅ |

---

## Knowledge Base References Applied

House taxonomy carried from 2.1–2.3 designs: P×I on 1–3, ≥6 = high, P0–P2 by AC-criticality, L1/L2/L3 by mock-distance; the no-false-green canon (fail-loudly-named preconditions on every L3 arm; counters > 0 on every table/sweep/census arm; the three needle/vacuity guards on every grep-based proof — haystack-present, needle-unique, definitive channel; the extractor's anti-rot arm keeps the rework itself from rotting); TD/fixture/planted-needle precedent; the 2.3 checklist convention (this file's shape); wrapper-capped evidence with `lib-filter.sh` digest semantics (20-name cap; VERBOSE passes through green only — RED censuses taken by one-off redirected direct runs, never a fix→retest loop).

---

## Notes

- **FINDINGS (mandatory, verbatim per dispatch):** prior step-4 attempt crashed on context overflow (orchestrator-observed); partial scaffolds recovered per wave review. **Corrected inventory:** session 1's partials were two UNPUSHED local commits (`03d83db` waves 1+2 · `76960ee` waves 3+4) + the untracked checklist skeleton — not uncommitted worktree files. Every committed file was treated as draft, re-proven by execution (w1–w4), and three defects repaired (Fix #2–#4; #1 unverified, provenance recorded).
- **Live CI probes** (`test-ci-behavior.sh`/`test-credential-channel.sh`) are excluded from single-session ATDD evidence per the 2.3 precedent; the ATDD-window `clean` probe failure is the expected transient (story branch carries the intentionally-red lanes; `ci.yml` runs exactly those lanes) and the probe self-cleaned (hygiene verified via `ls-remote`; no `ci-probe` PRs open).
- **Residual step-5 / terminal items:** the step-5-owned exclusions (placeholder deletion · `boot.ts` production module · flow + consumers + docs repoints · L3 host-emulator green evidence) per the Implementation Checklist; the M6 docs row must carry the refined tripwire-era rule (Fix #4); terminal `check-all.sh` + Biome + typecheck + 0-cached turbo + X6 counters; the TD-5 flow's final `testID` values are to be recorded here in the same pass as the flow (step 5).
- **Step-8 (2026-08-19) L3 contract repair** (step-7 findings EC-1/EC-2/EC-3, commit `f489c40`): the C1/C2 counter cells above are the CURRENT arm contract (machine-produced counters — artifact count + exit code + captured output — never console-text; the P4 provisioned-device precondition; the HOST-EMULATOR GREEN CAPTURE OBLIGATION recorded in-group). The verbatim devcontainer red line quoted in the group table remains exactly reproducible: the P2 line's wording is byte-identical, P1 still holds, and P4 is arm-scoped like P3 (reached only after P1+P2 — in the devcontainer never reached). The ATDD red-row observations themselves are untouched historical evidence.
- No `sprint-status.yaml` touch at any point. All gate/harness/wrapper evidence of this step is reproducible from the recorded commands in the Composite Run Evidence section.
