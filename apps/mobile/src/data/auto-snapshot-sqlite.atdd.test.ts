// Story 7.2 ATDD RED scaffold — 7.2-I01 (I01-1…I01-5): the save→snapshot cycle
// over REAL migrated `node:sqlite` (the 4.8-I01/entry-save-sqlite harness
// lineage). SQL evidence selects stored values and row order — never component
// simulation. The planned 7.2 glue modules (`../services/backup/
// auto-backup-decisions.ts` + `../services/backup/auto-snapshot.ts`) do not
// exist yet, so every arm fails BEHAVIORALLY at the planned-module guard with a
// named missing-export reason — never an import crash, skip, or zero-work
// failure. The eligibility sentinel + folder reference ride the REAL MetaStore;
// the snapshot content is read back from a REAL per-test temp folder through the
// REAL dedicated `backup-read.ts` seam and the REAL 7.1 serializer. The
// byte-frozen `CATALOG_SELECT`, `palate-read.ts` and the RQ-4.1 machinery are
// never consumed here (ST1-3 pins that separately). The same-boot discipline
// holds: ONE store runtime composition and THE writer singleton per scenario;
// the only lane reset is `setSnapshotWriterRuntime(null)` between scenarios.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, test } from "node:test";
import {
	SNAPSHOT_FINAL_FILE_NAME,
	type SnapshotWriteRequest,
} from "../services/backup/atomicity.ts";
import type { FileSystemPort } from "../services/backup/ports.ts";
import {
	createSnapshotWriterCore,
	type SnapshotQueuePorts,
	type SnapshotWriterCore,
} from "../services/backup/queue.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "../services/backup/serializer.ts";
import { setSnapshotWriterRuntime } from "../services/backup/writer-runtime.ts";
import { backupFolderReference } from "../test-fixtures/backup-folder-reference.ts";
import { createBackupSnapshotReader } from "./backup-read.ts";
import { createDraftRuntime } from "./connection.ts";
import { createEntrySaveRuntime, type EntrySaveInput } from "./entry-write.ts";
import { flavorOptions } from "./flavor-options.ts";
import { createMetaStore } from "./meta.ts";
import { MIGRATION_CHAIN } from "./migrations/chain.ts";
import { createWriteQueue } from "./writer.ts";

const CLOCK = "2026-09-21T12:00:00.000Z";
const SENTINEL_KEY = "backup_auto_configured";
const REFERENCE_KEY = "backup_folder_reference";
const TIMESTAMP_KEY = "backup_last_timestamp";
const MILESTONE_KEY = "milestone_backup_suggestion_dismissed";
const DEVICE_LOCAL_KEYS = [
	"backup_folder_reference",
	"backup_last_timestamp",
	"backup_auto_configured",
	"taxonomy_versions",
	"first_open_done",
] as const;

const REFERENCE = backupFolderReference();

const DECISIONS_PATH = "../services/backup/auto-backup-decisions.ts";
const ADAPTER_PATH = "../services/backup/auto-snapshot.ts";

type PlannedEnqueuer = {
	onRealSave: () => void;
	enqueueFailureCount: () => number;
};

type PlannedAdapter = {
	createAutoSnapshotEnqueuer: (options: {
		meta: {
			get(key: string): Promise<string | null>;
			set(key: string, value: string): Promise<void>;
		};
		readEntries: () => Promise<readonly unknown[]>;
		readRecordMeta: () => Promise<Record<string, string>>;
		serialize: (
			entries: readonly unknown[],
			exportedAt: string,
			recordMeta?: Record<string, string>,
		) => string;
		filePort: FileSystemPort;
		clock: () => string;
		writeQueue: {
			enqueue<T>(job: () => Promise<T>): Promise<T>;
		};
	}) => PlannedEnqueuer;
};

/**
 * The planned-module guard: every arm fails HERE with the named missing-export
 * reason until the DEV leaf lands the glue modules.
 */
