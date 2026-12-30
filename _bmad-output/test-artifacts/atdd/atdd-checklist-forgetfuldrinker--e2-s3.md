---
runScope: story
runKey: story-forgetfuldrinker--e2-s3
storyId: '2.3'
storyKey: !!str forgetfuldrinker--e2-s3
ticketRef: 2.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s3.md
stepsCompleted: ['step-c-01', 'step-c-02', 'red-phase-scaffolds', 'red-execution-evidence']
lastStep: 'red-execution-evidence'
lastSaved: '2026-08-17'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - apps/mobile/src/data/wiring-config.test.ts
  - apps/mobile/src/data/wiring-pins-edge.test.ts
  - apps/mobile/src/data/wiring-docs.test.ts
  - apps/mobile/src/data/static-corpus.test.ts
  - apps/mobile/src/data/key-lifecycle.test.ts
  - apps/mobile/src/data/pragma-key.test.ts
  - apps/mobile/src/data/debounce.test.ts
  - apps/mobile/src/data/draft-singleton.test.ts
  - apps/mobile/src/data/migrations-bookkeeping.test.ts
  - apps/mobile/src/data/migrations-rollback.test.ts
  - apps/mobile/src/data/connection-open.test.ts
  - apps/mobile/src/data/meta.test.ts
  - apps/mobile/src/data/writer-seam.test.ts
  - apps/mobile/src/data/schema.test.ts
  - apps/mobile/src/data/secure-store-options.render.test.tsx
  - apps/mobile/src/data/init-failure-boundary.render.test.tsx
  - scripts/tests/lib/store-key-sweep.mjs
  - scripts/tests/test-store-key-sweep.sh
  - scripts/tests/fixtures/sweep-key-planted/live-corpus/src/data/dirty-logger.ts
  - scripts/tests/fixtures/sweep-key-planted/export-corpus/src/data/dirty-export.ts
  - scripts/tests/fixtures/sweep-key-planted/clean-corpus/src/data/clean-data.ts
  - scripts/e2e/run-store-native-arms.sh
inputDocuments:
  - _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  - _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  - _bmad-output/planning-artifacts/implementation-loop-manual.md
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md
  storyId: '2.3'
  storyKey: 2-3-encrypted-local-store-ota-safe-schema
  storyFile: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-2-3-encrypted-local-store-ota-safe-schema.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-3-encrypted-local-store-ota-safe-schema.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-encrypted-local-store-ota-safe-schema-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-3.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
---

# ATDD Checklist — Story 2.3: Encrypted Local Store & OTA-Safe Schema

**Date:** 2026-08-17
**Author:** Murat (bmad-tea, loop §3 step 4, fresh worktree session)
**Primary Test Levels:** L1 `node --test` (static + pure + recording-double), L2 jest-expo/RNTL (UNIT-LEVEL labeled), L3 bash+adb native-live (precondition-gated)
**Worktree:** `/workspace/.worktrees/agent-E2-S3` (branch `agent/E2-S3`, baseline `ae77ae460bd93547d19bbb488734fa9ba782aaf5`)
**Status:** RED PHASE COMPLETE — all P0 arms scaffolded and PROVEN red; DEV starts on this evidence

**Ordering rule honored:** red-phase scaffolds authored and PROVEN red BEFORE any implementation — scaffold-only invariant verified: no `apps/mobile/src/data/*.ts` production module, no `app.json` edit, no `package.json`/`pnpm-lock.yaml` edit, no `docs/*` edit was made this step (`git status` shows only untracked test/fixture/script/artifact files; zero tracked-file modifications).

---

## Story Summary

Encrypted on-device SQLCipher store whose upgrades never break data: config-plugin + `PRAGMA key` wiring, SecureStore-only key lifecycle (device-only accessibility class), spine-ER `draft`/`meta` schema with one long-lived connection and a ≤500 ms debounced write helper, the 2.2 Quiet Error init-failure surface on the domain vocabulary, and forward-only OTA-surviving migration machinery. Red scaffolds preceded all implementation (interleave contract).

---

## Environment Actions Taken (recorded per dispatch ticket)

