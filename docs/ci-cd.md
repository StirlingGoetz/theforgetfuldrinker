# CI/CD & release machinery — forgetfuldrinker

Authoritative record for Story 1.4 (`1-4-ci-cd-release-machinery`). Spine wins
conflicts (ARCHITECTURE-SPINE.md: Repo security convention, GitHub remote row,
Stack CI rows). Alex (E1 S5) re-validates every row here with evidence.

## Workflow inventory

| File | Trigger | Purpose |
|---|---|---|
| `.github/workflows/ci.yml` | PR, push to `main`, dispatch | Quality gate: frozen-lockfile install (named drift diagnostic — AC2), lint/typecheck/test/build (turbo), render tests (`pnpm --filter mobile test:render` — jest-expo + RNTL chrome suites, Story 2.1/2.2), 1.1–1.3 + 2.1 + 2.2 hygiene gates (incl. `check-token-only-styling.sh`, `check-externalized-strings.sh`), network-import ban, Maestro tripwire, no-secret sweep (CI mode), Story 2.5 D-25-6 taxonomy version-integrity gate (`check-taxonomy-version.sh` — sha256 of committed artifact bytes vs `taxonomy-baseline.json`; drift under an unchanged declared version is RED naming artifact + version; a declared version with no baseline row fails loudly naming the vacuity; `--selftest` planted-drift anti-rot), `pnpm audit` + OSV-Scanner, Semgrep CE SAST. **Two-layer network ban:** the AC3 "Biome network-import ban gate" is the pair Biome `noRestrictedImports` (import specifiers — in the lint job) + the AST gate `check-network-ban.sh` (global `fetch(`/`XMLHttpRequest`/`WebSocket` usages — in the gates job); both always wired together (AA-1) |
| `.github/workflows/mobile-preview.yml` | PR, dispatch | JS build proof (`pnpm build`); EAS Update preview publish deferred-with-trigger (prints defer record, never fake-publishes) |
| `.github/workflows/mobile-e2e.yml` | dispatch + weekly (Mon 04:41 UTC) | Maestro shell smoke flow `.maestro/shell-smoke.yaml` (REAL since Story 2.4 — the 1.4 placeholder flow is deleted, see tripwire below) on Android emulator: cold open → bottom bar → ＋ → log flow → back → catalog⇄palate → ⚙ → settings → back; additive Story-2.3 step runs `scripts/e2e/run-store-native-arms.sh` (L3 store-native arms: SQLCipher-at-rest bytes, boot→kill→boot persistence, OTA-migration survival) and additive Story-2.4 step runs `scripts/e2e/run-shell-cold-start-arms.sh` (L3 shell cold-start arms: C1 shell-smoke flow + FR-1 cold-open, C2 airplane-mode 4-route walk, C3 scheme deep-link P2), both at the same dispatch + weekly cadence, never PR-gated — precondition-gated per the E2E-economics DR (host-emulator-primary; continue-on-error until the CI runtime materializes in loop step 6a, never silently skipped) |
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
| ~~reactivecircus/android-emulator-runner~~ | removed 2026-08-13 — replaced by native emulator management in `scripts/e2e/run-android-smoke.sh` (action killed the emulator before post-failure diagnostics, ran each script line as a separate `sh -c`, and its post-boot setup wedged with `Broken pipe (32)` on KVM-less hosts; evidence: runs 31667449446–31731103004) | | |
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
    Fulcio; no stored keys, no long-lived tokens). Provenance is a cosign
    `sign-blob` bundle; no `gh`/artifact attestation step exists in v1, so
    `attestations: write` is deliberately NOT granted (least privilege —
    asserted by the release-gate test). If a real attestation step lands, the
    permission is re-declared with it. Inputs to `run:` steps arrive via `env:`
    only (no raw `${{ inputs.* }}` shell interpolation — injection hardening).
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

> **Canon note (Story 1.5, 2026-08-14):** the segment below is the 1.4-era record.
  The **canonical, audited plan-tier table** (10 Free-gated controls + LICENSE row,
  each with physically-verified compensating control; Free-available controls with
  evidence) now lives in `_bmad-output/infra-artifacts/validation-report-story-1-5.md`
  §Plan-tier audit, with the gate record in `docs/repo-setup.md` §5. Keep this file's
  table consistent on future edits.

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

**API-verified 2026-08-15 (Epic-1 retro action #5; temp read-only PAT, since
deleted):** branch protection **confirmed absent** (endpoint 403s
"Upgrade to GitHub Pro…" — feature nonexistent on Free private);
`security_and_analysis: null` (secret scanning GHAS-gated as designed);
`visibility: private` confirmed. **Dependabot toggles enabled 2026-08-15
~14:21Z by founder-delegated one-time scoped PAT (Administration: write,
7-day expiry, destroyed in-container + deleted at GitHub):** `PUT
vulnerability-alerts` → 204 (alerts ON) and `PUT automated-security-fixes` →
204 (security updates ON); version updates follow the committed
`.github/dependabot.yml` — no separate toggle. The "agents never mutate repo
settings" rule stands; this mutation was the sanctioned escalation path —
explicit founder delegation via a narrowly-scoped, self-expiring token.
Full record: `_bmad-output/infra-artifacts/founder-checklist-story-1-5-ui-verification.md`.