async function plannedAdapter(): Promise<PlannedAdapter> {
	const missing: string[] = [];
	let adapter: PlannedAdapter | undefined;
	try {
		adapter = (await import(ADAPTER_PATH)) as unknown as PlannedAdapter;
	} catch {
		missing.push(ADAPTER_PATH);
	}
	try {
		// The eligibility decision module is part of the same glue surface.
		await import(DECISIONS_PATH);
	} catch {
		missing.push(DECISIONS_PATH);
	}
	if (adapter === undefined) {
		assert.fail(
			`Story 7.2 RED (missing export): the planned 7.2 glue module(s) ` +
				`${missing.length > 0 ? missing.join(" + ") : "(present but exports absent)"} ` +
				`do not exist yet — the eligibility gate + enqueue adapter (Story 7.2 DEV ` +
				`Task 3) are the RED surface; the real-store save→snapshot cycle cannot be ` +
				`observed until they land.`,
		);
	}
	return adapter;
}

const starter = flavorOptions.starters[0]!;

function captureInput(overrides: { type?: string } = {}): EntrySaveInput {
	return {
		type: overrides.type ?? "scotch",
		origin: "islay",
		distillery: "Ardbeg",
		expression: "Uigeadail",
		flavorTags: [starter.id],
		sliders: { sweetDry: 0, lightFull: 1, smoothPunchy: 0.5 },
		verdict: "Liked",
	};
}

