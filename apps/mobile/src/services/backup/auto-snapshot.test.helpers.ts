// Story 7.2 ATDD RED scaffold — 7.2-UNIT-002 (G01-1…6, eligibility gate + enqueue
// adapter consumption shape), 7.2-UNIT-003 (C01-1…5, coalescing/serialization —
// the SAME-BOOT singleton arm), 7.2-UNIT-004 (S01-1…5, failure-silent +
// retry-at-next-save) and 7.2-UNIT-005's adapter half (N01-1…4, no-op exclusion +
// timestamp truth).
//
// The planned 7.2 glue modules DO NOT exist yet (`./auto-backup-decisions.ts` —
// the pure eligibility decision; `./auto-snapshot.ts` — the enqueue adapter), so
// every arm below fails BEHAVIORALLY at the planned-module guard with a named
// missing-export reason — never an import crash, skip, or zero-work failure. The
// arm bodies encode the FULL planned contract so the DEV leaf (story Task 3)
// satisfies them by implementing the modules; scaffold corrections are recorded,
// never silent.
//
// SAME-BOOT DISCIPLINE (binding): fresh-snapshot-writer-per-test harnesses are
// FORBIDDEN in this family — the arms compose ONE store runtime (the recording
// double over one writeQueue + meta seam) and ride THE process-level writer
// singleton (`getSnapshotWriterRuntime()`); the only lane reset is the existing
// `setSnapshotWriterRuntime(null)` seam swap between scenarios. A second
// composition-root effect cleanup does not tear the singleton down; simulated
// remounts re-consume it. The snapshot-writer queue is NOT the store's FIFO
// `writeQueue`; meta bookkeeping rides direct PK upserts whose DISPATCH joins
// the store's FIFO (remediation wave 1 — the adapter serializes the run-time
// read and the bookkeeping upserts against open save transactions; the C01-6
// proving arm pins the phantom-exclusion property over the shared FIFO). The
// T-Q1…T-Q7 spine (queue.test.ts / atomicity.test.ts) is CONSUMED byte-green —
// never re-derived, never re-pinned as failing here.

//
// F012 (H5) SHARED-HARNESS CONTRACT: this module carries the suite file's
// shared harness (planned-shape types, fixture doubles, loaders) so the
// story arms can live in focused *.test.ts files. The `.test.helpers.ts`
// suffix (a) is OUTSIDE every lane's discovery glob and (b) falls under the
// `.test.`-substring exclusion of the collating censuses — TEST-SUPPORT
// code, never a swept production source.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, test } from "node:test";
import { createDraftRuntime } from "../../data/connection.ts";
import type { EditSaveDecisionInput, EditStoredRow } from "../../data/edit-form-decisions.ts";
import { createEditUpdateRuntime } from "../../data/entry-update.ts";
import { createEntrySaveRuntime, type EntrySaveInput } from "../../data/entry-write.ts";
import { flavorOptions } from "../../data/flavor-options.ts";
import { createWriteQueue } from "../../data/writer.ts";
import type { SnapshotWritePorts, SnapshotWriteRequest, SnapshotWriteResult } from "./atomicity.ts";
import { SNAPSHOT_FINAL_FILE_NAME } from "./atomicity.ts";
import type { BackupFolderReference, FileSystemPort, MetaBookkeepingPort } from "./ports.ts";
import {
	createSnapshotWriterCore,
	type SnapshotQueuePorts,
	type SnapshotWriterCore,
} from "./queue.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

export const CLOCK = "2026-09-21T12:00:00.000Z";
export const SAVE_AT = "2026-09-21T12:00:00.000Z";
export const SENTINEL_KEY = "backup_auto_configured";
export const REFERENCE_KEY = "backup_folder_reference";
export const TIMESTAMP_KEY = "backup_last_timestamp";

export const REFERENCE: BackupFolderReference = {
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
};

