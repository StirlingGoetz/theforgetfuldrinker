---
runScope: story
runKey: story-forgetfuldrinker--e4-s6
storyId: '4.6'
storyKey: !!str forgetfuldrinker--e4-s6
ticketRef: 4.6 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s6.md
workflowStatus: completed
workflowType: testarch-atdd
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-generate-tests', 'step-04c-aggregate', 'step-05-validate-and-complete']
lastStep: step-05-validate-and-complete
lastSaved: '2026-09-16'
generatedTestFiles:
  - 'apps/mobile/app/entry/[id].render.test.tsx'
  - 'apps/mobile/app/entry/[id]/edit.render.test.tsx'
  - 'apps/mobile/app/entry/[id]/share.render.test.tsx'
  - 'apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts'
inputDocuments:
  - '_bmad-output/test-artifacts/test-design/test-design-story-4-6-detail-actions-entry-missing-handling.md'
  - '_bmad-output/implementation-artifacts/4-6-detail-actions-entry-missing-handling.md'
  - '_bmad-output/test-artifacts/test-design-epic-4.md'
  - 'AGENTS.md'
  - '_bmad/tea/config.yaml'
  - 'apps/mobile/app/entry/[id].tsx'
  - 'apps/mobile/app/entry/[id].render.test.tsx'
  - 'apps/mobile/app/settings.tsx'
  - 'apps/mobile/app/settings.render.test.tsx'
  - 'apps/mobile/src/data/entry-read.ts'
  - 'apps/mobile/src/data/entry-detail-projection.ts'
  - 'apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts'
  - 'apps/mobile/src/strings/en.ts'
  - 'apps/mobile/src/__mocks__/expo-router.ts'
  - 'packages/ui-native/src/components/action-bar.tsx'
  - 'packages/ui-native/src/components/quiet-error.tsx'
  - 'packages/ui-native/src/components/drill-in-header.tsx'
  - '_bmad-output/test-artifacts/atdd-checklist-4-5-entry-detail-complete-fresh-read-view.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-4-6-detail-actions-entry-missing-handling.md
  storyId: '4.6'
  storyKey: 4-6-detail-actions-entry-missing-handling
  storyFile: _bmad-output/implementation-artifacts/4-6-detail-actions-entry-missing-handling.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-4-6-detail-actions-entry-missing-handling.md
resolvedSources:
- original: _bmad-output/test-artifacts/test-design/test-design-story-4-6-detail-actions-entry-missing-handling.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-4-6-detail-actions-entry-missing-handling.md
  status: resolved
- original: _bmad-output/implementation-artifacts/4-6-detail-actions-entry-missing-handling.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-recall-correction-find-it-fix-it/tickets/story-detail-actions-entry-missing-handling-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-4.md
  current: _bmad-output/test-artifacts/test-design-epic-4.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
- original: apps/mobile/app/entry/[id].tsx
  current: apps/mobile/app/entry/[id].tsx
  status: resolved
- original: apps/mobile/app/entry/[id].render.test.tsx
  current: apps/mobile/app/entry/[id].render.test.tsx
  status: resolved
- original: apps/mobile/app/settings.tsx
  current: apps/mobile/app/settings.tsx
  status: resolved
- original: apps/mobile/app/settings.render.test.tsx
  current: apps/mobile/app/settings.render.test.tsx
  status: resolved
- original: apps/mobile/src/data/entry-read.ts
  current: apps/mobile/src/data/entry-read.ts
  status: resolved
- original: apps/mobile/src/data/entry-detail-projection.ts
  current: apps/mobile/src/data/entry-detail-projection.ts
  status: resolved
- original: apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts
  current: apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts
  status: resolved
- original: apps/mobile/src/strings/en.ts
  current: apps/mobile/src/strings/en.ts
  status: resolved
- original: apps/mobile/src/__mocks__/expo-router.ts
  current: apps/mobile/src/__mocks__/expo-router.ts
  status: resolved
- original: packages/ui-native/src/components/action-bar.tsx
  current: packages/ui-native/src/components/action-bar.tsx
  status: resolved
- original: packages/ui-native/src/components/quiet-error.tsx
  current: packages/ui-native/src/components/quiet-error.tsx
  status: resolved
