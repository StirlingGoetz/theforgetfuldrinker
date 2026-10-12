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
//
// F015 (H5) SHARED-HARNESS CONTRACT: this module carries the suite file's
// shared harness (fixture references, seeded entries, scenario + meta
// doubles, committed-bytes + bookkeeping assertions) so the story arms can
// live in focused *.test.ts files. The `.test.helpers.ts` dot-joined
// suffix (a) is OUTSIDE every lane's discovery glob and (b) falls under the
// `.test.`-substring exclusion of the collating censuses — TEST-SUPPORT
// code, never a swept source.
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

export const OLD_CLOCK = "2026-09-20T09:00:00.000Z";
export const CLOCK = "2026-09-21T12:00:00.000Z";
export const RECORD_OWNED_META = { milestone_backup_suggestion_dismissed: "1" };

export const OLD_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3AOldBackups",
	displayName: "OldBackups",
};
export const NEW_REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ANewBackups",
	displayName: "NewBackups",
};

/** Stored-truth rows the run-time read seam returns (embedded verbatim). */
export const SEEDED_ENTRIES: readonly unknown[] = [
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

export async function tempFolder(prefix: string): Promise<TempFolder> {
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

export function metaDouble(seed: Record<string, string> = {}): MetaHarness {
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
export async function buildScenario(): Promise<Scenario> {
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
export function autoMetaSeed(): Record<string, string> {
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
export async function plannedChangeCall<T>(planned: string, call: () => Promise<T>): Promise<T> {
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
export const COMMITTED_BYTES = (): string =>
	serializeSnapshot(SEEDED_ENTRIES, CLOCK, RECORD_OWNED_META);

/** The planned C3 bookkeeping effects over the recorded meta port. */
export function assertWave1Bookkeeping(meta: MetaHarness): void {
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
