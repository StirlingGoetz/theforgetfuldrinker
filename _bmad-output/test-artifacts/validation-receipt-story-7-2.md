---
storyKey: '7-2-automatic-snapshot-after-every-save'
producedBy: 'dev-story leaf (GLM-5.3-Flash)'
producedOn: '2026-09-21'
worktreeHeadAtRuns: '7eea171e5257cfb8212bfe99a9d509b664308586 (scaffold HEAD; implementation committed on top of it in this worktree)'
environment: 'Linux devcontainer; node v24.18.0; pnpm 11.15.0; turbo 2.10.12; biome (repo-pinned); expo 57 / RN 0.86.2'
---

# Story 7.2 implementation — validation receipt

All runs used the repository wrappers only, from the story worktree. Positive
totals recorded from the reporters themselves, so zero-work success can never
masquerade as evidence.

## Wrapper lanes (red → green)

| Lane | Wrapper command | Result |
| --- | --- | --- |
| Node (L1/L3) | `scripts/dev/test-unit.sh --filter=mobile` | **Spec Tests: 578 total, 578 passed, 0 failed** — reporter `tests 578 / suites 71 / pass 578 / fail 0 / skipped 0 / todo 0`; executed twice consecutively (stable) |
| Render (L2) | `scripts/dev/test-unit.sh --render --filter=mobile` | **Test Suites: 37 passed, 37 total; Tests: 586 passed, 586 total** — turbo pass |

Baseline at the scaffold HEAD: node 578 total / 547 passed / 31 failed (the committed
ATDD reds), render 586 total / 2 failed. Every recorded RED reason class flipped
green with no weakening of the green-prelude pins; the 31 pre-existing node failures
and 2 render failures were exactly the 7.2 scaffold reds.

## Per-arm authoritative totals (7.2 families, `node --test` per file)

| Suite | Arms | Result |
| --- | --- | --- |
| `src/data/entry-write-real-save.atdd.test.ts` | E01 capture half ×6 | pass 6 / fail 0 |
| `src/data/entry-update-real-save.atdd.test.ts` | E01 edit half ×6 (byte-green re-assertions) | pass 6 / fail 0 |
| `src/services/backup/auto-snapshot.test.ts` | G01 ×6, C01 ×5, S01 ×5, N01 adapter half ×4 | pass 20 / fail 0 |
| `src/data/auto-snapshot-sqlite.atdd.test.ts` | I01 ×5 (real migrated SQLite) | pass 5 / fail 0 |
| `app/log/real-save-wiring.render.test.tsx` | W01-1/3/4/5/6 | green (in the render lane total) |
| `app/entry/[id]/real-save-wiring.render.test.tsx` | W01-2/3/4 | green (in the render lane total) |
| `src/services/backup/auto-snapshot-static.test.ts` | ST1 ×4 | pass 4 / fail 0 |

Planned executable-case coverage: 43/43 (E01 ×8, G01 ×6, C01 ×5, S01 ×5, N01 ×4,
I01 ×5, W01 ×6, ST1 ×4) — zero skipped, zero todo, zero vacuous counters.

## Byte-green re-assertion results (protective greens, per file)

| Suite (contract) | Result |
| --- | --- |
| `entry-write.atdd.test.ts` (3.9 capture freeze) | pass 13 / fail 0 |
| `entry-save-sqlite.atdd.test.ts` (3.9 real-store freeze) | pass 4 / fail 0 |
| `entry-update-sqlite.atdd.test.ts` (4.8-I01 real-store freeze) | pass 16 / fail 0 |
| `edit-save.atdd.test.ts` (4.8 decision freeze) | pass 12 / fail 0 |
| `queue.test.ts` (T-Q1…T-Q7 spine) | pass 10 / fail 0 |
| `atomicity.test.ts` (T-Q2…T-Q5 pipeline) | pass 8 / fail 0 |
| `serializer.test.ts` (locked envelope + meta split) | pass 5 / fail 0 |
| `backup-read.test.ts` (7.1-I01 read seam) | pass 4 / fail 0 |

## Static gates (targeted, the 7.2-relevant set)

