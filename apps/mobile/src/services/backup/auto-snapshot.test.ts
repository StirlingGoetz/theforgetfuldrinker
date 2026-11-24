import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, test } from "node:test";
import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import type { AutoSnapshotMetaRead } from "./auto-snapshot.test.helpers.ts";
import {
	autoHarness,
	CLOCK,
	gate,
	metaDouble,
	plannedModules,
	REFERENCE,
	REFERENCE_KEY,
	SENTINEL_KEY,
	TIMESTAMP_KEY,
} from "./auto-snapshot.test.helpers.ts";
import { createSnapshotWriterCore } from "./queue.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

// F012 (H5): the G01 (eligibility gate) + C01 (coalescing/serialization)
// arms stay in this file; the S01/N01 retry+no-op arms live in
// auto-snapshot.retry.test.ts; the shared harness rides in
// auto-snapshot.test-helpers.ts (test-support module).

describe("Story 7.2 eligibility gate + enqueue adapter (7.2-UNIT-002 G01)", () => {
	beforeEach(() => {
		// The ONLY sanctioned lane reset: the existing writer-runtime seam swap.
		setSnapshotWriterRuntime(null);
	});

	test('7.2-UNIT-002 G01-1 [P0] configured backup (exact-"1" sentinel + well-formed reference, read AT the event) → a real save enqueues exactly ONE snapshot into THE singleton; the queued run reads the dedicated seam at run time and commits the full locked envelope — RED: the glue modules are absent', async () => {
		const { decisions, adapter } = await plannedModules();
		const h = autoHarness();
		try {
			// Eligibility purity prelude (green once the decision module lands).
			assert.equal(
				decisions.decideAutoSnapshotEligibility({
					autoConfigured: "1",
					folderReferenceText: JSON.stringify(REFERENCE),
				}),
				true,
				'the exact-"1" sentinel + well-formed reference are eligible',
			);
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(h.captureInput());
			await h.settle();
			assert.equal(
				h.meta.gets().includes(SENTINEL_KEY),
				true,
				"eligibility is read from persisted meta AT the event, never module memory",
			);
			assert.equal(h.reads(), 1, "exactly one enqueue → exactly one run-time read");
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"Story 7.2 RED: expected the snapshot to be written after the real save, received no file — the enqueue adapter is absent",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as Record<
				string,
				unknown
			>;
			assert.equal(payload.entryCount, h.entries.length, "full snapshot — the real row count");
			assert.deepEqual(
				(payload.entries as Array<Record<string, unknown>>).map((entry) => entry.id),
				h.entries.map((entry) => entry.id),
				"entries ride the dedicated read seam verbatim",
			);
			const timestampWrites = h.meta.sets().filter((set) => set.key === TIMESTAMP_KEY);
			assert.equal(
				timestampWrites.length,
				1,
				"backup_last_timestamp is refreshed exactly once, by the engine's committed-write bookkeeping",
			);
			assert.equal(timestampWrites[0]?.value, CLOCK);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-002 G01-2 [P0] absent/unconfigured backup → ZERO enqueue (silent, honest State A semantics) — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(h.captureInput());
			await h.settle();
			assert.equal(h.reads(), 0, "nothing enqueued without configuration");
			assert.equal(h.writes(), 0, "no file operations at all");
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"no timestamp write without an eligible snapshot",
			);
			assert.equal(enqueuer.enqueueFailureCount(), 0, "a silent no-enqueue is not a failure");
		} finally {
			await h.cleanup();
		}
	});

	test('7.2-UNIT-002 G01-3 [P0] a stray sentinel (≠ exactly "1") is not-set — never fabricated eligibility, zero enqueue — RED: the glue modules are absent', async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "true"); // stray value: not the exact "1" sentinel
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			enqueuer.onRealSave();
			await h.settle();
			assert.equal(h.reads(), 0, "a stray sentinel must never fabricate eligibility");
			assert.equal(h.writes(), 0, "no enqueue work on a stray sentinel");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-002 G01-4 [P0] an unreadable/stray/malformed folder reference → zero enqueue — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		for (const referenceText of ["not-json", JSON.stringify({ platform: "android-saf" })]) {
			const h = autoHarness();
			try {
				h.meta.seed(SENTINEL_KEY, "1");
				h.meta.seed(REFERENCE_KEY, referenceText);
				const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
				enqueuer.onRealSave();
				await h.settle();
				assert.equal(
					h.reads(),
					0,
					`a malformed folder reference (${referenceText}) must never enqueue`,
				);
				assert.equal(h.writes(), 0, "no enqueue work on a malformed reference");
			} finally {
				await h.cleanup();
			}
		}
	});

	test("7.2-UNIT-002 G01-5 [P0] a meta READ failure is a silent no-enqueue; eligibility is re-read PER EVENT (never module memory) and the decision module is deterministic, input-immutability-proven and fail-closed — RED: the glue modules are absent", async () => {
		const { decisions, adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const failures: unknown[] = [];
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
			h.meta.failGets(true);
			enqueuer.onRealSave();
			await h.settle();
			assert.equal(h.reads(), 0, "a meta read failure resolves to the silent no-enqueue arm");
			assert.equal(h.writes(), 0, "no enqueue work on a read failure");
			assert.equal(
				enqueuer.enqueueFailureCount(),
				0,
				"a meta read failure is not an enqueue failure — it is honest State A",
			);
			// Eligibility is read PER EVENT: two events re-read persisted meta.
			h.meta.failGets(false);
			enqueuer.onRealSave();
			await h.settle();
			enqueuer.onRealSave();
			await h.settle();
			assert.equal(
				h.meta.gets().filter((key) => key === SENTINEL_KEY).length,
				2,
				"each event re-reads the sentinel — never a cached/module-memory eligibility",
			);
			// Decision-module purity arms.
			const read: AutoSnapshotMetaRead = {
				autoConfigured: "1",
				folderReferenceText: JSON.stringify(REFERENCE),
			};
			assert.equal(decisions.decideAutoSnapshotEligibility(read), true);
			assert.equal(decisions.decideAutoSnapshotEligibility(read), true, "deterministic");
			assert.deepEqual(
				read,
				{
					autoConfigured: "1",
					folderReferenceText: JSON.stringify(REFERENCE),
				},
				"the input record is never mutated",
			);
			assert.throws(
				// Malformed read records fail closed (the 5.5 exact-sentinel house pattern).
				() => decisions.decideAutoSnapshotEligibility(null as unknown as AutoSnapshotMetaRead),
				TypeError,
				"a malformed read record fails closed with TypeError",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-002 G01-6 [P0] consumption shape: zero fresh-factory calls in the wiring — the adapter AND ALL THREE composition roots — plant-verified fail-closed, and THE singleton is consumed — a request coalesces into an already-running pipeline instead of starting a second one — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			// Static half of the census (remediation wave 1, review finding
			// g01-6-wiring-factory-scan-gap): the scan now covers the ADAPTER and
			// ALL THREE composition roots (log/new.tsx + entry/[id]/edit.tsx +
			// entry/[id].tsx — the wiring is all four), and the scan is
			// plant-verified fail-closed below: a planted per-root factory call
			// must fail the scan NAMING the scanned path.
			const assertNoFreshFactory = (repoPath: string, source: string): void => {
				assert.doesNotMatch(
					source,
					/createSnapshotWriterQueue\s*\(|createSnapshotWriterCore\s*\(/,
					`Story 7.2 RED: ${repoPath} must consume getSnapshotWriterRuntime(), never a per-save factory ` +
						"(createSnapshotWriterQueue/createSnapshotWriterCore)",
				);
			};
			assertNoFreshFactory(
				"apps/mobile/src/services/backup/auto-snapshot.ts",
				readFileSync(join(import.meta.dirname, "auto-snapshot.ts"), "utf8"),
			);
			assertNoFreshFactory(
				"apps/mobile/app/log/new.tsx",
				readFileSync(join(import.meta.dirname, "../../../app/log/new.tsx"), "utf8"),
			);
			assertNoFreshFactory(
				"apps/mobile/app/entry/[id]/edit.tsx",
				readFileSync(join(import.meta.dirname, "../../../app/entry/[id]/edit.tsx"), "utf8"),
			);
			assertNoFreshFactory(
				"apps/mobile/app/entry/[id].tsx",
				readFileSync(join(import.meta.dirname, "../../../app/entry/[id].tsx"), "utf8"),
			);
			// Plant-verify (fail-closed): a byte-copy of the capture root with a
			// planted per-root factory call must FAIL the same scan with the
			// planted path named in the failure. The plant lives in a temp copy
			// so the real roots stay untouched; the scan predicate is the SAME
			// function the four real scans just rode, so a future scan
			// regression cannot pass silently.
			const plantDir = mkdtempSync(join(tmpdir(), "fd-backup-72-plant-"));
			try {
				const rootSource = readFileSync(
					join(import.meta.dirname, "../../../app/log/new.tsx"),
					"utf8",
				);
				const plantedPath = join(plantDir, "planted-log-new.tsx");
				await writeFile(
					plantedPath,
					`${rootSource}\n// PLANT (7.2 G01-6 plant-verify): const q = createSnapshotWriterQueue();\n`,
					"utf8",
				);
				const plantedSource = await readFile(plantedPath, "utf8");
				let plantedMessage = "";
				try {
					assertNoFreshFactory(plantedPath, plantedSource);
				} catch (error) {
					plantedMessage = String((error as Error).message);
				}
				assert.match(
					plantedMessage,
					/createSnapshotWriterQueue/,
					"the plant-verify arm must FAIL on the planted factory call (fail-closed scan)",
				);
				assert.match(
					plantedMessage,
					/planted-log-new\.tsx/,
					"the scan failure must NAME the scanned path (the review's fail-closed requirement)",
				);
			} finally {
				rmSync(plantDir, { recursive: true, force: true });
			}
			// Behavioral half: seed THE singleton with a hung run in its OWN temp dir.
			const hungDir = mkdtempSync(join(tmpdir(), "fd-backup-72-hung-"));
			// M6/F082: the gate and the enqueue promise are scoped OUTSIDE the
			// try so the finally can ALWAYS release the gate and JOIN the
			// writer on every exit path — the singleton's promise is RETAINED,
			// never a void discard, so no work outlives the checks or races
			// the directory cleanup below.
			const hungGate = gate();
			let hungEnqueue: Promise<SnapshotWriteResult> | undefined;
			try {
				// M6/F082: an explicit READ-START entry latch on the hung port —
				// the busy-state assertion below samples a PROVEN parked run
				// (its first read is deliberately held), never an assumed one,
				// and deliberately does NOT await the held writer itself.
				let signalHungReadStart!: () => void;
				const hungReadStart = new Promise<void>((resolve) => {
					signalHungReadStart = resolve;
				});
				const hungPorts: SnapshotWritePorts = {
					readEntries: async () => {
						signalHungReadStart();
						await hungGate.promise;
						return [];
					},
					serialize: (entries, exportedAt) => JSON.stringify({ entries, exportedAt }),
					filePort: {
						async write(name, content) {
							await writeFile(join(hungDir, name), content, "utf8");
						},
						async read(name) {
							return await readFile(join(hungDir, name), "utf8");
						},
						async delete(name) {
							await rm(join(hungDir, name), { force: true });
						},
						async exists(name) {
							return (await readdir(hungDir)).includes(name);
						},
						async rename(fromName, toName) {
							await rename(join(hungDir, fromName), join(hungDir, toName));
						},
					},
					meta: metaDouble().port,
					clock: () => CLOCK,
				};
				hungEnqueue = getSnapshotWriterRuntime().enqueue(hungPorts, {
					folderReference: REFERENCE,
				} satisfies SnapshotWriteRequest);
				await hungReadStart;
				h.meta.seed(SENTINEL_KEY, "1");
				h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
				const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
				enqueuer.onRealSave();
				// The busy-singleton coalescing boundary: the direct flush (drain)
				// lands the adapter's request at THE core — observed call #2
				// (the hung enqueue above was #1) — while the singleton stays
				// busy. Never a timer.
				await h.drain();
				await h.untilEnqueueCount(2);
				assert.equal(
					h.reads(),
					0,
					"Story 7.2 RED: while THE singleton is busy, the adapter's request must COALESCE into it — a second pipeline would have run immediately (expected 0 reads, received >0)",
				);
				hungGate.release();
				// M6/F082: JOIN the retained writer's completion — its rejection
				// (if any) surfaces at the test boundary here, never past the
				// assertions or the cleanup.
				await hungEnqueue;
				await h.settle();
				assert.equal(
					h.reads(),
					1,
					"the coalesced follow-up ran ON THE SINGLETON with the adapter's ports (the queued job read via the adapter's seam)",
				);
				assert.equal(
					await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
					true,
					"the follow-up committed the snapshot through the adapter's file port",
				);
			} finally {
				// M6/F082: always release and always join on EVERY exit path — an
				// assertion failure can never leave the gate closed or the
				// writer writing into the directory this cleanup removes. The
				// join is deliberately non-masking here: a writer rejection is
				// OBSERVED at the bare await above inside the try; this
				// best-effort copy must never override the original failure.
				hungGate.release();
				const pendingHungEnqueue = hungEnqueue;
				if (pendingHungEnqueue) {
					await pendingHungEnqueue.catch(() => undefined);
				}
				await rm(hungDir, { recursive: true, force: true });
			}
		} finally {
			await h.cleanup();
		}
	});
});

// ---------------------------------------------------------------------------
// 7.2-UNIT-003 — coalescing/serialization through the 7.2 path (C01). The
// SAME-BOOT singleton arm: ONE store runtime + THE writer singleton across
// simulated remounts and rapid saves; fresh-runtime harnesses forbidden.
// ---------------------------------------------------------------------------

describe("Story 7.2 coalescing/serialization through the 7.2 enqueue path (7.2-UNIT-003 C01 — same-boot singleton arm)", () => {
	beforeEach(() => {
		setSnapshotWriterRuntime(null);
	});

	test("7.2-UNIT-003 C01-1 [P0] same StoreRuntime + THE writer singleton across SIMULATED REMOUNTS: a second composition-root effect cleanup does not tear the singleton down; a remounted root re-consumes THE same writer — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			// Green prelude: the holder is THE process-level instance.
			const before = getSnapshotWriterRuntime();
			assert.equal(
				getSnapshotWriterRuntime(),
				before,
				"the holder returns THE one writer (T-Q1's global uniqueness)",
			);
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			// Scaffold-mechanics correction (remediation wave 1, recorded, never
			// silent): the in-flight window is now held at the FILE-PORT WRITE,
			// not the read seam. The queued run's read dispatches through the
			// store's FIFO (the wave-1 serialization), so a held read would
			// block the subsequent saves' transactions on the same queue and
			// the arm would deadlock — the write hold creates the identical
			// "run 1 in flight" coalescing window without occupying the FIFO.
			// Every asserted value is unchanged.
			const enqueuerA = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const captureA = h.captureRuntime(enqueuerA.onRealSave);
			h.holdWrites();
			await captureA.saveEntry(h.captureInput());
			await h.drain();
			assert.equal(h.reads(), 1, "mount A's committed save enqueued run 1 (held)");
			// Simulated remount: root B is a NEW composition (new enqueuer, new save
			// runtime) but consumes THE same StoreRuntime pieces and THE same writer.
			const enqueuerB = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const captureB = h.captureRuntime(enqueuerB.onRealSave);
			await captureB.saveEntry(h.captureInput());
			await h.drain();
			assert.equal(
				h.reads(),
				1,
				"Story 7.2 RED: the remounted root's save must COALESCE into THE singleton — a fresh writer per mount would have started a second pipeline",
			);
			assert.equal(
				getSnapshotWriterRuntime(),
				before,
				"the singleton survived the simulated remount (setSnapshotWriterRuntime(null) is the only lane reset)",
			);
			h.releaseWrites();
			await h.settle();
			assert.equal(h.reads(), 2, "the coalesced follow-up ran once, on THE singleton");
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(payload.entryCount, 2, "both mounts' saves landed in the latest snapshot");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-003 C01-2 [P0] rapid consecutive real saves while a write runs → exactly ONE queued follow-up (≤1 asserted), coalescing-to-latest — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			// Scaffold-mechanics correction (remediation wave 1, recorded): the
			// hold moved to the write (see C01-1) — a held read would block the
			// rapid saves on the shared FIFO. Same window, same values.
			h.holdWrites();
			for (const type of ["scotch", "rum", "rye"]) {
				await capture.saveEntry(h.captureInput({ type }));
				await h.drain();
			}
			assert.equal(
				h.reads(),
				1,
				"Story 7.2 RED: three rapid saves with run 1 in flight must produce ONE running job + at most ONE queued follow-up — expected still 1 read, received a second pipeline",
			);
			h.releaseWrites();
			await h.settle();
			assert.equal(
				h.reads(),
				2,
				"exactly ONE queued follow-up ran for three rapid saves (the third coalesced into it)",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(payload.entryCount, 3, "the follow-up captured the LATEST state");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-003 C01-3 [P0] the queued follow-up reads CURRENT DB state at ITS execution time — post-enqueue store state is reflected, never a payload captured at enqueue — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			// Scaffold-mechanics correction (remediation wave 1, recorded): the
			// hold moved to the write (see C01-1) — a held read would block the
			// subsequent saves on the shared FIFO. Same window, same values.
			h.holdWrites();
			await capture.saveEntry(h.captureInput({ type: "scotch" }));
			await h.drain();
			// The store keeps moving AFTER run 1 started and AFTER save 2 enqueued.
			await capture.saveEntry(h.captureInput({ type: "rum" }));
			await h.drain();
			await capture.saveEntry(h.captureInput({ type: "rye" }));
			await h.drain();
			assert.deepEqual(
				h.readsLog(),
				[1],
				"run 1 read the store at ITS run time (1 entry); the follow-up has not run yet",
			);
			h.releaseWrites();
			await h.settle();
			assert.deepEqual(
				h.readsLog(),
				[1, 3],
				"Story 7.2 RED: the queued follow-up must re-read at ITS OWN run time and see the post-enqueue state (3 entries), never the enqueue-time payload (1 entry)",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(payload.entryCount, 3, "the committed snapshot holds the latest truth");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-003 C01-4 [P0] rapid saves NEVER interleave partial snapshots: no second pipeline, the final name never holds a partial file, every observed snapshot is a complete envelope — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.holdWrites();
			await capture.saveEntry(h.captureInput({ type: "scotch" }));
			await h.drain();
			await capture.saveEntry(h.captureInput({ type: "rum" }));
			await h.drain();
			await capture.saveEntry(h.captureInput({ type: "rye" }));
			await h.drain();
			assert.equal(h.reads(), 1, "one running pipeline; saves 2–3 coalesced (≤1 queued)");
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				false,
				"no final snapshot while the first write is still in flight — a reader never sees a partial file",
			);
			h.releaseWrites();
			await h.settle();
			assert.equal(h.reads(), 2, "the single queued follow-up ran after run 1 settled");
			assert.deepEqual(
				await readdir(h.dir),
				[SNAPSHOT_FINAL_FILE_NAME],
				"the temp file never survives the rename and no second temp interleaved",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				format: string;
				version: number;
				entryCount: number;
			};
			assert.equal(payload.format, "forgetfuldrinker-backup");
			assert.equal(payload.version, 1);
			assert.equal(payload.entryCount, 3, "the observed final file is a COMPLETE envelope");
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-003 C01-5 [P0] cross-seam coalescing: an edit save while a capture snapshot runs (and vice versa) coalesces into the SAME queued job — one writer serves both seams — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			// Two composition roots, two enqueuer instances — THE one writer.
			const enqueuerCapture = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const enqueuerEdit = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuerCapture.onRealSave);
			const edits = h.editRuntime(enqueuerEdit.onRealSave);
			// Scaffold-mechanics correction (remediation wave 1, recorded): the
			// hold moved to the write (see C01-1) — a held read would block the
			// cross-seam saves on the shared FIFO. Same window, same values.
			h.holdWrites();
			await capture.saveEntry(h.captureInput({ type: "scotch" }));
			await h.drain();
			await edits.saveEdits(
				h.editInput({ id: h.entries[0]?.id, notes: "Edited by the edit seam." }),
			);
			await h.drain();
			await capture.saveEntry(h.captureInput({ type: "rum" }));
			await h.drain();
			assert.equal(
				h.reads(),
				1,
				"Story 7.2 RED: the edit seam's snapshot request must coalesce into the SAME writer as the capture seam's — no second pipeline",
			);
			h.releaseWrites();
			await h.settle();
			assert.equal(h.reads(), 2, "one queued follow-up served both seams");
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(payload.entryCount, 2, "both seams' state is in the latest snapshot");
			const edited = payload.entries.find((entry) => entry.id === h.entries[0]?.id) as
				| Record<string, unknown>
				| undefined;
			assert.equal(
				edited?.notes,
				"Edited by the edit seam.",
				"the edit seam's committed state is reflected (full-not-delta across seams)",
			);
		} finally {
			await h.cleanup();
		}
	});

	test("7.2-UNIT-003 C01-6 [P0] REMEDIATION WAVE 1 proving arm — the queued run's read and the bookkeeping upserts serialize against an OPEN save transaction on the shared FIFO: pause a save between INSERT and COMMIT, commit a snapshot mid-window, fail the COMMIT (ROLLBACK), and the committed backup contains NO phantom row and the timestamp survives the rollback — the R2 run-time-truth property (review finding snapshot-read-interleaves-fifo-transaction)", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);

			// Step 0 — a committed save establishes committed truth (1 entry) and
			// its own snapshot run completes cleanly.
			await capture.saveEntry(h.captureInput({ type: "scotch" }));
			await h.settle();
			assert.equal(h.entries.length, 1, "committed truth: one entry");
			assert.equal(
				h.sequence.filter((step) => step === "read").length,
				1,
				"run 1's read dispatched (after save 1's transaction settled)",
			);

			// Step 1 — hold the NEXT save's COMMIT: BEGIN→INSERT execute (the row
			// is same-connection visible), the transaction stays OPEN.
			h.holdCommit();
			const failingSave = capture.saveEntry(h.captureInput({ type: "rum" }));
			await h.drain();
			// Control: the harness models the same-connection visibility that
			// makes the hazard real — the uncommitted row EXISTS while the
			// transaction is open (over real SQLite this is a same-connection
			// SELECT inside the open transaction; the I01-6 arm proves it there).
			assert.equal(
				h.entries.length,
				2,
				"control: the uncommitted INSERT row is visible on the shared connection mid-transaction",
			);
			assert.equal(
				h.reads(),
				1,
				"no snapshot read has dispatched since the gate — only run 1's read exists",
			);

			// Step 2 — a real-save event arrives MID-WINDOW (the R2 rapid-save
			// shape): the snapshot run enqueues into THE singleton, and its read
			// step — the wave-1 FIFO-dispatched read — must WAIT behind the open
			// transaction, never observe the uncommitted row.
			enqueuer.onRealSave();
			await h.drain();
			await h.drain();
			assert.equal(
				h.reads(),
				1,
				"the mid-window run is enqueued but its FIFO read job has NOT dispatched — the read never runs inside the open transaction",
			);

			// Step 3 — fail the COMMIT: the save job ROLLBACKs (the phantom row
			// ceases to exist), then the FIFO dispatches the waiting read job.
			h.releaseCommit(true);
			await assert.rejects(
				failingSave,
				/COMMIT failure/,
				"the save's own COMMIT failure surfaces to the save caller — the snapshot machinery changed nothing about the save outcome",
			);
			await h.settle();
			assert.equal(
				h.entries.length,
				1,
				"the rollback restored committed truth — the phantom row never committed",
			);
			assert.deepEqual(
				h.sequence.slice(h.sequence.indexOf("ROLLBACK"), h.sequence.indexOf("ROLLBACK") + 4),
				["ROLLBACK", "read", "meta-set:backup_last_timestamp"],
				"the FIFO order is the proof: the read and the bookkeeping upsert dispatched AFTER the rollback — the read never saw the phantom and the timestamp never joined the open transaction",
			);
			assert.deepEqual(
				h.readsLog(),
				[1, 1],
				"the read log never recorded the mid-window count (2) — the run read COMMITTED state at its execution time",
			);

			// Step 4 — the committed backup file contains NO phantom row.
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(
				payload.entryCount,
				1,
				"the committed snapshot serialized the POST-ROLLBACK committed truth, not the mid-window state",
			);
			assert.equal(
				payload.entries.some((entry) => entry.type === "rum"),
				false,
				"no phantom never-committed entry in the committed backup — 7.5 restore would not resurrect it",
			);
			assert.equal(
				enqueuer.enqueueFailureCount(),
				0,
				"the snapshot run itself succeeded (silent-count discipline intact)",
			);
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY && set.value === CLOCK),
				true,
				"the timestamp bookkeeping survived the save's rollback — the upsert's FIFO dispatch kept it out of the open transaction (the conservative sibling fix)",
			);

			// Step 5 — retry-at-next-save stays intact: the NEXT real save commits
			// and its follow-up snapshot carries both rows.
			await capture.saveEntry(h.captureInput({ type: "rye" }));
			await h.settle();
			const final = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(final.entryCount, 2, "the next real save re-entered via R1 (byte-green)");
		} finally {
			await h.cleanup();
		}
	});
});

