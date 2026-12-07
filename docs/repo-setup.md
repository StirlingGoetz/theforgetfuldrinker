# Repository Setup — theforgetfuldrinker

*Authored 2026-08-10 by Story 1.1 (Repository Initialization & Secret/PII Hygiene Gates). Story 1.3 (devcontainer) makes the durable parts of this configuration rebuild-safe; this document is its input.*

## 1. Git authentication — Windows GCM bridge (Story 1.1 AC1, recorded verbatim)

> **SUPERSEDED 2026-08-11 (Story 1.3, loop manual §4.4a):** the VS Code/GCM bridge no
> longer serves this project's write path — it is a URL-keyed lookup into a single
> host credential namespace shared by every devcontainer riding the bridge, which
> foils repo-specific token isolation. This project's git HTTPS auth now uses the
> per-project named volume `fd-github-creds` → `/home/node/.credentials/` with a
> file-store credential helper and a repo-scoped fine-grained PAT; `gh` uses
> `GH_CONFIG_DIR` on the same volume; the bridge helper is removed in-container at
> post-create; host-side counterparts are cleared from Windows Credential Manager.
> See `docs/devcontainer.md` §2 (per-tool secret storage) and §6 (removed legacy
> wiring). The record below is retained verbatim as the retired mechanism.

**Goal:** `git` inside the devcontainer authenticates to GitHub through the Windows 11 host's Git Credential Manager (GCM). No token exists as a file or environment variable inside the container.

**Verified behavior (2026-08-10):** `git credential fill` for `https://github.com` returns the identity `StirlingGoetz` non-interactively; `git ls-remote https://github.com/StirlingGoetz/theforgetfuldrinker` authenticates with `GIT_TERMINAL_PROMPT=0`.

**Mechanism in effect (this WSL2 devcontainer):** the container has **no Windows filesystem interop** (`/mnt/c` absent), so the classic `credential.helper = /mnt/c/.../git-credential-manager.exe` path is unreachable. The operative bridge is the **VS Code remote-containers credential helper**, injected into the container's *global* git config by VS Code:

```
credential.helper = !f() { /home/node/.vscode-server/bin/<commit>/node /tmp/vscode-remote-containers-<id>.js git-credential-helper $*; }; f
```

Credential requests are proxied out of the container to the host VS Code server, which resolves them through the host's credential stack (GCM on the Windows 11 host). The token transits the helper channel **in memory only** — it is never written to a file, env var, or git config inside the container.

