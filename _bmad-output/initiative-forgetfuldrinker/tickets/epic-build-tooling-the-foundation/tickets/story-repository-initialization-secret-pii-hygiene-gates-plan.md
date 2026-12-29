---
ticket: 1
type: chore
status: done
v6_baseline_commit: NO_VCS
---

# Story 1.1: Repository Initialization & Secret/PII Hygiene Gates

Original build status: done

## Story

As a project founder,
I want the Git repository initialized locally with a private GitHub remote, `noreply` commit identity, Windows GCM-bridge git authentication, and enforced secret/PII commit gates,
so that the full history stays publishable from commit zero and no secret or personal data can ever reach the remote.

## Acceptance Criteria

1. **Given** this devcontainer does not yet have git credential bridging configured, and the Windows 11 host already runs Git Credential Manager (proven by another devcontainer)
   **When** git's `credential.helper` is pointed at the host's Windows GCM binary via the documented WSL interop path
   **Then** `git ls-remote https://github.com/StirlingGoetz/theforgetfuldrinker` authenticates without prompting and without any token existing as a file or environment variable inside the container
   **And** the manual setup steps are recorded verbatim as input to Story 1.3 (which makes the bridge durable across rebuilds)

2. **Given** an empty project directory in this devcontainer and the GCM bridge working
   **When** the repository is initialized
   **Then** a git repository exists with an initial commit, `user.email` set to the GitHub `noreply` address (local repo config), and a `.gitignore` covering RN/Expo/pnpm/Node **plus** secret patterns (`*.pem`, `*.key`, `.env*`, `*credentials*`, `*.keystore`) and PII patterns
   **And** the private remote `https://github.com/StirlingGoetz/theforgetfuldrinker` is wired and the initial push succeeds through the GCM bridge

3. **Given** the pre-commit secret+PII scanning hook (gitleaks with PII rules, repo-local via `core.hooksPath` so it applies to every clone and the devcontainer) is installed
   **When** a commit is attempted containing a planted test secret (gitleaks test fixture pattern)
   **Then** the commit is rejected with a plain-language message naming the finding
   **And** no commit object is created

4. **Given** the same hook is installed
   **When** a commit is attempted containing a planted personal email address (non-`noreply`) in any tracked file
   **Then** the commit is rejected with a plain-language message naming the finding
   **And** no commit object is created

5. **Given** the hook is installed
   **When** a commit is attempted containing only clean files
   **Then** the commit succeeds normally

6. **Given** any number of commits have been made after initialization
   **When** the commit metadata and full history are scanned (CI-equivalent gitleaks run + author-email check)
   **Then** no personal email appears in any commit's author/committer fields
   **And** no secret or PII finding exists anywhere in history

7. **Given** the GitHub Free private-repo tier
   **When** the repo's security configuration is inspected
   **Then** GitHub secret scanning + push protection are recorded in the repo docs as GHAS-gated — deferred-with-trigger (activate on repo going public) — with the gitleaks pre-commit + CI layers named as the compensating enforcement meanwhile

## Tasks / Subtasks

- [x] Task 1: Establish git credential bridge (AC: 1)
  - [x] Verify effective bridge in this container: VS Code remote-containers credential helper proxies to host GCM; `git credential fill` for `github.com` returns identity `StirlingGoetz` without prompting, and the token exists only in memory (never as file/env var in the container)
  - [x] Record the manual setup steps verbatim in `docs/repo-setup.md` as input to Story 1.3 (durable bridge config)
- [x] Task 2: Initialize repository and wire remote (AC: 2)
  - [x] `git init` at `/workspace` on default branch `main`; repo-local `user.email` = `StirlingGoetz@users.noreply.github.com`, `user.name` = `StirlingGoetz`
  - [x] Author `.gitignore`: RN/Expo/pnpm/Node base + secret patterns (`*.pem`, `*.key`, `.env*`, `*credentials*`, `*.keystore`) + PII patterns
  - [x] Create the private remote repo `github.com/StirlingGoetz/theforgetfuldrinker` via the bridged credential (repo did not exist at story authoring — verified 404; created 2026-08-10 via `POST /user/repos`, HTTP 201)
  - [x] Initial commit + initial push through the bridge *(SHAs invalidated by the review-remediation history purge; see Change Log — current root commit is `30c9d02`)*
