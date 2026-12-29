---
runScope: story
runKey: story-forgetfuldrinker--e2-s2
storyId: '2.2'
storyKey: !!str forgetfuldrinker--e2-s2
ticketRef: 2.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e2-s2.md
stepsCompleted: ['step-c-01', 'step-c-02', 'red-phase-scaffolds', 'red-execution-evidence']
lastStep: 'red-execution-evidence'
lastSaved: '2026-08-16'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - 'packages/domain/src/errors.test.ts'
  - 'apps/mobile/src/strings/content.test.ts'
  - 'apps/mobile/src/strings/voice.test.ts'
  - 'apps/mobile/src/strings/brand-denylist.fixture.jsonc'
  - 'packages/ui-native/src/components/quiet-error.render.test.tsx'
  - 'scripts/tests/test-externalized-strings.sh'
  - 'scripts/tests/fixtures/strings-clean/**'
  - 'scripts/tests/fixtures/strings-bad-jsx-text/**'
  - 'scripts/tests/fixtures/strings-bad-a11y-prop/**'
  - 'scripts/tests/fixtures/strings-empty/**'
inputDocuments:
  - '_bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-2-2.md'
  - '_bmad-output/planning-artifacts/implementation-loop-manual.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md
  storyId: 2-2
  storyKey: 2-2-quiet-error-externalized-copy-infrastructure
  storyFile: _bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-2-2-quiet-error-externalized-copy-infrastructure.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/2-2-quiet-error-externalized-copy-infrastructure.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-foundation-a-trustworthy-app-that-opens/tickets/story-quiet-error-externalized-copy-infrastructure-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-2-2.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-2-2.md
  status: resolved
- original: _bmad-output/planning-artifacts/implementation-loop-manual.md
  current: _bmad-output/planning-artifacts/implementation-loop.md
  status: resolved
---

# ATDD Checklist - Epic 2, Story 2.2: Quiet Error & Externalized-Copy Infrastructure

**Date:** 2026-08-16
**Author:** Murat (TEA, executed by Kilo per manual loop §3 step 4)
**Worktree:** `/workspace/.worktrees/agent-E2-S2` (baseline `3940ff5`)
**Primary Test Levels:** node `--test` (domain + strings) · jest-expo/RNTL render suite · bash fixture harness (`lib/expect.sh`)
**Ordering rule honored:** red-phase scaffolds authored and PROVEN red BEFORE any implementation — scaffold-only invariant verified by directory inspection (no `errors.ts`, no `en.ts`, no `quiet-error.tsx`, no `check-externalized-strings.sh` exists anywhere in the worktree).

---

## Story Summary

**As a** user,
**I want** every failure the app can show me to arrive as a plain-language notice with a recovery action, and every word to live outside the code,
**so that** errors never blank or crash the app and localization stays additive later.

## Acceptance Criteria

1. Exactly seven locked error codes exported from `packages/domain` (exact spellings per design §A), internal-only and never rendered; set test asserts exactly seven; `ERR_SHARE_SEND_FAILED` asserted absent.
2. Quiet Error component in `packages/ui-native`: full-page + inline variants render plain-language message + exactly one recovery action; token-styled; never a toast as sole confirmation; canceled OS picker/sheet surfaces no error (contract test).
3. Strings scaffold: all user-facing copy by key from `apps/mobile/src/strings/`; gate fails on planted hardcoded user-facing string; voice-rule tests reject "Oops", `!`, brand names (maintained deny-list), and bare OK/Cancel.

**Binding inputs:** test design §A–§F Contract Pin-Downs (executed in order ①→④ below).

---

## Red-Phase Test Scaffolds Created

### ① `packages/domain/src/errors.test.ts` — node `--test` (7 tests)

**Red contract:** module absent → import failure. Verified: `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/workspace/.worktrees/agent-E2-S2/packages/domain/src/errors.ts' imported from .../errors.test.ts`; run totals `tests 2 · pass 1 · fail 1` (the pre-existing `index.test.ts` purity smoke stayed green — the failure is EXACTLY the missing module, never a config error). Exit code 1.

