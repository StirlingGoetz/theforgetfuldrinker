---
runScope: story
runKey: story-forgetfuldrinker--e3-s2
storyId: '3.2'
storyKey: !!str forgetfuldrinker--e3-s2
ticketRef: 3.2 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
workflowType: testarch-automate
migratedFrom:
  path: _bmad-output/test-artifacts/automation-expansion-story-3-2.md
resolvedSources: []
---
# Automation expansion — Story 3.2 (Distillery Picker from Bundled Data), loop step 7

**Session:** bmad-tea (Murat) via `bmad-testarch-automate` — fresh isolated session; NON-INTERACTIVE.
**Worktree/branch:** `/workspace/.worktrees/agent-E3-S2` @ `agent/E3-S2`, frozen implementation head `27dc756d98780cf3271e17e7f383c4ccb69c391e`.
**Inputs:** `test-design/test-design-story-3-2.md` (16 scenarios), story spec (status review), ATDD checklist, four implemented production modules, four ATDD scaffolds.

## 1. Coverage matrix (every designed scenario / AC / activated risk → existing executable coverage)

| ID | Existing coverage | Verdict |
|---|---|---|
| 3.2-UNIT-001 | `distillery-options.atdd.test.ts` — exact per-type corpus in artifact order, `parseDistilleriesArtifact` rejects 3 malformed shapes | COVERED |
| 3.2-UNIT-002 | same file — `other` → `[]`, unknown type → `[]` | COVERED |
| 3.2-UNIT-003 | `entry-distillery-read.atdd.test.ts` — distinct/non-null/first-seen/read-only SQL pins + empty-table arm | COVERED | (Wave-1 note per ATDD checklist Remediation Wave 1: the empty-entries arm was renamed to `3.2-UNIT-003b`; the distinct/dedupe arm keeps the base ID.)
| 3.2-COMP-001 | render scaffold — exact pinned+deduped Scotch rows; pin-wins single occurrence | COVERED for post-type listing; **GAP**: B.2 pre-type boundary (below) |
| 3.2-COMP-002 | render scaffold — per-keystroke narrowing ("Glen" → 2 rows), clear-restore | COVERED |
| 3.2-COMP-003 | render scaffold — one tap fill+dismiss | COVERED |
| 3.2-COMP-004 | render scaffold — 79/80/81 boundary at the input | COVERED |
| 3.2-COMP-005 | render scaffold — re-key scotch→rum reset + announcement + internal-ID ban | COVERED for re-key; **GAP**: R-3.2-01 deselect arm (below) |
| 3.2-COMP-006 | render scaffold — `other` type pins + Other, no dead UI, no spinner | COVERED |
| 3.2-COMP-007 | render scaffold — roles/labels/field 44pt/internal-ID ban | Partially covered: **GAP** — rows' 44pt floor and Other-row non-color `accessibilityState.selected` unasserted despite scenario naming "states" and "44pt/48dp targets" (below) |
| 3.2-INT-001 | render scaffold — hermetic composed route, fail-on-call fetch/XHR/WebSocket, zero calls, no spinner | COVERED |
| 3.2-INT-002 | `picker-extraction.atdd.test.ts` — both arms (ui-native negative pins; page-local existence + no deep imports) | COVERED | (Wave-1 note per ATDD checklist Remediation Wave 1: the ui-native negative-pin arm was renamed to `3.2-INT-002b`; the page-local module-existence arm keeps the base ID.)
| 3.2-INT-003 | repository gate `scripts/gates/check-externalized-strings.sh` + undefined-copy-key reds in COMP-001/004 (ATDD checklist strategy note; no duplicate harness by design) | COVERED |
| 3.2-INT-004 | `picker-extraction.atdd.test.ts` — network/Drizzle/IO/spinner bans over the two seams + picker modules + validation-boundary pin | COVERED |
| 3.2-INT-005 | wrapper positive totals (receipts §4) | COVERED |
| 3.2-INT-006 | all 3.1 Node + render guards green unchanged (245/245, 20 suites) | COVERED |
| AC1 | U-001–003, COMP-001–007, INT-001/004–005 | COVERED (after gap adds) |
| AC2 (UX-DR9) | INT-002/003 | COVERED |
| R-3.2-05 (accessibility — sole activated review tag) | COMP-005/007 + new COMP-007b | COVERED (after gap add) |

