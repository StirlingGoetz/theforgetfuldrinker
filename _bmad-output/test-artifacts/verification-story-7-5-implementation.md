# Story 7.5 implementation verification — Restore: Validate-Before-Touch, Confirm-Before-Replace

Story: `7-5-restore-validate-before-touch-confirm-before-replace` (Epic 7). Worktree branch
`agent/7-5-restore-validate-before-touch-confirm-before-replace-20260921`; base HEAD
`bc57b8739d3b1a7e6b4fc6624d4aa0c923440bee` (the committed ATDD red scaffolds + the hash-bound
story spec / transition table / test brief). The implementation HEAD is the commit that carries
this record. Environment identity: devcontainer workspace, Linux
6.18.33.2-microsoft-standard-WSL2 x86_64, Node v24.18.0, pnpm 11.15.0, all runs local through the
truncated wrappers. Binding inputs verified before any edit: story spec
`92e34f98efc284ed41a34634148b3a229ec99fc857946ae69adca1d29a838034`, transition table
`7ec63756c510668ab9a899d6a3ce968319bd73ac78a6002b385f331f5501ceea`, test brief
`428ce03f54a7494e8750c25d172335bfe23af0cc54909d63b2386e58ac86e208` (all three byte-identical to
the dispatch pins; re-verified unmodified after the work).

## Interleave receipts (the committed RED scaffolds, executed before DEV)

The scaffold red receipts ride `_bmad-output/test-artifacts/atdd-checklist-7-5-restore-validate-
before-touch-confirm-before-replace.md` + `atdd-red-story-7-5/` (committed at base HEAD): Node
lane `681 total / 638 passed / 43 failed`, render lane `13 failed / 609 passed` — all four binding
families (validate-before-touch, transactional-rollback, count-delta-gate, invalid-file) observed
FAILING before implementation. This implementation flips every one of those reds green with zero
reds lost (below).

## Implementation lanes (after DEV)

- Node lane: `scripts/dev/test-unit.sh --filter=mobile` → **681 tests / 83 suites, 681 passed,
  0 failed** (exit 0; positive authoritative totals). The 43 scaffold reds flipped green: D45-1…10
  + V45-1…8 (`restore-decisions.test.ts` — the pure validation module), C45-1…12
  (`restore-flow.test.ts` — the drain/replace/meta/proof/final-write arms), I45-1…8
  (`restore-sqlite.test.ts` — the real migrated-SQLite arms), ST45-1/2/3/4/6
  (`structure.test.ts` — the census arms). The 638 baseline passes stayed green (zero reds lost,
  zero new failures).
- Full unit lane (closeout): `scripts/dev/test-unit.sh` → **802 tests, 802 passed, 0 failed**
  (all workspace packages — includes the packages/test-utils suite over the widened recording
  double).
- Render lane: `scripts/dev/test-unit.sh --render --filter=mobile` → **37 suites / 622 tests
  passed, 0 failed** (exit 0). The 13 W45 reds flipped green (W45-1…W45-12, W45-14); W45-13 stays
  green; the 7.1/7.3/7.4 freeze families (S2/C01/C02/W31/W41) stay byte-green with the sanctioned
  re-pins.
- Not run (outside the assigned verification set; no claim): `scripts/dev/test-e2e.sh smoke` —
  the device/E2E lane stays out of this story's acceptance (the OS document-picker presentation,
  native AT, spoken output, and representative-ARM evidence stay pending/no-claim per the brief's
  exclusions; the orchestrator owns the frozen device matrix).

## Terminal verification

- `pnpm exec turbo run lint typecheck --filter=mobile` → **exit 0, 2 tasks successful**
  (biome check clean — zero errors after formatting the touched files; tsc --noEmit clean).

## Targeted gates (all PASS)

| Gate | Result |
|---|---|
| `check-externalized-strings.sh` | PASS — 88 source files scanned, 326 keyed references |
| `check-zero-nag-prompts.sh` | PASS — registry unchanged: 3 entries (1 sanctioned, 2 declared non-prompts); the restore control is never registered |
| `check-network-ban.sh` | PASS — 106 app-code files; expo-document-picker is OS-owned outward transport, not a network client |
| `check-purity.sh` | PASS |

## The reds-flipped-green mapping (which red families flipped at which commit state)

All flips landed in the ONE implementation commit (this record's commit; every lane above was
executed against the final formatted tree):

