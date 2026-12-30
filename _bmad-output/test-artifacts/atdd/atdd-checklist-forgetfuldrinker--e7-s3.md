---
runScope: story
runKey: story-forgetfuldrinker--e7-s3
storyId: '7.3'
storyKey: !!str forgetfuldrinker--e7-s3
ticketRef: 7.3 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e7-s3.md
workflowType: testarch-atdd
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-7-3-change-folder-plain-file-format.md
resolvedSources: []
---
# Story 7.3 ATDD checklist — Change Folder & Plain-File Format (red-phase scaffolds; interleave contract)

**Task:** TEA ATDD red-phase scaffolds BEFORE DEV (story Tasks 1; the interleave contract epics.md L1310). **Worktree:** `/workspace/.worktrees/agent-7-3-change-folder-plain-file-format-20260921` · **branch** `agent/7-3-change-folder-plain-file-format-20260921` · **observed HEAD** `6446f3f3c154baa490118513d8ab2d1da98c4220` (frozen; zero tracked production edits — all writes are test-side scaffolds + evidence). **Binding inputs (hash-verified at execution):** story spec `_bmad-output/implementation-artifacts/7-3-change-folder-plain-file-format.md` @ `b8422997…` · test brief `_bmad-output/test-artifacts/test-design/test-design-story-7-3.md` @ `9ff04b36…` · readiness map `_bmad-output/implementation-artifacts/7-3-readiness-map.json` @ `f587b98d…`. **Environment:** Linux 060-dev container, node v24.18.0, pnpm 10.

## Executed RED receipts (the standing record convention — never carried committed-but-never-executed)

| Family (binding plan) | Planned cases | Files | Execution (wrapper/probe) | Observed result |
|---|---|---|---|---|
| re-point (C1; binding) | 7.3-UNIT-001 R31-1, R31-3 (+R31-2/4 carried) | NEW `apps/mobile/src/services/backup/change-folder.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` (mobile Node) | **RED exit 1** — all 21 arms shim-converted; counters 607/581/26 |
| immediate-write (C3; binding) | 7.3-UNIT-002 O31-1 | same suite (same lane) | same receipt | **RED** — shim-converted |
| old-file-untouched (E7-R05; binding) | 7.3-UNIT-002 O31-2, O31-3 | same suite (two isolated temp folders) | same receipt | **RED** — shim-converted |
| frozen-copy (AC2a; binding) | 7.3-STAT-001 ST31-1, ST31-2 | probe `_bmad-output/test-artifacts/atdd-red-story-7-3/st31-frozen-copy-probe.mjs` | `node <probe>` (static lane) | **RED exit 1** (ST31-1 binding red) with ST31-2…5 GREEN consumption receipts |
| State-B never-disabled render (non-binding, rides the same pass) | 7.3-COMP-001 W31-1…W31-7 | EXTENDED `apps/mobile/app/settings.render.test.tsx` (7 NEW arms appended; the proven C01/C02 arms byte-untouched) | `scripts/dev/test-unit.sh --render --filter=mobile` | **RED exit 1** — 7 failed / 588 passed (exactly the W31 arms; 36/37 suites pass) |
| real-store stored truth (non-binding; rides DEV with carried reasons) | 7.3-I01 I31-1…I31-5 | NEW `apps/mobile/src/services/backup/change-folder-sqlite.test.ts` (the 7.1/7.2-I01 real-SQLite harness lineage) | same mobile Node receipt | **RED** — 5/5 shim-converted over REAL migrated SQLite |
| static consumption/never-widened census (non-binding; GREEN at scaffold) | 7.3-STAT-001 ST31-3…ST31-5 | same probe | same probe receipt | **GREEN** (never carried as red receipts) |

**The 40 planned cases:** 26 planned Node/real-SQLite arms scaffolded red (R31×6 + O31×5 + F31×3 + H31×7 + I31×5), 7 render arms scaffolded red (W31×7), 5 static items executed (ST31×5: ST31-1 red + ST31-2…5 green), W31-8/9 carried to DEV with recorded reasons. No duplicate coverage; every planned-case ID is present in a named arm except the recorded carry.

