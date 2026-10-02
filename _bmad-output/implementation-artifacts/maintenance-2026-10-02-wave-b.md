# Maintenance packet — Wave B breaking/major dependency upgrades (2026-10-02)

## Status

`findings` — all targets delivered EXCEPT `@testing-library/react-native` 14.0.1 (held; see below).
Jest 30 line landed and verified. RNTL 14 is a genuine incompatibility with the frozen suites.

## Location / HEAD

- Worktree: `/workspace/.worktrees/deps-self-update-wave-b-20261002`
- Branch: `chore/deps-self-update-wave-b-20261002`
- Base: `678e3563030d54dba04bc26cd8c433c5178f0924`
- committed HEAD: see `git rev-parse HEAD` after commit (recorded in the closeout message)

## Final lockfile + baselines

- `pnpm-lock.yaml` sha256: `dec4e89f98b40652766e6d4cc90e3e768f783e6fc7f2950eb5cac8d982f570f7`
- `pnpm-workspace.yaml` sha256: `d3adda672faff70700b96e37ccf9ddf097c42844d719dfd13d095c31ef4561ae`
- `apps/mobile/src/navigation/wiring-lockfile.test.ts` `BASELINE_LOCK_SHA256` = new value (+ dated rationale)
- `apps/mobile/app/settings.render.test.tsx` `PINNED_LOCK_SHA256` = new value (+ dated rationale)
- `security/project015.openvex.json` `lockSha256` = new; document `version` 6 -> 7; `timestamp` -> `2026-10-02T12:00:00Z` (statements keep the pinned `2026-09-05T05:24:45.099597+00:00`)
- `scripts/tests/source-security-regression.test.cjs` OpenVEX version/timestamp assertions + historical receipt now validated against its OWN `candidateCommit` graph (per `security/AGENTS.md`)
- New receipt `security/dependency-change-wave-b.json` (base/candidate lock+policy hashes, reviewed delta)

## Base -> head diff scope (tracked)

Root/manifest: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `AGENTS.md`, `docs/monorepo.md`.
Jest line: `apps/mobile/package.json`, `packages/ui-native/package.json`, `apps/mobile/jest.config.js`, `apps/mobile/jest.matchers.ts`.
zod: `packages/validation/package.json`, `packages/validation/src/taxonomy.ts`, `apps/mobile/package.json`, `apps/mobile/src/data/taxonomy-loader.test.ts`, `apps/mobile/src/navigation/wiring-zod-promotion.test.ts`.
Evidence/security: `security/project015.openvex.json`, `security/dependency-change-wave-b.json`, `scripts/tests/source-security-regression.test.cjs`, `scripts/tests/test-supply-chain-ratchet.sh`.
Gates: `scripts/gates/lib/check-skeleton-shape.mjs`, `scripts/tests/fixtures/shape-base-good/package.json`.

## Delivered targets

