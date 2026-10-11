import assert from "node:assert/strict";
import { rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, test } from "node:test";
import { createWriteQueue } from "../../data/writer.ts";
import {
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
} from "./atomicity.ts";
import { createAutoSnapshotEnqueuer } from "./auto-snapshot.ts";
import {
	assertWave1Bookkeeping,
	autoMetaSeed,
	buildScenario,
	CLOCK,
	COMMITTED_BYTES,
	metaDouble,
	NEW_REFERENCE,
	OLD_CLOCK,
	OLD_REFERENCE,
	plannedChangeCall,
	RECORD_OWNED_META,
	SEEDED_ENTRIES,
	tempFolder,
} from "./change-folder.test.helpers.ts";
import type { FileSystemPort } from "./ports.ts";
import { ROUND_TRIP_PROBE_FILE_NAME } from "./round-trip.ts";
import {
	isAppOwnedSnapshotText,
	readRecordOwnedSnapshotMeta,
	SNAPSHOT_FORMAT_ID,
	SNAPSHOT_FORMAT_VERSION,
	serializeSnapshot,
} from "./serializer.ts";
import { getSnapshotWriterRuntime } from "./writer-runtime.ts";

// F015 (H5): the UNIT-001 pipeline + UNIT-003 committed-file arms stay in
// this file; the UNIT-002/UNIT-004 failure+surface arms live in
// change-folder.failures.test.ts; the shared harness rides in
// change-folder.test.helpers.ts (test-support module).