- original: packages/ui-native/src/components/drill-in-header.tsx
  current: packages/ui-native/src/components/drill-in-header.tsx
  status: resolved
- original: _bmad-output/test-artifacts/atdd-checklist-4-5-entry-detail-complete-fresh-read-view.md
  current: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e4-s5.md
  status: resolved
---

# ATDD Checklist — Story 4.6: Detail Actions & Entry-Missing Handling

**Date:** 2026-09-16

**Author:** Stirling / BMad TEA (fresh leaf, single skill `bmad-testarch-atdd`, Create mode — leaf cannot delegate)

**Primary levels:** Jest/RNTL component (L2 — the executable RED/guard surface), real migrated SQLite integration (L3, green-protective guard), instrumented-device handoff (L4 pending). Node unit judged NOT needed by the brief and honored: no L1 case invented, no new Node module.

## Story and acceptance coverage

Entry Detail gains FR-21's exact action inventory (Back verify-only + the pinned contextual action bar with exactly "↑ Share" / "✎ Edit", ID-only handoffs to placeholder stubs, notes OS-native copy, negative inventory) and FR-22's full-page Quiet Error over the unchanged 2.4 doorway and 4.5 found-row body — with the REQUIRED state-transition table T1–T10 (read-only page, zero persisted effects; the cross-mount/lifetime judgment is recorded in the brief and honored: no persistence arm owed, none created).

| AC clause | Planned scaffolds | Status at scaffold |
|---|---|---|
| AC1a exactly Back + Edit (entry loaded) + Share (ID-only handoff) | C01, C05, B01-pending | C01 RED (executed); C05 REDs (executed) + stub-oracle REDs (executed); B01 pending/no-claim |
| AC1b "Share"/"Edit" frozen labels, calm styling, equal width | C01, G01 | C01 RED (executed: behavioral absence first, then the table census); G01 completes with DEV |
| AC1c long-press notes → OS-native copy | C07, C06, B01-pending | C07 RED (executed: `selectable` absent); C06 guard green; native copy sheet B01 pending/no-claim |
| AC1d chips/sliders non-interactive read mode | C06, C08 | C06 guard green (executed: 4.5-C03/C04 halves re-asserted) |
| AC1e returning from Edit re-reads and re-renders | C08, C04 | C08 RED half (executed: no Edit to return from) + green preservation re-pin; C04 T5/T6 REDs (executed) |
| AC2 negative inventory | C06 | C06 guard green (executed; census shape green pre-change, load-bearing as actions land) |
| AC3 missing/corrupt → full-page Quiet Error, never blank/crash/code | C02, C03, C04, I01 | C02 ×3 REDs (executed); C03 RED (executed); C04 ×2 REDs (executed); I01 L3 guard green (executed) |

Coverage: 3/3 ACs (9 sub-clauses) + the full frozen-copy table + the negative-inventory census; all three elaborated epic families anchored (4.6-COMP-001/002 in-repo, 4.6-E2E-001 pending/no-claim); zero duplicate IDs invented.

## Receipt-required timing and host decisions (brief §ATDD handoff)