- **AC1 exact-seven set w/ counter** — **Status: RED** (module absent). Discovers code values across both contract-legal carriers (individual `^ERR_[A-Z_]+$` const exports, or one array/object of such) and `deepEqual`s against the seven §A spellings; assertion message names the founder-level gate; counter printed (`7/7`).
- **AC1 internal-only shape** — **Status: RED**. Every collected code must match `/^ERR_[A-Z_]+$/`; counter printed.
- **AC1 `ERR_SHARE_SEND_FAILED` absent (value + key + serialized export surface)** — **Status: RED**. Verifies AD-9 three ways: not a collected code value, not an export key, not present in `JSON.stringify` of the export surface; counter printed.
- **AC1 export surface purity** — **Status: RED**. Module exports nothing but vocabulary carrier(s) plus EXACTLY ONE function (the classifier seam); any unrelated export fails by name.
- **AC2 §C suppress ×3 shapes** — **Status: RED**. Document-picker `{ canceled: true }`, share-sheet `{ action: "dismissedAction" }`, cancellation error classes (`name === "CanceledError"`, `code === "ERR_CANCELED"`) → each must map to the token `"suppress"`.
- **AC2 §C surface ×6 shapes** — **Status: RED**. Genuine `Error`, picker success `{ canceled: false, assets: […] }`, share success `sharedAction`, arbitrary object, `null`, `undefined` → each must map to `"surface"`; counter printed.
- **AC1 P1 extension-fails-loudly mutation probe** — **Status: RED**. Factored `assertLockedSet` run over an 8-code list MUST throw an `AssertionError` whose message contains `founder-level decision (NFR-9)` — proves the set test is non-vacuous and the founder gate bites.

### ② `apps/mobile/src/strings/` — node `--test`, colocated (11 tests across 2 files + fixture)

**Red contract:** strings module absent → import failure. Verified: BOTH suites fail with `ERR_MODULE_NOT_FOUND: Cannot find module '.../apps/mobile/src/strings/en.ts'` (content + voice); pre-existing suites stayed green (`tests 4 · pass 2 · fail 2`). Exit code 1.

`content.test.ts`:

- **Seeded-set non-vacuity counter** — **Status: RED**. `Object.keys` counter > 0 printed; every value a non-empty string (counter-consistency asserted).
- **§D frozen-copy verbatim byte-exact pins (12 cells)** — **Status: RED**. All twelve required verbatim values (six frozen NFR-9 cells + labels + migrated placeholder title) must be present EXACTLY (U+2014 em dashes, U+0027 apostrophes — byte-verified in-file 2026-08-16, see Red-Phase Verification §Guards).
- **Restore sentence exactly once** — **Status: RED** (NFR-10-frozen, seeded once, never duplicated).
- **Byte-drift guards (R-006)** — **Status: RED**. No value contains `--` (em-dash degradation) or U+2019 typographic apostrophe; counter printed.
- **Codes never user-visible (content half)** — **Status: RED**. No value equals/embeds `/ERR_[A-Z_]+/`; `ERR_SHARE_SEND_FAILED` explicitly swept; counter printed.
- **Keyed-lookup contract (P1)** — **Status: RED**. Known key returns its exact seeded string; `// @ts-expect-error` probe makes an unknown key a compile error under `tsc --noEmit` (probe bites only while the key is genuinely unknown — non-vacuous by construction).

`voice.test.ts` (four rejection classes; each arm = sweep over REAL values + matcher-sensitivity probes + negative-discipline PASS arms; counters printed):

- **No "Oops"** (`/\boops\b/i`) — **Status: RED**. Firing probes ×2; negatives "Scoops…", "Whoops…", "Hoopla…" prove no false-positive inside unrelated words.
- **No `!`** in any value — **Status: RED**. Sensitivity sanity probe included.
- **No brand names** (whole-word, ci, per-entry matcher) — **Status: RED**. Reads maintained `brand-denylist.fixture.jsonc` (curation rule recorded in fixture header per R-005); fixture asserted non-empty w/ counter (4 marks); sensitivity probes ×4; negatives "exposition/metadata/googled/amazonian" prove word-boundary discipline.
- **No bare OK/Cancel** (trim + case-insensitive EXACT match only) — **Status: RED**. Firing probes ×6 ("OK", "ok", " OK ", "Cancel", "CANCEL", "  cancel"); negatives ×3 (fuller copy containing the words must pass).