describe("Story 7.3 change-folder flow over the consumed engine (7.3-UNIT-001 pipeline + 7.3-UNIT-003 committed-file arms; split from the 001-004 ATDD RED scaffold)", () => {
	test("7.3-UNIT-001 R31-1 [P0] change tap (granted + well-formed NEW reference) → ownership verify + round-trip proof RE-RUN against the NEW folder BEFORE any configure (the C1 pipeline order byte-equivalent to setup; the OLD reference persisted throughout) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C1: the SETUP pipeline order byte-equivalent to setup (picker granted + " +
					"well-formed NEW reference → ownership verify over the NEW port → round-trip " +
					"proof RE-RUN against the NEW folder BEFORE any configure → enqueue the SETUP " +
					"bookkeeping shape → decideSetupOutcome) with the committed C3 outcome",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.deepEqual(
				s.boundReferences,
				[NEW_REFERENCE],
				"exactly ONE file port — bound for the NEW reference only",
			);
			const firstOwnershipProbe = s.fresh.ops.findIndex((op) => op.startsWith("exists:"));
			const proofWrite = s.fresh.ops.indexOf(`write:${ROUND_TRIP_PROBE_FILE_NAME}`);
			const snapshotWrite = s.fresh.ops.indexOf(`write:${SNAPSHOT_TEMP_FILE_NAME}`);
			const renameSeam = s.fresh.ops.indexOf(
				`rename:${SNAPSHOT_TEMP_FILE_NAME}->${SNAPSHOT_FINAL_FILE_NAME}`,
			);
			assert.ok(firstOwnershipProbe > -1, "the ownership guard probed the NEW folder");
			assert.ok(
				firstOwnershipProbe < proofWrite &&
					proofWrite < snapshotWrite &&
					snapshotWrite < renameSeam,
				`planned C1 order (ownership → proof → snapshot write → rename) — received ${JSON.stringify(s.fresh.ops)}`,
			);
			assert.deepEqual(s.enqueuedRequests, [{ folderReference: NEW_REFERENCE }]);
			assertWave1Bookkeeping(s.meta);
			assert.deepEqual(
				JSON.parse(s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE) as string),
				NEW_REFERENCE,
				"the OLD reference stayed persisted through the pre-commit pipeline; the C3 commit lands the NEW one",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-001 R31-2 [P0] the enqueue carries {folderReference: <new reference>} — the SETUP bookkeeping shape, NEVER the 7.2 timestamp-only shape — into THE runtime with ports bound per enqueue — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned C1: the change enqueue request is the SETUP bookkeeping shape " +
					"{folderReference: <new reference>} (a PRESENT reference — the reference/flag/" +
					"timestamp bookkeeping legs run) — never the 7.2 timestamp-only " +
					"{folderReference: null} shape — enqueued into THE runtime (deps bound from " +
					"getSnapshotWriterRuntime()) with ports bound per enqueue",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"the SETUP shape with a PRESENT reference (never null; never a 7.2-shaped request)",
			);
			assert.ok(
				s.realWriter === getSnapshotWriterRuntime(),
				"THE writer instance: the scenario's lazy runtime stays THE process-level one",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-001 R31-3 [P0] a failed/absent permission shape or a foreign occupant refuses BEFORE any enqueue (zero enqueue; old config intact; the frozen-reason cell reference) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			// Leg A — the grant did not yield a persisted permission (reference: null).
			s.armPicker([Promise.resolve({ granted: true, reference: null })]);
			const legA = await plannedChangeCall(
				"planned C1 (leg A): a grant whose persisted permission is absent/stray refuses " +
					"honestly — the ONE failed arm with the frozen-reason CELL REFERENCE, ZERO " +
					"enqueues, zero file-port bindings, the old configuration intact",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(legA, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.deepEqual(s.enqueuedRequests, [], "leg A enqueues nothing");
			assert.deepEqual(s.boundReferences, [], "leg A binds no file port");
			assert.equal(
				s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE),
				JSON.stringify(OLD_REFERENCE),
				"leg A: the old reference stays persisted (never de-configured)",
			);
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			// Leg B — a foreign occupant of the final name in the NEW folder.
			const foreignBytes = "not the app's snapshot envelope";
			await writeFile(join(s.fresh.dir, SNAPSHOT_FINAL_FILE_NAME), foreignBytes, "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const legB = await plannedChangeCall(
				"planned C1 (leg B): a foreign occupant refuses BEFORE any proof/snapshot write — " +
					"the ONE failed arm with the frozen-reason cell reference, zero deletes, zero " +
					"overwrites, the foreign bytes byte-identical, the old configuration intact",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV): the guard's own probes are its legs.
			assert.deepEqual(legB, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.deepEqual(
				s.fresh.ops,
				[
					`exists:${ROUND_TRIP_PROBE_FILE_NAME}`,
					`exists:${SNAPSHOT_TEMP_FILE_NAME}`,
					`exists:${SNAPSHOT_FINAL_FILE_NAME}`,
					`read:${SNAPSHOT_FINAL_FILE_NAME}`,
				],
				"leg B: the guard only ever READS (exists probes + the ownership classification read) — zero deletes/writes",
			);
			assert.deepEqual(s.enqueuedRequests, [], "leg B enqueues nothing");
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				foreignBytes,
				"the foreign occupant's bytes stay byte-identical (zero overwrites)",
			);
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-001 R31-4 [P0] a parseable app-owned envelope in the NEW folder is a sanctioned replace target (the replace-over-same-name class) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			const appOwnedEnvelope = serializeSnapshot(SEEDED_ENTRIES, OLD_CLOCK, RECORD_OWNED_META);
			await writeFile(join(s.fresh.dir, SNAPSHOT_FINAL_FILE_NAME), appOwnedEnvelope, "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C1: an app-owned envelope (isAppOwnedSnapshotText-true bytes at the " +
					"final name) is the SANCTIONED replace target — the ownership guard classifies " +
					"it app-owned, the proof runs, and the committed change replaces the same name " +
					"through the rename seam (never a blind overwrite; never a refusal)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			const committedBytes = await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			assert.notEqual(
				committedBytes,
				null,
				"the sanctioned replace target holds the committed snapshot",
			);
			assert.equal(isAppOwnedSnapshotText(committedBytes as string), true);
			const parsed = JSON.parse(committedBytes as string) as { exportedAt: string };
			assert.equal(
				parsed.exportedAt,
				CLOCK,
				"the app-owned prior envelope was replaced by the committed truth",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-001 R31-5 [P0] the REQUIRED same-runtime cross-mount persistence arm: ONE store runtime + THE writer singleton across SIMULATED REMOUNTS — a change enqueue, a 7.2 auto-path enqueue (real save in a separate composition root), and a setup-class enqueue all land in THE same writer; zero fresh factories in any composition root — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		const autoDir = await tempFolder("fd-backup-73-auto-");
		try {
			// The 7.2 AUTO composition root (leg 1): eligibility at the event, THE
			// lazy runtime's enqueue — a REAL consumption over the CONSUMED adapter.
			const autoMeta = metaDouble(autoMetaSeed());
			const enqueuer = createAutoSnapshotEnqueuer({
				meta: autoMeta.port,
				readEntries: async () => [...SEEDED_ENTRIES],
				readRecordMeta: async () => await readRecordOwnedSnapshotMeta(autoMeta.port),
				serialize: serializeSnapshot,
				filePort: autoDir.port,
				clock: () => CLOCK,
				writeQueue: createWriteQueue(),
			});
			enqueuer.onRealSave();
			// H1/F016 — the AUTO leg's fire-and-forget chain is awaited at its
			// own committed-write boundary (observed enqueue call #1 → run
			// settle), never wall-clock time.
			await s.untilEnqueueCount(1);
			await s.untilCoreSettled();
			assert.equal(
				await autoDir.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"leg 1 (consumed byte-green): the auto snapshot landed through THE runtime",
			);
			// SIMULATED REMOUNT (leg 2): a separate composition root re-consumes
			// THE instance (a fresh adapter per mount, never a fresh writer).
			assert.ok(
				s.realWriter === getSnapshotWriterRuntime(),
				"the remounted composition root re-consumes THE one process-level writer",
			);
			const remountedAuto = createAutoSnapshotEnqueuer({
				meta: autoMeta.port,
				readEntries: async () => [...SEEDED_ENTRIES],
				readRecordMeta: async () => await readRecordOwnedSnapshotMeta(autoMeta.port),
				serialize: serializeSnapshot,
				filePort: autoDir.port,
				clock: () => CLOCK,
				writeQueue: createWriteQueue(),
			});
			remountedAuto.onRealSave();
			// H1/F016 — leg 2's boundary: observed enqueue call #2, then settle.
			await s.untilEnqueueCount(2);
			await s.untilCoreSettled();
			// THE change composition root (leg 3 — the RED leg): the change trigger
			// enqueues into THE same writer across the remount boundary.
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C1/C3 (leg 3): the change enqueue lands in THE same writer machine the " +
					"7.2 auto legs consumed across simulated remounts (one process-level instance; " +
					"zero fresh factories in any composition root; the change snapshot committed " +
					"in the NEW folder)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the change snapshot landed through THE same writer machine",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			// H1/F016 — the resource-removal boundary: the observed writer
			// has settled; never a wall-clock sleep.
			await s.untilCoreSettled();
			await rm(autoDir.dir, { recursive: true, force: true });
			await s.cleanup();
		}
	});

	test("7.3-UNIT-001 R31-6 [P0] a change enqueue while a 7.2 auto snapshot runs → T-Q6 coalesces into the ONE writer (cross-path serialization; never a second pipeline; never a story-local FIFO fork — the 7.2 wave-1 record's sibling class carried forward) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		const autoDir = await tempFolder("fd-backup-73-auto-");
		// 7.3 DEV scaffold-mechanics correction (recorded): the release holder is a
		// no-op-defaulted function — the executor assignment is invisible to TS
		// control-flow analysis (TS#9998), so the old `(() => void) | null` holder
		// narrowed to null and the finally's optional call typecheck-failed. The
		// released-vs-pending semantics are unchanged (release is idempotent).
		let releaseWrites: () => void = () => undefined;
		try {
			// The 7.2 AUTO leg (consumed byte-green): eligibility at the event, THE
			// lazy runtime's enqueue — HELD mid-write through THE runtime (busy).
			const writeGate = new Promise<void>((resolve) => {
				releaseWrites = resolve;
			});
			const autoMeta = metaDouble(autoMetaSeed());
			let signalWriteReached: () => void = () => undefined;
			const writeReached = new Promise<void>((resolve) => {
				signalWriteReached = resolve;
			});
			const gatedPort: FileSystemPort = {
				...autoDir.port,
				async write(name, content) {
					// H1/F016 — the busy-boundary stage signal: the auto run
					// has reached the held write (deliberately held in flight),
					// never assumed by wall-clock time.
					signalWriteReached();
					await writeGate;
					await autoDir.port.write(name, content);
				},
			};
			const enqueuer = createAutoSnapshotEnqueuer({
				meta: autoMeta.port,
				readEntries: async () => [...SEEDED_ENTRIES],
				readRecordMeta: async () => await readRecordOwnedSnapshotMeta(autoMeta.port),
				serialize: serializeSnapshot,
				filePort: gatedPort,
				clock: () => CLOCK,
				writeQueue: createWriteQueue(),
			});
			enqueuer.onRealSave();
			// H1/F016 — the busy machine's stage boundary: the auto run is
			// HELD at the write gate (observed), so the change trigger provably
			// enqueues into a BUSY machine — never a 50 ms assumption.
			await writeReached;
			// The change trigger enqueues into the BUSY machine: planned T-Q6
			// (exactly ONE queued follow-up) — the cross-path coalescing.
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C2: a change enqueue while a 7.2 auto snapshot runs coalesces into the " +
					"ONE writer machine (T-Q6; never a second pipeline; the queued job reads at ITS " +
					"run time) and settles with the machine's outcome after the busy run releases",
				async () => {
					const changePromise = s.flow.beginChange();
					// Silence the unhandled-rejection window over the real-I/O delay:
					// the rejection is re-observed (and shim-converted) at the await.
					changePromise.catch(() => undefined);
					releaseWrites();
					releaseWrites = () => undefined;
					return await changePromise;
				},
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			// H1/F016 — the observed settle (both the released busy run and the
			// coalesced change run have settled; the commit already implies it).
			await s.untilCoreSettled();
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the coalesced change run committed the snapshot in the NEW folder",
			);
			assert.equal(
				await autoDir.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the busy auto run committed its own snapshot through the same machine",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			releaseWrites();
			// H1/F016 — the resource-removal boundary: the observed writer
			// settles (never a sleep under an idempotent no-op release).
			await s.untilCoreSettled();
			await rm(autoDir.dir, { recursive: true, force: true });
			await s.cleanup();
		}
	});

	test("7.3-UNIT-003 F31-1 [P0] the committed file read as RAW bytes and JSON.parse'd with NO key/decryption step; locked envelope shape (fixed key order; version integer 1; record-owned meta only) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned AC2b (F31-1): the committed file is read as RAW bytes and parsed with " +
					"NO key/decryption step (the locked envelope {format, version: 1, exportedAt, " +
					"entryCount, entries[], meta} in fixed key order, record-owned meta only) — " +
					"the plain-file honesty is the write's own truth",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			const raw = await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			assert.notEqual(raw, null, "the committed file exists (planned new-folder write)");
			const parsed = JSON.parse(raw as string) as Record<string, unknown>;
			assert.deepEqual(
				Object.keys(parsed),
				["format", "version", "exportedAt", "entryCount", "entries", "meta"],
				"the locked envelope key order",
			);
			assert.deepEqual(parsed.format, SNAPSHOT_FORMAT_ID);
			assert.deepEqual(parsed.version, SNAPSHOT_FORMAT_VERSION);
			assert.deepEqual(parsed.entryCount, SEEDED_ENTRIES.length);
			assert.deepEqual(
				parsed.meta,
				RECORD_OWNED_META,
				"record-owned meta only; device-local keys never travel",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-003 F31-2 [P0] isAppOwnedSnapshotText accepts the committed file (the ownership discriminator over the change's own committed truth) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned AC2b (F31-2): the committed snapshot's bytes parse as the app-owned " +
					"envelope — isAppOwnedSnapshotText accepts the change's own committed truth " +
					"(the sanctioned replace class over the next acquisition)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			const raw = await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			assert.equal(isAppOwnedSnapshotText(raw as string), true);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-003 F31-3 [P0] envelope content matches real store truth (entries + record-owned meta in the dedicated read seam's authoritative order; consumed 7.1 format, never forked) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned AC2b (F31-3): the envelope's entries equal the run-time read seam's rows " +
					"verbatim in its authoritative order and the record-owned meta matches the " +
					"run-time reader's truth (the consumed 7.1 serializer, never a 7.3 fork)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			const parsed = JSON.parse((await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME)) as string) as {
				entries: unknown[];
				meta: Record<string, string>;
			};
			assert.deepEqual(
				parsed.entries,
				SEEDED_ENTRIES,
				"the envelope's entries are the read seam's stored truth",
			);
			assert.deepEqual(
				parsed.meta,
				RECORD_OWNED_META,
				"the envelope's record-owned meta is the run-time reader's truth",
			);
		} finally {
			await s.cleanup();
		}
	});
});
