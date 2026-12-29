// R3-only fixture. Real migrated SQLite; no old 7.5/R2 helper is modified.
// Faults execute/refuse actual SQL. Teardown's rollback is TEST ownership,
// never evidence that the product acknowledged a rollback or a COMMIT.
import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { createMetaStore } from "../../data/meta.ts";
import { MIGRATION_CHAIN } from "../../data/migrations/chain.ts";
import {
	buildRestoreEntryInsertStatement,
	type RestoreReplaceEntry,
	runRestoreReplace,
} from "../../data/restore-replace.ts";
import { createWriteQueue } from "../../data/writer.ts";
import type { SnapshotWritePorts, SnapshotWriteRequest } from "./atomicity.ts";
import type { SnapshotWriterCore } from "./queue.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { createRestoreFlow, type RestoreFlowOptions } from "./restore-flow.ts";
import {
	DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS,
	RECORD_OWNED_SNAPSHOT_META_KEYS,
	serializeSnapshot,
} from "./serializer.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

export const R3_FLAG = "milestone_backup_suggestion_dismissed";
export const R3_DATE = "2026-09-10T09:00:00.000Z";
export const R3_JOURNAL = `backup_replacement_journal:${"a".repeat(64)}`;
export const R3_COPY = {
	settingsRestoreUnverifiedTitle: "Restore applied",
	settingsRestoreUnverifiedBody:
		"Your backup was applied, but confirmation could not finish. View your catalog to check your record.",
	settingsRestoreUnknownTitle: "Restore result unknown",
	settingsRestoreUnknownBody:
		"We couldn't confirm whether your backup was applied. View your catalog to check your record.",
} as const;

export type R3Deferred<T = void> = {
	promise: Promise<T>;
	resolve: (value: T | PromiseLike<T>) => void;
};

export function r3Deferred<T = void>(): R3Deferred<T> {
	let resolve!: (value: T | PromiseLike<T>) => void;
	const promise = new Promise<T>((settle) => {
		resolve = settle;
	});
	return { promise, resolve };
}

export function r3Row(
	id: string,
	overrides: Partial<RestoreReplaceEntry> = {},
): RestoreReplaceEntry {
	return {
		id,
		type: "whisky",
		distillery: "Synthetic $& maker",
		expression: "Custom expression",
		name_override: null,
		origin: "retired-origin-synthetic",
		flavor_tags: ["flavor-retired-synthetic", "Custom {tag}", "flavor-vanilla"],
		slider_sweet_dry: 0,
		slider_light_full: null,
		slider_smooth_punchy: 0.5,
		verdict: "Loved",
		notes: "Synthetic\nverbatim {n} 🍂",
		price_paid: "£0.00",
		logged_at: "2026-08-01T01:02:03.000Z",
		activity_at: "2026-08-02T04:05:06.000Z",
		...overrides,
	};
}

export const R3_OLD_ROWS = [
	r3Row("r3-old-a"),
	r3Row("r3-old-b", { notes: null, slider_sweet_dry: null, slider_light_full: 0 }),
];
export const R3_NEW_ROWS = [
	r3Row("r3-new-a", { logged_at: "2026-09-01T00:00:00.000Z" }),
	r3Row("r3-new-b", { type: "rum", verdict: "Fine", activity_at: R3_DATE }),
];

export type R3Point =
	| "begin"
	| "entries-delete"
	| "insert-first"
	| "insert-last"
	| "draft-delete"
	| "meta-upsert"
	| "meta-delete"
	| "ready-to-commit"
	| "commit";
export type R3Fault = { point: R3Point; when: "before" | "after" };
export type R3Status = "native" | "missing" | "throws";
export type R3Proof =
	| "actual"
	| "throws"
	| "larger"
	| "smaller"
	| "negative"
	| "fraction"
	| "nan"
	| "string";
export type R3Trace = {
	sql: string;
	params: readonly unknown[];
	point: string;
	owner: number | undefined;
	transactionBefore: boolean;
	applied: boolean;
};

