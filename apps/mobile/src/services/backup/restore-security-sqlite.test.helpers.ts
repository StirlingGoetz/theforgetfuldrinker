// Additive real-state oracle; the original scripted harness is unchanged.
import { mock, type TestContext } from "node:test";
import { createBackupSnapshotReader } from "../../data/backup-read.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { createRestoreFlow, type RestoreFlowOptions } from "./restore-flow.ts";
import { FLAG, securityRow } from "./restore-security.test.helpers.ts";
import {
	buildScenario,
	plannedFlowOptions,
	type SqliteScenario,
} from "./restore-sqlite.test.helpers.ts";
import { getSnapshotWriterRuntime, setSnapshotWriterRuntime } from "./writer-runtime.ts";

export async function securityScenario(t: TestContext) {
	const previousWriter = getSnapshotWriterRuntime();
	let scenario: SqliteScenario | undefined;
	let cleanupPromise: Promise<void> | undefined;
	// Own liveness from setup, including signal-first callers: a signal listener
	// and an unresolved Promise alone cannot keep the worker alive for SIGTERM.
	// The single cleanup below releases this handle on both success and failure.
	const keepAlive = setInterval(() => {}, 1000);
	const restores: Array<() => void> = [];
	const effects = {
		sql: 0,
		transaction: 0,
		meta: 0,
		draft: 0,
		fifo: 0,
		writer: 0,
		provider: 0,
		count: 0,
	};
	const cleanup = (): Promise<void> => {
		if (cleanupPromise) return cleanupPromise;
		cleanupPromise = Promise.resolve().then(async () => {
			const failures: unknown[] = [];
			try {
				if (scenario) {
					scenario.releaseCommit();
					scenario.draft.flushWrite();
					await scenario.drainDraft();
					await scenario.queueIdle();
					await scenario.untilCoreSettled();
				}
			} catch (error) {
				failures.push(error);
			} finally {
				for (const restore of restores.reverse()) {
					try {
						restore();
					} catch (error) {
						failures.push(error);
					}
				}
				try {
					setSnapshotWriterRuntime(previousWriter);
				} catch (error) {
					failures.push(error);
				}
				try {
					scenario?.cleanup();
				} catch (error) {
					failures.push(error);
				} finally {
					process.off("SIGINT", interrupted);
					process.off("SIGTERM", interrupted);
					clearInterval(keepAlive);
				}
			}
			if (failures.length) throw new AggregateError(failures, "R2-SQLITE-CLEANUP-FAILED");
		});
		return cleanupPromise;
	};
	const interrupted = () => {
		process.exitCode = 130;
		void cleanup().catch(() => {
			process.stderr.write("R2-SQLITE-CLEANUP-FAILED\n");
			process.exitCode = 1;
		});
	};
	t.after(cleanup);
	process.once("SIGINT", interrupted);
	process.once("SIGTERM", interrupted);
	scenario = buildScenario();
	const s = scenario;
	// Full-column, distinguishable facts; helper seedEntries deliberately is not used.
	const row = securityRow();
	const columns = Object.keys(row);
	for (const [n, seed] of [
		row,
		securityRow({
			id: "r2-existing-2",
			type: "rum",
			notes: null,
			slider_sweet_dry: null,
			slider_light_full: 0,
		}),
	].entries()) {
		const values = columns.map((column) =>
			column === "flavor_tags"
				? JSON.stringify(seed.flavor_tags)
				: seed[column as keyof typeof row],
		);
		s.db
			.prepare(
				`INSERT INTO entries (${columns.map((c) => `"${c}"`).join(",")}) VALUES (${columns.map(() => "?").join(",")})`,
			)
			.run(...(values as never[]));
		void n;
	}
	s.draft.scheduleWrite('{"synthetic":"persisted-draft"}');
	await s.drainDraft();
	await s.queueIdle();
	for (const [key, value] of [
		[FLAG, "1"],
		["backup_folder_reference", "synthetic-folder"],
		["backup_auto_configured", "1"],
		["backup_last_timestamp", "2026-08-01T00:00:00.000Z"],
		["backup_replacement_journal:synthetic", "synthetic-journal"],
	]) {
		await s.metaStore.set(key as string, value as string);
	}
	const mutations =
		/\b(?:INSERT|UPDATE|DELETE|REPLACE|CREATE|DROP|ALTER|VACUUM|ATTACH|DETACH|REINDEX)\b/i;
	const tx = /\b(?:BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)\b/i;
	const observe = (sql: string) => {
		if (mutations.test(sql)) effects.sql += 1;
		if (tx.test(sql)) effects.transaction += 1;
	};
	const prepare = s.db.prepare.bind(s.db);
	const prepared = mock.method(s.db, "prepare", (sql: string) => {
		const statement = prepare(sql);
		const run = statement.run.bind(statement);
		const spy = mock.method(statement, "run", (...params: Parameters<typeof run>) => {
			observe(sql);
			return run(...params);
		});
		restores.push(() => spy.mock.restore());
		return statement;
	});
	restores.push(() => prepared.mock.restore());
	const exec = s.db.exec.bind(s.db);
	const execSpy = mock.method(s.db, "exec", (sql: string) => {
		observe(sql);
		return exec(sql);
	});
	restores.push(() => execSpy.mock.restore());
	const queue = s.writeQueue.enqueue.bind(s.writeQueue);
	const queueSpy = mock.method(s.writeQueue, "enqueue", async <T>(job: () => Promise<T>) => {
		effects.fifo += 1;
		return await queue(job);
	});
	restores.push(() => queueSpy.mock.restore());
	for (const key of ["discardDraft", "suppressForSave"] as const) {
		const original = s.draft[key].bind(s.draft);
		const spy = mock.method(s.draft, key, () => {
			effects.draft += 1;
			return original();
		});
		restores.push(() => spy.mock.restore());
	}
	const writer = getSnapshotWriterRuntime();
	const enqueue = writer.enqueue.bind(writer);
	const writerSpy = mock.method(writer, "enqueue", (...args: Parameters<typeof enqueue>) => {
		effects.writer += 1;
		return enqueue(...args);
	});
	restores.push(() => writerSpy.mock.restore());
	const base = plannedFlowOptions(s, { validate: [], readCounts: [], folderConfigured: false });
	let text = "";
	let countFails = false;
	const options: RestoreFlowOptions = {
		...base,
		pickFile: async () => ({ canceled: false, uri: "r2-synthetic" }),
		readFile: async () => text,
		cleanupPickedCopy: async () => undefined,
		validate: validateSnapshotFile,
		readCurrentCount: async () => {
			effects.count += 1;
			return await s.writeQueue.enqueue(async () => {
				if (countFails) throw new Error("R2-COUNT-REFUSAL");
				return s.countRows();
			});
		},
		meta: {
			get: base.meta.get,
			set: async (key, value) => {
				effects.meta += 1;
				await base.meta.set(key, value);
			},
			delete: async (key) => {
				effects.meta += 1;
				await base.meta.delete(key);
			},
		},
		createFilePort: () => {
			effects.provider += 1;
			const port = base.createFilePort();
			return {
				...port,
				write: async (name, content) => {
					effects.provider += 1;
					await port.write(name, content);
				},
				delete: async (name) => {
					effects.provider += 1;
					await port.delete(name);
				},
				rename: async (from, to) => {
					effects.provider += 1;
					await port.rename(from, to);
				},
			};
		},
	};
	// Schema-ordered values AND typeof for every column of all three actual tables.
	function state(): string {
		return JSON.stringify(
			["entries", "draft", "meta"].map((table) => {
				const info = prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>;
				const fields = info.flatMap(({ name }) => [
					`"${name}"`,
					`typeof("${name}") AS "type_${name}"`,
				]);
				const order =
					table === "entries"
						? '"activity_at" DESC,"logged_at" DESC,"id" ASC'
						: table === "meta"
							? '"key","value"'
							: '"id"';
				return prepare(`SELECT ${fields.join(",")} FROM "${table}" ORDER BY ${order}`).all();
			}),
		);
	}
	const reset = () => {
		for (const key of Object.keys(effects) as Array<keyof typeof effects>) effects[key] = 0;
	};
	reset();
	return {
		s,
		effects,
		reset,
		state,
		flow: createRestoreFlow(options),
		options,
		setText: (next: string) => {
			text = next;
		},
		failCount: () => {
			countFails = true;
		},
		readRows: async () =>
			await createBackupSnapshotReader({ queryRows: s.queryRows }).readEntries(),
	};
}
