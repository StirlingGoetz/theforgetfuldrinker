---
name: forgetfuldrinker
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: local-first layered monolith
scope: The Forgetful Drinker v1 — single Expo/React Native app (iOS + Android), offline-always, zero telemetry, no auth, no server
status: final
created: '2026-08-02'
updated: '2026-08-02'
binds: [FR-1..FR-49, NFR-1..NFR-14]
sources:
  - docs/architecture/technology-stack.md (approved full stack, 2026-07-26) — superseded TravelSync doc, REMOVED 2026-08-11 (`a3200a9`, founder-directed); this spine + project-context.md are canonical (annotation per retro action #8 ruling, 2026-08-15)
  - _bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md (+ addendum.md)
  - design-artifacts/C-UX-Scenarios/ (7 validated page specs)
  - design-artifacts/_progress/validation-report.md (5.1 binding Phase 5 notes)
  - design-artifacts/D-Design-System/00-design-system.md (+ components/)
  - _bmad-output/planning-artifacts/ux-designs/ux-wds-bridge/ (DESIGN.md + EXPERIENCE.md)
companions:
  - ARCHITECTURE.md (human-readable expansion; spine wins conflicts)
---

# Architecture Spine — forgetfuldrinker

Bridge run: decisions below are **[ADOPTED]** — settled upstream by the approved stack, the final PRD, and the validated page specs. This spine formalizes them as enforceable invariants; it does not re-decide them. Architect-inferred seams were tagged `[ASSUMPTION]` during drafting; all were ratified by Stirling on 2026-08-02 and are now settled.

## Design Paradigm

**Local-first layered monolith.** One Expo app; every capability runs on-device; there is no network layer, no backend, no auth — by constitution, not by omission. Layers, top to bottom, with one-way dependencies:

- **UI** — screens (Expo Router routes) + components (`packages/ui-native`, `packages/design-tokens`)
- **Application services** — backup engine, save orchestration, share/palate invocation (inside `apps/mobile`)
- **Domain** — pure logic, UI-free, driver-free (`packages/domain`, `packages/validation`)
- **Data** — Drizzle schema + repository over expo-sqlite/SQLCipher (inside `apps/mobile`)

Purity rule: `domain`/`validation` never import Expo, React Native, or Node APIs — they run in plain TS so they test in Node and compose in the app.

## Invariants & Rules

```mermaid
graph TD
  subgraph apps/mobile
    UI[screens · routes]
    SVC[application services<br/>backup engine · save hooks]
    DATA[data layer<br/>drizzle + expo-sqlite/SQLCipher<br/>SecureStore key]
  end
  subgraph packages
    UIN[ui-native]
    TOK[design-tokens]
    DOM[domain<br/>pure: naming · derivation · share composition · backup serialize]
    VAL[validation<br/>zod schemas]
  end
  UI --> UIN --> TOK
  UI --> DOM
  UI --> DATA
  SVC --> DOM
  SVC --> DATA
  DOM --> VAL
  DATA --> VAL
  DATA -. driver only .-> DOM
```

Dependency rule: arrows point down only; `domain` and `validation` import nothing above them; screens never query Drizzle directly (they go through the repository); services never render.

### AD-1 — No network layer exists [ADOPTED]

- **Binds:** all FRs, NFR-1, NFR-3, NFR-4
- **Prevents:** any feature quietly acquiring a fetch, a sync client, an auth gate, a spinner waiting on a server
- **Rule:** app code contains no HTTP client, no socket, no remote SDK. The only outward paths are OS-owned: share sheet, save sheet, document/folder pickers, `mailto:`. EAS Update ships code only.

### AD-2 — Monorepo shape [ADOPTED]

- **Binds:** repo layout, module boundaries
- **Prevents:** web/backend scaffolding creeping back in; domain logic welded into screens
- **Rule:** Turborepo; `apps/mobile` only (no `apps/web`, no `convex/`); packages: `domain`, `validation`, `design-tokens`, `ui-native`, `config-typescript`, `test-utils`. New shared code earns a package only on second use.

### AD-3 — Encrypted local store; key dies with the phone [ADOPTED]

- **Binds:** FR-9, FR-19, FR-23, FR-41–48, NFR-5, NFR-14
- **Prevents:** key escrow, syncable keys, or encrypted backups that lock out their owner — and the inverse, an unencrypted at-rest catalog
- **Rule:** one SQLCipher-encrypted SQLite database (expo-sqlite `useSQLCipher` config plugin + `PRAGMA key`, development builds — not Expo Go). Key is generated at first launch, lives only in Expo SecureStore, is never exported, logged, or backed up. Losing the phone loses the key — **by design**: the backup snapshot is a plain file (founder ruling; FR-45). Drizzle + drizzle-kit own schema + migrations; migrations must survive OTA (EAS Update) delivery.

### AD-4 — Save semantics: local-first, touched-fields-only, no-op-safe [ADOPTED]

- **Binds:** FR-8, FR-25, FR-26, FR-42
- **Prevents:** saves that disturb untouched data; catalog reorder churn from abandoned or no-op edits; saves held hostage by backup health
- **Rule:** single writer. A save is never blocked by validation, backup health, or network; if the local write itself fails, `ERR_ENTRY_WRITE_FAILED` surfaces as a Quiet Error and the in-progress entry is preserved for retry. **Real save** (defined once, here): a save whose value-diff is non-empty. Interaction without change — slider returned to its original position, re-selecting the already-selected chip, focus-and-blur — is a no-op regardless of touch tracking. Edit save persists **touched fields only** (untouched round-trip byte-identical). Only a real save writes, bumps `activity_at`, and triggers AD-5③; a no-op save does none of the three. On capture, the verdict tap IS the save — and a successful capture save atomically clears the `draft` singleton row (the draft lifecycle is: write on every field change → clear on save or on restore; a completed capture never leaves a resumable draft behind).

### AD-5 — Backup engine contract [ADOPTED]

- **Binds:** FR-41–FR-48, NFR-14
- **Prevents:** partial/corrupt snapshot files, lost-permission dead ends, restore destroying a healthy record, user-facing failure noise
- **Rule:** ① persisted folder permission via OS picker (Android SAF / iOS file provider, security-scoped bookmark). ② Setup proves itself: test-file round-trip (write → read → delete) + immediate first full snapshot. ③ After every real save (AD-4 definition): atomic full-snapshot write (temp file + rename; never deltas, never partial), fire-and-forget, writers serialized with at most one queued follow-up — the queued follow-up reads current DB state at execution time (coalesces to latest), never a captured-at-enqueue payload. ④ Post-setup failure is silent, retried at next save; staleness of "Last backup" is the only signal. ⑤ Changing folder: re-run the setup proof against the new folder and write an immediate snapshot there; the old folder's file is left untouched. ⑥ Restore: validate **entirely before any write** (parse + Zod schema + version in the app's explicit supported-version set — newer files reject with `ERR_RESTORE_INVALID` — + `entryCount` must equal `entries.length` + all `entries[].id` values unique) → confirmation gate with count delta → replace, never merge — the replace executes as **one SQLite transaction**, so any failure rolls back and leaves the pre-restore catalog intact → discard persisted draft → write fresh snapshot. Restore holds the single-writer lock for its full duration (gate → replace → draft discard): capture, edit, and draft-persist operations block or abort, and the draft row is written on every field change (debounced ≤ 500 ms) so discarding the row discards the draft. Restore also drains the snapshot-writer queue (in-flight + queued) before the replace and enqueues its fresh snapshot as the final write in the same serialization, so the on-disk backup can never be reverted to pre-restore state by a straggler writer. ⑦ Manual export: current catalog to OS save sheet, works unconfigured, OS owns failure.

