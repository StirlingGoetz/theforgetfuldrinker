// Story 7.5 ATDD RED scaffold — test-design-story-7-5 §7.5-I01 (I45-1…I45-8):
// restore over REAL migrated `node:sqlite` (the 7.1/7.2/7.3/7.4-I01 harness
// lineage; the change-folder-sqlite buildScenario shape + the 7.2 I01-6
// holdCommit interleave mechanics + the 3.8 real-draft machinery). SQL evidence
// selects stored values and row order — never component simulation.
//
// The planned production modules DO NOT exist yet — every arm fails
// BEHAVIORALLY at the planned-module guard (the 7.2/7.4 scaffold precedent),
// never an import crash, skip, or zero-work failure. Everything AROUND the flow
// is REAL: the migrated store, the REAL store FIFO `writeQueue` instance (never
// a fresh factory), the REAL MetaStore rows, the REAL DraftRuntime machinery,
// the dedicated backup-read seam, the locked serializer, and a REAL per-test
// temp folder as both the picker-file seam and the snapshot-writer file port.
// The byte-frozen `CATALOG_SELECT`, `palate-read.ts` and the RQ-4.1 machinery
// are never consumed here (ST1-3 pins that separately).
//
// The record-owned-meta delete leg rides a REAL `DELETE FROM "meta"` stand-in
// for the ADDITIVE `MetaStore.delete(key)` seam (meta.ts is set/get today — the
// additive-widening convention is Story 7.5 DEV's; the stand-in performs the
// exact direct PK delete the seam will own, outside any transaction).

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { createDraftRuntime, type DraftRuntime } from "../../data/connection.ts";
import { createMetaStore, META_SEED_ROWS, type MetaStore } from "../../data/meta.ts";
import { MIGRATION_CHAIN } from "../../data/migrations/chain.ts";
import { createWriteQueue } from "../../data/writer.ts";
import {
	BACKUP_META_KEY_AUTO_CONFIGURED,
	BACKUP_META_KEY_FOLDER_REFERENCE,
	BACKUP_META_KEY_LAST_TIMESTAMP,
	SNAPSHOT_FINAL_FILE_NAME,
	type SnapshotWritePorts,
	type SnapshotWriteRequest,
} from "./atomicity.ts";
import type { SnapshotFifoQueue } from "./auto-snapshot.ts";
import { createSnapshotWriterCore, type SnapshotWriterCore } from "./queue.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import { setSnapshotWriterRuntime } from "./writer-runtime.ts";

// ---------------------------------------------------------------------------
// The planned flow contract is documented in restore-flow.test.ts (the shared
// planned-contract record); this suite consumes the same planned
// `createRestoreFlow` surface over the REAL store seams, plus the planned
// `runRestoreReplace` transaction for the injected-fault rollback arm.
// ---------------------------------------------------------------------------

type PlannedValidationDecision = {
	ok: boolean;
	reasonKey?: string;
	snapshot?: {
		exportedAt: string;
		entryCount: number;
		entries: readonly Record<string, unknown>[];
		recordMeta: Readonly<Record<string, string>>;
	};
};

type PlannedGateDecision = { outcome: "gate" | "invalid" | "canceled"; reasonKey?: string };

type PlannedRunOutcome = { outcome: "succeeded" | "failed"; restoredCount?: number };

type PlannedFlowOptions = {
	pickFile: () => Promise<{ canceled: true } | { canceled: false; uri: string }>;
	readFile: (uri: string) => Promise<string>;
	validate: (text: string) => PlannedValidationDecision;
	readCurrentCount: () => Promise<number>;
	readEntries: () => Promise<readonly unknown[]>;
	createFilePort: () => SnapshotWritePorts["filePort"];
	writeQueue: SnapshotFifoQueue;
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	meta: {
		get: (key: string) => Promise<string | null>;
		set: (key: string, value: string) => Promise<void>;
		delete: (key: string) => Promise<void>;
	};
	draft: Pick<DraftRuntime, "discardDraft">;
	readFolderConfigured: () => Promise<boolean>;
	clock: () => string;
};

type PlannedFlow = {
	pickAndValidate: () => Promise<PlannedGateDecision>;
	confirmRestore: () => Promise<PlannedRunOutcome>;
	restoreFailureCount: () => number;
};

type PlannedFlowModule = {
	createRestoreFlow: (options: PlannedFlowOptions) => PlannedFlow;
};

type PlannedReplaceModule = {
	runRestoreReplace: (options: {
		database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
		writeQueue: SnapshotFifoQueue;
		entries: readonly Record<string, unknown>[];
		isCancelled?: () => boolean;
	}) => Promise<"committed" | "cancelled">;
};

const FLOW_PATH = "./restore-flow.ts";
const REPLACE_PATH = "../../data/restore-replace.ts";

/** The planned-module guard (the shared 7.5 RED surface — the flow face). */
async function plannedFlow(): Promise<PlannedFlowModule> {
	let flow: PlannedFlowModule | undefined;
	try {
		flow = (await import(FLOW_PATH)) as unknown as PlannedFlowModule;
	} catch {
		flow = undefined;
	}
	if (flow === undefined || typeof flow.createRestoreFlow !== "function") {
		assert.fail(
			`Story 7.5 RED (missing export): the planned restore flow module ` +
				`${FLOW_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the real-store restore arms (Story 7.5 DEV Tasks 3–5) are the RED ` +
				`surface; the rollback/drain/meta/draft/byte-identity properties cannot ` +
				`be proven over real SQLite until it lands.`,
		);
	}
	return flow;
}

/** The planned-module guard (the shared 7.5 RED surface — the replace face). */
async function plannedReplace(): Promise<PlannedReplaceModule> {
	let replace: PlannedReplaceModule | undefined;
	try {
		replace = (await import(REPLACE_PATH)) as unknown as PlannedReplaceModule;
	} catch {
		replace = undefined;
	}
	if (replace === undefined || typeof replace.runRestoreReplace !== "function") {
		assert.fail(
			`Story 7.5 RED (missing export): the planned restore-replace transaction ` +
				`${REPLACE_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the injected mid-transaction rollback probe (Story 7.5 DEV Task 3) is ` +
				`the RED surface; the catalog-intact/draft-preserved property cannot be ` +
				`proven over real SQLite until it lands.`,
		);
	}
	return replace;
}

const CLOCK = "2026-09-22T12:00:00.000Z";
const RECORD_OWNED_KEY = "milestone_backup_suggestion_dismissed";
const STORED_REFERENCE_JSON = JSON.stringify({
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
});

type EntrySeed = {
	id: string;
	type: string;
	verdict?: string;
	logged_at: string;
	activity_at: string;
};

const PRE_RESTORE: readonly EntrySeed[] = [
	{
		id: "pre-1",
		type: "scotch",
		verdict: "Liked",
		logged_at: "2026-09-01T10:00:00.000Z",
		activity_at: "2026-09-01T10:00:00.000Z",
	},
	{
		id: "pre-2",
		type: "rum",
		verdict: "Fine",
		logged_at: "2026-09-02T10:00:00.000Z",
		activity_at: "2026-09-02T10:00:00.000Z",
	},
];

