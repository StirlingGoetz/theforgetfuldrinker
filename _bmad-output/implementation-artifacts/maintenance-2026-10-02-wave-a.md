# Maintenance review packet — Wave A routine app/library dependency upgrade (2026-10-02)

- Worktree: `/workspace/.worktrees/deps-self-update-20261002`
- Branch: `chore/deps-self-update-20261002`
- Base: `678e3563030d54dba04bc26cd8c433c5178f0924`
- pnpm `11.27.1` · Node `v24.18.0`

## Status: BLOCKED — required `turbo typecheck` and the jest render lane fail on RN 0.87.1

The enumerated bumps were applied and install/frozen/node-unit/targeted suites pass, **but the
specified `react-native@0.87.1` is not the Expo SDK-57-aligned RN line and introduces breaking
API/type changes that require source migration outside the authorized "apply these bumps only"
scope.** Expo `57.0.25`'s own `bundledNativeModules.json` pins `react-native: 0.86.3`.

### Blocking evidence

1. `corepack pnpm exec turbo run lint typecheck build --force` → FAIL at `mobile#typecheck`
   (16 successful, 1 failed):
   - `app/(tabs)/palate.tsx(284,24)` and `(481,4)`: `Property 'scrollTo' does not exist on type
     ScrollView` / `RefObject<...> is not assignable to Ref<ScrollViewInstance>` — RN 0.87 changed
     `ScrollView` to a function component with a `ref` prop.
   - `app/entry/[id]/share.render.test.tsx` (13 sites): `Property 'activityType' is missing` —
     RN 0.87 widened the core `Share.share` result shape.
2. `scripts/dev/test-unit.sh --render` → FAIL: **37/37 suites fail to run** with
   `Cannot find module '@react-native/assets-registry/registry' from jest-expo@57.0.5 .../setup.js`.
   RN 0.87.1 dropped the `@react-native/assets-registry` dependency (`pnpm view react-native@0.87.1
   dependencies` has no `assets-registry`; `0.86.2` did); jest-expo 57.0.5 (the matching SDK-57
   preset, peer `@react-native/jest-preset ^0.86.3`) still mocks that module. The package is no
   longer in the graph, so the mock cannot resolve.
3. `scripts/dev/test-integration.sh` → FAIL at `test-bmad-toolchain.sh`, an **environmental
   worktree gap unrelated to dependencies**: this worktree has no `.opencode/commands`
   materialization (installer-owned, untracked; present only in the primary checkout), so the BMAD
   materialization contract cannot be verified here.

### Recommendation

Either (a) pin the RN/React line to the Expo SDK-57-aligned set (`react-native@0.86.3`) and keep the
rest of Wave A, or (b) authorize a dedicated RN 0.87 migration story that fixes the `ScrollView` ref
typing, the `Share` result mock shape, and restores `@react-native/assets-registry` for the RS-57
jest preset. Do not merge the current candidate as-is.

## Final lockfile

- `pnpm-lock.yaml` sha256: `5e74420a23bf54adb4e6b8a18aaff3f99abf18d429e70cc13d57f0a08e7305b3`
- `corepack pnpm install --frozen-lockfile` → "Already up to date" (byte-stable, rc=0).
- No `minimumReleaseAgeExclude` persisted (workspace list remains terminal-empty; `minimumReleaseAge:
  10080` intact). Supply-chain ratchet: PASS.

## Updated baseline values

- `apps/mobile/src/navigation/wiring-lockfile.test.ts` `BASELINE_LOCK_SHA256`:
  `0fafcb46…229a5` → `5e74420a…305b3` (+ dated Wave A rationale block).
- `security/project015.openvex.json`: `x-project015-evidence.lockSha256` → `5e74420a…305b3`;
  document `version` 6 → 7, `timestamp` → `2026-10-02T00:00:00Z` (statements keep their pinned
  2026-09-05 timestamps; patch hash unchanged).
- `scripts/tests/source-security-regression.test.cjs`: OpenVEX version/timestamp assertions →
  v7; `bmad-method@6.10.0` → `6.12.0`; XML-parser loop consolidated to the single `0.9.12` line.
- `packages/test-utils/src/lockfile-promotion.test.ts` `PROMOTION_SET`: `jest-expo` 57.0.4→57.0.5,
  `react` 19.2.3→19.3.0, `@types/react` 19.2.18→19.3.0 (RNTL 13.3.3 unchanged — Wave B).
- `scripts/tests/test-supply-chain-ratchet.sh`: brace-expansion override expectation 5.0.9→5.0.12.

