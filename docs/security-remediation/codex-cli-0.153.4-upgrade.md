# Project 015 Codex CLI 0.153.4 upgrade

This candidate updates the image pin, Dev Containers build argument, post-create assertion, and both toolchain documentation tables from 0.145.0 to 0.153.4. The [official release notes](https://learn.chatgpt.com/docs/changelog) identify this release as the Astra model-picker visibility fix. Account access remains separate and was not exercised.

## Exact approval and provenance

The owner explicitly approved upgrading Codex and a seven-day release-age exception in the current conversation on 2026-09-05. `codex-cli-0.153.4-review.json` binds that authorization to the exact root and Linux x64/arm64 tuples and SHA-512 integrities. Each exception ends at its normal eligibility timestamp on September 11. No root/T3 age policy or lifecycle-script allowlist changes.

Retained npm cryptographic provenance evidence binds the packages to `openai/codex`, release tag `rust-v0.153.4`, commit `3d2ee51ca2d5db578f328aa75e20aa22c0197c9a`, and `.github/workflows/rust-release.yml`. The Project 010 sibling task performed signature verification; this task independently matched package and evidence digests. The root and x64 tarballs also passed direct SHA-512 checks here.

## Validation and rebuild safety

Existing devcontainer-contract and T3-devcontainer checks passed through `scripts/dev/lib-filter.sh` in a disposable networkless container, with this worktree read-only and no credentials mounted. Shell syntax and JSON parsing passed. The exact x64 binary returned `codex-cli 0.153.4` in a second isolated networkless probe and contains `gpt-6-astra`; no authenticated session or model request ran. The subsequent isolated full image build also passed, producing `sha256:d2f9f73e7a9c64b279ce99cc80130085e4f68ef1b36c5f177cb86fdc82a23ec1`. Its networkless, read-only, unprivileged probe returned `codex-cli 0.153.4` without credentials. The review JSON records the build-log digest and exact source runtime commit.

The localized diff preserves lifecycle order, working-directory paths, users, mounts, port mappings, T3 state/closure, and executable modes. Only existing pin values change in runtime files. No new lifecycle command or build input is introduced. `docs/devcontainer.md` remains the complete host-side rebuild and acceptance checklist.

A subsequent isolated image rebuild passed with cached layers. Runtime probes returned `codex-cli 0.153.4` with temporary empty mounts over the pnpm store and Codex state paths. A separate probe seeded temporary mounts with stale-UID ownership, ran `on-create.sh` twice, and confirmed ownership normalization, preserved sentinel files, and Codex `0.153.4`. These probes used disposable state and did not modify the live container or its named volumes. The existing devcontainer-contract and T3-devcontainer tests passed again.

The feature worktree initially lacked generated BMAD command and infrastructure-skill prerequisites. The supported `install-bmad.sh ensure` restored them, and a subsequent `verify` passed. Installer changes to tracked generated metadata were restored to the reviewed commit; the checkout was clean afterward. This prerequisite restoration did not change the source candidate.

Full integration remains outstanding. Automatic approval review rejected the authenticated scratch-PR test run because its external network access requires exact authorization; the project-scoped token also received HTTP 403 when reading the checks API. Other local tests are still being evaluated, so this record does not claim a complete integration pass. Authenticated model-picker checks and live activation remain outstanding, and this change has not been merged. Before merge/live rebuild, complete the required integration verification and the documented acceptance checklist. The isolated build/probes do not establish those remaining results.

The isolated full-image build/probe can be repeated from this worktree with:

```bash
docker build --file .devcontainer/Dockerfile --tag project015-codex-cli:0.153.4-review .
docker run --rm --network none --entrypoint codex project015-codex-cli:0.153.4-review --version
```

## Live installation options

The durable route is to merge the reviewed source candidate, then let the owner rebuild Project 015 while retaining all named volumes, followed by the documented acceptance checks. No merge or live rebuild was performed here.

For immediate use before a rebuild, a separately coordinated operation can stage the already integrity-verified binary at a version-specific image-local path and atomically redirect only the resolved Codex launcher, retaining the old launcher for rollback. It must first verify the selected `devcontainer.workspace=015` container identity and exact launcher path/owner, preserve `/home/node/.codex`, and avoid re-resolving the shared Codex/Kilo global pnpm graph. Existing processes keep their loaded executable until the next launch. This runtime overlay is not durable across a rebuild; the reviewed source pin remains necessary. No runtime overlay was installed here.
