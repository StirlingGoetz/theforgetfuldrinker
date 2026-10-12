import assert from "node:assert/strict";
import { rename } from "node:fs/promises";
import { beforeEach, describe, test } from "node:test";
import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import {
	autoHarness,
	CLOCK,
	gate,
	plannedModules,
	REFERENCE,
	REFERENCE_KEY,
	SENTINEL_KEY,
	TIMESTAMP_KEY,
} from "./auto-snapshot.test.helpers.ts";
import { setSnapshotWriterRuntime } from "./writer-runtime.ts";

// F012 (H5): the S01 (failure-silent + retry-at-next-save) + N01
// (no-op exclusion + timestamp truth) arms split from
// auto-snapshot.test.ts into this focused retry file; the shared
// harness rides in auto-snapshot.test-helpers.ts (test-support module).

describe("Story 7.2 failure-silent + retry-at-next-save (7.2-UNIT-004 S01)", () => {
	beforeEach(() => {
		setSnapshotWriterRuntime(null);
	});

	test("7.2-UNIT-004 S01-1 [P0] a failing backup destination (injected file-port fault) — proves the T-Q5 A01-1/A01-3 temp-write failed arm through the 7.2 path: the save STILL resolves 'saved' byte-unchanged — the pipeline is never gated on backup state — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const edits = h.editRuntime(enqueuer.onRealSave);
			h.failWrites(true);
			const outcome = await edits.saveEdits(h.editInput({ notes: "Edited note." }));
			await h.settle();
			await h.untilEnqueueFailures(1);
			assert.equal(
				outcome,
				"saved",
				"Story 7.2 RED: expected the save to resolve 'saved' regardless of backup health, received a save gated on the failing destination",
			);
			assert.ok(
				h.statements.some((statement) => statement.sql === "COMMIT"),
				"the store transaction committed",
			);
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				false,
				"the failed write left the snapshot ABSENT (never partial)",
			);
			assert.ok(
				enqueuer.enqueueFailureCount() >= 1,
				"the backup failure was observed and counted on the BACKUP side",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-004 S01-2 [P0] zero surfaces — the A01-1 silence half: the failed write is observed + counted silently on the BACKUP side, never on the save's error channel, and no new error code exists — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const failures: unknown[] = [];
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
			const edits = h.editRuntime(enqueuer.onRealSave);
			h.failWrites(true);
			await edits.saveEdits(h.editInput({ notes: "Edited note." }));
			await h.settle();
			await h.untilEnqueueFailures(1);
			assert.equal(
				edits.saveErrorCount(),
				0,
				"the save's error channel never heard about the backup failure",
			);
			assert.equal(
				failures.length,
				1,
				"the silent backup-side observer received exactly the one failure",
			);
			assert.equal(
				enqueuer.enqueueFailureCount(),
				1,
				"the silent counter incremented once for the failed run",
			);
			assert.ok(
				!failures.some((failure) => String(failure).includes("ERR_BACKUP_FAILED")),
				"no ERR code rides the automation path (NFR-9: ERR_BACKUP_FAILED's only surface remains 7.1's setup panel)",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-004 S01-3 [P0] the timestamp is NOT refreshed on failure — the A01-6 timestamp-staleness outcome through the 7.2 path (T-Q5 wave-1 order consumed) — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.failWrites(true);
			await capture.saveEntry(h.captureInput());
			await h.settle();
			await h.untilEnqueueFailures(1);
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"Story 7.2 RED: backup_last_timestamp must not be refreshed by a failed snapshot write",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-004 S01-4 [P0] retry-at-next-save — the R3→R1 loop itself: NO inline retry — the NEXT real save re-enters via R1 and its follow-up commits — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const failures: unknown[] = [];
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.failWrites(true);
			await capture.saveEntry(h.captureInput({ type: "scotch" }));
			await h.settle();
			await h.untilEnqueueFailures(1);
			assert.equal(enqueuer.enqueueFailureCount(), 1, "the first write failed silently");
			assert.equal(h.reads(), 1, "one run happened");
			h.failWrites(false);
			await h.settle();
			assert.equal(
				h.reads(),
				1,
				"NO inline retry: nothing re-runs between the failure and the next save",
			);
			await capture.saveEntry(h.captureInput({ type: "rum" }));
			await h.settle();
			assert.equal(h.reads(), 2, "the next real save re-entered via R1");
			assert.equal(
				enqueuer.enqueueFailureCount(),
				1,
				"the retry-at-next-save committed — no new failure",
			);
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"the follow-up committed the snapshot",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(payload.entryCount, 2, "the committed snapshot is full-not-delta");
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY && set.value === CLOCK),
				true,
				"the committed write refreshed the timestamp",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-004 S01-5 [P0] silence is unconditional — the A01-3 no-touch half (zero enqueue work reaches the destination): with an unconfigured OR meta-read-failing gate and a failing destination, ZERO enqueue work happens and nothing surfaces — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		for (const mode of ["unconfigured", "read-failure"] as const) {
			const h = autoHarness();
			try {
				if (mode === "unconfigured") {
					// No meta rows at all.
				} else {
					h.meta.failGets(true);
				}
				h.failWrites(true);
				const failures: unknown[] = [];
				const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
				enqueuer.onRealSave();
				await h.settle();
				assert.equal(h.reads(), 0, `${mode}: no snapshot run started`);
				assert.equal(h.writes(), 0, `${mode}: the failing destination was never touched`);
				assert.equal(
					enqueuer.enqueueFailureCount(),
					0,
					`${mode}: no enqueue happened, so no enqueue failure exists`,
				);
				assert.deepEqual(failures, [], `${mode}: nothing surfaced`);
			} finally {
				await h.cleanup();
			}
		}
	});

	test("7.2-UNIT-004 S01-6 [P0] a bookkeeping-stage failure through the 7.2 path (the A01-4/A01-6 class — the review's missing arm): the meta upsert fault lands AFTER the rename, so the final snapshot EXISTS, the timestamp is NOT refreshed, the failure is observed + counted silently, and the save still resolves 'saved'", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const failures: unknown[] = [];
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
			const edits = h.editRuntime(enqueuer.onRealSave);
			// The wave-1 FIFO dispatch makes the fault injection honest: the
			// bookkeeping upsert executes as a FIFO job, and its rejection
			// propagates to the engine's failed arm — the counted path, never
			// an uncounted escape.
			h.meta.failSets(true);
			const outcome = await edits.saveEdits(h.editInput({ notes: "Edited note." }));
			await h.settle();
			await h.untilEnqueueFailures(1);
			assert.equal(
				outcome,
				"saved",
				"the save still succeeds locally with a failing bookkeeping stage (FR-43)",
			);
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"A01-4 shape: the rename already committed the final snapshot — it exists while bookkeeping failed",
			);
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"A01-6 shape: the timestamp was NOT refreshed — staleness is the only signal (NFR-2)",
			);
			assert.equal(
				enqueuer.enqueueFailureCount(),
				1,
				"the bookkeeping failure was observed + counted on the BACKUP side (the counted arm, never an uncounted escape)",
			);
			assert.equal(failures.length, 1, "the silent observer received the failure");
			assert.equal(
				edits.saveErrorCount(),
				0,
				"the save's error channel never heard about the backup failure",
			);
		} finally {
			await h.cleanup();
		}
	});
});