1. **Contract-constant approach per suite (recorded exactly as dispatched).** `apps/mobile/app/entry/[id].render.test.tsx`: LOCAL RED contract constants mirroring the founder-frozen copy ("Share", "Edit", "↑", "✎") + the existing loose table accessor (`tableValues()` census of the VALUES — key-agnostic, 4.5 sibling precedent); NO compile-breaking missing-key import (the typed `strings` object would fail tsc on `entryDetailShareLabel`-style keys). The error cells EXIST and are imported directly (`strings.errorEntryNotFound` / `errorEntryNotFoundAction` / `backActionLabel` / `entryDetailPlaceholderBody`). Stub suites (`edit.render.test.tsx` / `share.render.test.tsx`): LOCAL RED constants for the frozen titles + string-table MEMBERSHIP for the stub bodies — the body wording is DEV-final under the voice rules (`settingsPlaceholderBody` precedent, NOT founder-frozen), so no literal is invented; the suites pin "the rendered body is a table cell", never its wording. L3: copy-free data shapes — no constants needed.
2. **Stub suites use the named module-absence oracle, not a load crash** (the 4.5 `loadProjectionModule` precedent): `loadStubModule()` dynamic-imports `./edit.tsx` / `./share.tsx` and returns null only on `Cannot find module|ERR_MODULE_NOT_FOUND`; the arm asserts `mod !== null` with a message naming the missing route. Every stub arm executes and fails naming the absent module; the behavioral green remainder (params-only, back-only chrome, frozen title, string-keyed body, ≥44pt/48dp exit, zero destination pushes) runs once DEV Task 3 lands the routes.
3. **T3's corrupt-verdict driver cannot be stored through the live schema** (scaffold-oracle defect, corrected in-pass per the 4.4/4.5 correction class): the first L3 run failed with `CHECK constraint failed: entries_verdict_check` — the schema itself forbids a verdict outside the locked vocabulary, so the harness now plants the corrupt row under `PRAGMA ignore_check_constraints = ON` for that single statement (restored immediately; the harness is the only writer). The L2 corrupt-verdict arms stay seam-level mocks (4.5-C07 unreadable precedent). The recorded wrapper totals below are post-fix.
4. **C02's `quiet-error` testID** pins the consumed-UNMODIFIED component's default; a DEV custom testID re-anchors with a recorded reason (2.6 §B precedent). The glyph-decorative SR clause is pinned as "the icon node carries no accessible name of its own" — asserting literal `accessible={false}` on the DS-owned icon Text would force a `packages/ui-native` diff and contradict G01's zero-diff fence; native traversal stays B01 pending.
5. **4.5 placeholder-arm re-pins are hosted in the 4.6 describe, in-place 4.5 tests stay byte-untouched at scaffold.** Mirroring the 4.5-over-2.4 structure (untouched ancestors + explicit-reason re-pins), C02/C03/C04 pin the replacement contract and C08's preservation re-pin carries the explicit 4.6 reason. DEV's Task 5 owns the in-place re-pin of the four sites the placeholder replacement invalidates — `S7-doorway` mount arm (`[id].render.test.tsx` ~line 85), `4.5-C07` doorway preservation (~545), `4.5-C07` cancelled stale suppression (~590), `4.5-C07` unreadable-row arm (~593–617) — plus `4.5-C06` negative inventory (~669–690, whose "no Edit/Share actions" half becomes false when the bar lands) and the `entryDetailPlaceholderBody` end-of-life per the frozen-copy table. Never weakened silently.

## E3-A6 SR matrix acknowledgment

