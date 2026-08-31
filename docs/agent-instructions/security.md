# Security Instructions

## Seven-day dependency baseline

`pnpm-workspace.yaml` keeps `minimumReleaseAge: 10080`. Never lower it, add a persistent exclusion, or bypass the frozen root lock. New direct versions remain exact. T3 uses a separate manifest and lock under `.devcontainer/tools/`; it must never alter the application dependency graph.

## Urgent exact T3 exception

T3 `0.0.36` is temporarily eligible only through `.package-age-exceptions.json`. The record binds the exact registry integrity and tarball, verified npm/Sigstore provenance, the reviewed 225-tuple closure, exact normally eligible overrides, and separately reviewed native lifecycle packages. It expires no later than `2026-09-05T00:21:52.405Z`, when normal eligibility begins.

The repository has one maintainer, so this is explicitly `solo-maintainer`, never independent review. Before resolution, an exact project 015 pull-request comment must authorize T3, its immutable devcontainer target, rollback, provenance, integrity, closure, expiry, and both native lifecycle packages. Record that durable HTTPS comment in the exception file.

Resolve and install only with:

```bash
pnpm run deps:install-age-exception -- t3@0.0.36
```

The wrapper fails closed without authorization, writes the one-version exclusion only to a private temporary workspace, resolves with scripts disabled, validates reviewed integrity, performs a frozen scriptless install, then rebuilds only `msgpackr-extract@3.0.4` and `node-pty@1.1.0`. It never edits the root policy or package graph.

After resolution:

1. Review the complete isolated lock delta for exact names, versions, integrities, typosquatting, scripts, and proportionality.
2. Compute `sha256sum .devcontainer/tools/pnpm-lock.yaml`.
3. Post a second, distinct project 015 pull-request comment recording that digest and conclusion.
4. Add its URL, time, lowercase SHA-256, and evidence to `soloMaintainerAuthorization.lockReview`.
5. Re-run the security and frozen-install tests. Any lock change invalidates the attestation.

## Rollback

Stop T3, remove its isolated manifest/lock and Dockerfile wiring, remove TCP 3775 publication and the state mount, then manually rebuild project 015. Preserve `forgetfuldrinker-t3-state` unless the owner separately authorizes deletion. Remove the exception at normal eligibility; if authorization expires first, roll back before deleting the record.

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
- https://registry.npmjs.org/-/npm/v1/attestations/t3@0.0.36
- https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md
- https://github.com/pingdotgg/t3code/blob/main/docs/internals/remote.md
