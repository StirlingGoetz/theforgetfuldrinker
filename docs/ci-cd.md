# CI/CD & release machinery — forgetfuldrinker

Authoritative record for Story 1.4 (`1-4-ci-cd-release-machinery`). Spine wins
conflicts (ARCHITECTURE-SPINE.md: Repo security convention, GitHub remote row,
Stack CI rows). Alex (E1 S5) re-validates every row here with evidence.

## Workflow inventory

| File | Trigger | Purpose |
|---|---|---|
| `.github/workflows/ci.yml` | PR, push to `main`, dispatch | Quality gate: frozen-lockfile install (named drift diagnostic — AC2), lint/typecheck/test/build (turbo), 1.1–1.3 hygiene gates, network-import ban, Maestro tripwire, no-secret sweep (CI mode), `pnpm audit` + OSV-Scanner, Semgrep CE SAST |
| `.github/workflows/mobile-preview.yml` | PR, dispatch | JS build proof (`pnpm build`); EAS Update preview publish deferred-with-trigger (prints defer record, never fake-publishes) |
| `.github/workflows/mobile-e2e.yml` | dispatch + weekly (Mon 04:41 UTC) | Maestro placeholder smoke flow on Android emulator (real flow from day one; see tripwire below) |
| `.github/workflows/scheduled-security.yml` | weekly (Mon 03:23 UTC) + dispatch | Full-lockfile audit + OSV-Scanner + full-history no-secret sweep; failure opens/updates one tracking issue |
| `.github/workflows/release.yml` | dispatch only | Typed-confirmation manual gate; build proof + SBOM (Syft) + provenance (cosign keyless/OIDC) as artifacts; nothing publishes without `RELEASE` |
| `.github/workflows/dependency-review.yml` | PR, dispatch — **gated off** | GHAS-gated; dormant until `GHAS_ENABLED=true` on repo going public |
| `.github/workflows/codeql.yml` | PR/push/dispatch — **gated off** | GHAS-gated; same dormant guard |

`.github/dependabot.yml` — npm weekly grouped (`expo`, `react`, `dev-tooling`
groups), github-actions weekly, PR limit 5, security updates immediate (GitHub
design: they ignore the version-update schedule). **No auto-merge anywhere** —
no workflow in this repo enables it (asserted in CI tests).

## Action/tool pins (full-SHA pinning, checksum-verified CLI binaries)

Resolution procedure: tag resolved via `gh api repos/{owner}/{repo}/commits/{tag}`
(annotated tags peeled to their commit SHA); CLI binaries downloaded from their
pinned release tag and verified against the release's published SHA256 sums
before install. Every `uses:` line in every workflow is a 40-hex SHA with an
inline version comment — enforced by `scripts/tests/test-ci-structure.sh`
(red on any tag-style or short pin).

| Action/tool | Pin | Resolved | Verified |
|---|---|---|---|
| actions/checkout | `3d3c42e5aac5ba805825da76410c181273ba90b1` | v7.0.1 | 2026-08-12 |
| actions/setup-node | `820762786026740c76f36085b0efc47a31fe5020` | v7.0.0 | 2026-08-12 |
| actions/upload-artifact | `043fb46d1a93c77aae656e7c1c64a875d1fc6a0a` | v7.0.1 | 2026-08-12 |
| anchore/sbom-action | `e22c389904149dbc22b58101806040fa8d37a610` | v0.24.0 | 2026-08-12 |
| sigstore/cosign-installer | `6f9f17788090df1f26f669e9d70d6ae9567deba6` | v4.1.2 | 2026-08-12 |
| actions/dependency-review-action | `a1d282b36b6f3519aa1f3fc636f609c47dddb294` | v5.0.0 | 2026-08-12 |
| github/codeql-action | `5595ccaf912efad79be6eef63a5619ff05969be3` | v4.37.6 | 2026-08-12 |
| reactivecircus/android-emulator-runner | `a421e43855164a8197daf9d8d40fe71c6996bb0d` | v2.38.0 | 2026-08-12 |
| gitleaks | v8.30.1 (`linux_x64` tarball + `checksums.txt`, sha256-verified at install) | matches devcontainer pin | 2026-08-12 |
| OSV-Scanner | v2.5.0 (`linux_amd64` + `osv-scanner_SHA256SUMS`, sha256-verified) | | 2026-08-12 |
| Maestro | cli-2.8.0 (`maestro.zip` + `checksums_sha256.txt`, sha256-verified) | | 2026-08-12 |
| Semgrep CE | 1.172.0 (pipx pin) | PyPI | 2026-08-12 |

