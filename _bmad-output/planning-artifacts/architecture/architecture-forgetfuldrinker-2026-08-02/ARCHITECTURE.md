# The Forgetful Drinker — Architecture (v1)

**Status:** final candidate · 2026-08-02
**Canonical contract:** `ARCHITECTURE-SPINE.md` (same folder) — this document explains; the spine binds. Where they differ, the spine wins and this doc gets fixed.
**Audience:** whoever builds this (human or agent). Read top to bottom once; afterwards, navigate by section.

---

## 1. What this is

The Forgetful Drinker is a private, offline, single-device spirits journal. One Expo/React Native app for iOS and Android. No accounts, no backend, no telemetry, no network code anywhere in the app. Every architectural decision in this document exists to protect four product promises:

1. **Capture is faster than the moment** — a drink can be logged in under a minute, one-handed, in a bar.
2. **The record is honest** — the app never invents taste claims; thin data produces observations, not patterns.
3. **The data outlives the phone** — an encrypted local database, plus a plain-file backup the owner controls.
4. **The app is constitutionally quiet** — it never phones home, never nags, never asks for an account.

This run formalized decisions that were already settled upstream (approved stack, final PRD, seven validated page specs, design system). It deliberately re-decided nothing. Architect-inferred seams were tagged `[ASSUMPTION]` during drafting; Stirling ratified all of them on 2026-08-02 (see §12).

## 2. Paradigm: local-first layered monolith

One deployable unit (the app), one writer (the app), one store (an encrypted SQLite database). Inside the app, four layers with strictly one-way dependencies:

```
UI (screens, components)
  └─ Application services (backup engine, save orchestration)
       └─ Domain (pure logic — no Expo, no RN, no Node imports)
            └─ Data (Drizzle + expo-sqlite/SQLCipher, SecureStore)
```

- **UI** — Expo Router routes plus the design-system components. Screens never query Drizzle directly; they call the repository.
- **Application services** — the stateful machinery that isn't rendering: the backup engine, save orchestration, OS-integration glue.
- **Domain** (`packages/domain`, `packages/validation`) — pure TypeScript: entry naming, palate derivation, share-payload composition, backup (de)serialization, Zod schemas. Runs in plain Node, which is what makes it cheap to test exhaustively.
- **Data** (`apps/mobile/src/data`) — the Drizzle schema, migrations, the repository, and the SQLCipher wiring.

Note the binding edge direction (per the spine): **Data imports Domain** (the Drizzle driver only); Domain and validation import nothing outside themselves. The nesting above shows who *serves* whom, not who imports whom.

Why a monolith and not something fancier: there is exactly one client, zero network, and a data model with one meaningful table. Every additional service, sync layer, or abstraction would be cost without benefit. The PRD's deferral triggers (§8.2) define when that changes — multi-device sync is the only realistic one, and it re-enters as a *new* architecture question, not a retrofit of this one.

## 3. Repository layout

Turborepo monorepo, deliberately small. `apps/mobile` is the only app; there is no `apps/web` and no `convex/` directory in v1. Repo init includes Git setup (init, RN/Expo/pnpm `.gitignore`, initial commit, GitHub remote) — confirmed at epics-and-stories kickoff, 2026-08-03.

```
forgetfuldrinker/
  apps/mobile/
    app/                  # Expo Router routes (see §7)
    src/
      data/               # drizzle schema, migrations, repository
      services/backup/    # the AD-5 engine
      assets/data/        # bundled artifacts (see §6)
  packages/
    domain/               # pure logic
    validation/           # zod schemas
    design-tokens/        # 12 color · 9 spacing · 9 type
    ui-native/            # the 10 DS components
    config-typescript/
    test-utils/
```

Rule: new shared code earns a package only on second use.

## 4. Data layer

### 4.1 Encryption and the key

The catalog lives in a single SQLCipher-encrypted SQLite database via expo-sqlite (`useSQLCipher` config plugin, `PRAGMA key` after open). SQLCipher requires a development build — **Expo Go cannot run this app**; the first build is an EAS development build.