function restoredEntry(id: string, loggedAt: string): Record<string, unknown> {
	return {
		id,
		type: "bourbon",
		distillery: null,
		expression: null,
		name_override: null,
		origin: null,
		flavor_tags: [],
		slider_sweet_dry: null,
		slider_light_full: null,
		slider_smooth_punchy: null,
		verdict: "Loved",
		notes: null,
		price_paid: null,
		logged_at: loggedAt,
		activity_at: loggedAt,
	};
}

function snapshotTextFor(
	entries: readonly Record<string, unknown>[],
	recordMeta: Readonly<Record<string, string>> = {},
): string {
	return serializeSnapshot(entries, "2026-09-10T09:00:00.000Z", recordMeta);
}

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

type SqliteScenario = {
	db: DatabaseSync;
	dir: string;
	metaStore: MetaStore;
	writeQueue: SnapshotFifoQueue;
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	queryRows: (sql: string, params: readonly unknown[]) => Promise<readonly unknown[]>;
	draft: DraftRuntime;
	drainDraft: () => Promise<void>;
	/** H1/F022 — resolves once `target` COMMITs entered an armed gate. */
	untilCommitHold: (target: number) => Promise<void>;
	/** H1/F022 — the observed store FIFO's accepted-enqueue count. */
	queueEnqueueCount: () => number;
	/** H1/F022 — resolves once the observed FIFO accepted `target` calls. */
	untilQueueEnqueues: (target: number) => Promise<void>;
	/** H1/F022 — resolves when every accepted writer-core request's promise
	 *  has settled (the written-files + bookkeeping boundary). */
	untilCoreSettled: () => Promise<void>;
	/** H1/F022 — resolves when the observed store FIFO holds no active job. */
	queueIdle: () => Promise<void>;
	holdCommit: () => void;
	releaseCommit: (fail?: boolean) => void;
	seedEntries: (rows: readonly EntrySeed[]) => Promise<void>;
	countRows: () => number;
	entryIds: () => string[];
	draftRow: () => string | null;
	allMetaRows: () => Promise<Array<{ key: string; value: string }>>;
	storeFingerprint: () => Promise<string>;
	writeSnapshotFile: (text: string) => string;
	readSnapshotFile: (uri: string) => string;
	realWriterPorts: () => SnapshotWritePorts;
	failFilePortWrites: (times: number) => void;
	finalSnapshotBytes: () => string | null;
	cleanup: () => void;
};

/**
 * Builds ONE real-store scenario: the migrated `node:sqlite` connection, the
 * REAL MetaStore driver over it (+ the direct-PK delete stand-in for the
 * ADDITIVE seam), the REAL store FIFO, the commit-gate database wrapper (the
 * 7.2 I01-6 interleave mechanics), the REAL DraftRuntime machinery over the
 * same connection + FIFO, a REAL temp folder as the picker-file/writer-file
 * seam, and the REAL snapshot-writer ports.
 */