## Known-evasion surface of static gates (recorded limitation — review findings BH-5/EC-6/EC-7)

Static, name-shaped detectors cannot see indirect network usage by design:
`const f = fetch; f(...)`, `globalThis.fetch(...)`, `Reflect.construct(WebSocket, ...)`, bare `XMLHttpRequest()` without `new`, and import specifiers composed via template interpolation are NOT caught (same class as the import-boundaries tokenizer limitation in docs/monorepo.md). Computationally-composed strings are unprovable statically — that class is owned by the constitution's dependency policy plus the manual-loop PR review, not by these gates. JSX display text containing a literal banned token would false-flag; the constitution's externalized-strings rule keeps real copy out of inline JSX, and a genuine hit is resolved by extraction. These limitations are recorded in `scripts/gates/lib/check-network-ban.mjs` header and owned as constitution-level decisions if ever changed.

## Maestro tripwire (contract)

- The flow is REAL from day one and real against the LIVE shell since Story
  2.4: `.maestro/shell-smoke.yaml` (TD-5 pinned name) cold-opens the app
  (package `com.forgetfuldrinker`, EAS development build — never Expo Go since
  Story 2.3 wired SQLCipher, which Expo Go cannot run) and walks the shell:
  bottom bar labels → ＋ → log flow → back → catalog⇄palate → ⚙ → settings →
  back. Story 2.4 DELETED `.maestro/placeholder-smoke.yaml` (deletion, not an
  in-place swap — the gate excludes the placeholder name from its real-flow
  count, so a swap would trip the tripwire it replaces). Single-source
  contract: every asserted string in the flow resolves to a key of
  `apps/mobile/src/strings/en.ts` (NFR-6); the CI single-source extractor
  (scripts/tests/test-ci-structure.sh, reworked per-string in Story 2.4) runs
  against the real flow — legal-pair planted fixture
  (`scripts/tests/fixtures/maestro-flow-drift/` + `-legal/` + `-trunc/`)
  proves the check passes matching pairs, bites naming full on drift, and
  cannot false-red on long modules.
- **Tripwire**: `scripts/gates/check-maestro-tripwire.sh` (PR-gated in ci.yml).
  Era rule: while `apps/mobile/app/` carries only the placeholder-era layout
  (no real routes), the placeholder flow is the expected flow; once the shell
  has real routes, `.maestro/` must carry at least one real (non-placeholder)
  flow — a placeholder that no-ops green forever is forbidden (epics.md Story
  1.4). **Refined era rule (Story 2.4 ATDD)**: a route DIRECTORY under
  `apps/mobile/app/` counts as a real route only if it holds ≥1 NON-TEST
  file, and the top-level file scan skips `*.test.*` — the co-located
  render-test scaffolds (`*.render.test.tsx`) are not routes; production
  route files can never be named `*.test.*` under the repo's lane-discovery
  conventions, so the catch cannot be evaded.
- Story 2.6 retires the tripwire as the E2E harness lands. It is the named
  tripwire consumer from 1.4 through 2.6.
- `mobile-e2e.yml` runs dispatch + weekly (not PR-gated): emulator + native
  build cost is disproportionate — recorded decision (test design §Not in
  Scope). The PR-gated honesty control is this static tripwire until 2.6.

### Mandatory post-merge verification items (AA-2 — close conditions of Story 1.4)

1. **release.yml dry-run dispatch** — after the story PR merges (dispatch is
   only possible from the default branch): Actions → Release → Run workflow
   with the default confirmation. Assert: build proof green, SBOM +
   provenance bundle artifacts uploaded, every publish-shaped step skipped
   (gate blocked). Then a second dispatch typing `RELEASE` (exact): publish-
   shaped steps unblock (in v1 they print the defer record — still no real
   publish). Record both run URLs in the story file.
2. **First mobile-e2e dispatch** — Actions → Mobile E2E → Run workflow;
   Maestro placeholder smoke on emulator. Record the run URL and any runner-
   image adjustments needed (api-level/profile) in the story file.

## EAS channels + runtime-version compatibility

- `apps/mobile/eas.json`: build profiles `development` (dev client, internal),
  `preview` (internal), `production`, each with its `channel` — EAS Update
  channel routing from day one.
- Runtime version: `app.json` carries `runtimeVersion: { "policy": "appVersion" }`
  — the runtime version derives from the app version, so OTA update
  compatibility maps 1:1 to released app versions and native bumps always
  change the runtime version (OTA-safe per the spine's OTA-safe migration
  rules; SQLCipher native dependency landed in Story 2.3).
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

## Actions-minutes governance & E2E economics (ratified 2026-08-15 — Epic-1 retro action #7)

