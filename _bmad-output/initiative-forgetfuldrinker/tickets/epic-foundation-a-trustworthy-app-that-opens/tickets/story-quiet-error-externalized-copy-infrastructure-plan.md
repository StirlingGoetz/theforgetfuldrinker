---
ticket: 2
type: feature
status: done
baseline_revision: 768427ce872fa447c820898d7bdd90524842116f
---

# Story 2.2: Quiet Error & Externalized-Copy Infrastructure

Original build status: review

## Story

As a user,
I want every failure the app can show me to arrive as a plain-language notice with a recovery action, and every word to live outside the code,
so that errors never blank or crash the app and localization stays additive later.

## Acceptance Criteria

1. **Given** the foundation from Story 2.1
   **When** the error vocabulary module is authored
   **Then** exactly seven codes are exported (`ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, `ERR_STORE_READ_FAILED`), codes are internal-only and never rendered, and a test asserts the set is exactly seven — adding an eighth fails loudly as a founder-level decision gate
   **And** `ERR_SHARE_SEND_FAILED` is asserted absent (it does not exist, per NFR-9)

2. **Given** the vocabulary module
   **When** the Quiet Error component is built in `packages/ui-native`
   **Then** full-page and inline variants render a plain-language message plus a recovery action, token-styled per the 2.1 gates, never a toast as sole confirmation
   **And** a canceled OS picker/sheet simulation surfaces no error (contract test)

3. **Given** the strings scaffold
   **When** any user-facing copy is added to the app
   **Then** it is referenced by key from the single externalized strings module, and a gate fails on a planted hardcoded user-facing string in app code
   **And** voice-rule tests on the strings module reject "Oops", exclamation marks, brand names (against a maintained deny-list fixture), and bare OK/Cancel

**Out of scope:** page-specific copy surfaces (each epic externalizes its own copy through this scaffold), the 5.1 settings copy table (E7), share payload templates (E6).

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the error-vocabulary set test, Quiet Error render tests, and the hardcoded-string gate test exist and fail before implementation.

## Tasks / Subtasks

- [x] Task 1: ATDD red-phase scaffolds BEFORE any implementation (loop §3 steps 3–4; all ACs — owned by TEA `testarch-test-design` + `testarch-atdd`, fresh worktree sessions; DEV starts only on red evidence)
  - [x] Error-vocabulary set test red (module absent): exactly-seven set assertion, `ERR_SHARE_SEND_FAILED` asserted absent, codes-internal-only assertion, extension-fails-loudly contract
  - [x] Quiet Error render tests red (component absent): full-page + inline variants each render message + recovery action; canceled-picker contract test red
  - [x] Hardcoded-string gate test red: planted hardcoded user-facing string fails; clean tree + counters green exclusively after the gate exists
  - [x] Voice-rule tests red (strings module absent): the four rejection classes
- [x] Task 2: Author the error vocabulary module in `packages/domain` (AC: 1)
  - [x] `packages/domain/src/errors.ts` — the seven locked codes as const + type union + the OS-cancellation classifier seam (contract per Dev Notes §Locations); zero imports, plain-Node testable, purity clean
  - [x] Export via `packages/domain/src/index.ts` public entry; keep BH-9 exactness precedent in `packages/domain/src/index.test.ts` honest (export-surface assertions updated additively)
  - [x] `packages/domain/src/errors.test.ts` (`node --test`): exact set of seven with exact spellings; `ERR_SHARE_SEND_FAILED` absent (not a value, not a key, never to be added); classifier contract arms (simulated cancellation → suppress; real failure → surface); non-vacuous counters printed
- [x] Task 3: Author the strings scaffold `apps/mobile/src/strings/` (AC: 3)
  - [x] `en.ts` English copy table + typed accessor (lookup by key; no locale machinery in v1 — NFR-6 additive-by-construction); dependency-free pure TS so `node --test` covers it (uniform `test` script exists in `apps/mobile`)
  - [x] Seed the frozen NFR-9 error-notice copy verbatim (table in Dev Notes §Frozen error-notice copy — seed ONLY the verbatim-given cells; E6/E7-owned cells left for their epics, no invented copy)
  - [x] Migrate the app's existing user-facing strings into the module (placeholder title "The Forgetful Drinker — placeholder" in `apps/mobile/app/index.tsx` — verbatim copy unchanged; watchpoint: the Maestro single-source extractor reads JSX text nodes line-wise — 2.1 lesson, keep the line-wise shape + `biome-ignore format` note intact or update the extractor test in the same pass)
  - [x] Voice-rule + content tests (`node --test`, colocated): reject "Oops" (case-insensitive, no word-boundary false-positives), reject `!` in any value, reject brand names against the maintained non-empty deny-list fixture, reject bare OK/Cancel values; plus codes-never-user-visible (no value equals or embeds an `ERR_*` code literal); fixture/counter non-vacuity
- [x] Task 4: Author the Quiet Error component in `packages/ui-native` (AC: 2)
  - [x] `src/components/quiet-error.tsx` — `variant: "full-page" | "inline"`; copy-free per 2.1 convention (message + recovery-action label arrive as props, `requireNonEmpty`-guarded per EC-11 precedent); exactly one recovery action (pressable, ≥44×44pt/48×48dp via `platformConstants.tapTarget`, SR label = its label); token-styled only (automatically inside `check-token-only-styling` scope); `colorError` where the DS calls for error notices — color never sole signal; never auto-dismisses (no timer/toast behavior)
  - [x] Export + types via `packages/ui-native/src/index.ts` (exact export-surface contract test updated additively, BH-9 precedent)
  - [x] `quiet-error.render.test.tsx` colocated mode/matrix suite rooted at the existing apps/mobile jest-expo + RNTL harness (`test:render`) — behavior assertions, no snapshots
- [x] Task 5: Author the externalized-strings gate (AC: 3)
  - [x] `scripts/gates/check-externalized-strings.sh` + `lib/check-externalized-strings.mjs` — scan `apps/mobile` app-code sources (`app/`, `src/`) excluding the strings module, tests, and fixtures; channels per Dev Notes §Gate design; gate invariants honored (optional `[target-root]`; `VIOLATION:` per offender naming file+value; non-zero exit; non-vacuous — zero scanned files = violation naming the emptiness; counters printed)
  - [x] Fixture trees under `scripts/tests/fixtures/strings-*/**` (clean, bad-jsx-text, bad-a11y-prop, empty — expand on hardening per 2.1 precedent) + harness `scripts/tests/test-externalized-strings.sh` (planted hardcoded string fails; clean passes; idempotence conventions)
  - [x] Wire: `scripts/check-all.sh` pickup verified (glob pickup: gate + harness both run; 10/10 gates PASS), `.github/workflows/ci.yml` hygiene gate loop list += the new gate (CI names gates explicitly — 2.1 lesson), `docs/monorepo.md` gate-table row, `docs/ci-cd.md` inventory
- [x] Task 6: Repo end-to-end + docs (AC: 1, 2, 3)
  - [x] `docs/monorepo.md` — `packages/domain` row note (error vocabulary), `apps/mobile` scaffold note (strings scaffold), gate-table row; `docs/ci-cd.md` — CI gate inventory
  - [x] Terminal lint/typecheck/format step (loop canon): `scripts/check-all.sh` full pass; Biome lint/format + typecheck across workspace; `test:render` green; `expo export` both platforms still compiles (headless cold-start proxy) — completed in loop step 6a after the baseline F1 prune (768427c): check-all CHECK-ALL: PASS (10/10 gates + 36/36 arms incl. supply-chain ratchet green), Biome 7/7, typecheck 6/6, test:render 56/56, iOS bundled 1179 modules + Android 1448 modules

## Dev Notes

### Spine rows touched (cite-for-review checklist)

AD-2 (monorepo shape — `check-skeleton-shape` enforces the **exact package set**: NO new packages this story; the vocabulary module lands as a file inside the existing `packages/domain`, the strings module as a folder inside the existing `apps/mobile`) · AD-8 (ui-native component, project-owned, token-styled on 2.1 infrastructure) · AD-9 (`ERR_SHARE_SEND_FAILED` does not exist and must never be added — spine AD-9 rule line, verbatim) · AD-11 (locked error vocabulary — this story's core; the seventh code `ERR_STORE_READ_FAILED` covers the 2.1 catalog read-error state "Couldn't load your record." + Try again, approved by Stirling 2026-08-02) · Consistency Conventions — **Errors** row (internal codes from the locked set of seven; Quiet Error UI only; canceled OS pickers/sheets are never errors) · **Strings** row (all user-facing strings externalized from the first commit, EN-only v1) · **Vocabulary** row ("Quiet Error" exact term, PRD §3 Glossary) · **Components** row (DS hub first; extract on second use, never invent) · **Styling** row (token names only) · **Monorepo hygiene** row (public-entry imports only; uniform scripts; single frozen root lockfile) · Stack (jest-expo + React Native Testing Library per SDK 57; Biome single root; BMAD×TEA interleave) · NFR-6 (English-only v1; all user-facing strings externalized from the first commit; palate/share copy template-composed later) · NFR-9 (seven locked codes, never user-visible; user-facing forms per frozen table below; extending the set is a founder-level decision) · NFR-12 groundwork (44×44pt/48×48dp targets, WCAG AA 4.5:1 interactive pairs, color never sole signal) · UX-DR6 groundwork (voice rules) · UX-DR8 (Quiet Error as the only error style).

### Requirements grounding (verbatim source text the ACs rest on)

- **UX-DR8** (epics.md requirements inventory): "Quiet Error pattern as the only error style — full-page or inline plain-language notice with recovery action; never blank pages, never crashes, never toasts as sole confirmation; canceled OS pickers/sheets never errors."
- **NFR-9** (prd.md §5): the product's entire error vocabulary is seven internal codes, each the only error its surface can raise; "Codes are internal-only — never rendered to users. Users get Quiet Errors: plain-language, factual, actionable, blame-free ('no "Oops", no exclamation marks'). `ERR_SHARE_SEND_FAILED` explicitly does not exist and will not (FR-39). Extending the locked set is a founder-level decision."
- **NFR-6** (prd.md §5): "'English only for v1' … strings file from day one so localization is additive later, not a refactor." (Constitution §7, verbatim.) All user-facing strings externalized from the first commit; palate and share copy is template-composed for future localization.
- **UX-DR6 groundwork** (epics.md inventory + prd.md §6 Voice): voice rules — **factual, actionable, blame-free**; no "Oops", no exclamation marks, no brand names in app copy, no "Are you sure?" theater, no bare OK/Cancel; honest about absence; first person where it's the user's data ("What I tasted", "My notes"), neutral elsewhere ("Details"); evidence or silence. This story grounds the *mechanism* (voice-rule tests over the single strings module); page-level copy authority remains the page specs (out of scope here).

### Frozen error-notice copy (NFR-9 table — seed into the strings module verbatim; PRD §6 lists error notices among frozen copy surfaces: changing them is a founder-level decision)

| Code | Surface (owner epic) | User-facing form (verbatim) |
|---|---|---|
| `ERR_ENTRY_WRITE_FAILED` | 4.1 Log Flow, 4.4 Edit | "Couldn't save — free up space and tap again." / "Couldn't save. Your changes are still here." + Try again |
| `ERR_ENTRY_NOT_FOUND` | 4.3 Detail, 4.4 Edit | "This entry can't be found." + Back |
| `ERR_PALATE_DERIVE_FAILED` | 4.5 Palate | "Your pours are still here — the palate view couldn't be drawn." + Go to Catalog |
| `ERR_SHARE_COMPOSE_FAILED` | 4.6 Share-Out | "This entry can't be read." + Back to entry |
| `ERR_BACKUP_FAILED` | 4.7 Settings / Data | Setup-time inline panel only; post-setup failures silent (FR-43) — panel copy lands with E7; do NOT invent |
| `ERR_RESTORE_INVALID` | 4.7 Settings / Data | Failure panel + "Your current record was not changed." (the sentence is NFR-10-frozen; seed the sentence only; panel copy lands with E7) |
| `ERR_STORE_READ_FAILED` | 4.2 Home / Catalog | "Couldn't load your record." + Try again (FR-17; page-spec state table: "Read error — Local store read fails — Retry; log action preserved") |

Forward consumer: Story 2.3 AC2 — "store-initialization failure raises `ERR_STORE_READ_FAILED` through the 2.2 Quiet Error path — never a crash, never a blank screen."

### Locations & package decision (recorded here so DEV does not re-litigate)

- **Error vocabulary + OS-cancellation classifier → `packages/domain/src/errors.ts`**, exported via the package's public `src/index.ts`. Rationale: `check-skeleton-shape` enforces the exact AD-2 package set (no new packages without a spine amendment — founder-level). Consumers span layers: the 2.3 store wiring (apps/mobile) raises `ERR_STORE_READ_FAILED`, E7 services raise backup codes, E6 `packages/domain` share composition raises `ERR_SHARE_COMPOSE_FAILED` — `domain` is the only existing pure package importable by all of them (`UI → DOM`, `SVC → DOM`, one-way deps down). Zero imports keeps `check-purity` green (domain is already in the scanned set; `node:assert` belongs to tests only).
- **Strings module → `apps/mobile/src/strings/`** (`en.ts` + typed accessor + colocated `*.test.ts` + maintained brand-deny-list fixture). Rationale: user-facing copy is consumed by app screens; `packages/ui-native` stays copy-free (2.1 convention — all labels/SR labels are props). No new package (AD-2); if E5/E6 domain-side template-composed copy later needs shared key access, promotion to a package becomes that story's second-use decision (monorepo hygiene: new shared code earns a package only on second use) — explicitly NOT this story's call.
- **Quiet Error component → `packages/ui-native/src/components/quiet-error.tsx`**, exported via public entry; automatically inside the existing `check-token-only-styling` scan scope (`packages/ui-native/src` non-test sources).
- **Gate → `scripts/gates/` + `scripts/tests/`** following the 2.1 gate conventions (bash wrapper + `.mjs` lib + planted fixtures + shell harness + doc rows).
- **Deny-list fixture → colocated with the voice-rule tests** (suggested `apps/mobile/src/strings/brand-denylist.fixture.json`): a *maintained* data file (not a planted-violation fixture — those live under `scripts/tests/fixtures/`); the voice test asserts it is non-empty (counter printed) so the brand-name arm is never vacuous.

### What this story consumes from Story 2.1 (reuse — do not reinvent)

- **Token infrastructure**: `packages/design-tokens` public entry — Quiet Error styles reference token identifiers only (incl. `colorError` #D97B6C "error notices, never sole signal"; `platformConstants.tapTarget` 44pt/48dp). The `check-token-only-styling` gate already scans `packages/ui-native/src` — the new component is under it from the first commit.
- **Component conventions**: copy-free components (labels/SR labels via props), `requireNonEmpty` invariant for required label props (EC-11 precedent), `Platform.select` tap-target pattern, mode-matrix render-test suites with behavior assertions (no snapshots), exact export-surface contract test in `packages/ui-native/src/index.test.ts` (BH-9 precedent — extend additively).
- **Test harness**: jest-expo 57.0.4 + RNTL 13.3.3 rooted at `apps/mobile` (`jest.config.js` roots already include `../../packages/ui-native/src`; `testMatch: **/*.render.test.{ts,tsx}`; `jest.setup.ts` safe-area mock); plain `node --test` for pure modules (`apps/mobile` `test` script already exists); uniform-scripts convention untouched (`test:render` stays mobile-only).
- **Gate infrastructure patterns**: bash wrapper + `lib/*.mjs` + state-machine tokenizer shared at `scripts/gates/lib/scan.mjs` (`classifySource` export added 2.1 — reuse for the hardcoded-string gate; comments/strings classified, never false-matched); planted-fixture harness conventions (`scripts/tests/fixtures/`, idempotence, `VIOLATION:` lines, non-vacuous counters); `scripts/check-all.sh` auto-runs every `check-*.sh` gate and every `test-*.sh` harness; **`.github/workflows/ci.yml` names gates explicitly in the hygiene loop — the new gate must be added there** (2.1 precedent).
- **Doc-update spots**: `docs/monorepo.md` (Layout package rows, Hygiene-gates table, gate-invariants paragraph) and `docs/ci-cd.md` (CI inventory) — same rows the 2.1 gate rows live in.

### Gate design contract (hardcoded-string gate)

- **Scanned corpus**: `apps/mobile/app/**` + `apps/mobile/src/**` non-test TS/TSX (exclude `*.test.*`, `*.render.test.*`, d.ts files, the strings module directory itself — its values are the source-of-truth copies).
- **Violation channels** (user-facing surfaces only — mirroring the token-only gate's channel discipline):
  1. JSX text nodes (non-whitespace text children) outside the strings module;
  2. String literals passed to named user-facing props — `accessibilityLabel`, `accessibilityHint`, `placeholder` (maintained prop list in the gate header);
  3. Pass-through references are legal: values resolved from the strings module by key, and non-user-facing strings by channel (`className`, `testID`, route paths, hrefs, import specifiers — attribute/channel names, not content guessing).
- **Sanctuaries**: the strings module directory. Comments never fire (tokenizer-classified).
- **Invariants (monorepo.md §Hygiene gates, verbatim contract)**: optional `[target-root]`; `VIOLATION:` per offender naming file+value; non-zero exit; non-vacuous (zero scanned files = violation naming the emptiness; counters printed — scanned files, channels checked, keyed references seen). Record any residual evasion classes in the gate header per the network-ban/token-only precedent.
- **Existing app code must land the gate green**: this story owns migrating today's hardcoded user-facing strings (at minimum the placeholder title) so the real-tree arm is clean, and the planted-bad fixture is the red arm.

### Quiet Error component contract

- **API surface**: `variant: "full-page" | "inline"`; `message` (required, `requireNonEmpty`); recovery action as `{ label, onPress }` (label required+non-empty, rendered ≥44×44pt/48×48dp, SR label = label). **No `code` prop exists** — the component physically cannot render a code; internal codes never reach the UI layer as text (AC1 "never rendered" is enforced by the API shape, the render suite, and the strings-module content test). Property/TS identifier names are the implementer's choice within repo style; the contract points above are not.
- **Behavior**: renders persistently (no auto-dismiss timer, no toast semantics — "never a toast as sole confirmation"); full-page variant occupies the page content region as the page's sole content; inline variant renders within flow for field/section-local notices.
- **A11y**: message readable by SR (plain text node + accessible container); recovery action pressable at target size with SR label; color never sole signal (per NFR-12 groundwork; error token is an accent, not the only indicator — the notice text itself carries meaning).
- **Canceled-picker contract**: OS picker/sheet cancellations are never errors (UX-DR8, Errors convention). The classification seam ships next to the codes (domain errors module — pure): map simulated Expo picker/share cancellation outputs (`expo-document-picker` { canceled: true } shape, share-sheet `dismissedAction`, and code-matching cancellation error classes) to "suppress", and any non-cancellation to "surface". Contract test arms: simulated cancellation → NO Quiet Error; genuine failure → surface. Exact input-type names constrained at test design (step 3) against the pinned Expo API shapes; the AC's contract test exists regardless of naming.

### Strings module shape (scaffold contract — no localization machinery)

- Single EN copy table, keyed lookup, typed (key typos are compile errors), zero dependencies, importable from app screens by key. No ICU/CLDR, no plural/locale negotiation, no runtime locale switching in v1 (NFR-6: additive later *by construction*).
- Seed content = frozen error-notice copy above (verbatim cells only) + the app's existing hardcoded strings (migrated verbatim). All other page copy stays out (each epic externalizes its own surfaces through this scaffold — Out of scope).
- Voice-rule tests (UX-DR6 groundwork, AC3): case-insensitive whole-word "Oops" rejection (no false positives inside unrelated words); `!` rejection across every value; brand-name rejection against the maintained deny-list fixture (whole-word, case-insensitive; fixture asserted non-empty); bare OK/Cancel rejection (a value equal to exactly "OK" or "Cancel", trimmed, case-insensitive — the ban is on *bare* labels, not on words occurring inside fuller copy).
- Content test: no copy value equals or embeds an `ERR_*` code literal (codes never user-visible — NFR-9/AC1).

### Testing standards (repo canon — unchanged from 2.1)

- Node tests: `node --test` with TS type-stripping (Node 24), `*.test.ts` colocated, `node:assert/strict`; non-vacuous (counters printed; empty corpus = RED naming the emptiness — loop manual §3 no-false-green conventions).
- Render tests: jest-expo + RNTL under `apps/mobile`, explicit `@jest/globals` imports; assert behavior (labels, roles, states), never snapshots.
- Gates: bash wrapper + `.mjs` lib, fixture-driven harness under `scripts/tests/`, planted violations in `scripts/tests/fixtures/` (Biome-excluded trees); every gate: optional `[target-root]`, `VIOLATION:` lines, non-zero exit, non-vacuous.
- ATDD order contractual (loop §3 step 4): red scaffolds proven failing BEFORE any implementation.
- Terminal step: full `scripts/check-all.sh` + Biome lint/format + typecheck; issues return to DEV before close (addendum §A, 2026-08-05 ruling).

### Architecture compliance

- Public-entry-point imports only (`check-import-boundaries.sh`); no deep cross-package imports; no new dependencies for ui-native (manifest stays `@forgetfuldrinker/design-tokens: workspace:*` only); the strings gate is repo tooling (Node stdlib only — no new npm dep warranted; supply-chain ratchet untouched if at all possible).
- `packages/domain` purity preserved: `errors.ts` imports nothing (the classifier operates on inbound values).
- Biome `noRestrictedImports` network-ban realm already covers `packages/*/src/**`; app-code scan realm already covers `apps/` — new sources stay green by construction. Biome format (`prefer-const`, tab indent) before any gate run; `biome.json` accepts NO `//` comments (recorded foot-gun).
- Build configs already use `rewriteRelativeImportExtensions: true`; ensure `tsconfig.build.json` excludes for new render tests where the 2.1 pattern applies.
- ui-native node suite: extend the exact export-surface count additively (5 → 6 exports incl. types as counted today) — do not relax BH-9 exactness.

### Test-design inputs for loop step 3 (TEA, story-scoped)

- **P0 (AC-critical, ATDD red first)**: exact-seven vocabulary set + exact spellings; `ERR_SHARE_SEND_FAILED` asserted absent; codes-never-rendered API-shape + content assertions; Quiet Error full-page AND inline render (message + one recovery action, label visible, pressable); canceled-picker suppression contract (+ genuine-failure surface arm); hardcoded-string gate planted-violation red (JSX-text and a11y-prop channels) with clean-tree green + printed counters; voice-rule rejections ×4 classes with real fixtures (incl. a brand-name hit from the deny-list, a bare "OK" value, an `!` value, an "Oops" value).
- **P1**: gate idempotence + zero-scanned-files vacuity arm; extension-fails-loudly arm (an eighth-code fixture fails the set test naming the founder-level gate); strings keyed-lookup contract (unknown key is a compile/type error — assert the type surface, not runtime throw); recovery-action SR label + target-size assertions; "never a toast" = no auto-dismiss observable (persistent after fake-timer advance); frozen NFR-9 copy verbatim assertions over the seeded table.
- **Levels/risk**: node tests (domain errors test; strings voice/content tests) · RNTL render (component suite) · shell harness (gate fixtures) · repo wiring (check-all, CI list edit — verify by gate-name diff against ci.yml hygiene step). Risks to design around: gate false-positives on non-user-facing strings (channel discipline, sanctuaries); voice-rule false-positives (word-boundary discipline); placeholder-string migration breaking the Maestro line-wise extractor (2.1 lesson — same-pass update); over-invented component API (contract points only); accidental `ERR_*` in user-facing table (content test).
- Non-vacuity is required everywhere per loop manual §3 (counters: set size, values scanned, files scanned, fixture rows) — an empty corpus is RED, never a pass.

### Previous-story intelligence (2.1 — applied here)

- ATDD→DEV contract amendments must be recorded in-flight (2.1 Change Log 1.2 precedent: three prop-shape amendments emerged at DEV; record any this story generates).
- Record-shape self-check at close: exactly ONE `### Completion Notes List` and ONE `### File List` (retro action #1, loop §3 step 10c).
- Probe hygiene: register any parallel probe before it fires (loop §3); `ci-probe/` prefix contract.
- The 2.1 "Out of scope" note reserves this story explicitly: "Localization/strings module lands in 2.2 — components are copy-free and take all labels/SR labels as props" — the Quiet Error component must honor that convention.
- Supply-chain ticker (retro action #6): dated `minimumReleaseAgeExclude` prunes march on their own clock — do NOT edit exclusion batches in this story; prefer zero new runtime deps (strings gate: Node stdlib).

### Worktree & loop bookkeeping

- Loop step 2 of §3: this file is the ONLY artifact of this step. TEA (steps 3–4), DEV (5+) run in fresh subagent sessions on this same worktree.
- Worktree `.worktrees/agent-E2-S2`, branch `agent/E2-S2` off `main` (baseline `768427c` — the ratchet prune was absorbed into branch history before step 5; corrected from `3940ff5` at loop step 8 per AA-4/BH-10); zero cross-story edits; one PR at close (loop §3 integration), merged under §2 delegation after CI green.
- `sprint-status.yaml` is orchestrator-owned (§3A.3): this step writes the story file only; the `Status:` line above is the in-file record.
- Secrets (§4): nothing here touches credentials; any CI edit preserves read-only `GITHUB_TOKEN` and full-SHA action pinning posture; no tokens in any artifact.

### References

- epics.md §Story 2.2 (epics.md lines 544–571) + requirements inventory UX-DR6/UX-DR8 (epics.md lines 198, 202) [Source: `_bmad-output/initiative-forgetfuldrinker/archive-v6/epics.md`]
- NFR-6/NFR-9/NFR-10/NFR-12 [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/prd-forgetfuldrinker-2026-08-02.md` §5; §6 Voice]
- AD-2/AD-8/AD-9/AD-11 + Consistency Conventions (Errors, Strings, Styling, Components, Monorepo hygiene) + Stack [Source: `_bmad-output/initiative-forgetfuldrinker/architecture-forgetfuldrinker-2026-08-02/architecture-forgetfuldrinker-2026-08-02.md`]
- CI/security posture + BMAD×TEA interleave + terminal lint step [Source: `_bmad-output/initiative-forgetfuldrinker/prd-forgetfuldrinker-2026-08-02/addendum.md` §A]
- Loop contract §3 (sequence, no-false-green, probe hygiene) · §3A (subagent contract) · §4 (secrets) [Source: `_bmad-output/planning-artifacts/implementation-loop-manual.md`]
- Delivery conventions + gate patterns + File List precedent [Source: `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-design-tokens-design-system-chrome-components-plan.md`]
- Gate invariants + package layout + CI explicit gate list [Source: `docs/monorepo.md`; `docs/ci-cd.md`; `.github/workflows/ci.yml`; `scripts/check-all.sh`; `scripts/gates/check-token-only-styling.sh`]
- Catalog read-error state copy ("Couldn't load your record." + [Try again]; deliberately absent: loading, transient error toasts) [Source: `design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/2.1-home-catalog.md` §Page States]
- Error token `colorError` #D97B6C [Source: `design-artifacts/D-Design-System/00-design-system.md`; delivered value in `packages/design-tokens/src/colors.ts`]
- Agent rules canon [Source: `_bmad-output/project-context.md` §Locked vocabulary & error codes, §Design system & styling]

### ATDD→DEV Contract Amendment #2 (recorded in-flight at loop step 5 per 2.1 Change-Log 1.2 precedent)

ATDD red bundles (Amendment #1 territory) hold. Three scaffold type-surface defects emerged at the terminal typecheck — none is satisfiable by ANY implementation shape under `config-typescript/base.json` (`noUncheckedIndexedAccess: true`, strict, excess-property-check positions); all three were remediated with assertion semantics preserved (two strengthened):

1. `packages/domain/src/errors.test.ts` `classifier()` — `return fns[0]` cannot typecheck (`(fn \| undefined)` under `noUncheckedIndexedAccess`). Fix: destructure + `assert.ok(classifierFn)` narrowing (assert.ok is an assertion function; adds a second non-vacuity assert). Semantics unchanged.
2. `apps/mobile/src/strings/content.test.ts` keyed-lookup — `keys[0]` cannot typecheck (same class). Fix: iterate all keys (every key's lookup now round-trips — strengthened); counter printed. Separately, the seeded module's `as const` on values literal-narrowed the table so the ATDD `(v): v is string` predicates (content L13, voice L15) and `values.includes(string)` (L47) could not typecheck; the contract pins only exact KEYS (typos = compile errors) — the seeded table drops `as const` on values (keys stay exact via property names; the `keyof typeof` unknown-key probe still bites). No content/voice arm's assertions touched.
3. `packages/ui-native/src/components/quiet-error.render.test.tsx` code-prop probe — the scaffold's `@ts-expect-error` sat above the `const` line while the TS2353 excess-property error lands on the PROPERTY line (multi-line literal) → "unused directive" + unsuppressed error, structurally unreachable. Fix: directive moved immediately above the `code:` property (same position discipline as the content.test.ts unknown-key probe, which bites correctly untouched). Probe semantics unchanged: it is consumed by `tsc` only while `QuietErrorProps` carries no `code` member.

The TEA artifacts (ATDD checklist + test design) are NOT rewritten — contract pins 1–6 all hold; these are scaffold-internal type-surface repairs recorded for step 6a/6b/7 visibility.

### ATDD→DEV Contract Amendment #3 (recorded in-flight at loop step 8 per the remediation mandate — reviews BH-1/AA-1)

**Discovery EXTENDED, pin 4 intact (not narrowed).** Pin 4 promises the set test "discovers either" legal carrier — individual `^ERR_[A-Z_]+$` const exports OR one array/**object** of such strings — but the shipped `collectCodes` + export-purity walk had no object branch (a legal single-object carrier failed three arms with misleading texts, e.g. `got 0: []`). Remediation per the review adjudication (extend discovery; never trim promised implementer freedom ex post): `errors.test.ts` gained (a) an object-carrier branch in `collectCodes` (non-array object whose own values are all code-shaped strings), (b) the matching classifier branch in the export-purity arm — both factored through a shared `isVocabularyCarrier` predicate so the two walks cannot diverge — and (c) an anti-rot probe arm feeding a synthetic object-carrier namespace through both, so deleting the branch fails loud. The shipped const carrier never changes behavior. Pin 4 text stands verbatim.

### Handoff notes for downstream stories (recorded at loop step 8)

- **Story 2.4 (carries BH-13/EC-5 — NO 2.2 code change):** the Maestro single-source extractor (`scripts/tests/test-ci-structure.sh` `maestro_flow_sourced`) was probe-proven at step 7 to anchor on ANY ≥6-char double-quoted span in the module (comment spans included), with a `head -20` cut that can false-red a genuine pair (fail-closed). Sound today (12 long values, title first, flow asserts the title, planted-drift arm bites). **2.4 MUST re-examine per-string anchoring when flows gain a second copy surface** (page copy lands in flows): switch to per-string key-anchored matching rather than any-value, before the anchored-value set grows.
- **Gate channel-1 slash-anchor consequence for 2.4+ page specs:** JSX text immediately preceding a sibling ELEMENT (terminated by `<Tag`, not `</Tag`) is a recorded blind spot of the externalized-strings gate — page-copy discipline must not rely on the gate for that shape; the record lives in the gate header per evasion-surface convention.

## Change Log

| Date | Version | Description | Author |
|---|---|---|---|
| 2026-08-16 | 0.1 | Story created (loop step 2) from epics.md §Story 2.2 + NFR-9/UX-DR8/UX-DR6/NFR-6 primary sources + spine + 2.1 delivery conventions; worktree `.worktrees/agent-E2-S2` | Kilo (create-story) |
| 2026-08-16 | 1.0 | DEV implementation (loop step 5): errors vocabulary + classifier (① green 11/11), strings scaffold + migration + Maestro extractor re-point with planted-drift arm (② green 12/12), QuietError component (③ green 53/53), externalized-strings gate + ci.yml wiring + doc rows (④ green, all arms), terminal chain green; ATDD→DEV Amendment #2 recorded | Amelia (bmad-dev-story) |
| 2026-08-16 | 1.1 | TEA automation expansion (loop step 6a): domain node 11→13 (classifier adversarial-shapes + frozen/activityType/primitives arms), mobile node 12→13 (deny-list discipline arm), RNTL 53→56 (color-never-sole-signal explicit arm, android 48dp platform-swap arm, long-copy wrap arm), gate harness +8 fail-named arms (a11yHint/placeholder/brace-form/multiline-jsx fixtures) + needle-leak guards + concatenation-evasion record-proof; Amendment #1 pair KEPT (apps/mobile→domain edge verified absent); Task 6 terminal checkbox ticked (F1-cleared terminal chain fully green: check-all 10/10 + 36/36, Biome 7/7, typecheck 6/6, render 56/56, export iOS 1179 + Android 1448 modules) — artifact `_bmad-output/test-artifacts/automation-expansion-story-2-2.md` | Murat (bmad-testarch-automate) |
| 2026-08-16 | 1.2 | TEA test review (loop step 6b) — verdict PASS; test-review record filed at `_bmad-output/test-artifacts/test-reviews/test-review-story-2-2.md`. Danger items: (a)(b)(d) sound, (e) spot-diff 52ff859..HEAD clean (318+/1−, zero arm edits), (c) defect found. Three test-side repairs in-flight: TR-1 (C3 tautology in content keyed-lookup arm — vacuous self-comparison replaced by per-key type+non-empty round-trip), TR-2 (deny-list subsumption switched to whole-word semantics + firing/silent probes), TR-3 (maestro extractor named-precondition on strings-module absence; bite-proved rc 1↔0). Post-repair chain green: domain 13/13, mobile 13/13, ui-native 4/4, RNTL 56/56, typecheck 6/6, check-all 36/36 PASS verdicts. Handed downstream: F-1 collectCodes object-carrier vs pin 4 (contract-fidelity), F-2 maestro any-value anchoring, F-3/F-4/F-5 prose, M4 adjudication recorded | Murat (bmad-testarch-test-review) |
| 2026-08-16 | 1.3 | BMM adversarial code review (loop step 7) — three layers filed (review-blind-hunter / review-edge-case-hunter / review-acceptance-auditor): findings BH-1..13, EC-1..5, AA-1..5; verdict SHIP-WITH-AMENDMENTS | Amelia (bmad-code-review) |
| 2026-08-16 | 1.4 | DEV remediation (loop step 8) — zero tolerance, ALL findings fixed: ATDD→DEV Amendment #3 (object-carrier discovery, pin 4 extended not narrowed — BH-1/AA-1); channel-1 slash-anchored narrowing + green fixtures on generics/comparisons (EC-1); channel 1.5 bare-brace-literal detection (EC-2/BH-5); contraction-safe tokenizer + raw-slice reporting, apostrophe odd/even counts fire byte-intact (EC-4/BH-6); gate header rewritten per-channel + record-proof arms extended to 10 phrases (BH-2/3/4/5 = EC-3); nits BH-7/8/9/11/12; frontmatter baseline corrected to 768427c (AA-4/BH-10); File List completed to the full 57-file diff (AA-3); 2.4 handoff recorded (BH-13/EC-5 — no code, 2.4 owns the re-examination). Full re-proof: domain 14/14, mobile 13/13, ui-native 4/4, RNTL 56/56, harnesses PASS ×2, typecheck 6/6, lint 7/7, check-all CHECK-ALL: PASS | Amelia (bmad-dev-story) |
| 2026-08-17 | 1.5 | TEA traceability + quality gate (loop step 9) — AC↔test matrix + dispositions recorded (`_bmad-output/test-artifacts/traceability/traceability-story-2-2.md`), **GATE DECISION: PASS** (P0/P1/P2 100%, zero coverage gaps, pins 1–6 hold, all step-6b/7 findings dispositioned). Evidence independently re-executed: domain 14/14 · mobile 13/13 · ui-native 4/4 · RNTL 6 suites 56/56 · both harnesses PASS · gate real-tree PASS with counters · lint 7/7 · typecheck 6/6 · check-all 11/11 gates PASS + 35/36 harness arms (4 live ci-probe cases green, trap-cleaned — probe hygiene verified). New terminal finding **F3** recorded: ratchet `stale:2026-08-16` dated-clock arm (pre-existing, byte-identical-on-baseline-proof via sha256 + scratch engine re-run, founder-owned prune per retro action #6; same-day follow-ons expo SDK-57 train + jest-expo dated 2026-08-17). Gate-count precision: reality since this story's gate addition is 11 gates (prior rows' "10/10" is the pre-2.2 baseline figure; verified by direct `== gate:` count) | Murat (bmad-testarch-trace) |

## Dev Agent Record

### Agent Model Used

hf:moonshotai/Kimi-K3 (Kilo subagent `bmad-dev`, persona Amelia — loop step 5, fresh worktree session)

### Debug Log References

- Baseline red reproduced before implementation (evidence parity with ATDD): domain `node --test` fail 1 (`ERR_MODULE_NOT_FOUND …/packages/domain/src/errors.ts`); mobile `node --test` fail 2 (`…/apps/mobile/src/strings/en.ts`) — worktree transcript, 2026-08-16.
- Green evidence per red-arm inventory: ① domain `tests 11 · pass 11 · fail 0` (7-code set 7/7, classifier 3 suppress + 6 surface, founder-gate mutation probe, 9-runtime-export entry exactness); ② mobile `tests 12 · pass 12 · fail 0` (13 keys, 12/12 frozen pins, voice 4 rules × sweeps+probes, every key round-trips); ③ jest-expo 6 suites · 53/53 (quiet-error 18 incl. matrix ×2 variants, chrome, testID, no-ERR sweep, composition suppression); ④ `PASS [check-externalized-strings gate (Story 2.2 AC3)]` (real tree PASS scanned 2 files, strings-clean PASS, 2 planted fixtures fail naming file+value, strings-empty named emptiness, `scanned 2 source files` counter arm, idempotence, ci.yml wiring).
- Terminal chain: `pnpm lint` rc 0 (turbo 7/7) · `pnpm typecheck` (turbo 6/6) · `pnpm test` suites above · `pnpm --filter mobile test:render` 53/53 · `pnpm build` — mobile `expo export` iOS bundled 1312 modules + Android bundled 1448 modules (post-migration cold-start proxy) · `scripts/check-all.sh` second full run (after story commit `1de5a3f` made the live-probe precondition hold): **10/10 gates PASS · 35 test-harness arms PASS · 1 arm red**.

### Terminal findings (loop findings channel — evidence, not deferral)

- **F1 (High — pre-existing, founder-owned, scope-forbidden):** `scripts/tests/test-supply-chain-ratchet.sh` fails `stale:2026-08-15` — the esbuild 0.28.2 exclusion fleet in `pnpm-workspace.yaml` carries `# remove after 2026-08-15`; today is 2026-08-16 UTC, so the dated exclusion batch is stale. Evidence: arm fails standalone (rc 1); `git show main:pnpm-workspace.yaml` sha256 `9216d994…` is BYTE-IDENTICAL to the worktree file → the failure reproduces on untouched baseline at this UTC instant; zero story causality; the file is outside this story's scope twice over (Story 2.1 recorded directive "do NOT edit exclusion batches in this story"; loop §3 integration names shared central files a Stirling-escalated category). Proposed resolution (orchestrator/founder): prune the esbuild batch per Epic-1 retro action #6 on main — semantically safe now (published 2026-08-08, >7 days old, so the 7-day minimumReleaseAge allows it) — then re-run the arm.
- **F2 (Info — live-probe precondition):** first `check-all.sh` run: `test-ci-behavior.sh` case (d) failed `gh pr create: No commits between main and ci-probe/…-clean` — the clean-PR case requires the story branch to carry commits (scratch = worktree HEAD vs main). Restated, committed the story work (`1de5a3f`, hook-verified), re-ran: **all four live cases green** — lockfile-drift CI failure, vuln-dep CI failure naming minimist, network-ban CI failure naming the planted file, clean PR ci.yml SUCCESS + mobile-preview.yml SUCCESS (run URLs in the check-all2 log, e.g. `actions/runs/31967690817` and `…90793`), branches/PRs trap-cleaned per §3 probe hygiene (branches `ci-probe/20260816192406-*`).
- **F3 (High — pre-existing, founder-owned, scope-forbidden; NEW INSTANCE of the F1 class, recorded at loop step 9, 2026-08-17 UTC):** `scripts/tests/test-supply-chain-ratchet.sh` fails `stale:2026-08-16` — `electron-to-chromium@1.5.403 # 2026-08-09 → remove after 2026-08-16` (`pnpm-workspace.yaml:52`) lapsed at 2026-08-16T23:59:59Z; step-8's green terminal run predates the lapse. Evidence: (a) worktree `pnpm-workspace.yaml` sha256 `309783d4f5f0…` ≡ `git show 768427c:pnpm-workspace.yaml` **byte-identical**; (b) the ratchet stale-scan engine re-executed against the untouched baseline file in `/tmp` scratch reproduces the identical failure (`stale:2026-08-16 · parity:21:21 · rc 2`); (c) zero story causality — the file is outside this story's scope twice over (Story 2.1 directive "do NOT edit exclusion batches in this story"; loop §3 integration names shared central files a Stirling-escalated category); (d) the arm is local-only by design (`CI=true` SKIP line) — no false-green created or consumed. Proposed resolution (orchestrator/founder, per Epic-1 retro action #6 daily-decay clock — the same loop F1 ran at step 5): prune the `electron-to-chromium` line on main (semantically safe — published 2026-08-09, >7-day minimumReleaseAge cooling served); **note the same-day follow-ons** — the expo SDK-57 train (~17 entries `remove after 2026-08-17`, `pnpm-workspace.yaml:20-43`) lapses at 2026-08-17T23:59Z and `jest-expo@57.0.4` at `2026-08-17T15:52Z`; then the story branch absorbs (baseline move/rebase) and step-10(a) re-runs the terminal sweep. This is the recorded close precondition, NOT a waiver.
- Mid-state recording (never terminal): between the strings migration landing and the extractor re-point, the 1.4-era line-wise extractor arm named the migrated placeholder title — resolved same-pass per R-003 (re-point + planted-drift fixture `scripts/tests/fixtures/maestro-flow-drift/` + negative mutation probe: real tree rc 0, drift pair rc 1, swapped-title module rc 1).

### Traceability & Quality Gate (loop step 9 — TEA `testarch-trace`, Murat, 2026-08-17)

Full matrix + dispositions: `_bmad-output/test-artifacts/traceability/traceability-story-2-2.md`. **GATE DECISION: PASS.** All three ACs (12 clauses) + interleave contract + NFR-9 seventh-code-absent + frozen-copy byte-exactness traced to executing arms with evidence independently re-executed this session: domain 14/14 · mobile 13/13 · ui-native 4/4 · RNTL 6 suites 56/56 · both named harnesses PASS · gate real-tree PASS with counters (`scanned 2 source files, 0 named user-facing prop literals checked, 1 keyed references seen`) · lint 7/7 · typecheck 6/6 (both `@ts-expect-error` probes consumed). P0/P1/P2 100%; zero coverage gaps; zero open findings at story scope (TR ×3, F ×6, M4, BH ×13, EC ×5, AA ×5 — all closed with evidence or routed-and-recorded per review mandate: BH-13/EC-5 → 2.4). Contract pins 1–6 hold; Amendment #3 extends (never narrows) pin 4; zero manifest/lockfile delta across the 57-file diff. Residual risk accepted by the gate (explicit, founder-visible): terminal finding **F3** (above) — the dated-exclusion clock arm `stale:2026-08-16` is red at this UTC instant for a non-story reason (byte-identical on baseline); step-10(a) cannot print CHECK-ALL: PASS until the founder prunes the lapsed batch on main and the branch absorbs. Gate-count precision note for step 10c: earlier rows' "10/10 gates" is the pre-2.2 baseline figure (baseline carries exactly 10 `check-*.sh`); reality since this story's gate addition is **11/11 gates** PASS + 35/36 harness arms + F3's one named red arm — verified by direct count of check-all's `== gate:` lines this session.

### Completion Notes List

- Implemented design Execution Order §2 exactly: (1) domain errors → (2) strings + migration + SAME-PASS extractor → (3) QuietError → (4) gate + wiring → (5) terminal. No out-of-scope cells invented (`ERR_BACKUP_FAILED`/`ERR_RESTORE_INVALID` panels remain E7-owned; only the NFR-10-frozen sentence seeded).
- Language decisions recorded: classifier export name `classifyOsOutcome` (single function export, design §C shapes, tokens "suppress"/"surface" verbatim); codes carrier = seven individual const exports (AD-9 name-absence arm holds as key AND value); strings keys = camelCase surface names (`appTitle`, `errorStoreRead`, `errorRestoreInvalidSentence`, …) — pins respect: table export NAME `strings`, values byte-exact per §D.
- Maestro extractor (test-ci-structure.sh) re-pointed: `maestro_flow_sourced <module> <flow>` reads `"…"{6,}` values from `apps/mobile/src/strings/en.ts` and requires one in the flow; planted-drift arm fails the pair under `scripts/tests/fixtures/maestro-flow-drift/` and self-asserts the fixture still bites (comment in file).
- Gate (`scripts/gates/check-externalized-strings.sh` + `lib/check-externalized-strings.mjs`, Node stdlib only on `scan.mjs`): corpus `apps/mobile/{app,src}` minus `*.test.*`/`*.render.test.*`/`*.d.ts`/strings-module sanctuary; channel 1 JSX text from tokenizer-masked code (`>…<`, brace-kills-expression spans, arrow `=>` guard, whitespace-only legal); channel 2 named user-facing props `accessibilityLabel`/`accessibilityHint`/`placeholder` from the string table at named-attribute positions (`attr="…"` and `attr={"…"}`); counters `scanned N source files, M named user-facing prop literals checked, K keyed references seen`; vacuity violation names `no scannable source files`; evasion classes recorded in the lib header.
- ATDD→DEV Amendment #2 recorded inline in this file (three scaffold type-surface repairs; semantics preserved, two arms strengthened). Contract pins 1–6 all hold; Amendment #1 untouched, with the pair still keyed on the pinned tokens.
- `packages/domain/tsconfig.build.json` aligned to the design-tokens 2.1 build shape (`rewriteRelativeImportExtensions: true`) — required by the first relative import the package ever had (`./errors.ts`); emitted `dist/index.js` verified to rewrite `./errors.js`; `check-consistency` + `test-consistency.sh` stay green.
- Zero new npm dependencies: no manifest/lockfile edits anywhere (gate + suites stdlib/harness-only); `@forgetfuldrinker/domain` is NOT imported from `apps/mobile` or `packages/ui-native` (edge is 2.3's per Amendment #1 — an initial type-only import attempt in `en.ts` was caught and removed).
- Pre-existing green preserved: domain/ui-native index smokes, mobile smoke + global-css-tokens, all 5 prior RNTL suites (35/53), all shell gates + harnesses incl. ci-structure with the re-pointed extractor; placeholder smoke flow text unchanged (`The Forgetful Drinker — placeholder`, U+2014).
- Terminal verdict: every checkable surface this story owns or touches is green (see Debug Log References). Task 6's terminal checkbox stays UNCHECKED with intent — checkbox reality (loop §3 step 10c): `scripts/check-all.sh` prints CHECK-ALL: FAIL only because of F1 (the stale esbuild exclusion batch) — a byte-identical-on-baseline, founder-owned prune outside this story's scope; no story arm is red, and no arm was weakened, skipped, or silenced to green anything.
- Story branch carries hook-verified commit `1de5a3f` (loop §3 live-probe precondition; PR integration consumes it at step 10). Later commits: `52ff859`/`e65196f` (step 5), `9d0393a` (6a), `457b288` (6b), `77047b7` (7 artifacts), step-8 remediation commits (see Task-8 note below).
- Loop step 8 remediation (zero tolerance — every review finding disposed, none weakened or green-by-config): (a) ATDD→DEV Amendment #3 — object-carrier discovery added to `collectCodes` + export-purity classifier via a shared `isVocabularyCarrier` predicate, plus an anti-rot probe arm (BH-1/AA-1); pin 4 NOT narrowed. (b) Gate channel 1 slash-anchored (`>...<` must end at a closing tag `</`): generics adjacency + bare/braced comparisons go GREEN on copy-free code; two green fixtures prove it and all prior planted arms re-proven (EC-1). (c) Channel 1.5 detects a bare string literal spanning an entire JSX expression-brace pair on the string table, `=`/{`strings.x`}`-safe (EC-2/BH-5 — implemented, beyond the documentation floor). (d) Tokenizer made contraction-safe (letter-flanked U+0027 never delimits) + channel-1 raw-slice reporting: ASCII-apostrophe JSX text fires at ANY count with byte-intact values (EC-4/BH-6 — fixed, not documented). (e) Gate header rewritten per-channel with the real evasion surface (sibling-element blind spot, expression-/comment-positioned classes, exact 96-char boundary, per-channel concat truth); record-proof arms extended to 10 phrases so the record cannot drift (BH-2/3/4/5 = EC-3). (f) Nits: `.md` comment typo (BH-7), sweep wording honest about JSON.stringify limits (BH-8), duplicate `requireNonEmpty` dropped (BH-9), color-arm differs-guard (BH-11), needle-leak counter `8 planted needles swept` (BH-12). (g) Records: frontmatter baseline `768427c` (AA-4/BH-10); File List completed to the full 57-file diff (AA-3); BH-13/EC-5 recorded as a 2.4 handoff note above — no 2.2 code change (2.4 owns the re-examination). Step-8 hook-verified commits: `19f96b4` (code+fixtures+harness), record commit in this file at close.

### File List

Complete against the branch diff vs `main` @ `768427c` (57 files: 47 pre-remediation + 10 step-8 additions; AA-3 completeness).

**New — story scope (implementation):**
- `packages/domain/src/errors.ts` — seven locked codes + `ErrorCode` union + `QuietErrorDecision` + `classifyOsOutcome` seam
- `apps/mobile/src/strings/en.ts` — externalized EN copy table (13 keys; 12 frozen cells + migrated title) + `StringKey` type
- `packages/ui-native/src/components/quiet-error.tsx` — Quiet Error component (variants, one recovery action, token-styled, requireNonEmpty)
- `scripts/gates/check-externalized-strings.sh` + `scripts/gates/lib/check-externalized-strings.mjs` — the new gate (bash wrapper + stdlib lib)

**New — ATDD/test scaffolds (TEA steps 3–4; scaffold-internal type-surface repairs per Amendment #2 at step 5; hardened at 6a; repaired TR-1/2 at 6b; extended per Amendment #3 + BH-11 at step 8):**
- `packages/domain/src/errors.test.ts` — set/purity/classifier suite (Amendment #2 classifier narrowing; step-8 object-carrier branch + anti-rot probe, BH-7/BH-8 comment fixes)
- `apps/mobile/src/strings/content.test.ts` — verbatim/keys/codes sweep (Amendment #2 key iteration; TR-1 per-key round-trip)
- `apps/mobile/src/strings/voice.test.ts` — voice-rule rejections ×4 + deny-list fixture reader (TR-2 whole-word subsumption + probes)
- `apps/mobile/src/strings/brand-denylist.fixture.jsonc` — maintained non-empty brand deny-list (JSONC, comment-documented)
- `packages/ui-native/src/components/quiet-error.render.test.tsx` — RNTL mode/matrix suite (Amendment #2 probe directive; 6a hardening arms; step-8 BH-11 differs-guard)

**New — gate harness + fixtures (steps 4/6a; extended at step 8):**
- `scripts/tests/test-externalized-strings.sh` — gate harness (planted/red arms ×8 fixtures, green arms ×4 trees, needle-leak guards + counter, record-proof arms ×10 phrases, counters/idempotence/ci-wiring arms)
- `scripts/tests/fixtures/strings-clean/**` — 6a legal-forms tree (5 files: `apps/mobile/app/index.tsx`, `apps/mobile/app/log.tsx`, `apps/mobile/src/strings/en.ts`, `apps/mobile/src/sample.test.tsx`, `apps/mobile/src/types.d.ts`)
- `scripts/tests/fixtures/strings-clean-generics/apps/mobile/app/screen.tsx` — step-8 green arm: generic/type-arg adjacency (EC-1)
- `scripts/tests/fixtures/strings-clean-comparison-braced/apps/mobile/app/screen.tsx` — step-8 green arm: bare + braced comparisons (EC-1/BH-2)
- `scripts/tests/fixtures/strings-empty/apps/mobile/{app,src}/.gitkeep` — vacuity arm tree (2 files)
- Planted-violation trees (each `needles.txt` + `apps/mobile/app/notice.tsx`, 2 files): `strings-bad-jsx-text` · `strings-bad-a11y-prop` · `strings-bad-a11y-hint` · `strings-bad-placeholder` · `strings-bad-brace-form` · `strings-bad-multiline-jsx` (6a matrix hardening) · `strings-bad-braced-literal` (step-8, EC-2/BH-5) · `strings-bad-jsx-apostrophes` (step-8, EC-4/BH-6) — 8 trees, 16 files
- `scripts/tests/fixtures/maestro-flow-drift/**` — planted-drift extractor arm (2 files: `.maestro/placeholder-smoke.yaml`, `apps/mobile/src/strings/en.ts`)

**New — TEA/orchestration artifacts:**
- `_bmad-output/test-artifacts/test-design/test-design-story-2-2.md` — story-scoped test design (step 3)
- `_bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md` — ATDD checklist + contract pins 1–6 + Amendment #1 (step 4)
- `_bmad-output/test-artifacts/automation-expansion-story-2-2.md` — 6a expansion record
- `_bmad-output/test-artifacts/test-reviews/test-review-story-2-2.md` — 6b review record
- `_bmad-output/test-artifacts/traceability/traceability-story-2-2.md` — step-9 AC↔test traceability matrix + quality-gate decision (PASS) + F3 ratchet-clock finding record
- `_bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-quiet-error-externalized-copy-infrastructure-plan.md` — this story file (spec; maintained at every step)
- `_bmad-output/implementation-artifacts/review-blind-hunter-story-2-2.md` · `review-edge-case-hunter-story-2-2.md` · `review-acceptance-auditor-story-2-2.md` — step-7 review layer records

**Modified:**
- `packages/domain/src/index.ts` / `index.test.ts` — public re-exports + additive exact-surface smoke (9 runtime exports)
- `packages/domain/tsconfig.build.json` — design-tokens 2.1 build shape (`rewriteRelativeImportExtensions`)
- `packages/ui-native/src/index.ts` / `index.test.ts` — QuietError export + CONTRACT_EXPORTS additive 5→6 (BH-9 preserved)
- `apps/mobile/app/index.tsx` — placeholder title referenced by key; biome-ignore format note retired with the text node
- `scripts/gates/lib/scan.mjs` — step-8 contraction-safe tokenizer rule (`'` letter-flanked never delimits; EC-4/BH-6) — shared lib, all gates re-proven green
- `scripts/tests/test-ci-structure.sh` — Maestro single-source extractor re-pointed at the strings module + planted-drift arm (+ TR-3 named precondition)
- `.github/workflows/ci.yml` — hygiene gate loop += `check-externalized-strings` (explicit naming, 2.1 lesson)
- `docs/monorepo.md` — Layout rows (domain vocabulary, strings scaffold, quiet-error) + gate-table row
- `docs/ci-cd.md` — CI inventory row + Maestro tripwire single-source note (2.2 re-point)


## Original story contract

As a user,
I want every failure the app can show me to arrive as a plain-language notice with a recovery action, and every word to live outside the code,
so that errors never blank or crash the app and localization stays additive later.

**Requirements grounded:** UX-DR8 (Quiet Error pattern as the only error style — full-page or inline plain-language notice with recovery action; never blank pages, never crashes, never toasts as sole confirmation; canceled OS pickers/sheets never errors) · NFR-9 (seven locked internal codes incl. `ERR_STORE_READ_FAILED`; codes never user-visible; extending the set is a founder-level decision) · NFR-6 (English-only v1; all user-facing strings externalized from the first commit) · UX-DR6 groundwork (voice rules: factual/actionable/blame-free; no "Oops", no exclamation marks, no brand names, no bare OK/Cancel) · AD-11.

**Interleave contract (BMAD×TEA story sequence):** TEA ATDD red-phase scaffolds before DEV — the error-vocabulary set test, Quiet Error render tests, and the hardcoded-string gate test exist and fail before implementation.

**Acceptance Criteria:**

**Given** the foundation from Story 2.1
**When** the error vocabulary module is authored
**Then** exactly seven codes are exported (`ERR_ENTRY_WRITE_FAILED`, `ERR_ENTRY_NOT_FOUND`, `ERR_PALATE_DERIVE_FAILED`, `ERR_SHARE_COMPOSE_FAILED`, `ERR_BACKUP_FAILED`, `ERR_RESTORE_INVALID`, `ERR_STORE_READ_FAILED`), codes are internal-only and never rendered, and a test asserts the set is exactly seven — adding an eighth fails loudly as a founder-level decision gate
**And** `ERR_SHARE_SEND_FAILED` is asserted absent (it does not exist, per NFR-9)

**Given** the vocabulary module
**When** the Quiet Error component is built in `packages/ui-native`
**Then** full-page and inline variants render a plain-language message plus a recovery action, token-styled per the 2.1 gates, never a toast as sole confirmation
**And** a canceled OS picker/sheet simulation surfaces no error (contract test)

**Given** the strings scaffold
**When** any user-facing copy is added to the app
**Then** it is referenced by key from the single externalized strings module, and a gate fails on a planted hardcoded user-facing string in app code
**And** voice-rule tests on the strings module reject "Oops", exclamation marks, brand names (against a maintained deny-list fixture), and bare OK/Cancel

**Out of scope:** page-specific copy surfaces (each epic externalizes its own copy through this scaffold), the 5.1 settings copy table (E7), share payload templates (E6).
