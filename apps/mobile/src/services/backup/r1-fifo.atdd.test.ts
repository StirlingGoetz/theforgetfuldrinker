import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { runSnapshotWrite } from "./atomicity.ts";
import { R1_F, R1_REFERENCE, R1_TIMES, r1Deferred } from "./r1-atdd-fixtures.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";

describe("R1 narrow FIFO acceptance / real migrated SQLite", () => {
	for (const key of [
		"backup_folder_reference",
		"backup_auto_configured",
		"backup_last_timestamp",
	]) {
		for (const acknowledgement of ["exact", "mismatch", "unavailable"] as const) {
			test(`R1-TIME/FIFO-ack/${key}/${acknowledgement}: put and readback survive unrelated rollback`, async () => {
				const s = createR1Sqlite();
				const release = r1Deferred<void>();
				const opened = r1Deferred<void>();
				const keys = ["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"];
				const set = s.ports.meta.set.bind(s.ports.meta);
				const get = s.ports.meta.get.bind(s.ports.meta);
				let awaitingRead = false;
				let putCount = 0;
				let readCount = 0;
				const written: string[] = [];
				s.ports.meta.set = async (k, value) => {
					if (keys.includes(k)) written.push(k);
					await set(k, value);
					if (k === key) {
						putCount++;
						awaitingRead = true;
						throw new Error("R1-TIME FIFO primary put failure");
					}
				};
				s.ports.meta.get = async (k) => {
					if (k === key && awaitingRead) {
						awaitingRead = false;
						readCount++;
						assert.equal(s.db.isTransaction, false);
						if (acknowledgement === "unavailable") throw new Error("secondary FIFO read failure");
						if (acknowledgement === "mismatch") return null;
					}
					return await get(k);
				};
				let pending: Promise<unknown> = Promise.resolve();
				const transaction = s.writeQueue.enqueue(async () => {
					s.db.exec("BEGIN");
					s.seed("A");
					opened.resolve();
					try {
						await release.promise;
					} finally {
						s.db.exec("ROLLBACK");
					}
				});
				try {
					await opened.promise;
					const result = runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
					pending = result;
					await Promise.race([s.dispatched.promise, s.metaReached.promise]);
					const acquisitionEnqueues = s.counts().nestedEnqueues;
					assert.equal(
						acquisitionEnqueues,
						1,
						"one external acquisition queued behind the held transaction",
					);
					release.resolve();
					await transaction;
					const outcome = await result;
					assert.equal(outcome.status, acknowledgement === "exact" ? "committed" : "failed");
					if (outcome.status === "failed")
						assert.equal(outcome.cause, "R1-TIME FIFO primary put failure");
					assert.equal(putCount, 1);
					assert.equal(readCount, 1);
					assert.deepEqual(
						written,
						acknowledgement === "exact" ? keys : keys.slice(0, keys.indexOf(key) + 1),
					);
					assert.ok(s.rawOperations.every((op) => !op.transaction));
					assert.ok(
						s.rawOperations
							.filter((op) => op.key.startsWith("backup_"))
							.every((op) => op.depth === 1),
						"only protocol/bookkeeping dispatch changes; record-owned flag reads retain their direct R1 seam",
					);
					assert.equal(
						s.counts().nestedEnqueues,
						acquisitionEnqueues,
						"no additional self-dispatch inside a protocol/bookkeeping job",
					);
					await s.writeQueue.enqueue(async () => {
						s.db.exec("BEGIN");
						s.seed("C");
						s.db.exec("ROLLBACK");
					});
					assert.equal(
						await get(key),
						key === keys[0] ? JSON.stringify(R1_REFERENCE) : key === keys[1] ? "1" : R1_TIMES.B,
					);
					assert.equal(s.db.prepare("SELECT COUNT(*) AS n FROM entries").get()?.n, 0);
					await s.writeQueue.enqueue(async () => undefined);
				} finally {
					release.resolve();
					await Promise.allSettled([transaction, pending]);
					await s.destroy();
				}
			});
		}
	}
	for (const ending of ["COMMIT", "ROLLBACK", "failed-job"] as const) {
		test(`R1-FIFO-01/${ending} / BI-B13 / R1-AC4: checkpoint SQL cannot join entries transaction`, {
			timeout: 10000,
		}, async () => {
			const s = createR1Sqlite();
			const opened = r1Deferred<void>();
			const release = r1Deferred<void>();
			let product: Promise<unknown> = Promise.resolve();
			const transaction = s.writeQueue.enqueue(async () => {
				s.db.exec("BEGIN");
				s.seed("A");
				opened.resolve();
				await release.promise;
				s.db.exec(ending === "COMMIT" ? "COMMIT" : "ROLLBACK");
				if (ending === "failed-job") throw new Error("R1 entries job failed after rollback");
			});
			const settled = transaction.catch(() => undefined);
			try {
				await opened.promise;
				product = runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
				await Promise.race([s.dispatched.promise, s.metaReached.promise]);
				release.resolve();
				await settled;
				await product;
				assert.equal(
					s.rawOperations.every((op) => !op.transaction),
					true,
					"expected all protocol/bookkeeping SQL outside an unrelated open transaction",
				);
				const rows = s.db
					.prepare("SELECT key,value FROM meta WHERE key LIKE 'backup_replacement_journal:%'")
					.all();
				assert.equal(
					rows.length,
					1,
					"expected exact durable journal row after unrelated transaction settles",
				);
				assert.equal(
					s.db.prepare("SELECT COUNT(*) AS n FROM entries").get()?.n,
					ending === "COMMIT" ? 1 : 0,
				);
				await s.writeQueue.enqueue(async () => s.meta.set("r1_test_next_job", "healthy"));
				assert.equal(await s.meta.get("r1_test_next_job"), "healthy");
			} finally {
				release.resolve();
				await Promise.allSettled([settled, product]);
				await s.destroy();
			}
		});
	}
	test("R1-FIFO-02 / BI-B13,B21 / R1-AC4: setup/change bookkeeping and journal survive later rollback", async () => {
		const s = createR1Sqlite();
		try {
			s.seed("A");
			await runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
			s.db.exec("BEGIN");
			s.seed("C");
			s.db.exec("ROLLBACK");
			assert.equal(await s.meta.get("backup_last_timestamp"), R1_TIMES.B);
			assert.equal(await s.meta.get("backup_folder_reference"), JSON.stringify(R1_REFERENCE));
			assert.equal(await s.meta.get("backup_auto_configured"), "1");
			assert.equal(
				s.db
					.prepare("SELECT COUNT(*) AS n FROM meta WHERE key LIKE 'backup_replacement_journal:%'")
					.get()?.n,
				1,
				"completed ownership ledger must survive unrelated rollback",
			);
			assert.equal(
				s.rawOperations.filter((op) => op.kind === "write").every((op) => op.depth === 1),
				true,
				"every new protocol/bookkeeping SQL operation owns one outer FIFO job",
			);
		} finally {
			await s.destroy();
		}
	});
	test("R1-FIFO-03 / BI-B19 / R1-AC4: held provider never holds store FIFO", {
		timeout: 10000,
	}, async () => {
		const s = createR1Sqlite();
		const entered = r1Deferred<void>();
		const release = r1Deferred<void>();
		const original = s.ports.filePort.write;
		s.ports.filePort.write = async (name, bytes) => {
			entered.resolve();
			await release.promise;
			await original(name, bytes);
		};
		const pending = runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
		try {
			await entered.promise;
			await s.writeQueue.enqueue(async () => s.seed("C"));
			assert.equal(s.db.prepare("SELECT id FROM entries").get()?.id, "synthetic-r1-C");
			assert.equal(s.counts().depth, 0, "provider hold cannot occupy a FIFO job");
		} finally {
			release.resolve();
			await Promise.allSettled([pending]);
			await s.destroy();
		}
	});
	test("R1-FIFO-04 / BI-B13,B20-R1 / R1-AC4: raw MetaStore stays direct; no nested/self dispatch", async () => {
		const s = createR1Sqlite();
		try {
			const before = s.counts().enqueueCount;
			await s.meta.set("r1_test_raw", "direct");
			assert.equal(s.counts().enqueueCount, before, "no global raw-meta dispatch rewrite");
			await runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
			assert.equal(s.counts().nestedEnqueues, 0, "no recursive or double-wrapped queue work");
			assert.equal(
				s.rawOperations
					.filter((op) => op.kind === "write" && op.key.startsWith("backup_"))
					.every((op) => op.depth === 1),
				true,
				"protocol and setup SQL must each have one outer FIFO job",
			);
		} finally {
			await s.destroy();
		}
	});
	test("R1-FIFO-05 / BI-B13,B14 / R1-AC3,AC4: checkpoint failure stops later provider work", async () => {
		const s = createR1Sqlite();
		let checkpointAttempts = 0;
		const baseSet = s.ports.meta.set;
		s.ports.meta.set = async (key, value) => {
			if (key.startsWith("backup_replacement_journal:")) {
				checkpointAttempts++;
				throw new Error("R1 checkpoint rejected before effect");
			}
			await baseSet(key, value);
		};
		try {
			const result = await runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
			assert.equal(
				s.fileBytes.has(R1_F),
				false,
				"no final promotion after failed initial checkpoint",
			);
			assert.equal(checkpointAttempts, 1, "one initial checkpoint attempt, no recursive retries");
			assert.equal(result.status, "failed");
			await s.writeQueue.enqueue(async () => undefined);
		} finally {
			await s.destroy();
		}
	});
});
