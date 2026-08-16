# Addendum — The Forgetful Drinker PRD

*Status: final (2026-08-02), companion to `prd.md`.*

Depth preserved from WDS sources that belongs downstream (architecture, solution design, UX) or that earned a place here but doesn't fit the PRD's main narrative. Not audit/override material (that's `.memlog.md`).

## A. v1 Scoped Technology Profile (from constitution §2, §10, §11)

Architecture-phase input, quoted from `design-artifacts/A-Product-Brief/02-platform-requirements.md`:

- **Approach:** "Native mobile app via React Native + Expo, one codebase for iOS and Android. All data lives on-device. Distributed through the App Store and Google Play via EAS."
- **Language:** TypeScript 7.0.2 (pinned exact; TS 6 alias only for verified tooling needs).
- **Runtime/repo:** Node.js Active LTS · pnpm + Corepack · Turborepo — frozen lockfile in CI.
- **Mobile framework:** React Native + Expo (Expo Router); development builds via EAS.
- **Build & release:** EAS Build · EAS Submit · EAS Update — OTA with runtime-version compatibility, release channels, rollback procedure. EAS Submit + manual release gate; protected release workflow, human approval required.
- **Local database:** Expo SQLite + SQLCipher + Drizzle ORM — encrypted local catalog, Drizzle-managed migrations, DB key in Expo SecureStore. Migrations must survive OTA delivery.
- **Local files:** Expo FileSystem — backup export/import payloads.
- **Mobile UI:** Uniwind OSS + project-owned RN components; shared framework-neutral semantic design tokens.
- **Validation:** Zod — form input + backup-import validation.
- **Code quality:** Biome (TypeScript compiler per the Language pin above).
- **Integrations:** "Explicitly none: no social-graph SDKs, no analytics SDKs, no ad SDKs, no payment SDKs."
- **Monorepo descoped:** `apps/mobile` only; no `apps/web`, no `convex/` in v1. Shared packages as needed (`design-tokens`, `ui-native`, `validation`, `config-typescript`, `test-utils`).
- **CI:** `ci.yml`, `mobile-preview.yml`, `mobile-e2e.yml` (Maestro), `codeql.yml`, `dependency-review.yml`, `scheduled-security.yml`, `release.yml` (protected environment, SBOM, provenance). Dropped: `web-e2e.yml`, Convex codegen/deploy.
- **Security posture:** protected `main` ruleset **where the plan tier permits** (GitHub Free private repo: branch-protection/ruleset enforcement may be unavailable — compensating controls below), full-SHA action pinning, read-only default `GITHUB_TOKEN`, OIDC, frozen lockfile, SBOM, secret scanning + push protection (verified 2026-08-04: GHAS-gated on private repos — deferred-until-public; gitleaks pre-commit + CI compensate). Dependabot weekly grouped; security immediate; no broad auto-merge. Extended 2026-08-03: **secret & PII prevention** (pre-commit gitleaks-style hook with PII rules, CI secret/PII scan, git author identity = GitHub `noreply` address so no personal email enters commit metadata; 2026-08-04: git authentication via the **Windows Git Credential Manager bridge** — no git credential stored in the devcontainer) — the full history must stay publishable, the repo may be made public one day; **vulnerability scanning** at every level (Dependabot — free on private repos; `dependency-review.yml` + CodeQL — GHAS-gated on private repos, deferred-with-trigger, compensated by `pnpm audit` + OSV-Scanner in CI and Semgrep CE SAST; scheduled audits, package audit in CI); **supply-chain hardening** (full-SHA pinning, OIDC no long-lived tokens, SBOM + provenance, pnpm `onlyBuiltDependencies` allowlist, minimum release age for newly published packages); **GitHub Free compensating controls** — agent PR evaluation gate substitutes for required reviews, orchestrator waits for green CI via `gh` before merge instead of enforced required checks, local hooks carry pre-commit enforcement, human-controlled `main` worktree; controls needing a public repo or paid plan documented deferred-with-trigger.
- **Full reference stack:** `docs/architecture/technology-stack.md` remains the approved full stack; the constitution defines the v1 scoped profile. **(Removed 2026-08-11 via `a3200a9`, founder-directed — superseded TravelSync doc; spine + project-context.md are canonical. Annotation per retro action #8 ruling, 2026-08-15.)**
- **Agentic build automation (adopted 2026-08-03; reassigned 2026-08-08 to a separate workstream, dev tooling only — never app dependencies):** Gas City (`gastownhall/gascity`, MIT) as orchestration layer for the BMAD Implementation Phase — declarative `city.toml` at repo root, tmux runtime provider (default), file-based `beads` store (`[beads] provider = "file"` preferred over dolt/bd), host prerequisites tmux/git/jq/pgrep/lsof; OpenCode (`anomalyco/opencode`, MIT) as the agentic coding CLI; step-per-task transparency (each BMAD Implementation Phase task a unique step); no pre-written Gas City BMAD integrations used directly — inspiration only; formulas and step mapping authored in-repo. **These decisions stand but are implemented separately from the epics in `epics.md` (founder decision, 2026-08-08); the separate workstream also inherits the PR evaluation loop with its 3-rejection escalation bound.** Until it lands, the manual loop governs (next bullets). **Zero-tolerance remediation:** all issues found during BMM/TEA tasks are fixed regardless of severity — no severity-based deferral in the loop.
- **BMAD Method toolchain (adopted 2026-08-03):** BMAD Method (`bmad-code-org/BMAD-METHOD`) with modules BMAD core, BMM (AI coding module), TEA, CIS, plus the community Infrastructure & DevOps module (`matthew-on-git/bmad-module-infrastructure-devops`, MIT — "Alex" DevOps agent; install via skills copy or npm; config in `_bmad/config.yaml` under `infra`). BMAD modules are installed via devcontainer configuration (features / postCreateCommand) so they **survive devcontainer rebuilds**. (Gas City/OpenCode installation belongs to the separate workstream, 2026-08-08.)
- **Manual implementation loop & tool-secret persistence (adopted 2026-08-03; standing since 2026-08-08):** stories are implemented via a manual combined BMM×TEA loop — `_bmad-output/planning-artifacts/implementation-loop-manual.md` — with a fixed interleaved sequence, zero-tolerance remediation, worktree discipline, and Stirling evaluating batch PRs; the file carries per-story E1 kickoff prompts and becomes the written contract for the separate Gas City workstream if it later stands up. Tool secrets (GitHub token, `gh` config, EAS token) are **never in the devcontainer image or the repo** — host env injection (`remoteEnv`/`containerEnv` `${localEnv:...}`) or read-only host config mounts (`~/.config/gh`) only; per-tool storage documented and Alex-validated; rebuild acceptance includes an image/filesystem sweep proving no secret persists. (OpenCode's credential channel is owned by the separate Gas City workstream.)
- **Story execution sequence (BMAD × TEA interleave):** every story executes all greenfield BMAD implementation tasks interwoven with all BMAD TEA tasks in correct order — TEA ATDD (red-phase acceptance scaffolds) **before** DEV develops the story; test design/review/automation at their proper points. The interleaved sequence is part of each story's executable contract. **Epic 1 no-skip ATDD rule (party-review condition, 2026-08-03):** every Epic 1 tooling story is ATDD'd against observable behavior — the test-design skip path is not exercised in Epic 1. **Terminal lint/typecheck/format step (2026-08-05):** every implementation-step chain ends with a dedicated lint/typecheck/format check step (Biome et al.); issues found return to DEV for remediation before the chain closes — binding on the manual loop and the Story 1.7 formulas.
- **GitHub integration & lean agent-git workflow (adopted 2026-08-03):** private repo `github.com/StirlingGoetz/theforgetfuldrinker`. Worktree model: `main` worktree human-controlled (never agent-assigned) · `integration/<batch>` worktree · short-lived `agent/<task-id>` worktrees. Agents run targeted tests/lint/typecheck and hand branches to integration — no per-task GitHub PR. Local sequential integration: rebase agent branch onto `integration/<batch>` → resolve + retest → merge `--ff-only`. Full validation once per batch, then one PR per coherent batch to `main` (full CI gate + audit record + rollback boundary), **evaluated and accepted or rejected by Stirling via the manual loop** — acceptance merges via `gh` once CI is green (auto-merge where the plan tier permits) with **rebase-and-merge** default (squash only for noisy fixup history); rejection loops the PR back into the implementation loop for remediation and re-review. After merge: pull `main --ff-only`, remove agent worktrees/branches. Per-task PRs retained only for: DB migrations, auth/security changes, large dependency upgrades, architecture changes, shared central files, independent-rollback features, long-running branches.
- **Git/GitHub validation & secret/PII prevention (adopted 2026-08-03):** Git and GitHub configuration is validated by the BMAD Infrastructure & DevOps lead (Alex) after repo/remote setup — protection rules within the GitHub Free plan's limits, hooks, `.gitignore`, CI security posture, secret/PII hygiene, vulnerability scanning, supply-chain hardening — with every finding remediated before implementation proceeds; validation accounts for the plan tier and documents any control requiring a public repo or paid plan. Secret & PII prevention is layered so the full history stays publishable (the repo may be made public one day): `.gitignore` secret/PII patterns · pre-commit secret + PII scanning hook · CI secret/PII scan · GitHub secret scanning + push protection · credentials held only in EAS / GitHub environments via OIDC, never committed · git author identity = GitHub `noreply` address so commit metadata carries no personal email.
- **Monorepo hygiene (adopted 2026-08-03, part of project design):** pnpm workspace with `workspace:*`-only internal dependencies; single root lockfile, frozen in CI; shared base tsconfigs via `packages/config-typescript`; single root Biome config; Turborepo pipeline with explicit task dependencies and caching; public-entry-point imports only (no deep cross-package imports); no circular dependencies (CI-gated); consistent package scripts and naming.
- **Handoff checklist (constitution §11):** devcontainer pin, CI generated-files verification, AI-package-name verification — confirm all three at architecture kickoff.

## B. Feature Impact Scoring (Trigger Map, design-attention priority — not build order)

Scoring: Drew High=5/Med=3/Low=1; Cole & Frida High=3/Med=1/Low=0. Max 11. Must Have = 8+ or Primary High.

| Feature | Drew | Cole | Frida | Score | Tier |
|---|---|---|---|---|---|
| Native share-out to friends | 5 | 3 | 3 | 11 | Must Have |
| Explicit per-entry verdict | 5 | 3 | 1 | 9 | Must Have |
| Tap-and-slide flavor capture | 5 | 3 | 0 | 8 | Must Have |
| Searchable personal catalog | 5 | 3 | 0 | 8 | Must Have |
| Derived palate view | 5 | 3 | 0 | 8 | Must Have |
| Share-to-AI discovery prompt | 5 | 3 | 0 | 8 | Must Have |
| No account wall | 5 | 1 | 0 | 6 | Must Have (Primary High) |
| Backup export/import | 3 | 3 | 0 | 6 | Consider (in v1) |
| Zero-telemetry posture | 3 | 3 | 0 | 6 | Consider (in v1) |
| Origin pickers | 3 | 1 | 1 | 5 | Consider (in v1) |

Binding rule carried into PRD §8: "every assessed feature is confirmed v1 scope"; tiers guide design attention. "Consider" items are guardrails — violating them (hidden backup, consent banner, sign-up gate) damages trust drivers the Must-Haves depend on.

## C. Decision Reversals (final states are what the PRD encodes)

| Decision | From → To | Final state |
|---|---|---|
| Backend | Convex + Better Auth → local-only v1 | F1 locked |
| Telemetry | Sentry + PostHog → strict zero | F2 locked; store crash reports only |
| Web surface | TanStack Start/Vercel → mobile-only | F3 locked |
| Backup | server/OAuth implied → share-sheet export/import | F4 + campfire + no-password rulings |
| Verdict scale | 3-point → 4-point ("Fine" added) | Locked 4-point vocabulary |
| Identity capture | catalog suggestions → bundled offline distillery list + optional expression; save never blocks on name | Locked |
| Third slider | smoky↔clean → smooth↔punchy (smoke → flavor tags) | Locked |
| Post-save landing | "Log another" → cut; land on catalog with new entry at top | Locked |
| Catalog rows | boxed → full-width hairline-separated | Calm density at 500+ |
| Catalog ordering | created-order → activity-order (save bumps; displayed date immutable) | `lastRevisedAt` drives ordering |
| Lexicon | 8 starters → 10 (+Honey, +Apple & Pear, +Tropical Fruit; Leather/Pepper demoted to families) | Research-backed, locked |
| Backup failure notice | quiet-note exception considered → withdrawn; fully silent | Campfire ruling final |
| 2.1 search scope (type) | name/origin/tags/expression → + type | Honors 3.1 claim-tap contract |
| Persona name | "Dev" → "Drew" (BMAD Developer collision) | Final |
| Backup cadence | user-initiated export only (constitution §3) → automatic full-snapshot after every save | Campfire ruling, locked Phase 4 (FR-42/FR-43) |
| 2.1 search scope (notes) | notes excluded, open question → notes in scope | Founder ruling 2026-08-02 at PRD bridge; spec amendment #3 (FR-14) |
| Citation correction | "2022 SWRI wheel revision" → no such revision exists | Corrected in lexicon source |

## D. Persona Depth (Trigger Map excerpts, for UX/architecture context)

**Drew (primary, evidence-based — founder is user zero).** Before: "have I had this? did I like it?" — "an enthusiast with a leaky memory"; "I like what I like, I just couldn't tell you what that is." Notes apps tried and abandoned; an incumbent's paywall mid-task "felt like betrayal." After: logging is "a 45-second ritual between sips"; app as "invisible infrastructure." Target emotions: "I logged it between sips — my friends didn't even notice"; "I know what I love, and I can prove it."

**Cole (secondary, inferred — flagged for future research).** "An expert with a leaking archive"; notebooks "diligently kept and never opened." Dominant force: fear of loss — each lost dram is doubly gone (the experience and every future decision it should have informed). Reads store listings like an audit: privacy label → permissions → feature list. Advocacy line: "it's the only one that doesn't want anything from you." He is the standing tripwire against scope creep toward accounts, sync, telemetry.

**Frida (tertiary, thinnest evidence — never installs).** "Happy beneficiary of other people's taste"; every good bottle she ever bought traces to a specific person's specific recommendation. Fears: vague "you'd love this" messages ("she can't buy a feeling"), install-or-sign-up pressure ("where goodwill goes to die"), spam skepticism ("is this a tip or a tactic?"). Target emotion: "Sam sent me a bottle tip I could actually buy from — no app, no catch." Her zero-install constraint is absolute and disciplines all share design.

**Driving forces, ranked map-wide:** 1) friction killing the habit; 2) fear of loss / great drams fading; 3) jargon exclusion; 4) blind re-buying; 5) paywall/noise resentment; 6) vague shares / install pressure / spam skepticism. Binding rule: every scenario and page spec must cite at least one driving force; a feature serving no force is scope creep.