| Gate | Result |
| --- | --- |
| `bash scripts/gates/check-externalized-strings.sh .` | PASS — `scanned 82 source files, 0 named user-facing prop literals checked, 297 keyed references seen` (additive-zero; zero new `en.ts` cells) |
| `bash scripts/gates/check-zero-nag-prompts.sh .` | PASS — `registry 3 entries (sanctioned prompts 1, declared non-prompts 2, honored hits 2, unexplained hits 0)` (the save hook is FR-42 automation, never registered) |
| `bash scripts/gates/check-network-ban.sh .` | PASS (also asserted by ST1-2 inside the node lane) |

(The same three gates also run inside the node lane through the ST1 census —
`spawnSync` green in `auto-snapshot-static.test.ts`.)

## Terminal checks

- `pnpm turbo run lint typecheck --filter=mobile` — **2 successful, 2 total** (biome check + `tsc --noEmit`).
- One biome auto-fix applied to the new glue (import organization); the 5 remaining
  warnings are pre-existing scaffold-test style warnings (`noNonNullAssertion` in the
  committed TEA files), warnings only — the lint task is error-gated and green.

## Deferred lanes (validation phase, per the 7.1 dispatch precedent)

- `scripts/dev/test-integration.sh` — halted at `scripts/tests/test-bmad-toolchain.sh`
  in this fresh worktree BEFORE any 7.2-relevant content: the BMAD materialization
  contract requires `.opencode/commands/*`, which is gitignored installer-owned
  generated state (`git check-ignore` confirms) present in the main checkout but
  absent from fresh worktrees. Environment prerequisite, not a 7.2 regression; no new
  gate, wrapper, or workflow file was introduced by 7.2 (the existing `check-*.sh`
  glob auto-picks nothing new — the test brief's "New integration gate: NONE" row).
  Device SAF/bookmark write behavior, native AT, spoken output, and representative-ARM
  evidence stay pending/no-claim (7.1's device boundary carries over unchanged).

## Recorded scaffold-mechanics corrections (never silent; intent preserved)

1. `auto-snapshot.test.ts` + `auto-snapshot-sqlite.atdd.test.ts` — `readsLog` records
   AT THE RUN'S READ INVOCATION (before the gate hold). The planned `[1]` / `[1, 3]`
   values are only meaningful at invocation; gating first made the held run log
   nothing and the released run log the release-time state, contradicting both
   planned values (C01-3/I01-4 deterministically red as written).
2. Same files — `settle()` waits bounded wall time (250 ms) instead of a fixed
   setImmediate spin. A hot setImmediate loop grants the event loop no wall time for
   real-fs threadpool I/O, so the multi-run chains (hung-release + coalesced
   follow-up) raced the I/O clock under load. A/B proof: the 60-spin loop flaked
   2–3 of 4 runs on the `G01|C01-1` set; the wall-time settle was 6/6 stable, then
   the full lanes went 578/578 twice and 586/586.
3. `auto-snapshot-sqlite.atdd.test.ts` I01-3 — the device-local seed loop no longer
   clobbers `backup_folder_reference` with the leak-probe value `"1"`: that row is
   the eligibility input read at the event, and clobbering it made the arm contradict
   G01-4's malformed-reference rule (zero enqueue — the snapshot could never exist).
   The key's device-local exclusion is still asserted by the payload loop (all five keys).

---

# REMEDIATION WAVE 1 (2026-09-21, appended — history above is never rewritten)

Findings remediated (the complete aggregated obligation packet, one wave): 
`snapshot-read-interleaves-fifo-transaction` (code-acceptance, MEDIUM blocking —
root fix), `g01-6-wiring-factory-scan-gap` (test-quality, MEDIUM blocking —
test-only), `missing-rt3-proof-per-arm` (traceability, MEDIUM — evidence map).
Advisories: `wall-time-settle-residual` (recorded; the predicate-settle swap was
NOT trivial under the wave-1 FIFO serialization — a counter-plateau predicate
would add a second nondeterminism source to the held-run arms, so the wall-time
settle stands and the advisory stays recorded), `adapter-pre-enqueue-fault-uncounted`
and `shared-api-decision-typeerror-uncounted` (both recorded only — unreachable via
the typed seams per the reviewers' own reachability analysis; no code change).

Worktree head at wave start: `dc0716937112632082244ee1f920843e4ab4c2e1` (clean).
Wave-1 remediation commit: THE branch HEAD at this receipt's close (message:
`story(7.2): remediation wave 1 — FIFO-serialized snapshot read + coverage fences`;
this appended section lands in that commit — the exact sha is the worktree's
reported HEAD, recorded in the task's result contract rather than here, since the
section cannot contain its own commit sha). Final wrapper runs re-executed on the
remediation tree: node 581/581, render 588/588, worktree clean.

## Wave-1 wrapper lanes

| Lane | Wrapper command | Result |
| --- | --- | --- |
| Node (L1/L3) | `scripts/dev/test-unit.sh --filter=mobile` | **Spec Tests: 581 total, 581 passed, 0 failed** (578 baseline + 3 new wave-1 arms: C01-6, S01-6, I01-6) |
| Render (L2) | `scripts/dev/test-unit.sh --render --filter=mobile` | **Test Suites: 37 passed, 37 total; Tests: 588 passed, 588 total** (586 baseline + 2 new wave-1 arms: W01-7, W01-8) |

## Wave-1 byte-green census (per file, identical to the baseline numbers)

`entry-write.atdd.test.ts` 13/13 · `entry-update-real-save.atdd.test.ts` 6/6 ·
`entry-save-sqlite.atdd.test.ts` 4/4 · `entry-update-sqlite.atdd.test.ts` 16/16 ·
`edit-save.atdd.test.ts` 12/12 · `queue.test.ts` 10/10 · `atomicity.test.ts` 8/8 ·
`serializer.test.ts` 5/5 · `backup-read.test.ts` 4/4 — 78/78, byte-identical counts,
zero failures (re-counted individually after the wave; nothing re-pinned).
7.1-STAT-001 structure census green (the engine core still imports zero store
modules — the FIFO seam is a STRUCTURAL type declared in `auto-snapshot.ts`, no
`/data/` import). 7.2-STAT-001 ST1 gates green. 
`pnpm turbo run lint typecheck --filter=mobile` — 2 successful, 2 total.

## Obligation 1 — snapshot-read-interleaves-fifo-transaction (root fix)

FIX: `auto-snapshot.ts` now takes `writeQueue: SnapshotFifoQueue` (a STRUCTURAL
type declared in the glue — no store import, the 7.1-STAT-001 ST1-2 purity fence
holds) bound by the composition roots to THE `StoreRuntime.writeQueue` instance —
the same FIFO the save transactions ride. Two seams serialize through it:

1. The queued snapshot run's DB read dispatches as a FIFO READ JOB at the run's
   execution time (`writeQueue.enqueue(() => readEntries())`): FIFO dispatch =
   dequeue time = post-commit of any earlier transaction, so a snapshot read can
   never execute inside an open save transaction's BEGIN→INSERT→COMMIT window and
   can never observe uncommitted rows. T-Q7 semantics unchanged — the read is
   QUEUED, never captured at enqueue; no entry payload, no serialized bytes, no
   folder reference at enqueue (unchanged).
2. The engine's bookkeeping upserts join the same serialization (the conservative
   sibling fix): `ports.meta.set` dispatches through the FIFO as queued jobs. The
   upserts remain direct-PK single-statement writes on `StoreRuntime.meta` (no
   transaction wrapper, no SQL on the queue) — only their DISPATCH rides the
   FIFO, so a concurrent transaction's ROLLBACK can never erase the timestamp.
   Eligibility reads stay AT THE EVENT and direct (they run post-commit of the
   save that fired them; entry-save transactions never touch the backup meta
   keys), unchanged.

PROVING TESTS (both lanes, the same-boot singleton arm class):
- `auto-snapshot.test.ts` **C01-6** (node): pause a save between INSERT and
  COMMIT (a held COMMIT gate on the shared FIFO), fire the snapshot mid-window,
  fail the COMMIT (the save job ROLLBACKs), and assert — via the harness sequence
  log — the exact FIFO order ROLLBACK → read → `meta-set:backup_last_timestamp`;
  the committed backup contains NO phantom row (entryCount 1, no rolled-back row),
  the readsLog never recorded the mid-window count, the timestamp survived the
  rollback, enqueueFailureCount stays 0, and the next real save re-enters via R1.
  A control assertion pins the hazard as real in the harness (the uncommitted row
  IS visible mid-transaction).
- `auto-snapshot-sqlite.atdd.test.ts` **I01-6** (the review's proving check
  verbatim over REAL migrated SQLite): same sequence with a REAL same-connection
  SELECT during the open transaction proving the uncommitted row is visible
  (the hazard), then the fix excludes it: the committed envelope contains no row
  from the rolled-back transaction, the timestamp survives, save outcome unchanged.

RECORDED WAVE-1 SCAFFOLD-MECHANICS CORRECTION (never silent): C01-1/C01-2/C01-3/
C01-5 (node) and I01-4 (sqlite) moved their in-flight hold from the read seam to
the file-port WRITE. With the wave-1 serialization, the queued run's read
dispatches through the store FIFO, so a held read would block the subsequent
saves' transactions on the same queue and the arms would deadlock; the write hold
creates the identical "run 1 in flight" coalescing window without occupying the
FIFO. Every asserted value is unchanged ([1], [1,3], reads counts, entryCounts) —
verified green in the wave-1 lanes. N01-4's title/assertion updated to the wave-1
dispatch discipline: no meta SQL rides the FIFO (the upsert stays direct-PK) and
the set executes after the save's COMMIT settles (asserted via the sequence log).

SIBLING CLASS INSPECTION (per the packet): the 7.1 setup path's run-time read
(`settings.tsx` composition) keeps its direct dispatch — pre-existing, out of
story scope, RECORDED here and in the story record as the review packet directs.
The engine core (`atomicity.ts`) is untouched — the serialization lives in the
7.2 adapter, so the T-Q1…T-Q7 proofs' semantics are unchanged (queue 10/10,
atomicity 8/8 byte-green).

