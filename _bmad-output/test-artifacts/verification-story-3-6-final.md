# Story 3.6 final candidate verification

Accepted source/test candidate: `5386da3602d5629af5dc1572a91ba1c9cabcea82`; base `d3b6690c7c8274d92bfa311d8c354aa5ddeb7d4d`. Environment: rebuilt Linux devcontainer, provisioned OpenJDK 17 and Android SDK under `/opt/android-sdk`, shared host ADB assignment unchanged.

| Command | Exact-candidate receipt |
|---|---|
| `pnpm exec turbo run lint typecheck build --force --output-logs=errors-only` | PASS: 19/19 tasks, zero cached. |
| `scripts/dev/test-unit.sh --force` | PASS: authoritative 344/344 tests, zero failures. |
| `scripts/dev/test-unit.sh --render --filter=mobile --force` | Prior accepted product receipt: 259/259 tests in 26/26 suites; product source is unchanged at this candidate. |
| `scripts/dev/test-integration.sh` | PASS: complete 56/56 script inventory, including live CI behavior and Project 015 isolation. |
| `scripts/dev/test-e2e.sh smoke` | PASS: one selected C1 arm, seven executable assertions, zero failures, `COLD_START_TO_INTERACTIVE_MS=2656`. |

Rebuild recovery followed the project chain: `expo prebuild --platform android --no-install`, then `gradlew assembleDebug`; the fresh Gradle build completed 499 tasks. Metro returned `packager-status:running` through container port 8081 and host port 8015. Both host ADB and Maestro's fixed loopback endpoint identified the assigned AVD before mutation.

The final integration capture is retained at `/workspace/.worktrees/loop-control/3-6-intensity-sliders-20260906/final-integration.log`, SHA-256 `9f721bf69152e82b07c4d02e245c6dcf25645310a96211ce64829931c281354b`; its 56 PASS lines and terminal `INTEGRATION: PASS` bind the replacement machine receipt. The final Maestro capture is retained at `/workspace/.worktrees/loop-control/3-6-intensity-sliders-20260906/final-e2e-smoke-5386da3.log`, SHA-256 `5de525c5e10e6a67828aecccaf99c545512d5f16835ed0d5878f740d5a0943a4`.

Independent final code/acceptance and test-quality reviews pass at the exact candidate. The prior product review remains valid because the device remediation changes no product source. All mandatory findings are closed; `SHARED-02` remains a nonblocking LOW advisory.

Native speech, scroll arbitration, and 130% appearance remain unmeasured. The 2,656 ms x86_64 result is development evidence only. Representative ARM qualification remains pending with no release-compliance claim.

Story remains `review` pending PR/CI observation and explicit merge authorization. No merge or main-worktree write is authorized by this receipt.

DOX pass: root `AGENTS.md` is the nearest owner. Its durable contracts already cover this workflow; no child boundary or index changed.