### AD-6 — Palate derivation is pure and honest [ADOPTED]

- **Binds:** FR-29–FR-34, NFR-3
- **Prevents:** stale cached claims after edits; fabricated profiles on thin data; threshold numbers leaking into copy
- **Rule:** `packages/domain` pure function `derivePalate(entries) → claims`; reads only, recomputed on every Palate tab focus, never cached, never writes (during async computation the previous result renders — display-only, not a derivation cache). **PATTERN FLOOR = 3** (internal only — never in user-facing copy): no interpretive claim without ≥3 supporting entries, independent floors per subsection. **FULL VIEW = 10**: the only threshold copy may mention. **Observations** (raw counts labeled as counts) always allowed. Leanings compute from flavor-family groupings, not raw tag counts; unset sliders never counted. Tag ids absent from the currently bundled lexicon (retired values, AD-7) are ignored by derivation entirely — no floor support, no leanings, no observations. Budget: < 100 ms at v1 volumes.

### AD-7 — Bundled data artifacts, closed taxonomy [ADOPTED]

- **Binds:** FR-3, FR-5, FR-6, FR-19–FR-28 (taxonomy rendering/editing on detail + edit), NFR-3, NFR-14
- **Prevents:** runtime fetching of reference data; free-text tag drift poisoning derivation; silent migration of old entries
- **Rule:** `distilleries.json`, `flavor-lexicon.json` (starter-10 + 7 families), `origin-options.json` ship as versioned bundled assets. Flavor tags are a closed lexicon (no free-text tags). Entries referencing retired taxonomy values are preserved as-is — never silently migrated (NFR-14). Retired values render verbatim as text, not selectable as chips (PRD OQ-9 default, ratified by Stirling 2026-08-02).