// ---------------------------------------------------------------------------
// The planned 7.2 glue contract (documented here; module/file names are the
// brief's suggestion, final at implementation — behavior is binding).
//
//   auto-backup-decisions.ts (pure / copy-free / store-free / RN-free):
//     decideAutoSnapshotEligibility(read: { autoConfigured: string | null;
//     folderReferenceText: string | null }): boolean — the exact-"1" sentinel
//     AND a well-formed folder reference; absent/stray/malformed → false;
//     malformed read records fail closed TypeError; deterministic; never
//     mutates its input; eligibility is NEVER module memory.
//
//   auto-snapshot.ts (the enqueue adapter — the only piece touching runtime
//   seams): createAutoSnapshotEnqueuer({ meta, readEntries, readRecordMeta,
//   serialize, filePort, clock, writeQueue, onEnqueueFailure? }) →
//   { onRealSave(): void; enqueueFailureCount(): number } — reads eligibility
//   from persisted meta AT THE EVENT, then enqueues into THE
//   getSnapshotWriterRuntime() process-level writer with ports bound per
//   enqueue; NEVER a per-save createSnapshotWriterQueue/createSnapshotWriterCore;
//   the enqueue outcome (rejection or failed result) is observed and counted
//   silently and NEVER surfaces (FR-43). REMEDIATION WAVE 1: the queued run's
//   DB read and the engine's bookkeeping upserts are DISPATCHED THROUGH the
//   store's FIFO `writeQueue` (the SAME instance the save runtimes use), so
//   they never execute inside an open save transaction — the C01-6 proving arm
//   pins the phantom-exclusion property over the shared FIFO.
// ---------------------------------------------------------------------------

export type AutoSnapshotMetaRead = {
	autoConfigured: string | null;
	folderReferenceText: string | null;
};

export type PlannedDecisions = {
	decideAutoSnapshotEligibility: (read: AutoSnapshotMetaRead) => boolean;
};

export type PlannedEnqueuer = {
	onRealSave: () => void;
	/** Story delete-logged-pour (founder decision A): the record-mutation hook. */
	onRecordMutation: () => void;
	enqueueFailureCount: () => number;
};

export type PlannedAdapterOptions = {
	meta: MetaBookkeepingPort;
	readEntries: () => Promise<readonly unknown[]>;
	readRecordMeta: () => Promise<Record<string, string>>;
	serialize: (
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: Record<string, string>,
	) => string;
	filePort: FileSystemPort;
	clock: () => string;
	writeQueue: ReturnType<typeof createWriteQueue>;
	onEnqueueFailure?: (error: unknown) => void;
};

export type PlannedAdapter = {
	createAutoSnapshotEnqueuer: (options: PlannedAdapterOptions) => PlannedEnqueuer;
};

export const DECISIONS_PATH = "./auto-backup-decisions.ts";
export const ADAPTER_PATH = "./auto-snapshot.ts";

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the glue modules.
 */
export async function plannedModules(): Promise<{
	decisions: PlannedDecisions;
	adapter: PlannedAdapter;
}> {
	const missing: string[] = [];
	let decisions: PlannedDecisions | undefined;
	let adapter: PlannedAdapter | undefined;
	try {
		decisions = (await import(DECISIONS_PATH)) as unknown as PlannedDecisions;
	} catch {
		missing.push(DECISIONS_PATH);
	}
	try {
		adapter = (await import(ADAPTER_PATH)) as unknown as PlannedAdapter;
	} catch {
		missing.push(ADAPTER_PATH);
	}
	if (decisions === undefined || adapter === undefined) {
		assert.fail(
			`Story 7.2 RED (missing export): the planned 7.2 glue module(s) ` +
				`${missing.length > 0 ? missing.join(" + ") : "(present but exports absent)"} ` +
				`do not exist yet — the eligibility gate + enqueue adapter (Story 7.2 DEV ` +
				`Task 3) are the RED surface; the save→enqueue automation cannot be ` +
				`observed until they land.`,
		);
	}
	return { decisions, adapter };
}

// ---------------------------------------------------------------------------
// Harness doubles (injected meta/file/clock doubles per the brief; the file
// port binds a REAL per-scenario temp folder — the 7.1 fixture precedent).
// ---------------------------------------------------------------------------

