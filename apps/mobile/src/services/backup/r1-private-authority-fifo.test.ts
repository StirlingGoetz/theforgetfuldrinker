import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import { runSnapshotWrite } from "./atomicity.ts";
import { R1_REFERENCE, r1Deferred } from "./r1-atdd-fixtures.ts";
import { createR1Sqlite } from "./r1-sqlite.test-helper.ts";

const fingerprint = createHash("sha256").update(R1_REFERENCE.uri).digest("hex");
describe("R1 run9 private authority standalone FIFO / migrated SQLite", () => {
	for (const outcome of ["COMMIT", "ROLLBACK"] as const)
		for (const key of [`backup_replacement_authority:${fingerprint}`, "backup_last_confirmed"]) {
			test(`R1-R9-N15/${key}/${outcome}/real-store`, async () => {
				const s = createR1Sqlite();
				const release = r1Deferred<void>();
				const opened = r1Deferred<void>();
				let pending: Promise<unknown> = Promise.resolve();
				const held = s.writeQueue.enqueue(async () => {
					s.db.exec("BEGIN");
					s.seed("A");
					opened.resolve();
					try {
						await release.promise;
					} finally {
						s.db.exec(outcome);
					}
				});
				try {
					await opened.promise;
					const write = runSnapshotWrite(s.ports, { folderReference: R1_REFERENCE });
					pending = write;
					await s.dispatched.promise;
					assert.equal(
						s.rawOperations.length,
						0,
						"authority acquisition cannot enter another open transaction",
					);
					release.resolve();
					await held;
					assert.equal((await write).status, "committed");
					const operations = s.rawOperations.filter((op) => op.key === key);
					assert.ok(
						operations.some((op) => op.kind === "write"),
						"real native write must persist this private record",
					);
					assert.ok(
						operations.every((op) => !op.transaction && op.depth === 1),
						"every private read/write is one standalone FIFO job",
					);
					const durable = await s.meta.get(key);
					assert.ok(durable);
					await s.writeQueue.enqueue(async () => {
						s.db.exec("BEGIN");
						try {
							s.seed("C");
						} finally {
							s.db.exec("ROLLBACK");
						}
					});
					assert.equal(
						await s.meta.get(key),
						durable,
						"private acknowledgement survives unrelated rollback",
					);
					assert.equal(s.db.isTransaction, false);
					assert.equal(s.counts().nestedEnqueues, 1, "no protocol self-enqueue");
				} finally {
					release.resolve();
					await Promise.allSettled([held, pending]);
					await s.destroy();
				}
			});
		}
});