| Action | Command | Before counts | After counts | Drift check |
|---|---|---|---|---|
| Pristine baseline probe | `node --test` in `apps/mobile` (no `node_modules`) | 13 tests · 12 pass · **1 fail** (`ERR_MODULE_NOT_FOUND @forgetfuldrinker/design-tokens` — environmental, byte-identical baseline per step-3 finding) | — | — |
| Frozen install to realize L2 + schema arms | `pnpm install --frozen-lockfile` (worktree root) | 42/14/28 (post-scaffold, pre-install; the 28th fail = environmental) | 42/15/27 (environmental fail closed: `global-css-tokens` green; exactly the 27 ATDD reds remain) | `git status` manifest/lockfile: ZERO modifications (frozen install, full lockfile integrity — `test-frozen-lockfile.sh` PASS) |
| Hardest gates re-run post-install | `scripts/tests/test-supply-chain-ratchet.sh`, `test-frozen-lockfile.sh` | — | both PASS (R-008 baseline-diff digest for DEV's post-dep-adds runs) | no exclusion-list edits (founder-owned; today's 15:52Z/23:59Z lapse is a watchpoint, never a story attribution without byte-identical diff proof) |

Note for DEV: `node_modules` now EXISTS in this worktree (gitignored). The environment note from the test design (`global-css-tokens` resolution failure) is CLOSED by this install.

---

## Acceptance Criteria

1. SQLCipher wired via config plugin + `PRAGMA key`; `drizzle-orm@0.45.2` exact + matching `drizzle-kit`; key generated at first launch, stored only in SecureStore; sweep proves key never logged/exported/backed-up; EAS-development-build requirement documented (hedge removed).
2. `draft` (singleton id=1, JSON, ISO-8601 `updated_at`, debounced ≤500 ms) + `meta` tables; one long-lived connection; init failure → `ERR_STORE_READ_FAILED` through the 2.2 Quiet Error path — never a crash, never a blank screen.
3. Migration chain re-applied after update delivery survives (forward-only continuation, data intact); failed/rolled-back migration leaves prior state readable; missing key fails closed with a Quiet Error, not a crash.

---

## Red-Phase Verdict Table (arm × expected-red × observed-red — non-vacuous evidence)

### Group ① L1 static wiring (fs-only; runs without `node_modules`)

| Arm | File | Expected red @ baseline | Observed red | Evidence |
|---|---|---|---|---|
| A1-config arm A (expo-sqlite + `useSQLCipher: true` plugin) | `wiring-config.test.ts` | YES (plugins = `["expo-router"]`) | ✅ RED as designed | `AssertionError: plugins must include expo-sqlite (SQLCipher-at-rest wiring…)` |
| A1-config arm B (expo-secure-store plugin) | same | YES | ✅ RED as designed | names the missing plugin |
| A1-config arm C (newArchEnabled + runtimeVersion guard) | same | NO — honest GREEN guard | ✅ GREEN (guard, drift alarm; classified per design PARTIAL convention) | pass asserted against baseline JSON |
| A1-backup-channels arm D (default exclusion not overridden) | same | YES (plugin absent ⇒ discipline vacuous → fail naming absence) | ✅ RED as designed | names the plugin-absence precondition |
| A1-pins+edge arm A (root drizzle pins guard) | `wiring-pins-edge.test.ts` | NO — honest GREEN guard | ✅ GREEN (drift alarm) | `drizzle-orm@0.45.2`/`drizzle-kit@0.31.10` exact found |
| A1-pins+edge arms B/C/D (runtime row, domain edge, expo deps) | same | YES | ✅ RED ×3 as designed | `undefined` vs pinned specs; messages name 2.2 Amendment #1 edge + exact-pin rule |
| A1-docs arms A/B (hedge ABSENT + requirement needles both docs) | `wiring-docs.test.ts` | YES (hedges verbatim at `monorepo.md:153`/`ci-cd.md:151`) | ✅ RED ×2 as designed | hedge `"SQLCipher later"` / `"(dev build — never Expo Go)"` + absent `EAS development build` named; line-count counters printed |
| A1/A2-wiring (L3 script inventory + cadence row in `ci-cd.md`) | same | YES | ✅ RED as designed | `run-store-native-arms.sh` + `dispatch|weekly` single-row needle = 0 rows |
| §D single PRAGMA site / second-emission | `static-corpus.test.ts` | YES (corpus empty ⇒ RED naming emptiness, never a pass) | ✅ RED ×2 as designed | vacuity guard fires first: "corpus emptiness: …zero non-test sources" |
| §A composition-root purity | same | YES | ✅ RED as designed | guarded red on named emptiness |
| A2-schema NEGATIVE (no `entries` table) | same | YES | ✅ RED as designed | guarded red on named emptiness |
| §G boundary specifier needle + never-string-produced code | same | YES | ✅ RED as designed | `init-failure-boundary.ts absent` named |
| A1-securestore channel discipline (static half) | same | YES | ✅ RED as designed | guarded red on named emptiness |
| A2-schema import whitelist | same | YES | ✅ RED as designed | `schema.ts absent` named |
| corpus vacuity guard | same | YES | ✅ RED as designed | assertion failure NAMES the emptiness (`zero non-test sources — every corpus arm below is RED naming this emptiness`); sweep-side live counter shows `files scanned: 2` (app/ half) |