export function metaDouble(seed: Record<string, string> = {}, sequence: string[] | null = null) {
	const store = new Map<string, string>(Object.entries(seed));
	const gets: string[] = [];
	const sets: Array<{ key: string; value: string }> = [];
	let failGets = false;
	let failSets = false;
	const port: MetaBookkeepingPort = {
		async get(key: string) {
			gets.push(key);
			if (failGets) throw new Error("7.2 harness: meta read failure");
			return store.get(key) ?? null;
		},
		async set(key: string, value: string) {
			if (failSets) throw new Error("7.2 harness: meta write failure (bookkeeping stage)");
			sets.push({ key, value });
			sequence?.push(`meta-set:${key}`);
			store.set(key, value);
		},
	};
	return {
		port,
		seed: (key: string, value: string) => {
			store.set(key, value);
		},
		gets: () => [...gets],
		sets: () => [...sets],
		failGets: (value: boolean) => {
			failGets = value;
		},
		failSets: (value: boolean) => {
			failSets = value;
		},
	};
}

interface EntryRecord {
	id: string;
	type: string;
	notes: string | null;
	logged_at: string;
	activity_at: string;
}

interface DeferredGate {
	promise: Promise<void>;
	release: () => void;
}

export function gate(): DeferredGate {
	let release!: () => void;
	const promise = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { promise, release };
}

interface AutoHarness {
	dir: string;
	cleanup: () => Promise<void>;
	meta: ReturnType<typeof metaDouble>;
	/** Remediation wave 1: the shared FIFO execution sequence (BEGIN/COMMIT/ROLLBACK/read/meta-set), in dispatch order. */
	sequence: string[];
	entries: EntryRecord[];
	statements: Array<{ sql: string; params: unknown[] }>;
	filePort: FileSystemPort;
	readEntries: () => Promise<readonly unknown[]>;
	reads: () => number;
	readsLog: () => number[];
	writes: () => number;
	holdReads: () => void;
	releaseReads: () => void;
	holdWrites: () => void;
	releaseWrites: () => void;
	failWrites: (value: boolean) => void;
	/** Remediation wave 1: gate the NEXT COMMIT statement of the shared FIFO (the mid-transaction pause). */
	holdCommit: () => void;
	/** Release the held COMMIT; `fail` throws instead of committing (the job then ROLLBACKs). */
	releaseCommit: (fail?: boolean) => void;
	writeQueue: ReturnType<typeof createWriteQueue>;
	database: { runAsync(sql: string, params: readonly unknown[]): Promise<unknown> };
	draft: ReturnType<typeof createDraftRuntime>;
	drain: () => Promise<void>;
	/**
	 * H1/F013 — the wall-clock settle's replacement, same call-site name, new
	 * event-driven semantics: (1) `drain()` grants every microtask cascade
	 * birthed by the awaited save / direct onRealSave call (the eligibility
	 * reads; the enqueue hand-off to THE writer core) — setImmediate boundaries
	 * guarantee ALL pending microtasks have run; (2) every accepted writer-core
	 * request's promise — coalesced callers included — has settled (the
	 * committed result resolves only after the bookkeeping upserts settle); and
	 * (3) the observed store FIFO holds no active job. Never a timer.
	 */
	settle: () => Promise<void>;
	/** Resolves once the observed writer core has accepted `target` enqueue
	 *  calls (mid-flight stage signal for busy-singleton coalescing arms). */
	untilEnqueueCount: (target: number) => Promise<void>;
	/** The observed writer core's accepted enqueue-call count. */
	coreEnqueueCount: () => number;
	/** Resolves once the adapter's silent `onEnqueueFailure` observer has
	 *  fired `target` times (the failure-count boundary — the run wrapper's
	 *  post-settle bookkeeping microtasks are not racy). */
	untilEnqueueFailures: (target: number) => Promise<void>;
	/** Resolves when the observed store FIFO holds no active job. */
	queueIdle: () => Promise<void>;
	setClock: (iso: string) => void;
	deps: (failures: unknown[]) => PlannedAdapterOptions;
	editInput: (overrides?: {
		id?: string | undefined;
		notes?: string;
		touched?: string[];
	}) => EditSaveDecisionInput;
	captureInput: (overrides?: { type?: string }) => EntrySaveInput;
	editRuntime: (onRealSave: () => void) => ReturnType<typeof createEditUpdateRuntime>;
	captureRuntime: (onRealSave: () => void) => ReturnType<typeof createEntrySaveRuntime>;
}

