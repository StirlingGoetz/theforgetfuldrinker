---
baseline_commit: 045b9d2
---

# Story 2.5: Bundled Data Artifacts

Status: ready-for-dev

## Story

As a user,
I want distillery, origin, and flavor options available instantly with no connection,
so that logging works fully offline from the very first launch.

*(verbatim — epics.md:633–635)*

## Acceptance Criteria

1. **Given** the validation package and the store's `meta` table
   **When** the three artifacts are compiled from open sources
   **Then** `distilleries.json` (type-tagged), `flavor-lexicon.json` (contents locked per PRD §3 "Flavor Tag": starter-10 Smoke · Vanilla · Caramel · Honey · Citrus · Apple & Pear · Tropical Fruit · Dried Fruit · Spice · Oak, plus the 7 families Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain — frozen; schema test asserts the locked sets), and `origin-options.json` (keyed to Spirit Type per the Glossary taxonomy, including the pre-selected country mapping for Irish/Japanese/Canadian types) exist in `apps/mobile/src/assets/data`, each carrying a version field and validated at load by Zod schemas in `packages/validation`
   **And** a malformed artifact fails closed through the Quiet Error path — never a crash

2. **Given** the artifacts exist
   **When** the versioning and retirement contract is exercised
   **Then** taxonomy versions are recorded in the `meta` table, a retired-value fixture renders verbatim-as-text and is ignored by derivation (contract test), and adding a value without a version bump fails a CI check
   **And** artifact load performs zero network access (Biome network ban + test) and all imports go through public entry points

**Out of scope:** picker/chip UI consuming these artifacts (E3), palate derivation (E5).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — artifact schema-validation, taxonomy-structure, and retirement-contract tests exist and fail before the artifacts are compiled.

*(ACs + out-of-scope + interleave verbatim — epics.md:641–653)*

## Tasks / Subtasks

- [ ] Task 1 (interleave): ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4, TEA fresh sessions; DEV starts only on red evidence)
  - [ ] Schema-validation family red: locked-set schema asserts + malformed-artifact fail-closed arms (§Test-design inputs)
  - [ ] Taxonomy-structure family red: origin-options keying/pre-selection arms · flavor structure arms (family integrity, per-family non-vacuity floor) · distillery type-tagging arms
  - [ ] Retirement-contract family red: retired-fixture verbatim-resolution arm + derivation-ignore pin-down (§Versioning & retirement contract) · meta-recording arms · version-bump gate arms incl. the planted-drift anti-rot selftest
- [ ] Task 2 (AC1 Then): `packages/validation` taxonomy schemas — Zod schemas for all three artifacts asserting the locked sets exactly; required `version` field; public-entry exports; zod declared dependency per D-25-1; purity gate green under the ratified narrowing
- [ ] Task 3 (AC1 Then, OQ-5): compile the three artifacts into `apps/mobile/src/assets/data/` from open sources — type-tagged distilleries · starter-10 + 7 families with per-family members · origin options for all ten Spirit Type keys incl. pre-selected countries; each carries `version: 1` + provenance (`meta.sources`)
- [ ] Task 4 (AC1 And): loader + boot-time validation mount — app-internal loader validates via the `packages/validation` public entry and returns a typed failure (never throws into the app); root `_layout.tsx` composition per D-25-2; fail-closed Quiet Error journey per D-25-3
- [ ] Task 5 (AC2 Then): versioning & retirement contract — device-local `meta` recording per D-25-4 · retired marker + resolution helpers in `packages/validation` per D-25-5 · version-integrity CI gate + baseline fixture per D-25-6
- [ ] Task 6 (AC2 And): zero-network + public-entry-point proofs — loader import-surface arm; existing gates green over the delta; validation imports via package root only
- [ ] Task 7: Repo end-to-end + docs + terminal step (loop canon) — truncated wrappers (`scripts/dev/test-{unit,integration}.sh`), Biome lint/format, typecheck, turbo build `--force`, scope-gate battery; gate inventory rows in `docs/ci-cd.md`/`docs/monorepo.md`; any new harness named explicitly in `ci.yml` (2.1/2.2 lesson)

## Dev Notes

### Spine rows touched (cite-for-review checklist)

