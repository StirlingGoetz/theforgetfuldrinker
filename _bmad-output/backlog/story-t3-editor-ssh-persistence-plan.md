---
ticket: story-t3-editor-ssh-persistence
type: bugfix
status: done
title: Persist the 015 T3 Code editor route
created: '2026-12-04'
route: oneshot
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent">

## Intent

Project 015's T3 Code file handoff should keep working on the Windows Docker host after an ordinary restart and a replacement from the rebuilt image. Preserve its existing trusted key, active T3 sessions, application state and published ports.

- Given the provisioned identity, restart and replacement of a disposable candidate retain strict host-key verification and access to the same worktree file.
- Given a missing editor identity, the candidate's T3 service starts with SSH closed.
- The live container ID, start time, T3 environment and running service PID are the same before and after deployment.

</frozen-after-approval>

## Implementation Notes

Reuse the integrated 014 entrypoint, Docker stdio proxy, and loopback-only public-key authentication. Use a dedicated read-only identity volume, the project's exact Docker-owned T3 command, and the stable `forgetfuldrinker-dev.local` hostname. Windows resolves the current container by its project label.

## Provisioning and verification

The current container has a root-owned OpenSSH host key at `/etc/ssh/ssh_host_ed25519_key` and the Windows public key at `/etc/ssh/t3-editor-authorized-keys`. Provision the project's `<project>-t3-editor-ssh` Docker volume while preserving the existing key. Use a local disposable Docker helper and a direct pipe. Copy only those two files. In the volume, keep the directory root-owned with mode `0755`, the host key root-owned at `ssh_host_ed25519_key` with mode `0600`, and the authorized public key root-owned at `authorized_keys` with mode `0644`. Verify the host fingerprint against the existing Windows pin before adopting a replacement. The replacement mounts the volume read-only. The Windows private key stays in the Windows SSH directory.

Windows reuses the existing OpenSSH identity file and strict host-key checking. The host proxy selects exactly one running container with the project's `devcontainer.workspace` label and streams Docker exec stdio to the in-image proxy. A zero-match or ambiguous match fails closed. Keep the current generated-hostname alias for project 010 until its stable hostname becomes active on rebuild.

An in-place restart uses the installed live-pilot startup hook and existing OpenSSH files. The next replacement uses the baked entrypoint and the dedicated identity volume. The two launch paths keep SSH on loopback TCP 22 and allow T3 startup without an SSH identity.

Use the repository's cache-free build qualification for the exact head. Lifecycle verification launches only a uniquely named disposable container with a nonproduction label, synthetic key and state, and no published ports. It uses the original Docker command and a fixture that starts the real T3 binary. Verify strict pinned-key authentication and the exact file after initial start, restart, and replacement. Verify that an empty identity leaves T3 ready and TCP 22 closed. Compare the live container ID, start time, T3 environment ID, and listener PID before and after the rollout.

## Review Triage Log

- The synthetic lifecycle test overrides the production label and selects its own exact container for SSH. It gives the candidate independent state and no host publications.
- The migration retains the current host key, and the Windows helper verifies one exact project-label match. The 010 pilot alias and stable alias coexist.
- The previous spec is a pilot record. Its replacement instructions are superseded by the image and identity-volume procedure above.