## E. Flavor/Origin Taxonomy Background (research basis for data artifacts)

- Whisky vocabulary grounded in the SWRI flavor wheel (8 primary categories: Cereal, Fruity/estery, Floral/aldehydic, Peaty/phenolic, Feinty, Sulphury, Woody, Winey); **no 2022 revision exists** (earlier citation corrected).
- Rum vocabulary grounded in the Cadwallader lexicon (147 terms / 22 categories; shorthand axes sweetness, funk/hogo, oak, spice).
- Locked v1 lexicon: starter-10 + 7 families (PRD §3); plain-language chip faces carry real-vocabulary subtitles (e.g. "Funky (overripe fruit)" / hogo) in `flavor-lexicon.json`; industry vocabulary stays invisible in v1 UI ("his lexicon, never the industry's").
- Palate leanings compute from family groupings on two empirical axes: rum grassy/funky ↔ sweet/fruity/oaky; whisky distillery-character ↔ cask-character.
- Origin taxonomy naming rule: *type names the liquid, origin names the place* ("American" rejected as geographic).

## F. Validation Record (design-artifacts/_progress/validation-report.md)

Seven consecutive Validate audits, all PASS; Phase 4: 7/7 page specs validated, zero unresolved criticals or warnings. 8/8 round-trip contracts verified for the Scenario 02 trio (context preservation, entry-ID-in, save re-read, activity ordering, 1.1 subsumption, error vocabulary, copy parity, field ownership). Standing accepted deviations (documented, not failures): ASCII wireframes linked as `.md`; Overview merging User Situation + Page Purpose; dp values cited as platform minimums. Post-audit amendments applied 2026-08-01: 3.1 one-time milestone CTA; 2.1 empty-state restore link.

Carried forward to build (recommendations, not failures): `lastRevisedAt` derivation; derivation purity (recompute on open); floors in code not copy; payload composition pure (entry in → text out); persisted-folder-permission mechanics; atomic snapshot write; test-file round-trip at setup; real-device contrast/OLED check.

## G. Phase-5 Component Inventory (from UX spine)

Ten extracted shared components (chip group; bipolar slider; verdict selector; text field; action bar; global header; bottom bar; CTA button; drill-in header; section label) with mode matrices. Six first-use-only candidates (distillery picker, composite entry row, claim row, radio-row target switch, payload preview bubble, status row) — do not promote prematurely. Rule for dev: check the design-system hub (`design-artifacts/D-Design-System/`) before creating any component; extract from real usage, never invent aspirational components.
