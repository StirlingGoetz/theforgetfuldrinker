import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import { createWriteQueue } from "../../data/writer.ts";
import type { SnapshotWriteResult } from "./atomicity.ts";
import type { FileSystemPort } from "./ports.ts";
import {
	R1_F,
	R1_REFERENCE,
	R1_TIMES,
	r1Bytes,
	r1Deferred,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import { loadR1Production } from "./r1-saf-native.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});
const keys = ["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"];
const next = {
	...R1_REFERENCE,
	uri: `${R1_REFERENCE.uri}-new`,
	displayName: "New synthetic grant",
};

describe("R1 supplemental actual consumers and legacy acknowledgement", () => {
	for (const journey of ["change", "auto", "legacy-setup", "legacy-auto"] as const) {
		const isAuto = journey.endsWith("auto");
		const legacy = journey.startsWith("legacy");
		for (const target of isAuto ? keys.slice(2) : keys) {
			for (const acknowledgement of ["exact", "mismatch", "unavailable"] as const) {
				test(`R1-TIME/${journey}/${target}/${acknowledgement}`, async () => {
					const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
					const product = loadR1Production(saf);
					const old = saf.snapshot();
					const calls: string[] = [];
					const oldCalls: string[] = [];
					let depth = 0;
					let awaitingRead = false;
					let generation: "B" | "C" = "B";
					let inject = true;
					const queue = createWriteQueue();
					const writeQueue = {
						enqueue: <T,>(job: () => Promise<T>) =>
							queue.enqueue(async () => {
								depth++;
								try {
									return await job();
								} finally {
									depth--;
								}
							}),
					};
					const rows = new Map<string, string>([
						[keys[0]!, JSON.stringify(R1_REFERENCE)],
						[keys[1]!, "1"],
						[keys[2]!, R1_TIMES.A],
						["backup_replacement_journal:synthetic-old", "opaque old ledger"],
					]);
					const meta = {
						get: async (key: string) => {
							if (keys.includes(key)) calls.push(`get:${key}`);
							if (key === target && awaitingRead) {
								assert.equal(depth, 1, "one FIFO job owns the acknowledgement read");
								awaitingRead = false;
								if (acknowledgement === "unavailable") throw new Error("secondary read failure");
								if (acknowledgement === "mismatch") return null;
							}
							return rows.get(key) ?? null;
						},
						set: async (key: string, value: string) => {
							assert.equal(depth, 1, "one FIFO job owns each put");
							if (keys.includes(key)) calls.push(`set:${key}`);
							rows.set(key, value);
							if (inject && key === target) {
								awaitingRead = true;
								throw new Error("R1-TIME primary put failure");
							}
						},
					};
					const files = new Map<string, string>();
					const legacyPort: FileSystemPort = {
						read: async (name) => {
							const value = files.get(name);
							if (value === undefined) throw new Error("absent");
							return value;
						},
						write: async (name, text) => {
							files.set(name, text);
						},
						exists: async (name) => files.has(name),
						delete: async (name) => {
							files.delete(name);
						},
						rename: async (from, to) => {
							files.set(to, files.get(from)!);
							files.delete(from);
						},
					};
					const ports = {
						meta,
						writeQueue,
						readEntries: async () => r1Entries(generation),
						readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
						serialize: product.serializer.serializeSnapshot,
						clock: () => R1_TIMES[generation],
						filePort: legacy ? legacyPort : product.platform.createFolderFilePort(R1_REFERENCE),
					};
					const writer = product.writer.getSnapshotWriterRuntime();
					const complete = r1Deferred<SnapshotWriteResult>();
					const enqueue = writer.enqueue.bind(writer);
					const pending: Promise<unknown>[] = [];
					writer.enqueue = (p, r) => {
						const work = enqueue(p, r);
						pending.push(work);
						work.then(complete.resolve, () => undefined);
						return work;
					};
					let auto: ReturnType<typeof product.auto.createAutoSnapshotEnqueuer> | undefined;
					saf.observe((event) => {
						assert.equal(depth, 0, "provider work never holds a FIFO job");
						if (event.uri.startsWith(R1_REFERENCE.uri + "/")) oldCalls.push(event.op);
					});
					try {
						let result: SnapshotWriteResult;
						if (journey === "change") {
							const flow = product.change.createChangeFolderFlow({
								...ports,
								picker: { pickFolder: async () => ({ granted: true, reference: next }) },
								buildFilePort: product.platform.createFolderFilePort,
								writer,
							});
							const commit = await flow.beginChange();
							assert.equal(commit.arm, acknowledgement === "exact" ? "committed" : "failed-held");
							result = await complete.promise;
							assert.deepEqual(oldCalls, [], "old folder is never opened");
							for (const doc of old) assert.deepEqual(saf.documents.get(doc.uri), doc);
						} else if (isAuto) {
							auto = product.auto.createAutoSnapshotEnqueuer(ports);
							auto.onRealSave();
							result = await complete.promise;
							await new Promise<void>((resolve) => setImmediate(resolve));
							assert.equal(auto.enqueueFailureCount(), acknowledgement === "exact" ? 0 : 1);
						} else
							result = await product.atomicity.runSnapshotWrite(ports, {
								folderReference: R1_REFERENCE,
							});
						const committed = acknowledgement === "exact";
						assert.equal(result.status, committed ? "committed" : "failed");
						if (result.status === "failed")
							assert.equal(result.cause, "R1-TIME primary put failure");
						const ordered = isAuto ? keys.slice(2) : keys;
						assert.deepEqual(
							calls.filter((c) => c.startsWith("set:")),
							(committed ? ordered : ordered.slice(0, ordered.indexOf(target) + 1)).map(
								(k) => `set:${k}`,
							),
						);
						const put = calls.indexOf(`set:${target}`);
						assert.equal(calls[put + 1], `get:${target}`);
						assert.equal(calls.slice(put + 1).filter((c) => c === `get:${target}`).length, 1);
						assert.equal(rows.get("backup_replacement_journal:synthetic-old"), "opaque old ledger");
						if (committed) {
							assert.equal(rows.get(keys[2]!), R1_TIMES.B);
							assert.equal(rows.get(keys[1]!), "1");
							assert.equal(
								rows.get(keys[0]!),
								JSON.stringify(journey === "change" ? next : R1_REFERENCE),
							);
						}
						// Recovery-only never replays success bookkeeping, even after an unconfirmed put.
						inject = false;
						if (!legacy && journey !== "change") {
							const before = keys.map((k) => rows.get(k));
							const fresh = loadR1Production(saf);
							const replacement = new fresh.replacement.SnapshotReplacement(
								fresh.platform.createFolderFilePort(R1_REFERENCE).snapshotDocuments!,
								await fresh.context.resolveReplacementContext(ports),
							);
							await replacement.recover();
							assert.deepEqual(
								keys.map((k) => rows.get(k)),
								before,
							);
						}
						// The same auto adapter retries only at a later real-save event.
						if (auto && !committed) {
							generation = "C";
							auto.onRealSave();
							await new Promise<void>((resolve) => setImmediate(resolve));
							await Promise.all(pending);
							assert.equal(rows.get(keys[2]!), R1_TIMES.C);
						}
					} finally {
						await Promise.allSettled(pending);
						product.writer.setSnapshotWriterRuntime(null);
						saf.destroy();
						rows.clear();
						files.clear();
					}
				});
			}
		}
	}
});