1. `jest` / `@jest/globals` 29.7.0 -> **30.5.2** in `apps/mobile` + `packages/ui-native`; `jest-expo` 57.0.4 -> **57.0.5** (task-named SDK-57 line).
2. `zod` 3.25.76 -> **4.6.5** in `packages/validation` + `apps/mobile`; v3->v4 migration applied.
3. `@types/node` 24.13.3 -> **26.6.2** (root) + gate/fixture pins.
4. `packageManager` pnpm 11.27.1 -> **12.6.0** (root); `check-skeleton-shape.mjs` + shape fixture pins updated.
5. Overrides: `js-yaml` `>=3.0.0 <3.15.2` and `>=4.0.0 <4.3.2` -> **5.4.2**; `uuid@7.0.3` -> **14.0.2**.
6. pnpm-workspace pnpm-12 migration: explicit `allowBuilds` denials for `@parcel/watcher` + `unrs-resolver`; `minimumReleaseAgeExclude: []` (no new exclusions; the empty-list form is what pnpm 12's parser accepts).

## Code migrations

- **zod 4** (`packages/validation/src/taxonomy.ts`): zod 4 removed the `.refine(check, (value) => ({ message }))` message-function form. All six dynamic-message sites (tags uniqueness, scotch, style trio, rum, preselect, distillery uniqueness) migrated to `.superRefine((value, ctx) => ctx.addIssue({ code: "custom", message }))`; static string messages left as `.refine(check, "msg")`. Runtime messages/paths/codes preserved (`invalid_value` is zod 4's renamed enum code; test matcher updated).
- **jnest 30**: two new `apps/mobile/jest.config.js` `moduleNameMapper` entries collapse `react-native-safe-area-context` and `@testing-library/react-native` to single instances (pnpm 12 peer re-resolution split them per importer, bypassing the global safe-area mock and registering RNTL cleanup inside a test). `jest.matchers.ts` eagerly imports RNTL so its auto-cleanup hook registers in `setupFilesAfterEnv`.
- **js-yaml 5** (`scripts/tests/source-security-regression.test.cjs`, `test-supply-chain-ratchet.sh`): v5's default `CORE_SCHEMA` no longer expands `<<` merge keys (GHSA-2883-xcg3-v3hh structurally mitigated). Regression revalidates BOTH halves: default load leaves `<<` unexpanded, and the opt-in `mergeTag` path still enforces `maxTotalMergeKeys`. Override-value assertions updated to 5.4.2/14.0.2.
- **OpenVEX / lock history**: version 7 + new lock hash; historical Story 4.1 receipt now validated against its own `candidateCommit` lock (never the later merged graph).

## Test receipts (wrappers)

| command | result | counts |
| --- | --- | --- |
| `corepack pnpm install` | PASS | 8 workspace projects, policy pass |
| `corepack pnpm install --frozen-lockfile` | PASS | lock up to date |
| `pnpm exec turbo run lint typecheck build --force` | PASS | 19/19 tasks (mobile `expo export` produced android+ios Hermes bundles) |
| `scripts/dev/test-unit.sh` | PASS | 820 total, 820 passed, 0 failed |
| `scripts/dev/test-unit.sh --render --filter=mobile` | PASS | 37 suites, 653 tests, 653 passed |
| `scripts/tests/test-source-security.sh` | PASS | 30 total, 30 passed |
| `scripts/tests/test-supply-chain-ratchet.sh` | PASS | terminal-empty green; allowlist minimal; overrides preserved; arms a–e |
| `scripts/dev/test-integration.sh` | PASS | all gates + `scripts/tests/` + integration (no Docker needed; no `DEVCONTAINER_QUALIFICATION_BASE` override used) |
| `scripts/dev/test-e2e.sh smoke` | **PRECONDITION-MISSING** | wrapper probes fixed `127.0.0.1:5037`; that bridge is not exposed in this container (connection refused). The owned AVD `Pixel_9_Pro_XL_015` DOES resolve to `emulator-5556` on the contract socket (`--host host.docker.internal --port 5037`). Not run. |

## Held items + reasons

- **`@testing-library/react-native` 14.0.1 (HELD).** RNTL 14 swaps `react-test-renderer` for the host-only `test-renderer` and removes the `UNSAFE_*` type/prop queries. The frozen acceptance suites inspect composite internals through those removed APIs (`FlatList.props.data`, `VerdictSelector.props`, `BipolarSlider`, `ActivityIndicator`/`RefreshControl` absence censuses) across ~65 call sites / 15 suites. There is no host-only equivalent without rewriting each suite's evidence strategy and likely adding production `testID`s — i.e. a migration that cannot be completed without violating the freeze-suite contract. Held at 13.3.3; the render lane is green.
- **`.devcontainer/` pnpm provisioning (out of scope).** `devcontainer.json` `PNPM_VERSION` and `post-create.sh` still name 11.27.1. Effective tooling is 12.6.0 via `packageManager`, and no gate couples the two. Any `.devcontainer/` edit requires the Docker-based rebuild-qualification flow (`.devcontainer/AGENTS.md` L37/L47/L57), which this environment cannot run, so it was left untouched and is reported as a follow-up.

## Obstacle resolutions

- broad `minimumReleaseAgeExclude`: NOT persisted; the block is an explicit empty list.
- T3 pin and secret/PII controls: untouched.
- All target versions resolved within the 7-day cooling window; no release-age exclusion needed.
- `.opencode/commands/` + `.agents/skills` materialized as untracked generated state from `/workspace` before `test-bmad-toolchain.sh` (gitignored; not committed).

## Blockers

None. E2E smoke is the only unrun check (environmental bridge, recorded above).
