// Story 7.4 ATDD RED scaffold — test-design-story-7-4 §7.4-I01 (I41-1…I41-2):
// the manual export over REAL migrated `node:sqlite` (the 7.1/7.2/7.3-I01
// harness lineage; the change-folder-sqlite buildScenario shape + the 7.2
// I01-6 holdCommit interleave mechanics). SQL evidence selects stored values
// and row order — never component simulation.
//
// The planned manual-export adapter DOES NOT exist yet — every arm fails
// BEHAVIORALLY at the planned-module guard (the 7.2 scaffold precedent), never
// an import crash, skip, or zero-work failure. Everything AROUND the adapter is
// REAL: the migrated store, the REAL store FIFO `writeQueue` instance (never a
// fresh factory), the REAL MetaStore rows, the dedicated backup-read seam, the
// locked serializer, and a REAL per-test temp folder as the cache temp seam.
// The byte-frozen `CATALOG_SELECT`, `palate-read.ts` and the RQ-4.1 machinery
// are never consumed here (ST1-3 pins that separately).

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, test } from "node:test";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { createMetaStore, META_SEED_ROWS, type MetaStore } from "../../data/meta.ts";
import { MIGRATION_CHAIN } from "../../data/migrations/chain.ts";
import { createWriteQueue } from "../../data/writer.ts";
import { BACKUP_META_KEY_FOLDER_REFERENCE, BACKUP_META_KEY_LAST_TIMESTAMP } from "./atomicity.ts";
import type { SnapshotFifoQueue } from "./auto-snapshot.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";

// ---------------------------------------------------------------------------
// The planned adapter contract is documented in manual-export.test.ts (the
// shared planned-contract record); this suite consumes the same planned
// `createManualExporter` surface over the REAL store seams.
// ---------------------------------------------------------------------------

type PlannedShareAction = "sharedAction" | "dismissedAction";

type PlannedExporterOptions = {
	readEntries: () => Promise<readonly unknown[]>;
	readRecordMeta: () => Promise<Record<string, string>>;
	serialize: (
		entries: readonly unknown[],
		exportedAt: string,
		recordMeta?: Record<string, string>,
	) => string;
	writeQueue: SnapshotFifoQueue;
	clock: () => string;
	cacheTemp: {
		write: (name: string, content: string) => Promise<string>;
		delete: (name: string) => Promise<void>;
	};
	share: (fileUri: string, options: { mimeType: string }) => Promise<PlannedShareAction>;
};

type PlannedExporter = {
	exportNow: () => Promise<"show-transient" | "stay-calm">;
	exportFailureCount: () => number;
};

type PlannedAdapter = {
	createManualExporter: (options: PlannedExporterOptions) => PlannedExporter;
};

const ADAPTER_PATH = "./manual-export.ts";

/** The planned-module guard (the shared 7.4 RED surface). */
async function plannedAdapter(): Promise<PlannedAdapter> {
	let adapter: PlannedAdapter | undefined;
	try {
		adapter = (await import(ADAPTER_PATH)) as unknown as PlannedAdapter;
	} catch {
		adapter = undefined;
	}
	if (adapter === undefined || typeof adapter.createManualExporter !== "function") {
		assert.fail(
			`Story 7.4 RED (missing export): the planned manual-export adapter ` +
				`${ADAPTER_PATH} does not exist yet (or its planned exports are absent) — ` +
				`the real-store FIFO-serialization arm (Story 7.4 DEV Task 5) is the RED ` +
				`surface; the phantom-row property cannot be re-proven for the export ` +
				`artifact class until it lands.`,
		);
	}
	return adapter;
}

const CLOCK = "2026-09-22T12:00:00.000Z";
const STORED_REFERENCE_JSON = JSON.stringify({
	platform: "android-saf",
	uri: "content://com.android.externalstorage.documents/tree/primary%3ABackups",
	displayName: "Backups",
});

function openMigratedDb(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	for (const step of MIGRATION_CHAIN) db.exec(step.sql);
	return db;
}

type SqliteScenario = {
	db: DatabaseSync;
	dir: string;
	metaStore: MetaStore;
	database: { runAsync: (sql: string, params: readonly unknown[]) => Promise<unknown> };
	writeQueue: SnapshotFifoQueue;
	metaGet: (key: string) => Promise<string | null>;
	metaSet: (key: string, value: string) => Promise<void>;
	queryRows: (sql: string, params: readonly unknown[]) => Promise<Array<Record<string, unknown>>>;
	readEntries: () => Promise<readonly unknown[]>;
	readsLog: () => number[];
	/** H1/F017 — the observed store FIFO's accepted-enqueue count (the
	 *  parked mid-window read's dispatch-to-queue stage counter). */
	queueEnqueueCount: () => number;
	holdCommit: () => void;
	releaseCommit: (fail?: boolean) => void;
	cacheTemp: {
		write: (name: string, content: string) => Promise<string>;
		delete: (name: string) => Promise<void>;
	};
	readTemp: () => string | null;
	handoffText: () => string | null;
	captureHandoff: (fileUri: string) => void;
	shareCalls: () => Array<{ fileUri: string; options: Record<string, unknown> }>;
	cleanup: () => void;
};

