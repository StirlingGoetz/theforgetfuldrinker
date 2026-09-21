# Story 7.2 ATDD RED evidence — machine-checkable digest

- **Scaffolds:** 7 new test files ONLY (zero production changes, zero existing-test edits, zero `pnpm-lock.yaml` changes), executed ≥1 time each through the truncated wrappers at worktree HEAD `c099bf3126b99a78085f55b6f8964993b8c4f4f1`; identical bytes committed with this digest (the 7.1 evidence precedent). Baseline before the scaffolds: node lane `537 total / 537 passed / 0 failed`, render lane `578 passed / 35 suites` — both green, so every failure below is scaffold-introduced and every red is for a RECORDED reason class.
- **Wrapper (node lane):** `scripts/dev/test-unit.sh --filter=mobile` (Turbo `node --test` via `mobile#test`), exit 1 (expected RED). Digest caps widened via the wrapper's env knobs (`MAX_NAME_LINES=80 MAX_DIFF_LINES=100`); raw output `/tmp/72-node.log` (outside the repo).
- **Wrapper (render lane):** `scripts/dev/test-unit.sh --render --filter=mobile` (Jest/RNTL via `mobile#test:render`), exit 1 (expected RED); raw output `/tmp/72-render.log`. The W01-2 failure line was additionally captured with a targeted single-suite diagnostic probe of the same bytes (`pnpm exec jest real-save-wiring` inside `apps/mobile` → `Tests: 2 failed, 6 passed, 8 total`), because the wrapper digest tail only carries the last failing suite.
- **Environment:** node v24.18.0, pnpm 11.15.0, turbo 2.10.12, Linux devcontainer (WSL2 kernel 6.18.33.2-microsoft-standard-WSL2).
- **Authoritative totals (positive execution, zero skipped/zero-work):** node `Spec Tests: 578 total, 547 passed, 31 failed` (reporter `tests 578 / suites 71 / pass 547 / fail 31 / skipped 0`); render `Test Suites: 2 failed, 35 passed, 37 total / Tests: 2 failed, 584 passed, 586 total`.

## RED reason classes (machine-greppable)

- `Story 7.2 RED (missing emission surface)` — the mirrored CAPTURE real-save emission seam (`onRealSave` + `realSaveEventCount()` on `createEntrySaveRuntime`) does not exist; received `undefined` where a counter/handler observation was planned (assertion messages name Story 7.2 DEV Task 2).
- `Story 7.2 RED (missing export)` — the planned glue modules `apps/mobile/src/services/backup/auto-backup-decisions.ts` + `auto-snapshot.ts` do not exist; the planned-module guard fails each arm with the named paths (assertion messages name Story 7.2 DEV Task 3). Import-crash-free by construction (caught dynamic import → named assertion).
- `Expected: "function" / Received: "undefined"` — the composition roots pass no `onRealSave` hook yet (absent wiring; W01-1/W01-2), asserted on the RECORDED factory options in the render lane.

## Per-suite evidence (command used, failing names, expected-vs-received essence)

### 7.2-UNIT-001 — emission seams (command: node wrapper above)
- RED: 6 failing / reason class `missing emission surface` — `apps/mobile/src/data/entry-write-real-save.atdd.test.ts`: **E01-1** (committed capture save → planned counter 1, received the missing-surface guard), **E01-4** (failed capture save → planned 0 observable via the absent counter), **E01-5** (pre-enqueue cancel + job-start skip → same), **E01-6** (throwing handler → fire-and-forget counter), **E01-7** (retry-of-held → 1; no-op retry → 0), **E01-8** (byte-equivalent sibling parity vs the 4.8 reference surface, which asserts green first).
- GREEN (byte-green re-assertions of the EXISTING proven 4.8 seam — never red receipts): `apps/mobile/src/data/entry-update-real-save.atdd.test.ts` 6/6 passed — **E01-2** (committed edit save → `realSaveEventCount()` 1), **E01-3** (zero-diff → "no-op", 0 events, 0 statements), **E01-4** (UPDATE failure → 0 events, ROLLBACK, held), **E01-5** (both cancel windows → 0 events), **E01-6** (THROWING handler → save still resolves "saved", counter 1 — new coverage), **E01-7** (retry → 1; idle retry → "no-op", 0).

### 7.2-UNIT-002 — eligibility gate + enqueue adapter consumption shape (node wrapper)
- RED: 6 failing / reason class `missing export` — `apps/mobile/src/services/backup/auto-snapshot.test.ts`: **G01-1** (configured → planned exactly-one-enqueue + full locked envelope; received the module guard), **G01-2** (unconfigured → zero enqueue), **G01-3** (stray sentinel "true" → zero enqueue, never fabricated), **G01-4** (malformed folder reference ×2 → zero enqueue), **G01-5** (meta read failure → silent no-enqueue; per-event re-read; determinism/immutability/TypeError arms), **G01-6** (zero fresh-factory calls in the adapter source + THE-singleton coalescing proof over a seeded hung run).

