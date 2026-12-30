---
runScope: story
runKey: story-forgetfuldrinker--e6-s3
storyId: '6.3'
storyKey: !!str forgetfuldrinker--e6-s3
ticketRef: 6.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e6-s3.md
stepsCompleted: ['step-04-generate-tests']
lastStep: 'step-04-generate-tests'
lastSaved: '2026-09-20'
workflowType: 'testarch-atdd'
generatedTestFiles:
  - 'apps/mobile/app/entry/[id]/share.render.test.tsx'
  - 'apps/mobile/src/strings/content.test.ts'
inputDocuments:
  - '_bmad-output/implementation-artifacts/6-3-preview-is-the-promise.md'
  - '_bmad-output/test-artifacts/test-design/test-design-story-6-3-preview-is-the-promise.md'
  - '_bmad-output/test-artifacts/test-design-epic-6.md'
  - 'AGENTS.md'
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-6-3-preview-is-the-promise.md
  storyId: '6.3'
  storyKey: 6-3-preview-is-the-promise
  storyFile: _bmad-output/implementation-artifacts/6-3-preview-is-the-promise.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-6-3-preview-is-the-promise.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/6-3-preview-is-the-promise.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-share-tips-frida-can-act-on/tickets/story-preview-is-the-promise-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-6-3-preview-is-the-promise.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-6-3-preview-is-the-promise.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-6.md
  current: _bmad-output/test-artifacts/test-design-epic-6.md
  status: resolved
- original: AGENTS.md
  current: AGENTS.md
  status: resolved
---

# ATDD Checklist — Story 6.3: Preview-Is-the-Promise (RED phase)

**Date:** 2026-09-20 · **Author:** TEA ATDD leaf (Project 015, phase atdd; frozen route `synthetic/hf:zai-org/GLM-5.3-Flash`) · **Primary levels:** L2 Jest/RNTL render (the dominant lane — all three binding families) + L1b mobile Node (the CPIN block; sanctioned, not binding)
**Story-delta adapter:** discovery, status-file writes, and human checkpoints waived (parent packet); bounded inputs = story spec (`Status: ready-for-dev`, sha `db1adb73…`) + story test brief (sha-pinned in the brief frontmatter; 21 planned cases; `persistenceArmRequired: no`) + Epic 6 strategy (sha `c3751bba…`, byte-untouched — hash-verified before and after this write).
**Worktree:** `agent/6-3-preview-is-the-promise-20260920` at `eec1b66b7afc20c1ed11c34e83c33928dd2b0f3a` (verified == expected HEAD before writing; clean before scaffolds; `/workspace` main worktree untouched).

## Story Summary

Story 6.3 owns the PREVIEW over the locked 6.1/6.2 seams: the page-local bubble labeled "EXACTLY WHAT SENDS:" (founder-frozen verbatim, FR-38) renders the held `composedPayload` verbatim after the radio rows (the `void composedPayload;` display-only hold is replaced by real rendering), the ✎ Edit page-local mode toggle turns the bubble into a multiline `TextInput` (session-local hold, discarded on exit through the four exhaustive discard arms), a whitespace-only edit quietly reverts at edit-mode exit, and the byte-identity contract binds preview == held payload == the single value 6.4 will hand to the OS sheet. Out of scope and forbidden: send mechanics and failure handling (6.4 — no OS-sheet invocation, no Share… action, the pre-provisioned `errorShareCompose`/`errorShareComposeAction` pair stays UNCONSUMED; `ERR_SHARE_SEND_FAILED` never exists, AD-9).

## Acceptance Criteria (verbatim, 2/2 clauses mapped)

- **Given** a composed payload from 6.2 **When** the preview renders **Then** the bubble labeled "EXACTLY WHAT SENDS:" is byte-identical to the payload handed to the OS share sheet (contract test comparing both), and nothing is appended at send time **And** ✎ Edit makes the bubble editable multiline with edits held session-local and discarded on exit, and a whitespace-only edit quietly reverts to the composed payload
- **Out of scope:** send mechanics and failure handling (6.4).

## State-transition coverage

**`concurrency=false; transitionTable=INCLUDED`** (story spec determination — no APPROVED table required before ATDD/coding; the compact 8-row edit-mode machine is mapped row→test for shared DEV/TEA semantics). Zero writes, zero persistence; the only async step is the established `cancelled` read-freshness pattern. Every row maps to a scaffolded arm: read-only preview → tap ✎ Edit → C02-1/C02-2 · editing → text change → C02-2 + C03-2 · editing → toggle off non-whitespace → C02-3 · editing → toggle off whitespace-only → C02-4 · any → target switch → C02-5 · any → landing/param-change commit → C02-6 · any → focus-return commit (D10) → C02-7 · any → screen exit → C02-8 + C03-4. No transition is uncovered.