- [x] Task 3: Install repo-local pre-commit secret+PII hook (AC: 3, 4, 5)
  - [x] `.githooks/pre-commit` invoking gitleaks with a repo-local config that adds PII rules (personal-email detection that exempts the GitHub `noreply` address)
  - [x] `core.hooksPath` = `.githooks` set in repo-local config and made self-applying for clones (documented bootstrap step in `docs/repo-setup.md` §3)
  - [x] Plain-language rejection messages naming the finding
- [x] Task 4: Prove gates against planted violations (AC: 3, 4, 5)
  - [x] Planted-secret commit rejected, no commit object created (`test-precommit-secret-gate.sh`)
  - [x] Planted-PII (personal email) commit rejected, no commit object created (`test-precommit-pii-gate.sh`; plain, plus-aliased, and personal-domain variants)
  - [x] Clean commit succeeds (`test-precommit-clean-pass.sh`, incl. noreply positive control)
- [x] Task 5: History hygiene verification + docs (AC: 6, 7)
  - [x] CI-equivalent full-history gitleaks scan + author/committer email check: zero findings, noreply-only (`test-history-hygiene.sh`)
  - [x] `docs/repo-setup.md` records GHAS-gating classification (secret scanning + push protection deferred-with-trigger on private repo; gitleaks pre-commit + CI scan as compensating layers)

## Dev Notes

### Environment facts (verified 2026-08-10, this devcontainer)

- Platform: WSL2 devcontainer, Debian 12 (bookworm), kernel `6.18.33.2-microsoft-standard-WSL2`. **No Windows filesystem interop inside the container** (`/mnt/c` absent, no `binfmt_misc/WSLInterop`, no drvfs/9p mounts). The classic `/mnt/c/.../git-credential-manager.exe` path is unreachable from here.
- **Effective GCM bridge:** git `credential.helper` (global, injected by VS Code) is the remote-containers helper (`/home/node/.vscode-server/bin/*/node /tmp/vscode-remote-containers-*.js git-credential-helper`), which proxies credential requests to the host where GCM runs. Verified: `git credential fill` for `https://github.com` returns `username=StirlingGoetz` + token, non-interactively; `GET https://api.github.com/user` with that token → 200. The token lives only in the helper channel — no file, no env var in the container.
- Toolchain present: git 2.39.5 · gitleaks 8.30.1 · gh 2.96.0 (unauthenticated; `GH_CONFIG_DIR=/home/node/.config/gh` is empty — `gh` auth is NOT in scope for this story; `GH_TOKEN` env injection is a Story 1.3 concern).
- Global git identity is a personal (non-noreply) email address — visible in `git config --global user.email`; the literal value is deliberately not reproduced in tracked content (PII discipline). MUST be overridden repo-locally with the `noreply` address before the first commit. Global `core.autocrlf=true` is set; set repo-local `core.autocrlf=input` (RN/Expo convention, LF in repo).
- Target remote `https://github.com/StirlingGoetz/theforgetfuldrinker` **404s for the authenticated user — the repo does not exist yet.** Create it (private) via `POST https://api.github.com/user/repos` using the bridged credential held only in memory; never write the token to disk, env, or git config. Do not use `gh auth` (out of scope).
- `/workspace` is **not yet a git repo**. It already contains: BMAD planning/implementation artifacts (`_bmad/`, `_bmad-output/`), design artifacts (`design-artifacts/`, `docs/`, `deliverables/`, `_deck_build/`), tooling dirs (`.agents/`, `.kilo/`, `.devcontainer/`, `.vscode/`, `.pnpm-store/`, `node_modules/`), and a root `package.json` + `pnpm-lock.yaml` from the BMAD tooling install. The initial commit covers the existing workspace content (planning artifacts are project history and must stay publishable); `node_modules/`, `.pnpm-store/` and ephemeral/runtime paths are gitignored. **Worktree note:** the `agent/<task-id>` worktree discipline starts with Story 1.2 — S1 creates the repo, so it executes in the main (human-controlled) workspace; this chicken-and-egg exception is inherent to repo init.

