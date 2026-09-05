# Project 015 Codex CLI 0.153.4 upgrade

This candidate updates the image pin, Dev Containers build argument, post-create assertion, and both toolchain documentation tables from 0.145.0 to 0.153.4. The [official release notes](https://learn.chatgpt.com/docs/changelog) identify this release as the Astra model-picker visibility fix. Account access remains separate and was not exercised.

## Exact approval and provenance

The owner explicitly approved upgrading Codex and a seven-day release-age exception in the current conversation on 2026-09-05. `codex-cli-0.153.4-review.json` binds that authorization to the exact root and Linux x64/arm64 tuples and SHA-512 integrities. Each exception ends at its normal eligibility timestamp on September 11. No root/T3 age policy or lifecycle-script allowlist changes.

Retained npm cryptographic provenance evidence binds the packages to `openai/codex`, release tag `rust-v0.153.4`, commit `3d2ee51ca2d5db578f328aa75e20aa22c0197c9a`, and `.github/workflows/rust-release.yml`. The Project 010 sibling task performed signature verification; this task independently matched package and evidence digests. The root and x64 tarballs also passed direct SHA-512 checks here.

## Validation and rebuild safety

Existing devcontainer-contract and T3-devcontainer checks passed through `scripts/dev/lib-filter.sh` in a disposable networkless container, with this worktree read-only and no credentials mounted. Shell syntax and JSON parsing passed. The exact x64 binary returned `codex-cli 0.153.4` in a second isolated networkless probe and contains `gpt-6-astra`; no authenticated session or model request ran. The binary probe is not a full image build.

The localized diff preserves lifecycle order, working-directory paths, users, mounts, port mappings, T3 state/closure, and executable modes. Only existing pin values change in runtime files. No new lifecycle command or build input is introduced. `docs/devcontainer.md` remains the complete host-side rebuild and acceptance checklist.

Full integration (which includes remote scratch-PR creation), full image build/probe, authenticated model-picker checks, and live activation remain outstanding. Before merge/rebuild, run the existing integration wrapper in an authorized environment and complete the isolated image build/probe and the documented acceptance checklist. Do not treat focused checks as completion of those broader requirements.

An isolated full-image build can be prepared from this worktree with:

```bash
docker build --file .devcontainer/Dockerfile --tag project015-codex-cli:0.153.4-review .
docker run --rm --network none --entrypoint codex project015-codex-cli:0.153.4-review --version
```

## Live installation options

The durable route is to merge the reviewed source candidate, then let the owner rebuild Project 015 while retaining all named volumes, followed by the documented acceptance checks. No merge or rebuild was performed here.

For immediate use before a rebuild, a separately coordinated operation can stage the already integrity-verified binary at a version-specific image-local path and atomically redirect only the resolved Codex launcher, retaining the old launcher for rollback. It must first verify the selected `devcontainer.workspace=015` container identity and exact launcher path/owner, preserve `/home/node/.codex`, and avoid re-resolving the shared Codex/Kilo global pnpm graph. Existing processes keep their loaded executable until the next launch. This runtime overlay is not durable across a rebuild; the reviewed source pin remains necessary. No runtime overlay was installed here.
