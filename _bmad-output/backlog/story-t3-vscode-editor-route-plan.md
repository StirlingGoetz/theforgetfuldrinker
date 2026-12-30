---
ticket: story-t3-vscode-editor-route
type: bugfix
status: done
title: Restore the T3 Code editor handoff for project 015
created: '2026-12-04'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

Open project 015 files from the T3 side panel in Windows VS Code using the same private route verified in 014. Verify the intended worktree limit and path, the public-key requirement, and the existing T3 environment and Docker publication. Perform the rollout without restarting the devcontainer.

</frozen-after-approval>

## Implementation Notes

The installed T3 Code build discovers the loopback port 22 listener and advertises `<devcontainer-hostname>.local`. Windows uses a pinned container host key and a Docker stdio proxy to reach it on this PC. The worktree holds the host-agnostic daemon and proxy configuration. Endpoint keys are generated and configured outside Git. A live container restart will end the daemon until it is started again with the existing configuration. Replacement containers require reprovisioning and host key verification.

## Verification results

- Windows OpenSSH connected as the existing `node` user and read the intended Git worktree file. A connection without public-key authentication was rejected. The SSH account has the same repository access as `node` during an ordinary Dev Containers attachment. The worktree isolates the repository change.
- Docker's container ID, start time, published ports, and T3 environment ID matched the pre-change values. TCP 22 listened only on container IPv4 loopback.
- Windows VS Code Remote - SSH reached the same container and displayed the requested worktree file. The Windows browser path requires the same PC and access to its Docker engine.

## Restart and replacement

The durable image and restart procedure are described in [the persistence spec](story-t3-editor-ssh-persistence-plan.md). The original pilot procedure follows.

The current container stores its SSH package, service config, and keys in its writable layer. The lifecycle starts T3 only. To reactivate SSH after a stop and start of the same container, select its verified Docker ID and run this once when the listener is absent:

```powershell
docker exec -u 0 <container-id> sh -c 'install -d -m 0755 /run/sshd && /usr/sbin/sshd -t && /usr/sbin/sshd'
```

On replacement, reinstall Debian-signed `openssh-server` with package auto-start blocked, provision the two worktree files as root-owned `/etc/ssh/t3-editor-sshd.conf` and `/usr/local/bin/t3-editor-ssh-proxy`, and provision the Windows public key as `/etc/ssh/t3-editor-authorized-keys`. Set the default service config to include only `/etc/ssh/t3-editor-sshd.conf`. Verify the generated container ED25519 host public key through Docker before replacing its Windows known-hosts entry. Configure the advertised `<hostname>.local` in Windows OpenSSH with `User node`, the dedicated identity, `IdentitiesOnly yes`, `StrictHostKeyChecking yes`, and the dedicated known-hosts file. Its proxy command is `docker.exe exec -i -u node <container-id> python3 /usr/local/bin/t3-editor-ssh-proxy`. Project 015 selects the ID using `devcontainer.workspace=015`. Recheck the same file through SSH and refresh the T3 page to rediscover the route.

The worktree is the deployment reference. Integration into the image and automatic startup still require repository admission and disposable rebuild qualification.

## Review triage

- Input-pipe failures now shut down the proxy socket and release both directions. The three SSH path checks passed after the change.
- Access is scoped to the existing container user and the Windows Docker host. The Git worktree is the development isolation boundary. There is no per-worktree SSH account.
- The restart procedure is recorded above. Startup integration and publication require their repository gates, including the 014 managed-path test mapping and exact-head disposable image qualification.
