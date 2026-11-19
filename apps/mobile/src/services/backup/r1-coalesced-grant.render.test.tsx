import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	R1_F,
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
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

describe("R1 selected-grant truth when a follow-up already exists", () => {
	test("R1-CONSUMERS-03/queued-auto-before-change: committed must prove the selected grant", async () => {
		const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
		const product = loadR1Production(saf);
		const writer = product.writer.getSnapshotWriterRuntime();
		const entered = r1Deferred<void>();
		const released = r1Deferred<void>();
		const thirdEnqueued = r1Deferred<void>();
		const enqueue = writer.enqueue.bind(writer);
		let count = 0;
		writer.enqueue = (ports, request) => {
			if (++count === 3) thirdEnqueued.resolve();
			return enqueue(ports, request);
		};
		const reference = {
			...R1_REFERENCE,
			uri: "content://r1.synthetic.documents/tree/requested-grant",
			displayName: "Requested grant",
		};
		const rows = new Map<string, string>([
			["backup_folder_reference", JSON.stringify(R1_REFERENCE)],
			["backup_auto_configured", "1"],
		]);
		const ports = {
			filePort: product.platform.createFolderFilePort(R1_REFERENCE),
			readEntries: async () => r1Entries("B"),
			readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
			serialize: product.serializer.serializeSnapshot,
			clock: () => R1_TIMES.B,
			meta: {
				get: async (key: string) => rows.get(key) ?? null,
				set: async (key: string, value: string) => {
					rows.set(key, value);
				},
			},
		};
		const pending: Promise<unknown>[] = [];
		saf.setReadGate({ name: R1_T, entered, released });
		try {
			const active = writer.enqueue(ports, { folderReference: null });
			pending.push(active);
			await entered.promise;
			const queuedAuto = writer.enqueue(ports, { folderReference: null });
			pending.push(queuedAuto);
			const flow = product.change.createChangeFolderFlow({
				...ports,
				writer,
				buildFilePort: product.platform.createFolderFilePort,
				picker: { pickFolder: async () => ({ granted: true, reference }) },
			});
			const change = flow.beginChange();
			pending.push(change);
			await thirdEnqueued.promise;
			released.resolve();
			assert.equal((await active).status, "committed");
			assert.equal((await queuedAuto).status, "committed");
			const result = await change;
			if (result.arm === "committed") {
				assert.ok(
					saf
						.snapshot()
						.some(
							(doc) =>
								doc.uri.startsWith(reference.uri) &&
								doc.name === R1_F &&
								doc.bytes === r1Bytes("B"),
						),
					"committed change must have an established snapshot in its selected grant",
				);
				assert.equal(rows.get("backup_folder_reference"), JSON.stringify(reference));
			}
			assert.equal(
				result.arm,
				"failed-held",
				"an unexecuted different-grant setup is not a commit",
			);
			const retry = flow.beginChange();
			pending.push(retry);
			assert.equal(
				(await retry).arm,
				"committed",
				"a fresh manual action can use its selected grant",
			);
			assert.ok(
				saf
					.snapshot()
					.some(
						(doc) =>
							doc.uri.startsWith(reference.uri) && doc.name === R1_F && doc.bytes === r1Bytes("B"),
					),
			);
			assert.equal(rows.get("backup_folder_reference"), JSON.stringify(reference));
		} finally {
			released.resolve();
			saf.setReadGate(null);
			await Promise.allSettled(pending);
			product.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			rows.clear();
		}
	});
});