Canonical: `docs/decisions/dr-2026-08-14-actions-minutes-e2e-economics-DRAFT.md`
(founder-ratified). Decision input for Story 2.6 (E2E harness; tripwire retirement).

**Zero-step failure signature** (Actions-minutes/billing exhaustion — diagnose in
minutes, not days): (1) EVERY new job fails in 3–12 s with ZERO executed steps
(empty `steps[]`) and no log blob (`BlobNotFound`); (2) workflow-content-independent
— reruns of previously healthy runs fail identically, while positive controls
already running execute fully; (3) the billing API 403s on the repo-scoped PAT —
cause is confirmed founder-side at Settings → Billing; (4) `githubstatus.com`
all-operational does NOT rule it out (failure is account-bounded). Response rule:
on this signature, STOP dispatching (each attempt burns remaining minutes), check
the billing dashboard, escalate to Stirling per loop §2.

**Governance rulings:**

1. **Dispatch-budget discipline** — emulator/native-build CI dispatches are
   metered; each story kickoff records a dispatch budget; live-probe replays are
   batch-planned against remaining minutes; no blind `gh run rerun` storms. Quota
   posture is a first-class verified-environment-fact (loop kickoff section).
2. **Host-emulator-primary evidence path** — E2E evidence is produced primarily on
   Stirling's host emulator from the devcontainer (prebuild → `assembleDebug`
   6m31s vs ~30 min on the KVM-less GH runner; Maestro via the `ADB_SERVER_SOCKET`
   bridge + 127.0.0.1:5037 forwarder). Zero Actions minutes per iteration.
   (Standing form of the 2026-08-14 founder-accepted deviation.)
3. **CI emulator at controlled cadence** — `mobile-e2e.yml` stays
   `workflow_dispatch` + weekly (Mon 04:41 UTC), never PR-gated; the PR-gated
   honesty control remains the static tripwire until Story 2.6 retires it.
4. **Known-defects register for 2.6** — debug variants carry no JS bundle (Maestro
   flows must run against a release build or live Metro); exact-match asserts
   break on interpolated copy (use regex forms in `.maestro` flows).

## Performance budgets (Story 2.6, D-26-1)

Budget statement: cold start to interactive < 2 s on mid-range Android (NFR-11 /
spine AD-14) — the PR-gated STATIC gate enforces **2000 ms with STRICT less-than**
semantics: a committed machine-produced measurement of exactly 2000 ms REDs, and any
record ≥ 2000 ms fails the build naming target + measured-ms + budget-ms. The live
re-measurement rides `mobile-e2e.yml`'s existing dispatch + weekly cadence ANNOTATING
drift — never PR-gated (E2E-economics DR ruling 3).

| Target | Budget | Baseline row (`docs/performance-baseline.json`) | Committed records |
|---|---|---|---|
| `cold_start_to_interactive` | 2000 ms strict less-than | **AWAITING FIRST MACHINE-PRODUCED RECORD** — no device-side green capture exists in the retained lineage (R-001 host-emulator capture OPEN since the 2.4 merge; C-2 NAMED CONCERNS at the 2.5 close); the row lands WITH the first committed record from registered probe #1 / the close-chain host-emulator run of `scripts/e2e/run-shell-cold-start-arms.sh` | `docs/cold-start-measurements.json` — created in the SAME change as the baseline row (see re-record procedure) |

Gate: `scripts/gates/check-cold-start-budget.{sh,mjs}` (auto-picked by
`scripts/check-all.sh`; named EXPLICITLY in ci.yml's gates job). Counters are
vacuity-visible; an empty/missing baseline or a committed record without its baseline
row is a NAMED vacuity red — never green (no-false-green #2). `--selftest` carries the
planted-drift anti-rot pair.

Measurement source: the C1 arm's extended timing counter
`COLD_START_TO_INTERACTIVE_MS=<ms>` in `scripts/e2e/run-shell-cold-start-arms.sh` —
machine-produced wall time over the flow run (process timestamps; never console-text
guessed, never estimated). Re-record procedure (the gate's update contract): any story
that changes cold-start behavior commits the new machine-produced measurement record
AND re-records the baseline row IN THE SAME CHANGE — a sub-budget pair passes, an over-
budget record REDs loudly.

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
  `auditConfig.ignoreGhsas` carry the image-size acceptance; the four
  overridable advisories are pinned to patched releases in
  `pnpm-workspace.yaml` `overrides:`. Expiry semantics (EC-15): the OSV half
  auto-expires 2026-09-12 (`ignoreUntil`); the audit half has no expiry field
  — manual removal dated 2026-09-12 (`REMOVE 2026-09-12` marker, asserted by
  `test-ci-structure.sh`) and re-validation at S5 for both.
  **Re-validated 2026-08-15**: Dependabot's first scan after enablement (2
  high) is exactly this image-size pair — no third-party finding exists.
  Still unfixable upstream: 1.2.1 is the latest 1.x release and OSV lists
  2.0.2 as last-affected, so NO version to bump to exists today; Dependabot
  cannot auto-PR a nonexistent patch. Acceptance stands unchanged.