## Obligation 2 — g01-6-wiring-factory-scan-gap (test-only)

FIX: G01-6's static zero-factory scan now covers the ADAPTER and BOTH composition
roots (`apps/mobile/app/log/new.tsx`, `apps/mobile/app/entry/[id]/edit.tsx`) with
the same `createSnapshotWriterQueue(`/`createSnapshotWriterCore(` doesNotMatch,
failing with the scanned path NAMED. PLANT-VERIFIED fail-closed: a byte-copy of
the capture root with a planted `createSnapshotWriterQueue();` call fails the same
scan predicate with the planted path named (asserted permanently inside G01-6 —
the plant lives in a temp copy so the real roots stay untouched; the scan
predicate is the same function the three real scans ride). W01-5's remount arm
class strengthened with **W01-7** (capture) and the edit-side sibling **W01-8**:
mount with a SEEDED StoreRuntime, spy the adapter factory, assert the composition
root BUILDS the enqueuer at mount with `writeQueue` === THE store FIFO (the same
instance the save runtime rides), unmount, remount, re-assert the same FIFO and
THE snapshot-writer singleton identity (never torn down, never re-factoryed).

## Obligation 3 — missing-rt3-proof-per-arm (evidence map)

FIX: the R3/T-Q5 coverage map is now explicit and partitions by FAILED STEP. An
inline R3 EVIDENCE MAP block sits at the top of the S01 describe in
`auto-snapshot.test.ts`, naming for each 7.1-UNIT-003 A01 spine arm (T-Q5) the
7.2 arm that proves its outcome class through the enqueue path: A01-1→S01-1+S01-2,
A01-2→consumed (7.1 engine proof), A01-3→S01-5+S01-1, A01-4→**S01-6 (NEW)**,
A01-5→consumed (setup path only; 7.2 sends `folderReference: null`), A01-6→S01-3+
S01-6, A01-7→consumed, R3→R1 loop→S01-4. S01 test titles now name the A01 arm
they prove. S01-6 (the review's "if any arm genuinely lacks a proving arm, add
it" clause) injects a bookkeeping-stage fault through the 7.2 path (the meta
upsert rejects after the rename): the final snapshot EXISTS, the timestamp is NOT
refreshed, the failure is observed + counted silently, the save still resolves
"saved" — closing the previously-unnamed A01-4/A01-6 gap. The story record's
transition table mapping is extended additively (see the story file's wave-1
section).

