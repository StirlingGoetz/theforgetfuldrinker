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
					const operations = [...s.rawOperations];
					await s.destroy();
					recordFifo({
						id: `R1-R9-N15/${key}/${outcome}/real-store`,
						entered: true,
						reached: operations.some((op) => op.kind === "write" && op.key === key) ? 1 : 0,
						operations,
						cleanup: !s.db.isOpen,
					});
					assert.equal(s.db.isOpen, false, "initial private FIFO fixture cleanup failed");
				}
			});
		}
});

import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { R1_TIMES, r1Entries } from "./r1-atdd-fixtures.ts";
import { serializeReplacementMeta } from "./replacement-context.ts";

function recordFifo(record: Record<string, unknown>) {
	if (process.env.R1_RUN9_EVIDENCE_DIR)
		appendFileSync(
			resolve(process.env.R1_RUN9_EVIDENCE_DIR, "fifo-reach.jsonl"),
			`${JSON.stringify(record)}\n`,
		);
}
describe("R1 run9 N15 real SQLite baseline/handoff/compaction FIFO", () => {
	for (const stage of ["baseline", "handoff", "compaction"])
		for (const outcome of ["COMMIT", "ROLLBACK"] as const)
			for (const marked of [false, true])
				test(`R1-R9-N15/${stage}/${outcome}/${marked ? "marked" : "raw"}/real-store`, async () => {
					const id = `R1-R9-N15/${stage}/${outcome}/${marked ? "marked" : "raw"}/real-store`;
					const s = createR1Sqlite();
					const release = r1Deferred<void>();
					const opened = r1Deferred<void>();
					const attempted = r1Deferred<void>();
					let transaction: Promise<unknown> = Promise.resolve();
					let pending: Promise<unknown> = Promise.resolve();
					const trace: Array<{
						op: string;
						key: string;
						value: string | null;
						transaction: boolean;
					}> = [];
					let reached = 0;
					const kKey = `backup_replacement_authority:${fingerprint}`;
					const cKey = "backup_last_confirmed";
					try {
						const get = s.meta.get.bind(s.meta);
						const set = s.meta.set.bind(s.meta);
						s.meta.get = async (key) => {
							const value = await get(key);
							trace.push({ op: "get", key, value, transaction: s.db.isTransaction });
							return value;
						};
						s.meta.set = async (key, value) => {
							await set(key, value);
							trace.push({ op: "set", key, value, transaction: s.db.isTransaction });
						};
						const basePorts = {
							...s.ports,
							readEntries: async () => r1Entries("A"),
							clock: () => R1_TIMES.A,
						};
						if (stage !== "baseline")
							assert.equal(
								(await runSnapshotWrite(basePorts, { folderReference: R1_REFERENCE })).status,
								"committed",
							);
						if (stage === "compaction")
							assert.equal(
								(
									await runSnapshotWrite(
										{ ...basePorts, clock: () => R1_TIMES.B },
										{ folderReference: R1_REFERENCE },
									)
								).status,
								"committed",
							);
						if (stage === "baseline") {
							await s.meta.set(
								"backup_folder_reference",
								JSON.stringify({
									...R1_REFERENCE,
									uri: `${R1_REFERENCE.uri}/old`,
									displayName: "Old",
								}),
							);
							await s.meta.set("backup_last_timestamp", R1_TIMES.A);
							await s.meta.set("backup_auto_configured", "1");
						}
						const priorK = await get(kKey);
						trace.length = 0;
						s.rawOperations.length = 0;
						const queue = {
							enqueue<T>(job: () => Promise<T>) {
								attempted.resolve();
								return s.writeQueue.enqueue(job);
							},
						};
						transaction = s.writeQueue.enqueue(async () => {
							s.db.exec("BEGIN");
							s.seed("B");
							opened.resolve();
							try {
								await release.promise;
							} finally {
								s.db.exec(outcome);
							}
						});
						await opened.promise;
						const meta = marked ? serializeReplacementMeta(s.meta, queue) : s.meta;
						const work = runSnapshotWrite(
							{ ...s.ports, meta, writeQueue: queue, clock: () => R1_TIMES.C },
							{ folderReference: R1_REFERENCE },
						);
						pending = work;
						await Promise.race([attempted.promise, work]);
						assert.equal(
							s.rawOperations.length,
							0,
							"every authority primitive waits behind the unrelated open transaction",
						);
						release.resolve();
						await transaction;
						assert.equal((await work).status, "committed");
						const privateOps = s.rawOperations.filter(
							(op) =>
								op.key === kKey ||
								op.key === cKey ||
								op.key.startsWith("backup_replacement_journal:"),
						);
						assert.ok(privateOps.length > 0);
						assert.ok(
							privateOps.every((op) => !op.transaction && op.depth === 1),
							"each primitive uses exactly one standalone FIFO job",
						);
						assert.equal(
							s.counts().nestedEnqueues,
							1,
							"only initial external dispatch, no private self-enqueue",
						);
						const authority = trace
							.filter((op) => op.key === kKey && op.op === "set")
							.map((op) => JSON.parse(op.value!));
						const confirmations = trace
							.filter((op) => op.key === cKey && op.op === "set")
							.map((op) => JSON.parse(op.value!));
						reached =
							stage === "baseline"
								? confirmations.filter((c) => c.origin === "legacy-compatible").length
								: authority.filter((k) => k.transition.kind === "handoff").length;
						assert.ok(
							reached > 0,
							`actual ${stage} private event must execute on SQLite, not just a generic initial write`,
						);
						assert.ok(authority.length > 0, "actual K mutations required");
						assert.equal(confirmations.at(-1)?.origin, "native");
						if (stage === "baseline")
							assert.deepEqual(
								confirmations.map((c) => c.origin),
								["legacy-compatible", "native"],
							);
						else {
							const finalK = authority.at(-1);
							const prior = JSON.parse(priorK!);
							assert.notEqual(prior.operation.id, finalK.operation.id);
							type ReceiptRow = {
								id: string;
								document: { name: string; uri: string; kind: string };
								content: { byteLength: number; sha256: string };
								origin: Record<string, unknown>;
							};
							const rows = (
								Array.isArray(finalK.receipts) ? finalK.receipts : Object.values(finalK.receipts)
							) as ReceiptRow[];
							const priorRows = (
								Array.isArray(prior.receipts) ? prior.receipts : Object.values(prior.receipts)
							) as ReceiptRow[];
							const rawJ = trace
								.filter((op) => op.op === "set" && op.key.startsWith("backup_replacement_journal:"))
								.at(-1)?.value;
							assert.ok(
								rawJ,
								"retention is checked against the actual last acknowledged J, not a fixture J",
							);
							const j = JSON.parse(rawJ) as import("./replacement-types.ts").ReplacementJournal;
							assert.ok(j.roles.F && j.roles.P && j.source);
							assert.notEqual(j.roles.F.uri, j.roles.P.uri);
							assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
							for (const receipt of [j.roles.F, j.roles.P, j.source]) {
								assert.ok(
									rows.some(
										(r) =>
											r.document.name === receipt.name &&
											r.document.uri === receipt.uri &&
											r.document.kind === receipt.kind &&
											r.content.sha256 === receipt.sha256 &&
											r.content.byteLength === receipt.byteLength,
									),
									"compaction retains every current F/P and referenced historical source",
								);
							}
							const retainedSource = rows.find(
								(r) => r.document.uri === j.source!.uri && r.content.sha256 === j.source!.sha256,
							)!;
							const originalSource = priorRows.find((r) => r.id === retainedSource.id);
							assert.ok(originalSource, "a new J cannot mint the carried source origin");
							assert.deepEqual(
								retainedSource,
								originalSource,
								"source receiptId/document/content/origin remain immutable",
							);
							assert.equal(finalK.transition.acceptedJ, rawJ);
							assert.equal(finalK.transition.nextJ, rawJ);
							assert.equal(finalK.transition.fromRevision, finalK.revision);
						}
						if (stage === "compaction") {
							const finalK = authority.at(-1);
							const receipts = Array.isArray(finalK.receipts)
								? finalK.receipts
								: Object.values(finalK.receipts);
							assert.ok(receipts.length <= 6, "bounded third-generation retention");
							assert.equal(finalK.transition.kind, "checkpoint");
							assert.equal(finalK.transition.targetReceiptId, null);
							assert.equal(finalK.transition.survivorReceiptId, null);
						}
						const durable = [await get(kKey), await get(cKey)];
						await s.writeQueue.enqueue(async () => {
							s.db.exec("BEGIN");
							try {
								s.db.exec("DELETE FROM entries");
							} finally {
								s.db.exec("ROLLBACK");
							}
						});
						assert.deepEqual(
							[await get(kKey), await get(cKey)],
							durable,
							"private acknowledgement survives a subsequent unrelated rollback",
						);
					} finally {
						release.resolve();
						await Promise.allSettled([transaction, pending]);
						const operations = [...s.rawOperations];
						await s.destroy();
						recordFifo({
							id,
							entered: true,
							reached,
							operations,
							trace,
							cleanup: !s.db.isOpen,
							resource: "destroyed-migrated-sqlite-and-files",
						});
						assert.equal(s.db.isOpen, false, "named SQLite cleanup failure");
					}
				});
});