## Scaffold Inventory (four families; the three binding interleave families each carry executed behavioral REDs)

| # | Family | Planned ids | Lane / wrapper | Scaffold home |
|---|---|---|---|---|
| R1 | Byte-identity contract (bubble == held payload; payload-VARIABLE pin; furniture boundary; single-pass honesty; the sanctioned C01-4 re-pin) | 6.3-COMP-001 C01-1…5 | Render `--render --filter=mobile` | `apps/mobile/app/entry/[id]/share.render.test.tsx` (EXTEND; every 6.1/6.2 pin preserved except the single sanctioned C01-4 re-pin) |
| R2 | Session-local edit (merged-element toggle, multiline editor, commit-as-send-value, the four exhaustive discard arms) | 6.3-COMP-002 C02-1…8 | Render `--render --filter=mobile` | same file |
| R3 | Page-local bubble + fences (UX-DR9 census, hold-never-feeds-the-seam, census extension, read-only/zero-write probes, 6.4 boundary negatives, a11y editor semantics) | 6.3-COMP-003 C03-1…6 | Render `--render --filter=mobile` | same file |
| R4 | Frozen-copy pins (three additive cells; consumed-cells continuity + unconsumed 6.4 pair) | 6.3-NODE-001 CPIN-6.3a/6.3b | Node `--filter=mobile` | `apps/mobile/src/strings/content.test.ts` (EXTEND; additive block in the CPIN convention) |

## Locked contract surface (what DEV Tasks 2–5 must implement)

- **`apps/mobile/src/strings/en.ts` additive cells** (CPIN-6.3a; suggested names — BYTES binding, a DEV rename is a sanctioned explicit re-pin): `sharePreviewLabel` "EXACTLY WHAT SENDS:" (FOUNDER-FROZEN verbatim — the trailing colon is part of the frozen bytes; changing it is a founder-level decision, forbidden at story level), `sharePreviewEditIcon` "✎" + `sharePreviewEditLabel` "Edit" (AC-grounded control bytes; distinct keys — never reused/reworded from the detail page's `entryDetailEditIcon`/`entryDetailEditLabel`). Distinct single additions, no digit tokens.
- **The bubble** (D5/D6): rendered page-local after the radio rows; the label is display furniture OUTSIDE the payload; the payload text renders the held `composedPayload` verbatim — byte-exact (including `\n`), no trim/normalization/prefix/append; the byte-identity carrier census (exactly ONE rendered text node equal to the payload) and the D5 placement pin (the payload node sits after every radio row in tree-walk order) are the render arms' teeth.
- **The ✎ Edit toggle** (D2): page-local merged-element control — button role, the host carries the composed accessible name from the frozen control bytes, children `accessible={false}`, platform minimum touch target, NO announcement on mode change (entry and exit are the same control); entering edit renders a page-local multiline `TextInput` (the 4.7 notes precedent; NO DS text-field — UX-DR9) prefilled with the current payload value; the live text IS the preview (the stale payload text unmounts); a non-whitespace toggle-off commits the edit as the held preview + send value with byte-identity re-proven on it and NO seam re-run.
- **The discard arms** (D3): target switch, landing/param-change commit, focus-return commit (D10 dance — the C01-3a focus model), screen exit (+ fresh mount) — in every arm the held edit resets and the next preview is the composer's output for the current (snapshot, target); edits never carry across a target switch (the 6.1 structural reset); no discard arm writes anything.
- **The whitespace-only quiet revert** (D4): trim-removes-every-character (empty included), evaluated at EDIT-MODE EXIT; mid-typing whitespace never hijacks live editing (the editor holds the whitespace; the composed payload is not forced back); at exit the revert is SILENT (no announcement, no error surface, no invented copy — the strict text census pins the exact expected set) and a whitespace-only value never becomes the send value.
- **The fences** (C03): the edit hold never feeds the seam (recompose inputs stay (snapshot, target); edit interactions never re-run it); the ✎ Edit toggle is the ONLY admitted new onPress class (button roles stay chrome-exit-only); zero write-queue/draft/meta engagement across the full journey; 6.4 boundary negatives (no `expo-sharing`/`Share.share`/`ShareSheet`, the compose-failure pair unconsumed, exactly one `router.push` — the sparse-note edit push); the editor's accessible name is externalized-or-derived from frozen cells, OS font scaling never disabled, no selection state on the editor.

## Red-Phase Execution Evidence (a committed scaffold never executed is NOT a freeze receipt)

### Run 1 — R1+R2+R3 (render lane) — 2026-09-20

- **Wrapper:** `scripts/dev/test-unit.sh --render --filter=mobile` (Turbo Jest/RNTL via `mobile#test:render`), HEAD `eec1b66b` + scaffolds uncommitted (identical bytes committed after the run).
- **Authoritative totals (positive execution):** `Test Suites: 1 failed, 33 passed, 34 total`; `Tests: 19 failed, 513 passed, 532 total`; Turbo `Tasks: 0 successful, 1 total` (fail-fast RED).
- **Behavioral REDs (19 — every 6.3 arm + the single sanctioned re-pin; zero import/compile/skip/zero-work failures):** C01-1…C01-4, C02-1…C02-8, C03-1…C03-6 (all RED against the verified 6.2 body — no bubble, no label, no toggle, no editor), and `6.2-COMP-001 C01-4` RED on its flipped byte-identity positive (`Expected value: "Find me other Scotchs similar to one I Loved: …"` vs `Received array: ["Tell a friend", …]` — the contract compares REAL composed bytes from scaffold time).
- **Protective greens:** all 26 pre-existing share arms and all 33 other render suites stayed green (513 passed) — the scaffold is strictly additive except the single sanctioned re-pin.
- Full digests: `_bmad-output/test-artifacts/atdd-red-evidence-6-3/render-red.md` (+ `render-red.log`, `render-red-share-suite.log`, `render-baseline-green.log` on disk, gitignored `*.log`).

### Run 2 — R4 (mobile Node lane, CPIN block) — 2026-09-20

- **Wrapper:** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), same HEAD + scaffolds.
- **Authoritative totals (positive execution):** `Spec Tests: 489 total, 483 passed, 6 failed`; Turbo fail-fast RED.
- **Behavioral REDs (2 designed):** `Story 6.3 CPIN-6.3a` (the named missing-cell RED: `sharePreviewLabel` absent — expected byte-exact `"EXACTLY WHAT SENDS:"`) and `Story 6.3 CPIN-6.3b` (the share page does not consume the preview cells yet; the 6.4-pair-unconsumed half passed).
- **Sanctioned collateral (recorded, the 6.1 precedent):** `3.1-INT-011` (+ its parent suite marker + the `content.test.ts` suite marker) — REGRESSION_GUARDS spawns `content.test.ts` standalone and asserts a clean exit; resolves when DEV Task 2 lands the cells. Not a scaffold defect; nothing weakened.
- Full digest: `_bmad-output/test-artifacts/atdd-red-evidence-6-3/node-red.md` (+ `node-red.log` on disk, gitignored).