The encryption key is generated at first launch and stored in Expo SecureStore. It is never exported, logged, or included in any backup. **Losing the phone loses the key — this is a deliberate founder ruling, not a limitation.** The backup snapshot (§5) is a plain file, so a user who backs up can restore onto a new phone with a freshly generated key; a user who didn't, can't. That trade-off was chosen explicitly over key escrow, passwords, or encrypted backups.

### 4.2 Schema

Three tables. Drizzle owns schema and migrations; migrations must survive OTA delivery via EAS Update (runtime-version compatibility is enforced by release channels).

**`entries`** — one row per logged drink:
`id` (UUID, local) · `type` · `distillery`? · `expression`? · `name_override`? · `origin`? · `flavor_tags` (JSON array of tag ids) · `slider_sweet_dry`? · `slider_light_full`? · `slider_smooth_punchy`? (real, NULL = unset — never serialized as a midpoint) · `verdict` (disliked|fine|liked|loved, required) · `notes`? · `price_paid`? (text, currency symbol as entered) · `logged_at` (ISO 8601 UTC, set once, immutable, displayed) · `activity_at` (ISO 8601 UTC, drives catalog ordering, never displayed).

**`draft`** — singleton row (`id = 1`) holding the in-progress capture as JSON. Written on every field change (debounced ≤ 500 ms), cleared atomically by a successful capture save, and discarded during restore — those two disposals close the lifecycle, so a completed capture never leaves a resumable draft behind. This is the only legitimate use of a singleton write pattern in the app.

**`meta`** — key-value: backup folder reference, last-backup timestamp, milestone-dismissed flag (FR-34), bundled-taxonomy versions. Record-owned (travels in backup snapshots): the milestone-dismissed flag. Device-local (never travels): folder reference, last-backup timestamp, taxonomy versions. (Founder-ruled 2026-08-05.)

### 4.3 Naming

An entry's display name is **derived at read**, never stored — with exactly one stored exception:

1. `name_override`, if set (the FR-23 plain-text edit), wins.
2. Otherwise the space-join of whichever of `distillery`, `expression` are present.
3. Otherwise `Untitled {Type}`.

"Brand" in product copy is editorial shorthand for `distillery`; there is no brand column. Clearing the override stores NULL (the column is NULL or a non-empty trimmed string — never `""`). Catalog search matches the underlying **columns** (`name_override`, `distillery`, `expression`, …), not the derived display name, so an overridden entry stays findable by distillery.

### 4.4 Save semantics

A **real save** is a save whose value-diff is non-empty. Interaction without change (slider dragged back to its start, re-tapping the selected chip, focus-and-blur) is a no-op regardless of touch tracking. Only a real save: writes, bumps `activity_at`, triggers the backup engine. A no-op save does none of the three — this is what keeps the catalog from reordering when someone opens an entry, pokes at it, and backs out.

Edit saves persist **touched fields only**; untouched fields round-trip byte-identical. On capture, the verdict tap *is* the save — there is no separate submit step at the moment of capture.

A save is never blocked by validation, backup health, or (vacuously) the network. If the SQLite write itself fails, `ERR_ENTRY_WRITE_FAILED` surfaces as a Quiet Error and the in-progress entry is preserved for retry.

### 4.5 Timestamps and ordering

`logged_at` is set once at save and never changes — it's the date the user sees. `activity_at` is set at creation and at real-change edits; it exists solely to order the catalog. Catalog ordering: `activity_at` desc → ties by `logged_at` desc → final tiebreak `id` asc (stable even after a restore replays same-second timestamps).

## 5. The backup engine (the riskiest component)

The entire data-loss story of this product lives here. The contract, end to end:

1. **Permission.** The user picks a folder via the OS picker (Android SAF persisted URI / iOS file-provider security-scoped bookmark). This permission lifetime is the single biggest unproven mechanic in v1 — see Open Questions.
2. **Setup proves itself.** Before calling backup "configured": write a test file, read it back, delete it, then immediately write the first full snapshot. If any step fails, setup fails honestly.
3. **Ongoing writes.** After every real save: serialize the full catalog, write to a temp file, rename into place. Never deltas, never partials. Fire-and-forget: the save never waits on backup. Writers are serialized with at most one queued follow-up, and the queued job **reads the database when it runs** (coalescing to latest) — it never serializes a payload captured at enqueue time.
4. **Failure is silent.** Post-setup backup failures produce no error UI. The retry is the next save. The only signal is the "Last backup" timestamp going stale in Settings — which is exactly why no-op saves must never refresh that timestamp.
5. **Changing folder** re-runs the setup proof against the new folder and writes an immediate snapshot there; the old folder's file is left untouched.
6. **Restore.** Validate the file *entirely before any write*: parses, Zod-validates, version is in the app's explicit supported-version set (a newer file rejects with `ERR_RESTORE_INVALID` — a v1 app never half-digests a v2 file), `entryCount` equals the actual entry count, and all entry ids are unique. Then the confirmation gate shows the count delta ("replaces your current 23 entries with 41 from this file"). Then: replace — never merge — executed as **one SQLite transaction** so any failure rolls back with the pre-restore catalog intact; discard the draft; replace record-owned meta with the record (the FR-34 milestone-dismissed flag travels — founder-ruled 2026-08-05); write a fresh snapshot. Restore holds the single-writer lock for its whole duration: capture, edit, and draft-persist block or abort behind it, and the snapshot-writer queue is drained (in-flight + queued) before the replace, with the post-restore snapshot enqueued as the final write — a straggler writer can never revert the on-disk backup to pre-restore state.
7. **Manual export** writes the current catalog to the OS save sheet. It works with backup unconfigured; the OS owns the outcome.

**Snapshot format:** plain JSON, no password (FR-45):
`{ format: "forgetfuldrinker-backup", version, exportedAt, entryCount, entries[], meta }` — Zod-validated at restore, written temp-then-rename. `version` is an integer (current `1`); restore accepts only versions in the app's explicit supported-version set (founder-ruled 2026-08-05). `meta` carries record-owned flags only (the FR-34 milestone-dismissed flag); device-local meta (folder reference, last-backup timestamp, taxonomy versions) never travels.

## 6. Bundled data artifacts

Three versioned JSON assets ship inside the app bundle: `distilleries.json`, `flavor-lexicon.json` (the starter-10 tags plus 7 flavor families), `origin-options.json`. No runtime fetching — the lexicon works in a dead-signal bar because it never leaves the device.

Flavor tags are a **closed lexicon**: users pick, they never type. This is what keeps palate derivation meaningful. When the taxonomy evolves between app versions, entries referencing retired values are preserved as-is — never silently migrated (NFR-14). Two rules follow:

- *Rendering* of retired values: verbatim text, not selectable chips (PRD OQ-9 default, ratified by Stirling 2026-08-02).
- *Derivation* ignores tag ids absent from the currently bundled lexicon entirely: no floor support, no leanings, no observations. Old data never fabricates new claims.

## 7. Navigation and screens

Expo Router. Bottom bar on home-level pages only: **Catalog · ＋Log · Palate**. Settings is never a tab — it's reachable from the ⚙ door plus exactly two mandated contextual links (the 2.1 quiet-restore link and the 3.1 milestone link).

```
app/
  (tabs)/catalog     # 2.1 — root tab
  (tabs)/palate      # 3.1
  log/new            # 1.1 capture
  entry/[id]/        # 2.2 detail · /edit 2.3 · /share 4.1
  settings           # 5.1
```

Contracts that matter architecturally:

