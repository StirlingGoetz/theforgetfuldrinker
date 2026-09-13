# Project 015 host tools

## Purpose

Own host-side protection for Project 010, 014, and 015 rebuilds before container lifecycle hooks run.

## Ownership

- `docker-rebuild-guard.py` wraps the WSL Docker CLI for the exact single-container force-removal command used by VS Code. Standard Dev Containers labels provide automatic coverage; an explicit opt-in and legacy `010`, `014`, and `015` workspace labels remain supported.
- `install-docker-rebuild-guard.py` installs and checks the host copy independently of disposable worktrees and container rebuilds.

## Local Contracts

- Intercept only a full immutable container ID after Docker proves both standard Dev Containers identity labels, `devcontainer.rebuild-removal-guard=true`, or a legacy protected workspace label. Delegate other commands and foreign containers to `/usr/bin/docker` with their arguments, environment, streams, and exit behavior preserved.
- After a concurrent-removal conflict, wait for an exact missing-container response for that ID. Do not rely on a destroy-event subscription or treat a daemon/permission failure as successful removal.
- Use one 120-second monotonic deadline including Docker calls. A timeout fails with an actionable error; never restart Docker, kill shims, remove volumes, or touch another project to recover.
- The installer may own only `~/.local/lib/devcontainer-rebuild-guard/docker`, the legacy Project 015 copy, and the `~/.local/bin/docker` symlink. It may migrate that exact legacy symlink; reject every foreign launcher. Never patch extension bundles or Docker Desktop binaries.
- Run installation on the WSL host; its login PATH must resolve the installed launcher. Container lifecycle commands run too late to prevent this race.

## Work Guidance

Retain the normal VS Code Rebuild Container workflow. Document host installation/check commands and any remaining verification limits in `docs/devcontainer-rebuild-race.md`.

## Verification

- `bash scripts/tests/test-docker-rebuild-guard.sh` runs the deterministic removal, timeout, delegation, and installation regression suite through the existing capped test helper.
- `bash scripts/tests/test-docker-rebuild-guard.sh --docker` additionally races two processes against a disposable, networkless, volume-free container; it never uses the live container.

## Child DOX Index

- None.
