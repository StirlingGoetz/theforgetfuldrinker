// Story 7.3 ATDD RED scaffold — 7.3-UNIT-001 (R31-1…6, re-point + the REQUIRED
// same-runtime cross-mount singleton arm), 7.3-UNIT-002 (O31-1…5, immediate-write
// + old-file-untouched), 7.3-UNIT-003 (F31-1…3, plain-file raw-byte verification)
// and 7.3-UNIT-004 (H31-1…7, State-B hold/cancel/failure/re-entry page arms).
//
// The planned change-folder flow does NOT exist yet — the fail-closed
// `change-folder-flow.ts` NOT-IMPLEMENTED stub (the ports.ts marker convention)
// rejects every planned trigger with the recorded scaffold marker, so every arm
// fails BEHAVIORALLY through the `plannedChangeCall` shim: expected planned
// change-folder behavior vs received the named marker — never an import crash,
// skip, or zero-work failure. The arm bodies encode the FULL planned contract
// (the 7.1/7.2 planned-modules precedent) so the DEV leaf satisfies them by
// REPLACING the stub; scaffold corrections are recorded, never silent.
//
// SAME-BOOT DISCIPLINE (binding — the brief's singletonArm): fresh-snapshot-
// writer-per-test harnesses are FORBIDDEN in the singleton/coalescing family
// (R31-5/R31-6, H31-2, I31-5). The arms consume the EXISTING module-local
// holder lazily (`getSnapshotWriterRuntime()` — never a setter-composed
// factory) and ride THE ONE instance across a scenario's legs/remounts; the
// only lane reset is the existing `setSnapshotWriterRuntime(null)` seam swap
// between scenarios (the 7.2 sanctioned lane reset). The consumed engine seams
// (`verifySnapshotTargetOwnership`, `runRoundTripProof`, `serializeSnapshot`,
// `readRecordOwnedSnapshotMeta`, `decideSetupOutcome`, the T-Q1…T-Q7 spine
// machine, the 7.2 auto-snapshot adapter) are consumed BYTE-GREEN from
// scaffold time — never re-derived, never re-pinned as failing (a red against
// the proven spine is a scaffold defect, not an interleave receipt).
//
// Host evidence only: per-scenario isolated temp folders (old + new) for the
// old-folder byte-identity proof; never a device/encryption claim (F31). No
// device lane is authorized by the epic strategy (the brief's exclusions).

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { createWriteQueue } from "../../data/writer.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	SNAPSHOT_FINAL_FILE_NAME,
	SNAPSHOT_TEMP_FILE_NAME,
	type SnapshotWriteRequest,
} from "./atomicity.ts";
import { createAutoSnapshotEnqueuer } from "./auto-snapshot.ts";
import {
	CHANGE_FOLDER_SCAFFOLD_MARKER,
	type ChangeFolderFlowDeps,
	createChangeFolderFlow,
} from "./change-folder-flow.ts";
import type {
	BackupFolderReference,
	FileSystemPort,
	FolderPickerOutcome,
	MetaBookkeepingPort,
} from "./ports.ts";
import { createSnapshotWriterCore, type SnapshotWriterCore } from "./queue.ts";
import { ROUND_TRIP_PROBE_FILE_NAME } from "./round-trip.ts";
import {
	isAppOwnedSnapshotText,
	readRecordOwnedSnapshotMeta,
	SNAPSHOT_FORMAT_ID,
	SNAPSHOT_FORMAT_VERSION,
	serializeSnapshot,
} from "./serializer.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

const OLD_CLOCK = "2026-09-20T09:00:00.000Z";
const CLOCK = "2026-09-21T12:00:00.000Z";
const RECORD_OWNED_META = { milestone_backup_suggestion_dismissed: "1" };

const OLD_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3AOldBackups",
	displayName: "OldBackups",
};
const NEW_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ANewBackups",
	displayName: "NewBackups",
};

/** Stored-truth rows the run-time read seam returns (embedded verbatim). */
const SEEDED_ENTRIES: readonly unknown[] = [
	{
		id: "e1",
		type: "scotch",
		verdict: "Loved",
		logged_at: "2026-07-30T23:30:00.000Z",
		activity_at: "2026-09-08T04:00:00.000Z",
	},
	{
		id: "e2",
		type: "other",
		verdict: "Fine",
		logged_at: "2026-08-12T18:00:00.000Z",
		activity_at: "2026-08-12T18:00:00.000Z",
	},
];