// ---------------------------------------------------------------------------
// 7.2-UNIT-005 — no-op exclusion (R4; FR-25/AD-4) + timestamp truth (N01).
// The emission-side negatives live in the entry-write/entry-update suites; the
// adapter-side negatives (no eligibility read, no enqueue) live here.
// ---------------------------------------------------------------------------

describe("Story 7.2 no-op exclusion + timestamp truth (7.2-UNIT-005 N01, adapter half)", () => {
	beforeEach(() => {
		setSnapshotWriterRuntime(null);
	});

	test("7.2-UNIT-005 N01-1 [P0] a zero-diff edit save triggers NOTHING: no event, NO eligibility read, zero enqueue (FR-25/AD-4) — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const edits = h.editRuntime(enqueuer.onRealSave);
			const outcome = await edits.saveEdits(h.editInput({ touched: ["notes"] }));
			await h.settle();
			assert.equal(outcome, "no-op");
			assert.deepEqual(
				h.meta.gets(),
				[],
				"Story 7.2 RED: the no-op save must not even read eligibility from meta",
			);
			assert.equal(h.reads(), 0, "no snapshot run for a no-op save");
			assert.equal(h.writes(), 0, "no file operations for a no-op save");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-005 N01-2 [P0] capture is always-real (the verdict tap IS the save): every committed capture save enqueues when eligible — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(h.captureInput());
			await h.settle();
			assert.equal(h.reads(), 1, "Story 7.2 RED: the always-real capture save must enqueue");
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"the snapshot committed after the capture save",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-005 N01-3 [P0] Discard/cancel never commit → never emit → never enqueue: no eligibility read, no enqueue work — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(h.captureInput(), { isCancelled: () => true });
			await h.settle();
			assert.deepEqual(h.meta.gets(), [], "a cancelled save never reaches the eligibility gate");
			assert.equal(h.reads(), 0, "nothing enqueued for a cancelled save");
			assert.equal(h.writes(), 0, "no file operations for a cancelled save");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-005 N01-4 [P0] backup_last_timestamp is refreshed ONLY on a committed snapshot write through the 7.2 path: a committed real save WITHOUT an eligible backup never touches it, and (remediation wave 1) the bookkeeping upsert EXECUTES as a FIFO job dispatched after the save's COMMIT — a direct-PK write that never joins an open transaction — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		// (a) committed real save WITHOUT an eligible backup → no timestamp write.
		const h1 = autoHarness();
		try {
			const enqueuer1 = adapter.createAutoSnapshotEnqueuer(h1.deps([]));
			const capture1 = h1.captureRuntime(enqueuer1.onRealSave);
			await capture1.saveEntry(h1.captureInput());
			await h1.settle();
			assert.equal(
				h1.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"Story 7.2 RED: an ineligible real save must never touch backup_last_timestamp",
			);
		} finally {
			await h1.cleanup();
		}
		// (b) eligible + committed run → the engine's bookkeeping writes it once.
		const h2 = autoHarness();
		try {
			h2.meta.seed(SENTINEL_KEY, "1");
			h2.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer2 = adapter.createAutoSnapshotEnqueuer(h2.deps([]));
			const capture2 = h2.captureRuntime(enqueuer2.onRealSave);
			await capture2.saveEntry(h2.captureInput());
			await h2.settle();
			const timestampWrites = h2.meta.sets().filter((set) => set.key === TIMESTAMP_KEY);
			assert.equal(
				timestampWrites.length,
				1,
				"exactly ONE timestamp write, by the engine's committed-write bookkeeping (T-Q4) — never a second writer",
			);
			assert.equal(timestampWrites[0]?.value, CLOCK);
			// Remediation wave 1: the upsert's DISPATCH rides the store FIFO as
			// a queued job (serialized against open save transactions), while
			// the write itself stays a direct-PK single statement — no SQL for
			// the meta table ever rides the queue, and the set EXECUTES only
			// after the save's COMMIT settled (the C01-6 arm proves the
			// rollback-survival property end to end).
			assert.equal(
				h2.statements.some((statement) => /"meta"/.test(statement.sql)),
				false,
				"no meta SQL rides the FIFO — the upsert is a direct-PK write dispatched as a queued job",
			);
			assert.ok(
				h2.sequence.indexOf("COMMIT") > -1 &&
					h2.sequence.indexOf("meta-set:backup_last_timestamp") > h2.sequence.indexOf("COMMIT"),
				"the timestamp upsert executed AFTER the save's COMMIT settled (FIFO dispatch, never inside the transaction)",
			);
		} finally {
			await h2.cleanup();
		}
	});
});