- **Single doorway, re-read.** Each drill-in has one primary entry point and receives an entry ID only. It re-reads from the store; parents re-read on return. Nothing trusts passed-in values.
- **Launch routing.** First-ever open → the log flow. A persisted draft → resume it. Otherwise → catalog (populated or empty state).
- **Calm state.** Query and scroll position survive in-app navigation, never relaunch.
- **Palate → catalog** claim taps pass filter state only as visible search text + a verdict chip — no hidden structured filters.
- **Search contract** (twice founder-amended, load-bearing): live local substring match across `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag **labels**, and `notes`; AND-combined with the verdict filter; case- and diacritic-insensitive (NFD, marks stripped, both sides); `LIKE` wildcards escaped; input capped at 120 chars at the field.

## 8. Palate derivation

`derivePalate(entries) → claims` — a pure function in `packages/domain`. It reads, never writes; it's recomputed on every Palate tab focus; it is never cached (during async computation the previous result renders as display-only). Purity plus the closed taxonomy is what makes the output auditable: same entries in, same claims out, forever.

The honesty contract:

- **PATTERN FLOOR = 3** — no interpretive claim without ≥3 supporting entries, independent floors per subsection. This number never appears in user-facing copy.
- **FULL VIEW = 10** — the only threshold copy may mention.
- **Observations** (raw counts, labeled as counts) are always allowed — thin data produces "3 entries tagged Smoke," not a personality profile.
- Leanings compute from flavor-family groupings, not raw tag counts (so a lexicon with many smoke tags doesn't bias the profile).
- Unset sliders are never counted.
- Budget: < 100 ms at v1 volumes; the single full scan over ≤ thousands of rows is trivially within it.

## 9. Share-out

The OS share sheet is the only send path and the final target picker. Composition is a pure domain function from locked templates; the preview bubble is editable (edits are session-local) and byte-identical to what the sheet receives. Payloads contain no notes, no price, no app name, no links, no hashtags, no attribution. The flow never writes anything.

Degenerate entries (verdict-only): friend and find-similar payloads degrade to type-or-generic category wording; the buy target requires a real naming fact (`name_override`, `distillery`, or `expression` — the `Untitled {Type}` fallback doesn't qualify) and is disabled with a stated reason otherwise. (PRD OQ-9 defaults, ratified.)

`ERR_SHARE_SEND_FAILED` does not exist and must never be added: if the user cancels the sheet or the receiving app fails, that is the OS's domain, not ours.

## 10. Design system implementation

The ten WDS DS components — chip-group (5 modes), bipolar slider (3 modes), verdict-selector, text-field, action-bar, global-header, bottom-bar, cta-button, drill-in-header, section-label — are built as project-owned React Native components in `packages/ui-native`, implementing the mode matrices in their DS files. Tokens (12 color, 9 spacing, 9 type) live in framework-neutral `packages/design-tokens`; Uniwind OSS is the styling glue, adopted with the stack's maturity controls (validate against the Expo SDK, monorepo discovery, safe areas, release builds — Uniwind is young and its marketing outruns its docs; the controls stay).

Dark-first: the 12-token palette is the dark baseline; no light-mode tokens in v1; amber is scarce; color is never the sole signal. Styling is token-names-only — raw dp/pt appears solely as platform constants (44pt/48dp touch targets, 56dp chrome, 360/480dp breakpoints), and optical adjustments are written as annotated token math.

Extraction candidates (distillery picker, composite entry row, claim row, radio-row target switch, payload preview bubble, status-row) stay page-local until their second use. Check the DS hub before building any component; never invent.

## 11. Cross-cutting policies

**Error vocabulary.** Exactly seven internal codes: `ERR_ENTRY_WRITE_FAILED` · `ERR_ENTRY_NOT_FOUND` · `ERR_PALATE_DERIVE_FAILED` · `ERR_SHARE_COMPOSE_FAILED` · `ERR_BACKUP_FAILED` · `ERR_RESTORE_INVALID` · `ERR_STORE_READ_FAILED` (catalog read error, the 2.1 "Couldn't load your record." + Try again state — seventh code approved by Stirling 2026-08-02). Never user-visible — users see Quiet Errors (plain language + a recovery action, factual and blame-free). Canceled OS pickers/sheets are never errors. Extending the set is a founder-level decision.

**Constitution as dependency policy.** No analytics, crash-reporting, ads, social, or payment SDKs (store-provided crash reports only). No auth. No HTTP client anywhere in app code; the only outward paths are OS-owned (share sheet, save sheet, pickers, `mailto:`). CI runs `dependency-review.yml` (vulnerability + license gate) — and because dependency review can't see React Native's ambient network globals, a static gate (Biome lint/AST check) bans `fetch`, `XMLHttpRequest`, `WebSocket`, and network-capable imports in app code. The store privacy labels — "no data collected, no data shared, no tracking" — must remain literally true.

**Performance envelope (NFR-11 — requirements, not hopes).** Cold start < 2 s on mid-range hardware; catalog at 60 fps with 500+ entries (virtualized list — FlashList/FlatList, never a plain map); capture < 60 s; single-field edit < 15 s; derivation < 100 ms. One long-lived DB connection; batched repository reads; no per-row store or file access in render paths.

**Conventions.** UUID ids, generated locally, leaving the device only inside backup snapshots. ISO 8601 UTC storage, formatted at render. Zod at every system boundary (restore import, snapshot write) while form input never blocks save. All user-facing strings externalized from the first commit (EN-only v1; claim and share sentences are template-composed). PRD §3 glossary terms used exactly — no synonyms.

## 12. Assumptions and open questions

All `[ASSUMPTION]`s were ratified by Stirling on 2026-08-02 and are now settled decisions:
- **Outbox excluded from v1 data layer** — the binding PRD (NFR-4 single-device single-writer, §8.2) defers sync/outbox with the Convex re-entry trigger; it re-enters only with sync.
- **OQ-9 defaults adopted** — degenerate shares degrade to type-or-generic category wording; free-text caps (notes ≤ 2000, price ≤ 40, edit-name ≤ 160 chars; display wraps, never truncates); retired-taxonomy values render verbatim as text, unselectable as chips.
- **expo-sharing approved** — covers the share sheet and backup save sheet; required by AD-9/AD-5 export.
- **Route paths confirmed** — `/log/new`; tabs `/catalog` + `/palate`; `/entry/[id]`, `/entry/[id]/edit`, `/entry/[id]/share`; `/settings` drill-in.

Open questions carried forward:

| # | Question | Revisit |
| --- | --- | --- |
| OQ-4 | Backup permission mechanics (SAF / security-scoped bookmark lifetimes, revocation, atomic writes on provider folders) — riskiest area in v1 | First development build |
| OQ-2 | `color-text-disabled` contrast on real OLED + night shift (fallback `#7D6F61` recorded) | First development build |
| OQ-8 | Per-platform share-sheet and document-picker behavior | Beta on both platforms |
| OQ-5 | Data artifact contents compiled from open sources | Asset-generation phase |