## Wave-1 deferred lanes (unchanged disposition)

- `scripts/dev/test-integration.sh` — re-run in this wave; halted at
  `scripts/tests/test-bmad-toolchain.sh` for the SAME recorded worktree-prerequisite
  reason (BMAD materialization contract: `.opencode/commands/*` gitignored,
  absent from fresh worktrees), BEFORE any wave-1-relevant content. Not a
  regression; the disposition stands.
- Advisories recorded only (see the wave header): `wall-time-settle-residual`
  (the swap was not trivial; recorded, not fixed),
  `adapter-pre-enqueue-fault-uncounted` and `shared-api-decision-typeerror-uncounted`
  (unreachable via the typed seams; recorded, not fixed).

---

# REMEDIATION WAVE 2 (2026-09-22, appended — history above is never rewritten)

Obligation packet: `f-1-contract-fifo-text-self-contradiction` (code-acceptance
revalidation, MEDIUM) + advisory `a-4-meta-read-direct-carve-out-unpinned` (LOW).
TEXT/RECORD-ONLY WAVE — no executable code changed: the `atomicity.ts` diff is
comment lines only; production behavior is byte-identical.

- Site 1 — root AGENTS.md meta-keys bullet: the self-contradicting "no meta SQL
  ever rides the FIFO `writeQueue`" clause retired; the bullet now states the
  current truth — bookkeeping stays direct-PK single-statement writes (never
  transaction-wrapped, never executed inside any transaction job), the auto
  path's run-time read + bookkeeping DISPATCH rides the store FIFO as standalone
  queued jobs (serialized against open save transactions — a rollback can never
  erase the timestamp), the 7.1 setup path keeps direct dispatch, and ALL meta
  READS stay direct synchronous reads outside the FIFO because no save
  transaction ever writes the meta table (the 3.9/4.8 statement builders target
  `entries`/`drafts` only) — the A-4 invariant pinned for the event-time
  eligibility reads, `readRecordOwnedSnapshotMeta`, and the per-operation
  persisted-reference resolution alike.