### ③ `packages/ui-native/src/components/quiet-error.render.test.tsx` — jest-expo + RNTL (18 tests)

**Red contract:** missing export, NEVER a config crash. Verified: suite fails 18/18 in the missing-export mode — 1 self-proof (`expect(QuietError).toBeDefined()` fails on the undefined export) + 17 `Element type is invalid: expected a string … or a class/function … but got: undefined`; the SAME jest run passes the other 5 suites (35 tests green incl. the 2.1 component suites) — harness config is intact, the failure is exactly the absent export. Exit code 1.

- **Render harness self-proof (P2)** — **Status: RED** (missing export, named).
- **Full-page variant**: message visible · exactly one recovery action (one visible label + one SR-labeled control) · press fires `onPress` ×1 · persistence after 60s fake-timer advance (never a toast) · SR label === label + resolved min dims ≥ `platformConstants.tapTarget` (44pt iOS/48dp Android) · `requireNonEmpty` guards (message + label, EC-11) — **Status: RED** ×6.
- **Inline variant**: same behavior contract — **Status: RED** ×6.
- **Variant chrome**: full-page flex-fills the page content region; inline renders in flow (never absolute, never page-filling) — **Status: RED** ×2.
- **testID contract (BH-8)**: default `"quiet-error"`; explicit `testID` wins (multi-instance-safe) — **Status: RED**.
- **No-code-prop API shape + no `/ERR_/` text (vacuity-guarded)** — **Status: RED** ×2. `// @ts-expect-error` probe on a `code:` prop (consumed by `tsc`); render sweep asserts zero `/ERR_/` text in the tree AFTER proving the fed message rendered (vacuity guard).
- **Composition-suppression proof (AC2, two-part)** — **Status: RED**. In-test parent renders `QuietError` iff seam token is `"surface"`; `"suppress"` → message/SR-label/all-text absent (surface arm asserted first, so the nulls are non-vacuous). See **Amendment #1** below.

### ④ `scripts/tests/test-externalized-strings.sh` + `scripts/tests/fixtures/strings-*/` — shell harness on `lib/expect.sh`

**Red contract:** gate missing → harness `gate_exists` red naming the gate. Verified exit 1 with the DESIGNED pair of named failures (all gate-arms short-circuit cleanly on the named precondition — no misleading cascade):

```
FAIL [check-externalized-strings gate (Story 2.2 AC3)]:
  - gate missing or not executable: /workspace/.worktrees/agent-E2-S2/scripts/gates/check-externalized-strings.sh
  - wiring: .github/workflows/ci.yml hygiene loop must name check-externalized-strings (CI names gates explicitly)
```

Arms authored (all currently RED via the named precondition / wiring):

- **Repo real-tree pass** (`expect_pass` on `$REPO_ROOT`) — post-migration final state.
- **`strings-clean` legal-forms pass**: keyed refs in text + named props, `className`/`testID`/`href` route-path channels, import specifiers, comment-quoted prose (never fires), strings-module sanctuary holding raw literals, `*.test.*` + `*.d.ts` exclusion files.
- **Planted JSX-text violation fails naming file+value** — needle `needles→ line1` = `"Porcupine umbrella semaphore lavender"`, line2 = `apps/mobile/app/notice.tsx`; needle/haystack guards: harness greps the planted file for the needle before asserting (present-in-haystack), needles live ONLY in the fixture (verified absent from gate+harness source by repo-wide grep — scaffold-side guard b).
- **Planted a11y-prop violation fails naming file+value** — needle `accessibilityLabel="Quicksilver candelabra notebook flute"` in `apps/mobile/app/notice.tsx`; same guard structure.
- **`strings-empty` named-emptiness** — `expect_fail_named` on the gate vacuity invariant wording `no scannable source files` (2.1-gate wording family; pinned for DEV below).
- **Counters visible** — clean-run output must match `/scanned [1-9][0-9]* source files/` (non-zero, vacuity-visible; wording pinned for DEV below).
- **Idempotence + `[target-root]`** — planted fixture run twice: identical verdicts, byte-identical output, fixture tree untouched (`cksum` before/after).
- **ci.yml gate-name wiring** — haystack guards (`hygiene gates` section + an existing named gate) then requires `check-externalized-strings` in the hygiene loop (2.1 lesson: CI names gates explicitly).