### Interleave contract satisfaction (the three binding families each carry executed behavioral REDs)

- **byte-identity:** C01-1…C01-4 (RED) + the sanctioned C01-5 re-pin flip (RED) — the contract comparison is authored against the REAL composer's recorded bytes from scaffold time.
- **session-local-edit:** C02-1, C02-2, C02-3, C02-5…C02-8 (RED).
- **whitespace-revert:** C02-4 (RED — both the empty and whitespace-only arms + the silence/no-copy census ride the same arm).

The CPIN block (6.3-NODE-001) rides the same pre-implementation phase sanctioned by story Task 2 and is NOT one of the three binding families (brief §ATDD handoff).

## Decisions and brief-deviation records (record-only; never silent)

1. **C01-5 realized as the IN-PLACE edit of `6.2-COMP-001 C01-4` at scaffold time.** The brief's handoff says "the C01-4 re-pin scaffolded with its explicit 6.3 reason from scaffold time"; the 6.1→6.2 precedent kept re-pins DEV-side, but this brief explicitly assigns the re-pin to the scaffold. Decision: the negative block inside the 6.2 arm is replaced by the byte-identity positive (explicit 6.3 reason comment inside the test; test name/ID and every other assertion unchanged), so the arm REDs now on the missing preview and goes green exactly when DEV Tasks 2–3 land. The alternative (a new C01-5 arm + DEV flipping the old negative later) would duplicate the same assertion and leave the old negative failing at DEV with no scaffold owner. The 6.1 C02-8 / 6.2 C01-6 census arms are NOT pre-edited (they stay byte-green at scaffold time; DEV re-pins them with recorded reasons once the toggle lands — the brief preserves every pin except the single sanctioned C01-4 re-pin).
2. **Toggle/editor discovery is content-based, not testID-based.** The scaffold finds the toggle by walking onPress nodes whose accessible name composes BOTH frozen control bytes ("✎" + "Edit") and the editor by react-native `TextInput` type — no invented testID contract; a DEV rename/composition change is a sanctioned explicit re-pin. The C02-4 silence census pins the exact expected text set including the ✎/Edit control bytes as their own nodes (the merged-element children precedent); a DEV-composed single node is a recorded correction.
3. **The `ReactTestInstance` type is derived** (`ReturnType<typeof render>["root"]`) because `react-test-renderer` is not a direct app dependency (pnpm strict resolution) — no dependency added; the type is the same instance type the harness already uses.
4. **Load-contention transient recorded.** Two earlier full-lane runs at the same state showed 4 failed suites (the share suite + TIMEOUT-class failures in `catalog.render`/`_layout.render`/siblings under parallel-worker load). Proven non-interference: baseline full lane green at the same HEAD; the affected suites pass ISOLATED with the scaffolds present (45/45, 59/59); the final full-lane receipt shows exactly 1 failed suite / 19 failed tests. (See `render-red.md` §Load-contention observation.)
5. **C03-6 asserts the accessible-name SEMANTIC, not a new cell** (the brief: the cell plan is DEV-owned at implementation): the editor's accessible name must be a string-table value or a composition carrying the frozen control bytes; a DEV-invented new cell is a recorded correction, never a silent weakening.
6. **C03-1's DS-directory census is name-pattern-based** (`preview|bubble|editor` over `packages/ui-native/src/components/`) PLUS the exact ui-native import-set pin (`DrillInHeader`, `QuietError`) — a differently-named new DS component would still fail the import-set assertion; the render half proves the editor is the host `TextInput` primitive.