- Site 2 — root AGENTS.md 7.2 bullet: "(never a second timestamp writer, never
  the FIFO)" reworded to the true invariants — single timestamp writer = the
  engine's committed-write bookkeeping; its dispatch rides the FIFO on the auto
  path (setup path direct); a rollback can never erase it.
- Site 3 — `atomicity.ts` bookkeeping comment: "no meta SQL on any queue"
  replaced with "each upsert is a standalone single-statement execution at run
  time, never executed inside any transaction job"; the parenthetical now states
  the dispatch rides the FIFO as queued jobs while the SQL itself stays direct
  single-statement execution. Comment-only; zero behavior change.
- Site 4 — story record R3 addendum ("no meta SQL on the queue; only the
  DISPATCH rides the FIFO") reworded to the same formulation, and the story
  record's meta-keys reference line ("never the FIFO `writeQueue`") aligned to
  the identical wording — the three surfaces (AGENTS.md, the `atomicity.ts`
  comment, the story record) now carry ONE consistent formulation.

Post-edit proof: grep for the stale absolutes ("no meta SQL ever rides", "no
meta SQL on any queue", "no meta SQL on the queue") across the three surfaces →
zero matches; root AGENTS.md retains no lowercase "never the FIFO" clause (the
5.5 bullet's uppercase "NEVER the FIFO" describes 5.5's own direct path —
reviewer-recorded not-a-sibling). `git diff` touches exactly AGENTS.md, the
story record, and `atomicity.ts` (comment lines only).

Wrapper totals (actual, this wave, fresh execution — not cache-replay):
- `scripts/dev/test-unit.sh --filter=mobile`: PASS — 581/581 tests, 71 suites,
  0 failed, 0 skipped.
- `scripts/dev/test-unit.sh --render --filter=mobile`: PASS — 588/588 tests,
  37 suites, 0 failed.

This wave changed no executable code, so the standing wave-1 receipts remain the
authoritative execution evidence for every suite; these totals confirm green is
unchanged at the wave-2 HEAD.

DOX pass: the AGENTS.md edit IS the DOX pass for the contract text. Other docs
verified non-contradicting: `test-design-epic-7.md` / `test-design-story-7-1.md`
FIFO clauses and `queue.test.ts` TQ4-1 describe the 7.1 SETUP path (direct
dispatch retained — still true); `ports.ts`'s "never the FIFO" describes the
port seam's execution semantics (single-statement upserts never executed inside
a transaction job — still true); the 5.5 bullet describes 5.5's own direct path.
No other doc asserts the retired auto-path absolute. `atomicity.ts` header L10
("all through `StoreRuntime.meta` DIRECTLY, never the FIFO") describes the
engine core's port-call discipline — the dispatch lives in the 7.2 adapter's
port wrapper, so the engine still never touches the FIFO; left unchanged.