| Red family (base-HEAD receipt) | Flipping implementation |
|---|---|
| D45-1…D45-10 (7.5-UNIT-001) | NEW `apps/mobile/src/services/backup/restore-decisions.ts` (parse → fixed-key-order envelope fence → version ∈ {1} → count ≥ 0 → count == actual → unique ids → taxonomy-preserved → the consumed record-owned meta selection; the {m}/{n}/{date} gate composition; fail-closed TypeErrors) |
| V45-1…V45-8 (7.5-UNIT-003) | the same module's Zod envelope over `serializeSnapshot`'s own bytes (round-trip parity + the drifted-key-order negative) |
| C45-1…C45-12 (7.5-UNIT-002) | NEW `apps/mobile/src/services/backup/restore-flow.ts` (the sentinel-settle drain consumed through the ADDITIVE `drainSnapshotWriterForRestore` on `writer-runtime.ts`; the ONE guarded FIFO replace consumed from NEW `apps/mobile/src/data/restore-replace.ts` via the deferred dynamic import; the session-external discard AFTER the commit; the exact-set meta replacement over the ADDITIVE `MetaStore.delete`; the queued DB-count proof; the final-write ordering) |
| I45-1…I45-8 (7.5-I01) | the same seams over the REAL migrated store (the rollback probe, drain-before-replace, the FR-34 flag interplay, the draft arms, byte-identical invalid arms, the final snapshot content) |
| ST45-1/ST45-2 (the CPIN census) | the THIRTEEN additive `en.ts` cells byte-exact + the settings page consuming all thirteen |
| ST45-3 (the single-binding census) | `restore-flow.ts` owns the ONE production deferred `expo-document-picker` import (zero static importers) |
| ST45-4 (consumed-never-forked) | the flow consumes THE writer runtime (never a fresh factory); the T-Q proofs byte-green; the ERR vocabulary unchanged; `META_SEED_ROWS` stays `[]` |
| ST45-6 (the sequence-defect receipt) | `expo-document-picker@57.0.2` exact-pinned + `security/dependency-change-story7-5.json` + the OpenVEX version-6 re-baseline in the SAME wave |
| W45-1…W45-12, W45-14 (7.5-COMP-001) | the settings section-3 RESTORE surface (the always-present fixed-position never-disabled control, the gate, the State C/D overlays, the canceled-silent arms, the single-operation + queue-behind-tap semantics, the composed announcements, the epoch suppression) + the armed restore-flow mock |
| X3-lockfile-parity | the sanctioned lockfile re-baseline with the exact-hunk proof (the 7.4 pattern) |
| voice bare-label | the founder-frozen gate-cancel exception (recorded below) |

## Recorded scaffold corrections (never silent)

1. **`restore-flow.test.ts` — the harness doubles record their own events** (validate/count-read):
   the C45-1/C45-9 ordering assertions observe the flow's validate→{m}-read and
   commit→proof-read order (the other harness doubles already recorded theirs; assertion strength
   unchanged). **C45-9's proof index resolves the LAST count-read event** — the flow calls the
   same injected count seam twice by contract ({m} pre-gate, proof post-commit).
2. **`restore-flow.test.ts` — the busy-run double HOLDS at its temp write** (rawWriterPorts
   gains `writerGatePending` observation): the arms' own comments choreograph "run A is in
   flight, held at its temp write" and "Release run A: it settles"; the scaffolded double armed a
   fresh gate and returned, letting the run settle early so the core went idle before the busy
   assertions ran. The gate is armed by the test and released once; assertions unchanged.
3. **`restore-sqlite.test.ts` — the flow's writer-port seams are INJECTED**
   (`plannedFlowOptions` gains the plain dedicated-seam `readEntries` + the real temp-folder
   `createFilePort`, mirroring the Node harness): the flow takes everything injected (no store
   import; the ST1-2 fence holds) and adds the FIFO dispatch per enqueue itself.
