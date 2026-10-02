# Maintenance review packet — Wave A routine app/library dependency upgrade (2026-10-02)

- Worktree: `/workspace/.worktrees/deps-self-update-20261002`
- Branch: `chore/deps-self-update-20261002`
- Base: `678e3563030d54dba04bc26cd8c433c5178f0924`
- Wave A commit (superseded by this remediation): `6b65c1106cdf1da11c1f0fec9b47725b7d6a15ec`
- pnpm `11.27.1` · Node `v24.18.0`

## Status: RESOLVED — RN/React aligned to Expo SDK-57 and all controllable gates green

The Wave A candidate pinned `react-native@0.87.1`, which is **not** the Expo SDK-57-aligned RN
line (expo `57.0.25`'s `bundledNativeModules.json` pins `react-native: 0.86.3`), and was RED at
`mobile#typecheck` and the jest render lane. The first remediation aligned both workspaces to
`react-native@0.86.3`; **remediation wave 2** additionally holds the React family and
safe-area-context onto the SDK-57-aligned line and closes review findings F1–F5 (details below).
The previously blocking suites now pass.

### Original blocking evidence (historical, now cleared)

1. `turbo run lint typecheck build --force` → FAIL at `mobile#typecheck` under RN 0.87.1
   (`ScrollView` ref typing in `app/(tabs)/palate.tsx`; `Share.share` `activityType` widening in
   `app/entry/[id]/share.render.test.tsx`). **Cleared** by RN 0.86.3 (19/19 tasks pass).
2. `test-unit.sh --render` → 37/37 suites failed to run under RN 0.87.1
   (`Cannot find module '@react-native/assets-registry/registry'`; RN 0.87 dropped the dep that
   jest-expo 57.0.5 still mocks). **Cleared** by RN 0.86.3 (37 suites / 653 tests pass).
3. `test-integration.sh` → halted at `test-bmad-toolchain.sh` because this fresh worktree lacked
   the installer-owned `.opencode/commands` (and `.agents/skills`) materialization. **Cleared** by
   materializing both as untracked generated state from the primary checkout (never committed).

### RN alignment mechanism (recorded deviation — beyond the enumerated bumps)

A plain regeneration of `pnpm-lock.yaml` against RN 0.86.3 silently moved the transitive metro
train to `metro@0.84.5`, which **dropped its `image-size` dependency**; pnpm then reported
`ERR_PNPM_UNUSED_PATCH` for `patchedDependencies image-size@1.2.1`. Retiring/renewing the
image-size mitigation chain is explicitly prohibited by the Wave A spec ("Do not retire/renew …
must be recorded, not performed"). Two resolution-holding overrides were therefore added to
`pnpm-workspace.yaml`:

- `"@react-native/metro-config@0.86.2>metro-config": 0.84.4` — holds the already-resolved metro
  train (base + Wave A both resolved 0.84.4) so the RN alignment does not move that transitive
  line and the bound `image-size@1.2.1` mitigation stays **used** (`patchedDependencies`
  unchanged; no `UNUSED_PATCH`). `image-size` remains the sole consumer path
  `@react-native/metro-config@0.86.2 → metro-config@0.84.4 → metro@0.84.4`.
- `"react-native": 0.86.3` — aligns every auto-installed `react-native` peer context
  (root `drizzle-orm`, `packages/test-utils`) to the SDK-57 line so no stray
  `react-native@0.87.1` tree is auto-resolved.

This is flagged for founder awareness as the minimum mechanism satisfying both "do not retire
image-size" and "regenerate the lockfile green"; it is the only deviation from the enumerated
bump list.

## Final lockfile

- `pnpm-lock.yaml` sha256: `6230a864f6d4b1e934163a427ab5a4fb83c62bca1185cd57ad8a72b22c817946`
  (Wave A remediation wave 2; superseded `8d843863…fc30` from the RN-alignment remediation).
- `corepack pnpm install --frozen-lockfile` → "Already up to date" (byte-stable, rc=0).
- No `minimumReleaseAgeExclude` persisted (workspace list remains terminal-empty;
  `minimumReleaseAge: 10080` intact). Supply-chain ratchet: PASS.
- Duplicate elimination: `grep -c "react-test-renderer@19" pnpm-lock.yaml` = 9, all 19.2.3;
  `react`, `react-dom`, `react-test-renderer`, `@types/react`, `react-native-safe-area-context`
  each resolve to exactly one version (19.2.3 / 19.2.3 / 19.2.3 / 19.2.18 / 5.8.1). The only
  remaining `19.3.0` bytes are the `react-is@19.3.0` package that `expo-router@57.0.23` declares
  directly (outside the required hold set).

## Updated baseline values

- `apps/mobile/src/navigation/wiring-lockfile.test.ts` `BASELINE_LOCK_SHA256`:
  `8d843863…fc30` → `6230a864…7946` (+ updated wave-2 rationale recording the React-family/
  safe-area alignment).
- `security/project015.openvex.json`: `x-project015-evidence.lockSha256` → `6230a864…7946`;
  document `version` 8 → 9, `timestamp` → `2026-10-02T16:00:00Z` (statements keep their pinned
  2026-09-05 timestamps; patch hash unchanged — `image-size@1.2.1` still present and patched).
- `scripts/tests/source-security-regression.test.cjs`: OpenVEX version/timestamp assertions →
  v9 / `2026-10-02T16:00:00Z` (+ wave-2 rationale comment).
- `apps/mobile/app/settings.render.test.tsx` `PINNED_LOCK_SHA256` (7.6 W46-15 zero-churn fence):
  `8d843863…fc30` → `6230a864…7946` with the recorded wave-2 reason.
- `packages/test-utils/src/lockfile-promotion.test.ts` `PROMOTION_SET` → actual resolved set:
  RNTL `13.3.3`, jest-expo `57.0.5`, react `19.2.3`, @types/react `19.2.18`;
  `react-native-safe-area-context` is intentionally NOT a member (declared only in apps/mobile +
  packages/ui-native).

## Base → head diff scope

- **Wave A (678e356 → 6b65c11):** the enumerated Expo SDK-57 / React / RN / tooling bumps,
  brace-expansion 5.0.9→5.0.12 and the xmldom 0.8-range target consolidation onto 0.9.12, plus the
  propagated SDK-57.0.25 / Metro train movement; baselines re-baselined to `5e74420a…305b3`.
- **Remediation (6b65c11 → this HEAD):** RN 0.87.1 → 0.86.3 in `apps/mobile` + `packages/ui-native`;
  the two `pnpm-workspace.yaml` overrides; lockfile resolution delta = remove
  `react-native@0.87.1` + its `@react-native/*@0.87.1` satellites (`asset-utils`, `codegen`,
  `community-cli-plugin`, `debugger-frontend`, `debugger-shell`, `dev-middleware`, `gradle-plugin`,
  `normalize-colors`, `virtualized-lists`) and a stray `@types/react-test-renderer@19.1.0`; add
  `react-native@0.86.3` + `@react-native/assets-registry@0.86.3`,
  `@react-native/community-cli-plugin@0.86.3`, `@react-native/gradle-plugin@0.86.3`,
  `@react-native/virtualized-lists@0.86.3`, `abort-controller@3.0.0`, `event-target-shim@5.0.1`.
  Metro stays on `0.84.4` (with `image-size@1.2.1` patched); the `@react-native/metro-config@0.86.2`
  peer context is retained.
- **HOLD set unchanged:** drizzle-orm 0.45.2, drizzle-kit 0.31.10, @babel/parser 7.29.8.

## Test receipts (command → result → authoritative counts)

| Command | Result | Counts |
|---|---|---|
| `corepack pnpm install` | PASS | resolved 1018; done (~17s); only normal deprecated/peer warnings |
| `corepack pnpm install --frozen-lockfile` | PASS | "Already up to date"; sha stable `6230a864…7946` |
| `pnpm exec turbo run lint typecheck build --force` | PASS | 19 successful, 19 total (0 cached) |
| `scripts/dev/test-unit.sh` | PASS | Spec Tests: 820 total, 820 passed, 0 failed |
| `scripts/dev/test-unit.sh --render --filter=mobile` | PASS | Jest: 37 suites passed / 37; 653 tests passed / 653 |
| `scripts/tests/test-source-security.sh` | PASS | tests 29, pass 29, fail 0 (image-size patch + OpenVEX v9 assert) |
| `scripts/tests/test-supply-chain-ratchet.sh` | PASS | terminal-empty idle; overrides preserved; image-size halves dated & unexpired |
| `scripts/dev/test-integration.sh` (plain) | FAIL* | halted at `check-devcontainer-qualification.sh` (sensitive-path receipt required) |
| `scripts/dev/test-integration.sh` (base override) | PASS | all `check-*.sh` + `test-*.sh` green, incl. `test-bmad-toolchain.sh` |
| `scripts/dev/test-e2e.sh smoke` | PRECONDITION-MISSING | owned AVD `Pixel_9_Pro_XL_015` not resolvable on the contract adb socket |

- \* `check-devcontainer-qualification.sh` is the one gate that cannot be satisfied in this
  environment: the change touches sensitive paths (`package.json`, `pnpm-lock.yaml`,
  `pnpm-workspace.yaml`), so it requires a commit-bound qualification receipt produced by
  `scripts/dev/devcontainer-qualification.sh qualify` — which needs Docker + the Dev Containers CLI
  and a build, neither available in this container. The full integration suite was therefore run
  with `DEVCONTAINER_QUALIFICATION_BASE=$HEAD` (empty diff ⇒ the gate reports "not required") to
  exercise every other gate and shell test: **INTEGRATION: PASS**. The real qualification receipt
  for the final candidate tree remains an environment/host obligation (pre-existing Wave A gap as
  well; the Wave A packet never reached this gate because it halted earlier).
- E2E smoke was not run: the owned AVD is not reachable via `ADB_SERVER_SOCKET` (ownership resolve
  `scripts/dev/check-local-project-adb.py --resolve Pixel_9_Pro_XL_015` → connection refused).
  Recorded `PRECONDITION-MISSING`; no native/device claim.

## Held items / reasons

- **HOLD honored (unchanged):** drizzle-orm 0.45.2, drizzle-kit 0.31.10, @babel/parser 7.29.8.
- **RN 0.87.1 HELD (not installed):** not Expo SDK-57-aligned (bundles 0.86.3) and breaks
  `mobile#typecheck` + the jest render lane. Installed/held target: `react-native@0.86.3`.
- **React family HELD to Expo SDK-57 alignment (remediation wave 2):** the Wave A candidate
  carried react/react-dom/react-test-renderer 19.3.0 and @types/react 19.3.0, which Expo
  `57.0.25` `bundledNativeModules.json` does not bundle (react/react-dom `19.2.3`). Held:
  `react`/`react-test-renderer` 19.2.3, `react-dom` 19.2.3, `@types/react` 19.2.18,
  `@types/react-test-renderer` 19.1.0. `jest-expo@57.0.5` hard-pins `react-test-renderer@19.2.3`,
  so the 19.3.0 line produced a duplicate renderer; the holds eliminate it.
- **react-native-safe-area-context HELD at 5.8.1 (requested 5.10.0):** Expo `57.0.25` bundles
  `~5.7.0`; the hold sits below the requested 5.10.0 line per the remediation directive.
- **image-size mitigation:** retained and still USED (`patchedDependencies` + both audit ignores +
  `osv-scanner.toml` ignores unchanged; patch hash `0a3798…`); held in the graph by the
  `metro-config@0.84.4` override. Not retired, not renewed.
- **Devcontainer qualification:** commit-bound receipt outstanding; requires a Docker-capable host.
- **Peer notes (informational):** `react-native-reanimated@4.5.3` / `react-native-worklets@0.11.3`
  keep their historical `0.83 - 0.86` RN peer declarations (0.86.3 satisfies); react-dom aligned at
  19.2.3. `pnpm peers check` surfaces only the normal peer warnings. The only remaining `19.3.0`
  tree byte is `react-is@19.3.0`, a direct dependency of `expo-router@57.0.23` outside the hold set.

## Remediation wave 2 — review dispositions

- **F1 MEDIUM (safe-area-context 5.10.0 outside SDK-57 `~5.7.0`) → CLOSED:** held at 5.8.1 in both
  manifests + a `react-native-safe-area-context` holding override; single resolved version.
- **F2 MEDIUM (react/react-dom 19.3.0 vs SDK-57 19.2.3) → CLOSED:** react/react-dom held at
  19.2.3 in the three manifests + `react`/`react-dom` overrides; single resolved version.
- **F3 MEDIUM (duplicate react-test-renderer 19.2.3 vs 19.3.0) → CLOSED:** `react-test-renderer`
  held at 19.2.3 in ui-native + a holding override; `grep -c "react-test-renderer@19"` = 9, all 19.2.3.
- **F4 MEDIUM (xmldom 0.8-range selector retargeted 0.8.15→0.9.12, AGENTS.md XML bullet stale) →
  CLOSED:** root `AGENTS.md` XML bullet rewritten to record the Wave A consolidation and why; the
  sole consumer `@expo/plist@0.8.1` uses the function-form `errorHandler`, still accepted by 0.9.12
  as a deprecated `onError` alias (verified against installed source), so NO build-time API residual
  risk is carried.
- **F5 LOW (`docs/monorepo.md` supply-chain list stale) → CLOSED:** updated to brace-expansion
  5.0.12, js-yaml 4.3.2, uuid 11.1.1, esbuild 0.28.2, decode-uri-component 0.5.0, xmldom 0.9.12.

## DOX pass

- Root `AGENTS.md` `Source dependency mitigation contract`: added the RN 0.86.3 SDK-57 alignment and
  the two resolution-holding overrides (`@react-native/metro-config@0.86.2>metro-config: 0.84.4`,
  `react-native: 0.86.3`) with their image-size-preservation rationale; added the React-family/
  safe-area alignment bullet (five further holds) and rewrote the XML-override bullet (F4).
- `security/AGENTS.md`: no change owed — the OpenVEX document version/timestamp advance (v9) follows
  the existing contract verbatim; patch/lock evidence updated together.
- `scripts/gates/AGENTS.md`, `.devcontainer/AGENTS.md`: no change (no gate/scope/ownership move).
- `docs/monorepo.md`: supply-chain override list refreshed (F5).
- Neighbors `apps/mobile`, `packages/ui-native`, `packages/test-utils`: no child `AGENTS.md` exists
  and none is newly warranted by this dependency-only change.