interface SqliteHarness {
	dir: string;
	db: DatabaseSync;
	meta: ReturnType<typeof createMetaStore>;
	readEntries: () => Promise<readonly unknown[]>;
	reads: () => number;
	readsLog: () => number[];
	holdReads: () => void;
	releaseReads: () => void;
	/** Remediation wave 1: gate the snapshot write (the in-flight run window without occupying the FIFO). */
	holdWrites: () => void;
	releaseWrites: () => void;
	/** Remediation wave 1: gate the NEXT save COMMIT over the real DB (pause between INSERT and COMMIT). */
	holdCommit: () => void;
	/** Release the held COMMIT; `fail` throws instead of committing (the save job then ROLLBACKs). */
	releaseCommit: (fail?: boolean) => void;
	failWrites: (value: boolean) => void;
	/** The store's single-writer FIFO (the SAME instance the save transactions ride). */
	writeQueue: ReturnType<typeof createWriteQueue>;
	filePort: FileSystemPort;
	fileExists: (name: string) => Promise<boolean>;
	readSnapshot: () => Promise<string>;
	/**
	 * H1/F008 named boundary signals — event-driven LATCHES at the harness-
	 * observable seams (hook → writer core → run completion → FIFO drain).
	 * `settled()` covers the "await the whole fire-and-forget chain" sites;
	 * hold-gated mid-window sites await the finer per-boundary latch counts
	 * the next assertion depends on. Never wall-clock, never a retry loop.
	 */
	/** Every save hook fired so far has reached the writer core (enqueue count)
	 *  and every accepted request's promise — coalesced callers included — has
	 *  settled (committed file + bookkeeping included), and the store FIFO holds
	 *  no active job. */
	settled: () => Promise<void>;
	/** Resolves when `target` run-time reads have completed and been logged
	 *  (the read boundary LATCH — the count is pinned by each arm's expected
	 *  readsLog, so a waiter registered after the event still resolves). */
	untilReadsLogged: (target: number) => Promise<void>;
	/** Resolves when `target` file-port write attempts have settled — completion
	 *  OR failure (the write boundary LATCH; covers the failWrites arm). */
	untilWriteAttempts: (target: number) => Promise<void>;
	/** Resolves when `target` save INSERT statements have executed on the real
	 *  shared connection (the held-COMMIT window's INSERT boundary LATCH). */
	untilInserts: (target: number) => Promise<void>;
	/** Resolves when the writer core has accepted `target` enqueue calls. */
	untilEnqueueCount: (target: number) => Promise<void>;
	/** Resolves when every accepted writer-core request's promise has settled
	 *  — the run-completion boundary (coalesced callers share the run). */
	untilCoreSettled: () => Promise<void>;
	/** The monotonic count of fired real-save hooks (direct onRealSave calls
	 *  included). */
	hooksFired: () => number;
	/** Internal: the hook tap consumed by `enqueuerOver`. */
	noteHook: () => void;
	/** Resolves when the store FIFO holds no active job (the drain boundary). */
	queueIdle: () => Promise<void>;
	setClock: (iso: string) => void;
	seedEligibility: () => Promise<void>;
	captureRuntime: (onRealSave: () => void) => ReturnType<typeof createEntrySaveRuntime>;
	entryIds: () => Array<string>;
	entryCount: () => number;
	cleanup: () => void;
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

function sqliteHarness(): SqliteHarness {
	const db = openMigratedDb();
	const dir = mkdtempSync(join(tmpdir(), "fd-backup-72-sqlite-"));
	const metaStore = createMetaStore({
		exec: async (sql, params) => {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])) as unknown[],
	});
	// H1/F008 — the observed FIFO: one active-counter wraps the promise chain so
	// `queueIdle()` can await "no active job" as an event, never a poll.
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
	const writeQueue: { enqueue<T>(job: () => Promise<T>): Promise<T> } = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			fifoActive += 1;
			const run = baseQueue.enqueue(job);
			run.then(fifoDecrement, fifoDecrement);
			return run;
		},
	};
	// H1/F008 — the observed writer core: installed as THE process-level runtime
	// so every adapter enqueue (coalesced callers included) is counted and its
	// promise tracked; `untilCoreSettled()` awaits true run completion (the
	// committed result resolves only AFTER the bookkeeping upserts settle).
	const baseCore = createSnapshotWriterCore();
	let enqueueCalls = 0;
	let corePending = 0;
	let hooksFiredCount = 0;
	const enqueueWaiters: Array<{ target: number; resolve: () => void }> = [];
	const coreSettleWaiters: Array<() => void> = [];
	const fireEnqueueWaiters = (): void => {
		enqueueWaiters.splice(0).forEach((w) => {
			if (enqueueCalls >= w.target) w.resolve();
			else enqueueWaiters.push(w);
		});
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
			fireEnqueueWaiters();
			return p;
		},
		enqueueCount: () => baseCore.enqueueCount(),
	};
	setSnapshotWriterRuntime(observedCore);
	// H1/F008 — the INSERT/write-attempt LATCHES (event-driven counters; a
	// waiter registered after the boundary still resolves) + the FIFO idle/core
	// settle LEVEL signals. All drained from the tested path itself, never a
	// timer, never a retry loop.
	const insertWaiters: Array<{ target: number; resolve: () => void }> = [];
	const readWaiters: Array<{ target: number; resolve: () => void }> = [];
	const writeAttemptWaiters: Array<{ target: number; resolve: () => void }> = [];
	let insertEvents = 0;
	let loggedReads = 0;
	let writeAttemptEvents = 0;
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
	let commitGate: { promise: Promise<void>; release: () => void; fail: boolean } | null = null;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				if (/^COMMIT$/i.test(sql)) {
					// Capture the gate locally: releaseCommit() nulls the field
					// before releasing, and the resumed continuation must still
					// see this gate's fail flag.
					const held = commitGate;
					if (held) {
						await held.promise;
						if (held.fail) {
							throw new Error("7.2 harness: COMMIT failure (injected, the job ROLLBACKs)");
						}
					}
				}
				db.exec(sql);
				return undefined;
			}
			db.prepare(sql).run(...(params as never[]));
			// H1/F008: the INSERT boundary LATCH — the held-COMMIT window's
			// "INSERT executed mid-transaction" stage signal.
			if (/^\s*INSERT\b/i.test(sql)) {
				insertEvents += 1;
				fireTargetWaiters(insertWaiters, () => insertEvents);
			}
			return undefined;
		},
	};
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: () => 1,
		clearTimer: () => undefined,
	});
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
	const realReader = createBackupSnapshotReader({ queryRows });

	let reads = 0;
	const readsLog: number[] = [];
	let readGate: Promise<void> | null = null;
	let releaseReads: (() => void) | null = null;
	let failWrites = false;
	let clockIso = "2026-09-21T12:00:00.000Z";
	let uuidSeq = 0;

	const readEntries = async (): Promise<readonly unknown[]> => {
		reads += 1;
		// Scaffold-mechanics correction (recorded, never silent): the run reads
		// its rows and logs the count AT ITS READ INVOCATION (its run time) —
		// the planned [1] / [1, 3] values are only meaningful then; gating
		// BEFORE the read made the held run log nothing and the released run
		// log the release-time state, contradicting the planned arm values.
		const rows = await realReader.readEntries();
		readsLog.push(rows.length);
		// H1/F008: the read boundary — a LATCH (completed-reads counter), so a
		// waiter registered after the event still resolves; never wall-clock.
		loggedReads += 1;
		fireTargetWaiters(readWaiters, () => loggedReads);
		if (readGate) await readGate;
		return rows;
	};

	let writeGate: Promise<void> | null = null;
	let releaseWrites: (() => void) | null = null;
	const filePort: FileSystemPort = {
		async write(name, content) {
			try {
				if (failWrites) throw new Error("7.2 harness: destination write failure");
				if (writeGate) await writeGate;
				await writeFile(join(dir, name), content, "utf8");
			} finally {
				// H1/F008: the write-attempt boundary LATCH — completion OR
				// failure (the failWrites arm's deterministic settling stage).
				writeAttemptEvents += 1;
				fireTargetWaiters(writeAttemptWaiters, () => writeAttemptEvents);
			}
		},
		async read(name) {
			return await readFile(join(dir, name), "utf8");
		},
		async delete(name) {
			await rmSync(join(dir, name), { force: true });
			return;
		},
		async exists(name) {
			return readdir(dir).then((names) => names.includes(name));
		},
		async rename(fromName, toName) {
			await rename(join(dir, fromName), join(dir, toName));
		},
	};

	return {
		dir,
		db,
		meta: metaStore,
		readEntries,
		reads: () => reads,
		readsLog: () => [...readsLog],
		holdReads: () => {
			let release!: () => void;
			const promise = new Promise<void>((resolve) => {
				release = resolve;
			});
			readGate = promise;
			releaseReads = release;
		},
		releaseReads: () => {
			releaseReads?.();
			readGate = null;
			releaseReads = null;
		},
		holdWrites: () => {
			let release!: () => void;
			const promise = new Promise<void>((resolve) => {
				release = resolve;
			});
			writeGate = promise;
			releaseWrites = release;
		},
		releaseWrites: () => {
			releaseWrites?.();
			writeGate = null;
			releaseWrites = null;
		},
		holdCommit: () => {
			let release!: () => void;
			const promise = new Promise<void>((resolve) => {
				release = resolve;
			});
			commitGate = { promise, release, fail: false };
		},
		releaseCommit: (fail = false) => {
			const held = commitGate;
			commitGate = null;
			if (held) {
				held.fail = fail;
				held.release();
			}
		},
		failWrites: (value: boolean) => {
			failWrites = value;
		},
		writeQueue,
		filePort,
		fileExists: async (name: string) => (await readdir(dir)).includes(name),
		readSnapshot: async () => await readFile(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8"),
		settled: async () => {
			// H1/F008: the wall-clock settle is REPLACED by the tested path's own
			// completion events — every fired hook has reached the writer core
			// (enqueue count), every accepted request's promise has settled (the
			// committed result resolves only after the bookkeeping upserts do),
			// and the store FIFO drains. Event-driven, never a timer.
			const target = hooksFiredCount;
			if (enqueueCalls < target) {
				await new Promise<void>((resolve) => {
					enqueueWaiters.push({ target, resolve });
				});
			}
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
		},
		untilReadsLogged: (target: number) =>
			loggedReads >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						readWaiters.push({ target, resolve });
					}),
		untilWriteAttempts: (target: number) =>
			writeAttemptEvents >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						writeAttemptWaiters.push({ target, resolve });
					}),
		untilInserts: (target: number) =>
			insertEvents >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						insertWaiters.push({ target, resolve });
					}),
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
		hooksFired: () => hooksFiredCount,
		queueIdle: () =>
			fifoActive === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						fifoIdleWaiters.push(resolve);
					}),
		noteHook: () => {
			hooksFiredCount += 1;
		},
		setClock: (iso: string) => {
			clockIso = iso;
		},
		seedEligibility: async () => {
			await metaStore.set(SENTINEL_KEY, "1");
			await metaStore.set(REFERENCE_KEY, JSON.stringify(REFERENCE));
		},
		captureRuntime: (onRealSave: () => void) =>
			createEntrySaveRuntime({
				database,
				writeQueue,
				draft,
				uuid: () => `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`,
				now: () => new Date(clockIso),
				onRealSave,
			} as Parameters<typeof createEntrySaveRuntime>[0]),
		entryIds: () =>
			(db.prepare('SELECT "id" FROM "entries"').all() as Array<{ id: string }>).map(
				(row) => row.id,
			),
		entryCount: () => (db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n,
		cleanup: () => {
			db.close();
			rmSync(dir, { recursive: true, force: true });
		},
	};
}