The story delta froze the 4.6 SR exposure matrix in the brief before the first RED: the 4.5 reading order gains the interactive Share → Edit tail (pinned by C01's Text-node order census); each action is ONE merged element whose accessible name is the frozen visible label with the glyph unnamed (C01, A11Y-3.2-01); the missing state exposes message-then-Back (C02 order census); no announcement is specified anywhere, so none may exist (C02/C06/C07 announce-spy silences). These scaffolds assert that matrix at the RNTL census level only; native navigation/Back state preservation, the native OS notes-copy sheet, TalkBack/VoiceOver traversal, and 130% device scaling stay 4.6-E2E-001 (4.6-B01) pending/no-claim — component output never establishes them.

## Active RED scaffolds

Following the 4.1–4.5 sibling convention and E3-A5, the behavioral REDs are deliberately active (never `test.skip`); import/compile/skip/zero-work failures are not accepted REDs. Every failure below is an acceptance assertion against the current 4.5 page (placeholder arm, no action chrome), not a parser/compiler/fixture/runner failure.

### Jest/RNTL — `apps/mobile/app/entry/[id].render.test.tsx` (extended; new "Story 4.6 detail actions & entry-missing handling acceptance" describe hosting C01–C08 in the brief's recommended order R3→R2→R1→R4→R5→R6→R7; the 2.4 describes and the 4.5 describe are byte-untouched — only the `fireEvent` import widened additively)

Behavioral REDs (executed, failing for the right reason — line numbers at the scaffold tree):

- `4.6-C03` (T10, R3) — **RED** at line 800 `expect(queryByText(strings.entryDetailPlaceholderBody)).toBeNull()` → Received: the placeholder Text — the fenced false state paints pre-commit. Failure/success commit halves + the bare-chrome pre-commit census are the green-phase remainders (post-commit error truthy, found repaint + action bar).
- `4.6-C02` (T2, R2) — **RED** at line 853 `expect(queryByText(strings.errorEntryNotFound)).toBeTruthy()` → Received: null (the 4.5 placeholder renders instead). Remainders: placeholder never coexists, `quiet-error` full-page testID, chrome stays, `ERR_*` never rendered, message-then-Back Text-node order, the error surface's Back routes back (`{method:"back"}`).
- `4.6-C02` (T3, R2) — **RED** at line 886, same shape for the corrupt-verdict row (projection null funnels to the same surface; no body section beside it; announce-spy silent).
- `4.6-C02` (R2) — **RED** at line 912 for the SEAM-REJECTION half: a rejected read resolves to the same full-page Quiet Error — never a crash, never blank.
- `4.6-C01` (T1, R1) — **RED** at line 925 `expect(queryByTestId("action-bar")).toBeTruthy()` → Received: null — the page renders no ActionBar. Green-phase remainders: the four founder-frozen table values exist (`tableValues()` census), exactly two `action-bar-action-{share,edit}` actions with `-label`/`-icon` seams, byte-exact labels/glyphs, one accessible name per action (A11Y-3.2-01; icon node carries no accessible name), equal-width `flex: 1` geometry observed at the rendered seam, exactly one back chrome with the consumed `backActionLabel`, found body unchanged, and the Share → Edit reading-order tail after the body.
- `4.6-C04` (T5, R4) — **RED** at line 1032: the focus-return re-read committing missing cannot paint the error (the stale body drops; the placeholder is replaced, not parallel; chrome stays).
- `4.6-C04` (T6, R4) — **RED** at line 1046: the error→found precondition fails today (the placeholder paints); the remainder pins the restored body AND the restored action bar.
- `4.6-C05` (T7, R5) — **RED** `Unable to find an element with testID: action-bar-action-share`; remainder pins the exact push `{method:"push", args:["/entry/{encodeURIComponent(id)}/share"]}`, exactly one push, no query params.
- `4.6-C05` (T8, R5) — **RED** `Unable to find an element with testID: action-bar-action-edit`; remainder pins the encoded path for a `fixt/entry 45?02` id and that the raw id never leaks unencoded.
- `4.6-C07` (R6) — **RED** at line 1169 `expect(getByTestId("entry-detail-notes-body").props.selectable).toBe(true)` → Received: undefined — the OS copy path cannot engage. Protective negative: zero `onLongPress` handlers anywhere.
- `4.6-C08` (T4, R7) — **RED** `Unable to find an element with testID: action-bar-action-edit` — no Edit exists to return from. Remainders: the press is a push (no re-read), the return re-read exposes ONLY fresh truth, and the two new `onPress` closures stay referentially stable across the re-render (4.1 lesson).
- `4.6-C05` stub oracles — **RED** `expect(mod).not.toBeNull()` → Received: null (named module-absence oracle) in `app/entry/[id]/edit.render.test.tsx` (line 37) and `app/entry/[id]/share.render.test.tsx` (line 38): neither stub route exists yet.

Guards (green at scaffold, executed, recorded as guards — never faked into REDs):

- `4.6-C06` negative-inventory census (AC2): every role-button element is the drill-in exit or an `action-bar-action-*` node (exactly the exit today — load-bearing as the actions land); zero delete/inline/related/external/URL affordances; zero `onLongPress` on any node; chips/sliders non-interactive (4.5-C03/C04 re-assertions); no spinner/skeleton/toast; announce-spy silent.
- `4.6-C04` hold guard: a focus-return re-read that has not committed holds the previous found body — no flash to placeholder/error/blank (monotonic `firstReadLanded` semantics, 4.4 precedent).
- `4.6-C08` preservation re-pin (explicit 4.6 reason): the doorway/seam/chrome contracts ride unchanged through the 4.6 chrome — param-change re-reads exactly once more with the NEW id (ID-only call shape), focus-return re-reads exactly once more, and a deferred stale result resolving after the newer read never re-adopts.

### Node — `apps/mobile/src/data/entry-detail-fresh-read.atdd.test.ts` (extended; 4.6-I01 green-protective guard over real migrated `node:sqlite`)

- `4.6-I01` (green, executed): absent id ⇒ the seam resolves `null` (T2's database side); a stored row with a verdict outside the locked vocabulary and a stored row with an unparseable `logged_at` both project to `null` through the shipped `projectEntryDetail` (T3's database side — FR-22 "corrupt"); the readable seeded row still projects (selectivity); `dumpEntries` is byte-identical before/after (read-only census). Never asserts presentation — the error-surface mapping is L2's.

## Data factories / fixtures / mocks

No new fixture files. The 4.6 describe reuses the file's `entry-read` module mock (`mockRead` per-test doubles: resolved/deferred/rejected), the `__control` expo-router double (params/focus/push-recording channels), and the module-level `FULL_ROW`/`deferred`/`textNodes`/`tableValues` helpers. New local helpers: `renderFound46`/`renderNotFound46` (doorway convention: params set BEFORE render), `flushProjection` (the 4.5 act-flush idiom), `styleLayers` (flat style-array flattener for the equal-width pin). Fixtures: `FIXT_ID_NEEDS_ENCODING = "fixt/entry 45?02"` (exercises `encodeURIComponent`: `%2F %20 %3F`), corrupt-verdict and corrupt-`logged_at` seeds in the L3 harness (the corrupt verdict planted under a suspended CHECK pragma — the live schema makes it unstoreable through the app). L3 projection options are the minimal injected set (typeLabels/fallbackTemplate/loggedTemplate/originLabelFor/flavorLabelFor); the full matrix stays U01's. Proposed DEV-final key names (exact names are DEV's to finalize; the censuses are value-based): two action labels + two glyph cells + two stub placeholder-body cells, additive, one key per control (A11Y-3.2-01); stub titles reuse the action-label cells (settings precedent).

## RED execution receipt (E3-A5 freeze receipt)

Frozen pre-scaffold HEAD: `ba15a133e917749843cfab75d07cb26404f4a1a4` (branch `agent/4-6-detail-actions-entry-missing-20260916`, clean). The story spec's `baseline_commit` is `236ce9e…`; `git diff --stat 236ce9e..ba15a13 -- apps/mobile packages` is EMPTY, so the scaffold tree is production-identical to the spec baseline. Production source was not modified in this pass (two extended test files + two NEW stub suites + this checklist only). Environment: fresh worktree — `node_modules` ABSENT ⇒ `pnpm install --frozen-lockfile` at ATDD kickoff (4.7 s, frozen lockfile; toolchain provisioning, not implementation). Baseline wrapper reference (pre-change, same tree): render 32 suites / 359 tests all green; node 32 suites / 350 tests all green.

| Wrapper (final recorded state) | Result | Positive discovery | Named REDs |
|---|---|---|---|
| `scripts/dev/test-unit.sh --render --filter=mobile` | expected exit 1 | 375 tests, 34 suites; 362 pass, 13 fail, 0 skipped (359 baseline + 11 describe arms + 2 stub oracles = 375; 3 new guards green) | C03, C02×3, C01, C04×2, C05×2, C07, C08 + 2 stub oracles (13) |
| `scripts/dev/test-unit.sh --filter=mobile` | exit 0 | 351 tests, 32 suites; 351 pass, 0 fail, 0 skipped (350 baseline + 1 I01 guard) | none (I01 is the planned green guard) |

Observed RED reasons (all behavioral; none import/compile/skip/zero-work):

- C03: `expect(received).toBeNull()` — Received: the placeholder Text element (the fenced false state paints pre-commit).
- C02 ×3: `expect(received).toBeTruthy()` — `Received: null` (no "This entry can't be found." anywhere; the placeholder renders instead) for the not-found, corrupt-verdict, and seam-rejection arms.
- C01: `expect(received).toBeTruthy()` — `Received: null` (no `action-bar` testID in the mounted found-row tree).
- C04 T5/T6: `expect(received).toBeTruthy()` — `Received: null` (the transition cannot paint the error; the error→found precondition fails).
- C05 share/edit: `Unable to find an element with testID: action-bar-action-share` / `…-edit` (no actions exist to tap).
- C07: `Expected: true` / `Received: undefined` (the notes Text carries no `selectable`).
- C08: `Unable to find an element with testID: action-bar-action-edit` (no Edit exists to return from).
- Stub oracles: `expect(received).not.toBeNull()` — `Received: null` (named module-absence oracle: `app/entry/[id]/edit.tsx` / `share.tsx` do not exist yet).

Execution notes (recorded honestly):

- The FIRST node-lane run additionally failed on a scaffold-oracle defect: `CHECK constraint failed: entries_verdict_check` — the live schema forbids storing a corrupt verdict, so the corrupt-verdict seed now suspends the CHECK for that single statement (`PRAGMA ignore_check_constraints`, restored immediately). Test/harness bug, not missing behavior; corrected in the same pass per the 4.4/4.5 sibling correction class. The recorded wrapper totals above are post-fix.
- The render lane ran twice (pre-format and post-Biome-format) with an identical RED shape: the same 13 names failing at the same first assertions (stub oracles at lines 37/38; C03@800, C02@853/886/912, C01@925, C04@1032/1046, C07@1169, plus the two `getByTestId` misses), so the format pass introduced no drift.
- Authoritative per-test evidence: full wrapper streams at `apps/mobile/.turbo/turbo-test.log` and `apps/mobile/.turbo/turbo-test$colon$render.log` (local run products, not committed evidence artifacts). All RED names appear as failing entries; the count math (render 375 = 359 + 16; node 351 = 350 + 1) proves positive discovery of every scaffold.

Freeze-receipt status (E3-A5): all 17 scaffolded cases (14 L2 arms + 2 L2 stub oracles + 1 L3 guard) were executed at least once through the wrappers above — this checklist is a valid freeze receipt. Nothing is committed-but-never-executed.

## Red → green handoff (DEV)

1. Task 2 first: add the additive cells to `en.ts` (two action labels, two glyph cells, two stub bodies — one key per control) and resolve `entryDetailPlaceholderBody`'s end-of-life (remove or tombstone; decision + receipts in the same verified change) — C01's table census completes; the copy gate re-runs.
2. Task 3: land `app/entry/[id]/edit.tsx` + `share.tsx` on the settings precedent — both stub oracles turn green (params-only, back-only chrome, frozen titles, string-keyed bodies, zero destination pushes).
3. Task 4: add the gated `firstReadLanded` arm + full-page `QuietError` + `ActionBar` (exactly `{key:"share", label:"Share", icon:"↑"}` / `{key:"edit", label:"Edit", icon:"✎"}`) + `selectable` notes to `[id].tsx` — C03/C02×3/C01/C04×2/C05×2/C07/C08 turn green; C06/C04-hold/I01 must stay green.
4. Task 5: the in-place re-pins with explicit 4.6 reasons (the four 4.5 placeholder-arm sites, `4.5-C06`'s action half, and the placeholder-key's strings/voice-suite assertions per the end-of-life decision), then re-run both recorded wrappers, `scripts/dev/test-integration.sh`, and `scripts/dev/test-e2e.sh smoke`. No production diff to `entry-read.ts` / `entry-detail-projection.ts` / `catalog.tsx` / `schema.ts` / `packages/ui-native` is permitted (any diff invalidates this brief and these receipts). Callback-stability note: the two `onPress` closures must be referentially stable (C08's identity pin is load-bearing).

## Validation and boundaries

- No `.only`, skip, optional assertion, hard wait, raw network, or tautological expectation is present; positive discovered counts prove both scaffold surfaces executed and all planned IDs are accounted for in runner logs (13 RED + 3 L2 guards + 1 L3 guard).
- Cheap checks re-run at the scaffold tree: `check-externalized-strings.sh`, `check-skeleton-shape.sh`, `check-import-boundaries.sh`, `check-purity.sh`, `check-network-ban.sh`, `check-token-only-styling.sh` — all PASS; Biome check on all four touched files: 0 errors (warnings are the pre-existing tolerated `noNonNullAssertion` test class).
- Pending/no-claim obligations untouched: `4.6-E2E-001`/B01 (doorway reuse from parents, Back preserves FR-16 parent state, native OS notes copy), native AT traversal, native 130% scaling, representative-ARM cold-start, `RQ-4.1`. Component, emulator, and synthetic output never establish them; nothing is waived.
- DOX: no child AGENTS.md exists under `apps/`, `packages/`, or `_bmad-output/` (verified in this run); root `AGENTS.md` remains unchanged — the entry-detail read-view contract amendment ("no error surfaces (4.6)" clause + placeholder-charter notes) is the story implementation's DOX obligation (DEV Task 5), not this scaffold pass's. The Epic 4 strategy and its progress checkpoint remain byte-for-byte untouched (referenced, never modified).

**Generated by:** BMad TEA Agent — Test Architect Module (`bmad-testarch-atdd`, Create mode)