## 2. Gap analysis — three genuine gaps, three targeted adds (all render lane, `distillery-picker.render.test.tsx`)

1. **3.2-COMP-001b [P1]** — brief Contract Pin-Down B.2: *before a type selection the picker boundary is explicit (no unfiltered full-corpus dump)*. Every existing render test selects a type first; the `bundledNames=[]` pre-type branch was never rendered. Test proves the pre-type picker shows exactly the own pins + Other and no bundled-only row (Glenmorangie absent).
2. **3.2-COMP-005b [P0]** — R-3.2-01 ("re-key/**deselect**"): only the re-key arm existed; the `updateType([])` → `nextType=null` deselect branch (single-select re-press per the ChipGroup toggle contract) was unreached. Test proves deselect resets selection + filter + open sheet and announces exactly once with the externalized copy.
   - In-pass harness finding (fixed before commit, zero escape): `jest.spyOn` re-adopts the suite-previous spy's recorded calls on the `AccessibilityInfo` native singleton (COMP-005 announced once), so the fresh spy reported 2 calls suite-wide vs 1 in isolation; pinned with an explicit `announce.mockClear()` and a comment so the arm counts only its own transition.
3. **3.2-COMP-007b [P1]** — scenario row names "roles/labels/**states**" and "44pt/48dp **targets**" but only field-size, role, and label presence were asserted. Test asserts `minHeight ≥ 44` on every picker button row and the Other row's non-color `accessibilityState.selected` toggles false→true on activation (R-3.2-05 color-only-state and undersized-target arms).

**Explicitly not added (recorded decisions):**
- Dismiss announcement: no red-authored copy key for sheet-dismiss; contract B.6 pins only the reset announcement; inventing one would exceed the approved contract.
- Other-text reset on re-key: single `resetDistilleryPicker()` call site; its cleared-state set is already exercised across COMP-005 (selection/filter) and is not a distinct branch.
- No Node-lane adds: UNIT-001–003 and INT-002/004 arms cover every adapter/seam/static-ban branch in the brief, including unknown-type, malformed-payload, and empty-table negatives.

## 3. What was added

`apps/mobile/app/log/distillery-picker.render.test.tsx`: +3 tests (COMP-001b, COMP-005b, COMP-007b). Zero skips, zero new copy keys, zero production changes, scaffold assertions unweakened.

## 4. Validation receipts (wrapper lanes only)

| Lane | Command | Result |
|---|---|---|
| Render (affected) | `scripts/dev/test-unit.sh --render --filter=mobile` | PASS — Turbo 1/1 task successful; Jest **Suites 20/20, Tests 138/138** (135 → 138 authored) |
| Node (unaffected — no Node-lane file changed) | frozen receipt @ `27dc756` | 245/245 tests, zero skips (story Dev Agent Record / implementation receipts) |

- No-false-green counters: positive suite/test totals above; census guard tests unchanged and green; zero `.skip` in the file.
- Vacuity check on additions: every new test asserts positive observables (exact row lists, exact call count, exact a11y state object) over proven non-empty corpora (guarded by the module-level census test).

## 5. Findings / DOX

- No production defect found; no HIGH/MEDIUM findings. One harness-semantics note (spy re-adoption) fixed in-pass inside the added test itself.
- DOX closeout: no AGENTS.md contract changed (no new lane, wrapper, gate, or durable workflow). Docs intentionally left unchanged: root AGENTS.md and Child DOX Index unaffected by test-only additions.
