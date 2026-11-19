# Synthetic Infinite response-header adapter

This local model factory lets `synthetic/infinite:small:vision` wait for response headers beyond ten minutes. It sets the native HTTP option `headerTimeout: false` for this route. It uses the native OpenAI-compatible factory from `@opencode/ai@2.1.3` for authentication, request construction, streaming, reasoning, cancellation and error classification. For HTTP status 400 and above, the native error decoder has ten minutes after headers arrive to read the provider's explanation. It can still report the status and retry headers if that body stalls. Other models retain their existing deadlines. A finite whole-request timeout still includes time spent waiting for headers. With no whole-request timeout, a silent upstream can leave the request pending until you cancel it.

The exact model in `.opencode/opencode.json` uses `package: "{file:../tools/opencode-infinite-header-timeout/runtime-package.txt}"`. Supported native config interpolation reads the generated file relative to the config directory and overrides the earlier legacy package choice. The root legacy config and existing global plugins, including compaction, stay unchanged. This adapter does not register a plugin: OpenCode 2.1.3 applies explicit provider-model config after external plugin transforms.

## Setup and activation

From the intended checkout root, prepare dependencies before opening a new native session:

```sh
timeout 240 node tools/opencode-infinite-header-timeout/verify-dependencies.mjs install
node tools/opencode-infinite-header-timeout/verify-dependencies.mjs ready
source scripts/dev/lib-filter.sh
run_capped infinite-adapter -- bash scripts/tests/test-infinite-header-timeout-dependencies.sh
```

The setup command takes an exclusive checkout-local installation lock and removes its old runtime pointer, then reads the complete frozen npm v3 lock, verifies every official registry identity/integrity and seven-day release age, validates every resolved dependency edge, runs an isolated zero-finding npm audit, and executes `npm ci --ignore-scripts`. It imports the installed local factory and initializes it with a dummy credential without making a provider request, then atomically publishes `runtime-package.txt`. The pointer contains this checkout's absolute model file URL and is gitignored; rerun setup after creating or moving a checkout. Once setup owns the lock, any failed or interrupted setup leaves the pointer absent. The original manifest/lock bytes are checked again after network verification, after audit, around installation and immediately before publication; input drift stops setup. Adapter-local `.npmrc` files are rejected even though npm uses private user/global config. OpenCode substitutes an empty string when the file is absent, so run the tracked `ready` check and confirm the effective model package before starting a session. The `ready` check rejects missing, empty or foreign pointers. It compares the installed npm hidden lock and every installed package identity/realpath with the validated closure, rejects missing or ancestor-resolved packages, initializes the local factory and requires installed `opencode --version` to report exactly `opencode v2.1.3`. Another CLI version requires native requalification.

Npm configuration/cache and atomic staging files are private temporary resources removed afterward. SIGTERM/SIGINT abort pending registry work and terminate then reap the exact npm child before releasing temporary state and the install lock. A hard kill or machine failure may leave `.install.lock`; inspect the owning process before removing that exact stale file and rerunning setup. Do not substitute `npm install`, trim the lock or enable lifecycle scripts. There is no global installation, runtime auto-install, application dependency change or inherited application audit exception.

The exact compatible `gcp-metadata@8.1.2` override avoids the unnecessary glob/minimatch closure of the initially resolved later release while satisfying google-auth-library's `^8.0.0` range. Keep the complete reviewed closure. Supported transitive range forms currently match that closure: stable exact, caret and major-only; unsupported new forms fail closed pending review.

After approval, activate the change in a fresh OpenCode server process for this checkout. OpenCode caches model packages by URL for the process lifetime. A new chat on the same T3-managed server can still use the previously loaded adapter. Prepare the checkout while sessions are active and schedule any server restart for a quiet point. No devcontainer rebuild or global configuration change is needed.

## Compatibility and verification

The qualified CLI and SDK boundary is OpenCode 2.1.3. Future CLI/SDK upgrades must repeat native loading and runtime qualification before this adapter is relied on.

`adapter.test.mjs` runs the actual pinned native protocol/transport against local HTTP fixtures. It verifies delayed headers against unchanged controls, both selector mismatches, exact body/auth/reasoning/streaming semantics, immutable requests, unchanged chunk/overall limits, errors and prompt cancellation. A virtual-clock regression exercises a twenty-minute queue and decodes the eventual response from the same request. `error-body.test.mjs` verifies that a stalled HTTP 429 closes its socket and preserves the status and retry delay, including when an OpenCode hook inspects the error text. A provider body cut short by this limit may contribute only the received portion of the diagnostic.

`dependencies.test.mjs` covers missing/unowned entries, unsupported sources, incompatible edges, manifest/lock drift, registry integrity/publication changes and audit failures. `setup.test.mjs` covers pointer invalidation on failure, local initialization and relocation. `review.test.mjs` executes interruption, input-drift, installer-lock and installed-runtime regressions. The owning integration test runner first runs `ready`, then the real portable test corpus through a bounded subprocess. Run the isolated `install` command once before the first focused or full gate in every new or moved checkout; the root application install does not prepare this tool, and unit tests never install from the network. Existing project gates call `age` and `audit`; `shape` provides offline complete-lock validation.

Before activation, confirm the effective Infinite package is this checkout's generated file URL. Then use an isolated installed-native fixture that withholds headers beyond 600 seconds. Verify that exactly one streaming Infinite request completes with the expected reply. Use a dummy credential and private mutable XDG/data/state/cache/TMPDIR resources with bounded subprocess cleanup. Use private HOME/config for standalone isolation; retain existing HOME/global config discovery when qualifying compaction composition. Separately authorized live Infinite/High checks may read the provider credential only in memory, never into output or durable fixtures. Keep that evidence separate from T3 catalog/conversation checks and preserve shared sessions.

## Deactivation

Restore only Infinite\'s native `package` value to `@opencode/ai/providers/openai-compatible`, and use a fresh OpenCode server process after approval. Preserve all other config fields and plugins. Remove the generated pointer and isolated dependencies only when no session uses them; never remove shared OpenCode data.