/**
 * Builds ONE real-store scenario: the migrated `node:sqlite` connection, the
 * REAL MetaStore driver over it, the REAL store FIFO, the commit-gate database
 * wrapper (the 7.2 I01-6 interleave mechanics), a REAL temp folder as the cache
 * temp seam, and a recording sheet double.
 */
function buildScenario(): SqliteScenario {
	const db = openMigratedDb();
	const dir = mkdtempSync(join(tmpdir(), "fd-backup-74-sqlite-"));
	const metaStore = createMetaStore({
		exec: async (sql, params) => {
			db.prepare(sql).run(...(params as never[]));
			return undefined;
		},
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])) as unknown[],
	});
	// H1/F017 — the observed store FIFO: every enqueue is counted (the
	// parked-read stage counter); behavior (FIFO serialization, per-job
	// results, tail absorbing rejections) is the wrapped queue's own.
	const baseQueue = createWriteQueue();
	let queueEnqueues = 0;
	const writeQueue = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			queueEnqueues += 1;
			return baseQueue.enqueue(job);
		},
	} satisfies SnapshotFifoQueue;
	let commitGate: { promise: Promise<void>; release: () => void; fail: boolean } | null = null;
	const database = {
		async runAsync(sql: string, params: readonly unknown[]) {
			if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
				if (/^COMMIT$/i.test(sql)) {
					// Capture the gate locally: releaseCommit() nulls the field before
					// releasing, and the resumed continuation must still see this
					// gate's fail flag (the 7.2 recorded mechanics).
					const held = commitGate;
					if (held) {
						await held.promise;
						if (held.fail) {
							throw new Error("7.4 harness: COMMIT failure (injected, the job ROLLBACKs)");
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
	const realReader = createBackupSnapshotReader({ queryRows });
	const readsLog: number[] = [];
	const readEntries = async (): Promise<readonly unknown[]> => {
		const rows = await realReader.readEntries();
		readsLog.push(rows.length);
		return rows;
	};
	const tempName = "forgetfuldrinker-backup.json";
	const cacheTemp = {
		async write(name: string, content: string): Promise<string> {
			writeFileSync(join(dir, name), content, "utf8");
			return join(dir, name);
		},
		async delete(name: string): Promise<void> {
			rmSync(join(dir, name), { force: true });
		},
	};
	const shareLog: Array<{ fileUri: string; options: Record<string, unknown> }> = [];
	// SCAFFOLD CORRECTION (recorded, 7.4 DEV): the exported bytes are captured AT
	// THE SHEET HANDOFF (the moment the OS receives the file URI) because the
	// adapter's best-effort cleanup deletes the temp before exportNow() settles —
	// reading the temp after `await exportRun` would find it gone. The captured
	// bytes are the EXACT bytes the OS sheet received (a stronger form of the
	// same assertion, never a weaker one).
	let handoffText: string | null = null;
	return {
		db,
		dir,
		metaStore,
		database,
		writeQueue,
		metaGet: async (key) => await metaStore.get(key),
		metaSet: async (key, value) => {
			await metaStore.set(key, value);
		},
		queryRows,
		readEntries,
		readsLog: () => [...readsLog],
		queueEnqueueCount: () => queueEnqueues,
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
		cacheTemp,
		readTemp: () => {
			try {
				return readFileSync(join(dir, tempName), "utf8");
			} catch {
				return null;
			}
		},
		handoffText: () => handoffText,
		captureHandoff: (fileUri: string) => {
			handoffText = readFileSync(fileUri, "utf8");
		},
		shareCalls: () => shareLog,
		cleanup: () => {
			db.close();
			rmSync(dir, { recursive: true, force: true });
		},
	};
}

/**
 * One save transaction on the REAL store FIFO through the gated database
 * wrapper: BEGIN → INSERT → COMMIT, with the save path's own best-effort
 * ROLLBACK when the COMMIT fails (the 3.9/4.8 save discipline the FIFO job
 * models; the rollback is what erases the uncommitted phantom).
 */
function enqueueSave(s: SqliteScenario, id: string, type: string): Promise<void> {
	return s.writeQueue.enqueue(async () => {
		await s.database.runAsync("BEGIN", []);
		try {
			await s.database.runAsync(
				'INSERT INTO "entries" ("id", "type", "flavor_tags", "verdict", "logged_at", "activity_at") VALUES (?, ?, ?, ?, ?, ?)',
				[id, type, "[]", "Loved", "2026-09-22T11:00:00.000Z", "2026-09-22T11:00:00.000Z"],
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
}

function plannedOptions(s: SqliteScenario): PlannedExporterOptions {
	return {
		readEntries: s.readEntries,
		readRecordMeta: async () => await readRecordOwnedSnapshotMeta(s.metaStore),
		serialize: serializeSnapshot,
		writeQueue: s.writeQueue,
		clock: () => CLOCK,
		cacheTemp: s.cacheTemp,
		share: async (fileUri, options) => {
			s.shareCalls().push({ fileUri, options: { ...options } });
			try {
				s.captureHandoff(fileUri);
			} catch {
				// the capture never alters the handoff outcome
			}
			return "sharedAction";
		},
	};
}

function entryCount(s: SqliteScenario): number {
	return (s.db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n;
}

function entryIds(s: SqliteScenario): string[] {
	return (s.db.prepare('SELECT "id" FROM "entries"').all() as Array<{ id: string }>).map(
		(row) => row.id,
	);
}

async function allMetaRows(s: SqliteScenario): Promise<Array<{ key: string; value: string }>> {
	const rows = (await s.queryRows(
		'SELECT "key", "value" FROM "meta" ORDER BY "key"',
		[],
	)) as Array<{
		key: unknown;
		value: unknown;
	}>;
	// Projected-field comparison (the 7.3 recorded mechanics: `node:sqlite` rows
	// are null-prototype objects — never deepEqual them against literals raw).
	return rows.map((row) => ({ key: String(row.key), value: String(row.value) }));
}

/**
 * H1/F017 — ONE macrotask boundary: every microtask cascade born before it
 * (the FIFO dispatch-to-tail hops, a save job's BEGIN→INSERT execution, an
 * export's read-job enqueue) is guaranteed complete when a setImmediate
 * continuation runs, because Node drains the entire microtask queue before
 * any setImmediate callback. A fixed boundary, never a wall-clock guess and
 * never a retry loop.
 */
const drainOne = (): Promise<void> => new Promise<void>((resolve) => setImmediate(resolve));

describe("Story 7.4 manual export over real migrated SQLite (7.4-I01)", () => {
	test("7.4-I01 I41-1 [P0] the FIFO-serialized export read arm (the R2 run-time-truth property, re-proven for the export artifact class): pause a save between INSERT and COMMIT, run the export mid-window, fail the COMMIT (ROLLBACK) — the export read executes only AFTER the save settles and the exported bytes contain NO phantom row — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const s = buildScenario();
		try {
			// Step 0 — a committed save establishes committed truth (1 real row),
			// and its own clean export run completes (SCAFFOLD CORRECTION recorded,
			// 7.4 DEV: the scaffold expected readsLog [1] at step 1 without any
			// step-0 read having run — the 7.2 C01-6 step-0 element this arm
			// transcribes ("its own run completes cleanly") was dropped in the
			// transcription; the step-0 export run is restored here and every
			// original assertion stays byte-identical).
			// H1/F017 — both boundaries are the awaited operations themselves:
			// the save job and the export run are fully settled promises (the
			// old wall-clock settle was redundant here and is removed).
			await enqueueSave(s, "save-1", "scotch");
			const exporter = adapter.createManualExporter(plannedOptions(s));
			assert.equal(
				await exporter.exportNow(),
				"show-transient",
				"the step-0 export completed cleanly",
			);
			assert.equal(entryCount(s), 1, "committed truth: one real row");

			// Step 1 — hold the NEXT save's COMMIT: BEGIN→INSERT execute on the real
			// connection (the row exists uncommitted), the transaction is OPEN.
			s.holdCommit();
			const failingSave = enqueueSave(s, "save-2", "rum");
			// H1/F017 — the mid-transaction stage boundary: one macrotask
			// boundary completes the held job's BEGIN→INSERT cascade, so the
			// midWindow count below observes the uncommitted row
			// deterministically (never a 250 ms guess).
			await drainOne();
			const midWindowCount = (
				s.db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }
			).n;
			assert.equal(
				midWindowCount,
				2,
				"control: the uncommitted row IS visible on the shared connection mid-transaction (real SQLite same-connection semantics)",
			);
			assert.deepEqual(s.readsLog(), [1], "only the step-0 committed state has been read so far");

			// Step 2 — fire the export MID-WINDOW: the FIFO-queued read must NOT
			// dispatch inside the open transaction.
			const enqueuesBefore = s.queueEnqueueCount();
			const exportRun = exporter.exportNow();
			// H1/F017 — the parked-read stage boundary: one macrotask boundary
			// completes the export's composition cascade, and the observed
			// queue counter below is deterministic in BOTH worlds — the
			// compliant one (exactly one NEW FIFO job accepted: the parked
			// run-time read) and a regressed direct-read one (a mid-transaction
			// read lands in readsLog and the counter never moves). Never a
			// 250 ms guess, never an unbounded wait.
			await drainOne();
			assert.equal(
				s.queueEnqueueCount(),
				enqueuesBefore + 1,
				"the mid-window export composed its run-time read through the observed store FIFO (dispatch-to-queue observed)",
			);
			assert.deepEqual(
				s.readsLog(),
				[1],
				"the mid-window export is enqueued but its FIFO read job has NOT dispatched — the read never ran inside the open transaction",
			);

			// Step 3 — force the COMMIT to fail: the save job ROLLBACKs (the
			// uncommitted row ceases to exist), then the FIFO dispatches the
			// waiting read job.
			s.releaseCommit(true);
			await assert.rejects(
				failingSave,
				/COMMIT failure/,
				"the save's own COMMIT failure surfaces to the save caller — the export machinery changed nothing about the save outcome",
			);
			const outcome = await exportRun;
			assert.equal(
				outcome,
				"show-transient",
				"the export completed on the sheet-level shared resolution",
			);
			assert.equal(entryCount(s), 1, "the ROLLBACK removed the uncommitted row (real)");
			assert.deepEqual(
				s.readsLog(),
				[1, 1],
				"the export read never recorded the mid-window count (2) — it read COMMITTED state at its execution time",
			);

			// Step 4 — the exported bytes contain NO phantom row (SCAFFOLD
			// CORRECTION recorded, 7.4 DEV: the bytes are read from the SHEET
			// HANDOFF capture, not from the temp path — the adapter's best-effort
			// cleanup deletes the temp before exportNow() settles, so a post-await
			// disk read would find nothing; the handoff capture asserts the EXACT
			// bytes the OS sheet received, a stronger form of the same check).
			const payload = JSON.parse(s.handoffText() ?? "") as {
				entryCount: number;
				entries: Array<Record<string, unknown>>;
			};
			assert.equal(
				payload.entryCount,
				1,
				"the exported copy serialized the POST-ROLLBACK committed truth",
			);
			assert.equal(
				payload.entries.some((entry) => entry.type === "rum"),
				false,
				"no row from the rolled-back transaction in the exported file",
			);
			assert.equal(exporter.exportFailureCount(), 0, "the export run itself succeeded");
		} finally {
			s.cleanup();
		}
	});

	test("7.4-I01 I41-2 [P0] zero meta/entries writes over the real store in EVERY arm: export persists NOTHING (no meta row, no entries write, no timestamp refresh — an export is NOT a backup write; META_SEED_ROWS stays []) — RED: the planned adapter is absent", async () => {
		const adapter = await plannedAdapter();
		const s = buildScenario();
		try {
			// State B truth over the real rows: a configured folder reference + the
			// committed timestamp the ENGINE owns (never the export path).
			await s.metaSet(BACKUP_META_KEY_FOLDER_REFERENCE, STORED_REFERENCE_JSON);
			await s.metaSet(BACKUP_META_KEY_LAST_TIMESTAMP, "2026-09-21T09:00:00.000Z");
			// H1/F017 — the save job is an awaited (settled) promise; the
			// redundant wall-clock settle is removed.
			await enqueueSave(s, "save-1", "scotch");
			const metaBefore = await allMetaRows(s);
			const entryIdsBefore = entryIds(s);
			assert.deepEqual(META_SEED_ROWS, [], "consumed byte-green: META_SEED_ROWS stays []");

			// PLANNED CONTRACT (binds at DEV): the export composes + hands off and
			// persists NOTHING — the meta rows and the entries table are untouched.
			const exporter = adapter.createManualExporter(plannedOptions(s));
			const outcome = await exporter.exportNow();
			assert.equal(outcome, "show-transient", "the export completed normally");
			assert.equal(s.shareCalls().length, 1, "the sheet handoff happened exactly once");

			const metaAfter = await allMetaRows(s);
			assert.deepEqual(
				metaAfter,
				metaBefore,
				"zero meta writes — no timestamp refresh, no new row",
			);
			assert.deepEqual(entryIds(s), entryIdsBefore, "zero entries writes");
			assert.equal(
				await s.metaGet(BACKUP_META_KEY_LAST_TIMESTAMP),
				"2026-09-21T09:00:00.000Z",
				"backup_last_timestamp is untouched by the export path (an export is NOT a backup write)",
			);
			assert.equal(exporter.exportFailureCount(), 0, "no silent failures on the happy path");
		} finally {
			s.cleanup();
		}
	});
});