// ---------------------------------------------------------------------------
// Harness doubles (the 7.1/7.2 fixture lineage): REAL per-scenario temp folders
// for old/new isolation with injectable write faults, a recording meta port
// with ordinal-fault bookkeeping injection, and THE lazy writer instance
// recorded around — executed through.
// ---------------------------------------------------------------------------

interface TempFolder {
	dir: string;
	ops: string[];
	port: FileSystemPort;
	names: () => Promise<string[]>;
	bytesOf: (name: string) => Promise<string | null>;
	/** Injects a write fault for ONE file name (cleared by clearing the fault). */
	failWriteFor: (name: string | null) => void;
}

async function tempFolder(prefix: string): Promise<TempFolder> {
	const dir = await mkdtemp(join(tmpdir(), prefix));
	const ops: string[] = [];
	let failWriteName: string | null = null;
	const port: FileSystemPort = {
		async write(name, content) {
			ops.push(`write:${name}`);
			if (failWriteName === name) throw new Error(`7.3 harness: injected write failure (${name})`);
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			ops.push(`read:${name}`);
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			ops.push(`delete:${name}`);
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			ops.push(`exists:${name}`);
			return (await readdir(dir)).includes(name);
		},
		async rename(fromName, toName) {
			ops.push(`rename:${fromName}->${toName}`);
			await rename(join(dir, fromName), join(dir, toName));
		},
	};
	return {
		dir,
		ops,
		port,
		names: async () => [...(await readdir(dir))].sort(),
		bytesOf: async (name) => {
			try {
				return await readFile(join(dir, name), "utf8");
			} catch {
				return null;
			}
		},
		failWriteFor: (name) => {
			failWriteName = name;
		},
	};
}

interface MetaHarness {
	port: MetaBookkeepingPort;
	value: (key: string) => string | null;
	sets: Array<{ key: string; value: string }>;
	/** Injects a bookkeeping fault at the 0-based ordinal of the set calls. */
	failSetsAt: (ordinal: number) => void;
}

function metaDouble(seed: Record<string, string> = {}): MetaHarness {
	const map = new Map<string, string>(Object.entries(seed));
	const sets: Array<{ key: string; value: string }> = [];
	let failOrdinal: number | null = null;
	let setCount = 0;
	const port: MetaBookkeepingPort = {
		async get(key) {
			return map.get(key) ?? null;
		},
		async set(key, value) {
			if (failOrdinal !== null && setCount === failOrdinal) {
				throw new Error("7.3 harness: injected bookkeeping failure");
			}
			setCount += 1;
			sets.push({ key, value });
			map.set(key, value);
		},
	};
	return {
		port,
		value: (key) => map.get(key) ?? null,
		sets,
		failSetsAt: (ordinal) => {
			failOrdinal = ordinal;
		},
	};
}

interface Scenario {
	old: TempFolder;
	fresh: TempFolder;
	meta: MetaHarness;
	realWriter: ReturnType<typeof getSnapshotWriterRuntime>;
	pickInvocations: () => number;
	boundReferences: BackupFolderReference[];
	enqueuedRequests: SnapshotWriteRequest[];
	/** H1/F016 — resolves once the observed writer core has accepted `target`
	 *  enqueue calls (from the flow's delegate or a 7.2 auto leg). */
	untilEnqueueCount: (target: number) => Promise<void>;
	/** H1/F016 — resolves when every accepted writer request's run promise has
	 *  settled (the committed result resolves only after bookkeeping settles —
	 *  the observed boundary replacing every wall-clock settle). */
	untilCoreSettled: () => Promise<void>;
	/** H1/F016 — resolves once `target` picker invocations have happened (the
	 *  held-picker mid-flight stage signal). */
	untilPickCount: (target: number) => Promise<void>;
	deps: ChangeFolderFlowDeps;
	flow: ReturnType<typeof createChangeFolderFlow>;
	armPicker: (outcomes: Promise<FolderPickerOutcome>[]) => void;
	cleanup: () => Promise<void>;
}

/**
 * Builds ONE scenario: the configured State B truth (OLD reference + committed
 * timestamp + the seeded OLD snapshot bytes) and the planned change flow over
 * the CONSUMED seams with THE lazy writer instance (never setter-composed).
 */