function enqueuerOver(h: SqliteHarness, adapter: PlannedAdapter): PlannedEnqueuer {
	const enqueuer = adapter.createAutoSnapshotEnqueuer({
		meta: h.meta,
		readEntries: h.readEntries,
		readRecordMeta: () => readRecordOwnedSnapshotMeta(h.meta),
		serialize: serializeSnapshot,
		filePort: h.filePort,
		clock: () => CLOCK,
		// Remediation wave 1: THE store FIFO the save transactions ride — the
		// adapter's run-time read and bookkeeping upserts serialize against
		// them on the real shared connection (the I01-6 proving arm).
		writeQueue: h.writeQueue,
	});
	// H1/F008: the hook tap — every real-save hook (and every direct
	// onRealSave call) is counted synchronously so `settled()` can await
	// "every fired hook has reached the writer core".
	return {
		onRealSave: () => {
			h.noteHook();
			enqueuer.onRealSave();
		},
		enqueueFailureCount: () => enqueuer.enqueueFailureCount(),
	};
}

describe("Story 7.2 automatic snapshot over real migrated SQLite (7.2-I01)", () => {
	beforeEach(() => {
		// The ONLY sanctioned lane reset (the same-boot arm's seam swap).
		setSnapshotWriterRuntime(null);
	});

	test("Journal observations reach automatic backup and oversize refusal retains the last file and timestamp", async (t) => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		t.after(() => h.cleanup());
		await h.seedEligibility();
		const capture = h.captureRuntime(enqueuerOver(h, adapter).onRealSave);
		const journal = {
			nose_flavor_tags: ["flavor-vanilla"],
			finish_flavor_tags: ["Wild basil"],
			finish_afterfeel: ["oily" as const],
			finish_persistence: "long" as const,
		};
		await capture.saveEntry({ ...captureInput(), journal });
		await h.settled();
		const previous = await h.readSnapshot();
		const first = JSON.parse(previous).entries[0];
		for (const [column, value] of Object.entries(journal)) assert.deepEqual(first[column], value);
		const stamp = await h.meta.get(TIMESTAMP_KEY);
		assert.ok(stamp);
		h.db.prepare("UPDATE entries SET notes = ?").run("a".repeat(33_554_432));
		h.setClock("2026-12-20T00:00:00.000Z");
		await capture.saveEntry(captureInput());
		await h.settled();
		assert.equal(h.entryCount(), 2);
		assert.equal(h.reads(), 2);
		assert.equal(await h.readSnapshot(), previous);
		assert.equal(await h.meta.get(TIMESTAMP_KEY), stamp);
	});

	test("7.2-I01 I01-1 [P0] commit → enqueue → run-time read-back over real rows: the snapshot content equals the real store truth (eligibility via the real MetaStore sentinel + reference) — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(captureInput({ type: "scotch" }));
			await h.settled();
			assert.equal(
				await h.fileExists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"Story 7.2 RED: expected the automatic snapshot to be written after the real save, received no file",
			);
			const payload = JSON.parse(await h.readSnapshot()) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(payload.entryCount, h.entryCount(), "entryCount equals the real row count");
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				h.entryIds(),
				"the snapshot entries are the real stored rows",
			);
			assert.equal(
				(await h.meta.get(TIMESTAMP_KEY)) !== null,
				true,
				"the committed write refreshed backup_last_timestamp",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-2 [P0] the FR-34 milestone-dismissed flag travels through the automated path over real rows; a stray value is absence, never fabricated — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await h.meta.set(MILESTONE_KEY, "1");
			await capture.saveEntry(captureInput());
			await h.settled();
			let payload = JSON.parse(await h.readSnapshot()) as {
				meta: Record<string, string>;
			};
			assert.deepEqual(
				payload.meta,
				{ [MILESTONE_KEY]: "1" },
				"the record-owned FR-34 flag travels; record-owned meta ONLY",
			);
			// A stray value is absence — the next snapshot never invents the flag.
			await h.meta.set(MILESTONE_KEY, "2");
			await capture.saveEntry(captureInput({ type: "rum" }));
			await h.settled();
			payload = JSON.parse(await h.readSnapshot()) as { meta: Record<string, string> };
			assert.deepEqual(
				payload.meta,
				{},
				"Story 7.2 RED: a stray sentinel value must be absence in the snapshot meta",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-3 [P0] zero device-local leakage + the seeded real draft singleton excluded — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			await h.meta.set(MILESTONE_KEY, "1");
			for (const key of DEVICE_LOCAL_KEYS) {
				// Scaffold-mechanics correction (recorded, never silent): the
				// folder-reference row is the ELIGIBILITY input the automated
				// path reads at the event — probing it with the leak value "1"
				// would make this arm contradict G01-4's malformed-reference
				// rule (zero enqueue). The key's device-local EXCLUSION is
				// still asserted below: the payload loop covers all five keys.
				if (key === REFERENCE_KEY) continue;
				await h.meta.set(key, key === TIMESTAMP_KEY ? CLOCK : "1");
			}
			// A real in-flight draft singleton row exists before the save.
			h.db
				.prepare('INSERT INTO "draft" ("id", "draft_entry", "updated_at") VALUES (1, ?, ?)')
				.run('{"type":"bourbon","distillery":"Buffalo Trace"}', CLOCK);
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			await capture.saveEntry(captureInput());
			await h.settled();
			const payload = JSON.parse(await h.readSnapshot()) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
				meta: Record<string, string>;
			};
			for (const key of DEVICE_LOCAL_KEYS) {
				assert.equal(
					key in payload.meta,
					false,
					`Story 7.2 RED: device-local key "${key}" must never travel in the snapshot`,
				);
			}
			assert.deepEqual(Object.keys(payload.meta), [MILESTONE_KEY], "record-owned meta only");
			assert.equal(
				payload.entryCount,
				h.entryCount(),
				"the transient draft row is never serialized (entry count excludes it)",
			);
			assert.equal(
				payload.entries.some((entry) => JSON.stringify(entry).includes("Buffalo Trace")),
				false,
				"no draft content anywhere in the snapshot",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-4 [P0] rapid saves over real rows coalesce to the LATEST state in the final snapshot; a failed write retries at the next save with the catalog byte-intact — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			// Scaffold-mechanics correction (remediation wave 1, recorded, never
			// silent): the in-flight window is now held at the FILE-PORT WRITE,
			// not the read seam — the queued run's read dispatches through the
			// store's FIFO (the wave-1 serialization), so a held read would
			// block the later saves' transactions on the same real connection
			// and the arm would deadlock. The write hold creates the identical
			// "run 1 in flight" coalescing window without occupying the FIFO.
			// Every asserted value is unchanged.
			h.holdWrites();
			await capture.saveEntry(captureInput({ type: "scotch" }));
			// The held run's read boundary: the first pipeline has read its rows
			// and is parked at the write gate (the mid-flight stage) — the first
			// logged read, pinned by the readsLog expectation below.
			await h.untilReadsLogged(1);
			await capture.saveEntry(captureInput({ type: "rum" }));
			await h.untilEnqueueCount(h.hooksFired());
			await capture.saveEntry(captureInput({ type: "rye" }));
			await h.untilEnqueueCount(h.hooksFired());
			assert.deepEqual(
				h.readsLog(),
				[1],
				"one running pipeline; the later saves coalesced behind it",
			);
			h.releaseWrites();
			// Release side: the follow-up run's read boundary (the 2nd logged
			// read) first …
			await h.untilReadsLogged(2);
			// … then the WHOLE chain settles (both runs committed + drained).
			await h.untilCoreSettled();
			await h.queueIdle();
			assert.deepEqual(h.readsLog(), [1, 3], "exactly one queued follow-up re-read at run time");
			const payload = JSON.parse(await h.readSnapshot()) as { entryCount: number };
			assert.equal(
				payload.entryCount,
				3,
				"Story 7.2 RED: the final snapshot must hold the LATEST real state",
			);
			// Failed destination → the next save re-enters via R1 and commits; the
			// catalog stays byte-intact throughout.
			h.failWrites(true);
			await capture.saveEntry(captureInput({ type: "gin" }));
			// The failed-write chain: the 3rd logged read, then the 3rd write
			// attempt settles by REJECTION (failWrites), then the FIFO drain —
			// the absence assertions below hold with the chain fully failed.
			await h.untilReadsLogged(3);
			await h.untilWriteAttempts(3);
			await h.queueIdle();
			assert.equal(
				await h.fileExists(SNAPSHOT_FINAL_FILE_NAME),
				true,
				"the previous snapshot survives a failed write",
			);
			assert.equal(
				(await h.meta.get(TIMESTAMP_KEY)) === CLOCK,
				true,
				"the timestamp was NOT refreshed by the failed write",
			);
			const countAfterFailure = h.entryCount();
			h.failWrites(false);
			await capture.saveEntry(captureInput({ type: "vodka" }));
			await h.untilReadsLogged(4);
			await h.untilCoreSettled();
			await h.queueIdle();
			assert.equal(h.entryCount(), countAfterFailure + 1, "the catalog kept growing locally");
			const final = JSON.parse(await h.readSnapshot()) as { entryCount: number };
			assert.equal(
				final.entryCount,
				h.entryCount(),
				"Story 7.2 RED: the retry-at-next-save committed a full snapshot of the current catalog",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-5 [P0] full-not-delta: the locked 7.1 envelope with entryCount = the real row count, exact key order, and entries in the authoritative order (never CATALOG_SELECT) — RED: the glue modules are absent", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);
			h.setClock("2026-09-01T08:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "scotch" }));
			h.setClock("2026-09-15T09:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "rum" }));
			h.setClock("2026-09-08T10:00:00.000Z");
			await capture.saveEntry(captureInput({ type: "rye" }));
			await h.settled();
			const text = await h.readSnapshot();
			const payload = JSON.parse(text) as Record<string, unknown>;
			assert.deepEqual(
				Object.keys(payload),
				["format", "version", "exportedAt", "entryCount", "entries", "meta"],
				"Story 7.2 RED: the locked envelope with fixed key order",
			);
			assert.equal(payload.format, "forgetfuldrinker-backup-v2");
			assert.equal(payload.version, 2);
			assert.equal(payload.entryCount, 3, "full-not-delta: the real row count");
			const authoritative = h.db
				.prepare(
					'SELECT "id" FROM "entries" ORDER BY "activity_at" DESC, "logged_at" DESC, "id" ASC',
				)
				.all() as Array<{ id: string }>;
			assert.deepEqual(
				(payload.entries as Array<Record<string, unknown>>).map((entry) => entry.id),
				authoritative.map((row) => row.id),
				"entries ride the dedicated seam's authoritative order (rum → rye → scotch by activity_at DESC)",
			);
		} finally {
			h.cleanup();
		}
	});

	test("7.2-I01 I01-6 [P0] REMEDIATION WAVE 1 proving arm over REAL migrated SQLite — same-connection interleave: pause a save between INSERT and COMMIT, fire the snapshot mid-window, force the COMMIT to fail (ROLLBACK), and the committed snapshot envelope contains NO row from the rolled-back transaction while the timestamp survives — the R2 run-time-truth property (review finding snapshot-read-interleaves-fifo-transaction)", async () => {
		const adapter = await plannedAdapter();
		const h = sqliteHarness();
		try {
			await h.seedEligibility();
			const enqueuer = enqueuerOver(h, adapter);
			const capture = h.captureRuntime(enqueuer.onRealSave);

			// Step 0 — a committed save establishes committed truth (1 real row).
			await capture.saveEntry(captureInput({ type: "scotch" }));
			await h.settled();
			assert.equal(h.entryCount(), 1, "committed truth: one real row");

			// Step 1 — hold the NEXT save's COMMIT: BEGIN→INSERT execute on the
			// real connection (the row exists uncommitted), the transaction is
			// OPEN, the save job is paused mid-window.
			h.holdCommit();
			const failingSave = capture.saveEntry(captureInput({ type: "rum" }));
			// The INSERT boundary: the paused save's INSERT has executed (the
			// 2nd INSERT — step 0's save was the 1st) — the mid-transaction
			// state is real, not assumed by wall time.
			await h.untilInserts(2);
			// Control (the hazard made real): a same-connection SELECT issued
			// INSIDE the open transaction sees the uncommitted row — this is
			// exactly what an unwired snapshot read would have serialized.
			const midWindowCount = (
				h.db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }
			).n;
			assert.equal(
				midWindowCount,
				2,
				"control: the uncommitted row IS visible on the shared connection mid-transaction (real SQLite same-connection semantics)",
			);
			assert.deepEqual(
				h.readsLog(),
				[1],
				"no snapshot read has run since the gate — nothing has read mid-transaction yet",
			);

			// Step 2 — a real-save event arrives MID-WINDOW (the R2 rapid-save
			// shape): the wave-1 FIFO dispatch holds the run's read behind the
			// open transaction instead of reading inside it.
			enqueuer.onRealSave();
			// The mid-window run has REACHED the writer core: its FIFO read job
			// is parked behind the open transaction (proven dispatched-to-queue,
			// never assumed by wall time).
			await h.untilEnqueueCount(h.hooksFired());
			assert.deepEqual(
				h.readsLog(),
				[1],
				"the mid-window run is enqueued but its FIFO read job has NOT dispatched — the read never ran inside the open transaction",
			);

			// Step 3 — force the COMMIT to fail: the save job ROLLBACKs (the
			// uncommitted row ceases to exist), then the FIFO dispatches the
			// waiting read job.
			h.releaseCommit(true);
			await assert.rejects(
				failingSave,
				/COMMIT failure/,
				"the save's own COMMIT failure surfaces to the save caller — the snapshot machinery changed nothing about the save outcome",
			);
			// The post-rollback chain: the parked FIFO read job dispatches (the
			// 2nd logged read — the LATCH resolves even though the read may have
			// already completed inside the drain), the run settles (core), then
			// the FIFO drains.
			await h.untilReadsLogged(2);
			await h.untilCoreSettled();
			await h.queueIdle();
			assert.equal(h.entryCount(), 1, "the ROLLBACK removed the uncommitted row (real)");
			assert.deepEqual(
				h.readsLog(),
				[1, 1],
				"the read log never recorded the mid-window count (2) — the run read COMMITTED state at its execution time",
			);

			// Step 4 — the committed snapshot envelope contains no phantom row.
			const payload = JSON.parse(await h.readSnapshot()) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(
				payload.entryCount,
				1,
				"the committed snapshot serialized the POST-ROLLBACK committed truth",
			);
			assert.equal(
				payload.entries.some((entry) => entry.type === "rum"),
				false,
				"no row from the rolled-back transaction in the committed backup — 7.5 restore would not resurrect it",
			);
			assert.equal(
				(await h.meta.get(TIMESTAMP_KEY)) === CLOCK,
				true,
				"the timestamp bookkeeping survived the save's rollback — the upsert's FIFO dispatch kept it out of the open transaction",
			);
			assert.equal(
				enqueuer.enqueueFailureCount(),
				0,
				"the snapshot run itself succeeded (silent-count discipline intact)",
			);

			// Step 5 — retry-at-next-save stays intact over real rows.
			await capture.saveEntry(captureInput({ type: "rye" }));
			await h.settled();
			const final = JSON.parse(await h.readSnapshot()) as { entryCount: number };
			assert.equal(
				final.entryCount,
				h.entryCount(),
				"the next real save re-entered via R1 and committed a full snapshot of the current catalog",
			);
		} finally {
			h.cleanup();
		}
	});
});
