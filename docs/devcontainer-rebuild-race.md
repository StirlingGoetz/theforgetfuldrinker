# Project 015 rebuild removal race

## Cause and evidence

The 2026-09-13 failure occurs in VS Code Dev Containers 0.469.0 before the
Dev Containers CLI build and before `initializeCommand`. Docker Desktop is
4.90.0, Engine 29.7.2. Two processes in the same VS Code rebuild delete the
same immutable container ID:

| UTC | Observed event |
| --- | --- |
| 17:06:35.656 | Shutdown monitor receives `rebuild: true`. |
| 17:06:38.733 | Shutdown monitor starts its WSL `docker rm -f` command. |
| 17:06:48.282 | Reopen resolver starts another `docker rm -f` against that ID. |
| 17:06:48–54 | Resolver receives removal-in-progress and attempts seven deletes. |
| 17:06:54.578 | Resolver fails the rebuild after exhausting its retry window. |
| 17:07:00.318 | Original shutdown-monitor deletion succeeds with empty stderr. |

Sources: `shutdownMonitor-2026-09-11T15-41-46.472Z.log` and
`remoteContainers-2026-09-13T17-06-37.999Z.log`, under the host's VS Code
`20260910T181719/window3/exthost/ms-vscode-remote.remote-containers` logs.
Do not copy those logs into the repository: they contain host environment data.

The installed extension's `removeContainer` implementation has seven attempts
with one-second waits, matching the [upstream implementation](https://github.com/devcontainers/cli/blob/main/src/spec-shutdown/dockerUtils.ts)
and [Microsoft issue 6509](https://github.com/microsoft/vscode-remote-release/issues/6509).
The underlying deletion completed normally but took longer than this allowance.
This evidence establishes an overlap between shutdown and reopen, not an image
build, named-volume, firewall, or application lifecycle failure. The logs do
not establish which internal Docker cleanup step accounted for the duration.

## Prevention

Install from the WSL host, outside the container:

```bash
python3 scripts/host/install-docker-rebuild-guard.py
hash -r
python3 scripts/host/install-docker-rebuild-guard.py --check
```

The installer copies a standalone Python-standard-library guard into
`~/.local/lib/devcontainer-rebuild-guard/docker` and links `~/.local/bin/docker`
to it. It automatically protects containers with VS Code's standard
`devcontainer.local_folder` and `devcontainer.config_file` identity labels.
The explicit `devcontainer.rebuild-removal-guard=true` label supports other
launchers; the `010`, `014`, and `015` workspace labels remain recognized so
containers created before migration are covered.
All three repositories retain an identical source and regression contract. The
existing WSL login PATH must select that directory before `/usr/bin`.
Keep the VS Code host `dev.containers.dockerPath` setting at its default `docker`.
VS Code's shutdown monitor and reopen resolver both use this host PATH. The
installed copy survives container recreation, worktree removal, and extension
updates. Re-run installation after changing the guard; `--check` detects drift.

Future VS Code devcontainers need no guard update or repository configuration.
Other launchers opt in by adding `"--label",
"devcontainer.rebuild-removal-guard=true"` to `runArgs`.

Only `docker rm -f <full-64-character-ID>` (or `docker container rm -f <ID>`)
is eligible. Docker must first prove the exact ID has both standard identity
labels, the opt-in label, or one of the three legacy workspace labels. All
other calls pass through to
`/usr/bin/docker`. If another caller already owns removal, the guard waits until
inspection confirms that exact ID is absent, then returns success. It does not
issue repeated removal commands or depend on catching a future destroy event.

One monotonic 120-second deadline covers inspection, removal, and waiting.
Docker/permission errors and unconfirmed removal fail visibly. A stalled daemon
can still prevent a rebuild; no bounded fix can guarantee all future rebuilds.
The regression protection addresses this confirmed concurrency failure.

The guard never removes volumes, changes published ports, restarts Docker or
VS Code, or targets a container by a reusable name. Existing foreign Docker
launchers are rejected. To uninstall, remove only the installed
`~/.local/bin/docker` symlink after confirming its target is the guard, then
run `hash -r`; `/usr/bin/docker` remains untouched.

## Verification

```bash
bash scripts/tests/test-docker-rebuild-guard.sh
PROJECT015_GUARD_TEST_IMAGE=<existing-image-id> \
  bash scripts/tests/test-docker-rebuild-guard.sh --docker
python3 scripts/host/install-docker-rebuild-guard.py --check
```

The deterministic suite exercises 25 seconds of removal, destroy-before-poll,
disappearance between inspect and remove, daemon failure, permission failure,
timeouts, foreign project delegation, and installer conflicts. The opt-in Docker
probe synchronizes two removal callers against one disposable, networkless,
volume-free container and requires both calls to succeed and that exact ID to
be absent afterward. It never rebuilds or removes the live container.

The normal integration wrapper discovers the shell regression entry point.
The host-only fix does not change image contents or container lifecycle scripts;
the existing qualification classifier remains authoritative for image checks.
Final VS Code acceptance is the owner's next normal Rebuild Container: no
removal-in-progress setup dialog, removal completes before the next create,
and the standard post-create checks still pass.

## Verification record — 2026-09-13

- 21/21 focused tests passed, including automatic standard-label coverage and
  the synchronized real Docker removal
  probe using the existing Project 015 image. The image declares no volumes;
  the test created and removed only its disposable container.
- The installed host copy passed `--check`; Docker client/server version queries
  succeeded through the installed launcher (29.7.2 / 29.7.2).
- All 14 repository gates passed through `scripts/dev/test-integration.sh` using
  the available host Node 24 runtime. The integration suite then stopped at
  `test-adb-connectivity.sh` because the WSL host lacks the Android ADB client.
  This is not a full integration-suite pass.
- No live VS Code/container rebuild was performed. The existing manual-rebuild
  rule remains in force. `.devcontainer/AGENTS.md` was reviewed and left unchanged:
  image, lifecycle, ports, volumes, and ownership contracts did not change.
