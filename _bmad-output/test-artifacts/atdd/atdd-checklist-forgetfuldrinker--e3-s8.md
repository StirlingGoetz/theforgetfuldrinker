---
runScope: story
runKey: story-forgetfuldrinker--e3-s8
storyId: '3.8'
storyKey: !!str forgetfuldrinker--e3-s8
ticketRef: 3.8 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e3-s8.md
workflowStatus: in-progress
stepsCompleted: ['step-01-preflight-and-context', 'step-02-generation-mode', 'step-03-test-strategy', 'step-04-red-execution', 'step-05-handoff']
lastStep: 'step-05-handoff'
lastSaved: '2026-09-06'
workflowType: 'testarch-atdd'
sourceHead: '739945c'
status: 'in-progress'
inputDocuments:
  - _bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md
  - _bmad-output/test-artifacts/test-design/test-design-story-3-8-draft-continuity-discard.md
  - _bmad-output/test-artifacts/test-design-epic-3.md
  - _bmad/tea/config.yaml
generatedTestFiles:
  - apps/mobile/src/data/draft-payload.atdd.test.ts
  - apps/mobile/src/data/draft-sqlite.atdd.test.ts
  - apps/mobile/src/data/draft-discard.atdd.test.ts
  - apps/mobile/app/log/draft-continuity.render.test.tsx
  - apps/mobile/src/data/draft-payload.ts
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-3-8-draft-continuity-discard.md
  storyId: '3.8'
  storyKey: 3-8-draft-continuity-discard
  storyFile: _bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md
  atddChecklistPath: _bmad-output/test-artifacts/atdd-checklist-3-8-draft-continuity-discard.md
resolvedSources:
- original: _bmad-output/implementation-artifacts/3-8-draft-continuity-discard.md
  current: _bmad-output/initiative-forgetfuldrinker/tickets/epic-capture-log-a-pour-between-sips/tickets/story-draft-continuity-discard-plan.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design/test-design-story-3-8-draft-continuity-discard.md
  current: _bmad-output/test-artifacts/test-design/test-design-story-3-8-draft-continuity-discard.md
  status: resolved
- original: _bmad-output/test-artifacts/test-design-epic-3.md
  current: _bmad-output/test-artifacts/test-design-epic-3.md
  status: resolved
- original: _bmad/tea/config.yaml
  current: _bmad/custom/config.toml
  status: resolved
---

# Story 3.8 ATDD handoff

## Step 1 — Preflight (recorded)

- Stack: mobile (explicit `test_stack_type`); L1/L3 node `--test` + L2 jest-expo/RNTL; Playwright/Pact inapplicable per brief.
- Story spec sha256 verified `08bb4a55035d4db1131a8f7ecaa4bbac8c1c1de2f5f4d6559899a9a8fa07fc67` (matches brief pin).
- Worktree HEAD `739945c` (frozen spec commit `8f46ce4` + the brief commit); clean tree.
- Named initial RED witnesses (brief): U01, C01, C04/C05, U08/I02; user-directed red areas: kill/restore, debounce ≤500 ms, discard confirmation, discard sequencing.
- Playwright-utils/pactjs-utils flags true but no Playwright/Pact surface in the mobile stack; brief declares them inapplicable (recorded deviation rationale).

## Step 2 — Generation mode

AI generation from the approved story + bound brief. Mobile stack: no browser/recording surface, no E2E in scope (device/E2E/native-AT/ARM stay pending/no-claim).

## Step 3 — Freeze strategy (adopted from the brief; execution adapted to the mobile lanes)