export function r3State(db: DatabaseSync): string {
	// Include every schema column, SQLite storage type and null value.
	return JSON.stringify(
		["entries", "draft", "meta"].map((table) => {
			const columns = db.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>;
			const select = columns.flatMap(({ name }) => [
				`"${name}"`,
				`typeof("${name}") AS "type_${name}"`,
			]);
			const order = table === "meta" ? '"key"' : '"id"';
			return db.prepare(`SELECT ${select.join(",")} FROM "${table}" ORDER BY ${order}`).all();
		}),
	);
}

export type R3FixtureOptions = {
	fileBacked?: boolean;
	oldFlag?: string | null;
	rows?: readonly RestoreReplaceEntry[];
	recordMeta?: Readonly<Record<string, string>>;
	fault?: R3Fault;
	rollbackFault?: "before" | "after";
	status?: R3Status;
	proof?: R3Proof;
	discardThrows?: boolean;
	configured?: boolean;
	installSignals?: boolean;
	signalExit?: boolean;
	cleanupRejects?: boolean;
};

export function createR3Fixture(settings: R3FixtureOptions = {}) {
	const dir = mkdtempSync(join(tmpdir(), "fd-r3-outcomes-"));
	const path = settings.fileBacked === false ? ":memory:" : join(dir, "record.sqlite");
	let db!: DatabaseSync;
	try {
		db = new DatabaseSync(path);
		for (const migration of MIGRATION_CHAIN) db.exec(migration.sql);
	} catch (error) {
		try {
			db?.close();
		} finally {
			rmSync(dir, { recursive: true });
		}
		throw error;
	}
	for (const row of R3_OLD_ROWS) {
		const statement = buildRestoreEntryInsertStatement(row);
		db.prepare(statement.sql).run(...(statement.params as never[]));
	}
	db.prepare("INSERT INTO draft(id,draft_entry,updated_at) VALUES(1,?,?)").run(
		'{"notes":"synthetic old draft"}',
		"2026-08-03T00:00:00.000Z",
	);
	const seedMeta = db.prepare("INSERT INTO meta(key,value) VALUES(?,?)");
	for (const key of DEVICE_LOCAL_SNAPSHOT_EXCLUDED_META_KEYS) {
		seedMeta.run(key, key === "backup_last_timestamp" ? "2026-08-04T00:00:00.000Z" : `r3:${key}`);
	}
	seedMeta.run(R3_JOURNAL, "synthetic-device-journal");
	if (settings.oldFlag !== null) seedMeta.run(R3_FLAG, settings.oldFlag ?? "1");
	const before = r3State(db);
	const previousWriter = getSnapshotWriterRuntime();
	const context = new AsyncLocalStorage<number>();
	const queue = createWriteQueue();
	const pending = new Set<Promise<unknown>>();
	const releases = new Set<() => void>();
	const trace: R3Trace[] = [];
	const events: string[] = [];
	const metaEvents: Array<{ kind: string; key: string; transaction: boolean }> = [];
	const writerRequests: Array<{
		request: SnapshotWriteRequest;
		transaction: boolean;
		owner: number | undefined;
	}> = [];
	const statusObservations: boolean[] = [];
	const primaryError = new Error("R3-PRIMARY-INJECTED");
	const rollbackError = new Error("R3-ROLLBACK-INJECTED: no transaction is active");
	const proofError = new Error("R3-PROOF-INJECTED");
	let enqueueCount = 0;
	let nestedEnqueues = 0;
	let insertCount = 0;
	let proofCount = 0;
	let discardCount = 0;
	let faultFired = 0;
	let rollbackFaultFired = 0;
	let statusCalls = 0;
	let cleanupPromise: Promise<void> | undefined;
	let closed = false;
	let destroyed = false;
	let writerCount = 0;
	let atCommitState: string | undefined;
	let selectionText = serializeSnapshot(
		settings.rows ?? R3_NEW_ROWS,
		R3_DATE,
		settings.recordMeta ?? {},
	);
	let picker: RestoreFlowOptions["pickFile"] = async () => ({
		canceled: false,
		uri: "r3:synthetic",
	});
	let configured = settings.configured ?? false;
	let proofMode = settings.proof ?? "actual";
	let discardThrows = settings.discardThrows ?? false;
	let hold:
		| {
				point: string;
				entered: R3Deferred<void>;
				released: R3Deferred<void>;
		  }
		| undefined;
	const joined = <T>(promise: Promise<T>): Promise<T> => {
		pending.add(promise);
		void promise.then(
			() => pending.delete(promise),
			() => pending.delete(promise),
		);
		return promise;
	};
	const writeQueue = {
		enqueue<T>(job: () => Promise<T>): Promise<T> {
			if (context.getStore() !== undefined) nestedEnqueues++;
			const owner = ++enqueueCount;
			return joined(queue.enqueue(() => context.run(owner, job)));
		},
	};
	const pointOf = (sql: string): string => {
		const bare = sql.replace(/["`]/g, "").trim().toLowerCase();
		if (bare === "begin") return "begin";
		if (bare === "commit") return "commit";
		if (bare === "rollback") return "rollback";
		if (/^delete from entries\b/.test(bare)) return "entries-delete";
		if (/^insert into entries\b/.test(bare))
			return ++insertCount === 1 ? "insert-first" : "insert-last";
		if (/^delete from draft\b/.test(bare)) return "draft-delete";
		if (/^delete from meta\b/.test(bare)) return "meta-delete";
		if (/^(insert|replace|update)\b.*\bmeta\b/.test(bare)) return "meta-upsert";
		return "other";
	};
	const shouldFail = (point: string, when: "before" | "after") => {
		const fault = settings.fault;
		return (
			fault &&
			faultFired === 0 &&
			fault.when === when &&
			(fault.point === point ||
				(fault.point === "ready-to-commit" && when === "after" && point.startsWith("meta-")))
		);
	};
	const database: {
		runAsync(sql: string, params: never): Promise<unknown>;
		getAllAsync(sql: string, params: never): Promise<readonly unknown[]>;
		isInTransactionAsync?: () => Promise<boolean>;
	} = {
		async runAsync(sql, params) {
			const point = pointOf(sql);
			const row: R3Trace = {
				sql,
				params: [...(params as unknown[])],
				point,
				owner: context.getStore(),
				transactionBefore: db.isTransaction,
				applied: false,
			};
			trace.push(row);
			events.push(`sql:${point}:before`);
			const gate = hold;
			if (gate?.point === point) {
				hold = undefined;
				gate.entered.resolve(undefined);
				await gate.released.promise;
			}
			if (shouldFail(point, "before")) {
				faultFired++;
				throw primaryError;
			}
			if (point === "rollback" && settings.rollbackFault === "before") {
				rollbackFaultFired++;
				throw rollbackError;
			}
			if (point === "commit") atCommitState = r3State(db);
			db.prepare(sql).run(...(params as unknown as never[]));
			row.applied = true;
			events.push(`sql:${point}:after`);
			if (shouldFail(point, "after")) {
				faultFired++;
				throw primaryError;
			}
			if (point === "rollback" && settings.rollbackFault === "after") {
				rollbackFaultFired++;
				throw rollbackError;
			}
			return undefined;
		},
		async getAllAsync(sql, params) {
			if (/count\s*\(/i.test(sql)) return [{ n: await readCount() }];
			return db.prepare(sql).all(...(params as unknown as never[]));
		},
	};
	if (settings.status !== "missing") {
		database.isInTransactionAsync = async function () {
			statusCalls++;
			if (this !== database) throw new Error("R3-STATUS-WRONG-CONNECTION");
			if (settings.status === "throws") throw new Error("R3-STATUS-INJECTED");
			const active = db.isTransaction;
			statusObservations.push(active);
			return active;
		};
	}
	const meta = createMetaStore({
		async exec(sql, params) {
			metaEvents.push({ kind: "write", key: String(params[0]), transaction: db.isTransaction });
			db.prepare(sql).run(...(params as never[]));
		},
		async queryRows(sql, params) {
			metaEvents.push({ kind: "read", key: String(params[0]), transaction: db.isTransaction });
			return db.prepare(sql).all(...(params as never[]));
		},
	});
	async function readCount(): Promise<number> {
		proofCount++;
		events.push(`count:${proofCount}`);
		const gate = hold;
		if (proofCount > 1 && gate?.point === "proof") {
			hold = undefined;
			gate.entered.resolve(undefined);
			await gate.released.promise;
		}
		const n = Number((db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n);
		if (proofCount === 1 || proofMode === "actual") return n;
		if (proofMode === "throws") throw proofError;
		return (
			{
				larger: n + 1,
				smaller: n - 1,
				negative: -1,
				fraction: 0.5,
				nan: Number.NaN,
				string: "2",
			} as Record<string, unknown>
		)[proofMode] as number;
	}
	const writer: SnapshotWriterCore = {
		enqueue(_ports, request) {
			writerCount++;
			writerRequests.push({ request, transaction: db.isTransaction, owner: context.getStore() });
			events.push("writer:enqueue");
			// Intentionally no provider/bookkeeping mutation in isolated outcome tests.
			return joined(
				Promise.resolve({ status: "failed", failedStep: "read", cause: "R3-NO-MUTATION-WRITER" }),
			);
		},
		enqueueCount: () => writerCount,
	};
	setSnapshotWriterRuntime(writer);
	const files = new Map<string, string>();
	const filePort = {
		async write(name: string, text: string) {
			events.push("provider:write");
			files.set(name, text);
		},
		async read(name: string) {
			const text = files.get(name);
			if (text === undefined) throw new Error("R3-FILE-ABSENT");
			return text;
		},
		async exists(name: string) {
			return files.has(name);
		},
		async delete(name: string) {
			files.delete(name);
		},
		async rename(from: string, to: string) {
			const text = await this.read(from);
			files.set(to, text);
			files.delete(from);
		},
	};
	const reader = createBackupSnapshotReader({
		queryRows: async (sql, params) => db.prepare(sql).all(...(params as never[])),
	});
	const options: RestoreFlowOptions = {
		pickFile: async () => await picker!(),
		readFile: async () => selectionText,
		cleanupPickedCopy: async () => undefined,
		validate: validateSnapshotFile,
		readCurrentCount: () => writeQueue.enqueue(readCount),
		readEntries: reader.readEntries,
		createFilePort: () => filePort,
		writeQueue,
		database,
		meta,
		draft: {
			discardDraft() {
				discardCount++;
				events.push("draft:discard");
				if (discardThrows) throw new Error("R3-DISCARD-INJECTED");
			},
		},
		readFolderConfigured: async () => configured,
		clock: () => R3_DATE,
	};
	const interrupted = r3Deferred<string>();
	const signalHandler = (name: string) => () => {
		if (settings.signalExit !== false) process.exitCode = name === "SIGINT" ? 130 : 143;
		void cleanup().then(
			() => interrupted.resolve(name),
			(error) => {
				process.stderr.write("R3-SQLITE-CLEANUP-FAILED\n");
				process.exitCode = 1;
				interrupted.resolve(`${name}:cleanup-failed:${String(error)}`);
			},
		);
	};
	const onInt = signalHandler("SIGINT");
	const onTerm = signalHandler("SIGTERM");
	const signalsInstalled = settings.installSignals !== false;
	if (signalsInstalled) {
		process.once("SIGINT", onInt);
		process.once("SIGTERM", onTerm);
	}
	const keepAlive = signalsInstalled ? setInterval(() => {}, 1000) : undefined;
	function cleanup(): Promise<void> {
		if (cleanupPromise) return cleanupPromise;
		cleanupPromise = Promise.resolve().then(async () => {
			const errors: unknown[] = [];
			for (const release of releases) {
				try {
					release();
				} catch (error) {
					errors.push(error);
				}
			}
			try {
				while (pending.size) await Promise.allSettled([...pending]);
				await queue.enqueue(async () => undefined);
			} catch (error) {
				errors.push(error);
			}
			try {
				setSnapshotWriterRuntime(previousWriter);
			} catch (error) {
				errors.push(error);
			}
			try {
				if (!closed) {
					if (db.isTransaction) db.exec("ROLLBACK");
					db.close();
					closed = true;
				}
			} catch (error) {
				errors.push(error);
			}
			try {
				if (existsSync(dir)) rmSync(dir, { recursive: true });
				destroyed = !existsSync(dir);
			} catch (error) {
				errors.push(error);
			} finally {
				files.clear();
				context.disable();
				releases.clear();
				process.off("SIGINT", onInt);
				process.off("SIGTERM", onTerm);
				if (keepAlive !== undefined) clearInterval(keepAlive);
			}
			if (settings.cleanupRejects) errors.push(new Error("R3-CLEANUP-PLANTED"));
			if (errors.length) throw new AggregateError(errors, "R3-SQLITE-CLEANUP-FAILED");
		});
		return cleanupPromise;
	}
	return {
		db,
		dir,
		path,
		before,
		database,
		meta,
		writeQueue,
		options,
		trace,
		events,
		metaEvents,
		writer,
		writerRequests,
		primaryError,
		rollbackError,
		proofError,
		statusObservations,
		flow: createRestoreFlow(options),
		cleanup,
		joined,
		releases,
		state: () => r3State(db),
		rows: () => db.prepare("SELECT * FROM entries ORDER BY id").all(),
		metaRows: () => db.prepare("SELECT key,value FROM meta ORDER BY key").all(),
		atCommitState: () => atCommitState,
		counts: () => ({
			enqueueCount,
			nestedEnqueues,
			proofCount,
			discardCount,
			faultFired,
			rollbackFaultFired,
			statusCalls,
		}),
		cleanupState: () => ({
			closed,
			destroyed,
			pending: pending.size,
			intListener: process.listeners("SIGINT").includes(onInt),
			termListener: process.listeners("SIGTERM").includes(onTerm),
		}),
		interrupted: interrupted.promise,
		setText(text: string) {
			selectionText = text;
		},
		setPicker(next: NonNullable<RestoreFlowOptions["pickFile"]>) {
			picker = next;
		},
		setProof(next: R3Proof) {
			proofMode = next;
		},
		setConfigured(next: boolean) {
			configured = next;
		},
		setDiscardThrows(next: boolean) {
			discardThrows = next;
		},
		async direct(
			recordMeta: Readonly<Record<string, string>> = settings.recordMeta ?? {},
			isCancelled?: () => boolean,
		) {
			// Extra input is deliberately passed to the EXISTING exported API.
			// Baseline ignores it, producing behavioral atomicity/validation RED.
			const input = {
				database,
				writeQueue,
				entries: settings.rows ?? R3_NEW_ROWS,
				recordMeta,
				...(isCancelled ? { isCancelled } : {}),
			};
			return await runRestoreReplace(input);
		},
		hold(point: string) {
			const gate = { point, entered: r3Deferred<void>(), released: r3Deferred<void>() };
			hold = gate;
			const release = () => gate.released.resolve(undefined);
			releases.add(release);
			return { entered: gate.entered.promise, release };
		},
		async reopenState() {
			if (path === ":memory:") throw new Error("R3-REOPEN-REQUIRES-FILE");
			await writeQueue.enqueue(async () => undefined);
			db.close();
			closed = true;
			const reopened = new DatabaseSync(path);
			try {
				return r3State(reopened);
			} finally {
				reopened.close();
			}
		},
		writerPorts(): SnapshotWritePorts {
			return {
				readEntries: () => writeQueue.enqueue(reader.readEntries),
				filePort,
				serialize: serializeSnapshot,
				meta,
				writeQueue,
				clock: () => R3_DATE,
				readRecordMeta: async () => ({}),
			};
		},
	};
}

export type R3Fixture = ReturnType<typeof createR3Fixture>;

export function r3ExpectedRows(rows: readonly RestoreReplaceEntry[]) {
	return [...rows]
		.sort((a, b) => a.id.localeCompare(b.id))
		.map((row) => ({
			finish_persistence: null,
			...row,
			flavor_tags: JSON.stringify(row.flavor_tags),
			nose_flavor_tags: row.nose_flavor_tags ? JSON.stringify(row.nose_flavor_tags) : null,
			finish_flavor_tags: row.finish_flavor_tags ? JSON.stringify(row.finish_flavor_tags) : null,
			finish_afterfeel: row.finish_afterfeel ? JSON.stringify(row.finish_afterfeel) : null,
		}));
}

export function r3DeviceRows(state: string) {
	const meta = (JSON.parse(state) as Array<Array<{ key: string }>>)[2]!;
	return meta.filter((row) => !RECORD_OWNED_SNAPSHOT_META_KEYS.includes(row.key));
}
