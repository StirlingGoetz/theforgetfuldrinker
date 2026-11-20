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

// ---------------------------------------------------------------------------
// The planned flow contract is documented in restore-flow.test.ts (the shared
// planned-contract record); this suite consumes the same planned
// `createRestoreFlow` surface over the REAL store seams, plus the planned
// `runRestoreReplace` transaction for the injected-fault rollback arm.
// ---------------------------------------------------------------------------
//
// F021 (H5) SHARED-HARNESS CONTRACT: this module carries the suite file's
// shared harness (SQLite scenario builder, `plannedFlowOptions`/
// `pickerText` script tables, entry seeds, drain helpers) so the story
// arms can live in focused *.test.ts files. The `.test.helpers.ts`
// dot-joined suffix (a) is OUTSIDE every lane's discovery glob and
// (b) falls under the `.test.`-substring exclusion of the collating
// censuses — TEST-SUPPORT code, never a swept source.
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

export type PlannedValidationDecision = {
	ok: boolean;
	reasonKey?: string;
	snapshot?: {
		exportedAt: string;
		entryCount: number;
		entries: readonly Record<string, unknown>[];
		recordMeta: Readonly<Record<string, string>>;
	};
};

export type PlannedGateDecision = { outcome: "gate" | "invalid" | "canceled"; reasonKey?: string };

export type PlannedRunOutcome = {
	outcome:
		| "committed-verified"
		| "precommit-unchanged"
		| "committed-unverified"
		| "outcome-unknown"
		| "canceled";
	restoredCount?: number;
};

export type PlannedFlowOptions = {
	pickFile: () => Promise<{ canceled: true } | { canceled: false; uri: string }>;
	readFile: (uri: string) => Promise<string>;
	cleanupPickedCopy: (uri: string) => Promise<void>;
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

export type PlannedFlow = {
	pickAndValidate: () => Promise<PlannedGateDecision>;
	confirmRestore: () => Promise<PlannedRunOutcome>;
	restoreFailureCount: () => number;
};

export type PlannedFlowModule = {
	createRestoreFlow: (options: PlannedFlowOptions) => PlannedFlow;
};

export type PlannedReplaceModule = {
	runRestoreReplace: (options: {
		database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
		writeQueue: SnapshotFifoQueue;
		entries: readonly Record<string, unknown>[];
		isCancelled?: () => boolean;
	}) => Promise<"committed" | "cancelled">;
};

export const FLOW_PATH = "./restore-flow.ts";
export const REPLACE_PATH = "../../data/restore-replace.ts";

/** The planned-module guard (the shared 7.5 RED surface — the flow face). */
export async function plannedFlow(): Promise<PlannedFlowModule> {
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
export async function plannedReplace(): Promise<PlannedReplaceModule> {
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

export const CLOCK = "2026-09-22T12:00:00.000Z";
export const RECORD_OWNED_KEY = "milestone_backup_suggestion_dismissed";
export const STORED_REFERENCE_JSON = JSON.stringify({
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
});

export type EntrySeed = {
	id: string;
	type: string;
	verdict?: string;
	logged_at: string;
	activity_at: string;
};

export const PRE_RESTORE: readonly EntrySeed[] = [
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

export function restoredEntry(id: string, loggedAt: string): Record<string, unknown> {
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

export function snapshotTextFor(
	entries: readonly Record<string, unknown>[],
	recordMeta: Readonly<Record<string, string>> = {},
): string {
	return serializeSnapshot(entries, "2026-09-10T09:00:00.000Z", recordMeta);
}

export function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

export type SqliteScenario = {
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
export function buildScenario(): SqliteScenario {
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

export type FlowScript = {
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
export function plannedFlowOptions(s: SqliteScenario, script: FlowScript): PlannedFlowOptions {
	let validateIndex = 0;
	let readIndex = 0;
	return {
		pickFile: async () => ({ canceled: false, uri: s.writeSnapshotFile(pickerText(s)) }),
		readFile: async (uri) => s.readSnapshotFile(uri),
		cleanupPickedCopy: async () => undefined,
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

export function pickerText(s: SqliteScenario): string {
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
export const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

export function validatedSnapshot(
	entries: readonly Record<string, unknown>[],
	overrides: Partial<NonNullable<PlannedValidationDecision["snapshot"]>> = {},
): NonNullable<PlannedValidationDecision["snapshot"]> {
	return {
		exportedAt: "2026-09-10T09:00:00.000Z",
		entryCount: entries.length,
		entries,
		recordMeta: {},
		...overrides,
	};
}
