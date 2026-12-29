---
runScope: story
runKey: story-forgetfuldrinker--e6-s1
storyId: '6.1'
storyKey: !!str forgetfuldrinker--e6-s1
ticketRef: 6.1 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e6-s1.md
stepsCompleted: ['step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-19'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - 'apps/mobile/src/data/share-decisions.atdd.test.ts'
  - 'apps/mobile/src/data/share-decisions-sqlite.atdd.test.ts'
  - 'apps/mobile/app/entry/[id]/share.render.test.tsx'
  - 'apps/mobile/src/strings/content.test.ts'
inputDocuments:
  - '_bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-6-1-share-entry-point-three-targets.md'
  - '_bmad-output/test-artifacts/test-design-epic-6.md'
  - 'AGENTS.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md
  storyId: '6.1'
  storyKey: 6-1-share-entry-point-three-targets
  storyFile: _bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-6-1-share-entry-point-three-targets.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/6-1-share-entry-point-three-targets.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-share-entry-point-three-targets-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-6-1-share-entry-point-three-targets.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-6-1-share-entry-point-three-targets.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-6.md
  current: _bmad-output/test-artifacts/test-design-epic-6.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
---

# ATDD Checklist — Story 6.1: Share Entry Point & Three Targets (RED phase)

**Date:** 2026-09-19 · **Author:** TEA ATDD leaf (Project 015, phase atdd; frozen route `synthetic/hf:zai-org/GLM-5.3-Flash`) · **Primary levels:** L1 plain-Node decision core + L1b real migrated SQLite read-truth + L2 Jest/RNTL render (project wrappers only; NO integration run — nothing to gate yet)
**Story-delta adapter:** discovery, status-file writes, and human checkpoints waived (parent packet); bounded inputs = story spec (`Status: ready-for-dev`, sha `77d232d5…`) + story test brief (sha `3a4ac6f0…`, 42 planned cases, `persistenceArm=false`) + Epic 6 strategy (sha `c3751bba…`, byte-untouched).
**Worktree:** `agent/6-1-share-entry-point-three-targets-20260919` at `c6afb6e15145c9d3a51dbc8e7df481d634641fb1` (verified == expected HEAD before writing; clean before scaffolds).

## Story Summary

Share is entered ONLY from Entry Detail's verified single ID-only push site; the flow consumes the `[id]` route param only, re-reads through the production `readEntryRow` seam per landing (4.7 `cancelled` pattern, NO focus-return re-read), renders three page-local radio rows in FR-36 order (Tell a friend · Ask AI · find similar · Ask AI · buy this bottle) with Tell a friend pre-selected on EVERY open (no target memory), recomposes instantly and locally at open and on every switch through a synchronous page-local seam consuming ONLY (re-read snapshot, selected target), and disables buy-this-bottle with the frozen verbatim reason "needs a logged name" exactly when the entry is unnamed (no `name_override` AND no `distillery` AND no `expression`, trimmed non-blank = present; the derived `Untitled {Type}` fallback NEVER qualifies). The flow is read-only and zero-telemetry. Out of scope and forbidden at 6.1: payload template text (6.2), the preview bubble (6.3), send mechanics and compose failure (6.4 — the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair stays UNCONSUMED).

## Acceptance Criteria (verbatim, 2/2 clauses mapped)

- **Given** an open Entry Detail **When** Share is invoked **Then** the share flow opens with the entry ID only, re-reads from the store, and can be entered from nowhere else (negative test); the flow performs no writes and session-local edits never touch the store **And** the three radio targets render with Tell a friend pre-selected on every open (no target memory), target switches recompose the payload instantly and locally, buy-this-bottle is disabled with the inline reason "needs a logged name" (frozen verbatim) when the entry is unnamed — and the other two targets remain available, with find-similar composing from type/origin/tags alone (FR-36) — and edits never carry across a target switch
- **Out of scope:** payload template content (6.2), preview bubble (6.3), send mechanics (6.4).

## State-transition coverage

**Not required — `concurrency=false, transitionTable=null`** (story spec determination, verbatim): the flow performs no writes, holds no persisted or cross-screen state, and every session-local value dies with the screen; the only async step is the 4.7-class re-read whose staleness is the `cancelled`-flag read-freshness pattern (pinned by C01-3). No approved table is required before ATDD or coding; none exists.

## Scaffold Inventory (six families; the four interleave-required families each carry ≥1 behavioral RED)

| # | Family | Planned ids | Lane / wrapper | Scaffold home |
|---|---|---|---|---|
| R1 | Unnamed predicate (truth table, absence, whitespace, fallback-never-qualifies, fail-closed, purity) | 6.1-UNIT-001 U01-1…6 | Node `--filter=mobile` | `apps/mobile/src/data/share-decisions.atdd.test.ts` (NEW) |
| R2 | Buy-disabled decision (truth table, reason binding, find-similar class, disabled-not-hidden) | 6.1-UNIT-002 U02-1…4 | Node `--filter=mobile` | same file |
| R3 | Recompose seam decisions (per-target inputs, synchronous/local, structural reset, switch-reset, fail-closed/pure) | 6.1-UNIT-003 U03-1…5 | Node `--filter=mobile` | same file |
| R4 | Real migrated SQLite read-truth (named/unnamed/whitespace/unreadable rows through the PRODUCTION `readEntryRow` seam + the read-only store companion) | 6.1-I01 I01-1…5 | Node `--filter=mobile` | `apps/mobile/src/data/share-decisions-sqlite.atdd.test.ts` (NEW) |
| R5 | Entry-point integrity + read-only + zero telemetry (single-push-site census, route-param-only, re-read discipline, zero-write with planted teeth, zero-telemetry) | 6.1-COMP-001 C01-1…5 | Render `--render --filter=mobile` | `apps/mobile/app/entry/[id]/share.render.test.tsx` (EXTEND; 4.6-C05 pins preserved byte-identical) |
| R6 | Body render matrix (preserved chrome, bare gate, error funnels, radio rows, default-target, recompose trigger, disabled buy row, zero-button census, tombstone, no-extra-furniture) | 6.1-COMP-002 C02-1…10 | Render `--render --filter=mobile` | same file |
| R7 | Frozen-copy pins (four additive cells; consumed cells + unconsumed 6.4 pair) | CPIN-1/CPIN-2 | Node `--filter=mobile` | `apps/mobile/src/strings/content.test.ts` (EXTEND) |

RPIN-1 (the 4.6-C05 stub pins' explicit 6.1 re-pins) and RG-1…4 (freeze-suite/gate regression obligations) are implementation-phase obligations (story Tasks 5/7), not RED scaffolds.

## Locked contract surface (what DEV Tasks 2–6 must implement)

- **`apps/mobile/src/data/share-decisions.ts`** (U01/U02/U03 oracles; suggested names — a DEV rename is a sanctioned explicit re-pin): `SHARE_TARGET_ORDER = ["friend", "ai-find-similar", "ai-buy"]` (FR-36 order); `isEntryUnnamed(snapshot)` — unnamed = no `name_override` AND no `distillery` AND no `expression` (trimmed non-blank string = present; `null`/`undefined`/omitted = absent; OQ-9: the derived `Untitled {Type}` fallback NEVER qualifies — the predicate reads the three STORED facts only); fail-closed `TypeError` on a non-object snapshot or non-string fact values (absent/null facts are legitimate); deterministic + input-immutability. `decideTargetAvailability(snapshot)` — a record carrying ALL THREE targets (disabled-not-hidden); friend + ai-find-similar available in both states; ai-buy `{ available: false, reasonKey: "shareBuyNeedsNameReason" }` exactly when unnamed (the reason travels as the ADDITIVE FROZEN CELL REFERENCE — the module stays copy-free, never inlines copy). `projectShareInputs(snapshot, target)` — the per-target allowed-input projection from the snapshot ALONE (input-class assertions, never payload text): ai-find-similar admits EXACTLY type/origin/tags (`flavor_tags`); friend is the wider class (identity facts + type/origin/tags + verdict + the three intensity axes — FR-37's fuller-template inputs); ai-buy's projection exists ONLY when named (null when unnamed) and is identity-centred; NO class ever admits `notes` or `price_paid`; synchronous pure transition (never a Promise), deterministic, arity 2 (no edit-carry parameter), `TypeError` on malformed snapshot/unknown target.
- **Render seams** (C01/C02 oracles): `readEntryRow` mocked at the SAME specifier the route imports (`../../../src/data/entry-read.ts`); the StoreRuntime double rides `runtime-access.setStoreRuntime` with spy members the page must never touch (`writeQueue.enqueue`, `meta.get/set`, `draft.beginDraftSession`); the C02-6 recompose-observation seam is the DEV-preserving jest.mock factory over `share-decisions.ts` (requireActual spread + `projectShareInputs` spy — the 5.1 derivation-spy precedent). Designed row seams: testIDs `share-target-friend` / `share-target-ai-find-similar` / `share-target-ai-buy`, `accessibilityRole="radio"`, `accessibilityState {selected, disabled}`, labels = the four frozen cells, ≥44pt/48dp targets.
- **`apps/mobile/src/strings/en.ts` additive cells** (CPIN-1): `shareTargetFriend` "Tell a friend", `shareTargetAiFindSimilar` "Ask AI · find similar", `shareTargetAiBuy` "Ask AI · buy this bottle", `shareBuyNeedsNameReason` "needs a logged name" — distinct keys, byte-pinned, no digit tokens.
- **`entrySharePlaceholderBody` TOMBSTONED at 6.1** (C02-9): zero production consumers after the body replacement; retained only as a never-renders anti-regression oracle.

## Red-Phase Execution Evidence (a committed scaffold never executed is NOT a freeze receipt)

### Run 1 — R1+R2+R3+R4+R7 (Node lane) — 2026-09-19

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), worktree HEAD `c6afb6e` + scaffolds uncommitted (identical bytes committed).
- **Authoritative totals (positive execution):** `Spec Tests: 476 total, 453 passed, 23 failed`; mobile reporter `tests 462 / suites 47 / pass 440 / fail 22`; second anchored reporter (REGRESSION_GUARDS standalone spawn) `tests 14 / pass 13 / fail 1`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED); skipped 0.
- **Behavioral REDs (20 named AssertionErrors — zero import/compile/skip/zero-work failures):**
  1. `U01-1…U01-6`, `U02-1…U02-4`, `U03-1…U03-5` — "6.1-U0n-n RED: the share decision module (share-decisions.ts) is not implemented" (the caught-dynamic-import loader names each case; 4.2/5.5 loader precedent).
  2. `I01-1, I01-2, I01-3, I01-5` — "6.1-I01-n RED: the share decision module … the real-shape arms cannot decide through the production seam" (each fires AFTER the real seed/read machinery ran).
  3. `CPIN-1` — `typeof 'undefined' !== 'string'`: the frozen cell `shareTargetFriend` is absent from the seeded table (the four additive cells do not exist yet).
- **Green-protective arms (recorded):** `I01-4` (real stored unreadable shapes reject the inline 4.7-class readability oracle through the PRODUCTION `readEntryRow` seam; the readable control passes — module-independent read-truth, the 4.7-I01 precedent) and `CPIN-2` (consumed cells byte-exact; the 6.4 pair UNCONSUMED).
- **Sanctioned collateral (recorded, 5.2/5.5 precedent):** `3.1-INT-011` (+ its parent suite marker) fails because REGRESSION_GUARDS spawns `content.test.ts` standalone and asserts a clean exit; resolves at implementation when the cells land. Not a scaffold defect; nothing weakened.
- **Protective greens:** all pre-existing mobile Node suites stayed green (pass 440).
- Full digests: `_bmad-output/test-artifacts/atdd-red-evidence-6-1/node-red.md` (+ raw `node-red.log` on disk, gitignored `*.log`).

### Run 2 — R5+R6 (Render lane) — 2026-09-19

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), same HEAD + uncommitted scaffolds.
- **Authoritative totals (positive execution):** `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 11 failed, 492 passed, 503 total`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **Behavioral REDs (11, each a clean expected-vs-received assertion against the 4.6 stub):** `C01-2`, `C01-3` (0 reads through the seam), `C01-4`, `C01-5` (no target rows to traverse/exercise — the planted-teeth halves PASSED first), `C02-2` (placeholder paints pre-commit), `C02-3` (quiet-error absent), `C02-4`, `C02-5`, `C02-6`, `C02-7` (no rows/selection), `C02-9` (the stub still renders the placeholder body).
- **Planned-passing negatives with planted teeth (5):** the 4.6-C05 stub pin (byte-identical), `C01-1` single-push-site census (exactly ONE ID-only `encodeURIComponent` push; the planted params-carrying second site rejected by the anchored shape check), `C02-1` preserved-chrome pin, `C02-8` zero-button-role census (`findAll` teeth find the drill-in exit), `C02-10` no-extra-furniture census.
- **All 33 pre-existing render suites stayed green** (5.1–5.5 pins byte-untouched; the only edits are the appended 6.1 describes + the seam doubles).
- Full digests: `_bmad-output/test-artifacts/atdd-red-evidence-6-1/render-red.md` (+ raw `render-red.log` on disk).