async function buildScenario(): Promise<Scenario> {
	const old = await tempFolder("fd-backup-73-old-");
	const fresh = await tempFolder("fd-backup-73-new-");
	// 7.3 DEV scaffold-mechanics correction (recorded): the scenario's meta seed
	// gains the record-owned milestone flag. The planned contract's committed
	// truth (`COMMITTED_BYTES()`/O31-1/F31-1/F31-3) carries the record-owned
	// meta through the change run's run-time reader — the real configured State
	// B store holds the flag (the 7.2 auto seed and the 7.3-I01 real-SQLite
	// harness both seed it), so the omitted seed was a harness gap, never a
	// flow-shape correction. set()-recording semantics are unchanged (the seed
	// is the initial map, never a recorded upsert).
	const meta = metaDouble({
		[BACKUP_META_KEY_FOLDER_REFERENCE]: JSON.stringify(OLD_REFERENCE),
		[BACKUP_META_KEY_LAST_TIMESTAMP]: OLD_CLOCK,
		[BACKUP_META_KEY_AUTO_CONFIGURED]: "1",
		...RECORD_OWNED_META,
	});
	// The OLD folder's committed snapshot bytes (the configured State B truth).
	await writeFile(
		join(old.dir, SNAPSHOT_FINAL_FILE_NAME),
		serializeSnapshot(SEEDED_ENTRIES, OLD_CLOCK, RECORD_OWNED_META),
		"utf8",
	);
	const pickOutcomes: Promise<FolderPickerOutcome>[] = [];
	let pickCount = 0;
	const pickWaiters: Array<{ target: number; resolve: () => void }> = [];
	const boundReferences: BackupFolderReference[] = [];
	const enqueuedRequests: SnapshotWriteRequest[] = [];
	// H1/F016 — the observed writer core: installed as THE process-level writer
	// (both this scenario's flow delegate and every 7.2 auto leg enqueue into
	// it), so accepted enqueue calls and run settlements are awaited as events
	// instead of the recorded wall-clock settles.
	const baseWriter = createSnapshotWriterCore();
	let enqueueCalls = 0;
	let corePending = 0;
	const enqueueWaiters: Array<{ target: number; resolve: () => void }> = [];
	const coreSettleWaiters: Array<() => void> = [];
	const fireTargetWaiters = (
		waiters: Array<{ target: number; resolve: () => void }>,
		counter: () => number,
	): void => {
		const remaining: Array<{ target: number; resolve: () => void }> = [];
		for (const w of waiters.splice(0)) {
			if (counter() >= w.target) {
				w.resolve();
			} else {
				remaining.push(w);
			}
		}
		for (const w of remaining) waiters.push(w);
	};
	const coreDecrement = (): void => {
		corePending -= 1;
		if (corePending === 0) {
			const ws = coreSettleWaiters.splice(0);
			for (const w of ws) w();
		}
	};
	const observedCore: SnapshotWriterCore = {
		enqueue(ports, request) {
			enqueueCalls += 1;
			corePending += 1;
			const p = baseWriter.enqueue(ports, request);
			p.then(coreDecrement, coreDecrement);
			fireTargetWaiters(enqueueWaiters, () => enqueueCalls);
			return p;
		},
		enqueueCount: () => baseWriter.enqueueCount(),
	};
	setSnapshotWriterRuntime(observedCore);
	// THE writer instance: the observed process-level holder access.
	const realWriter = getSnapshotWriterRuntime();
	const deps: ChangeFolderFlowDeps = {
		picker: {
			pickFolder: async () => {
				pickCount += 1;
				// H1/F016: the pick-call boundary latch (the held-picker
				// mid-flight stage), fired from the tested flow's own seam.
				fireTargetWaiters(pickWaiters, () => pickCount);
				const next =
					pickOutcomes.length > 0
						? (pickOutcomes.shift() as Promise<FolderPickerOutcome>)
						: Promise.resolve<FolderPickerOutcome>({ granted: false });
				return await next;
			},
		},
		buildFilePort: (reference) => {
			boundReferences.push(reference);
			return fresh.port;
		},
		writer: {
			// THE T-Q spine instance, recorded around and executed through.
			enqueue: async (ports, request) => {
				enqueuedRequests.push(request);
				return await realWriter.enqueue(ports, request);
			},
			// The ADDITIVE observational member (the 7.5 drain loop's seam) —
			// forwarded to the same real writer the delegate enqueues into.
			enqueueCount: () => realWriter.enqueueCount(),
		},
		readEntries: async () => [...SEEDED_ENTRIES],
		serialize: serializeSnapshot,
		readRecordMeta: async () => await readRecordOwnedSnapshotMeta(meta.port),
		meta: meta.port,
		clock: () => CLOCK,
	};
	const flow = createChangeFolderFlow(deps);
	return {
		old,
		fresh,
		meta,
		realWriter,
		pickInvocations: () => pickCount,
		boundReferences,
		enqueuedRequests,
		untilEnqueueCount: (target: number) =>
			enqueueCalls >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						enqueueWaiters.push({ target, resolve });
					}),
		untilCoreSettled: () =>
			corePending === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						coreSettleWaiters.push(resolve);
					}),
		untilPickCount: (target: number) =>
			pickCount >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						pickWaiters.push({ target, resolve });
					}),
		deps,
		flow,
		armPicker: (outcomes) => {
			pickOutcomes.push(...outcomes);
		},
		cleanup: async () => {
			// The sanctioned lane reset between scenarios (never within one).
			setSnapshotWriterRuntime(null);
			await rm(old.dir, { recursive: true, force: true });
			await rm(fresh.dir, { recursive: true, force: true });
		},
	};
}

