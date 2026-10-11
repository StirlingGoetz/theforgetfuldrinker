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

const CLOCK = "2026-09-21T12:00:00.000Z";
const SAVE_AT = "2026-09-21T12:00:00.000Z";
const SENTINEL_KEY = "backup_auto_configured";
const REFERENCE_KEY = "backup_folder_reference";
const TIMESTAMP_KEY = "backup_last_timestamp";

const REFERENCE: BackupFolderReference = {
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

type AutoSnapshotMetaRead = { autoConfigured: string | null; folderReferenceText: string | null };

type PlannedDecisions = {
	decideAutoSnapshotEligibility: (read: AutoSnapshotMetaRead) => boolean;
};

type PlannedEnqueuer = {
	onRealSave: () => void;
	enqueueFailureCount: () => number;
};

type PlannedAdapterOptions = {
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

type PlannedAdapter = {
	createAutoSnapshotEnqueuer: (options: PlannedAdapterOptions) => PlannedEnqueuer;
};

const DECISIONS_PATH = "./auto-backup-decisions.ts";
const ADAPTER_PATH = "./auto-snapshot.ts";

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the glue modules.
 */
async function plannedModules(): Promise<{ decisions: PlannedDecisions; adapter: PlannedAdapter }> {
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

function metaDouble(seed: Record<string, string> = {}, sequence: string[] | null = null) {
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

function gate(): DeferredGate {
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

const starter = flavorOptions.starters[0]!;

function autoHarness(): AutoHarness {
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

	test("7.2-UNIT-002 G01-6 [P0] consumption shape: zero fresh-factory calls in the wiring — the adapter AND BOTH composition roots — plant-verified fail-closed, and THE singleton is consumed — a request coalesces into an already-running pipeline instead of starting a second one — RED: the glue modules are absent", async () => {
		const { adapter } = await plannedModules();
		const h = autoHarness();
		try {
			// Static half of the census (remediation wave 1, review finding
			// g01-6-wiring-factory-scan-gap): the scan now covers the ADAPTER and
			// BOTH composition roots (log/new.tsx + entry/[id]/edit.tsx — the
			// wiring is all three), and the scan is plant-verified fail-closed
			// below: a planted per-root factory call must fail the scan NAMING
			// the scanned path.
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
			// Plant-verify (fail-closed): a byte-copy of the capture root with a
			// planted per-root factory call must FAIL the same scan with the
			// planted path named in the failure. The plant lives in a temp copy
			// so the real roots stay untouched; the scan predicate is the SAME
			// function the three real scans just rode, so a future scan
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