### Architecture compliance

- Spine row — **Repo security** (Consistency Conventions): no secret and no PII ever enters git history — `.gitignore` patterns, pre-commit + CI scanning, GitHub secret scanning + push protection (GHAS-gated on private repos — deferred-until-public, gitleaks layers compensate), OIDC-only credentials, `noreply` commit identity; git auth via Windows GCM bridge — no git credential stored in the devcontainer (2026-08-04). [Source: ARCHITECTURE-SPINE.md#Consistency Conventions]
- Spine row — **GitHub remote** (Stack): private repo `github.com/StirlingGoetz/theforgetfuldrinker`, GitHub Free account; human-controlled `main`; layered secret+PII prevention so full history stays publishable. [Source: ARCHITECTURE-SPINE.md#Stack]
- Spine — **Structural Seed**: repo init (git init, RN/Expo/pnpm `.gitignore`, initial commit, GitHub remote) is the Epic-1 repo-init work item. [Source: ARCHITECTURE-SPINE.md#Structural Seed]
- Loop manual §4 (secrets & PII rules) binds: never in repo, never in image, host-injected at runtime only, documented per tool, PII discipline (noreply), rebuild verification. [Source: implementation-loop-manual.md#§4]
- PRD addendum §A security posture: pre-commit gitleaks-style hook with PII rules; git author identity = GitHub `noreply`; GHAS features deferred-with-trigger (verified 2026-08-04). [Source: prds/prd-forgetfuldrinker-2026-08-02/addendum.md#A]

### Technical requirements

- **gitleaks hook design:** repo-local `.githooks/pre-commit` runs `gitleaks protect --staged --config .gitleaks.toml --verbose` (v8 syntax). `.gitleaks.toml` extends the default rule set and adds a PII rule: match email addresses in staged content EXCEPT `*@users.noreply.github.com` (use an allowlist regex on the rule). Rejection output must name the rule/finding in plain language (gitleaks `--verbose` output + hook wrapper message).
- **`core.hooksPath` = `.githooks`** set repo-locally (`git config core.hooksPath .githooks`) — this config is local-only, so document the one-line bootstrap (`git config core.hooksPath .githooks`) in `docs/repo-setup.md` for fresh clones; Story 1.3 bakes it into the devcontainer.
- **`.gitignore` layers:** Node (`node_modules/`, `*.log`), pnpm (`.pnpm-store/`, store paths), RN/Expo (`.expo/`, `dist/`, `web-build/`, `*.jks`, `*.p8`, `*.p12`, `*.mobileprovision`, `*.orig.*`, `.metro-health-check*`), macOS/Linux noise (`.DS_Store`, `Thumbs.db`), PLUS secret patterns (`*.pem`, `*.key`, `.env`, `.env.*`, `*credentials*`, `*.keystore`, `*.p12`, `id_rsa*`, `*.kubeconfig`) and PII patterns (e.g., `*personal*` note files are NOT a pattern — PII enforcement is the hook's job; `.gitignore` covers credential-material files). Do not gitignore `_bmad/`, `_bmad-output/`, or `design-artifacts/` — they are project history.
- **Pre-initial-commit sweep:** before the initial commit, scan existing tracked-to-be content with the same gitleaks config + PII rule. Any pre-existing personal email in workspace docs must be remediated or allowlisted with documented justification BEFORE commit zero (history stays publishable from commit zero).
- **Repo creation payload:** `{"name":"theforgetfuldrinker","private":true}` via `POST /user/repos`; then `git remote add origin https://github.com/StirlingGoetz/theforgetfuldrinker.git`; initial push `git push -u origin main`. Token use is in-memory only (extract → use → unset within a single shell invocation; never persisted).
- **History scan (AC6):** `gitleaks git --config .gitleaks.toml .` (full history, CI-equivalent) + `git log --format='%ae%n%ce' | sort -u` must show only the noreply address.
- **PII edge cases for the hook rule (ATDD fixtures):** block personal-domain addresses (Gmail/Outlook-style) in any staged file; allow the GitHub noreply identity and RFC 2606 documentation domains; allow the string `noreply` in docs; do not false-positive on common placeholders used in docs if any (document any allowlist entries). Literal fixture addresses live only in `scripts/tests/` (path-excluded from the PII rule as planted-fixture territory).

### Testing standards (E1 no-skip ATDD rule — red phase BEFORE implementation)

- Story-scoped test design and red-phase ATDD scaffolds precede any implementation (loop manual §3 steps 3–4; party-review condition 2026-08-03).
- Observable behaviors under test: (a) hook rejects planted secret commit with named finding and creates no commit object; (b) hook rejects planted personal-email commit with named finding and creates no commit object; (c) clean commit succeeds; (d) full-history scan finds zero secrets/PII and noreply-only author emails; (e) `git ls-remote` authenticates without prompting via the bridge.
- Test harness: plain bash assertion scripts (no app code exists; jest-expo/RNTL land in Epic 2). Scripts live in `scripts/tests/` (repo-tracked, runnable by Story 1.4 CI). Each script exits non-zero with a named failure on violation.

### Project Structure Notes

- New paths this story creates: `.git/`, `.gitignore`, `.githooks/pre-commit`, `.gitleaks.toml`, `docs/repo-setup.md`, `scripts/tests/test-precommit-secret-gate.sh`, `scripts/tests/test-precommit-pii-gate.sh`, `scripts/tests/test-history-hygiene.sh`, `scripts/tests/test-git-auth-bridge.sh`.
- No monorepo skeleton yet (Story 1.2) — root `package.json` from the BMAD tooling install stays untouched; do not add dependencies.
- Existing `.devcontainer/` (July vintage) is superseded by Story 1.3; do not modify it in this story.

### References

- [Source: _bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md#Story 1.1]
- [Source: _bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md#Consistency Conventions, #Stack, #Structural Seed]
- [Source: _bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/addendum.md#A]
- [Source: _bmad-output/planning-artifacts/implementation-loop-manual.md#§3, #§4, #§5-S1]
- [Source: _bmad-output/project-context.md (47 binding rules — constitution, locked vocabulary, canonical sources)]

## Dev Agent Record

### Agent Model Used

synthetic/hf:moonshotai/Kimi-K3

### Debug Log References

- ATDD red-phase run (pre-implementation): all 6 scaffolds FAIL (`_bmad-output/test-artifacts/atdd-checklist-1-1-repository-initialization-secret-pii-hygiene-gates.md`)
- Green-phase run (post-implementation): all 6 gates PASS, ALL_EXIT=0
- Commit-zero gate activation: hook blocked the initial commit with 132 findings (187 files) — triaged to 5 root causes, all remediated before commit zero (see Completion Notes)

### Completion Notes List

- **Bridge reality vs story premise:** this container lacks Windows filesystem interop; the operative GCM bridge is the VS Code remote-containers credential helper (proxies to host GCM). Verified non-interactive auth as `StirlingGoetz`; push of `main` succeeded with `GIT_TERMINAL_PROMPT=0`. No token persisted as file/env var (asserted by `test-git-auth-bridge.sh`). Session-ephemeral helper path risk recorded in `docs/repo-setup.md` §1 as a Story 1.3 input.
- **Remote creation:** repo did not exist (verified 404 for the authenticated user); created private via GitHub API 201 with the bridge credential held in memory only (single shell invocation, `unset` at end; nothing written to disk/env/config).
- **Commit-zero gate activation (R-001 realized and mitigated):** the hook blocked the first `git commit` attempt with 132 findings. Triage, all remediated before commit zero:
  1. `.agents/skills/bmad-*` (x132→ vendored installer-managed toolchain doc fixtures) — resolved by gitignoring `.agents/` entirely (reproducible via BMAD/devcontainer install, Story 1.3); documented in `.gitignore`.
  2. `scripts/tests/` secret fixture trips gitleaks *default* `generic-api-key` rule (rule-level PII paths don't cover default rules) — resolved with global `[allowlist]` path for planted-fixture territory.
  3. `_bmad/_config/files-manifest.csv` SHA-256 hashes false-positive `generic-api-key` — global `[allowlist]` path (installer-generated manifest).
  4. `_bmad/wds/` vendored upstream content contains third-party example emails (a Swedish-business contact example in the SEO guide; a well-known tooling noreply address in a Co-Authored-By teaching example) — PII-rule path exclusion, documented.
  5. Story file dev note contained literal example gmail/outlook addresses — rewritten to abstract description (fixtures live only under `scripts/tests/`).
  Post-remediation staged scan: clean; hook re-verified green on all three gate tests with the final config.
- **Test-design correction during ATDD:** the canonical AWS docs example key is allowlisted in gitleaks' default config — the planted-secret fixture uses a non-allowlisted AKIA-pattern key (verified against gitleaks 8.30.1 detection; literal keys live only under `scripts/tests/`).
- **PII discipline:** a personal (non-noreply) email exists in the container's global git config; it was overridden repo-locally. The address is deliberately never reproduced in current tracked content — **but see the review section: it briefly entered history via a bad fixture choice and was purged by full history rewrite + force push (finding F1).**
- **Worktree note honored:** S1 executed in the main workspace (repo-init chicken-and-egg); `agent/<task-id>` worktree discipline starts with Story 1.2.

### File List

**Created:**
- `.gitignore`
- `.gitleaks.toml`
- `.githooks/secret-pii-gate.sh` (executable — shared gate: staged-content scan, metadata identity check, config-integrity sentinels)
- `.githooks/pre-commit` / `.githooks/pre-merge-commit` / `.githooks/prepare-commit-msg` (executable entrypoints)
- `docs/repo-setup.md`
- `scripts/tests/test-precommit-secret-gate.sh`
- `scripts/tests/test-precommit-pii-gate.sh`
- `scripts/tests/test-precommit-clean-pass.sh`
- `scripts/tests/test-merge-cherrypick-gates.sh`
- `scripts/tests/test-repo-config.sh`
- `scripts/tests/test-git-auth-bridge.sh`
- `scripts/tests/test-history-hygiene.sh`
- `scripts/tests/test-hook-runtime.sh`
- `scripts/tests/test-gate-idempotence.sh`
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-build-tooling-the-foundation/tickets/story-repository-initialization-secret-pii-hygiene-gates-plan.md` (this file)
- `_bmad-output/test-artifacts/test-design/test-design-story-1-1.md`
- `_bmad-output/test-artifacts/test-reviews/test-review-story-1-1.md`
- `_bmad-output/test-artifacts/atdd-checklist-1-1-repository-initialization-secret-pii-hygiene-gates.md`

**Modified:**
- `_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml` (epic-1 → in-progress; 1-1 through ready-for-dev → in-progress → review)

**Git operations:**
- `git init -b main` at `/workspace`; repo-local config (noreply identity, `core.hooksPath=.githooks`, `core.autocrlf=input`)
- Private remote created 2026-08-10 (GitHub API, bridge credential in-memory only)
- `.agents/` unstaged and gitignored (vendored toolchain, reproducible)
- 2026-08-10: **full history rewrite + force push** to purge a personal email from a fixture (review finding F1); all commit SHAs changed (root `30c9d02`, HEAD `3925628` as of remediation)

## Senior Developer Review (AI)

**Review date:** 2026-08-10 · **Outcome:** Changes Requested → **all action items resolved** (zero-tolerance rule: every finding fixed regardless of severity)

Three independent fresh-context review layers ran in parallel: Blind Hunter (adversarial general), Edge Case Hunter (boundary walk), Acceptance Auditor (AC compliance vs this file + loop manual §3/§4/§5-S1).

**Findings (15 consolidated): 2 Critical/High-urgency, 6 High/Med, 7 Low — all fixed; full evidence trail in the remediation commit message.**

### Action Items

- [x] **F1 (Critical)** — founder's real personal email reached history + remote via a bad fixture choice (real address used in the PII test). Fixed: all fixtures now RFC 6761 `.invalid` (fictional by construction); **full history rewritten, reflog expired, gc pruned, force-pushed; zero occurrences verified across all commits/blob content.** (Lesson: fixtures must be fictional even when "more realistic" seems better. The rewrite was safe: repo < 1 day old, single branch, no collaborators.)
- [x] **H1 (High)** — `(^|/)scripts/tests/` global allowlist bypassed ALL rules incl. nested lookalike dirs. Fixed: every allowlist path root-anchored; no global scripts/tests exemption; `generic-api-key` suppression scoped per-rule, verified it still detects outside fixtures.
- [x] **H2 (High)** — hook never validated commit author/committer identity. Fixed: shared gate checks both (env override or resolved ident) must be `*@users.noreply.github.com`; PII test covers the metadata case.
- [x] **M1/Edge#1** — unanchored allowlist regexes allowed lookalike suffix-domain bypasses (an allowlisted domain as a proper prefix of a deeper subdomain). Fixed: end-anchored; tests prove lookalikes blocked (fixture addresses live in `scripts/tests/` only).
- [x] **M2/F4** — gate tests could pass vacuously (wrapper text self-matching). Fixed: assertions require a real `RuleID:` finding line / explicit metadata-PII message.
- [x] **M3/F2/F3** — rejection never named the finding (`--verbose` missing; dead grep). Fixed: hook runs `--redact --verbose`; RuleID/File/Line surfaced.
- [x] **M4/Edge#4** — fullwidth-@/one-dot-leader/homoglyph (Cyrillic) evasions. Fixed: separator classes + dedicated homoglyph-domain rule; TLD `{1,}`; tests cover all three evasions. (Residual: no rule covers dotless `user@host` — documented in `.gitleaks.toml`; not an email-address class.)
- [x] **Edge #2 (High)** — single-commit self-disarm (weaken config + plant PII together). Fixed: staged `.gitleaks.toml` must contain sentinels (`useDefault`, both project rule ids); staged `.githooks/` change must preserve the `gitleaks protect --staged` invocation; staged config is what the scan uses.
- [x] **Edge #3 (Med)** — merges/cherry-picks bypass pre-commit. Fixed: `pre-merge-commit` + `prepare-commit-msg` (CHERRY_PICK_HEAD-guarded) entrypoints; `test-merge-cherrypick-gates.sh` proves block + clean merge.
- [x] **Edge #5/#6/#7/#9, L1–L3, F5/F6/F8** — `.gitignore` (+`.envrc`/`.npmrc`/`.netrc`, `!**/*.md` + `!**/fixtures/**/*.key` carve-outs); clear TMPDIR-failure message; scan exit-code discrimination (findings vs infra error); standalone AWS access-key-ID rule + 16-char fixture; bridge token to curl via stdin config (never argv) + real username assertion; docs URL corrected (`.git` suffix); story record updated (this section + Completion Notes + File List).
- [x] **F9 (documented exception, accepted)** — no `agent/E1-S1` worktree: repo-init chicken-and-egg, recorded in Dev Notes and kickoff deviation; worktree discipline applies from Story 1.2.
- [x] **F7** — traceability + quality-gate record: executed (see Traceability section below and `_bmad-output/test-artifacts/traceability/traceability-story-1-1.md`).

## Traceability

Traceability matrix + quality-gate decision recorded per loop §3 step 9:
`_bmad-output/test-artifacts/traceability/traceability-story-1-1.md` — **GATE DECISION: PASS**
(all 7 ACs green with named tests; 6/6 design risks mitigated with evidence; 15/15 review findings fixed; hardening guardrails green).

## Change Log

| Date | Change |
|---|---|
| 2026-08-10 | Story implemented end-to-end: repo initialized, private remote created and pushed, pre-commit secret+PII gate proven on planted fixtures, history hygiene verified, GHAS deferred-with-trigger recorded. Initial ATDD gates green. |
| 2026-08-10 | Test hardening (step 6): hook-runtime + gate-idempotence guardrails added; test-quality review PASS (8 scripts). |
| 2026-08-10 | Adversarial code review (3 layers, step 7) → zero-tolerance remediation (step 8): all 15 findings fixed; gate architecture reworked (shared gate script, 3 hook entrypoints, metadata + config-integrity checks, evasion-resistant rules); **history rewritten + force-pushed to purge a real personal email from a fixture (F1)**; full 9-script suite green on rewritten history. |


## Original story contract

As a project founder,
I want the Git repository initialized locally with a private GitHub remote, `noreply` commit identity, Windows GCM-bridge git authentication, and enforced secret/PII commit gates,
so that the full history stays publishable from commit zero and no secret or personal data can ever reach the remote.

**Requirements grounded:** Additional Requirements — Git repository initialization · GitHub remote (private, GitHub Free) · Secret & PII prevention layers · Tool-secret persistence (GCM bridge channel) · GHAS-gating classification (deferred-with-trigger, 2026-08-04). **Spine rows cited (for Alex's S5 checklist):** Repo security conventions · GitHub remote.

**Interleave contract (E1 no-skip ATDD rule):** TEA ATDD red-phase scaffolds run **before** DEV — the blocking-behavior tests below exist and fail before the hook is implemented.

**Acceptance Criteria:**

**Given** this devcontainer does not yet have git credential bridging configured, and the Windows 11 host already runs Git Credential Manager (proven by another devcontainer)
**When** git's `credential.helper` is pointed at the host's Windows GCM binary via the documented WSL interop path
**Then** `git ls-remote https://github.com/StirlingGoetz/theforgetfuldrinker` authenticates without prompting and without any token existing as a file or environment variable inside the container
**And** the manual setup steps are recorded verbatim as input to Story 1.3 (which makes the bridge durable across rebuilds)

**Given** an empty project directory in this devcontainer and the GCM bridge working
**When** the repository is initialized
**Then** a git repository exists with an initial commit, `user.email` set to the GitHub `noreply` address (local repo config), and a `.gitignore` covering RN/Expo/pnpm/Node **plus** secret patterns (`*.pem`, `*.key`, `.env*`, `*credentials*`, `*.keystore`) and PII patterns
**And** the private remote `https://github.com/StirlingGoetz/theforgetfuldrinker` is wired and the initial push succeeds through the GCM bridge

**Given** the pre-commit secret+PII scanning hook (gitleaks with PII rules, repo-local via `core.hooksPath` so it applies to every clone and the devcontainer) is installed
**When** a commit is attempted containing a planted test secret (gitleaks test fixture pattern)
**Then** the commit is rejected with a plain-language message naming the finding
**And** no commit object is created

**Given** the same hook is installed
**When** a commit is attempted containing a planted personal email address (non-`noreply`) in any tracked file
**Then** the commit is rejected with a plain-language message naming the finding
**And** no commit object is created

**Given** the hook is installed
**When** a commit is attempted containing only clean files
**Then** the commit succeeds normally

**Given** any number of commits have been made after initialization
**When** the commit metadata and full history are scanned (CI-equivalent gitleaks run + author-email check)
**Then** no personal email appears in any commit's author/committer fields
**And** no secret or PII finding exists anywhere in history

**Given** the GitHub Free private-repo tier
**When** the repo's security configuration is inspected
**Then** GitHub secret scanning + push protection are recorded in the repo docs as GHAS-gated — deferred-with-trigger (activate on repo going public) — with the gitleaks pre-commit + CI layers named as the compensating enforcement meanwhile

**Out of scope:** monorepo skeleton (1.2), devcontainer image + durable bridge config (1.3), CI workflows (1.4).