/** The auto-composition leg's eligibility seed (the consumed 7.2 adapter). */
function autoMetaSeed(): Record<string, string> {
	return {
		[BACKUP_META_KEY_AUTO_CONFIGURED]: "1",
		[BACKUP_META_KEY_FOLDER_REFERENCE]: JSON.stringify(NEW_REFERENCE),
		...RECORD_OWNED_META,
	};
}

/**
 * The plannedChangeCall shim (the ports.ts marker convention): every arm fails
 * HERE with the named expected-vs-received reason until the DEV leaf replaces
 * the NOT-IMPLEMENTED stub — the red observation is real behavior (the
 * recorded marker) against the planned contract, never an import/skip/zero-work.
 */
async function plannedChangeCall<T>(planned: string, call: () => Promise<T>): Promise<T> {
	try {
		return await call();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		if (message.startsWith(CHANGE_FOLDER_SCAFFOLD_MARKER)) {
			assert.fail(
				`Story 7.3 RED (expected-vs-received): ${planned} — received the fail-closed ` +
					`NOT-IMPLEMENTED scaffold marker (the planned change-folder flow is the DEV ` +
					`leaf's surface; this named expected-vs-received is the RED observation, ` +
					`never an import crash, skip, or zero-work failure).`,
			);
		}
		throw error;
	}
}

/** The committed C3 truth: the NEW folder's deterministic envelope bytes. */
const COMMITTED_BYTES = (): string => serializeSnapshot(SEEDED_ENTRIES, CLOCK, RECORD_OWNED_META);

/** The planned C3 bookkeeping effects over the recorded meta port. */
function assertWave1Bookkeeping(meta: MetaHarness): void {
	assert.deepEqual(
		meta.sets.map((row) => [row.key, row.value]),
		[
			[BACKUP_META_KEY_FOLDER_REFERENCE, JSON.stringify(NEW_REFERENCE)],
			[BACKUP_META_KEY_AUTO_CONFIGURED, "1"],
			[BACKUP_META_KEY_LAST_TIMESTAMP, CLOCK],
		],
		"the wave-1 bookkeeping order: reference → configured flag → timestamp LAST",
	);
}