### Group ② L1 pure core (zero external imports; RED = module-absent `ERR_MODULE_NOT_FOUND`)

| Arm | File | Expected red | Observed red | Evidence (red contract: missing module named exactly) |
|---|---|---|---|---|
| A1-keygen (64-hex form, wrong-width rejection, no-regen reuse) | `key-lifecycle.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/key.ts'` |
| A1-orphankey (P1 decision table ×2 rows) | same | YES | ✅ RED | same file-level module-absent red |
| A3-failclosed-map L1 half (missing-key ⇒ fail-closed token ×2 cases, counter) | same | YES | ✅ RED | same |
| A1-pragma (canonical emission `PRAGMA key = '<64-hex>';`, 2-quote discipline, 5 rejection probes w/ counter) | `pragma-key.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/pragma-key.ts'` |
| A2-debounce (window pin 500, burst-of-5 coalesce, leading waits, boundary flush, flush no-op, unchanged-never-schedules; injected clock/scheduler — zero real timers) | `debounce.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/draft-writer.ts'` |
| A2-singleton + A2-updatedat (id=1 upsert shape, [1, payload, ISO] tuple, ISO-8601-Z regex w/ injected clock) | `draft-singleton.test.ts` | YES | ✅ RED | same |
| A3-bookkeeping (continuation/no-op/gap-fails-loudly/ascending + table counter) | `migrations-bookkeeping.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/migrator-bookkeeping.ts'` |
| A3-rollback-pure (injected fault ⇒ last-good bookkeeping, prior-state readability, resume-at-fault-point; tx counters) | `migrations-rollback.test.ts` | YES | ✅ RED | same |

### Group ③ L1 seam / recording-double (zero external imports unless noted)

| Arm | File | Expected red | Observed red | Evidence |
|---|---|---|---|---|
| A2-connection (memoized open ×1, PRAGMA-key statement position 0, exactly-one PRAGMA emission) | `connection-open.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/connection.ts'` |
| A2-singleton — shipped inside `draft-singleton.test.ts` (group ② per design Exec-Order re-list) | — | YES | ✅ RED | covered above |
| A2-meta (seeded-empty `META_SEED_ROWS = []`, byte-equal round-trip, upsert discipline) | `meta.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/meta.ts'` |
| A2-writer-seam (concurrent writers serialize; mid-queue failure drains FIFO) | `writer-seam.test.ts` | YES | ✅ RED | `Cannot find module '…/src/data/writer.ts'` |
| A2-schema (spine-ER exact: `draft{ id INTEGER PK, draft_entry JSON, updated_at TEXT }`, `meta{ key TEXT PK, value TEXT }`, ownership comment block) | `schema.test.ts` | YES | ✅ RED — **realized post-install** (imports `drizzle-orm` per design assumption 2; frozen install done; red = `Cannot find module '…/src/data/schema.ts'`) | jest-free `node --test` red on the missing schema module |

### Group ④ L2 mocked-native units (jest-expo + RNTL; BOTH files carry the verbatim header `UNIT-LEVEL (mocked native bridges) — never cited as at-rest/keychain/real-migration proof`)

| Arm | File | Expected red | Observed red | Evidence |
|---|---|---|---|---|
| A1-securestore (options-object intercept: `keychainAccessible` ends `THIS_DEVICE_ONLY`; WHEN_UNLOCKED negative; byte-equal reuse; self-proof) | `secure-store-options.render.test.tsx` | YES (module absent) | ✅ RED pinning the module under test | `Cannot find module './key.ts' from 'src/data/secure-store-options.render.test.tsx'` (virtual mocks keep acquirable-dep noise out — recorded fix below) |
| A2-initfail (code exact-match via pinned re-export; REAL QuietError + REAL strings; verbatim seeded pair; NO `ERR_` literal vacuity-guarded; exactly one action) | `init-failure-boundary.render.test.tsx` | YES (boundary absent) | ✅ RED pinning the module under test | `Cannot find module './init-failure-boundary.ts' from 'src/data/init-failure-boundary.render.test.tsx'` |
| A2-retry (P1; press ×1-per-press counter, failure re-arms, success clears) | same file, second describe | YES | ✅ RED | shares the file-level red above |

