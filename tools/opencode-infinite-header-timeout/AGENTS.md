# Infinite Header Timeout Adapter Rules

## Purpose

Disable the independent response-header timer for `synthetic/infinite:small:vision` in native OpenCode 2.1.3. A supplied whole-request deadline still bounds the wait.

## Ownership

- `model.js` delegates to the pinned native compatible adapter and disables the request header timer at transport execution. After an HTTP error status, its composed middleware bounds native error-text reading to ten minutes.
- `package.json`, the complete npm lock, and `verify-dependencies.mjs` own isolated frozen setup and ongoing dependency verification.
- Setup owns the ignored `runtime-package.txt` absolute file URL. Native config reads it with the supported config-relative file token; root legacy config and global plugins stay unchanged.
- `README.md` owns activation, compatibility and rollback guidance.

## Local Contracts

- Preserve chunk/overall budgets, request immutability, streaming, authentication, reasoning, errors, cancellation and every non-target route.
- Serialize setup with the exclusive checkout-local `.install.lock`; fail fast on an existing lock before touching its pointer. SIGTERM/SIGINT must abort and drain owned subprocess/network work, then clean temporary state and release the lock. Hard-kill recovery requires inspecting the owner first.
- Reject tool-local `.npmrc`, snapshot manifest/lock bytes before validation and recheck them across verification, installation and immediately before publication.
- Invalidate the owned runtime pointer before setup verification. Publish it atomically only after age/integrity/audit checks, frozen scriptless installation and successful local native factory initialization. On successful checkout installation, update only the timestamp of the native config that references this pointer. Do this after publication under the install lock so a running OpenCode watcher re-reads the reference. An unsafe or unavailable refresh target fails setup and removes the pointer. Read-only checks never notify the watcher. Rerun setup after creating or moving a checkout.
- Readiness compares the installed hidden npm lock and every local package identity/realpath to the validated closure, loads the actual factory and requires installed OpenCode 2.1.3. Missing or ancestor-resolved dependencies fail.
- Keep exact SDK pins and the documented compatible gcp-metadata override. Requalify native loading and behavior after CLI/SDK changes.
- Existing project age/audit gates cover this closure. Do not inherit application audit exceptions or accept unsupported ranges, missing/unowned entries, mutable sources or changed integrity.
- Tests use loopback endpoints and dummy credentials. Native dummy CLI qualification isolates mutable XDG/data/state/cache/TMPDIR resources. Use private HOME/config for standalone isolation, or retain existing global config discovery when explicitly qualifying compaction composition. Separately authorized live checks may read credentials in memory; never log them or modify shared sessions.
- Do not add a model-transform plugin: OpenCode 2.1.3 applies explicit provider-model config after external transforms, so it would silently restore the legacy factory.

## Work Guidance

- Keep the wrapper small; do not replace native HTTP/protocol behavior, patch global fetch or broaden provider deadlines.
- Run bounded focused tests before native late-header qualification. A short simulated deadline does not prove the observed ten-minute failure is fixed.

## Verification

- `node tools/opencode-infinite-header-timeout/verify-dependencies.mjs ready` verifies the exact local pointer and native factory before a new session.
- Source `scripts/dev/lib-filter.sh` and use `run_capped infinite-adapter -- bash scripts/tests/test-infinite-header-timeout-dependencies.sh` for the portable suites and project variant regression.
- `timeout 240 node tools/opencode-infinite-header-timeout/verify-dependencies.mjs age`
- `timeout 240 node tools/opencode-infinite-header-timeout/verify-dependencies.mjs audit`
- Run isolated `install` once before the first focused/full gate in each new or moved checkout; the root app install does not cover this tool. The unit wrapper must check `ready` first and provide the setup command on failure, without a network install.
- The owning unit gate must run the real portable `*.test.mjs` corpus through a bounded subprocess; keep the factory/manifest/lock in the native readiness source fingerprint, excluding the generated pointer.
- Run the owning project's focused native configuration and dependency-gate tests, repository hygiene and `git diff --check`.
- Before activation, confirm the native effective model uses the generated URL, qualify the installed CLI past 600 seconds, then perform separately authorized live-provider and T3 checks. Catalog discovery and conversation execution are distinct evidence.

## Child DOX Index