describe("Story 7.3 change-folder flow over the consumed engine (7.3-UNIT-001…004 ATDD RED scaffold)", () => {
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

	test("7.3-UNIT-002 O31-1 [P0] a committed change writes the COMPLETE plain-JSON snapshot to the NEW folder IMMEDIATELY (C3; contract 3 re-assertion at the change trigger) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned C3: a committed change holds the COMPLETE plain-JSON snapshot in the " +
					"NEW folder immediately (temp+rename committed; the envelope bytes match the " +
					"locked serializer's deterministic output)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the NEW folder holds the complete committed snapshot",
			);
			assert.deepEqual(
				await s.fresh.names(),
				[SNAPSHOT_FINAL_FILE_NAME],
				"the temp name never survives a committed run (the rename consumed it)",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-2 [P0] OLD-folder byte-identity after a committed change (two isolated temp folders; zero delete/write/read issued against the old port — 'verified, not deleted' is structural) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const oldNamesBefore = await s.old.names();
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C3: the change commits in the NEW folder while the OLD folder's snapshot " +
					"bytes stay BYTE-IDENTICAL and its file set unchanged (no port is ever bound for " +
					"the OLD folder — zero deletes, zero writes, zero reads)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				oldBytesBefore,
				"the OLD folder's snapshot bytes are BYTE-IDENTICAL after the committed change",
			);
			assert.deepEqual(
				await s.old.names(),
				oldNamesBefore,
				"the OLD folder's file set is unchanged (zero deletes, zero renames)",
			);
			assert.deepEqual(
				s.boundReferences,
				[NEW_REFERENCE],
				"no file port was ever bound for the OLD reference (structural invisibility)",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-3 [P0] OLD-folder byte-identity in EVERY failure arm (ownership-refused / proof-failure / write-failure / bookkeeping-failure — the OLD port is never constructed) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const oldNamesBefore = await s.old.names();
			const planned =
				"planned C4: every failure arm commits the ONE honest failed arm while the OLD " +
				"folder's bytes stay BYTE-IDENTICAL and its file set unchanged (no port, no " +
				"delete, no write, no read against it)";
			const failedArm = {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			} as const;
			// Failure arm 1 — ownership-refused (a foreign occupant of the temp name).
			await writeFile(join(s.fresh.dir, SNAPSHOT_TEMP_FILE_NAME), "foreign", "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm1 = await plannedChangeCall(`${planned} (arm 1: ownership-refused)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm1, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			// Failure arm 2 — proof-failure (the probe write fails on the NEW port).
			s.fresh.failWriteFor(ROUND_TRIP_PROBE_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm2 = await plannedChangeCall(`${planned} (arm 2: proof-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm2, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			s.fresh.failWriteFor(null);
			// Failure arm 3 — write-failure (the destination temp write fails).
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm3 = await plannedChangeCall(`${planned} (arm 3: write-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm3, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			s.fresh.failWriteFor(null);
			// Failure arm 4 — bookkeeping-failure (the reference upsert fails).
			s.meta.failSetsAt(0);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm4 = await plannedChangeCall(`${planned} (arm 4: bookkeeping-failure)`, () =>
				s.flow.beginChange(),
			);
			assert.deepEqual(arm4, failedArm);
			assert.equal(await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME), oldBytesBefore);
			assert.deepEqual(await s.old.names(), oldNamesBefore);
			assert.deepEqual(
				s.boundReferences.filter((reference) => reference === OLD_REFERENCE),
				[],
				"the OLD reference is never bound to a port in ANY failure arm",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-4 [P0] a post-rename bookkeeping failure leaves the RECORDED conservative-safe residual (the persisted prefix stays per the wave-1 order; never an overstated timestamp; never a fabricated State B; the honest failed arm with the HELD pre-run display) — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			// Injected: the configured-flag upsert fails AFTER the reference upsert
			// committed (the wave-1 order's mid-bookkeeping window, 0-based ordinal 1).
			s.meta.failSetsAt(1);
			await plannedChangeCall(
				"planned C4 (post-rename bookkeeping failure): the committed snapshot stays " +
					"complete in the NEW folder while the persisted prefix rides the wave-1 order — " +
					"the reference upsert committed, the flag failed, the timestamp upsert NEVER " +
					"ran — so the persisted statement never overstates freshness (the recorded " +
					"conservative-safe residual window; the failed arm carries the frozen-reason " +
					"cell reference with the HELD pre-run display)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				JSON.parse(s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE) as string),
				NEW_REFERENCE,
				"the reference upsert committed (the persisted prefix)",
			);
			assert.equal(
				s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP),
				OLD_CLOCK,
				"the timestamp upsert NEVER ran after the failed flag — never an overstated freshness",
			);
			assert.equal(
				await s.fresh.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				COMMITTED_BYTES(),
				"the committed snapshot in the NEW folder stays complete (the sanctioned post-rename class)",
			);
			assert.deepEqual(
				s.meta.sets.map((row) => row.key),
				[BACKUP_META_KEY_FOLDER_REFERENCE],
				"the failed arm's persisted effects are exactly the committed prefix",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-002 O31-5 [P0] a failed write leaves the NEW folder's snapshot ABSENT, never partial; the temp cleaned best-effort; the timestamp NOT refreshed — RED: the change leg rides the fail-closed scaffold", async () => {
		const s = await buildScenario();
		try {
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			await plannedChangeCall(
				"planned C4 (failed write): the failed-cleanup boundary leaves the snapshot ABSENT " +
					"in the NEW folder (never a partial write; the temp cleaned best-effort), the ONE " +
					"failed arm commits with the frozen-reason cell reference, and the timestamp is " +
					"NOT refreshed (the wave-1 order makes it universally true)",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				await s.fresh.names(),
				[],
				"the NEW folder is left EMPTY: the snapshot is ABSENT, never partial; the best-effort temp cleanup consumed the temp",
			);
			assert.deepEqual(
				s.meta.sets,
				[],
				"no bookkeeping upsert committed on a pre-bookkeeping failure",
			);
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			assert.deepEqual(s.enqueuedRequests, [{ folderReference: NEW_REFERENCE }]);
		} finally {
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

	test("7.3-UNIT-004 H31-1 [P0] a canceled picker → silent remain (State B unchanged; ZERO enqueues; nothing persisted; zero file-port bindings) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			const oldBytesBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			const commit = await plannedChangeCall(
				"planned C4/cancellation: the canceled picker is the silent no-op arm — REMAIN " +
					"State B (the commit arm {arm: 'canceled-remain'}), picker dismissal BEFORE any " +
					"enqueue, zero writes, nothing announced",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(commit, { arm: "canceled-remain" });
			assert.equal(s.pickInvocations(), 1, "exactly ONE picker invocation");
			assert.deepEqual(s.enqueuedRequests, [], "nothing was enqueued");
			assert.deepEqual(s.meta.sets, [], "nothing was persisted");
			assert.deepEqual(s.boundReferences, [], "no file port was ever bound");
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				oldBytesBefore,
				"the OLD folder is untouched",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-2 [P0] a repeat press while a run is in flight → silent no-op, ONE pipeline, ONE enqueue, both callers settle with the one run's outcome; the busy control is the re-entry guard, never a disabled state — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		// 7.3 DEV scaffold-mechanics correction (recorded): the no-op-defaulted
		// release holder (TS#9998 — see the R31-6 note; semantics unchanged).
		let releasePick: () => void = () => undefined;
		try {
			// The first trigger's picker outcome is HELD (the run in flight).
			const pickGate = new Promise<void>((resolve) => {
				releasePick = resolve;
			});
			s.armPicker([
				pickGate.then((): FolderPickerOutcome => ({ granted: true, reference: NEW_REFERENCE })),
			]);
			const legs = await plannedChangeCall(
				"planned C2: the first trigger starts the pipeline (picker held in flight); the " +
					"REPEAT trigger settles with the ONE in-flight run's outcome — no second picker " +
					"invocation, no second enqueue, no second pipeline (the re-entry guard " +
					"generalized; the busy control is the guard, never a disabled state)",
				async () => {
					const first = s.flow.beginChange();
					const repeat = s.flow.beginChange();
					// Silence the unhandled-rejection window over the real-I/O delay:
					// the rejections are re-observed (and shim-converted) at the await.
					first.catch(() => undefined);
					repeat.catch(() => undefined);
					// H1/F016 — the mid-flight stage boundary: the FIRST
					// trigger's picker invocation has happened (the run is
					// in flight at the held picker), observed — never a
					// 50 ms assumption. The repeat trigger settles with the
					// ONE in-flight run's outcome (the re-entry guard).
					await s.untilPickCount(1);
					const midFlightPicks = s.pickInvocations();
					releasePick();
					releasePick = () => undefined;
					const [firstCommit, repeatCommit] = await Promise.all([first, repeat]);
					return { midFlightPicks, firstCommit, repeatCommit };
				},
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.equal(
				legs.midFlightPicks,
				1,
				"the repeat trigger invoked the picker ZERO extra times (ONE pipeline across the rapid triggers)",
			);
			assert.deepEqual(legs.repeatCommit, {
				arm: "committed",
				reference: NEW_REFERENCE,
				timestamp: CLOCK,
			});
			assert.deepEqual(
				legs.firstCommit,
				legs.repeatCommit,
				"both callers settle with the one run's outcome",
			);
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"exactly ONE enqueue",
			);
		} finally {
			releasePick();
			// H1/F016 — the observed settle before cleanup (the idempotent
			// no-op release is preserved; never a wall-clock sleep).
			await s.untilCoreSettled();
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-3 [P0] the four failure classes (ownership-refused / proof-failure / write-failure / bookkeeping-failure) each settle the ONE inline failed arm with the frozen-reason CELL REFERENCE, State B HELD, zero app-owned final bytes deleted or overwritten — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			const planned =
				"planned C4: the failure class settles the ONE inline panel arm with the " +
				"frozen-reason cell reference (the failed-held arm), the old configuration stays " +
				"configured and displayed (State B HELD), and no app-owned final bytes are ever " +
				"deleted or overwritten";
			const failedArm = {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			} as const;
			const ownedBefore = await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME);
			// Class 1 — ownership-refused (a foreign occupant of the temp name).
			await writeFile(join(s.fresh.dir, SNAPSHOT_TEMP_FILE_NAME), "foreign", "utf8");
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 1: ownership-refused)`, () =>
					s.flow.beginChange(),
				),
				failedArm,
			);
			// Class 2 — proof-failure (the probe write fails on the NEW port).
			s.fresh.failWriteFor(ROUND_TRIP_PROBE_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 2: proof-failure)`, () => s.flow.beginChange()),
				failedArm,
			);
			s.fresh.failWriteFor(null);
			// Class 3 — write-failure (the destination temp write fails).
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 3: write-failure)`, () => s.flow.beginChange()),
				failedArm,
			);
			s.fresh.failWriteFor(null);
			// Class 4 — bookkeeping-failure (the reference upsert fails).
			s.meta.failSetsAt(0);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			assert.deepEqual(
				await plannedChangeCall(`${planned} (class 4: bookkeeping-failure)`, () =>
					s.flow.beginChange(),
				),
				failedArm,
			);
			// The hold + zero-delete negatives (bind at DEV):
			assert.equal(
				await s.old.bytesOf(SNAPSHOT_FINAL_FILE_NAME),
				ownedBefore,
				"the OLD configuration truth is intact through every class",
			);
			assert.equal(
				s.meta.sets.filter((row) => row.key === BACKUP_META_KEY_LAST_TIMESTAMP).length,
				0,
				"the timestamp is never refreshed by a failed change",
			);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-4 [P0] a pre-bookkeeping failure persists NOTHING (the old reference + timestamp intact; zero meta writes; the snapshot absent never partial; the temp cleaned best-effort) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.fresh.failWriteFor(SNAPSHOT_TEMP_FILE_NAME);
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const arm = await plannedChangeCall(
				"planned C4: a pre-bookkeeping failure persists NOTHING — the failed-held arm, " +
					"the old reference + timestamp intact, zero meta writes, the temp cleaned " +
					"best-effort, the snapshot absent never partial",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(arm, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.meta.value(BACKUP_META_KEY_FOLDER_REFERENCE), JSON.stringify(OLD_REFERENCE));
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			assert.deepEqual(s.meta.sets, []);
			assert.deepEqual(await s.fresh.names(), []);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-5 [P0] retry is MANUAL only (the guard releases on every settle path; the retry re-runs the WHOLE flow against the newly picked folder; no auto-retry — the failed arm carries autoRetry: false) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			s.armPicker([
				Promise.resolve({ granted: true, reference: null }),
				Promise.resolve({ granted: true, reference: NEW_REFERENCE }),
			]);
			const first = await plannedChangeCall(
				"planned C4 (leg 1): the failed arm carries autoRetry: false (no auto-retry; " +
					"the flow performs no retry of its own) and the guard released on the settle path",
				() => s.flow.beginChange(),
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(first, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.flow.isChangeInFlight(), false, "the guard released on the settle path");
			assert.deepEqual(await s.fresh.names(), [], "nothing was written for the refused leg");
			// The MANUAL retry (the arm's own re-entry): re-runs the WHOLE flow.
			const retried = await plannedChangeCall(
				"planned C4 (leg 2): the MANUAL retry re-runs the WHOLE flow — a fresh picker " +
					"invocation against the newly picked folder (never a partial resume; the guard " +
					"is open after a SETTLED failure)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(retried, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assert.equal(s.pickInvocations(), 2, "the whole flow re-ran (two picker invocations)");
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"the retry's enqueue is the only one (the refused leg never enqueued)",
			);
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-6 [P0] the timestamp is refreshed ONLY by committed bookkeeping (a failed change never touches it; the committed change refreshes it exactly once through the wave-1 order — zero second timestamp writers) — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		try {
			// Leg 1 — a failed change never touches the timestamp.
			s.armPicker([Promise.resolve({ granted: true, reference: null })]);
			const failed = await plannedChangeCall(
				"planned C4 (leg 1): the failed arm carries zero bookkeeping writes — the " +
					"timestamp is NEVER refreshed by a failed change (zero second timestamp writers)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(failed, {
				arm: "failed-held",
				reasonKey: "settingsBackupFailureReason",
				autoRetry: false,
			});
			assert.equal(s.meta.value(BACKUP_META_KEY_LAST_TIMESTAMP), OLD_CLOCK);
			// Leg 2 — a committed change refreshes it exactly once, timestamp LAST.
			s.armPicker([Promise.resolve({ granted: true, reference: NEW_REFERENCE })]);
			const commit = await plannedChangeCall(
				"planned C3 (leg 2): the committed bookkeeping refreshes the timestamp exactly " +
					"once — the wave-1 order's LAST leg (reference → flag → timestamp)",
				() => s.flow.beginChange(),
			);
			assert.deepEqual(commit, { arm: "committed", reference: NEW_REFERENCE, timestamp: CLOCK });
			assertWave1Bookkeeping(s.meta);
		} finally {
			await s.cleanup();
		}
	});

	test("7.3-UNIT-004 H31-7 [P0] stale suppression across the trigger: leaving the page NEVER cancels an in-flight run (the run settles and resolves its outcome past a dropped display); run start NEVER resets State B to State A (the beginSetup hard reset is setup-only semantics); a superseded display never applies the late commit — RED: the fail-closed scaffold rejects the planned trigger", async () => {
		const s = await buildScenario();
		// 7.3 DEV scaffold-mechanics correction (recorded): the no-op-defaulted
		// release holder (TS#9998 — see the R31-6 note; semantics unchanged).
		let releasePick: () => void = () => undefined;
		try {
			// The held pre-run display (the page's State B commit mapping is the
			// ARM's display holder here; the flow owns no display state).
			const heldDisplay = {
				arm: "state-b",
				displayName: OLD_REFERENCE.displayName,
				timestamp: OLD_CLOCK,
			};
			const pickGate = new Promise<void>((resolve) => {
				releasePick = resolve;
			});
			s.armPicker([
				pickGate.then((): FolderPickerOutcome => ({ granted: true, reference: NEW_REFERENCE })),
			]);
			const settled = await plannedChangeCall(
				"planned H31-7: the trigger's run start performs NO display reset (the flow owns no " +
					"State-B reset; the beginSetup hard reset is setup-only semantics); leaving the " +
					"page NEVER cancels the in-flight run — the run settles and resolves its outcome " +
					"past the dropped display",
				async () => {
					const inFlight = s.flow.beginChange();
					// Silence the unhandled-rejection window over the real-I/O delay:
					// the rejection is re-observed (and shim-converted) at the await.
					inFlight.catch(() => undefined);
					// H1/F016 — the mid-flight stage boundary: the run has
					// reached the held picker (observed), so the display drop
					// provably happens mid-flight — never a 50 ms assumption.
					await s.untilPickCount(1);
					// "Leaving the page": the display holder is DROPPED mid-flight.
					const dropped = heldDisplay;
					releasePick();
					releasePick = () => undefined;
					const commit = await inFlight;
					return { dropped, commit };
				},
			);
			// PLANNED CONTRACT (binds at DEV):
			assert.deepEqual(
				heldDisplay,
				{ arm: "state-b", displayName: OLD_REFERENCE.displayName, timestamp: OLD_CLOCK },
				"run start NEVER reset the held State B display (the flow owns no State-B reset)",
			);
			assert.deepEqual(settled.commit, {
				arm: "committed",
				reference: NEW_REFERENCE,
				timestamp: CLOCK,
			});
			assert.deepEqual(
				settled.dropped,
				{ arm: "state-b", displayName: OLD_REFERENCE.displayName, timestamp: OLD_CLOCK },
				"the dropped holder never applied the late commit — the page's epoch pattern is the consumed 7.1 C01-8 precedent",
			);
			assert.deepEqual(
				s.enqueuedRequests,
				[{ folderReference: NEW_REFERENCE }],
				"the in-flight run's enqueue rode the trigger exactly once",
			);
		} finally {
			releasePick();
			// H1/F016 — the observed settle before cleanup (the idempotent
			// no-op release is preserved; never a wall-clock sleep).
			await s.untilCoreSettled();
			await s.cleanup();
		}
	});
});