L2 totals (post-install): `Test Suites: 2 failed, 6 passed, 8 total; Tests: 56 passed, 56 total` — the 6 pre-existing suites/56 tests stay green; reds are exactly the two new suites on the two missing modules, never a config crash.

### Group ⑤ L1 sweep + planted-needle fixture (§H three channels; bash companion in `scripts/tests/test-*.sh` — auto-picked by `check-all.sh`)

Round evidence (`bash scripts/tests/test-store-key-sweep.sh`, rc=1 overall — honest red):

```
.. arm A: live sweep over apps/mobile/{src/data,app} — files scanned: 2; rc=1
.. arm D counters: files scanned: 1; log×key sites: 0; export/backup×key sites: 0; 64-hex literal sites: 0
FAIL [AC1 key-hygiene sweep (§H) + planted-needle proof]:
  - arm A live corpus sweep: …corpus emptiness: data-layer root contributed 0 scannable files
    (…the sweep's subject IS the data layer; RED names the emptiness) — expected RED until src/data/** lands
```

| Arm | Expected @ ATDD | Observed | Evidence |
|---|---|---|---|
| A live-corpus sweep (counters; channels 0/0 contract) | RED naming emptiness | ✅ RED as designed | sweep's `--require-dir apps/mobile/src/data` emptiness named; `files scanned: 2` (app/ corpus) printed |
| B planted-needle `FIXT_PLANTED_KEY_NEEDLE_log_c05de` (log×key) fires NAMED | GREEN (proof built now) | ✅ GREEN | offender line emitted naming the needle string |
| C planted-needle `FIXT_PLANTED_KEY_NEEDLE_exp_f1a5e` (export/backup×key) fires NAMED | GREEN | ✅ GREEN | same |
| D clean-corpus control (channels 0/0, no regex inflation) | GREEN | ✅ GREEN | counters printed |
| Guards a/b/uniqueness (haystack non-empty; needles absent from harness source; confined to one fixture file each) | GREEN | ✅ GREEN | greps: 0 harness hits; exactly 1 file per needle repo-wide |

§B compliance: every key stand-in carries the `FIXT` infix; pure-hex shapes are GENERATED in-test from byte seeds (`seedHex()`), never stored as realistic hex literals. Verified channels: sweep over the live §H corpus (`src/data`+`app`) reports 0 hex-literal sites; needle-uniqueness greps confirm both planted needles are confined to their single fixture files; sweep arm D holds the clean control at 0/0.

### Group ⑥ L3 native-live scaffold (glob-EXEMPT: `scripts/e2e/`, never auto-picked)

`scripts/e2e/run-store-native-arms.sh` run in devcontainer (rc=1):

```
PRECONDITION-MISSING: dev build artifact absent — expected an EAS development build APK at
  apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk (×3, one per arm + postcondition)
L3 store native arms: attempted=3 failed=3 — devcontainer state is RED naming preconditions (never skip-green)
```

**Precondition observation 2026-08-17T~03:5xZ:** P1 (host adb listener) HOLDS right now — `emulator-5554 device` listed through the contract socket `tcp:host.docker.internal:5037`. P2 (dev build artifact) is the red precondition. The script checks per-arm, uses the contract socket only (never ambient `ADB_SERVER_SOCKET` for gating), and will exit 0 only when every arm actually runs and returns 0. Arms N1 (at-rest bytes + wrong-key rejection + known-plaintext absence), N2 (boot→kill→boot round-trip), N3 (OTA-survival + injected-fault readability) carry counter-spec placeholders (`header bytes inspected`, `rows seeded/read-back`, `rows before/after`) — arm-body hardening is 6a work per the design ("additional L3 arm hardening/burn-in" in `*automate`); green evidence is produced on the host emulator per the E2E-economics DR, cadence = additive dispatch+weekly step in `mobile-e2e.yml` (**not wired this step** — CI wiring is out of scope for step 4; the docs-inventory needle is the P1 wiring arm DEV greens).