4. **`restore-sqlite.test.ts` — the scenario exposes `queryRows` + `failFilePortWrites`**: the
   shared real file port's fault counter is settable so I45-8's failed-final-write arm injects
   the fault its header describes (TWO faults: the drain sentinel's write and the final write).
5. **`restore-sqlite.test.ts` — `finalSnapshotBytes` reads the locked FINAL snapshot name**: the
   scaffolded helper read the last WRITTEN (temp) name, which the atomicity seam's rename had
   already moved away — every settled run read as null.
6. **`restore-sqlite.test.ts` — I45-8's intact property asserted against the restored truth**:
   the pre-restore fingerprint comparison was unsatisfiable as scaffolded (the confirmed restore
   legitimately REPLACES the catalog), so the arm asserts the restored rows survive, the
   device-local keys are untouched, and NO partial bookkeeping landed from the failed writes
   (the timestamp is refreshed ONLY on a committed write).
7. **`restore-sqlite.test.ts` — I45-7's mid-window choreography de-deadlocked**: the scaffolded
   arm AWAITED the held save job (its promise never settles before the release), deadlocking the
   suite. The save job is observed un-awaited; the pre-gate read (FIFO-queued behind the open
   transaction) is awaited AFTER the release; the {m} read is bound as the REAL queued count read
   (a scripted value could never observe committed truth) and the gate composition asserts
   `currentCount === 2` directly — the strengthening the arm's own comment describes.
8. **`restore-sqlite.test.ts` — I45-8's expected snapshot order corrected to the read seam's
   authoritative sequence** (`activity_at` DESC → restored-2 first): the scaffold listed the ids
   in file order; the strengthened pin asserts the authoritative order.
9. **`settings.render.test.tsx` — the restore-flow mock registered + the frozen-copy literals
   swapped to the seeded en.ts cells** (the recorded DEV-binding carry and the scaffold's own
   recorded correction), with the composed {m}/{n}/{date} and DB-count bytes asserted and every
   DEV-binding carry filled.
10. **`voice.test.ts` — the founder-frozen gate-cancel exception**: the frozen verbatim gate
    copy ("[Restore] [Cancel]" — epics L1346/PRD L607) collides with the 2.2 bare-label voice
    rule; the exception is KEY-scoped to `settingsRestoreGateCancelLabel` with the recorded
    reason (the rule's intent is carried by the gate's full body + the paired [Restore]
    consequence; every other cell stays swept; the matcher probes stay intact).
11. **`wiring-lockfile.test.ts` — the X3 lockfile re-baseline** (the 7.4 house pattern): the
    baseline→HEAD lockfile diff is EXACTLY the sanctioned set (two mobile-importer hunks + the
    expo-document-picker package block/snapshot + the expo-router snapshot-id re-resolution);
    `pnpm install --frozen-lockfile` → "Already up to date".
12. **`scripts/tests/source-security-regression.test.cjs` — the OpenVEX version-6 assertions**
    (the same-wave re-baseline; the statements stay pinned at the inherited timestamp).
13. **`structure.test.ts` — biome format normalization only** (the committed scaffold's
    tab-indented describe block; the de-nested top-level shape is unchanged — the dispatch's
    recorded nesting correction stands).
14. **Additive-widening ripples** (the `MetaStore.delete` seam propagating through existing
    structural seams, never behavior changes): `app/_layout.tsx`'s boot meta shim gains the
    delete routing; `boot.ts`'s `BootDeps.meta` structural shape mirrors the widened seam; the
    first-open/boot/milestone-suggestion/backup-read test doubles and the
    `packages/test-utils` recording metaStore gain the delete arm (the S1 witness stays green).

## Dependency + OpenVEX re-baseline (the sequence-defect rule, same wave)

- `apps/mobile/package.json`: `"expo-document-picker": "57.0.2"` — SDK-57-aligned via
  expo@57.0.12's `bundledNativeModules.json` (`~57.0.1`); exact pin 57.0.2 (published
  2026-09-11 = 11 days at the 2026-09-22 resolution — SATISFIES the 7-day release-age policy,
  unlike the 7.4 case). Registry-only acquisition; no install lifecycle scripts; peer-only
  (expo).
- `"zod": "3.25.76"` added for the restore envelope validation — importer-only (the version was
  already in the graph via packages/validation; no new package subtree).
- `pnpm install` → +2 snapshot entries; `pnpm install --frozen-lockfile` → "Already up to date"
  (byte-stable). The complete baseline→HEAD lockfile diff is EXACTLY the sanctioned set (the
  X3 arm's recorded proof).
- `security/dependency-change-story7-5.json` recorded; `security/project015.openvex.json`
  advanced to version 6 (document timestamp 2026-09-22T23:30:00Z; the statements stay pinned at
  the inherited 2026-09-05 timestamp; the image-size patch sha unchanged) — the SAME commit wave
  as the lockfile entry, BEFORE any tree-keyed certification.
- The network-ban gate stays green: the picker is an OS-owned outward path (the constitution's
  document-picker entry), not a network client.

## Evidence honesty

No device/E2E/native claims: OS document-picker presentation/UX, native assistive-technology
traversal, spoken output, and representative-ARM evidence stay pending/no-claim (the
invocation-seam boundary). Zero telemetry/zero nag verified structurally (the registry unchanged;
nothing app-side records the restore or its outcome). The `ERR_*` vocabulary is unchanged (no new
code; `ERR_RESTORE_INVALID` keeps EXACTLY ONE State D surface and is never rendered). No schema/
migration change (`META_SEED_ROWS` stays `[]`); `.github/workflows/`, `sprint-status.yaml`, the
byte-frozen `CATALOG_SELECT`/`palate-read.ts`/`backup-read.ts` shapes, the RQ-4.1 machinery, and
`packages/domain`/`packages/ui-native` are untouched.