---

## ATDD→DEV Contract Pins (decided at ATDD, recorded in-flight per 2.1 Change-Log precedent)

Design delegates identifier names to the implementer "unless stated" — the following ARE stated (consumed by the scaffolds; changing them = contract amendment in the story file):

1. **Props:** `variant: "full-page" | "inline"`, `message`, `action: { label, onPress }`, `testID` default `"quiet-error"` (§F fixed points; action prop NAME chosen here). No `code` prop exists.
2. **Strings module:** table export NAME `strings` from `apps/mobile/src/strings/en.ts` (value-discovered everywhere else; key names stay free — all content/voice assertions walk `Object.entries`/values).
3. **Classifier seam:** the errors module's single function export returns exactly the string tokens `"suppress"` / `"surface"` (design §C mapping targets, literal).
4. **Codes carrier:** individual `^ERR_[A-Z_]+$` const exports OR one array/object of such strings — both legal; the set test discovers either.
5. **Gate counter wording (non-vacuity):** PASS output includes `scanned N source files` (2.1-gate wording family) with N ≥ 1 on non-empty corpus; P prints channels/keyed-ref counters too (design §B — asserted at step-7 review, only the files counter is machine-pinned by the harness).
6. **Gate vacuity wording:** zero scanned files → VIOLATION output containing the phrase `no scannable source files` (matches the established `check-token-only-styling` invariant wording).

## ATDD→DEV Contract Amendment #1 (composition-suppression proof placement)

- **Design (coverage plan):** composition-suppression proof sits in the render suite keyed to the REAL domain classifier.
- **Tension found at ATDD:** the zero-new-manifest-dependencies mandate + frozen `ui-native` manifest (story Dev Notes: "manifest stays `@forgetfuldrinker/design-tokens: workspace:*` only") make `@forgetfuldrinker/domain` unresolvable from the RNTL harness in 2.2 (no declared edge in `apps/mobile` or `packages/ui-native`; pnpm isolation confirmed by `node_modules` inspection). The `apps/mobile → domain` edge is story 2.3's wiring, not this story's.
- **Resolution (proof power preserved):** PAIR of arms — (a) the real classifier's full §C mapping is asserted exhaustively against the domain module in `errors.test.ts` (suppress ×3 shapes, surface ×6, counters); (b) the render-layer composition IDIOM is proven in `quiet-error.render.test.tsx` keyed on the classifier's exact §C result tokens (`"suppress"`/`"surface"`), surface arm asserted before suppress nulls (non-vacuous). The seam end-to-end = (a)'s real mapping + (b)'s render behavior on the same tokens, without app code and without new dependencies.
- **Revisit:** step 6a (`testarch-automate`) may collapse the pair into a single real-import arm once 2.3 declares the edge.

---

## Red-Phase Execution Evidence (2026-08-16; all commands run inside the worktree)

| Arm | Command | rc | Result (vacuity-visible counters) |
|---|---|---|---|
| ① domain | `cd packages/domain && node --test` | 1 | `tests 2 · pass 1 · fail 1`; failure = `ERR_MODULE_NOT_FOUND …/packages/domain/src/errors.ts` |
| ② strings | `cd apps/mobile && node --test` | 1 | `tests 4 · pass 2 · fail 2`; both failures = `ERR_MODULE_NOT_FOUND …/apps/mobile/src/strings/en.ts` |
| ③ render | `cd apps/mobile && CI=true pnpm exec jest` | 1 | suites `5 passed of 6`; tests `35 passed, 18 failed of 53`; failures = 17× `Element type is invalid … got: undefined` + 1 self-proof `toBeDefined` — missing-export mode, config intact |
| ④ gate harness | `bash scripts/tests/test-externalized-strings.sh` | 1 | 2 named failures: `gate missing or not executable: …/scripts/gates/check-externalized-strings.sh` + ci.yml wiring naming `check-externalized-strings` |