---

## Composite Run Evidence

### L1 node --test (`cd apps/mobile && node --test`)

| Phase | tests | pass | fail | Composition |
|---|---|---|---|---|
| pristine baseline (no scaffolds, no install) | 13 | 12 | 1 | 1 environmental (`design-tokens` unresolved) |
| post-scaffold, no install | 42 | 14 | 28 | 27 ATDD reds + 1 environmental |
| post-scaffold, post `pnpm install --frozen-lockfile` | 42 | 15 | 27 | exactly the 27 ATDD arms red; 0 environmental noise |

### L2 jest-expo + RNTL (`pnpm --filter mobile test:render`, post-install)

`Test Suites: 2 failed, 6 passed, 8 total · Tests: 56 passed, 56 total` — reds = the 2 new suites on the missing modules under test.

### Sweep companion (`scripts/check-all.sh` consumer)

rc=1, arm-A red naming emptiness (arms B–E green). This is the designed step-4 red; `check-all.sh`'s own run stays partially red until DEV lands `src/data/**` (2.2-parity: ATDD-phase check-all red is the interleave contract's evidence).

### Existing gates (vacuity-visible, plan contract: keep them green)

`check-all.sh` full run was NOT used as evidence this step — it is (byte-identically at baseline) pinned to live CI probes inside `test-ci-behavior.sh`/`test-credential-channel.sh` that exceed a single-session window in this devcontainer (recorded: run terminated at its own `ci-probe/` push stage; the probe branch was already self-cleaned — hygiene verified `ls-remote`; the only open PR is the founder's dependabot #18). The 10 scope-relevant gates ran individually, all PASS pre- AND post-scaffold: `check-skeleton-shape`, `check-import-boundaries`, `check-externalized-strings`, `check-network-ban` (`20 app-code files carry no network usage` — count unchanged: the gate counts non-test sources), `check-purity`, `check-consistency`, `check-token-only-styling`, `check-workspace-protocol`, `check-circular-deps`, `check-maestro-tripwire`.

### Biome / typecheck

- `npx biome check` over all 17 authored files: GREEN (tab indent, single root config).
- `pnpm lint` (turbo, full workspace): GREEN, 7/7 tasks.
- `npx tsc --noEmit` in `apps/mobile`: 74 `error TS` — ALL confined to the new `src/data/*` ATDD scaffold files (missing-module propagations TS2307 + downstream unknowns). ZERO errors in pre-existing files. Expected-green post-DEV (2.2-parity red phase).

---

## Pinned Contract Points (DEV implements TO these; 2.2-amendment style: extend discovery, never trim freedom elsewhere)

| Module | Pinned surface (exact) |
|---|---|
| `key.ts` | `canonicalKeyHexFromEntropy(entropy: Uint8Array(32)): string` (64 lowercase hex; throws on wrong width) · `planKeyLifecycle({ storedKey, databaseFile: "present"\|"absent"\|"corrupted" })` with exact kind tokens: `"reuse-stored"` / `"generate-first-launch"` / `"fresh-db-with-stored-key"` / `"fail-closed-store-unreadable"`; `decision.key` byte-equals the stored stand-in on reuse/stamp paths · `ensureStoreKey(): Promise<string>` (L2 seams: SecureStore via `setItemAsync`/`getItemAsync`, device-only accessibility class) |
| `pragma-key.ts` | `buildPragmaKeyStatement(keyHex): string` → `PRAGMA key = '<hex>';` — throws on non-canonical input; THE single formatting site (static-corpus §D arm guards) |
| `draft-writer.ts` | `DRAFT_DEBOUNCE_WINDOW_MS === 500` · `createDraftWriteScheduler({ write, setTimer, clearTimer })` → `{ schedule(payloadJson), flush() }` · `buildDraftUpsertStatement(payloadJson, now: Date)` → `{ sql, params: [1, payloadJson, nowIso] }` |
| `migrator-bookkeeping.ts` | `planMigrationWork(appliedIds, chainIds)` → `{ kind: "work", ordered }` \| `{ kind: "noop", ordered: [] }` \| `{ kind: "fail", reason: "gap", at, ordered: [] }` — NO "rebuild" kind exists · `applyMigrationChain({ steps, driver, readApplied, recordApplied })` — per-step begin/commit/rollback, last-good bookkeeping, throws on fault |
| `connection.ts` (composition root — the ONLY file permitted to import `expo-sqlite`/`expo-secure-store`/`expo-crypto`, static-corpus §A arm) | `createConnectionStore({ open, keyHex })` → `{ connection(): Promise<driver> }` memoized; `execAsync` executes PRAGMA key (via the canonical builder) FIRST after open |
| `meta.ts` | `META_SEED_ROWS = []` (seeded-empty) · `createMetaStore({ exec, queryRows })` → `{ set(key, value), get(key) }` (round-trip byte-equal; upsert discipline) |
| `writer.ts` | `createWriteQueue()` → `{ enqueue<T>(job: () => Promise<T>): Promise<T> }` — FIFO serialization, per-job results/rejections |
| `schema.ts` | exports `draft`, `meta` (spine-ER verbatim SQL names/types; accessors `draft.{id,draftEntry,updatedAt}`, `meta.{key,value}` pinned); external imports limited to `drizzle-orm/sqlite-core`; ownership comment block carries `Record-owned` + `Device-local` (5.5/7.2/7.5 visibility contract) |
| `init-failure-boundary.ts` | `StoreInitFailureView({ retryInit })` composing REAL QuietError (full-page) with `strings.errorStoreRead`/`errorStoreReadAction` ONLY — no new copy (strings gate green by construction) · `storeInitFailureCode` re-export exact-matching the domain value; import specifier EXACTLY `@forgetfuldrinker/domain` (static arm guards; code never string-produced) |

---

## Implementation Checklist (DEV green-phase map — loop step 5, ordered per design Exec Order §2)

- [ ] **2a.** Deps + config: `expo install expo-sqlite expo-secure-store` (SDK-57 exact pins) via expo tooling; `app.json` plugins `["expo-sqlite", { useSQLCipher: true }]` + `"expo-secure-store"`; `apps/mobile/package.json` rows: `drizzle-orm@0.45.2`, `@forgetfuldrinker/domain: workspace:*`, the two expo deps exact-pinned; frozen lockfile regenerates clean; run `test-supply-chain-ratchet.sh` + `test-frozen-lockfile.sh` and record the byte-identical-on-baseline diff (R-008 — lapsed dated batches are founder-owned, do NOT touch). **Greens:** wiring-config A/B/D, wiring-pins-edge B/C/D.
- [ ] **2b.** Key + builder + schema: `key.ts`, `pragma-key.ts`, `schema.ts` (+ ownership comment block), `connection.ts`, `meta.ts`, `writer.ts`, `draft-writer.ts`, `migrator-bookkeeping.ts`. **Greens:** every group-②/③ red, static-corpus §A/§D/whitelist/NEGATIVE arms, L2 secure-store suite (once `jest.setup`/virtual mocks see the real seam), schema shape suite.
- [ ] **2c.** Init boundary `init-failure-boundary.ts` (specifier-needle + never-string-produced static arm + L2 suite). **Greens:** static-corpus §G arm, init-failure L2 suite.
- [ ] **2d.** Docs: both hedge lines removed; EAS-development-build requirement statements in `docs/monorepo.md` + `docs/ci-cd.md`; `docs/ci-cd.md` inventory row for `scripts/e2e/run-store-native-arms.sh` with dispatch/weekly cadence (P1 wiring needle). **Greens:** wiring-docs ×3.
- [ ] **2e.** Sweep green: live-corpus arm A sweeps `src/data/**` (data files > 0, channels 0/0) — `scripts/tests/test-store-key-sweep.sh` exits 0.
- [ ] **2f.** L3 evidence: on the host emulator, green N1/N2/N3 runs and record the counter values in the story file (devcontainer remains precondition-red by design — CONCERNS-with-named-precondition at step 9 if host evidence isn't in, never WAIVED silently).
- [ ] **Terminal.** `node --test` (apps/mobile) all 42 green · `test:render` 8/8 suites green · full `check-all.sh` PASS · `pnpm lint` + `pnpm typecheck` + `pnpm build` green; checkboxes in story Tasks 1–6 flipped honestly only then.

---

## Green-at-Baseline (honestly classified — guards, NOT story contract greens)

1. wiring-config arm C (`newArchEnabled: true` + `runtimeVersion { policy: "appVersion" }`) — drift alarm.
2. wiring-pins-edge arm A (root `drizzle-orm@0.45.2` / `drizzle-kit@0.31.10`) — drift alarm (design's partial-red classification).
3. Sweep arms B–E (planted-needle fires NAMED ×2, clean-corpus control, harness-source/uniqueness guards) — sweep self-proofs built and demonstrated at ATDD (§H mandate: the sweep CAN fire is proven independent of corpus state).
4. All 12→13 pre-existing `node --test` suites (12 pre-install / 13 post-install), all 56 pre-existing render tests, all 10 scope-relevant existing gates — untouched and green.

---

## In-Flight Fixes Recorded at ATDD (scaffold self-detected; never shipped broken)

1. `jest.mock` factories referenced non-`mock`-prefixed fns → babel-jest-hoist crash (a CONFIG crash, exactly what the self-proof arm forbids). Fixed: `mock`-prefixed recordings + `{ virtual: true }` on both SDK mocks so the suite reds on exactly the missing module under test (2.2 red-convention parity).
2. Sweep offender lines originally named file:line+channel but not the offending content → planted needles couldn't be "named" (§H violation). Fixed: offender lines include trimmed capped line content (gate convention: check-purity names specifiers; strings gate names literals; §B material is fictional so naming is safe and is the proof discipline).
3. L3 script precondition logic inverted/ambiguous exit codes and a redundant `ARMS_RUNNABLE` counter → reworked to per-arm gating with `attempted/failed` counters and strict all-green-exit semantics.
4. Biome initial pass found 13 format + 2 `noImplicitAnyLet` issues in scaffolds → formatted + annotated (scaffolds Biome-green like production arms).
5. The needle-uniqueness guard (guard: needle confined to one file) FIRED on this very checklist artifact — the evidence narrative legitimately quotes the planted needles, and a repo-wide uniqueness scan was over-scoped. Guard re-scoped to its actual protection universe: swept trees (`apps/`, `packages/` → 0 hits), harness trees (`scripts/gates`, `scripts/tests/lib`, `scripts/e2e` → 0 hits), fixture zone (exactly 1 file), `_bmad-output/` exempt as the evidence-record channel (never swept — §H corpus is `src/data` + `app` only). The guard firing proved it can see leakage; the re-scope keeps the semantics §H intends.

---

## R-001/R-002/R-003 Mitigation Check (design-mandated, this step's halves)

- **R-001 vacuity-trap:** §A taxonomy honored — every L2 file header carries the verbatim UNIT-LEVEL label; L1 suites carry zero expo/RN imports; at-rest/keychain/migration evidence is L3-only (step-9 trace cites ONLY L3 rows for AC1-at-rest + AC3). ✅
- **R-002 key-material hygiene:** §B FIXT discipline + §C class-constrained pin + §H three-channel sweep with counters + planted-needle proof + harness-source guards. ✅
- **R-003 OTA-migration loss:** §F table suite (continuation/no-op/gap/ascending + counter) + fault-injection rollback arm (tx counters: begins 3/commits 2/rollbacks 1; last-good `[1,2]`; resume `[3]`) + L3 N3 scaffold with before/after counter spec. ✅ (execution half is DEV's; red is proven.)

---

## Knowledge Base References Applied

`test-quality.md` (one-assertion clarity, determinism — injected clocks/timers throughout) · `test-levels-framework.md` (L1 preference honored — 14 L1 files vs 2 L2 vs 1 L3 script) · `test-priorities-matrix.md` (P0 arms all red before P1 landings — P1 arms included per design Exec Order) · house conventions from `atdd-checklist-2-2-*.md` (red-on-missing-module never config crash; UNIT-LEVEL labels; FIXT fixtures; named-emptiness vacuity).

---

## Notes

- **Probe hygiene:** the baseline `check-all.sh` attempt fired the repo's own live CI probes (`ci-probe/20260817034855-clean`); verified self-cleaned (`ls-remote` shows no `ci-probe/*`); the adb emulator attachment observed during L3 precondition checks was read-only (`adb devices`) — no device side effects; no branches/PRs created by this session. Founder's dependabot PR #18 untouched.
- **Fresh-deps posture:** this step added ZERO dependencies (tests-only; virtual mocks) — the ratchet's dated-exclusion rule had nothing to record from ATDD.
- **sprint-status.yaml:** untouched per loop contract.
- **No commit** this step per dispatch ticket.

**Generated by BMad TEA Agent** — 2026-08-17 (loop §3 step 4, story-scoped)