function buildScenario(): SqliteScenario {
	const db = openMigratedDb();
	const dir = mkdtempSync(join(tmpdir(), "fd-backup-75-sqlite-"));
	const metaStore = createMetaStore({
		exec: async (sql, params) => {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])) as unknown[],
	});
	// H1/F022 — the observed store FIFO: enqueue-count latch + active counter;
	// wrapped behavior (FIFO serialization, per-job results, tail absorbing
	// rejections) is the wrapped queue's own.
	const baseQueue = createWriteQueue();
	let queueEnqueues = 0;
	let fifoActive = 0;
	const queueEnqueueWaiters: Array<{ target: number; resolve: () => void }> = [];
	const fifoIdleWaiters: Array<() => void> = [];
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
	const fifoDecrement = (): void => {
		fifoActive -= 1;
		if (fifoActive === 0) {
			const ws = fifoIdleWaiters.splice(0);
			for (const w of ws) w();
		}
	};
	const writeQueue = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			queueEnqueues += 1;
			fireTargetWaiters(queueEnqueueWaiters, () => queueEnqueues);
			fifoActive += 1;
			const run = baseQueue.enqueue(job);
			run.then(fifoDecrement, fifoDecrement);
			return run;
		},
	} satisfies SnapshotFifoQueue;
	// H1/F022 — the observed writer core, installed as THE process-level
	// runtime: default-runtime consumers (the drain sentinel, the post-restore
	// final write) are observable as run-settle events; tests that install
	// their own core override it (the lane-reset discipline stays theirs).
	const baseCore = createSnapshotWriterCore();
	let corePending = 0;
	const coreSettleWaiters: Array<() => void> = [];
	const coreDecrement = (): void => {
		corePending -= 1;
		if (corePending === 0) {
			const ws = coreSettleWaiters.splice(0);
			for (const w of ws) w();
		}
	};
	const observedCore: SnapshotWriterCore = {
		enqueue(ports, request) {
			corePending += 1;
			const p = baseCore.enqueue(ports, request);
			p.then(coreDecrement, coreDecrement);
			return p;
		},
		enqueueCount: () => baseCore.enqueueCount(),
	};
	setSnapshotWriterRuntime(observedCore);
	// H1/F022 — the COMMIT-gate ENTRY latch: fired the moment a COMMIT
	// statement is entered while a gate is armed (the held mid-transaction
	// stage the settles used to buy; never a timer).
	let commitHoldsEntered = 0;
	const commitHoldWaiters: Array<{ target: number; resolve: () => void }> = [];
	const fireCommitHoldWaiters = (): void => {
		fireTargetWaiters(commitHoldWaiters, () => commitHoldsEntered);
	};
	let commitGate: { promise: Promise<void>; release: () => void; fail: boolean } | null = null;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				if (/^COMMIT$/i.test(sql)) {
					// Capture the gate locally: releaseCommit() nulls the field before
					// releasing, and the resumed continuation must still see this
					// gate's fail flag.
					const held = commitGate;
					if (held) {
						commitHoldsEntered += 1;
						fireCommitHoldWaiters();
						await held.promise;
						if (held.fail) {
							throw new Error("7.5 harness: COMMIT failure (injected, the job ROLLBACKs)");
						}
					}
				}
				db.exec(sql);
				return undefined;
			}
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
	};
	const queryRows = async (sql: string, params: readonly unknown[]) =>
		db.prepare(sql).all(...(params as never[])) as Array<Record<string, unknown>>;
	// The REAL DraftRuntime machinery over the same connection + FIFO (the 3.8
	// lineage): manual timers, the deliveries serialize through the FIFO.
	let timerFn: (() => void) | null = null;
	const draft = createDraftRuntime({
		database,
		writeQueue,
		setTimer: (fn) => {
			timerFn = fn;
			return 1;
		},
		clearTimer: () => {
			timerFn = null;
		},
	});
	const drainDraft = async (): Promise<void> => {
		timerFn?.();
		await new Promise((resolve) => setImmediate(resolve));
		await new Promise((resolve) => setImmediate(resolve));
	};
	// The picker-file seam + the snapshot-writer file port share the REAL temp
	// folder (distinct names, so the final snapshot bytes are readable).
	const PICKER_FILE_NAME = "restore-source.json";
	const filePort: SnapshotWritePorts["filePort"] = {
		write: async (name, content) => {
			if (filePortFaults > 0) {
				filePortFaults -= 1;
				throw new Error("7.5 harness: the snapshot write failed (injected)");
			}
			writeFileSync(join(dir, name), content, "utf8");
		},
		read: async (name) => readFileSync(join(dir, name), "utf8"),
		delete: async (name) => {
			rmSync(join(dir, name), { force: true });
		},
		exists: async (name) => {
			try {
				readFileSync(join(dir, name));
				return true;
			} catch {
				return false;
			}
		},
		rename: async (fromName, toName) => {
			rmSync(join(dir, toName), { force: true });
			writeFileSync(join(dir, toName), readFileSync(join(dir, fromName), "utf8"), "utf8");
			rmSync(join(dir, fromName), { force: true });
		},
	};
	let filePortFaults = 0;
	const realWriterPorts = (): SnapshotWritePorts => ({
		// The FIFO-dispatched read (the 7.2 wave-1 rule): the writer's DB read
		// rides THE store FIFO, so it never executes inside an open transaction.
		readEntries: async () => {
			const reader = createBackupSnapshotReader({ queryRows });
			return await writeQueue.enqueue(async () => await reader.readEntries());
		},
		serialize: (entries, exportedAt, recordMeta) =>
			serializeSnapshot(entries, exportedAt, recordMeta),
		filePort,
		meta: metaStore,
		clock: () => CLOCK,
		readRecordMeta: async () => await readRecordOwnedSnapshotMeta(metaStore),
	});
	const seedEntries = async (rows: readonly EntrySeed[]): Promise<void> => {
		for (const row of rows) {
			await writeQueue.enqueue(async () => {
				await database.runAsync("BEGIN", []);
				try {
					await database.runAsync(
						'INSERT INTO "entries" ("id", "type", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?)',
						[row.id, row.type, "[]", row.verdict ?? "Liked", row.logged_at, row.activity_at],
					);
					await database.runAsync("COMMIT", []);
				} catch (error) {
					try {
						db.exec("ROLLBACK");
					} catch {
						// best-effort rollback never masks the original error
					}
					throw error;
				}
			});
		}
	};
	const countRows = (): number =>
		(db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n;
	const entryIds = (): string[] =>
		(db.prepare('SELECT "id" FROM "entries"').all() as Array<{ id: string }>).map((row) => row.id);
	const draftRow = (): string | null => {
		const row = db.prepare('SELECT "draft_entry" FROM "draft" WHERE "id" = 1').get() as
			| { draft_entry: string }
			| undefined;
		return row === undefined ? null : row.draft_entry;
	};
	const allMetaRows = async (): Promise<Array<{ key: string; value: string }>> => {
		const rows = (await queryRows(
			'SELECT "key", "value" FROM "meta" ORDER BY "key"',
			[],
		)) as Array<{
			key: unknown;
			value: unknown;
		}>;
		// Projected-field comparison (the 7.3 recorded mechanics: `node:sqlite`
		// rows are null-prototype objects — never deepEqual them raw).
		return rows.map((row) => ({ key: String(row.key), value: String(row.value) }));
	};
	const storeFingerprint = async (): Promise<string> => {
		const entries = (await queryRows('SELECT * FROM "entries" ORDER BY "id"', [])).map((row) => ({
			...row,
		}));
		const meta = await allMetaRows();
		return JSON.stringify({ entries, draft: draftRow(), meta });
	};
	return {
		db,
		dir,
		metaStore,
		writeQueue,
		database,
		queryRows,
		draft,
		drainDraft,
		/** H1/F022 — resolves once `target` COMMITs entered an armed gate. */
		untilCommitHold: (target: number) =>
			commitHoldsEntered >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						commitHoldWaiters.push({ target, resolve });
					}),
		/** H1/F022 — the observed store FIFO's accepted-enqueue count. */
		queueEnqueueCount: () => queueEnqueues,
		/** H1/F022 — resolves once the observed FIFO accepted `target` calls. */
		untilQueueEnqueues: (target: number) =>
			queueEnqueues >= target
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						queueEnqueueWaiters.push({ target, resolve });
					}),
		/** H1/F022 — resolves when every accepted writer-core request's
		 *  promise has settled (the written-files + bookkeeping boundary). */
		untilCoreSettled: () =>
			corePending === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						coreSettleWaiters.push(resolve);
					}),
		/** H1/F022 — resolves when the observed store FIFO holds no active job. */
		queueIdle: () =>
			fifoActive === 0
				? Promise.resolve()
				: new Promise<void>((resolve) => {
						fifoIdleWaiters.push(resolve);
					}),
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
		seedEntries,
		countRows,
		entryIds,
		draftRow,
		allMetaRows,
		storeFingerprint,
		writeSnapshotFile: (text: string) => {
			writeFileSync(join(dir, PICKER_FILE_NAME), text, "utf8");
			return join(dir, PICKER_FILE_NAME);
		},
		readSnapshotFile: (uri: string) => readFileSync(uri, "utf8"),
		realWriterPorts,
		// 7.5 DEV scaffold correction (recorded): the shared real file port's
		// fault counter is now settable so the failed-final-write arm can inject
		// the fault the scaffold header describes (the drain sentinel settles
		// first, then the FINAL write fails — the 7.2 silence family).
		failFilePortWrites: (times: number) => {
			filePortFaults = times;
		},
		// 7.5 DEV scaffold correction (recorded): the scaffolded helper read the
		// last WRITTEN name — the TEMP file — which the atomicity seam's rename
		// has already moved away, so every settled run read as null. The honest
		// read is the locked FINAL snapshot name (the atomicity seam's target —
		// the same bytes the rename committed).
		finalSnapshotBytes: () => {
			try {
				return readFileSync(join(dir, SNAPSHOT_FINAL_FILE_NAME), "utf8");
			} catch {
				return null;
			}
		},
		cleanup: () => {
			db.close();
			rmSync(dir, { recursive: true, force: true });
		},
	};
}

type FlowScript = {
	validate: PlannedValidationDecision[];
	readCounts: Array<number | Error>;
	folderConfigured: boolean;
};

/**
 * The planned flow options over the REAL store seams: the {m} count read and
 * the proof read ride THE FIFO as queued reads (the 7.2 queuedReadEntries
 * pattern — they never observe an uncommitted transaction), the meta port is
 * the REAL MetaStore + the direct-PK delete stand-in, and the draft port is
 * the REAL DraftRuntime's discard face.
 */
function plannedFlowOptions(s: SqliteScenario, script: FlowScript): PlannedFlowOptions {
	let validateIndex = 0;
	let readIndex = 0;
	return {
		pickFile: async () => ({ canceled: false, uri: s.writeSnapshotFile(pickerText(s)) }),
		readFile: async (uri) => s.readSnapshotFile(uri),
		validate: (text) => {
			void text;
			const next = script.validate[validateIndex];
			validateIndex += 1;
			if (next === undefined) throw new Error("7.5 harness: the validate script is exhausted");
			return next;
		},
		readCurrentCount: async () => {
			// The QUEUED read shape (never a direct read): the FIFO serializes it
			// behind any open transaction.
			return await s.writeQueue.enqueue(async () => {
				const next = script.readCounts[readIndex];
				readIndex += 1;
				if (next instanceof Error) throw next;
				if (next === undefined) throw new Error("7.5 harness: the read script is exhausted");
				return next;
			});
		},
		// 7.5 DEV scaffold correction (recorded): the flow's writer-port seams are
		// INJECTED like the Node harness injects them (the flow takes everything
		// injected — no store import; the ST1-2 fence holds). The entry read is
		// the PLAIN dedicated-seam reader — the flow adds the FIFO dispatch per
		// enqueue (the 7.2 wave-1 rule), so the read never executes inside an
		// open transaction; the file port is the REAL temp-folder port the
		// snapshot-writer runs share with the picker-file seam.
		readEntries: async () => {
			const reader = createBackupSnapshotReader({ queryRows: s.queryRows });
			return await reader.readEntries();
		},
		createFilePort: () => s.realWriterPorts().filePort,
		writeQueue: s.writeQueue,
		database: s.database,
		meta: {
			get: async (key) => await s.metaStore.get(key),
			set: async (key, value) => {
				await s.metaStore.set(key, value);
			},
			// The direct-PK delete stand-in for the ADDITIVE MetaStore.delete seam.
			delete: async (key) => {
				s.db.prepare('DELETE FROM "meta" WHERE "key" = ?').run(key);
			},
		},
		draft: { discardDraft: () => s.draft.discardDraft() },
		readFolderConfigured: async () => script.folderConfigured,
		clock: () => CLOCK,
	};
}