**Manual steps, verbatim (as performed 2026-08-10; input to Story 1.3's durable config):**

1. Prereq on the Windows 11 host: Git Credential Manager installed and already authenticated to GitHub (proven by another devcontainer).
2. Open the devcontainer through VS Code Dev Containers; the remote-containers extension injects the credential helper above into the container's global git config. (This step's durability across rebuilds is Story 1.3's job — the helper path embeds a session-id and is NOT stable.)
3. Verify the bridge: `printf 'protocol=https\nhost=github.com\n' | git credential fill` returns `username=StirlingGoetz` without any prompt.
4. Verify end-to-end: `GIT_TERMINAL_PROMPT=0 git ls-remote https://github.com/StirlingGoetz/theforgetfuldrinker` exits 0.
5. Gate: `scripts/tests/test-git-auth-bridge.sh` re-proves steps 3–4 plus "no token materialized in the container" on demand, and is wired into CI by Story 1.4.

**Fallback risk (recorded for 1.3):** outside a VS Code-attached session (e.g. plain `docker exec`), the injected helper may be absent. Story 1.3 must either pin a durable helper arrangement or document the VS Code-session requirement; it must never substitute an embedded credential (fail closed).

## 2. Commit identity (PII discipline)

- Repo-local `user.email = StirlingGoetz@users.noreply.github.com`, `user.name = StirlingGoetz` — set at repo init, overriding the global identity. No personal email may appear in commit metadata, configs, or CI logs; full history stays publishable (repo may go public one day).
- Repo-local `core.autocrlf = input` (LF in repo; overrides the container's global `core.autocrlf=true`).
- Repo-local `core.hooksPath = .githooks` (see §3).

## 3. Secret & PII prevention layers

| Layer | Where | State |
|---|---|---|
| `.gitignore` secret/PII patterns | repo | ✅ active (this story) |
| Commit gate: gitleaks (defaults) + project rules (`.gitleaks.toml`), repo-local via `core.hooksPath`; entrypoints `pre-commit`, `pre-merge-commit` (merges), `prepare-commit-msg` (cherry-picks); staged-content scan with named findings (`--verbose --redact`) + author/committer noreply metadata check + gate-config integrity sentinels | `.githooks/` | ✅ active (this story) |
| Full-history scan gate | `scripts/tests/test-history-hygiene.sh` | ✅ active; **CI wiring is Story 1.4** |
| GitHub secret scanning + push protection | GitHub | ⚠️ **GHAS-gated — deferred-with-trigger** (see §4) |
| GitHub-side scans for public repos | GitHub | deferred-with-trigger (activates if repo goes public) |

**Residual client-side gaps (documented, compensated):** a local author can always bypass hooks (`--no-verify`, hand-forged commits on other machines). Compensating controls: the CI full-history scan (wired by Story 1.4) + the batch-PR review gate (loop manual §3). The `core.hooksPath` bootstrap (below) is required once per clone until Story 1.3 automates it in the devcontainer.

**Fresh-clone bootstrap (until Story 1.3 automates it):** after cloning, run once:

```
git config core.hooksPath .githooks
```

(The hooks directory itself is tracked; only the pointer is repo-local config.)

**PII rule policy (`.gitleaks.toml`):** any email address in staged content is a finding — including fullwidth-@ (U+FF20), one-dot-leader (U+2024) separators, and non-ASCII homoglyph domains — except (a) `*@users.noreply.github.com` identities, (b) RFC 2606 documentation domains (`example.com/org/net`). Allowlist regexes are end-anchored (a noreply-*lookalike* suffix domain is a finding) and all allowlist paths are root-anchored (a nested lookalike directory inherits no exemption). Exempted paths are limited to: root lockfiles (generated; embed third-party maintainer emails; PII rule only), the exact enumerated planted-fixture and test-script paths under `scripts/tests/` (each bound individually in `.gitleaks.toml`; the former broad `scripts/tests/` directory exemption is intentionally gone, so any new file in that tree is scanned normally), and `_bmad/_config/files-manifest.csv` (hash-manifest false positives). CONTACT-1 admits exactly five root paths — the independent fixture, Settings, `apps/mobile/src/strings/en.ts`, `docs/privacy-policy.md` and the prepared `website/privacy/index.html` — and requires both the exact path and the exact literal. Hand-edited lockfile smuggling is caught by PR review (manual loop batch gate). Standalone AWS access key IDs are blocked by a dedicated rule (not only key+secret pairs).

## 4. GHAS-gating classification (Story 1.1 AC7; verified 2026-08-04, re-stated 2026-08-10)

On a **GitHub Free private repository**, GitHub secret scanning and push protection are not available — they are **GHAS-gated** (require GitHub Advanced Security on private repos, or a public repo).

**Classification: DEFERRED-WITH-TRIGGER.**

- **Trigger:** the repository becoming public (or the plan tier gaining GHAS). On that event, enable secret scanning + push protection in repo settings immediately.
- **Compensating enforcement meanwhile:** the gitleaks pre-commit gate (staged scanning, this repo) + the publishable-history CI scan (Story 1.4: `scripts/gates/check-no-secrets.sh` CI-mode arm in `ci.yml`, plus the weekly arm in `scheduled-security.yml`; HEAD, local branches, tags, and remote-tracking refs, excluding tool-owned snapshot refs) + this `.gitignore`'s secret patterns + noreply commit identity. These layers carry the enforcement the GitHub-side features would provide.
- Other Free-tier gaps and their compensating controls (branch protection, required checks, CODEOWNERS — agent PR evaluation gate, `gh`-gated merge, human-controlled `main`) are recorded in the architecture spine (Repo security / GitHub remote rows); Story 1.5's Alex validation gate re-verifies this table. **Story 1.4 delivered the CI security posture** — full pipeline record (workflow inventory, SHA pins, permissions model, deferred-with-trigger inventory incl. GHAS gate-off activation, Dependabot state) lives in `docs/ci-cd.md`.

## 5. DevOps gate record (Story 1.5 AC4)

**DevOps gate: PASSED — 2026-08-14.** Alex's full infrastructure validation (the community
module's 16-section checklist applied to git/GitHub config, hooks, `.gitignore`, CI security
posture, secret/PII hygiene, vulnerability scanning, supply-chain hardening, devcontainer secret
management, GCM bridge posture, module pin/vendoring) completed with **zero open findings**.
Final report: `_bmad-output/infra-artifacts/validation-report-story-1-5.md` — evidence-forcing is
mechanical (every COMPLIANT row carries inline evidence; `scripts/tests/test-validation-report.sh`
asserts it), and the plan-tier audit records every Free-gated control as deferred-with-trigger
with its named compensating control (extends §4). Naming honesty (from the story AC): structured
self-review against an external checklist — **not an independent audit**. Recorded here and in
`sprint-status.yaml`; Epic 2+ implementation is unblocked **upon this story's loop-§3 close
(steps 8–10)**, which is Epic 1's closing condition.

Canonical-record note: **this section is the canonical gate record.** The `sprint-status.yaml`
gate note is a comment block; a future `bmad-sprint-planning` regeneration may drop it (that
workflow preserves statuses + `action_items` only) — if it disappears, re-add the pointer during
the next sprint plan; the record here stands regardless.

The founder chose default copyright for the original application code on 2026-11-26. The same choice applies if the source later becomes public. No open-source license is granted for that code. The licenses covering bundled and historical third-party materials are listed in [Third-party notices](../THIRD_PARTY_NOTICES.md). Repository visibility requires a separate owner decision.

Scheduled hygiene note: the 2026-08-07-publish exclusion batch in `pnpm-workspace.yaml` must be
pruned after 2026-08-14T20:56Z (all publish+7d complete by then; `test-supply-chain-ratchet.sh`
deliberately reds from 2026-08-14T23:59Z as the reminder — expiry-by-red, same mechanism as the
dated image-size allowlist).

Verification hooks (re-runnable): `test-validation-report.sh` (report shape + evidence-forcing),
`test-plan-tier-audit.sh` (deferred catalog + physically-present compensating controls),
`test-devops-gate.sh` (triple-record consistency), `test-supply-chain-ratchet.sh`
(cooling-period/exclusion state).

## 6. Provenance

- Remote: `https://github.com/StirlingGoetz/theforgetfuldrinker.git` (private, GitHub Free) — created 2026-08-10 via GitHub API using the bridge credential held in memory only.
- Gate tests: `scripts/tests/` (ATDD scaffolds from Story 1.1; CI wiring is Story 1.4).
- Validation: **completed at Story 1.5 (§5 above)** — the full 16-section validation report lives at `_bmad-output/infra-artifacts/validation-report-story-1-5.md`; every finding remediated before Epic 1 closed.