export const starter = flavorOptions.starters[0]!;

export function autoHarness(): AutoHarness {
	const entries: EntryRecord[] = [];
	const sequence: string[] = [];
	const statements: Array<{ sql: string; params: unknown[] }> = [];
	let clockIso = SAVE_AT;
	let reads = 0;
	const readsLog: number[] = [];
	let writes = 0;
	let failWrites = false;
	let readGate: Promise<void> | null = null;
	let releaseReads: (() => void) | null = null;
	let writeGate: Promise<void> | null = null;
	let releaseWrites: (() => void) | null = null;

	let txnCheckpoint: EntryRecord[] = [];
	let txnOpen = false;
	let commitGate: { promise: Promise<void>; release: () => void; fail: boolean } | null = null;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			statements.push({ sql, params: [...params] });
			if (/^BEGIN$/.test(sql)) {
				txnCheckpoint = entries.map((entry) => ({ ...entry }));
				txnOpen = true;
				sequence.push("BEGIN");
				return undefined;
			}
			if (/^COMMIT$/.test(sql)) {
				// Capture the gate locally: releaseCommit() nulls the module field
				// before releasing, and the resumed continuation must still see
				// this gate's fail flag.
				const held = commitGate;
				if (held) {
					await held.promise;
					if (held.fail) {
						throw new Error("7.2 harness: COMMIT failure (injected, the job ROLLBACKs)");
					}
				}
				txnOpen = false;
				sequence.push("COMMIT");
				return undefined;
			}
			if (/^ROLLBACK$/.test(sql)) {
				// The rollback discipline modeled on the real seam: the open
				// transaction's row effects are undone (same-connection
				// visibility existed while it ran; committed truth after).
				if (txnOpen) {
					entries.length = 0;
					entries.push(...txnCheckpoint);
					txnOpen = false;
				}
				sequence.push("ROLLBACK");
				return undefined;
			}
			if (/^INSERT INTO "entries"/.test(sql)) {
				sequence.push("INSERT");
				const p = params as unknown[];
				entries.push({
					id: String(p[0]),
					type: String(p[1]),
					notes: null,
					logged_at: String(p[13]),
					activity_at: String(p[14]),
				});
				return undefined;
			}
			if (/^UPDATE "entries"/.test(sql)) {
				const p = params as unknown[];
				const id = String(p[p.length - 1]);
				const target = entries.find((entry) => entry.id === id);
				if (target) {
					const setClause = sql.slice(sql.indexOf("SET") + 3, sql.indexOf("WHERE"));
					const columns = [...setClause.matchAll(/"(\w+)" = \?/g)].map((match) => match[1]!);
					const changed = columns.slice(0, -1); // the trailing activity_at rides params[len-2]
					changed.forEach((column, index) => {
						if (column === "notes") target.notes = p[index] as string | null;
					});
					target.activity_at = String(p[p.length - 2]);
				}
				return undefined;
			}
			return undefined; // BEGIN/COMMIT/ROLLBACK/DELETE FROM "draft" — recorded, no-op
		},
	};

	// H1/F013 — the observed FIFO: an active counter wraps the promise chain so
	// `queueIdle()` awaits "no active job" as an event, never a poll. Behavior
	// (FIFO serialization, per-job results, tail absorbing rejections) is the
	// wrapped queue's own, untouched.
	const baseQueue = createWriteQueue();
	let fifoActive = 0;
	const fifoIdleWaiters: Array<() => void> = [];
	const drainWaiters = (waiters: Array<() => void>): void => {
		const ws = waiters.splice(0);
		for (const w of ws) w();
	};
	const fifoDecrement = (): void => {
		fifoActive -= 1;
		if (fifoActive === 0) drainWaiters(fifoIdleWaiters);
	};
	const writeQueue: ReturnType<typeof createWriteQueue> = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			fifoActive += 1;
			const run = baseQueue.enqueue(job);
			run.then(fifoDecrement, fifoDecrement);
			return run;
		},
	};
	// H1/F013 — the observed writer core, installed as THE process-level runtime:
	// every enqueue call (coalesced callers included) is counted and its promise
	// tracked; `untilCoreSettled()` (inside settle()) awaits true run completion.
	// The committed result resolves only AFTER the bookkeeping upserts settle,
	// so core-settle is the committed-file+timestamp boundary for eligible runs
	// and the failed-result boundary for the failWrites/failSets arms.
	const baseCore = createSnapshotWriterCore();
	let enqueueCalls = 0;
	let corePending = 0;
	let enqueueFailureEvents = 0;
	const enqueueWaiters: Array<{ target: number; resolve: () => void }> = [];
	const coreSettleWaiters: Array<() => void> = [];
	const failureWaiters: Array<{ target: number; resolve: () => void }> = [];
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
		if (corePending === 0) drainWaiters(coreSettleWaiters);
	};
	const observedCore: SnapshotWriterCore = {
		enqueue(ports: SnapshotQueuePorts, request: SnapshotWriteRequest) {
			enqueueCalls += 1;
			corePending += 1;
			const p = baseCore.enqueue(ports, request);
			p.then(coreDecrement, coreDecrement);
			fireTargetWaiters(enqueueWaiters, () => enqueueCalls);
			return p;
		},
		enqueueCount: () => baseCore.enqueueCount(),
	};
	setSnapshotWriterRuntime(observedCore);

	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: () => 1,
		clearTimer: () => undefined,
	});

	const readEntries = async (): Promise<readonly unknown[]> => {
		reads += 1;
		sequence.push("read");
		// Scaffold-mechanics correction (recorded, never silent): the log
		// records the entry count AT THE RUN'S READ INVOCATION (its run time) —
		// the planned [1] / [1, 3] values are only meaningful then; gating
		// BEFORE the log made the held run log nothing and the released run
		// log the release-time state, contradicting the planned arm values.
		readsLog.push(entries.length);
		if (readGate) await readGate;
		return entries.map((entry) => ({ ...entry }));
	};

	const dir = mkdtempSync(join(tmpdir(), "fd-backup-72-"));

	const filePort: FileSystemPort = {
		async write(name, content) {
			writes += 1;
			if (writeGate) await writeGate;
			if (failWrites) throw new Error("7.2 harness: destination write failure");
			await writeFile(join(dir, name), content, "utf8");
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			await rm(join(dir, name), { force: true });
		},
		async exists(name) {
			const names = await readdir(dir);
			return names.includes(name);
		},
		async rename(fromName, toName) {
			await rename(join(dir, fromName), join(dir, toName));
		},
	};

	const drain = async (): Promise<void> => {
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	// H1/F013 — the wall-clock settle is REPLACED (zero setTimeout in this
	// harness): drain() completes every microtask cascade born before it
	// (setImmediate boundaries run only after the microtask queue fully
	// drains — the awaited save's post-commit hook, the eligibility reads and
	// the enqueue hand-off are all microtask-bound), then the observed core's
	// request promises settle, then the observed FIFO drains. Every step is an
	// event from the tested path; never a timer, never a retry loop.
	const settle = async (): Promise<void> => {
		await drain();
		if (corePending > 0) {
			await new Promise<void>((resolve) => {
				coreSettleWaiters.push(resolve);
			});
		}
		if (fifoActive > 0) {
			await new Promise<void>((resolve) => {
				fifoIdleWaiters.push(resolve);
			});
		}
	};

	const meta = metaDouble({}, sequence);

	const editStored: EditStoredRow = {
		type: "scotch",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		name_override: "The Last Pour",
		origin: "islay",
		flavor_tags: JSON.stringify([starter.id]),
		slider_sweet_dry: 0.25,
		slider_light_full: 0.75,
		slider_smooth_punchy: 0,
		verdict: "Loved",
		notes: "Original note.",
		price_paid: "£85",
	};

	let uuidSeq = 0;

	const harness: AutoHarness = {
		dir,
		cleanup: async () => {
			rmSync(dir, { recursive: true, force: true });
		},
		meta,
		sequence,
		entries,
		statements,
		filePort,
		readEntries,
		reads: () => reads,
		readsLog: () => [...readsLog],
		writes: () => writes,
		holdReads: () => {
			const g = gate();
			readGate = g.promise;
			releaseReads = g.release;
		},
		releaseReads: () => {
			releaseReads?.();
			readGate = null;
			releaseReads = null;
		},
		holdWrites: () => {
			const g = gate();
			writeGate = g.promise;
			releaseWrites = g.release;
		},
		releaseWrites: () => {
			releaseWrites?.();
			writeGate = null;
			releaseWrites = null;
		},
		failWrites: (value: boolean) => {
			failWrites = value;
		},
		holdCommit: () => {
			const g = gate();
			commitGate = { promise: g.promise, release: g.release, fail: false };
		},
		releaseCommit: (fail = false) => {
			const held = commitGate;
			commitGate = null;
			if (held) {
				held.fail = fail;
				held.release();
			}
		},
		writeQueue,
		database,
		draft,
		drain,
		settle,
		untilEnqueueCount: (target: number) =>
			enqueueCalls >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						enqueueWaiters.push({ target, resolve });
					}),
		coreEnqueueCount: () => enqueueCalls,
		untilEnqueueFailures: (target: number) =>
			enqueueFailureEvents >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						failureWaiters.push({ target, resolve });
					}),
		queueIdle: () =>
			fifoActive === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						fifoIdleWaiters.push(resolve);
					}),
		setClock: (iso: string) => {
			clockIso = iso;
		},
		deps: (failures: unknown[]): PlannedAdapterOptions => ({
			meta: meta.port,
			readEntries,
			readRecordMeta: () => readRecordOwnedSnapshotMeta(meta.port),
			serialize: serializeSnapshot,
			filePort,
			clock: () => CLOCK,
			// Remediation wave 1: the adapter dispatches the run-time read and
			// the bookkeeping upserts through THIS queue — the same FIFO the
			// save runtimes below ride — so the C01-6 proving arm can hold a
			// save transaction open and pin the phantom-exclusion property.
			writeQueue,
			onEnqueueFailure: (error: unknown) => {
				failures.push(error);
				// H1/F013: the failure-count boundary latch — the S01 arms
				// await the observed failure event instead of wall-clock time.
				enqueueFailureEvents += 1;
				fireTargetWaiters(failureWaiters, () => enqueueFailureEvents);
			},
		}),
		editInput: (overrides = {}) => ({
			id: overrides.id ?? "fixt-72-edit",
			form: {
				verdict: editStored.verdict,
				name: editStored.name_override ?? "",
				type: editStored.type,
				origin: editStored.origin,
				distillery: editStored.distillery,
				expression: editStored.expression,
				flavorTags: [starter.id],
				sliders: {
					sweetDry: editStored.slider_sweet_dry,
					lightFull: editStored.slider_light_full,
					smoothPunchy: editStored.slider_smooth_punchy,
				},
				notes: editStored.notes,
				pricePaid: editStored.price_paid,
				...(overrides.notes === undefined ? {} : { notes: overrides.notes }),
			},
			touched: overrides.touched ?? ["notes"],
			stored: editStored,
			loadedName: editStored.name_override ?? "",
		}),
		captureInput: (overrides = {}) => ({
			type: overrides.type ?? "scotch",
			origin: "islay",
			distillery: "Ardbeg",
			expression: "Uigeadail",
			flavorTags: [starter.id],
			sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
			verdict: "Liked",
		}),
		editRuntime: (onRealSave: () => void) =>
			createEditUpdateRuntime({
				database,
				writeQueue,
				now: () => new Date(clockIso),
				onRealSave,
			}),
		captureRuntime: (onRealSave: () => void) =>
			createEntrySaveRuntime({
				database,
				writeQueue,
				draft,
				uuid: () => `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`,
				now: () => new Date(clockIso),
				onRealSave,
			} as Parameters<typeof createEntrySaveRuntime>[0]),
	};

	return harness;
}

// ---------------------------------------------------------------------------
// 7.2-UNIT-002 — eligibility gate + enqueue adapter consumption shape (G01).
// ---------------------------------------------------------------------------