// ---------------------------------------------------------------------------
// 7.2-UNIT-004 — failure-silent + retry-at-next-save (S01). FR-43: the save
// always succeeds locally; post-setup failures surface NOTHING; the retry is
// the NEXT real save's re-entry via R1 (never an inline retry).
//
// R3 EVIDENCE MAP (remediation wave 1, review finding missing-rt3-proof-per-arm):
// each T-Q5 spine failed-step arm (7.1-UNIT-003 A01, atomicity.test.ts) and the
// 7.2 arm that proves its outcome class THROUGH the 7.2 enqueue path. The map
// partitions by FAILED STEP, not by R3 theme:
//   A01-1  temp-write→rename fail (no final, temp cleaned)  → S01-1 + S01-2
//          (the failWrites fault IS the temp-write failed arm through 7.2)
//   A01-2  fatal death shape (temp only, no cleanup)        → consumed as-is
//          (the 7.1 engine proof; no 7.2 arm re-derives the engine)
//   A01-3  read→temp-write fail (no temp, no final)         → S01-5 (zero enqueue
//          work touches the destination) + S01-1 (destination fault family)
//   A01-4  rename→bookkeeping fail (final IN PLACE, timestamp stale)
//                                                          → S01-6 (the NEW
//          bookkeeping-stage fault arm through the 7.2 path)
//   A01-5  bookkeeping reference/flag fail (setup path only) → consumed as-is
//          (7.2 sends folderReference: null — the setup path is 7.1's; no 7.2
//          arm can reach this arm's shape, recorded as out of path)
//   A01-6  flag→timestamp fail (timestamp stale)            → S01-3 + S01-6
//   A01-7  fatal at the bookkeeping boundaries              → consumed as-is
//   R3 silence + retry loop (R3→R1)                         → S01-4
// S01-6 closes the gap the review named: the rename→bookkeeping and
// bookkeeping-fail arms had NO named proving arm through the 7.2 path.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Story delete-logged-pour (2026-11-06 founder decision A) — the ADDITIVE
// `onRecordMutation` entry point: a committed destructive entry DELETE
// re-arms the SAME eligibility-gated timestamp-only enqueue so the deleted
// pour leaves the next snapshot (restore never resurrects it). Never the
// real-save event; the FR-43 silence family is unchanged.
// ---------------------------------------------------------------------------
describe("Story delete-logged-pour: the record-mutation enqueue entry point", () => {
	beforeEach(() => {
		setSnapshotWriterRuntime(null);
	});

	test("a committed record mutation re-arms the same timestamp-only enqueue — the deleted pour leaves the next snapshot and the engine's bookkeeping refreshes", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(h.captureInput());
			await h.settle();
			assert.equal(h.entries.length, 1, "precondition: one logged pour");
			// The committed destructive delete: the row leaves table truth (the
			// harness emulates the committed DELETE by removing the row — the
			// delete seam's own FIFO proof lives in entry-delete.test.ts).
			h.entries.length = 0;
			enqueuer.onRecordMutation();
			await h.settle();
			assert.equal(h.reads(), 2, "exactly one enqueue per record mutation");
			assert.equal(
				await h.filePort.exists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"the mutation committed a fresh snapshot",
			);
			const payload = JSON.parse(await h.filePort.read(SNAPSHOT_FINAL_FILE_NAME)) as {
				entryCount: number;
			};
			assert.equal(
				payload.entryCount,
				0,
				"the deleted pour leaves the next snapshot — restore never resurrects it",
			);
			const timestampWrites = h.meta.sets().filter((set) => set.key === TIMESTAMP_KEY);
			assert.equal(
				timestampWrites.length,
				2,
				"the mutation re-arms ONLY the engine's committed-write bookkeeping (never a second timestamp writer)",
			);
			assert.equal(enqueuer.enqueueFailureCount(), 0);
		} finally {
			await h.cleanup();
		}
	});

	test("an unconfigured backup stays the silent no-enqueue arm — honest State A semantics on the mutation path too", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps([]));
			enqueuer.onRecordMutation();
			await h.settle();
			assert.equal(h.reads(), 0, "nothing enqueued without configuration");
			assert.equal(h.writes(), 0, "no file operations at all");
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"no timestamp write without an eligible snapshot",
			);
			assert.equal(enqueuer.enqueueFailureCount(), 0, "a silent no-enqueue is not a failure");
		} finally {
			await h.cleanup();
		}
	});

	test("a failing snapshot run is observed + counted silently on the BACKUP side — never surfaced to the delete path (FR-43)", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			h.meta.seed(SENTINEL_KEY, "1");
			h.meta.seed(REFERENCE_KEY, JSON.stringify(REFERENCE));
			const failures: unknown[] = [];
			const enqueuer = adapter.createAutoSnapshotEnqueuer(h.deps(failures));
			h.failWrites(true);
			enqueuer.onRecordMutation();
			await h.untilEnqueueFailures(1);
			await h.settle();
			assert.equal(enqueuer.enqueueFailureCount(), 1, "observed + counted silently");
			assert.equal(failures.length, 1);
			assert.equal(
				h.meta.sets().some((set) => set.key === TIMESTAMP_KEY),
				false,
				"a failed run never touches the timestamp",
			);
		} finally {
			await h.cleanup();
		}
	});
});