Node: `node-version-file: .nvmrc` (24.18.0) everywhere. pnpm: Corepack +
`packageManager` pin (11.15.0) — spine: Corepack is bundled with Node 24.

## Permissions model (supply-chain hardening)

- Every workflow: top-level `permissions: contents: read` (read-only default).
- Named job-level elevations only:
  - `release.yml` release job: `id-token: write` (OIDC — cosign keyless via
    Fulcio; no stored keys, no long-lived tokens) + `attestations: write`.
  - `scheduled-security.yml` report job: `issues: write` (tracking issue only).
  - `codeql.yml` analyze job: `security-events: write` — consumed only when
    GHAS is active (job is dormant otherwise).
- **Zero `${{ secrets.* }}` usage in any workflow** (CI-enforced). The only
  token in play is the runner's own `github.token` (scoped, short-lived),
  used solely for the scheduled-security tracking issue.
- `pull_request_target`: forbidden everywhere (CI-asserted).
- `actions/checkout` runs with `persist-credentials: false` everywhere — the
  runner never writes its token into the local git config the sweep reads.

## Free-tier compensating controls + deferred-with-trigger inventory

Plan tier verified 2026-08-12 via `gh api` (user plan: free; repo: private):
- **No enforced required checks on a Free private repo** → compensating
  control: the manual loop's delegated PR evaluation merges via `gh` only
  after CI is green (loop manual §2/§3). This document; Alex re-checks in S5.
- **Environment protection rules with required reviewers unavailable** (Free
  private; environments API read returned an empty set — see §plan-tier
  verification) → compensating control: `release.yml` typed confirmation
  (`RELEASE` exact literal) + human-controlled `main`, matching the epics AC5
  compensating-control clause. **Trigger:** plan upgrade or repo going public
  → create a `release` environment with required reviewers and gate the
  publish-shaped steps on it.

| Control | State | Trigger | Compensating control meanwhile |
|---|---|---|---|
| Secret scanning + push protection (GHAS) | deferred-with-trigger | repo goes public / GHAS plan | gitleaks pre-commit hook + CI no-secret sweep (incl. full history) |
| `dependency-review.yml` | committed, gated off | repo goes public → set `GHAS_ENABLED=true` | `pnpm audit` + OSV-Scanner in ci.yml + scheduled-security.yml |
| `codeql.yml` | committed, gated off | repo goes public → set `GHAS_ENABLED=true` | Semgrep CE in ci.yml (`.semgrep.yml` local ruleset, hermetic) |
| Branch protection / required checks / CODEOWNERS | unavailable on Free private | plan upgrade / public | manual-loop PR evaluation gate, `gh`-gated merge, human-controlled `main`, local pre-commit hooks |
| Environment required reviewers (release) | unavailable on Free private | plan upgrade / public | `release.yml` typed confirmation + human-controlled `main` |
| EAS credentials (`EXPO_TOKEN`) | not provisioned | founder provisions EAS + token env injection (per-tool table, docs/devcontainer.md) | mobile-preview/release publish-shaped steps dormant with defer records |
| GHAS gate-off variable `GHAS_ENABLED` | unset (default-off) | set to `true` ONLY on going public | dormant jobs in the two gated workflows |

### plan-tier verification (record, 2026-08-12)

- `gh api repos/StirlingGoetz/theforgetfuldrinker` → `{"isPrivate": true, "viewisibility": "PRIVATE"}` (viewer ADMIN)
- `gh api user` plan → Free (`.plan` null for personal API; account is free-tier per founder)
- `gh api repos/StirlingGoetz/theforgetfuldrinker/environments` → `{"total_count": 0, "environments": []}`
- Conclusion: protected environments with required reviewers are **not
  available** on this tier; the AC5 compensating control — `workflow_dispatch`
  with explicit typed confirmation plus the human-controlled `main` branch —
  is in force; activation steps recorded above. Environment creation/settings
  writes are founder-side actions — the agent never mutates repo settings from
  CI tooling.

### Founder-verified toggles (post-merge, verbatim steps)

1. **Dependabot version updates**: should activate automatically on the first
   `dependabot.yml` push to the default branch. Verify:
   `gh api repos/StirlingGoetz/theforgetfuldrinker/vulnerability-alerts` and
   `gh api repos/StirlingGoetz/theforgetfuldrinker/automated-security-fixes`.
   If either returns 404/disabled and the UI offers the toggle: repo
   Settings → Advanced Security → enable *Dependabot alerts*,
   *Dependabot security updates*, and *Dependabot version updates*.
