---
title: 'Wave A routine app/library dependency upgrade + evidence re-baseline'
type: 'chore'
created: '2026-10-02'
status: 'ready-for-dev'
review_loop_iteration: 0
context:
  - '{project-root}/AGENTS.md'
  - '{project-root}/security/AGENTS.md'
---

## Intent

**Problem:** The app/library dependency graph is pinned to older SDK-57 patch train versions; routine Wave A maintenance should move it to the current patch releases while keeping frozen-baseline evidence, security evidence, and supply-chain pins coherent.

**Approach:** Apply the exact scoped version bumps in the four manifests plus the two pnpm-workspace overrides, regenerate `pnpm-lock.yaml` under the enforced 7-day `minimumReleaseAge` policy, and re-baseline every lockfile-fingerprint consumer in the same change.

## Boundaries & Constraints

**Always:** Only the enumerated versions move; regenerate with pnpm 11.27.1; `pnpm install --frozen-lockfile` must be green after regeneration; update ALL lockfile sha256 baselines together (wiring arm, OpenVEX, regression assertion); no persisted `minimumReleaseAgeExclude`; run verification through the truncated wrappers.

**Ask First:** Any needed change beyond the enumerated bumps (e.g. image-size retirement) is a separate item and must be recorded, not performed.

**Never:** Do not change the HOLD set (drizzle-orm 0.45.2, drizzle-kit 0.31.10, @babel/parser 7.29.8). Do not retire/renew the image-size mitigation chain. Do not push or open a PR.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Lockfile drift | regenerated lockfile | all three sha256 baselines equal the new digest | assertion failure names drift |
| Peer alignment | react bumped | react-dom (if present) moves consistently; autoInstallPeers resolves | pnpm peer warning surfaces |
| Promotion pin | test-utils manifest | PROMOTION_SET matches resolved {RNTL 13.3.3, jest-expo 57.0.5, react 19.2.3, @types/react 19.2.18} | red on drift |
| Security pin | source-security regression | bmad-method find target is 6.12.0 | red if stale |

## Code Map

- `package.json` -- root devDeps (@biomejs/biome, @types/node, bmad-method, turbo)
- `apps/mobile/package.json` -- Expo/RN/react dependency train
- `packages/ui-native/package.json` -- react/RN/test devDeps
- `packages/test-utils/package.json` -- react/@types/react/jest-expo devDeps
- `pnpm-workspace.yaml` -- brace-expansion + xmldom override targets
- `pnpm-lock.yaml` -- regenerated
- `apps/mobile/src/navigation/wiring-lockfile.test.ts` -- BASELINE_LOCK_SHA256 + rationale
- `security/project015.openvex.json` -- lockSha256 evidence
- `scripts/tests/source-security-regression.test.cjs` -- agreement assertion + bmad find
- `packages/test-utils/src/lockfile-promotion.test.ts` -- PROMOTION_SET

## Tasks & Acceptance

**Execution:**
- [ ] manifests -- apply exact bumps
- [ ] `pnpm-workspace.yaml` -- update overrides
- [ ] `pnpm install` -- regenerate lockfile
- [ ] baselines -- recompute and update all three
- [ ] verification -- wrappers green, frozen install green

**Acceptance Criteria:**
- Given the enumerated manifests, when install runs, then only the enumerated versions move.
- Given the regenerated lockfile, when frozen install runs, then it reports Already up to date.
- Given the frozen install, when the unit/integration/targeted suites run, then they pass with non-vacuous counts.

## Verification

**Commands:**
- `corepack pnpm install` -- expected: success
- `corepack pnpm install --frozen-lockfile` -- expected: Already up to date
- `scripts/dev/test-unit.sh` / `--render` -- expected: pass, positive counts
- `scripts/dev/test-integration.sh` -- expected: pass