- **AD-7 — Bundled data artifacts, closed taxonomy [ADOPTED] (spine:101–105)** — THE spine row this story exists for; full rule in §Requirements grounding.
- AD-1 (no network layer — artifact load is bundled-bytes only; AC2 And), AD-2 (monorepo shape — no new packages; `apps/mobile`-internal loader + `packages/validation` schemas only), AD-6 (palate purity — the retirement clause "Tag ids absent from the currently bundled lexicon … are ignored by derivation entirely" is pinned here and implemented in E5 against this story's fixtures), Consistency Conventions (Vocabulary exact terms · Validation "Zod at every system boundary" spine:160 · Errors locked set + Quiet Error UI only · Monorepo hygiene — public-entry imports, frozen lockfile, no circulars), Stack (zod pinned exact per the ratified narrowing D-25-1; jest-expo + RNTL render lane; Biome; Turborepo pipeline), Structural Seed (`assets/data/` spine:216 · `validation # zod: … taxonomy` spine:219).
- Addendum §A (CI/security posture): no integrations (SDK-free) · Zod at every validation boundary · CI inventory — the new version-integrity gate joins it named explicitly · terminal lint/typecheck/format ruling binds this chain.

### Requirements grounding (verbatim source text the ACs rest on)

- **FR-3** (epics.md:26): "Distillery/brand selection from bundled offline data — optional pick from bundled, type-filtered `distilleries.json`; own-record distilleries pinned on top; type-to-filter; 'Other' opens inline free text ≤80 chars; works at zero connectivity."
- **FR-5** (epics.md:30): "Adaptive origin selection — option set keyed to Spirit Type per Glossary taxonomy (`origin-options.json`); pre-selected country for Irish/Japanese/Canadian types; re-tap deselects."
- **FR-6** (epics.md:32): "Closed-lexicon flavor tagging — multi-select from locked lexicon (`flavor-lexicon.json`); starter-10 chips by default with '(+ more)' revealing 7 families inline; no selection limit; selected chips show filled state + ✓ glyph; no free-text tags."
- **NFR-3** (epics.md:126): "Offline-always — every screen fully functional at zero connectivity; no loading state ever waits on a network; no pull-to-refresh; distillery list bundled; all derivation local."
- **NFR-9** (epics.md:138): locked seven internal codes, never user-visible; users see Quiet Errors; "extending the set is a founder-level decision" — binds D-25-3.
- **NFR-14** (epics.md:148): "…entries saved under older taxonomy versions preserved as-is, never silently migrated."
- **Bundled data artifacts (Additional Requirements)** (epics.md:159): "versioned `distilleries.json`, `flavor-lexicon.json` (starter-10 + 7 families), `origin-options.json` in `apps/mobile/src/assets/data`; closed taxonomy; retired values preserved and rendered verbatim-as-text, ignored by derivation. (AD-7, OQ-5)"
- **Consistency conventions** (epics.md:166 / spine:160): "Zod at every system boundary" · free-text caps · UUID/ISO-8601 conventions.
- **PRD §3 Glossary** (prd.md:113–129): Spirit Type enum + expandable set (113) · Origin adaptive sets incl. pre-selected country rule (117) · Flavor Tag closed lexicon starter-10 + 7 families (118) · Quiet Error definition (129).
- **AD-6 retirement clause** (spine:99): "Tag ids absent from the currently bundled lexicon (retired values, AD-7) are ignored by derivation entirely — no floor support, no leanings, no observations."
- **OQ-5** (spine:297): "Data artifact contents compiled from open sources at build (distillery coverage targets, per-family tag lists, final origin option lists). Revisit: Asset-generation phase" — this story IS that phase.
- Addendum §E (addendum.md:86–92): SWRI wheel + Cadwallader lexicon research basis · "plain-language chip faces carry real-vocabulary subtitles … in `flavor-lexicon.json`; industry vocabulary stays invisible in v1 UI" · origin naming rule "type names the liquid, origin names the place". Addendum §C:68 (lexicon reversal row): 8 starters → 10 (+Honey, +Apple & Pear, +Tropical Fruit; Leather/Pepper demoted to families).
- **Story 2.3 forward-consumer contract** (its spec §forward-consumers): "2.5 bundled data | `meta` table exists; taxonomy versions recorded in `meta` (device-local key)".

### Locked taxonomy sets (FROZEN — schema tests assert these exactly)

| Artifact | Locked set (exact values, order-insensitive membership asserts) |
|---|---|
| `flavor-lexicon.json` — starter-10 | Smoke · Vanilla · Caramel · Honey · Citrus · Apple & Pear · Tropical Fruit · Dried Fruit · Spice · Oak (PRD §3:118, frozen per AC1; addendum §C:68) |
| `flavor-lexicon.json` — 7 families | Sweet · Fruit · Spice & Herbal · Floral & Green · Smoke & Earth · Aged & Woody · Grain (closed family enum; every tag carries exactly one family; starter tags are members of a family too) |
| `origin-options.json` — Spirit Type keys (all ten, none missing/extra) | scotch · bourbon · rye · rum · irish · other + expandable american_single_malt · japanese · canadian · world_whisky (PRD §3:113; wire identifiers DEV-final within these values' semantics) |
| `origin-options.json` — per-type sets (Glossary :117 verbatim content) | scotch → kind region, options exactly Islay · Speyside · Highlands · Lowlands · Campbeltown · Islands · bourbon/rye/americian_single_malt → kind style, options exactly bourbon · rye · Tennessee (optional pick; founder-ruled 2026-08-02 — a style picker, not a region/state picker) · rum → country options Jamaica · Barbados · Guyana · Martinique · Venezuela · Panama + Other, plus the "Agricole" style chip (glossary verbatim) |
| `origin-options.json` — pre-selected mapping (AC1 named clause) | irish → **Ireland** · japanese → **Japan** · canadian → **Canada**; each changeable = options include the pre-selection + ≥1 alternative + Other (alternatives DEV-curated from open sources, recorded at close; D-24-style pin: the three country names above are asserted exactly by tests) |
| `origin-options.json` — world_whisky/other | kind free / `freeText: true`, empty options array — glossary "World/Other → free country choice"; the closed taxonomy closes the TYPE enum and each type's set shape, while these two types' values stay open BY GLOSSARY RULE (recorded tension-resolution; E3.4 renders free entry) |
| `distilleries.json` — tagging | every record carries non-empty `types` ⊆ the ten-key Spirit Type enum (FR-2/FR-3 type-to-filter); names non-empty trimmed strings; content open-ended by design (OQ-5) |

**Per-family non-vacuity floor (recorded decision):** each of the 7 families ships ≥2 members in v1 — "(+ more)" revealing an empty family would be a broken FR-6 expansion, and a zero-member corpus arm is vacuous (no-false-green canon). Member counts are compiled content (OQ-5), recorded per family at close.

### Content compiled from open sources (OQ-5 judgment areas — not frozen)

- Distillery coverage: representative per-type lists compiled from open sources (e.g. Wikipedia distillery/regional lists, public industry registries); no numeric floor is pinned by the PRD — DEV records per-type counts + source list at close; spine OQ-5 revisit note stands for post-launch tuning.
- Per-family tag members beyond starter overlap: grounded in the addendum §E research basis (SWRI wheel categories · Cadwallader axes); industry vocabulary stays invisible in v1 UI — chip faces are plain language with real-vocabulary subtitles where the source warrants (e.g. "Funky (overripe fruit)").
- Provenance: each artifact carries `meta.sources` (open-source attribution strings) at top level alongside `version`; DEV's compile session records what was used in this file's Change Log.

### Versioning & retirement contract (AC2 — pinned decisions)

- **Version field:** every artifact carries a top-level integer `version ≥ 1` (v1 at first compile); the Zod schemas require it (schema-validation family).
- **D-25-4 — taxonomy versions in `meta` (device-local).** The store's `meta` seam (2.3) records per-artifact versions under one device-local key — proposed name `taxonomy_versions`, value a JSON map `{ "distilleries": <v>, "flavorLexicon": <v>, "originOptions": <v> }`; key NAME is DEV-final within the device-local class (D-24-1 precedent), the class itself is founder-ruled 2026-08-05 via the 2.3 registry split: record-owned values travel in backup snapshots, **device-local never travels** — taxonomy versions are device-local. Written by the boot composition after successful validation, upsert-on-change only (second boot with unchanged versions = no writes; `META_SEED_ROWS` stays `[]` byte-identical — consumer keys are created at runtime, exactly as 2.3's meta.ts header anticipates: "consumer keys are their owning stories' to create (2.5 taxonomy versions …)").
- **D-25-5 — retirement mechanism + helper placement.** Artifact schemas support an optional per-value `retired` marker; v1 ships with ZERO retired values (the contract is the mechanism, not a v1 population). Resolution helpers live in `packages/validation`'s public entry (pure, plain-node testable): active-set projection + ID→label resolution that covers ACTIVE and RETIRED ids alike — so E3 chips render only the active set, detail/edit renders retired references verbatim-as-text (AD-7/OQ-9 ratified default), and **E5's `derivePalate` consumes the same helper to ignore retired ids entirely (AD-6)** — that derivation-ignore arm lands with E5 against this story's fixture data; 2.5 pins the rule + ships the fixture, it does not implement derivation (out of scope). Placement rationale: spine Structural Seed assigns "taxonomy" to `packages/validation`; no domain-package edit is needed at 2.5 (AD-2 second-use discipline untouched).
- **D-25-6 — version-integrity CI gate (AC2's "adding a value without a version bump fails a CI check").** New fixture-driven gate under `scripts/gates/` (name DEV-final, e.g. `check-taxonomy-version.sh`) comparing each artifact's content fingerprint against a checked-in per-version baseline (`{artifact → {version → sha256}}` fixture committed alongside the v1 artifacts): content changed under an unchanged version = RED naming artifact+version; a declared version absent from the baseline = RED until its row lands in the same change (a legitimate bump adds the new baseline row with it). Non-vacuous per canon: empty/missing baseline is a NAMED red, counters printed. The gate carries a planted-drift selftest fixture (anti-rot arm — 2.4's extractor precedent). Wired into `ci.yml`'s Quality job explicitly named (the 2.1/2.2 wiring lesson) and auto-picked by `scripts/check-all.sh`.

### Boot-time validation mount + error vocabulary (AC1 And — decisions, flagged for close visibility)

- **D-25-2 — artifacts validate at app boot.** Root `_layout.tsx` composition extends 2.4's boot chain: `initStore()` → `{ok}` then validate all three artifacts via the loader → record taxonomy versions in `meta` (on change, D-25-4) → launch decision → `router.replace`; while in flight the bare app background renders — NO spinner/splash/account wall anywhere (FR-1 absolute; validation is bundled-bytes + Zod = milliseconds). Rationale: NFR-3 "distillery list bundled" + the user story's "available instantly … from the very first launch" make boot-time availability deterministic before E3's picker consumes it, and 2.3/2.4 party dissent precedent binds ("machinery-proven ≠ user-journey-proven until mounted").
- **D-25-3 — malformed-artifact failure class: NEW internal error code (flagged to Stirling).** No member of the locked seven codes names this condition; reusing `ERR_STORE_READ_FAILED` + 2.3's seeded "Couldn't load your record." copy would falsify NFR-10 literal truth for a reference-data failure. Decision recorded per the D-24-1 pattern: introduce **one** new internal code — proposed `ERR_TAXONOMY_LOAD_FAILED` (name DEV-final) + one additive externalized string key for the journey copy (voice rules bind; proposed sense "the app couldn't load its built-in reference data." + [Try again]; text DEV-final). The journey = 2.2's full-page `QuietError` with retry re-invoking validation only (store already initialized — no re-init), mounted where D-25-2 places the failure surface; never a blank page, never a crash (AD-11/UX-DR8). **NFR-9: "extending the set is a founder-level decision" → this extension goes to Stirling at step-10 close / merge ruling.** Recorded fallback if not ratified: reuse `ERR_STORE_READ_FAILED` + 2.3's journey verbatim, with the NFR-10 literal-truth tension carried as a named open item (Stirling's call either way — recorded, never silent).

### What this story consumes (2.2/2.3/1.x contracts — reference, do not re-verify)

- **2.2** (`2-2-…infrastructure.md`): `QuietError` component (full-page/inline variants; `message` + one `{label,onPress}` action; NO `code` prop — codes never rendered); locked seven codes at `packages/domain/src/errors.ts`; the strings scaffold `apps/mobile/src/strings/en.ts` with voice/content sweep tests that auto-cover additive keys. The frozen 2.2 seeded cells are untouched (NFR-10) — this story ADDS keys only (§Copy obligations).
- **2.3** (`2-3-…store-schema.md`): store machinery under `apps/mobile/src/data/` — `initStore()` fail-closed `{ok:false, code: ERR_STORE_READ_FAILED}`, `StoreRuntime` (long-lived connection · `meta` get/set seam with PK upsert discipline + injected exec/query seams for L1 recording-double suites · single-writer queue), `StoreInitFailureView` (the journey template D-25-3 copies); `META_SEED_ROWS: []`; the registry ownership split documented at schema.ts; EAS development build required (SQLCipher — never Expo Go).
- **1.x gate canon**: gates are bash wrapper + `.mjs`/stdlib lib under `scripts/gates/`, fixture-driven, `VIOLATION:` per offender, non-zero exit, non-vacuous counters, optional `[target-root]`; any NEW harness named explicitly in `ci.yml`. The purity narrowing (retro action #2, done 2026-08-15) is ratified and shipped — §Verified environment facts.

### Copy obligations (strings)

- Additive keys only via the existing `src/strings/en.ts` scaffold; voice rules ×4 + content sweep auto-cover new keys (2.2 machinery); frozen 2.2 cells byte-untouched (NFR-10).
- If D-25-3 lands as ratified: one new key for the taxonomy-journey copy (+ its retry action label). If the fallback is ruled: zero new keys (the journey reuses `errorStoreRead` + "Try again" verbatim) — TEA/DEV branch the arms on the ruling; both shapes are pinned so neither surprises step 3.

### Verified environment facts (verified 2026-08-25 UTC against worktree base `045b9d2` = origin/main, tree clean)

- `packages/validation` is a placeholder: public entry exports only `PACKAGE_NAME`; its own comment defers "Zod boundary schemas (entry, backup snapshot, taxonomy)" to Epic 2 and points at the purity narrowing; package.json has NO zod dependency. This story is the package's first real content — **only the three taxonomy schema families land here**; `entry` + `backup-snapshot` schema files belong to their owning stories (E3/E7) and are NOT scoped in.
- `zod@3.25.76` is ALREADY resolved in the frozen `pnpm-lock.yaml` as a transitive of the apps/mobile expo tree — declaring it directly reuses the exact version (promotion, not new resolution); lockfile diff stays minimal; frozen-lockfile + supply-chain ratchet gates apply unchanged (the entry's age was policy-clean at every prior audit).
- `apps/mobile/package.json` workspace deps include design-tokens/domain/ui-native but NOT `@forgetfuldrinker/validation` — this story adds it.
- `apps/mobile/src/assets/` does not exist at base — the Structural Seed line (spine:216) is unmaterialized; creating it is THIS story's job, not a variance (§Project Structure Notes).
- `meta.ts` header (base bytes): "consumer keys are their owning stories' to create (**2.5 taxonomy versions**, 5.5/FR-34 milestone flag, 7.x backup bookkeeping — per the founder-ruled ownership split documented at schema.ts)" · `META_SEED_ROWS: []`.
- Purity gate state (ratified narrowing): `check-purity.mjs` allows npm packages declared in the package's OWN `package.json` `dependencies` (exact or subpath); Expo/RN class categorically banned; undeclared named; fixtures `purity-declared-{clean,bad}` + test-purity 9/9 PASS; decision record `docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`; notes at `docs/monorepo.md`:118,147 and sprint-status action item #2 (`status: done`, "Zod imports legal from Story 2.5 on").
- Network ban (AD-1) double mechanism at base: Biome `noRestrictedImports` error-level over `apps/**/*` + `packages/*/src/**/*` (axios · node-fetch · undici · cross-fetch · got · node:http/https/net/dgram/tls · http/https/net/dgram/tls · ws) AND `scripts/gates/check-network-ban.sh` scanning `fetch(` / `new XMLHttpRequest(` / `new WebSocket(` + import names over SOURCE extensions only (`.ts/.tsx/.mts/.cts/.js/.jsx/.mjs/.cjs` — JSON data files are NOT in the scanned set, verified at `scan.mjs:297`). Content discipline regardless: artifact contents carry no URLs/network literals.
- `ci.yml` Quality job runs the gate loop + network-ban + maestro-tripwire + `test-store-key-sweep.sh` + `check-no-secrets.sh`; the 2.3 wiring comment marks where named harnesses join ("auto-picked by scripts/check-all.sh locally too").
- Shared base tsconfig already carries `resolveJsonModule: true` (Metro static JSON imports are first-class; no config touch needed).

### Architecture compliance

- Dependency rule (spine invariants): arrows point down only — `apps/mobile` → `@forgetfuldrinker/validation` via its PUBLIC entry (`./src/index.ts`; deep imports banned by `check-import-boundaries.sh`); `packages/validation` imports nothing but zod + node builtins (purity gate, narrowed rule).
- No new packages (AD-2 — `check-skeleton-shape.sh` enforces the exact package set): loader is app-internal under the existing `src/data/`; schemas/helpers live in the seeded `packages/validation`.
- AD-1: no network surface added — artifacts are static Metro imports of bundled JSON; zero runtime I/O beyond the app bundle.

### Testing standards (repo canon — unchanged from 2.1–2.4)

- Node tests: `node --test` (TS type-stripping, Node 24), `*.test.ts` colocated, `node:assert/strict`; non-vacuous (counters printed; empty corpus = RED naming the emptiness — no-false-green canon).
- Render tests: jest-expo + RNTL under `apps/mobile`, explicit `@jest/globals`; behavior assertions (labels, roles, visibility), never snapshots; mocked arms labeled unit-level. Native-only behavior needs a host-emulator lane per E2E economics — see §Test-design inputs (no new L3 arm is owed by this story).
- Gates: bash wrapper + `.mjs`/stdlib lib under `scripts/gates/`, fixture-driven, `VIOLATION:` per offender, non-zero exit, non-vacuous; any NEW harness named explicitly in `ci.yml`.
- ATDD order contractual (loop §3 step 4): red scaffolds proven failing BEFORE any implementation; the interleave contract names this story's three families.

### Test-design inputs for loop step 3 (TEA, story-scoped)

- **P0 — AC1 schema-validation family:** locked-set asserts exactly as tabled in §Locked taxonomy sets (starter-10 labels · 7-family enum + per-tag family integrity · ten type keys exact · scotch six regions · bourbon/rye/malt style trio verbatim incl. Tennessee · rum set + "Agricole" chip · irish/japanese/canadian pre-selected = Ireland/Japan/Canada asserted by name); `version` required int ≥1 in all three schemas; **malformed-fail-closed arms** — one planted defect per artifact (bad shape / missing version / off-enum value) → loader returns the typed failure, never throws; L2 RNTL arm: boot composition with a malformed artifact renders the full-page Quiet Error journey (retry action present) and NO route mounts.
- **P0 — AC1 taxonomy-structure family:** origin-options keying (no missing/extra type keys; per-type `kind` shape); pre-selection presence + changeability (options ⊇ {pre-selected, ≥1 alternative, Other}); world_whisky/other free-text markers; flavor: starter set exactly the pinned 10 (no more, no less) · every tag family ∈ enum · **per-family member count ≥2** (§Locked sets floor); distilleries: non-empty corpus, `types` ⊆ enum on every record.
- **P0 — AC2 retirement-contract family:** v1 sanity = zero retired values; planted-retired fixture (a lexicon variant marking one tag retired) → resolution helper returns the verbatim label for that id AND the active-set projection excludes it (L1 pure-node against `packages/validation`); meta-recording arms (recording-double pattern per 2.3): boot writes the device-local key when absent/changed, second boot no-op; value parses to the version map; **derivation-ignore = E5-owned arm pinned here** — the fixture data this story ships is its input; 2.5 does not build `derivePalate` (out of scope) and TEA records that pin in the design doc.
- **P0 — AC2 version-bump gate arms:** planted content edit under unchanged version → RED naming artifact+version; legitimate bump = new baseline row in the same change → GREEN; empty/missing baseline fixture = NAMED vacuity red; anti-rot selftest (a drifted baseline pair must bite).
- **P0 — AC2 And zero-network + public entry:** loader import-surface scan (no network-capable specifier — three-guarded per no-false-green: haystack proven non-empty first, needles unique to banned names, no self-match); `check-network-ban` + Biome rc=0 over the delta; app imports `@forgetfuldrinker/validation` via package root only (L1 arm + import-boundaries gate).
- **P1:** retry journey re-validates without store re-init · baseline/selftest non-vacuity suite · lockfile/manifest diff minimal + frozen-lockfile green · additive strings pass the externalized sweep + voice/content tests · scope-gate battery green pre/post (skeleton shape unchanged — no new package).
- **Levels:** L1 pure node (schemas, helpers, loader with injected JSON, meta semantics via recording doubles) · L2 jest-expo/RNTL (boot composition mount + failure journey; colocated per the 2.4 lane pattern) · L3 native: **no new arm owed** — the zero-connectivity guarantee is structural (static bundle + import-surface proof), and host-emulator economics stay with 2.6's harness story; TEA confirms/records in the design doc.

### Previous-story intelligence (1.x–2.4 — applied here)

- **1.x:** gate canon + wiring lesson (new harness named explicitly in `ci.yml`) · purity narrowing ratified and shipped (consume the rule, don't re-litigate; DR + fixtures are the record) · network-ban double mechanism with its verified scope.
- **2.1:** public-surface exactness precedent (`CONTRACT_EXPORTS` smoke on ui-native) — an analogous export-exactness arm for `packages/validation`'s new taxonomy surface is a step-3 option, not owed.
- **2.2:** QuietError contract (no code prop; message + one action) · strings scaffold auto-sweeps additive keys · frozen cells untouched (NFR-10).
- **2.3:** meta seam upsert discipline + injected-seam L1 pattern · `META_SEED_ROWS: []` byte-preserved (D-25-4 adds a runtime consumer key, not a seed row — D-24-1's exact shape) · StoreInitFailureView as the journey template · party dissent "machinery-proven ≠ user-journey-proven" closed here by the boot mount.
- **2.4:** the boot composition being extended (initStore → launch decision → replace; bare background in flight; SafeAreaProvider at root — this story adds no chrome) · D-24-1 device-local registry extension + close-flagging pattern (copied for D-25-3/D-25-4) · record-shape self-check canon (exactly ONE Completion Notes List / one File List, counted at heading level) · checkbox-reality (no `[x]` without evidence; nothing completed left unchecked) · L3 E2E economics (host-emulator-primary; no new native lane owed).

### Project Structure Notes

- Seed-aligned: `apps/mobile/src/assets/data/` created per Structural Seed spine:216 (unmaterialized at base — this story lands it, not a variance); `src/data/` gains the thin loader module (app-internal additive file, no new package — AD-2); `packages/validation/src/` gains the taxonomy schema/helper modules beside its placeholder entry; NO other tree changes.
- Detected variances at step 2: none.

### Worktree & loop bookkeeping

- Loop step 2 of §3 on worktree `.worktrees/agent-E2-S5` (branch `agent/E2-S5`, base `045b9d2` = origin/main, verified clean by this spawn). This file is the ONLY artifact created by step 2; it is committed to `agent/E2-S5` and the branch pushed to origin per this loop's dispatch convention — **recorded deviation from the Story-2.3-generation "no commit at step 2" line** (the 2.3-generation spec files first committed at their step-5 record commit; this dispatch expressly requires the spec on the branch so the loop record rides the eventual PR) — same recorded-deviation pattern as the 2.4 spec's bookkeeping line.
- TEA (steps 3–4) and DEV (5+) run in fresh subagent sessions on this same worktree; nothing durable lives in conversations (loop §3A.3).
- **`sprint-status.yaml` is NOT touched by this step.** The create-story workflow's legacy status write (`backlog → ready-for-dev`) is consciously overridden by the loop contract (§3A clause 3 — state lives in artifacts; status writes happen post-merge) and by dispatch hard constraint #1. Intended transitions recorded here for application by the merge-execution spawn: `2-5-bundled-data-artifacts: backlog → done` (staged at step 10 (d) per loop canon; legal, never a downgrade); `epic-2` stays `in-progress` (`2-6` remains `backlog` — the epic's `done` is owed only when all its stories reach `done`); the `action_items` block preserved verbatim. Verified at this spawn against the branch's tracked copy: `epic-2: in-progress`, `2-5-bundled-data-artifacts: backlog`.
- Secrets (§4): a doc artifact implicates no credentials; commit identity = noreply (`StirlingGoetz@users.noreply.github.com` — verified). No source/test/config code is written at step 2.
- Probe-hygiene registration (step-1 precondition event, 2026-08-25 UTC): `git fetch origin` surfaced unregistered remote-side foreign state — new dependabot bot branches `origin/dependabot/github_actions/github/codeql-action/{analyze,init}-4.37.8` and forced updates on two `origin/dependabot/npm_and_yarn/*` batches (dev-tooling dae6969→710db5f; react 34bf4e9→24d8d6e). Bot-initiated, no collision with this loop's evidence surface (main unchanged both sides); registered per manual §3 probe hygiene; read-only observation.
- DOX pass: no-op — root `AGENTS.md` declares no child AGENTS.md and a record-only artifact edit creates no durable boundary (2.4 close-chain precedent, its step-7/8/10a records).

### Dev-Log (loop-execution deviations — orchestrator engine/session incidents, NOT story defects; verbatim; carried to the merge-packet field (vi))

- *(none at step 2)*

### References

- Story 2.5 entry + ACs + interleave contract (epics.md lines 631–653) · requirements inventory FR-3:26 · FR-5:30 · FR-6:32 · NFR-3:126 · NFR-9:138 · NFR-14:148 · Bundled data artifacts (Additional Requirements):159 · Consistency conventions:166 [Source: `_bmad-output/planning-artifacts/epics.md`]
- AD-7 (spine:101–105) · AD-6 retirement clause (:99) · AD-1 (:65–69) · AD-2 (:71–75) · Invariants dependency rule (:38–63) · Consistency Conventions (:149–166, esp. Validation :160) · Stack (zod row :184) · Structural Seed (`assets/data/` :216 · `validation # zod: … taxonomy` :219 · meta ER :252–255) · OQ-5 (:297) [Source: `_bmad-output/planning-artifacts/architecture/architecture-forgetfuldrinker-2026-08-02/ARCHITECTURE-SPINE.md`]
- PRD §3 Glossary (Spirit Type :113 · Origin :117 · Flavor Tag :118 · Quiet Error :129) + FR-5/FR-6 feature text (:181–196) [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/prd.md`]
- Addendum §A (v1 scoped technology profile — Zod validation boundary · CI inventory · zero-tolerance/interleave/terminal-step rulings) + §C:68 (lexicon reversal row) + §E (Flavor/Origin taxonomy background: SWRI/Cadwallader basis, plain-language chip faces, origin naming rule) [Source: `_bmad-output/planning-artifacts/prds/prd-forgetfuldrinker-2026-08-02/addendum.md`]
- Loop contract §3 (step-2 rule cell · any-step remediation · integration items), §3A clauses 2–4, no-false-green conventions, probe hygiene §3.3, §4 secrets [Source: `_bmad-output/planning-artifacts/implementation-loop-manual.md`]
- Predecessor contracts + file lists: `1-2` (purity gate origin) · `2-2` (QuietError/strings/gate contracts) · `2-3` (store design contract, meta seam + registry split, forward-consumer row "2.5 bundled data", StoreInitFailureView, party dissent D-ii) · `2-4` (boot composition shape, D-24-1 device-local extension pattern, record-shape canon, spec-commit convention) [Source: `_bmad-output/implementation-artifacts/`]
- Gate/tooling bytes verified at base `045b9d2`: `scripts/gates/{check-purity.sh,lib/check-purity.mjs,check-network-ban.sh,lib/check-network-ban.mjs,lib/scan.mjs}` · `biome.json` (noRestrictedImports override) · `.github/workflows/ci.yml` (Quality job gate loop + 2.3 wiring comment) · `packages/validation/{package.json,src/index.ts}` · `pnpm-lock.yaml` (zod@3.25.76 resolution) · `apps/mobile/{package.json,tsconfig.json,src/data/meta.ts}` · `packages/config-typescript/base.json` (`resolveJsonModule`) · `docs/monorepo.md`:48,118,147–152 · `docs/decisions/dr-2026-08-14-zod-in-validation-purity-narrowing-DRAFT.md`
- `sprint-status.yaml` (READ-ONLY at this step: `epic-2: in-progress`, `2-5-bundled-data-artifacts: backlog`; action item #2 done — the ratified purity narrowing) [Source: `_bmad-output/implementation-artifacts/sprint-status.yaml`]

## Rulings Ledger (loop §3A clause 3 — durable across orchestrator restarts)

- **Do-not-merge count: 0** (no ruling issued yet — the orchestrator rules from the merge-evidence packet + exactly one independent oracle line at ruling time; any do-not-merge is recorded here with rationale and the loop re-enters per the any-step remediation rule, bounded at 3 before Stirling escalation)
- **Remediation-bounce count: 0** (bound 6; no escalation owed)

| Step | Phase | Status | Date | Note |
|---|---|---|---|---|
| 1 | Select | clean | 2026-08-25 | Kickoff-named story validated against `sprint-status.yaml` (epic-2 `in-progress`; 2-5 `backlog`; no collision); worktree `.worktrees/agent-E2-S5` created at base `045b9d2` = origin/main, clean; step-1 probe-hygiene precondition event registered (travelled in this dispatch, appended above) |
| 2 | Specify | clean | 2026-08-25 | This file — the step's sole artifact; committed + pushed to the branch per dispatch convention (recorded deviation from the 2.3-generation no-commit-at-step-2 line); `sprint-status.yaml` untouched per loop contract override, intended transitions staged above |
| 3 | Test design | clean | 2026-08-26 | TEA `testarch-test-design` (story-scoped; skip clause NOT exercised — behavioral surface confirmed) — `_bmad-output/test-artifacts/test-design/test-design-story-2-5.md` (`f2bcf37`, final content incl. priority-alignment pass over authored `4170e56`): risk register (10 risks, five high: D-25-3 dual-shape drift · locked-set closedness false-green · per-family floor vacuity trap · new-gate rot · mocked-boot substitution) + NFR planning (NFR-9 extension flagged to Stirling at step-10 close/merge ruling — both shapes pinned with a single `LIVE_SHAPE` flip procedure, recorded never silent) + L1/L2 evidence taxonomy with explicit no-new-L3 ruling (zero-connectivity structural: static bundle + import-surface proof; host-emulator economics stay with 2.6; native witness for the mounted boot step rides transitively on existing 2.4 flows at close validation) + contract pin-downs §A–§I (locked sets verbatim · taxonomy schema/helper API · loader never-throws contract · additive boot seams over pinned TD-3 factory with retry keyed per stage · dual-shape table · meta upsert-on-change · D-25-6 gate semantics incl. byte-level fingerprint + anti-rot selftest) + 46-arm plan (P0 36 / P1 9 / P2 1 — interleave red families schema-validation + taxonomy-structure + retirement-contract before any DEV compile; zod-undeclared red-phase precondition recorded per D-25-1); `sprint-status.yaml` untouched |
| 4 | ATDD | clean | 2026-08-26 | TEA `testarch-atdd` — `_bmad-output/test-artifacts/atdd-checklist-2-5-bundled-data-artifacts.md`: red-phase scaffolds for all 41 executable arms (46 planned; N4/X3/X4 terminal-only = close evidence, no scaffold) in design interleave order, ALL FAILING with named preconditions before any implementation — S 8/8 (exports absent + zod-undeclared named) · T+R4+N2 9/9 (files absent + validation dep undeclared in mobile) · R helpers 3/3 + M1–M4/B1/B2 shape reds (seam unconsumed; vacuous-green refused by seam-consumption preconditions) + G1–G4 wrapper with four per-arm harness-absent named lines (no-false-green #1 form, RC=1) + W1 ci.yml needle · L1–L4/B4/N1/N3 loader absent · B3 dual-shape render suite file-level red naming the absent `taxonomy-loader.ts` mock target (both shape iterations authored; UNIT-LEVEL label verbatim). Standing regression guards verified GREEN pre/post: mobile unit 161/161, jest render 99/99 (16 suites); typecheck 6/6 green at baseline (string-typed dynamic-import specifiers + method-shorthand interfaces keep tsc clean over the expected-missing modules — recorded environment constraints in checklist deviation register); biome clean on all 12 authored files. `LIVE_SHAPE='A'` standing; gate harness deliberately NOT authored (DEV's step-5 wave); `sprint-status.yaml` untouched |

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-08-25 | 0.1 | Story created (loop step 2) from epics.md §Story 2.5 (lines 631–653 verbatim) + spine AD-7/AD-6/AD-1/AD-2 + PRD §3 Glossary taxonomy (Spirit Type :113 · Origin :117 · Flavor Tag :118) + addendum §A/§E/§C:68 + 2.2/2.3 contracts; decisions D-25-1…D-25-6 recorded (zod declared dep at the lockfile-resolved version, boot-time validation mount, new error-code extension flagged to Stirling with recorded fallback, device-local `taxonomy_versions` meta key, retirement helper placement in `packages/validation`, version-integrity CI gate); locked taxonomy sets pinned incl. Ireland/Japan/Canada pre-selections and the per-family ≥2 non-vacuity floor; OQ-5 judgment areas separated from frozen contract; verified environment facts at base `045b9d2` (validation placeholder, zod@3.25.76 transitive, purity narrowing done, network-ban scope, ci.yml wiring point); step-1 probe-hygiene registration appended verbatim; spec-only commit on the branch per dispatch convention | bmad-dev (Amelia) via `bmad-create-story` |
| 2026-08-26 | 0.2 | Loop step 3 record — story-scoped test design committed to the branch (authored `4170e56`, priority-alignment pass `f2bcf37` = final; sibling naming `_bmad-output/test-artifacts/test-design/test-design-story-2-5.md`): risk register + NFR planning incl. the D-25-3 dual-shape pin with `LIVE_SHAPE` flip procedure and the NFR-9 flag to Stirling at close; explicit no-new-L3 ruling (structural zero-connectivity + transitive 2.4-flow native witness); contract pin-downs §A–§I; 46-arm coverage plan P0 36 / P1 9 / P2 1 with priorities following spec §Test-design inputs and interleave red families ordered for step 4. Loop-record row added above; `sprint-status.yaml` untouched | bmad-tea (Murat) via `bmad-testarch-test-design` |
| 2026-08-26 | 0.3 | Loop step 4 record — ATDD red-phase scaffolds committed to the branch: `_bmad-output/test-artifacts/atdd-checklist-2-5-bundled-data-artifacts.md` (evidence + interleave proof + deviation register) plus all 13 scaffold files across `packages/validation/src/`, `apps/mobile/{src/assets/data,src/data,src/navigation,app}/`, and `scripts/tests/` (gate wrapper + self-contained fixture trees; the D-25-6 harness itself is DEV's step-5 wave — NOT authored here). Every arm RED at baseline with named preconditions (S/T/R/L/B3/G/W/X/V per checklist); standing 2.4 suites regression-green (mobile unit 161/161 · jest render 99/99); typecheck/biome clean; `LIVE_SHAPE='A'` default standing for the D-25-3 flip. Loop-record row added above; `sprint-status.yaml` untouched | bmad-tea (Murat) via `bmad-testarch-atdd` |

## Dev Agent Record

### Agent Model Used

`qwen3.8-27b` (model id `woprlmstudio/qwen3.8-27b`) — this session (loop step 2, specify).

### Debug Log References

- *(none at step 2 — the record sections below accrue with steps 3+)*

### Completion Notes List

- Step 2 complete: spec file created as the step's sole artifact; carries full context per loop §3 step-2 rule cell (FRs, spine/PRD/addendum refs, ACs verbatim); create-story skill checklist applied as an internal self-check in this headless spawn (exhaustive source analysis — epics/spine/PRD/addendum/prior story files/gate scripts/lockfile all read at base `045b9d2`; zero unresolved ambiguities left for DEV without a recorded decision).
- `sprint-status.yaml` byte-untouched by this step (read-only per loop contract override + dispatch constraint #1); intended transitions staged in §Worktree & loop bookkeeping.
- Spec committed to `agent/E2-S5` and pushed to origin (dispatch convention — loop record rides the eventual PR).

### File List

**Added:**
- `_bmad-output/implementation-artifacts/2-5-bundled-data-artifacts.md` (this file)