**Authoritative totals (no vacuity/skip/zero-work):** Node lane `Spec Tests: 607 total, 581 passed, 26 failed` (`tests 607 · suites 73 · pass 581 · fail 26 · cancelled 0 · skipped 0`); render lane `Test Suites: 1 failed, 36 passed, 37 total; Tests: 7 failed, 588 passed, 595 total`; static probe 5/5 verdict lines recorded. Per-arm digests: `_bmad-output/test-artifacts/atdd-red-story-7-3/{node-lane-red,render-lane-red,st31-static-red-green}.md`.

## Scaffold modules (replaced by implementation, never extended as production)

| Path | Note |
|---|---|
| `apps/mobile/src/services/backup/change-folder-flow.ts` | Minimal pure SCAFFOLD: fail-closed NOT-IMPLEMENTED stub (the ports.ts marker convention) exporting the PLANNED change-trigger surface; every planned call rejects the recorded `CHANGE_FOLDER_SCAFFOLD_MARKER` and the arms' `plannedChangeCall` shims convert it to expected-vs-received. Purity holds from scaffold time (copy-free/store-free/RN-free/IO-free; zero expo imports — census-clean). **The DEV leaf REPLACES this stub; names are the brief's binding plan, final at implementation.** |

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | hash-verified `b8422997…`; Status ready-for-dev; the AC block + Interleave contract carried verbatim |
| Binding inputs present and hash-verified | pass | the brief `9ff04b36…` + readiness map `f587b98d…` re-verified before execution |
| Red scaffolds cover the binding interleave families | pass | re-point, immediate-write, old-file-untouched, frozen-copy all scaffolded and OBSERVED FAILING |
| Behavioral-RED mechanics (never import/skip/zero-work) | pass | the fail-closed marker stub + plannedChangeCall shim; two scaffold defects fixed and recorded (sqlite import paths; the silence-then-await conversion pattern) |
| Same-runtime cross-mount singleton arm REQUIRED | pass | R31-5 (change + 7.2 auto + remounted roots over THE lazy instance) + R31-6 (T-Q6 coalescing) + H31-2 + I31-5 ride ONE instance per scenario; the only reset is `setSnapshotWriterRuntime(null)` between scenarios |
| Consumed proven seams stay byte-green | pass | the T-Q spine suites, 7.1 engine suites, 7.2 auto suites, the C01/C02 render freeze arms and the CPIN pins all PASS in the same receipts (581/588 baseline pass unchanged) |
| No production code written | pass | zero tracked production edits; `settings.tsx`/`en.ts`/`content.test.ts`/engine modules byte-untouched (the ST31-4 census proves it) |
| Frozen-copy asserted, never edited | pass | the render arms assert the page-spec literal bytes; the probe asserts the additive cell's ABSENCE; zero copy edits |
| Gates executed (green receipts) | pass | externalized-strings PASS (83 files); zero-nag PASS (registry unchanged) |
| Scope/permissions | pass | allowed writes only: test-side scaffolds beside the named seams + the checklist + the red-evidence dir; zero engine-core edits; no device lane claimed |
| Evidence honesty | pass | no green/pass verdict claimed for 7.3; the reds bind before implementation; pending/no-claim obligations carried unchanged (SAF/relaunch/native AT/spoken output/representative-ARM) |

## DOX pass

Nearest owner for every touched path is the root `AGENTS.md` (no child AGENTS.md exists under `apps/mobile/` or `_bmad-output/` — re-verified). **Intentionally left unchanged:** the root contract's "Backup engine & one-time setup contract" and "Test wrappers" sections — the scaffolds instantiate the EXISTING interleave contract (recorded in the story spec + brief) without changing any durable contract, boundary, meta-key, or seam ownership; the scaffold module is transient (replaced at DEV) and self-documenting via its header. The binding inputs (story spec, brief, readiness map, epics.md, sprint-status.yaml) remain byte-for-byte untouched.
