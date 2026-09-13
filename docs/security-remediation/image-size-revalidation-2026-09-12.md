# image-size 1.2.1 revalidation — 2026-09-12

## Decision

Renew both dated image-size scanner-ignore halves to 2026-12-12 (90-day
re-validation cadence) after live upstream revalidation. The VEX-consuming
scanner migration that would retire the dated halves entirely is
deferred-with-trigger in `docs/ci-cd.md` §deferred-with-trigger inventory.

## Revalidation evidence (live, 2026-09-12)

- OSV `GHSA-5p2g-fcmc-qvqq` (JXL/HEIF infinite loop; CVE-2025-71329, HIGH):
  affected range still ends at `last_affected: 2.0.2` — no fixed release.
- OSV `GHSA-w3rx-r6r6-pgpr` (ICNS infinite loop; CVE-2025-71330, HIGH):
  affected range still ends at `last_affected: 2.0.2` — no fixed release.
- npm registry: dist-tags `latest: 2.0.2` (published 2025-04-02),
  `legacy: 1.2.1` — no release newer than the 2026-08-12 review; an upgrade
  target does not exist.
- Sole consumer remains `metro@0.84.4` (dev/CI build tooling; no runtime path).
- Mitigation binding intact: `patches/image-size-1.2.1.patch` via
  `patchedDependencies` (lock patch hash `0a3798…`), dispositioned in
  `security/project015.openvex.json`, covered by the source-security
  regression suite. A local mitigation is not an upstream fixed release; raw
  advisory matches are preserved by the dated halves.

## Renewal (lockstep)

- `osv-scanner.toml`: both `ignoreUntil = 2026-12-12`; reasons cite this
  revalidation.
- `pnpm-workspace.yaml` `auditConfig.ignoreGhsas`: `REMOVE 2026-12-12` marker
  and expiry comments.
- Date pins moved in the asserting suites: `test-supply-chain-ratchet.sh`
  (marker, exact `ignoreUntil`, day-boundary) and `test-ci-structure.sh`
  (OSV expiry + removal marker).

## Verification (2026-09-12, this worktree)

- `pnpm install --frozen-lockfile`: OK (policy/lockfile agreement unchanged).
- `scripts/tests/test-supply-chain-ratchet.sh`: PASS — overrides preserved,
  image-size halves dated & unexpired, hermetic arms green.
- `scripts/tests/test-ci-structure.sh`: PASS (run with an untracked
  `.github/workflows` symlink to `workflows-disabled`; the bare-main
  inventory arm is red from the 2026-09-11 Actions-disable rename, tracked
  separately). All image-size pins green.
- `scripts/tests/test-source-security.sh` (capped): 27 tests, 27 pass,
  0 fail; full log retained at `/tmp/srcsec-full.log` (session-scoped).
- `pnpm audit --audit-level=moderate`: rc=0 — only the two explicitly ignored
  image-size advisories remain.
- OSV-Scanner v2.5.0 (`linux_amd64`, sha256-verified against
  `osv-scanner_SHA256SUMS`): `scan --lockfile pnpm-lock.yaml` — 993 packages,
  exactly the two renewed entries filtered, "No issues found", rc=0.

## Deferred migration

A VEX-consuming scanner (Trivy `--vex <file>`, verified available; Grype
fallback) would consume `security/project015.openvex.json` directly, retire
both dated halves permanently, and fail closed on any patch/lock drift. Until
adopted, the 90-day renewal cadence governs; when upstream publishes a fixed
release, Dependabot opens the bump and the halves are removed outright.
