// Real migrated SQLite for FIFO assertions. The in-memory file port is ONLY
// a SQL/format fixture; the separate Android suites provide SAF evidence.
import { DatabaseSync } from "node:sqlite";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { createMetaStore } from "../../data/meta.ts";
import { MIGRATION_CHAIN } from "../../data/migrations/chain.ts";
import { createWriteQueue } from "../../data/writer.ts";
import { R1_REFERENCE, R1_TIMES, r1Bytes, r1Deferred, r1Entries } from "./r1-atdd-fixtures.ts";
import { readRecordOwnedSnapshotMeta, serializeSnapshot } from "./serializer.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

export function createR1Sqlite() {
	const db = new DatabaseSync(":memory:");
	for (const migration of MIGRATION_CHAIN) {
		db.exec("BEGIN");
		try {
			db.exec(migration.sql);
			db.exec("COMMIT");
		} catch (error) {
			db.exec("ROLLBACK");
			db.close();
			throw error;
		}
	}
	const fileBytes = new Map<string, string>();
	const rawOperations: Array<{ kind: string; key: string; transaction: boolean; depth: number }> =
		[];
	let depth = 0;
	let enqueueCount = 0;
	let nestedEnqueues = 0;
	const dispatched = r1Deferred<void>();
	const metaReached = r1Deferred<void>();
	const queue = createWriteQueue();
	const writeQueue = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			enqueueCount++;
			if (depth > 0) nestedEnqueues++;
			if (enqueueCount > 1) dispatched.resolve();
			return queue.enqueue(async () => {
				depth++;
				try {
					return await job();
				} finally {
					depth--;
				}
			});
		},
	};
	const meta = createMetaStore({
		async exec(sql, params) {
			rawOperations.push({
				kind: "write",
				key: String(params[0]),
				transaction: db.isTransaction,
				depth,
			});
			db.prepare(sql).run(...(params as never[]));
			metaReached.resolve();
		},
		async queryRows(sql, params) {
			rawOperations.push({
				kind: "read",
				key: String(params[0]),
				transaction: db.isTransaction,
				depth,
			});
			return db.prepare(sql).all(...(params as never[]));
		},
	});
	const database = {
		async runAsync(sql: string, params: never) {
			return db.prepare(sql).run(...(params as unknown as never[]));
		},
		async getAllAsync(sql: string, params: never) {
			return db.prepare(sql).all(...(params as unknown as never[]));
		},
		async isInTransactionAsync() {
			return db.isTransaction;
		},
	};
	const readEntries = createBackupSnapshotReader({
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])),
	}).readEntries;
	const filePort = {
		async write(name: string, bytes: string) {
			fileBytes.set(name, bytes);
		},
		async read(name: string) {
			const bytes = fileBytes.get(name);
			if (bytes === undefined) throw new Error("R1 SQL fixture: absent file");
			return bytes;
		},
		async exists(name: string) {
			return fileBytes.has(name);
		},
		async delete(name: string) {
			fileBytes.delete(name);
		},
		async rename(from: string, to: string) {
			const bytes = await this.read(from);
			fileBytes.set(to, bytes);
			fileBytes.delete(from);
		},
	};
	const seed = (generation: "A" | "B" | "C") => {
		for (const row of r1Entries(generation)) {
			const values = { ...row, flavor_tags: JSON.stringify(row.flavor_tags) };
			db.prepare(
				`INSERT INTO entries (${Object.keys(values).join(",")}) VALUES (${Object.keys(values)
					.map(() => "?")
					.join(",")})`,
			).run(...Object.values(values));
		}
	};
	setSnapshotWriterRuntime(null);
	// Exercise the declared document-identity boundary. This fixture is SQL evidence,
	// not native SAF evidence; the same production replacement kernel owns its journal.
	let documentSequence = 0;
	const documentUris = new Map<string, string>();
	const documents: import("./replacement-types.ts").SnapshotDocuments = {
		reference: R1_REFERENCE,
		async list() {
			return [...fileBytes.keys()].map((name) => ({
				name,
				uri: documentUris.get(name) ?? "",
				kind: "file" as const,
			}));
		},
		async create(name) {
			if (fileBytes.has(name)) throw new Error("R1 SQL fixture: document occupied");
			const uri = `content://r1-sql-fixture/document/${++documentSequence}`;
			documentUris.set(name, uri);
			fileBytes.set(name, "");
			return { name, uri, kind: "file" };
		},
		async read(document) {
			if (documentUris.get(document.name) !== document.uri)
				throw new Error("R1 SQL fixture: identity changed");
			return await filePort.read(document.name);
		},
		async write(document, text) {
			if (documentUris.get(document.name) !== document.uri)
				throw new Error("R1 SQL fixture: identity changed");
			await filePort.write(document.name, text);
		},
		async remove(document) {
			if (documentUris.get(document.name) !== document.uri)
				throw new Error("R1 SQL fixture: identity changed");
			await filePort.delete(document.name);
			documentUris.delete(document.name);
		},
	};
	// Object.assign's return type records the required document double on the
	// exact ports object exposed to tests; calling it for side effects alone
	// would leave ports.filePort typed as the legacy document-less shape.
	const documentFilePort = Object.assign(filePort, { snapshotDocuments: documents });
	const ports = {
		filePort: documentFilePort,
		readEntries,
		serialize: serializeSnapshot,
		meta,
		writeQueue,
		clock: () => R1_TIMES.B,
		readRecordMeta: () => readRecordOwnedSnapshotMeta(meta),
	};
	return {
		db,
		meta,
		database,
		writeQueue,
		ports,
		fileBytes,
		rawOperations,
		seed,
		dispatched,
		metaReached,
		counts: () => ({ enqueueCount, nestedEnqueues, depth }),
		async configure() {
			await meta.set("backup_folder_reference", JSON.stringify(R1_REFERENCE));
			await meta.set("backup_auto_configured", "1");
			rawOperations.length = 0;
		},
		async destroy() {
			await writeQueue.enqueue(async () => undefined);
			setSnapshotWriterRuntime(null);
			if (db.isTransaction) db.exec("ROLLBACK");
			db.close();
			fileBytes.clear();
			documentUris.clear();
			rawOperations.length = 0;
		},
		writer: getSnapshotWriterRuntime(),
	};
}

// Keep the approved legacy fixture intact. Settings now writes all 19
// columns, including explicit absence for each original synthetic record.
export function journalBytes(generation: "A" | "B" | "C") {
	const legacy = JSON.parse(r1Bytes(generation));
	return JSON.stringify({
		...legacy,
		format: "forgetfuldrinker-backup-v2",
		version: 2,
		entries: legacy.entries.map((entry: Record<string, unknown>) => ({
			...entry,
			nose_flavor_tags: null,
			finish_flavor_tags: null,
			finish_afterfeel: null,
			finish_persistence: null,
		})),
	});
}