function pickerText(s: SqliteScenario): string {
	const uri = join(s.dir, "restore-source.json");
	try {
		return readFileSync(uri, "utf8");
	} catch {
		return "";
	}
}

/**
 * H1/F022 — ONE fixed macrotask boundary (Node drains the entire microtask
 * queue before any setImmediate callback): used ONLY by the T-Q busy/queued
 * NEGATIVE sits where the correct world fires NO observable event, so any
 * regressed concurrent dispatch provably lands before the still-held count
 * assert samples. Never a timer.
 */
const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

describe("Story 7.5 restore over real migrated SQLite (7.5-I01)", () => {
	test("7.5-I01 I45-1 [P0] the full restore over the REAL migrated store: a valid snapshot validates, gates, and replaces as ONE transaction — the post-restore DATABASE count equals the restored rows and replace-NEVER-merge holds — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
				restoredEntry("restored-3", "2026-08-03T10:00:00.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 3,
								entries: restored,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 3],
					folderConfigured: false,
				}),
			);
			const gate = await instance.pickAndValidate();
			assert.equal(gate.outcome, "gate", "a valid file reaches the confirmation gate");
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed restore commits");
			assert.equal(
				run.restoredCount,
				3,
				"the success proof is the post-restore DATABASE count (never a file echo)",
			);
			assert.equal(s.countRows(), 3, "the post-restore count equals the restored rows (real)");
			assert.deepEqual(
				s.entryIds(),
				["restored-1", "restored-2", "restored-3"],
				"replace-NEVER-merge: the pre-restore rows are gone, the restored rows are the whole table",
			);
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-2 [P0] the injected mid-transaction failure ROLLBACKs over real SQLite: the pre-restore catalog INTACT, the draft row PRESERVED, zero meta changes, the store byte-identical (the discard belongs to the CONFIRMED record only) — RED: the planned replace module is absent", async () => {
		const replace = await plannedReplace();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the draft row landed pre-restore");
			const fingerprintBefore = await s.storeFingerprint();
			// The replace fails at COMMIT (the injected gate): BEGIN → DELETE all →
			// INSERTs → DELETE draft → COMMIT(fails) → best-effort ROLLBACK.
			s.holdCommit();
			const entries = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
			const run = replace.runRestoreReplace({
				database: s.database,
				writeQueue: s.writeQueue,
				entries,
			});
			let settled = false;
			run
				.then(() => {
					settled = true;
				})
				.catch(() => {
					settled = true;
				});
			// H1/F022 — the held-replace boundary: the replace's COMMIT entered
			// the armed gate (observed), so 'settled' below is a mid-transaction
			// sample, never a wall-clock guess.
			await s.untilCommitHold(1);
			assert.equal(settled, false, "the replace is held mid-transaction (the COMMIT gate)");
			s.releaseCommit(true);
			await assert.rejects(run, /COMMIT failure/, "the injected failure surfaces to the caller");
			assert.deepEqual(
				s.entryIds(),
				["pre-1", "pre-2"],
				"rollback restores the pre-restore catalog INTACT",
			);
			assert.ok(s.draftRow() !== null, "the draft row is PRESERVED by the rollback");
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"the store is byte-identical after the rollback (entries + draft + meta)",
			);
			assert.deepEqual(META_SEED_ROWS, [], "consumed byte-green: META_SEED_ROWS stays []");
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-3 [P0] the restored entries keep their STORED logged_at/activity_at VERBATIM from the backup file (never re-composed, never re-stamped) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [
				restoredEntry("restored-1", "2020-01-15T08:30:00.000Z"),
				restoredEntry("restored-2", "2021-06-20T23:59:59.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 2,
								entries: restored,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 2],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed restore commits");
			for (const entry of restored) {
				const row = s.db
					.prepare('SELECT "logged_at", "activity_at" FROM "entries" WHERE "id" = ?')
					.get(String(entry.id)) as { logged_at: string; activity_at: string } | undefined;
				assert.ok(row !== undefined, `the restored row ${String(entry.id)} exists`);
				assert.equal(
					row.logged_at,
					entry.logged_at,
					"the stored logged_at is the backup file's value VERBATIM",
				);
				assert.equal(
					row.activity_at,
					entry.activity_at,
					"the stored activity_at is the backup file's value VERBATIM",
				);
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-4 [P0] drain-before-replace over the REAL writer: in-flight + queued snapshot work settles BEFORE the replace starts, and a snapshot dispatched mid-replace reads POST-restore truth through the FIFO (no phantom, the 7.2 C01-6/I01-6 class) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const core = createSnapshotWriterCore();
			setSnapshotWriterRuntime(core);
			try {
				// Part A — the writer is BUSY: an in-flight run held at its file write,
				// then a queued follow-up. The restore's sentinel must settle only
				// after BOTH, and the replace cannot start before that.
				let releaseInFlight!: () => void;
				const inFlightGate = new Promise<void>((resolve) => {
					releaseInFlight = resolve;
				});
				const busyPorts = s.realWriterPorts();
				// H1/F022 — the busy-run boundary: a local write-ENTRY latch fires
				// the moment the in-flight run reaches its gated write (never a
				// wall-clock guess).
				let signalBusyWrite: () => void = () => undefined;
				const busyWriteReached = new Promise<void>((resolve) => {
					signalBusyWrite = resolve;
				});
				const busyPortsFaulted = {
					...busyPorts,
					filePort: {
						...busyPorts.filePort,
						write: async (name: string, content: string) => {
							signalBusyWrite();
							await inFlightGate;
							await busyPorts.filePort.write(name, content);
						},
					},
				};
				const inFlight = core.enqueue(busyPortsFaulted as never, {
					folderReference: null,
				} satisfies SnapshotWriteRequest);
				await busyWriteReached;
				const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s.writeSnapshotFile(snapshotTextFor(restored));
				const instance = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [
							{
								ok: true,
								snapshot: {
									exportedAt: "2026-09-10T09:00:00.000Z",
									entryCount: 1,
									entries: restored,
									recordMeta: {},
								},
							},
						],
						readCounts: [2, 1],
						folderConfigured: false,
					}),
				);
				await instance.pickAndValidate();
				const confirm = instance.confirmRestore();
				// H1/F022 — the busy-writer NEGATIVE: one fixed macrotask boundary
				// settles the confirm cascade; a regressed early replace would
				// provably change the row count inside it. The correct world
				// records no event here by design.
				await drainOne();
				assert.equal(
					s.countRows(),
					2,
					"the replace has NOT started while the writer is busy (drain-before-replace)",
				);
				releaseInFlight();
				const sentinelOutcome = await inFlight;
				assert.equal(sentinelOutcome.status, "committed", "the in-flight run settled");
				const run = await confirm;
				assert.equal(run.outcome, "succeeded", "the replace ran after the drain settled");
				assert.equal(s.countRows(), 1, "the replace committed after the drain (real)");

				// Part B — a snapshot dispatched MID-replace reads POST-restore truth:
				// hold the replace's COMMIT, enqueue a snapshot (its FIFO read queues
				// BEHIND the open transaction), release, and assert the snapshot bytes
				// carry the restored truth — no phantom row.
				s.holdCommit();
				const restored2 = [restoredEntry("restored-2", "2026-08-02T10:00:00.000Z")];
				const midReplace = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [
							{
								ok: true,
								snapshot: {
									exportedAt: "2026-09-10T09:00:00.000Z",
									entryCount: 1,
									entries: restored2,
									recordMeta: {},
								},
							},
						],
						readCounts: [1, 1],
						folderConfigured: false,
					}),
				);
				await midReplace.pickAndValidate();
				const midRun = midReplace.confirmRestore();
				// H1/F022 — the replace reached its armed COMMIT gate (observed;
				// the enqueue below then provably lands mid-window).
				await s.untilCommitHold(1);
				const observer = core.enqueue(s.realWriterPorts() as never, {
					folderReference: null,
				} satisfies SnapshotWriteRequest);
				// H1/F022 — the parked-read NEGATIVE: one fixed macrotask boundary
				// settles the observer's enqueue cascade; the still-held count
				// assert below cannot race a regressed direct read.
				await drainOne();
				assert.equal(
					s.countRows(),
					1,
					"control: the mid-replace observer has not read yet (its FIFO read queues behind the open transaction)",
				);
				s.releaseCommit(false);
				const midOutcome = await midRun;
				assert.equal(midOutcome.outcome, "succeeded", "the mid-window replace commits");
				const observed = await observer;
				assert.equal(
					observed.status,
					"committed",
					"the mid-replace snapshot run settled AFTER the replace",
				);
				const bytes = s.finalSnapshotBytes();
				assert.ok(bytes !== null, "the mid-replace snapshot wrote real bytes");
				const payload = JSON.parse(bytes) as {
					entryCount: number;
					entries: Array<Record<string, unknown>>;
				};
				assert.equal(
					payload.entryCount,
					1,
					"the snapshot serialized the POST-restore committed truth",
				);
				assert.equal(
					payload.entries.some((entry) => entry.id === "restored-2"),
					true,
					"the restored row is in the post-replace snapshot (no phantom pre-restore state)",
				);
			} finally {
				setSnapshotWriterRuntime(null);
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-5 [P0] the FR-34 flag interplay over the REAL MetaStore: a present-flag snapshot UPSERTS it, an absent-flag snapshot DELETES it (the suggestion arm follows the restored truth), device-local keys stay byte-identical, and an injected meta-write failure leaves the success committed — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			// Case (i): the snapshot carries the dismissed flag; the device's stale
			// value is replaced with the snapshot's truth.
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(RECORD_OWNED_KEY, "0");
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			await s.metaStore.set(BACKUP_META_KEY_LAST_TIMESTAMP, "2026-09-20T12:00:00.000Z");
			await s.metaStore.set(BACKUP_META_KEY_AUTO_CONFIGURED, "1");
			const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
			s.writeSnapshotFile(snapshotTextFor(restored, { [RECORD_OWNED_KEY]: "1" }));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored,
								recordMeta: { [RECORD_OWNED_KEY]: "1" },
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed restore commits");
			assert.equal(
				await s.metaStore.get(RECORD_OWNED_KEY),
				"1",
				"the present-flag snapshot UPSERTED the record-owned flag (the suggestion never re-fires after restore)",
			);
			// Case (ii): a fresh scenario — the snapshot has NO flag; the device's
			// present flag is DELETED (an absent flag = the restored record's truth).
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				await s2.metaStore.set(RECORD_OWNED_KEY, "1");
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2, {}));
				const instance2 = flow.createRestoreFlow(
					plannedFlowOptions(s2, {
						validate: [
							{
								ok: true,
								snapshot: {
									exportedAt: "2026-09-10T09:00:00.000Z",
									entryCount: 1,
									entries: restored2,
									recordMeta: {},
								},
							},
						],
						readCounts: [2, 1],
						folderConfigured: false,
					}),
				);
				await instance2.pickAndValidate();
				const run2 = await instance2.confirmRestore();
				assert.equal(run2.outcome, "succeeded", "the confirmed restore commits");
				assert.equal(
					await s2.metaStore.get(RECORD_OWNED_KEY),
					null,
					"the absent-flag snapshot DELETED the record-owned flag (the restored truth un-dismisses the suggestion)",
				);
				assert.equal(
					await s2.metaStore.get(BACKUP_META_KEY_FOLDER_REFERENCE),
					null,
					"the device-local folder reference is never fabricated by restore (untouched means untouched)",
				);
			} finally {
				s2.cleanup();
			}
			// Case (iii): an injected meta-write failure is observed + counted
			// SILENTLY — the restore stays committed (the success panel's statement
			// stays literally true), never an error surface, no new ERR code.
			const s3 = buildScenario();
			try {
				await s3.seedEntries(PRE_RESTORE);
				const restored3 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s3.writeSnapshotFile(snapshotTextFor(restored3, { [RECORD_OWNED_KEY]: "1" }));
				const options = plannedFlowOptions(s3, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored3,
								recordMeta: { [RECORD_OWNED_KEY]: "1" },
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const failingMeta = {
					...options.meta,
					set: async () => {
						throw new Error("7.5 harness: the meta write failed (injected)");
					},
				};
				const instance3 = flow.createRestoreFlow({ ...options, meta: failingMeta });
				await instance3.pickAndValidate();
				const run3 = await instance3.confirmRestore();
				assert.equal(
					run3.outcome,
					"succeeded",
					"a meta-write failure does NOT fail the restore (the record IS restored)",
				);
				assert.equal(
					instance3.restoreFailureCount(),
					1,
					"the meta-write failure is observed + counted silently",
				);
				assert.equal(s3.countRows(), 1, "the committed restore stays committed");
			} finally {
				s3.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-6 [P0] the draft arms over the REAL 3.8/3.9 machinery: pre-replace pending lands-then-clears; a raced delivery behind the commit is HEALED by the restore's post-commit discardDraft; a stale session's scheduleWrite is a zero-row no-op; a fresh mount re-arms; the FAILED arm preserves the row AND the pending tail — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const restored = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];

			// Arm (a) — lands-then-clears: a delivered draft lands pre-replace and
			// the confirmed restore clears it (the in-transaction DELETE + the
			// session-external discard).
			s.writeSnapshotFile(snapshotTextFor(restored));
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the draft landed");
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed restore commits");
			assert.equal(s.draftRow(), null, "the draft singleton is cleared by the confirmed restore");

			// Arm (b) — the raced-delivery heal: a delivery racing BEHIND the replace
			// commit would resurrect the cleared row (the blind upsert); the restore's
			// post-commit discardDraft DELETE lands after it and the row stays cleared.
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2));
				const options = plannedFlowOptions(s2, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored2,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const instance2 = flow.createRestoreFlow(options);
				await instance2.pickAndValidate();
				// Hold the replace's COMMIT, then deliver a draft write MID-WINDOW:
				// its upsert job queues BEHIND the replace job on the FIFO.
				s2.holdCommit();
				const confirm2 = instance2.confirmRestore();
				// H1/F022 — the held-replace boundary: the COMMIT gate entry is
				// observed, so the drafted write below provably queues BEHIND the
				// open transaction (mid-window, never a wall-clock guess).
				await s2.untilCommitHold(1);
				s2.draft.scheduleWrite('{"type":"mead"}');
				await s2.drainDraft();
				s2.releaseCommit(false);
				const run2 = await confirm2;
				assert.equal(run2.outcome, "succeeded", "the replace commits");
				// The raced upsert landed after the commit (it would resurrect); the
				// post-commit discardDraft's idempotent DELETE clears it again.
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					null,
					"the raced delivery is HEALED — the row stays cleared (the blind upsert never resurrects)",
				);

				// Arm (c) — the stale-session no-op: after the restore discard, a
				// co-mounted stale session's scheduleWrite is a ZERO-ROW no-op.
				s2.draft.scheduleWrite('{"type":"retry"}');
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					null,
					"a stale session's post-restore scheduleWrite is a zero-row no-op (the session-external suppression)",
				);

				// Arm (d) — the fresh-mount re-arm: beginDraftSession re-arms and the
				// next persistence is a NEW draft, not a resurrection.
				s2.draft.beginDraftSession();
				s2.draft.scheduleWrite('{"type":"fresh"}');
				await s2.drainDraft();
				assert.equal(
					s2.draftRow(),
					'{"type":"fresh"}',
					"a fresh capture mount re-arms persistence (a NEW draft, never a resurrection)",
				);
			} finally {
				s2.cleanup();
			}

			// Arm (e) — the FAILED arm preserves the row AND the pending tail: the
			// rollback restores the deleted row and the discard never armed.
			const s3 = buildScenario();
			try {
				await s3.seedEntries(PRE_RESTORE);
				const restored3 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s3.writeSnapshotFile(snapshotTextFor(restored3));
				const options = plannedFlowOptions(s3, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored3,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: false,
				});
				const instance3 = flow.createRestoreFlow(options);
				await instance3.pickAndValidate();
				s3.draft.scheduleWrite('{"type":"pending"}');
				await s3.drainDraft();
				assert.ok(s3.draftRow() !== null, "control: the draft row exists pre-replace");
				s3.holdCommit();
				const confirm3 = instance3.confirmRestore();
				// H1/F022 — the held-replace boundary before the failed release.
				await s3.untilCommitHold(1);
				s3.releaseCommit(true);
				const run3 = await confirm3;
				assert.equal(run3.outcome, "failed", "the injected failure fails the restore");
				assert.ok(
					s3.draftRow() !== null,
					"the FAILED arm preserves the draft row (the discard belongs to the CONFIRMED record only)",
				);
				// The pending tail still lands after the failed restore (persistence
				// was never suppressed on the failed path).
				s3.draft.scheduleWrite('{"type":"pending-2"}');
				await s3.drainDraft();
				assert.equal(
					s3.draftRow(),
					'{"type":"pending-2"}',
					"the pending tail lands after the failed restore (the suppression never armed)",
				);
			} finally {
				s3.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-7 [P0] EVERY invalid arm leaves the store BYTE-IDENTICAL over real SQLite, and the {m} queued read never observes an uncommitted save (the gate count is COMMITTED truth) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			const fingerprintBefore = await s.storeFingerprint();
			const invalidArms: Array<[string, PlannedValidationDecision, string]> = [
				[
					"parse-failure",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the parse-failure arm",
				],
				[
					"version-mismatch",
					{ ok: false, reasonKey: "settingsRestoreFailureVersionReason" },
					"the version-mismatch arm",
				],
				[
					"count-mismatch",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the count-mismatch arm",
				],
				[
					"duplicate-ids",
					{ ok: false, reasonKey: "settingsRestoreFailureReason" },
					"the duplicate-ids arm",
				],
			];
			for (const [name, decision, label] of invalidArms) {
				const instance = flow.createRestoreFlow(
					plannedFlowOptions(s, {
						validate: [decision],
						readCounts: [],
						folderConfigured: false,
					}),
				);
				const gate = await instance.pickAndValidate();
				assert.equal(gate.outcome, "invalid", `${label} lands the invalid decision`);
				assert.equal(
					await s.storeFingerprint(),
					fingerprintBefore,
					`${label} leaves the store byte-identical (zero writes — the E7-R01 catastrophic class)`,
				);
				void name;
			}
			// The {m} queued-read isolation: hold a save between INSERT and COMMIT,
			// run the pre-gate read mid-window — it must read the COMMITTED count
			// (2), never the uncommitted row (3). 7.5 DEV scaffold correction
			// (recorded): the scaffolded arm AWAITED the held save job, deadlocking
			// the choreography (the held job's promise never settles before the
			// release). The save job is now observed un-awaited; the pre-gate read
			// (FIFO-queued behind the open transaction) is awaited AFTER the
			// release — it then reads the COMMITTED truth, which the gate
			// composition now asserts directly (currentCount === 2 — the
			// strengthening the arm's own comment describes).
			s.holdCommit();
			const heldSave = s.writeQueue.enqueue(async () => {
				await s.database.runAsync("BEGIN", []);
				try {
					await s.database.runAsync(
						'INSERT INTO "entries" ("id", "type", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?)',
						["uncommitted", "rum", "[]", "Loved", CLOCK, CLOCK],
					);
					await s.database.runAsync("COMMIT", []);
				} catch (error) {
					try {
						s.db.exec("ROLLBACK");
					} catch {
						// best-effort rollback never masks the original error
					}
					throw error;
				}
			});
			// H1/F022 — the held-save boundary: the save's COMMIT entered the
			// armed gate (BEGIN+INSERT executed; the row is uncommitted).
			await s.untilCommitHold(1);
			const midOptions = plannedFlowOptions(s, {
				validate: [
					{
						ok: true,
						snapshot: {
							exportedAt: "2026-09-10T09:00:00.000Z",
							entryCount: 1,
							entries: [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")],
							recordMeta: {},
						},
					},
				],
				readCounts: [],
				folderConfigured: false,
			});
			// 7.5 DEV scaffold correction (recorded, continued): the mid-window
			// {m} read must be the REAL FIFO-queued count read — a scripted value
			// could never observe committed truth, which is the property this arm
			// exists to prove. The override binds the same queued-read shape the
			// composition root binds.
			midOptions.readCurrentCount = async () =>
				await s.writeQueue.enqueue(async () => s.countRows());
			const midInstance = flow.createRestoreFlow(midOptions);
			const enqueuesBefore = s.queueEnqueueCount();
			const midGatePromise = midInstance.pickAndValidate();
			// H1/F022 — the mid-window staged-read boundary: the gate read's
			// FIFO job has been accepted by the observed queue (it pools behind
			// the open transaction), observed — never a wall-clock guess.
			await s.untilQueueEnqueues(enqueuesBefore + 1);
			assert.equal(
				s.countRows(),
				3,
				"control: the uncommitted row IS visible on the shared connection mid-transaction",
			);
			s.releaseCommit(true);
			// H1/F022 — the release-side chains are the awaited promises below
			// (the held save's rejection and the gate read's resolution); the
			// redundant wall-clock settle is removed.
			await heldSave.catch(() => undefined);
			const midGate = await midGatePromise;
			assert.equal(midGate.outcome, "gate", "the valid file still reaches the gate mid-window");
			assert.equal(
				(midGate as { currentCount?: number }).currentCount,
				2,
				"the queued gate read observed only COMMITTED truth (2), never the uncommitted row (3)",
			);
			assert.equal(
				s.countRows(),
				2,
				"the save ROLLBACKed (the queued gate read observed only COMMITTED truth)",
			);
		} finally {
			s.cleanup();
		}
	});

	test("7.5-I01 I45-8 [P0] the post-restore FINAL snapshot content matches the restored truth over the REAL writer, and a failed final write leaves the store + record intact (the 7.2 silence family) — RED: the planned flow module is absent", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
			];
			s.writeSnapshotFile(snapshotTextFor(restored));
			const instance = flow.createRestoreFlow(
				plannedFlowOptions(s, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 2,
								entries: restored,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 2],
					folderConfigured: true,
				}),
			);
			await instance.pickAndValidate();
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed restore commits");
			// H1/F022 — the post-restore final write's boundary: the observed
			// writer core settles (the file rename + bookkeeping committed)
			// and the FIFO drains, before the bytes are read.
			await s.untilCoreSettled();
			await s.queueIdle();
			const bytes = s.finalSnapshotBytes();
			assert.ok(bytes !== null, "the post-restore final snapshot wrote real bytes");
			const payload = JSON.parse(bytes) as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(
				payload.entryCount,
				2,
				"the final snapshot content matches the restored truth (the DB count)",
			);
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				// 7.5 DEV scaffold correction (recorded): the scaffolded expectation
				// listed the restored ids in file order, but the snapshot rides the
				// dedicated read seam's AUTHORITATIVE sequence (activity_at DESC,
				// logged_at DESC, id ASC — restored-2's later timestamp sorts
				// first). The strengthened pin asserts the authoritative order.
				["restored-2", "restored-1"],
				"the final snapshot carries the restored rows in the read seam's authoritative order, never the pre-restore catalog",
			);
			// The failed-final-write arm: the store + record stay intact, the failure
			// is observed + counted silently (the 7.2 silence family, next-save retry).
			const s2 = buildScenario();
			try {
				await s2.seedEntries(PRE_RESTORE);
				await s2.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
				const restored2 = [restoredEntry("restored-1", "2026-08-01T10:00:00.000Z")];
				s2.writeSnapshotFile(snapshotTextFor(restored2));
				const options = plannedFlowOptions(s2, {
					validate: [
						{
							ok: true,
							snapshot: {
								exportedAt: "2026-09-10T09:00:00.000Z",
								entryCount: 1,
								entries: restored2,
								recordMeta: {},
							},
						},
					],
					readCounts: [2, 1],
					folderConfigured: true,
				});
				const instance2 = flow.createRestoreFlow(options);
				// Inject the final-write fault at the REAL writer's file port: the
				// restore's drain sentinel settles first (its own write fails —
				// settle-based quiescence proceeds), then the FINAL write fails (the
				// 7.2 silence family). 7.5 DEV scaffold correction (recorded): the
				// shared file port's fault counter is now settable — TWO faults arm
				// BOTH writer runs (the sentinel's and the final write's).
				s2.failFilePortWrites(2);
				setSnapshotWriterRuntime(createSnapshotWriterCore());
				try {
					await instance2.pickAndValidate();
					const run2 = await instance2.confirmRestore();
					assert.equal(
						run2.outcome,
						"succeeded",
						"the restore commits regardless of the final write",
					);
					assert.equal(
						instance2.restoreFailureCount(),
						1,
						"the failed final write is observed + counted silently",
					);
					// 7.5 DEV scaffold correction (recorded): the pre-restore
					// fingerprint comparison was unsatisfiable as scaffolded — the
					// confirmed restore legitimately REPLACES the catalog, so the
					// store fingerprint changes with the restore itself. The intact
					// property is asserted against the restored truth: the restored
					// rows survive, the device-local keys are untouched, and NO
					// partial bookkeeping landed from the failed writes (the engine
					// refreshes the timestamp ONLY on a committed write — both failed
					// writes left it absent).
					assert.deepEqual(
						s2.entryIds(),
						["restored-1"],
						"the restored record survives the failed final write (never unmade)",
					);
					assert.equal(
						await s2.metaStore.get(BACKUP_META_KEY_LAST_TIMESTAMP),
						null,
						"the failed writes left NO partial bookkeeping (the timestamp is refreshed ONLY on a committed write)",
					);
					assert.equal(
						await s2.metaStore.get(BACKUP_META_KEY_FOLDER_REFERENCE),
						STORED_REFERENCE_JSON,
						"the device-local folder reference is untouched by the failed write",
					);
				} finally {
					setSnapshotWriterRuntime(null);
				}
			} finally {
				s2.cleanup();
			}
		} finally {
			s.cleanup();
		}
	});
});