### AD-8 — Design system as project-owned components + tokens [ADOPTED]

- **Binds:** all UI FRs, NFR-7, NFR-12
- **Prevents:** divergent re-implementations of the mode families; raw-pixel drift; aspirational components with no usage
- **Rule:** the 10 WDS DS components — chip-group (5 modes), bipolar slider (3 modes), verdict-selector, text-field, action-bar, global-header, bottom-bar, cta-button, drill-in-header, section-label — are built as project-owned RN components in `packages/ui-native` with the mode matrices in their DS files. Tokens live in `packages/design-tokens` (framework-neutral): 12 color tokens, 9-token spacing scale, 9-token type scale. Uniwind OSS is the styling glue (adopted with the stack's maturity controls: validate against Expo SDK, monorepo discovery, safe areas, release builds). **Dark-first:** the 12-token palette is the dark baseline — no light-mode tokens in v1; amber is scarce; color is never the sole signal (DS hub usage rules apply). Token-names-only: raw dp/pt appears solely as platform constants (44pt/48dp targets, 56dp chrome, 360/480dp breakpoints). Extraction candidates — distillery picker, composite entry row, claim row, radio-row target switch, payload preview bubble, **status-row** — stay page-local until second use.

### AD-9 — Share-out: OS share sheet only, pure composition [ADOPTED]

- **Binds:** FR-35–FR-40, NFR-1
- **Prevents:** a share backend, link generation, attribution creep, target-choice analytics
- **Rule:** the OS share sheet is the sole send path and final target picker. Payload composition is a pure function in `packages/domain` (entry in → text out) from locked templates; the preview bubble is editable per 4.1 and edits are session-local — "byte-identical" binds the final composed text (post-edit) to what the OS sheet receives; payloads never contain notes, price, app name, links, hashtags, or attribution; the flow never writes. `ERR_SHARE_SEND_FAILED` does not exist and must never be added.

### AD-10 — Constitution enforced as dependency policy [ADOPTED]

- **Binds:** FR-49 (about/privacy statement), NFR-1, NFR-2, NFR-3, NFR-4, NFR-10, NFR-13
- **Prevents:** telemetry/ads/social/payment SDKs entering the binary; store privacy labels becoming lies
- **Rule:** zero telemetry — no analytics, crash, or behavioral SDKs (store-provided crash reports only). No auth anywhere. Dependencies are added against an explicit constitution check; CI `dependency-review.yml` gates vulnerability + license. Dependency review cannot see React Native's ambient network globals, so a static gate bans `fetch`, `XMLHttpRequest`, `WebSocket`, and network-capable imports in app code (Biome lint rule/AST check in CI) — AD-1's "no network layer" is enforced, not just conventional. Store privacy labels ("no data collected, no data shared, no tracking") must remain literally true (NFR-10 copy freeze survives by this rule).

### AD-11 — Locked error vocabulary [ADOPTED]

- **Binds:** FR-12, FR-17, FR-22, FR-27, FR-31, FR-40, FR-41, FR-43, FR-48, NFR-9
- **Prevents:** ad-hoc error styles per feature; codes leaking to users; toasts as sole confirmation
- **Rule:** exactly seven internal codes — `ERR_ENTRY_WRITE_FAILED` · `ERR_ENTRY_NOT_FOUND` · `ERR_PALATE_DERIVE_FAILED` · `ERR_SHARE_COMPOSE_FAILED` · `ERR_BACKUP_FAILED` · `ERR_RESTORE_INVALID` · `ERR_STORE_READ_FAILED` (covers the 2.1 catalog read-error state "Couldn't load your record." + Try again; seventh code approved by Stirling 2026-08-02). Never user-visible; users get Quiet Errors (plain language + recovery action, factual and blame-free). Extending the set is a founder-level decision.

### AD-12 — Timestamps and ordering [ADOPTED]

- **Binds:** FR-13, FR-25, FR-48
- **Prevents:** two builders picking different ordering fields; displayed dates drifting on edit
- **Rule:** `logged_at` is set once at save, immutable, displayed. `activity_at` is set at create and at real-change edit saves; it drives catalog ordering only and is never displayed. Ordering: `activity_at` desc, ties by `logged_at` desc, final tiebreak `id` asc (stable across restores). Restored entries keep their stored timestamps from the backup file.

### AD-13 — Navigation contracts: single doorway, re-read, calm state [ADOPTED]

- **Binds:** FR-16, FR-18, FR-21, FR-33, FR-34 (milestone deep link), FR-35, FR-49 (settings door + inventory composition)
- **Prevents:** hidden structured filter state; drill-ins trusting stale passed-in data; deep-link sprawl
- **Rule:** Expo Router. Bottom bar on home-level pages only: Catalog · ＋Log · Palate; Settings is never a tab (⚙ door + two mandated contextual links only). Each drill-in has exactly one primary entry point and receives an entry ID only — it re-reads from the store, never trusts passed values; parents re-read on return. Launch routing: first-ever open → log flow; a persisted draft resumes; otherwise catalog (populated or empty state). Query/scroll state survives in-app navigation, never relaunch. Palate claim taps pass filter state only as visible search text + verdict chip. Catalog search contract (founder-amended, load-bearing for claim taps): live, local, instant substring match across the columns `name_override`, `distillery`, `expression`, `type`, `origin`, flavor-tag **labels**, and `notes` (searching these columns — not only the display name — keeps entries findable by distillery even when an override is set); AND-combined with the verdict filter. Matching is case- and diacritic-insensitive (NFD-normalized, marks stripped, both sides); `LIKE` wildcards are escaped/literal; input is capped at 120 chars (truncated at input, never an error).

### AD-14 — Performance envelope is a requirement, not a hope [ADOPTED]

- **Binds:** NFR-11, FR-1, FR-8, FR-13, FR-25, FR-29
- **Prevents:** architecture choices that cannot meet the felt-speed contract (per-row SQLite opens, unbounded lists, derivation on the UI thread's critical path)
- **Rule:** cold start < 2 s on mid-range hardware; catalog scrolls at 60 fps with 500+ entries — the list is virtualized (FlashList/FlatList, never a plain map); capture < 60 s; single-field edit < 15 s; palate derivation < 100 ms at v1 volumes (AD-6). One long-lived DB connection; repository reads batch; no per-row file or store access in render paths.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Vocabulary | PRD §3 Glossary terms used exactly — Entry, Verdict (Disliked · Fine · Liked · Loved), Spirit Type, Origin, Flavor Tag, Record, Palate, Claim, Observation, Backup Snapshot, Quiet Error, Draft. No synonyms. |
| Entity IDs | UUID per entry, generated locally; IDs never leave the device except inside backup snapshots. |
| Dates | Stored ISO 8601 UTC; formatted at render ("Logged 30 Jul 2026"); relative dates only in the 5.1 status row. |
| Entry naming | Display name = `name_override` if set, else the space-join of present values among [`distillery`, `expression`] ("brand" is editorial shorthand for `distillery`; no brand field exists), else `Untitled {Type}` — derivation at read; the override is the only stored name fact (FR-23 plain-text edit). Clearing the override stores NULL on save: `name_override` is either NULL or a non-empty trimmed string. |
| Unset sliders | Persisted as NULL; never serialized as a neutral midpoint; never counted in derivation. |
| Free-text caps | distillery/expression ≤80; notes ≤ 2000; price ≤ 40; edit-name ≤ 160 chars. Display wraps, never truncates. (PRD OQ-9 defaults, ratified.) |
| Degenerate shares | verdict-only entry: friend/find-similar payloads degrade to type-or-generic category wording; buy target requires at least one of `name_override`, `distillery`, `expression` set — the `Untitled {Type}` fallback does not qualify (disabled with reason). (PRD OQ-9 defaults, ratified.) |
| Validation | Zod at every system boundary (restore import, snapshot write); form input never blocks save. |
| Errors | Internal codes from the locked set of seven; Quiet Error UI only; canceled OS pickers/sheets are never errors. |
| Strings | All user-facing strings externalized from the first commit (EN-only v1); claim/share sentences template-composed. |
| Styling | Token names only; raw values only as platform constants; optical adjustments as annotated token math (`base ± correction`). |
| Components | Check the DS hub before creating any component; extract on second use, never invent. |
| Monorepo hygiene | pnpm workspace, `workspace:*`-only internal deps; single frozen root lockfile; shared base tsconfigs (`packages/config-typescript`); single root Biome config; Turborepo pipeline with explicit task deps + caching; public-entry-point imports only, no deep cross-package imports; no circular dependencies (CI-gated); consistent package scripts/naming. (Adopted 2026-08-03.) |
| Repo security | No secret and no PII (e.g., personal emails) ever enters git history — `.gitignore` patterns, pre-commit + CI scanning, GitHub secret scanning + push protection (GHAS-gated on private repos — deferred-until-public, gitleaks layers compensate), OIDC-only credentials, `noreply` commit identity (repo may go public one day); git authentication via the **Windows Git Credential Manager bridge** — no git credential stored in the devcontainer (2026-08-04); vulnerability scanning (Dependabot — free on private repos; dependency-review + CodeQL — GHAS-gated, deferred-with-trigger, compensated by `pnpm audit` + OSV-Scanner + Semgrep CE; scheduled audits); supply-chain hardening (full-SHA action pinning, frozen lockfile, read-only `GITHUB_TOKEN`, SBOM + provenance, pnpm `onlyBuiltDependencies` + minimum release age); GitHub Free plan — enforcement gaps compensated (agent PR gate, `gh`-gated merge, local hooks, human-controlled `main`), paid/public-only controls deferred-with-trigger. (Adopted 2026-08-03.) |

## Stack

Seed — verified 2026-08-02 against live docs where marked ✓; exact pins land in `package.json` + frozen lockfile at repo init.

| Name | Version |
| --- | --- |
| TypeScript | 7.0.2 exact (7.0 GA ✓) |
| Node.js | Active LTS (24.x as of 2026-08-02), pinned symbolically in devcontainer/CI/.nvmrc |
| pnpm + Corepack | pinned exact; frozen lockfile in CI (Corepack is bundled with Node < 25 — install via `npm i -g corepack` in devcontainer/CI from the next LTS rollover) |
| Turborepo | latest stable at init, pinned exact |
| Expo SDK | 57 (verified current 2026-08-02 ✓), pinned exact at init |
| React Native + Expo Router | per Expo SDK 57 |
| expo-sqlite (SQLCipher via `useSQLCipher`) ✓ | per SDK 57 |
| Drizzle ORM + drizzle-kit (expo-sqlite integration ✓) | pinned exact — **decided 2026-08-05: 0.x stable line, `drizzle-orm@0.45.2` + matching stable drizzle-kit** (1.0 was RC-only at decision time; revisit trigger = 1.0 GA, evaluated as a "large dependency upgrade" per-task PR) |
| Expo SecureStore / FileSystem | per SDK 57 |
| expo-sharing (share sheet + save sheet) | per SDK 57 — required by AD-9/AD-5 export; approved by stack owner 2026-08-02 |
| Zod | latest stable at init, pinned exact |
| Uniwind OSS | pinned exact; maturity controls per AD-8 |
| Biome | latest stable at init, pinned exact |
| jest-expo + React Native Testing Library | per SDK 57 |
| Maestro (mobile E2E) | latest stable at init, pinned exact |
| EAS Build / Submit / Update | release channels, runtime-version compatibility, manual release gate |
| Gas City / OpenCode automation — **separate workstream (2026-08-08)** | implemented separately from the epics in this plan; founder decisions (declarative `city.toml`, tmux runtime, file-based `beads` store, step-per-task transparency, no pre-written integrations — inspiration only) are retained in `epics.md` Additional Requirements; dev tooling only, never app dependencies |
| BMAD Method (`bmad-code-org/BMAD-METHOD`) — dev tooling | modules: core, BMM (AI coding), TEA, CIS + community Infrastructure & DevOps module (`matthew-on-git/bmad-module-infrastructure-devops`, MIT); story execution interleaves BMAD implementation tasks with TEA tasks (ATDD before DEV); Epic 1 tooling stories ATDD'd against observable behavior — no test-design skip in E1 (party-review condition, 2026-08-03); every implementation-step chain ends with a terminal lint/typecheck/format step, issues return to DEV before close (2026-08-05) |
| Devcontainer | BMAD modules installed via devcontainer configuration (features / postCreateCommand) — the toolchain **survives devcontainer rebuilds**; tool secrets host-injected (`remoteEnv`/`containerEnv` `${localEnv:...}`) or read-only host-mounted (`~/.config/gh`) — never in image or repo; per-tool storage documented + Alex-validated; rebuild acceptance includes a no-secret image/filesystem sweep. (Gas City/OpenCode installation belongs to the separate workstream, 2026-08-08.) |
| Manual implementation loop (standing since 2026-08-08) | `_bmad-output/planning-artifacts/implementation-loop-manual.md` — manual combined BMM×TEA loop governing all story implementation (interleave, zero-tolerance, worktrees, batch PRs evaluated by Stirling); carries per-story E1 kickoff prompts; if the separate Gas City workstream later stands up, it adopts this document as its written contract |
| GitHub remote | private repo `github.com/StirlingGoetz/theforgetfuldrinker`, **GitHub Free account**; lean worktree workflow: human-controlled `main` worktree · `integration/<batch>` · short-lived `agent/<task-id>`; local sequential integration (rebase → `--ff-only`); one PR per coherent batch, **evaluated/accepted/rejected by Stirling via the manual loop** (rejection loops back into the implementation loop for remediation — bounded: 3 rejections on one batch escalate to an explicit Stirling decision), merge via `gh` once CI is green (auto-merge where the plan tier permits), rebase-and-merge default; per-task PRs only for sensitive changes; **all** BMM/TEA findings fixed regardless of severity; config validated by the Infrastructure & DevOps lead (Alex), all findings remediated; layered secret **and PII** prevention (pre-commit scan, CI scan, GitHub secret scanning + push protection, OIDC-only credentials, `noreply` commit identity) — full history stays publishable, repo may go public one day; vulnerability scanning (Dependabot · dependency-review · CodeQL · scheduled audits) + supply-chain hardening (full-SHA action pinning, frozen lockfile, read-only `GITHUB_TOKEN`, SBOM + provenance, pnpm `onlyBuiltDependencies` allowlist + minimum release age); GitHub Free constraints: no branch-protection/ruleset/required-check/auto-merge/CODEOWNERS enforcement on private repo — compensating controls (manual-loop PR evaluation gate, merge waits for green CI via `gh`, local hooks, human-controlled `main`), paid/public-only controls documented deferred-with-trigger |

The BMAD toolchain is **development tooling only — never an app dependency**; AD-1/AD-10 (no network layer, constitution dependency policy) bind the app binary and are unaffected. Gas City/OpenCode, when the separate workstream lands, inherit the same dev-tooling-only constraint.

Deferred stack (approved full stack, excluded from v1): Convex, Better Auth, TanStack Start/web, Sentry, PostHog.

## Structural Seed

Repo initialization (git init, RN/Expo/pnpm `.gitignore`, initial commit, GitHub remote — private repo `StirlingGoetz/theforgetfuldrinker`) is part of the Epic-1 repo-init work item — confirmed at epics-and-stories kickoff, 2026-08-03. The seed also lands: `.devcontainer/` configuration installing the BMAD toolchain (core, BMM, TEA, CIS + community Infrastructure & DevOps module) so the tooling survives devcontainer rebuilds; the monorepo-hygiene and repo-security conventions (see Consistency Conventions); and the secret/PII-prevention and supply-chain-hardening layers (pre-commit secret+PII scanning hook, CI scans, GitHub secret scanning + push protection (GHAS-gated on private repos, deferred-until-public, gitleaks compensates), OIDC-only credentials, `noreply` commit identity, Dependabot/dependency-review/CodeQL (dependency-review + CodeQL GHAS-gated, compensated by `pnpm audit` + OSV-Scanner + Semgrep CE), full-SHA action pinning, pnpm `onlyBuiltDependencies` + minimum release age) — configured for the GitHub Free plan's actual capabilities, with compensating controls where private-repo enforcement is unavailable. Git/GitHub configuration is then validated by the Infrastructure & DevOps lead (Alex), with every finding remediated before implementation proceeds — the repo's full history must stay publishable in case it is made public one day (confirmed 2026-08-03).

```text
forgetfuldrinker/
  apps/
    mobile/
      app/                    # Expo Router routes
        (tabs)/catalog        # 2.1 — root tab
        (tabs)/palate         # 3.1
        log/new               # 1.1
        entry/[id]/           # 2.2 · edit (2.3) · share (4.1)
        settings              # 5.1 drill-in
      src/
        data/                 # drizzle schema, migrations, repository, expo-sqlite wiring
        services/backup/      # AD-5 engine: permission, snapshot writer, restore
        assets/data/          # distilleries.json · flavor-lexicon.json · origin-options.json
  packages/
    domain/                   # pure: entry naming · derivePalate · share composition · backup (de)serialize
    validation/               # zod: entry, backup snapshot, taxonomy
    design-tokens/            # 12 color · 9 spacing · 9 type
    ui-native/                # the 10 DS components (project-owned)
    config-typescript/
    test-utils/
```

Route paths above are seeded from the page specs and confirmed by Stirling 2026-08-02.

```mermaid
erDiagram
  entries {
    uuid id PK
    text type
    text distillery "nullable"
    text expression "nullable"
    text name_override "nullable; FR-23 edit"
    text origin "nullable"
    json flavor_tags "tag ids[]"
    real slider_sweet_dry "NULL = unset"
    real slider_light_full "NULL = unset"
    real slider_smooth_punchy "NULL = unset"
    text verdict "disliked|fine|liked|loved"
    text notes "nullable"
    text price_paid "nullable"
    text logged_at "ISO 8601, immutable"
    text activity_at "ISO 8601, ordering only"
  }
  draft {
    int id PK "singleton row = 1"
    json draft_entry "partial entry shape"
    text updated_at
  }
  meta {
    text key PK
    text value "backup folder ref · last backup at · milestone dismissed · taxonomy versions"
  }
```

Backup snapshot (plain file, no password — FR-45): versioned JSON document `{ format: "forgetfuldrinker-backup", version, exportedAt, entryCount, entries[] }`, Zod-validated at restore; written temp-then-rename.

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| 4.1 Log Flow (FR-1–12) | `app/log/new` + `src/data` draft row | AD-3, AD-4, AD-7, AD-11 |
| 4.2 Catalog (FR-13–18) | `app/(tabs)/catalog` + repository | AD-12, AD-13, AD-11 |
| 4.3 Entry Detail (FR-19–22) | `app/entry/[id]` | AD-13, AD-7, AD-11 |
| 4.4 Edit Entry (FR-23–28) | `app/entry/[id]/edit` | AD-4, AD-12, AD-11, AD-7 |
| 4.5 Your Palate (FR-29–34) | `app/(tabs)/palate` + `domain/derivePalate` | AD-6, AD-13 |
| 4.6 Share-Out (FR-35–40) | `app/entry/[id]/share` + `domain` composition | AD-9, AD-11 |
| 4.7 Settings / Data (FR-41–49) | `app/settings` + `src/services/backup` | AD-5, AD-3, AD-11, AD-13, AD-10 |
| Constitution (NFR-1–4, 10, 13) | dependency policy + CI | AD-1, AD-10 |
| Design system (NFR-7, 12) | `packages/design-tokens`, `packages/ui-native` | AD-8 |

## Deferred

| Decision | Why it can wait |
| --- | --- |
| Convex backend, accounts (Better Auth), sync/**outbox** | PRD §8.2: re-enters only if adoption signal justifies multi-device sync; v1 is single-device single-writer. (Stack-line mention of outbox resolved toward the later, binding PRD — ratified by Stirling 2026-08-02.) |
| TanStack Start web app / Vercel | No web surface job defined (F3). |
| Sentry / PostHog | Zero telemetry is a product feature; explicit re-decision required. |
| Direct Drive/iCloud backup APIs | Only if share-sheet export proves inadequate. |
| Push, email, calendar | Permanently out barring fundamental scope change. |
| Tablet layouts | Phone-only v1; 480dp column degrades gracefully (OQ-1). |
| Localization beyond EN | Additive by construction (strings externalized, template-composed copy). |
| Delete, version history, photos/ABV fields | Specified against by name in v1. |
| Peat-level / cask-type secondary filters | PRD §8.2: future version (brief addendum caveat); flavor taxonomy stays single-axis. |
| Distillery picker / claim row / status row promotion | DS extraction candidates — promote on second use (OQ-6). |
| Store name / ASO | Launch prep. |

## Open Questions

| # | Question | Revisit |
| --- | --- | --- |
| OQ-4 | Backup permission mechanics unproven: SAF persisted URI + iOS security-scoped bookmark lifetimes, revocation handling; atomic write on provider folders. Riskiest area in v1 — setup-time test-file round-trip is the required proof. | First development build (owner: architect/dev) |
| OQ-2 | `color-text-disabled` (~3.2:1) real-device contrast on OLED + night shift; fallback `#7D6F61` recorded. | First development build |
| OQ-8 | Per-platform share-sheet and document-picker verification (share-out, export, restore). | Beta on both platforms |
| OQ-5 | Data artifact contents compiled from open sources at build (distillery coverage targets, per-family tag lists, final origin option lists). | Asset-generation phase |