### Guards verified at authoring (loop manual §3)

- **Scaffold-only invariant:** directory inspection — `packages/domain/src/errors.ts`, `apps/mobile/src/strings/en.ts`, `packages/ui-native/src/components/quiet-error.tsx`, `scripts/gates/check-externalized-strings.sh` NONE exist. NO application code, gate implementation, strings table content, or component authored in this step.
- **Needle uniqueness (guard b):** repo-wide grep — `"Porcupine umbrella semaphore lavender"` and `"Quicksilver candelabra notebook flute"` appear ONLY in their fixture `notice.tsx` + `needles.txt`; absent from harness and (nonexistent-yet) gate sources.
- **Byte-exactness (R-006):** python check — the three em-dash pinned literals are present with U+2014 (`e28094`) and ASCII U+0027 apostrophes; exactly one U+2019 in the file (the drift-guard needle literal itself).
- **Lint posture of scaffolds:** `biome check --write` applied then `biome check` clean on all five authored source files; fixtures sit under the pre-verified `scripts/tests/fixtures` Biome exclusion (`biome.json`, 2.1 precedent — design assumption 3 confirmed).
- **Zero new npm dependencies:** manifests and lockfile untouched by this step (`git status` shows no `package.json`/`pnpm-lock.yaml` delta); deps installed into the fresh worktree via `pnpm install --frozen-lockfile` purely to run the red proofs.

---

## How DEV Turns This Green (hand-off to loop step 5 — order per design Execution Order §2)

1. **`packages/domain/src/errors.ts`** (Task 2) → ① goes green. Then update `packages/domain/src/index.ts` (public re-export) + extend `index.test.ts` smoke additively (BH-9 precedent honored).
2. **`apps/mobile/src/strings/en.ts`** (Task 3: verbatim §D cells ONLY — never invent E6/E7 cells + migrated placeholder title) → ② goes green. **Same pass (R-003):** migrate `apps/mobile/app/index.tsx` to keyed lookup AND re-point the Maestro extractor in `scripts/tests/test-ci-structure.sh` at the strings module value (planted-drift arm); retire the `biome-ignore format` note with the text node. Expected interim state: after the gate lands but before migration completes, the harness real-tree arm is RED naming the placeholder title — record in-flight, never ship mid-state.
3. **`packages/ui-native/src/components/quiet-error.tsx` + public entry** (Task 4) → ③ goes green. Extend `index.test.ts` `CONTRACT_EXPORTS` additively 5 → 6 (`QuietError`, parse-and-count). `tsconfig.build.json` render-test exclusion already holds.
4. **Gate + lib + wiring** (Task 5) → ④ goes green: `scripts/gates/check-externalized-strings.sh` (bash wrapper + `lib/check-externalized-strings.mjs` on `scripts/gates/lib/scan.mjs`, Node stdlib only), honoring the pinned wordings above; `[target-root]` optional arg; `VIOLATION:` per offender naming file+value; counters printed; then wire `.github/workflows/ci.yml` hygiene loop + doc rows (`docs/monorepo.md`, `docs/ci-cd.md`).
5. **Terminal:** full `scripts/check-all.sh` + Biome + typecheck + `test:render` + `expo export` both platforms (loop §3 step 10).

**Out of scope confirmed untouched:** page copy surfaces, E7 settings copy table, share templates, localization machinery, new packages, manifest/lockfile edits, `sprint-status.yaml`.

---

**Generated by**: BMad TEA Agent — Murat (manual loop §3 step 4)
**Workflow**: `bmad-testarch-atdd` · story-scoped, fresh worktree session
**Next**: loop step 5 — BMM `dev-story` consumes this checklist's red-arm inventory