// ---------------------------------------------------------------------------
// E7 automation expansion (the story-7.5 automate pass): the E7-JOURNEY-001
// restore hop — the COMPOSED journey across the landed seams (validate → gate
// decision → drain → replace → draft discard → meta exact-set → proof →
// final-write). The planned I45 arms prove the pieces piecewise; NO arm
// composed the chain through the REAL validate seam (the real Zod envelope
// decision over the REAL serializer's own bytes) with the REAL FIFO-queued
// count read for BOTH the {m} gate input and the post-commit proof, and a
// CONFIGURED folder so the final write rides the same composed chain. This
// suite owns that composed hop (the epic's P2 journey face; the deep
// per-stage orderings stay pinned by the planned C45/I45 arms — never
// re-pinned here).
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 7.5 remediation wave 1 (migration-data verdict-null): the end-to-end class
// arm. The entry verdict used to admit .nullable() while entries.verdict is a
// NOT NULL column — a gate-authorized file carrying a null verdict then failed
// the replace INSERT wholesale. The validator now owns the strictness: null is
// NOT a valid stored verdict, the file lands the INVALID decision with ZERO
// writes, and gate-authorization is never reached (confirmRestore fails
// closed).
// ---------------------------------------------------------------------------
describe("Story 7.5 remediation wave 1 over real SQLite (7.5-I01 I45-9)", () => {
	test("7.5-I01 I45-9 [P0] a file whose entry carries a NULL verdict is REJECTED at validation — end-to-end over the REAL validator + REAL store: the invalid decision with ZERO writes and gate-authorization never reached (confirmRestore fails closed)", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			const fingerprintBefore = await s.storeFingerprint();
			// The REAL file bytes: the locked serializer's envelope with one entry
			// whose verdict is null (exactly the class that used to pass the gate
			// and then fail the NOT NULL INSERT wholesale).
			const nullVerdictEntry = {
				...restoredEntry("null-verdict-1", "2026-08-01T10:00:00.000Z"),
				verdict: null,
			};
			const uri = s.writeSnapshotFile(
				serializeSnapshot([nullVerdictEntry], "2026-09-10T09:00:00.000Z", {}),
			);
			const options = plannedFlowOptions(s, {
				validate: [],
				readCounts: [],
				folderConfigured: false,
			});
			// The REAL validate-before-touch seam (never a scripted decision).
			options.validate = (text: string) => validateSnapshotFile(text);
			options.pickFile = async () => ({ canceled: false, uri });
			const instance = flow.createRestoreFlow(options);
			const gate = await instance.pickAndValidate();
			assert.equal(
				gate.outcome,
				"invalid",
				"the null-verdict file lands the INVALID decision (never gate-authorized)",
			);
			assert.equal(
				gate.reasonKey,
				"settingsRestoreFailureReason",
				"the generic invalid arm (the null verdict is a malformed stored shape)",
			);
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"ZERO writes — the store is byte-identical after the invalid arm",
			);
			// Gate-authorization was never reached: the confirm path fails closed
			// (no held snapshot → TypeError), and the store stays byte-identical.
			await assert.rejects(
				() => instance.confirmRestore(),
				(error: unknown) => error instanceof TypeError,
				"confirmRestore fails closed — the gate never authorized the null-verdict file",
			);
			assert.equal(
				await s.storeFingerprint(),
				fingerprintBefore,
				"the failed-closed confirm wrote nothing (the pre-restore record is untouched)",
			);
		} finally {
			s.cleanup();
		}
	});
});