## 13. Stack and verification

**Development tooling.** The BMAD Method toolchain (`bmad-code-org/BMAD-METHOD`: core, BMM, TEA, CIS + community Infrastructure & DevOps module `matthew-on-git/bmad-module-infrastructure-devops`) provides the implementation-phase skills; BMAD modules are installed via devcontainer configuration so they **survive devcontainer rebuilds**, and tool secrets (GitHub token, `gh` config, EAS token) are host-injected (`remoteEnv`/`containerEnv` `${localEnv:...}`) or read-only host-mounted (`~/.config/gh`) — never in the image or repo, so they survive rebuilds too; per-tool storage is documented and Alex-validated. All tooling is **development tooling only — never app dependencies**; the constitution dependency policy (§11) binds the app binary and is unaffected. Adopted at epics-and-stories kickoff, 2026-08-03. **(2026-08-08: Gas City/OpenCode build automation was moved to a separate workstream — founder decisions retained in `epics.md` Additional Requirements and PRD §8.1; it is not part of this architecture's active scope.)**

**Manual implementation loop (standing, adopted 2026-08-03; standing since 2026-08-08).** Stories are implemented via a manual combined BMM×TEA loop (`_bmad-output/planning-artifacts/implementation-loop-manual.md`) — per-story interleaved sequence, zero-tolerance remediation, worktree discipline, batch integration, Stirling evaluating batch PRs. The document carries the per-story E1 kickoff prompts; if the separate Gas City workstream later stands up the automation, it adopts this document as its written contract.

**Implementation-loop contracts (adopted 2026-08-03).**
- **Gas City/OpenCode automation — separate workstream (2026-08-08):** not part of this plan's active scope. Founder decisions stand (bead-per-task transparency — each BMAD Implementation Phase task a unique bead; no pre-written Gas City BMAD integrations used directly, inspiration only; formulas and bead mapping authored in-repo) and are recorded in `epics.md` Additional Requirements for that workstream to adopt.
- **Story sequence:** every story interleaves all greenfield BMAD implementation tasks with all BMAD TEA tasks in correct order — TEA ATDD before DEV develops the story. **Epic 1 no-skip ATDD rule (party-review condition, 2026-08-03):** every Epic 1 tooling story is ATDD'd against observable behavior — the test-design skip path is not exercised in Epic 1. **Terminal lint/typecheck/format check (2026-08-05):** every implementation chain ends with a dedicated lint/typecheck/format check (Biome et al.); issues found return to DEV for remediation before the chain closes — binding on the manual loop (and on the automation formulas if the separate Gas City workstream lands).
- **Git/GitHub workflow:** private remote `github.com/StirlingGoetz/theforgetfuldrinker`; lean worktree model — human-controlled `main` worktree, `integration/<batch>` worktree, short-lived `agent/<task-id>` worktrees; local sequential integration (rebase → retest → `--ff-only` merge); full validation once per batch; one PR per coherent batch to `main` with auto-merge and rebase-and-merge default (per-task PRs only for sensitive changes: migrations, auth/security, large dependency upgrades, architecture changes, shared central files, independent-rollback features, long-running branches).
- **PR evaluation loop (adopted 2026-08-03; amended 2026-08-08):** every batch PR is evaluated and accepted or rejected by **Stirling via the manual loop**; acceptance merges once CI is green (auto-merge where the plan tier permits), rejection sends the PR back into the implementation loop for fixing and re-review until accepted — **bounded: 3 rejections on the same batch escalate to an explicit Stirling decision** (fix, re-scope, or force-merge with recorded rationale). **Zero-tolerance remediation:** all issues found during BMM/TEA tasks (reviews, test design, ATDD, trace, NFR audits) are fixed regardless of severity.
- **DevOps gate & secret/PII prevention (adopted 2026-08-03):** Git/GitHub configuration is validated by the BMAD Infrastructure & DevOps lead (Alex) after repo/remote setup — protection rules within the GitHub Free plan's limits, hooks, `.gitignore`, CI security posture, secret/PII hygiene, vulnerability scanning, supply-chain hardening — with every finding remediated; validation accounts for the plan tier and documents controls requiring a public repo or paid plan. Secret & PII prevention is layered so the full history stays publishable (the repo may be made public one day): `.gitignore` secret/PII patterns, pre-commit secret + PII scanning hook, CI secret/PII scan, GitHub secret scanning + push protection (verified 2026-08-04: GHAS-gated on private repos — deferred-until-public, gitleaks layers compensate), credentials only in EAS / GitHub environments via OIDC, git author identity = GitHub `noreply` address (no personal email in commit metadata), git authentication via the **Windows Git Credential Manager bridge** (2026-08-04 — no git credential stored inside the devcontainer).
- **Vulnerability & supply-chain security (adopted 2026-08-03):** software-vulnerability scanning at every level — Dependabot (weekly grouped, security immediate — free on private repos), `dependency-review.yml` gate and CodeQL (GHAS-gated on private repos — deferred-with-trigger; compensated by `pnpm audit` + OSV-Scanner in CI and Semgrep CE SAST), scheduled audits, package audit in CI. Leading-practice supply-chain attack prevention: full-SHA pinning of all GitHub Actions, frozen lockfile, OIDC (no long-lived tokens), read-only default `GITHUB_TOKEN`, SBOM + build provenance, pnpm hardening (`onlyBuiltDependencies` allowlist, minimum release age for newly published packages), no broad auto-merge of dependency updates.
- **GitHub Free plan constraints (adopted 2026-08-03):** the account is GitHub Free, so private-repo enforcement features (branch-protection rulesets, required status checks, auto-merge, CODEOWNERS enforcement) may be unavailable. Compensating controls: the manual-loop PR evaluation gate substitutes for required reviews; merges wait for green CI via `gh`; local git hooks carry pre-commit enforcement; `main` worktree stays human-controlled. Controls needing a public repo or paid plan are documented deferred-with-trigger.

- **Orchestration hardening contracts (adopted 2026-08-05, from a sibling Gas City + OpenCode implementation's lessons-learned report; reassigned 2026-08-08 to the separate Gas City workstream — recorded here so that workstream inherits them):** orchestration is a control-plane/state-machine problem, not an agent-prompt problem. One owner per mutation: Gas City materializes formulas, schedules beads, and reports observations; project-owned in-repo tooling owns worktrees, commits, branch publishing, CI waits, and PR merges; GitHub's live PR/checks/merge commit/ancestry is the only completion authority — `sprint-status.yaml` and any dashboard are corroborating evidence only. The OpenCode provider wrapper is a security boundary: guarded startup validates city/template, trigger identities, workflow membership, and metadata, requires exactly one hook candidate, claims via the standard `gc hook --claim` protocol (never raw beads reassignment), re-reads post-claim, and refuses to start on drain, ambiguity, foreign ownership, or drift. State layout separates tracked config (repo), persistent runtime state (outside the tracked checkout), and disposable test state (temp root). All recovery is bounded: lock, deadline, strict trigger shape, at most one documented repair + retry, result validation, fail closed otherwise, never reset/discard, subprocess group terminated on timeout. Doctor/status is parsed against two exact health envelopes (stopped findings advisory; running must be usable, non-degraded, consistent). The pilot is one explicitly authorized story at concurrency one, run as a resumable serialized phase machine with a bounded claim/worker/session/worktree convergence window; scaling is a separate founder decision. Dolt-specific lifecycle lessons are recorded as conditional guidance, activated only if the beads provider leaves `file`.
- **Monorepo hygiene (adopted 2026-08-03):** part of project design — pnpm workspace with `workspace:*`-only internal deps, single frozen root lockfile, shared base tsconfigs, single root Biome config, Turborepo pipeline with explicit task deps and caching, public-entry-point imports only, no circular dependencies (CI-gated), consistent package scripts/naming.

All concrete versions were verified against live sources on 2026-08-02 (TypeScript 7.0.2, Node 24 Active LTS, Expo SDK 57 — RN per SDK 57, SQLCipher mechanism, Drizzle expo-sqlite, Uniwind). Exact pins land in `package.json` with a frozen lockfile at repo init. Two dated caveats: Corepack is unbundled from Node ≥ 25 (install explicitly in CI/devcontainer from the next LTS rollover), and Drizzle's major-line decision is **resolved 2026-08-05: pinned to the 0.x stable line, exact `drizzle-orm@0.45.2` + matching stable drizzle-kit** — 1.0 was RC-only at decision time (`latest`=0.45.2 vs `rc`=1.0.0-rc.4); stable line wins per project pinning/stability principles; revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR. Deferred stack — Convex, Better Auth, TanStack Start, Sentry, PostHog — stays out per PRD §8.2; each has a named re-entry trigger in the spine's Deferred table.

## 14. What this architecture refuses to do

- Hold a network client "just in case." There is none; adding one is a constitution change.
- Cache derivation results. Purity and recompute beat cache invalidation at this scale, permanently.
- Merge on restore. Merge semantics are where restore bugs live; replace-plus-gate is the whole answer.
- Encrypt the backup. The key-dies-with-phone ruling only works because the snapshot is plain.
- Save partial writes. Atomic full snapshots only — a backup that might be torn is worse than a stale one.
- Grow the error vocabulary casually. Seven codes, locked; adding an eighth is a founder-level decision.

---

*Derived from `ARCHITECTURE-SPINE.md` v3 (post-reconciliation, post-reviewer-gate). Memlog of the full decision trail: `.memlog.md` in this folder.*