2. **GHAS enablement on going public** (deferred): Settings → Advanced
   Security → enable secret scanning + push protection; then
   `gh variable set GHAS_ENABLED --body true` to activate the two gated
   workflows. Only after repo goes public.

## Maestro tripwire (contract)

- `.maestro/placeholder-smoke.yaml` is a REAL flow from day one: cold-open the
  app (package `com.forgetfuldrinker`, dev build — never Expo Go), assert the
  placeholder screen renders (single-sourced from `apps/mobile/app/index.tsx`;
  CI asserts the flow text against the app source).
- **Tripwire**: `scripts/gates/check-maestro-tripwire.sh` (PR-gated in ci.yml).
  Once any route directory appears under `apps/mobile/app/` (Story 2.4 seeds
  `(tabs)/`, `log/`, `entry/[id].tsx`, `settings` per epics.md), the tripwire
  FAILS loudly if `.maestro/` still contains only the placeholder flow — a
  placeholder that no-ops green forever is forbidden (epics.md Story 1.4).
- Story 2.4 makes the flow real against the live shell; Story 2.6 retires the
  tripwire as the E2E harness lands. Both are named tripwire consumers.
- `mobile-e2e.yml` runs dispatch + weekly (not PR-gated): emulator + native
  build cost is disproportionate to Epic 1 placeholder value — recorded
  decision (test design §Not in Scope). First-dispatch verification after the
  story merge is a recorded follow-up (dispatch requires the workflow on the
  default branch).

## EAS channels + runtime-version compatibility

- `apps/mobile/eas.json`: build profiles `development` (dev client, internal),
  `preview` (internal), `production`, each with its `channel` — EAS Update
  channel routing from day one.
- Runtime version: `app.json` carries `runtimeVersion: { "policy": "appVersion" }`
  — the runtime version derives from the app version, so OTA update
  compatibility maps 1:1 to released app versions and native bumps always
  change the runtime version (OTA-safe per the spine's OTA-safe migration
  rules; SQLCipher native dependency lands in Epic 2).
- App identity: `android.package` / `ios.bundleIdentifier` =
  `com.forgetfuldrinker` (used by the Maestro flow `appId`).
- Credentials: `EXPO_TOKEN` env injection only (per-tool secret table,
  docs/devcontainer.md) — deferred-with-trigger until EAS provisioning; no
  workflow consumes it before then.

## Release runbook (`release.yml`, dry-run/manual-gate mode)

1. Actions → **Release** → Run workflow. Leave `confirm` as `DRY-RUN`
   (or anything except the exact literal `RELEASE`) → build proof, SBOM
   (`sbom.spdx.json`), and cosign provenance bundle (`provenance.bundle.json`)
   are produced and uploaded as artifacts (`release-artifacts`, 90-day
   retention); publish-shaped steps stay blocked (log line records the gate).
2. With `confirm = RELEASE` typed exactly → publish-shaped steps unblock.
   In v1 they remain deferred-with-trigger (EAS Submit/Update dormant, prints
   the defer record; pre-store). The gate's semantics are load-bearing and
   statically enforced by `scripts/tests/test-release-gate.sh`.
3. Verify provenance offline:
   `cosign verify-blob --bundle provenance.bundle.json --certificate-identity-regexp ... --certificate-oidc-issuer ...` — the certificate binds the signing identity to this repo's GitHub Actions OIDC claims (inspect via `cosign verify-blob --bundle ... --offline` output / Fulcio extension fields).

## Local/CI scope notes

- **No-secret sweep CI mode** (`CI=true`): repo corpus + git history + local
  git config only; env channel and global/system git-config scopes skipped
  (runner-owned). Documented in `scripts/gates/check-no-secrets.sh` header.
- **Gate curation**: `scripts/check-all.sh` runs every gate + every local test
  (including live-`gh` probes) — it is NOT run wholesale in ci.yml; ci.yml
  enumerates the CI-appropriate gates/jobs explicitly. New gates get added to
  both `ci.yml` (job step) and automatically to `check-all.sh` (glob).
- **Billed-minutes note**: each `ci.yml` run ≈ several install jobs (fresh
  runners); Free tier includes 2,000 minutes/month private — monitored against
  the tooling cost policy. Dependabot groups keep PR volume small.
- **Vulnerability allowlist**: `osv-scanner.toml` + `pnpm-workspace.yaml`
  `auditConfig.ignoreGhsas` carry the dated (2026-09-12) image-size acceptance;
  the four overridable advisories are pinned to patched releases in
  `pnpm-workspace.yaml` `overrides:`. Both halves expire and re-validate at S5.
