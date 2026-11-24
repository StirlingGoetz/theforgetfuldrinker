import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	R1_F,
	R1_PROOF,
	R1_REFERENCE,
	R1_T,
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
	jest.dontMock("react-native");
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
});

describe("R1 same-runtime automatic writer versus mount-created change flow", () => {
	for (const otherFolder of [false, true]) {
		test(`R1-CONSUMERS-03/auto-versus-change/${otherFolder ? "different" : "same"}-grant / BI-B19,B20-R1 / R1-AC4,AC5`, async () => {
			const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
			const production = loadR1Production(saf);
			const writer = production.writer.getSnapshotWriterRuntime();
			const entered = r1Deferred<void>();
			const released = r1Deferred<void>();
			const followup = r1Deferred<void>();
			const proof = r1Deferred<void>();
			let proofDuringHold = false;
			let followupSettled = false;
			const pending: Promise<unknown>[] = [];
			const enqueue = writer.enqueue.bind(writer);
			writer.enqueue = (ports, request) => {
				if (pending.length > 0) followup.resolve();
				const work = enqueue(ports, request);
				pending.push(work);
				return work;
			};
			saf.setReadGate({ name: R1_T, entered, released });
			saf.observe((event) => {
				if (event.op === "create" && event.name === R1_PROOF) {
					proofDuringHold = true;
					proof.resolve();
				}
			});
			const meta = new Map<string, string>([
				["backup_folder_reference", JSON.stringify(R1_REFERENCE)],
				["backup_auto_configured", "1"],
			]);
			const bookkeeping = {
				get: async (key: string) => meta.get(key) ?? null,
				set: async (key: string, value: string) => {
					meta.set(key, value);
				},
			};
			const ports = {
				readEntries: async () => r1Entries("B"),
				readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
				serialize: production.serializer.serializeSnapshot,
				filePort: production.platform.createFolderFilePort(R1_REFERENCE),
				meta: bookkeeping,
				clock: () => R1_TIMES.B,
			};
			const auto = production.auto.createAutoSnapshotEnqueuer({
				...ports,
				writeQueue: { enqueue: async (job) => await job() },
			});
			let change: Promise<unknown> = Promise.resolve();
			try {
				auto.onRealSave();
				await entered.promise;
				const flow = production.change.createChangeFolderFlow({
					...ports,
					picker: {
						pickFolder: async () => ({
							granted: true,
							reference: otherFolder ? second : R1_REFERENCE,
						}),
					},
					buildFilePort: production.platform.createFolderFilePort,
					writer,
				});
				change = flow.beginChange().then((value) => {
					followupSettled = true;
					return value;
				});
				await Promise.race([followup.promise, proof.promise, change]);
				assert.equal(
					proofDuringHold,
					false,
					"no mount-created proof work may overlap active global replacement",
				);
				assert.equal(
					followupSettled,
					false,
					"a second mount queues rather than refusing its in-flight sibling's temp",
				);
			} finally {
				released.resolve();
				saf.setReadGate(null);
				await Promise.allSettled([change, ...pending]);
				production.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
				meta.clear();
			}
		});
	}
});
const second = {
	...R1_REFERENCE,
	uri: "content://r1.synthetic.documents/tree/second-grant",
	displayName: "Synthetic second folder",
};

describe("R1 current consumers over actual Android adapter", () => {
	for (const outcome of ["success", "cancel", "failure"] as const) {
		test(`R1-CONSUMERS-04/change/${outcome} / BI-B20-R1 / R1-AC2,AC5: old folder has zero provider access`, async () => {
			const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
			const production = loadR1Production(saf);
			const old = saf.snapshot();
			const oldLedger = "synthetic old-folder ledger is opaque and must stay untouched";
			const meta = new Map<string, string>([
				["backup_folder_reference", JSON.stringify(R1_REFERENCE)],
				["backup_last_timestamp", R1_TIMES.A],
				["backup_replacement_journal:synthetic-old", oldLedger],
			]);
			const oldCalls: string[] = [];
			saf.observe((event) => {
				if (event.uri.startsWith(R1_REFERENCE.uri)) oldCalls.push(event.op);
			});
			if (outcome === "failure")
				saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
			const flow = production.change.createChangeFolderFlow({
				picker: {
					pickFolder: async () =>
						outcome === "cancel" ? { granted: false } : { granted: true, reference: second },
				},
				buildFilePort: production.platform.createFolderFilePort,
				writer: production.writer.getSnapshotWriterRuntime(),
				readEntries: async () => r1Entries("B"),
				readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
				serialize: production.serializer.serializeSnapshot,
				clock: () => R1_TIMES.B,
				meta: {
					get: async (key) => meta.get(key) ?? null,
					set: async (key, value) => {
						meta.set(key, value);
					},
				},
			});
			try {
				await flow.beginChange();
				assert.deepEqual(oldCalls, [], "new-folder flow must never open old folder");
				for (const doc of old) assert.deepEqual(saf.documents.get(doc.uri), doc);
				assert.equal(meta.get("backup_replacement_journal:synthetic-old"), oldLedger);
				if (outcome === "success")
					assert.equal(
						saf
							.snapshot()
							.some(
								(doc) =>
									doc.uri.startsWith(second.uri) && doc.name === R1_F && doc.bytes === r1Bytes("B"),
							),
						true,
					);
				else assert.equal(meta.get("backup_last_timestamp"), R1_TIMES.A);
			} finally {
				production.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
				meta.clear();
			}
		});
	}
	test("R1-CONSUMERS-05/runtime-folder-bind / BI-B20-R1 / R1-AC4,AC5: active pass binds X; next pass reads Y", async () => {
		const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
		const production = loadR1Production(saf);
		const meta = new Map<string, string>([
			["backup_folder_reference", JSON.stringify(R1_REFERENCE)],
			["backup_auto_configured", "1"],
		]);
		const access: string[] = [];
		let switched = false;
		saf.observe((event) => {
			access.push(event.uri);
			if (!switched && event.op === "write" && event.name === R1_T && event.stage === "after") {
				switched = true;
				meta.set("backup_folder_reference", JSON.stringify(second));
			}
		});
		const bookkeeping = {
			get: async (key: string) => meta.get(key) ?? null,
			set: async (key: string, value: string) => {
				meta.set(key, value);
			},
		};
		const ports = {
			filePort: production.auto.createPersistedReferenceFilePort(bookkeeping),
			meta: bookkeeping,
			readEntries: async () => r1Entries("B"),
			readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
			serialize: production.serializer.serializeSnapshot,
			clock: () => R1_TIMES.B,
		};
		try {
			await production.writer.getSnapshotWriterRuntime().enqueue(ports, { folderReference: null });
			assert.equal(
				access.some((uri) => uri.startsWith(second.uri)),
				false,
				"current job must not rebind mid-pass",
			);
			assert.equal(
				saf
					.snapshot()
					.some(
						(doc) =>
							doc.uri.startsWith(R1_REFERENCE.uri) &&
							doc.name === R1_F &&
							doc.bytes === r1Bytes("B"),
					),
				true,
			);
			access.length = 0;
			await production.writer.getSnapshotWriterRuntime().enqueue(ports, { folderReference: null });
			assert.equal(
				access.some((uri) => uri.startsWith(second.uri)),
				true,
				"next queued event resolves current persisted reference",
			);
		} finally {
			production.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			meta.clear();
		}
	});
});