- Lanes: L1 node `--test` (payload projection, seam contracts), L2 jest-expo/RNTL real `/log/new` route (restore, scheduling, discard arms), L3 node `--test` real migrated SQLite through the real single-writer queue. Device/E2E/native-AT/ARM: excluded, pending/no-claim.
- RED conventions (repo-established, review-accepted): active executable tests (skipped-only output cannot establish RED); failures must be behavioral — import/compile/harness/skip/zero-work never accepted; NEW module → intentionally-wrong declared RED scaffold (3.6 precedent: `intensity-state.ts`) so deep assertions run; absent export/method on an EXISTING module → named `AssertionError` "absent at baseline" after real work (3.4 precedent).
- Independent oracles: payload bytes/presence rules computed in-test from the story-pinned contract (never from the module under test); frozen copy byte-exact from the story ("Discard entry", "Discard this entry?", Keep, Discard); fixed key order oracle = `type, origin, flavors, intensity, distillery, expression`, axes `sweetDry, lightFull, smoothPunchy`.
- Freeze scope (brief's named witnesses + Task-1 arms): U01–U06 (payload projection + tolerant parse + dirty agreement + expansion derivation), U07–U09 (delete statement, discard-seam ordering/suppression), C01–C07 (restore, suppression, persist wiring ≤500 ms, exit/confirmation, parity, lifecycle, race), I01–I02 (real-SQLite round-trip, real-queue discard). C08 carried by the existing render/node suites (kept green in the same runs); I03 rides 2.4's existing launch pins + C01; G01 is gate verification at story completion, not a red scaffold.
- Existing 2.3 pins (`debounce.test.ts`, `debounce-timing.test.ts`, `draft-singleton.test.ts`, `draft-runtime.test.ts`) already cover window/no-op/last-wins/boundary-flush/singleton/failure-channel — NOT duplicated; the freeze adds only the discard/sequencing/suppression arms.

## Step 4 — RED execution and evidence (recorded 2026-09-06)

Witnesses executed through the mandated wrappers only. Every failure was inspected and confirmed BEHAVIORAL: value/assertion failures against the intentionally-wrong RED scaffold, named `AssertionError` "absent at baseline" after real green-prelude work (real queue delivered a real upsert first), or absent-UI behavioral mismatches on the real composed route. Zero import/compile/transform errors, zero skips, zero zero-work reds in either lane.

- Node lane (`scripts/dev/test-unit.sh --filter=mobile`): wrapper total **294 tests, 282 passed, 12 expected-failed** (0 skipped, 0 todo, 0 cancelled; suites 22). `mobile#test` task fails as required.
- Render lane (`scripts/dev/test-unit.sh --render --filter=mobile`): **27 suites total, 26 passed, 1 failed (the 3.8 freeze suite); 274 tests, 261 passed, 13 expected-failed** (0 skipped). Existing 26 suites — including the C08 carriers — stay green in the same runs.

Node lane failing tests (12, files `draft-payload.atdd.test.ts` / `draft-discard.atdd.test.ts` / `draft-sqlite.atdd.test.ts`):

- 3.8-U01 [P0] omit-when-unset serialization matches the independent oracle across the field-class matrix
- 3.8-U01 [P0] unchanged state re-serializes byte-identically and the all-unset form is exactly the empty payload
- 3.8-U02 [P0] serialize→parse→serialize round-trips byte-equal for every field class
- 3.8-U03 [P0] intensity is present only when at least one axis is answered and answered 0/0.5/1 stay distinct from unanswered
- 3.8-U04 [P0] tolerant parse: missing keys, explicit nulls, unknown ids and malformed payloads resolve to unset/verbatim analogues without crashing
- 3.8-U05 [P0] the content predicate agrees with the read seam's resumable-payload rule across the matrix
- 3.8-U06 [P0] expansion is derived from restored selections: expanded-family type and non-starter flavor tags expand; primary-only states do not
- 3.8-U07 [P0] delete-statement builder targets the draft singleton — RED: absent at baseline
- 3.8-U08 [P0] discard seam delivers-or-cancels then deletes through the queue — RED: absent at baseline
- 3.8-U09 [P0] post-discard scheduling and boundary flush are suppressed at the seam — RED: absent at baseline
- 3.8-I01 [P0] schedule → flush → readDraftRow reproduces the payload byte-for-byte across the field-class matrix on real migrated SQLite
- 3.8-I02 [P0] real-queue discard deletes the row and post-discard writes cannot resurrect it — RED: absent at baseline

Render lane failing tests (13, file `draft-continuity.render.test.tsx`, suite "Story 3.8 draft continuity & discard (C01–C07)"):

- 3.8-C01 [P0] seeded draft restores verbatim with zero announcements
- 3.8-C01 [P0] expanded-family type and non-starter flavor restore with derived expansion
- 3.8-C02 [P0] mount-derived restore never fires preselection, cascade resets, or announcements
- 3.8-C07 [P0] user input landing before the async mount read wins; the stale restore discards
- 3.8-C03 [P0] user changes schedule exactly one trailing-edge draft write within the window; identical payloads never re-schedule; the last payload wins
- 3.8-C03/C06 [P0] navigation-away unmount flushes the pending draft upsert and never deletes
- 3.8-C03 [P0] app-background boundary flush executes the pending draft write
- 3.8-C04 [P0] the header exit carries the frozen Discard-entry accessibility label
- 3.8-C04 [P0] a dirty draft shows the frozen confirmation with Keep safe and Discard destructive
- 3.8-C05 [P0] Keep dismisses the confirmation and returns to the intact form
- 3.8-C05 [P0] Discard clears the draft row through the data layer and exits
- 3.8-C05 [P0] Android hardware back mirrors the exit arms: consumed when dirty, default when empty
- 3.8-C06 [P0] a rejected draft write stays silent and counted through the screen wiring

Suite-internal green-prelude pins (baseline-true, kept as regression locks): 3.8-C04 empty-exits-immediately, 3.8-C06 presentational-only-never-schedules, and the node lanes' green preludes (live upsert through the real seam before each absent-capability assertion).

## Step 5 — Handoff to dev-story

What dev-story must satisfy: replace `apps/mobile/src/data/draft-payload.ts` — a **declared RED scaffold (intentionally wrong, not production behavior; must be replaced, not extended)** — with the real omit-when-unset/fixed-key-order projection, tolerant parse, resumable-agreeing content predicate, and restored-expansion derivation; add `buildDraftDeleteStatement` beside the upsert builder in `draft-writer.ts`; add the composition-root `discardDraft` seam on the draft runtime (deliver-or-cancel pending payload → FIFO singleton delete through the single-writer queue → suppress scheduling and the unmount flush); wire the real `/log/new` route for verbatim silent restore, persist-on-interaction through the existing ≤500 ms trailing-edge scheduler with background/unmount boundary flushes, and the ✕/back discard arms with the frozen copy ("Discard entry" label; "Discard this entry?" / Keep / Discard — Keep safe, Discard destructive). All 25 expected-failures above flip green with no weakening of the prelude pins; no new scheduling semantics are invented (2.3 pins stay authoritative). Device-kill/relaunch, E2E, native assistive-technology, and representative ARM evidence remain pending/no-claim obligations outside the wrappers.
