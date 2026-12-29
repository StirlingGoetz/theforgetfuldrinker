---
runScope: story
runKey: story-forgetfuldrinker--e7-s4
storyId: '7.4'
storyKey: !!str forgetfuldrinker--e7-s4
ticketRef: 7.4 @ _bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record
storyFile: ''
atddChecklistPath: _bmad-output/test-artifacts/atdd/atdd-checklist-forgetfuldrinker--e7-s4.md
workflowType: testarch-atdd
migratedFrom:
  path: _bmad-output/test-artifacts/atdd-checklist-7-4-manual-export.md
resolvedSources: []
---
# Story 7.4 ATDD checklist — Manual Export (red-phase scaffolds; interleave contract)

**Task:** TEA ATDD red-phase scaffolds BEFORE DEV (story Task 1; the interleave contract epics.md L1329). **Worktree:** `/workspace/.worktrees/agent-7-4-manual-export-20260921` · **branch** `agent/7-4-manual-export-20260921` · **observed HEAD** `d813d20983782136f3bce979b1755c5cc7bb2fab` (frozen; zero tracked production edits — all writes are test-side scaffolds + evidence). **Binding inputs (hash-verified at execution):** test brief `_bmad-output/test-artifacts/test-design/test-design-story-7-4.md` @ `1827ddba…` · story spec `_bmad-output/implementation-artifacts/7-4-manual-export.md` @ `08405a17…` · transition table `_bmad-output/implementation-artifacts/7-4-transition-table.json` @ `59081992…` · epic strategy `_bmad-output/test-artifacts/test-design-epic-7.md` @ `f1ec38ce…`. **Environment:** Linux 060-dev container, node v24.18.0.

## Executed RED receipts (the standing record convention — never carried committed-but-never-executed)

| Family (binding plan) | Planned cases | Files | Execution (wrapper) | Observed result |
|---|---|---|---|---|
| no-folder operation (works-unconfigured; AC2; binding) | E41-1, E41-2 + C41-1, C41-2, C41-10 | NEW `apps/mobile/src/services/backup/manual-export.test.ts` | `scripts/dev/test-unit.sh --filter=mobile` | **RED** — planned-module guard (expected-vs-received) |
| OS-sheet handoff (invocation seam; fire-and-forget; outcome OS-owned; binding) | C41-3, C41-4, C41-5, C41-7 + D41-2…D41-4 | NEW `manual-export.test.ts` + NEW `apps/mobile/src/services/backup/export-decisions.test.ts` | same receipt | **RED** — planned-module guard |
| transient-confirmation (the ONLY success signal; auto-revert; binding) | D41-1 + C41-8, C41-9 | same two NEW suites | same receipt | **RED** — planned-module guard |
| frozen-copy (the THREE additive cells byte-pinned + CPIN continuity; AC1d; binding) | ST41-1, ST41-2 (CPIN-7.4a/b) | EXTENDED `apps/mobile/src/strings/content.test.ts` (appended after CPIN-7.3b; the 7.1/7.3 pins byte-green in the same lane) | same receipt | **RED** — missing cells (`actual: 'undefined' · expected: 'string'`) / missing page arm |
| export render matrix (non-binding; rides the same pass; the W31 precedent) | W41-1…W41-10 red + W41-11 green | EXTENDED `apps/mobile/app/settings.render.test.tsx` (the 7.4 SANCTIONED RE-PIN of the `OUT_OF_SCOPE_LABELS` census + 11 NEW arms; the C01/C02/W31 arms byte-green) | `scripts/dev/test-unit.sh --render --filter=mobile` | **RED exit 1** — 10 failed / 596 passed (606 total); exactly W41-1…10 fail at the missing page arm (`Unable to find an element with role: button, name: Export a copy now`); W41-11 GREEN (never a red receipt) |
| real-store FIFO/zero-writes (non-binding; rides DEV Task 5; the 7.1/7.2/7.3-I01 lineage) | I41-1, I41-2 | NEW `apps/mobile/src/services/backup/export-sqlite.test.ts` (real migrated SQLite + THE real store FIFO + real temp cache seam) | same mobile Node receipt | **RED** — planned-module guard over the real-store harness |
| static consumption/never-widened census (non-binding; a RED until the binding exists is the census working) | ST41-3, ST41-4 red + ST41-5 green | EXTENDED `apps/mobile/src/services/backup/structure.test.ts` (new 7.4 describe) | same mobile Node receipt | **RED** (ST41-3 zero expo-sharing importers vs expected exactly-one; ST41-4 adapter census) + ST41-5 GREEN |

**The 37 planned cases:** 21 Node/real-SQLite arms scaffolded red (D41×6 + C41×10 + E41×3 + I41×2), 2 CPIN reds (ST41-1/2), 2 static census reds (ST41-3/4), 10 render arms red (W41-1…10); GREEN at scaffold and never carried as red receipts: W41-11, ST41-5. Every planned-case ID is present in a named arm.

**Authoritative totals (no vacuity/skip/zero-work; both lanes re-executed on the final formatted bytes):** Node lane `Spec Tests: 660 total, 631 passed, 29 failed` (`tests 634 · suites 78 · pass 607 · fail 27` + the `content.test.ts` child run `tests 26 · pass 24 · fail 2`; 631 passed = the pre-existing green baseline unchanged). Render lane `Test Suites: 1 failed, 36 passed, 37 total · Tests: 10 failed, 596 passed, 606 total`. Per-lane digests: `_bmad-output/test-artifacts/atdd-red-story-7-4/{node-lane-red,render-lane-red}.md`.