describe("E7 automation expansion: the composed E7-JOURNEY-001 restore hop", () => {
	test("E7-JOURNEY-001 restore hop [P2] the composed journey across the REAL seams: the real serializer's snapshot bytes → the real validate decision → the real FIFO-queued {m} read composes the gate ({m}/{n}/{date} against committed truth) → the drain sentinel → the ONE replace transaction → the draft discard → the record-owned meta exact-set → the real queued proof read → the final post-restore snapshot", async () => {
		const flow = await plannedFlow();
		const s = buildScenario();
		try {
			await s.seedEntries(PRE_RESTORE);
			await s.metaStore.set(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			s.draft.scheduleWrite('{"type":"gin"}');
			await s.drainDraft();
			assert.ok(s.draftRow() !== null, "control: the pending draft tail landed pre-restore");
			const exportedAt = "2026-09-10T09:00:00.000Z";
			const restored = [
				restoredEntry("restored-1", "2026-08-01T10:00:00.000Z"),
				restoredEntry("restored-2", "2026-08-02T10:00:00.000Z"),
				restoredEntry("restored-3", "2026-08-03T10:00:00.000Z"),
			];
			// The picked file is the REAL serializer's own bytes over the restored
			// rows + the traveling FR-34 flag (the same envelope 7.1 serializes).
			s.writeSnapshotFile(serializeSnapshot(restored, exportedAt, { [RECORD_OWNED_KEY]: "1" }));
			const options = plannedFlowOptions(s, {
				validate: [],
				readCounts: [],
				folderConfigured: true,
			});
			// The REAL validate seam (the Zod envelope decision — never scripted
			// on the composed hop) and the REAL FIFO-queued count read (the
			// composition root's bound shape; the flow calls the seam TWICE —
			// {m} pre-gate and the proof post-commit, the recorded C45-9 two-call
			// contract — so both reads are committed truth at their call times).
			options.validate = (text: string) => validateSnapshotFile(text);
			options.readCurrentCount = async () => await s.writeQueue.enqueue(async () => s.countRows());
			const instance = flow.createRestoreFlow(options);
			const gate = (await instance.pickAndValidate()) as unknown as {
				outcome: string;
				currentCount?: number;
				fileCount?: number;
				backupDate?: string;
			};
			assert.equal(
				gate.outcome,
				"gate",
				"the real serializer's bytes validate through the real decision to the gate",
			);
			assert.equal(
				gate.currentCount,
				2,
				"{m} is the REAL committed pre-restore count through the REAL queued read",
			);
			assert.equal(gate.fileCount, 3, "{n} is the file count composed from the validated envelope");
			assert.equal(gate.backupDate, exportedAt, "{date} is the snapshot's exportedAt verbatim");
			const run = await instance.confirmRestore();
			assert.equal(run.outcome, "succeeded", "the confirmed composed restore commits");
			const restoredCount = run.restoredCount;
			assert.equal(
				restoredCount,
				s.countRows(),
				"the success proof is the REAL post-restore DATABASE count (a real queued read, never a file echo)",
			);
			assert.equal(restoredCount, 3, "the composed proof equals the restored rows");
			assert.deepEqual(
				s.entryIds(),
				["restored-1", "restored-2", "restored-3"],
				"replace-NEVER-merge holds through the composed chain",
			);
			// The stored timestamps rode VERBATIM through the composed replace.
			const stored = (await s.queryRows(
				'SELECT "id", "logged_at", "activity_at" FROM "entries" ORDER BY "id"',
				[],
			)) as Array<{ id: unknown; logged_at: unknown; activity_at: unknown }>;
			for (const row of stored) {
				const source = restored.find((entry) => entry.id === String(row.id));
				assert.ok(source !== undefined, `the restored row ${String(row.id)} is present`);
				assert.equal(String(row.logged_at), source.logged_at, "logged_at rode verbatim");
				assert.equal(String(row.activity_at), source.activity_at, "activity_at rode verbatim");
			}
			assert.equal(
				s.draftRow(),
				null,
				"the pending draft tail is cleared (in-transaction DELETE + post-commit discard through the composed chain)",
			);
			// The writer's two composed runs (sentinel + final) settle: the exact-
			// set meta truth is the flag traveled, the device-local reference
			// byte-untouched, and the timestamp the ENGINE's committed-write
			// bookkeeping (never a restore-written value).
			// H1/F022 — the runs' settle is the observed core boundary, and the
			// FIFO drains, before the meta truth is read.
			await s.untilCoreSettled();
			await s.queueIdle();
			assert.deepEqual(
				await s.allMetaRows(),
				[
					{ key: BACKUP_META_KEY_FOLDER_REFERENCE, value: STORED_REFERENCE_JSON },
					{ key: BACKUP_META_KEY_LAST_TIMESTAMP, value: CLOCK },
					{ key: RECORD_OWNED_KEY, value: "1" },
				],
				"the meta state is exactly the composed truth (flag traveled, reference untouched, engine-owned timestamp)",
			);
			// The FINAL snapshot is the post-restore truth through the REAL writer.
			const bytes = s.finalSnapshotBytes();
			assert.ok(bytes !== null, "the composed chain wrote the final post-restore snapshot");
			const payload = JSON.parse(bytes) as {
				format: string;
				version: number;
				entryCount: number;
				entries: Array<{ id: string }>;
				meta: Record<string, string>;
			};
			assert.equal(
				payload.format,
				"forgetfuldrinker-backup",
				"the final snapshot is the locked envelope",
			);
			assert.equal(payload.version, 1, "the final snapshot is version 1");
			assert.equal(payload.entryCount, 3, "the final snapshot carries the post-restore count");
			assert.deepEqual(
				payload.entries.map((entry) => entry.id),
				["restored-3", "restored-2", "restored-1"],
				"the final snapshot carries the restored rows in the read seam's authoritative order (activity_at DESC)",
			);
			assert.equal(
				payload.meta[RECORD_OWNED_KEY],
				"1",
				"the traveling FR-34 flag rides the final snapshot's record-owned meta",
			);
			assert.equal(
				instance.restoreFailureCount(),
				0,
				"the composed happy journey is silently clean",
			);
		} finally {
			setSnapshotWriterRuntime(null);
			s.cleanup();
		}
	});
});