## Base → head diff scope (what moved and why)

- **Importer bumps (enumerated):** `apps/mobile` (@expo/metro-runtime 57.0.9→57.0.16, expo
  57.0.12→57.0.25, expo-crypto 57.0.1→57.0.3, expo-file-system 57.0.2→57.0.7, expo-router
  57.0.12→57.0.23, expo-secure-store 57.0.1→57.0.4, expo-sharing 57.0.11→57.0.22, expo-sqlite
  57.0.1→57.0.3, react 19.2.3→19.3.0, react-native 0.86.2→0.87.1, react-native-safe-area-context
  5.8.1→5.10.0, uniwind 1.10.1→1.12.0, @types/react 19.2.18→19.3.0, jest-expo 57.0.4→57.0.5);
  `packages/ui-native` (@types/react, @types/react-test-renderer 19.1.0→19.3.0, react, react-native,
  react-native-safe-area-context, react-test-renderer 19.2.3→19.3.0); `packages/test-utils`
  (@types/react, jest-expo, react); root (@biomejs/biome 2.5.11→2.5.14, @types/node 24.13.3→24.13.6,
  bmad-method 6.10.0→6.12.0, turbo 2.10.12→2.11.3).
- **Propagated transitive movement (234 package-id changes):** the Expo 57.0.25 train (babel-preset-expo
  57.0.6→57.0.13, expo-asset→57.0.18, expo-constants→57.0.19, expo-font→57.0.4, expo-linking→57.0.11,
  expo-modules-core→57.0.19, expo-modules-autolinking→57.0.13, expo-modules-jsi→57.1.1,
  expo-symbols→57.0.3, …), the RN 0.87.1 / Metro 0.87.1 line, react-dom auto-resolving as the aligned
  19.3.0 peer, plus removed RN-0.86-only packages (`@react-native/assets-registry@0.86.2`,
  `@react-native/jest-preset` (0.86.2), `@react-native/debugger-frontend` (0.86.x), other 0.86.x
  `@react-native/*`, `abort-controller`, `event-target-shim`).
- **Overrides:** brace-expansion 5.0.9→5.0.12; `@xmldom/xmldom@>=0.8.0 <0.8.15` target 0.8.15→0.9.12
  (consolidates `@expo/plist` onto the 0.9.12 line, retiring the 0.8.15 block).

## Test receipts (command → result → authoritative counts)

| Command | Result | Counts |
|---|---|---|
| `corepack pnpm install` | PASS | done in 27.7s; only normal deprecated/peer warnings |
| `corepack pnpm install --frozen-lockfile` | PASS | "Already up to date"; sha stable |
| `scripts/tests/test-source-security.sh` | PASS | tests 29, pass 29, fail 0 (was 30 — two xmldom lines → one) |
| `scripts/tests/test-supply-chain-ratchet.sh` | PASS | terminal-empty idle; overrides preserved |
| `scripts/dev/test-unit.sh` | PASS | Spec Tests: 820 total, 820 passed, 0 failed |
| `scripts/dev/test-unit.sh --render` | **FAIL** | 37 suites failed to run (missing assets-registry) |
| `corepack pnpm exec turbo run lint typecheck build --force` | **FAIL** | 16 ok / 1 failed (`mobile#typecheck`) |
| `scripts/dev/test-integration.sh` | **FAIL** | halts at `test-bmad-toolchain.sh` (worktree `.opencode` gap) |

## Held items / reasons

- **HOLD honored (unchanged):** drizzle-orm 0.45.2, drizzle-kit 0.31.10, @babel/parser 7.29.8.
- **image-size mitigation:** untouched; `patchedDependencies` + both audit ignores + osv-scanner
  ignore retained; pnpm reported **no** `UNUSED_PATCH image-size@1.2.1`, so the separate retirement
  item was not touched.
- **RN 0.87.1 (blocker):** not Expo SDK-57-aligned (bundles 0.86.3) and breaks typecheck + jest-expo.
- **Peer notes (informational only; `pnpm peers check` exits 0):** `react-native-reanimated@4.5.3` /
  `react-native-worklets@0.11.3` still declare RN `0.83 - 0.86`, and
  `@react-native/community-cli-plugin@0.87.1` wants `@react-native/metro-config@0.87.1` while 0.86.2
  is resolved. react-dom is clean/aligned at 19.3.0.
- **Integration environment:** worktree lacks installer-owned `.opencode/commands`, so
  `test-bmad-toolchain.sh` cannot pass here (main checkout has it).