**Derived casualty (recorded, never silent):** `3.1-INT-011` (story-3-1-contract.atdd.test.ts) fails because its guard process-spawns `apps/mobile/src/strings/content.test.ts`, which carries the two BINDING CPIN reds — the guard's assertion names the guard file directly. This is the dispatch-mandated CPIN-in-place shape (the 7.3 task used a standalone probe instead because its dispatch forbade content.test.ts edits; the 7.4 dispatch explicitly lists the CPIN extension). It re-greens at DEV when the THREE additive cells land; never carried as an interleave receipt.

## Scaffold mechanics (the 7.2 no-production-stub precedent; the 7.4 dispatch hard rule)

- **Zero production code written** (the dispatch hard rule, superseding the brief's fail-closed-stub mechanics): NO `export-decisions.ts`/`manual-export.ts` stub, NO `en.ts` edit, NO `packages/ui-native` edit, NO package.json/pnpm-lock change. The 7.2 `plannedModules()` guard shape replaces the stub convention: every planned-module arm fails at the guard with a named missing-export expected-vs-received reason — import, compile, skip, and zero-work failures are never the RED observation.
- The planned contracts are documented in the scaffold headers (`export-decisions.ts` resolver shape mirroring 6.4's `resolveShareSendOutcome`; the `createManualExporter` adapter surface with the FIFO-queued read / DIRECT record-owned meta read / consumed `SNAPSHOT_FINAL_FILE_NAME` / URI+mimeType-only handoff / silent counted failures / never-rejecting `exportNow`). Module/file names are the brief's suggestion, final at implementation — bytes/behavior binding; a DEV rename is a recorded scaffold correction.
- Consumed proven seams stay byte-green from scaffold time: `serializeSnapshot`/`isAppOwnedSnapshotText`/`readRecordOwnedSnapshotMeta`, `SNAPSHOT_FINAL_FILE_NAME`, the `SnapshotFifoQueue` shape, the T-Q spine suites, the CPIN-7.1a/b + 7.3a/b pins, the C01/C02/W31 render pins — never re-pinned as failing.
- The render suite's export handoff seam double CANNOT be pre-registered (a jest.mock of the NOT-YET-EXISTING `manual-export.ts` cannot be registered — the 7.1 recorded precedent), so the sheet-count halves of W41-3/4/5 are the recorded DEV-binding carries (the DEV leaf registers the mock, arms the share/read doubles, and binds those counts). Recorded alongside: W41-8's revert-delay constant (2500 ms suggested) and the CPIN keys are the suggested spellings — DEV finalizes names, never the TEXT.

## Checklist receipt (testarch checklist, story-delta adaptation)

| Item | Verdict | Note |
|---|---|---|
| Story markdown with clear ACs exists | pass | hash-verified `08405a17…`; Status ready-for-dev; the AC block + Interleave contract carried verbatim |
| Binding inputs present and hash-verified | pass | brief `1827ddba…` + transition table `59081992…` + epic strategy `f1ec38ce…` re-verified before execution |
| Red scaffolds cover the binding interleave families | pass | no-folder operation, OS-sheet handoff, transient-confirmation, frozen-copy — all scaffolded and OBSERVED FAILING (≥1 execution each, both lanes) |
| Behavioral-RED mechanics (never import/skip/zero-work) | pass | the 7.2 planned-module guard shape (zero production stubs per the dispatch); every arm failed on a named planned-contract assertion |
| Consumed proven seams stay byte-green | pass | 631 node passes = the pre-existing baseline unchanged; 596 render passes keep C01/C02/W31 byte-green incl. the sanctioned C01-7 re-pin |
| Same-runtime singleton discipline | pass | export enters NO writer runtime (the brief's determination); the I41 arms ride THE real store FIFO instance, never a fresh factory; fresh FIFO/temp/sheet doubles per test are the sanctioned export-family harness |
| No production code written | pass | zero tracked production edits; `settings.tsx`/`en.ts`/`cta-button.tsx`/engine modules byte-untouched |
| Frozen-copy asserted, never edited | pass | the CPIN pins assert the THREE cells' byte-exact absence→(DEV)presence; the render arms assert the page-spec literal bytes; zero copy edits |
| Gates executed (green receipts) | pass | externalized-strings PASS (83 files); zero-nag PASS (registry 3 entries unchanged); network-ban PASS (101 files) |
| Scope/permissions | pass | allowed writes only: the six test-side scaffolds + the checklist + the red-evidence dir; zero engine-core edits; no device lane claimed; no workflow registration |
| Evidence honesty | pass | no green/pass verdict claimed for 7.4; the reds bind before implementation; device save-sheet UX, native AT, spoken output, representative-ARM stay pending/no-claim |

## DOX pass

Nearest owner for every touched path is the root `AGENTS.md` (no child AGENTS.md exists under `apps/mobile/` or `_bmad-output/` — re-verified). **Intentionally left unchanged:** the root contract's "Backup engine & one-time setup contract" section — the scaffolds instantiate the EXISTING interleave contract (recorded in the story spec + brief) without changing any durable contract, boundary, meta-key, or seam ownership; the root gains the Story 7.4 export bullet at the implementation step (the 7.1/7.2/7.3 scaffold precedent). The binding inputs (story spec, brief, transition table, epic strategy, epics.md, sprint-status.yaml) remain byte-for-byte untouched (hashes re-verified after the writes).