## Cheap checks (post-scaffold)

- `biome check` on the two touched files: 0 errors (42 warnings = the pre-existing `noNonNullAssertion` house-idiom class the 5.5/6.1 checklists recorded, plus the same class in the new arms); `tsc --noEmit -p tsconfig.json` (mobile): clean.
- Size-watch (story readiness gate 10 estimated +~150–260 for the render file; actual +780 — 19 arms across three families plus shared helpers, recorded honestly): `share.render.test.tsx` 1449 → 2229; `content.test.ts` 583 → 674. Production surfaces byte-identical: `share.tsx` (524, sha `04bd001f…`), `en.ts` (397, sha `b812d221…`), `share-decisions.ts` (178, sha `95ca89c8…`), `packages/*` untouched.
- Sibling gates NOT run at this phase (implementation-time obligations per the brief): `check-externalized-strings.sh`, `check-zero-nag-prompts.sh`, `check-purity.sh`, integration wrapper, smoke — the story spec assigns them to DEV Tasks 6–7; no new gate created.

## DOX pass observation

Root `AGENTS.md` is the nearest owner for every changed path (`_bmad-output/` has no child AGENTS.md — verified; `apps/mobile/`, `apps/mobile/app/entry/`, `apps/mobile/src/strings/` have no child AGENTS.md — verified). Root DOX left UNCHANGED: this phase adds test-only RED scaffolds and record artifacts; every root-DOX clause this story touches (the Share flow contract's 6.3 preview clauses, the merged-element/zero-nag/frozen-copy discipline) is implementation-time obligation (story Tasks 2–7), not changed by scaffolds — the Share flow contract already names the 6.3 preview bubble as page-local and 6.4-deferred. Zero production source files touched (`share.tsx`, `en.ts`, `share-decisions.ts`, `packages/domain`, `packages/ui-native`, `share-payload-wiring.test.ts` all byte-identical); zero workflow files (owner-approved Actions pause preserved); RQ-4.1 receipts/machinery, Catalog/Palate surfaces, sibling artifacts, the Epic 6 strategy, the test brief, and the story spec remain byte-for-byte untouched.

## Notes

- Coverage at the planned-test level: 21/21 planned executable cases scaffolded and executed — 19 render arms observed RED (18 new + the sanctioned C01-4 flip), 2 CPIN arms observed RED; no planned case dropped, none unbuildable as RED. The planned-passing halves inside fence arms (C01-3/C03-1/C03-5 static negatives; C03-3's non-toggle teeth; C02-4's non-vacuity baselines) are recorded as passing in the digests.
- Deferred-to-implementation cases: none. The DEV leaf replaces nothing in the scaffolds' assertions — scaffold corrections are recorded in this checklist's successor (the DEV closeout record), never silent. The 6.1 C02-8 / 6.2 C01-6 census re-pins and the zero-nag/externalized-strings/purity gate runs are DEV Tasks 3/6 obligations.
- Evidence honesty: this checklist makes no PASS claim for the story; the REDs above are the interleave contract's deliverable. Native assistive-technology traversal, native spoken output, representative-ARM evidence, and any device/browser lane stay pending/no-claim (out of this story's lanes entirely); NO performance budget (strategy L103).
- The one BMAD skill for this leaf (`bmad-testarch-atdd`) was activated in Create mode; its tri-modal step files resolved to the scaffold-generation flow; persistent facts and activation steps were empty per the team resolver.
