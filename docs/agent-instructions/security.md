# Security Instructions

## Seven-day dependency baseline

`pnpm-workspace.yaml` keeps `minimumReleaseAge: 10080`. Never lower it, add a persistent exclusion, or bypass the frozen root lock. New direct versions remain exact. T3 uses a separate manifest and lock under `.devcontainer/tools/`; it must never alter the application dependency graph.

## Exact T3 toolchain

T3 `0.0.40` uses an owner-approved exact release-age exception that expires at normal eligibility on `2026-09-15T00:09:13.944Z`. The tracked policy retains the seven-day baseline with no exclusion. The isolated manifest records the reviewed root integrity, 175-tuple closure digest, frozen-lock digest, npm SLSA provenance, exact normally eligible overrides, and the only two approved native build packages. Installation remains frozen and scriptless before explicitly rebuilding only `msgpackr-extract@3.0.4` and `node-pty@1.1.0`.

## Rollback

Stop T3, remove its isolated manifest/lock and Dockerfile wiring, remove TCP 3775 publication and the state mount, then manually rebuild project 015. Preserve `forgetfuldrinker-t3-state` unless the owner separately authorizes deletion.

## Non-negotiable checks

- Treat pairing links, sessions, and `.t3` state as credentials; never print or commit them.
- Make the server payload root-owned and non-writable after image build.
- Signal only a process whose executable, full argv, start time, session, and process group match the pinned command.
- Never kill a foreign TCP 3773 listener; startup fails closed.
- Allow host TCP 3775 only from OpenVPN `10.8.0.0/24`; block non-VPN IPv4 and all IPv6.
- Do not touch projects 010 or 014, restart VS Code, rebuild automatically, expose a router port, or delete named volumes.

## Evidence sources

- https://security.snyk.io/package/npm/t3
- https://github.com/advisories?query=t3
- https://github.com/pingdotgg/t3code/issues?q=is%3Aissue+security+OR+compromised+OR+malware
- https://registry.npmjs.org/-/npm/v1/attestations/t3@0.0.40
- https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md
- https://github.com/pingdotgg/t3code/blob/main/docs/internals/remote.md