### Interleave contract satisfaction (the four families each carry ≥1 executed behavioral RED)

- **entry-point integrity:** C01-2 + C01-3 (RED); C01-1 census green-now compile-time evidence.
- **read-only:** C01-4 + C01-5 (RED behavioural arms; planted-probe teeth proven) + I01-5's store companion (RED, real SQLite).
- **default-target:** C02-4 + C02-5 (RED).
- **disabled-reason:** C02-7 (RED) + U01-1…6/U02-1…4 (RED) + I01-1…I01-3 (RED) + CPIN-1 (RED).

## Scaffold corrections log (recorded, never silent — the 4.6 scaffold-oracle-defect precedent)

1. **I01-4 selectivity control read a never-seeded row** — the first Node-lane run failed I01-4 on the generic `assert.notEqual(readable, null)` because the readable control row was not seeded in that test's database. Fixed by seeding the readable control in the same database (and naming the assertion). I01-4 is thereby the green-protective read-truth arm (module-independent by design).
2. **`jest.mock` of a not-yet-existing module is a suite-load failure** — the first render-lane run failed the whole suite at load (`Cannot find module '../../../src/data/share-decisions.ts' at Object.mock`): jest resolves the mocked specifier eagerly, so the try/catch factory never runs. The C02-6 seam-spy mock moved to the RECORDED DEV-PHASE INJECTION (the 5.1 derivation-spy precedent verbatim); at RED C02-6 rides only existing seams.
3. **C01-1 census regex defect** — the first `navSharePattern` char class excluded `(`, so the ID-only template literal never matched (0 sites found). Fixed to capture the full template through the closing quote; the planted-probe teeth then exposed that a params-carrying push (`/share?x=1`) escaped the census entirely — fixed with the spanning capture plus the anchored ID-only shape check, so ambiguity fails closed (teeth-proven).
4. **C02-8 walker defect** — a host-root `props.children` walk never sees composite components (the drill-in exit's onPress lives on a composite fiber), so the teeth found 0 nodes. Switched to `ReactTestInstance.findAll` (fiber-walking); the teeth now find the exit and the census holds.
5. **DEV-phase (implementation run, 2026-09-19): U01-2/U01-3 composed their absence/whitespace arms over the RICH base fixture** — the two oracle defects were masked at RED by the missing-module loader assertion and surfaced only once the real predicate ran: `snapshot61({})` and `snapshot61({ [fact]: whitespace })` leave the OTHER two identity facts present, so each arm asserted the wrong class. Fixed with the shared `absentSnapshot61` helper (the base with the three identity facts omitted, the variant applied over it) plus an added `unnamedOracle61` sanity assert per arm; the null/undefined variants were already correct and stay untouched. Nothing weakened — the arms now prove the classes they name.
6. **DEV-phase (implementation run, 2026-09-19): the suggested `isEntryUnnamed` name tripped the C01-5 zero-instrumentation import scanner** — a banned scanner token ("sentry") is embedded inside the suggested name, and the pinned planted-teeth scan covers production `src/data/*.ts` where the function lives. The scaffold's own sanctioned-explicit-rename clause was exercised: the export is now `entryIsUnnamed` in the module and both Node scaffolds (semantics byte-identical otherwise).

## DEV-wave remediation entries (wave 1, 2026-09-20 — items 7+; the w1 review findings, each fixing the CLASS)

7. **[MEDIUM tq u01-1-rich-base-masking] U01-1's matrix rows rode the RICH base fixture** — every row spread over `snapshot61()` (all three naming facts present), so no row isolated a single naming fact; a predicate consulting only `name_override` passed the whole matrix. Fixed: every row composes over the fact-stripped base (`absentSnapshot61`), plus the added one-real-fact + whitespace-only-others row (5 rows, non-vacuity counter updated). **Killer proof (planted mutant, reverted before commit — diagnostic evidence, not a committed arm):** with `entryIsUnnamed` mutated to consult ONLY `name_override`, the Node lane ran RED `Spec Tests: 464 total, 463 passed, 1 failed` with the single failure exactly U01-1 (`AssertionError: a present naming fact must name the entry: {"distillery":"Ardbeg"}` — `true !== false`); mutant reverted, the same lane ran green 464/464. Logs: `story-6-1-rem1-mutant-u01-1.log` (RED), `story-6-1-rem1-node.log` (green).
8. **[MEDIUM tq c02-3-funnel-claims-unasserted] The three funnel arms asserted presence only** — the trailing comment claimed routing the suite never exercised. Fixed per arm (now 6 arms: missing, rejected, 3 unreadable shapes + the NEW fail-closed-module-error arm): exclusivity census (no target rows; painted texts exactly the chrome title + the error pair; exactly two pressables — chrome exit + error action), `ERR_ENTRY_NOT_FOUND` never rendered (plus no painted text starts with `ERR_`), and the recovery action routes EXACTLY one `router.back()` with zero push/navigate (pressed inside the QuietError subtree — the frozen action label "Back" is byte-identical with the chrome exit's label, so the page-level role query is ambiguous by design).
9. **[MEDIUM tq c02-7-named-control-existential-only] The named-entry control could not falsify a hardcoded-disabled buy row** — the named tree rendered WITHOUT unmounting the unnamed tree, so `getAllByTestId("share-target-ai-buy")` matched the OLD disabled row (existential only). Fixed: the unnamed tree is unmounted first (isolated named tree), pinning `accessibilityState {disabled: false, selected: false}`, the bare-label accessible name, and `queryByText(reason)` null; the same `disabled: false` pin rides C02-4's named fixture (rider).
10. **[MEDIUM a11y risk a11y-buy-reason-not-exposed] The disabled buy row's frozen reason rode NO accessible channel** — the host `accessibilityLabel` carried only the target label while the reason `Text` is `accessible={false}`. Fixed: the host's accessible name composes the target label + the frozen reason (`${label}, ${reason}` — both frozen cells verbatim, punctuation-only join, no new copy cell, no rewording); named/available rows stay reason-free. Pinned: C02-7 asserts the composed name byte-exactly (`${BUY_LABEL_61}, ${BUY_REASON_61}`) plus the reason-free available rows; C02-4's exact-name pins carry the explicit named-state/disabled-row reason. Native assistive-technology traversal stays pending/no-claim.
11. **[LOW rider, correctness-class code-acceptance + sec-01 share-page-uncaught-fact-typeerror] The page consumed the fail-closed module uncaught** — `projectShareInputs` at the read commit, `decideTargetAvailability` at render and in `selectTarget` could throw `TypeError` on a non-string stored identity fact the 4.7 readability gate admits. Fixed in the page (the module's fail-closed contract untouched): every module call site lives inside a page-level catch funneling the `TypeError` into the EXISTING `errorEntryNotFound` full-page arm; the availability decision moved from render-time to COMMIT-time state (a fail-closed render throw is structurally impossible), and the switch seam consults the committed decision. Pinned: the C02-3 `fail-closed-module-error` arm (readable-shaped row with `distillery: 42` renders the error arm, never a crash).
12. **[LOW rider risk-shared-api surplus-reason-key-export] `SHARE_BUY_REASON_KEY` demoted to a module-local const** — zero external consumers (worktree grep confirmed: only intra-module references); only the typed `reasonKey` field travels on the availability decision.
13. **[LOW rider tq c02-2-gate-never-resets-unproven] The monotonic-gate claim had no executable arm** — added C02-2b (sanctioned post-plan case ID, the C02-5b precedent): a param-change landing whose re-read never resolves HOLDS the previous committed body (target rows + held selection, no bare-chrome reversion, no recompose).
14. **[LOW rider tq u01-6-purity-clause-narrowed] The purity clause's "type-only imports at most" was asserted only behaviorally** — added U01-7, a Node-lane source census: the module declares ZERO runtime value imports (type-only admitted), with teeth proving the matcher recognizes a planted value import and admits a type-only one.

## Cheap checks (post-scaffold)

- `biome check` on the four touched linted files: 0 errors (the remaining warnings are the pre-existing render `noNonNullAssertion` set — the same class the 5.5 checklist recorded — plus the sqlite lane's `row!` accesses riding the same house idiom).
- Sibling gates stay GREEN and UNTOUCHED (RG-3 regression scope): `check-externalized-strings.sh` PASS (66 source files, 239 keyed references), `check-zero-nag-prompts.sh` PASS (registry 3 entries, sanctioned 1, unexplained 0 — the share flow never appears: it is never a proactive prompt).
- Size-watch (no standing gate; story readiness gate 10 record): `share.render.test.tsx` 116 → 748 (+632); `content.test.ts` 360 → 458 (+98); NEW `share-decisions.atdd.test.ts` 464; NEW `share-decisions-sqlite.atdd.test.ts` 297. Production surfaces byte-identical: `share.tsx` 34, `en.ts` 343.

## DOX pass observation

Root `AGENTS.md` is the nearest owner for every changed path (`_bmad-output/` has no child AGENTS.md — verified; `apps/mobile/`, `apps/mobile/src/data/`, `apps/mobile/src/strings/`, `apps/mobile/app/entry/` have no child AGENTS.md — verified). Root DOX left UNCHANGED: this phase adds test-only RED scaffolds and a record artifact; every root-DOX clause this story touches (Entry detail read-view, frozen-copy discipline, tombstone convention) is implementation-time obligation (story Tasks 2–6), not changed by scaffolds. Zero production source files touched (`share.tsx`, `en.ts`, `packages/*`, `entry-read.ts` all byte-identical); zero workflow files (owner-approved Actions pause preserved); RQ-4.1 receipts/machinery, Catalog/Palate surfaces, sibling artifacts, and the Epic 6 strategy + test brief remain byte-for-byte untouched (hashes verified before this write: `c3751bba…`, `3a4ac6f0…`, `77d232d5…`).

## Notes

- Coverage at the planned-test level: 6/6 acceptance families scaffolded; 37 of the 42 planned executable cases are committed RED-phase scaffolds (U01×6 + U02×4 + U03×5 + CPIN×2 + I01×5 + C01×5 + C02×10); the remaining 5 planned items are implementation-phase obligations, not scaffolds: RPIN-1 (the 4.6-C05 re-pins with explicit 6.1 reasons once the body lands) and RG-1…4 (freeze-suite/gate regression runs at terminal verification).
- Deferred-to-implementation cases: none dropped. Every planned case is either scaffolded here or explicitly an RPIN/RG obligation above; no planned case was unbuildable as RED.
- Evidence honesty: this checklist makes no PASS claim for the story; the REDs above are the interleave contract's deliverable. Native assistive-technology traversal, native spoken output, representative-ARM evidence, and any device/browser lane stay pending/no-claim (out of this story's lanes entirely).
- The C02-6 recompose-observation seam is the RECORDED DEV-phase injection (the 5.1 derivation-spy precedent): DEV adds `jest.mock("../../../src/data/share-decisions.ts", () => ({ ...jest.requireActual(...), projectShareInputs: jest.fn(actual.projectShareInputs) }))` once the module lands; a pre-registered mock of a nonexistent module is structurally impossible (eager specifier resolution — see correction 2).