### 7.2-UNIT-003 — coalescing/serialization, the SAME-BOOT singleton arm (node wrapper)
- RED: 5 failing / reason class `missing export` — same file: **C01-1** (ONE store runtime + THE writer singleton across simulated remounts; fresh-runtime harnesses forbidden), **C01-2** (3 rapid saves → planned reads `[1]` while running then exactly 2 total; ≤1 queued), **C01-3** (queued follow-up re-reads at ITS run time → planned `readsLog [1, 3]`), **C01-4** (no interleaved partial snapshots; complete envelopes only), **C01-5** (cross-seam coalescing: edit + capture into the ONE writer).

### 7.2-UNIT-004 — failure-silent + retry-at-next-save (node wrapper)
- RED: 5 failing / reason class `missing export` — same file: **S01-1** (failing destination → save STILL resolves "saved"), **S01-2** (zero surfaces; silent backup-side counter; no new ERR code), **S01-3** (timestamp NOT refreshed on failure), **S01-4** (no inline retry; next save re-enters via R1 and commits), **S01-5** (silence unconditional under unconfigured/meta-read-failure + failing destination).

### 7.2-UNIT-005 — no-op exclusion + timestamp truth, adapter half (node wrapper)
- RED: 4 failing / reason class `missing export` — same file: **N01-1** (zero-diff edit save → NO eligibility read, zero enqueue), **N01-2** (capture always-real → enqueues when eligible), **N01-3** (cancel → no eligibility read, no enqueue), **N01-4** (timestamp refreshed ONLY on a committed snapshot write; FIFO never sees a meta write). Emission-side negatives ride the byte-green edit arms above.

### 7.2-I01 — real migrated SQLite (node wrapper)
- RED: 5 failing / reason class `missing export` — `apps/mobile/src/data/auto-snapshot-sqlite.atdd.test.ts`: **I01-1** (commit→enqueue→run-time read-back; content = real store truth via the real MetaStore sentinel + reference), **I01-2** (FR-34 flag travels; stray value = absence), **I01-3** (zero device-local leakage + seeded draft excluded), **I01-4** (rapid saves coalesce to latest; failed write + retry-at-next-save with the catalog byte-intact), **I01-5** (locked envelope, fixed key order, `entryCount` = real row count, authoritative order).

### 7.2-COMP-001 — composition-root wiring + render silence (render wrapper)
- RED: 2 failing / reason class `absent wiring` (`Expected: "function" / Received: "undefined"` on the recorded factory options) — `apps/mobile/app/log/real-save-wiring.render.test.tsx` **W01-1** (capture root passes no hook; save promise byte-unchanged prelude green) and `apps/mobile/app/entry/[id]/real-save-wiring.render.test.tsx` **W01-2** (edit root is not yet the 4.8 hook's first consumer).
- GREEN (census/regression arms riding DEV — never red receipts): **W01-3** capture + edit zero-UI census (zero backup surfaces, zero backup announcements, edit save fully silent), **W01-4** capture + edit save outcomes unchanged with an unreadable meta seam, **W01-5** (remounts re-consume THE writer singleton), **W01-6** (zero telemetry/no-nag census). 6 of 8 arms green in the two new suites (`Tests: 2 failed, 6 passed, 8 total`).

### 7.2-STAT-001 — static census (node wrapper; compile-time fences, never red receipts)
- GREEN: 4/4 passed — `apps/mobile/src/services/backup/auto-snapshot-static.test.ts`: **ST1-1** (externalized-strings gate green; `en.ts` carries no snapshot copy), **ST1-2** (network-ban gate green; no telemetry identifiers in the 7.2 surface sources), **ST1-3** (zero-nag gate green — the hook is never registered; CATALOG_SELECT/palate-read/backup-read/RQ-4.1 fences intact), **ST1-4** (no workflow registration; `META_SEED_ROWS` stays `[]`; schema ownership-split keys pinned).

## Protective greens

All 537 pre-existing node tests and all 35 pre-existing render suites stayed at their baseline-green counts (547 = 537 + 10 byte-green scaffold arms; 584 = 578 + 6 census arms). No existing test file was modified; no production source was touched (`git status` shows the 7 new test files only).

## Scaffold-mechanics deviations from the brief (recorded, never silent)

- The brief's EXTEND targets (`entry-write.atdd.test.ts`, `entry-update-sqlite.atdd.test.ts`, the render suites) are respected as CO-LOCATION only: the dispatch binds this task to new test files only, so the arms live in sibling files (`*-real-save.*`, `auto-snapshot*`) instead of inside the existing suites.
- The 7.1-style NOT-IMPLEMENTED production stubs are NOT used (the dispatch forbids production changes); the behavioral-RED mechanics are the caught-dynamic-import guard (`missing export`) for absent modules and missing-surface/absent-wiring assertions for absent seams — per the dispatch's own "clear missing-export/wiring reason" provision. Import/compile/skip/zero-work failures: none.

**Generated by:** BMad TEA Agent — ATDD red-phase scaffolds (story 7.2 step 5)
