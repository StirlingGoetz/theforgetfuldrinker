import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	R1_F,
	R1_P,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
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
describe("R1 repair retains cleanup authority before the next handoff", () => {
	for (const prior of [false, true]) {
		for (const fault of [
			"reject-before",
			"effect-then-throw",
			"readback-reject",
			"readback-mismatch",
		]) {
			test(`R1-TIME/repair-promoting/${prior ? "prior-A" : "first-setup"}/${fault}: no delete without acknowledgement`, async () => {
				const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
				let product = loadR1Production(saf);
				const rows = new Map<string, string>();
				let armed = false;
				let hit = 0;
				const meta = {
					get: async (key: string) => {
						const value = rows.get(key) ?? null;
						if (
							armed &&
							value &&
							key.startsWith("backup_replacement_journal:") &&
							JSON.parse(value).phase === "promoting" &&
							fault.startsWith("readback")
						) {
							hit++;
							if (fault === "readback-reject") throw new Error("R1 repair promoting read rejected");
							return null;
						}
						return value;
					},
					set: async (key: string, value: string) => {
						const target =
							armed &&
							key.startsWith("backup_replacement_journal:") &&
							JSON.parse(value).phase === "promoting";
						if (target && fault === "reject-before") {
							hit++;
							throw new Error("R1 repair promoting put rejected");
						}
						rows.set(key, value);
						if (target && fault === "effect-then-throw") {
							hit++;
							throw new Error("R1 repair promoting put rejected after effect");
						}
					},
				};
				const ports = () => ({
					filePort: product.platform.createFolderFilePort(R1_REFERENCE),
					readEntries: async () => r1Entries("B"),
					readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
					serialize: product.serializer.serializeSnapshot,
					clock: () => R1_TIMES.B,
					meta,
				});
				try {
					saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
					saf.onWriteFailure(() => saf.setUnavailable(true));
					assert.equal(
						(await product.atomicity.runSnapshotWrite(ports(), { folderReference: R1_REFERENCE }))
							.status,
						"failed",
					);
					saf.onWriteFailure(null);
					saf.setUnavailable(false);
					saf.reopen();
					product = loadR1Production(saf);
					const before = saf.snapshot();
					const mutations: string[] = [];
					saf.observe((event) => {
						if (["delete", "create", "write"].includes(event.op)) mutations.push(event.op);
					});
					armed = true;
					const replacement = new product.replacement.SnapshotReplacement(
						ports().filePort.snapshotDocuments!,
						await product.context.resolveReplacementContext(ports()),
					);
					await assert.rejects(replacement.recover());
					assert.equal(hit, 1, "exact repair checkpoint/readback boundary reached once");
					assert.deepEqual(
						mutations,
						[],
						"uncertain promoting checkpoint prevents final delete and subsequent mutation",
					);
					assert.deepEqual(saf.snapshot(), before);
					armed = false;
					saf.reopen();
					product = loadR1Production(saf);
					const fresh = new product.replacement.SnapshotReplacement(
						ports().filePort.snapshotDocuments!,
						await product.context.resolveReplacementContext(ports()),
					);
					await fresh.recover();
					assert.ok(
						saf
							.snapshot()
							.some((doc) => doc.name === R1_F && doc.bytes === r1Bytes(prior ? "A" : "B")),
					);
					assert.equal(
						rows.get("backup_last_timestamp"),
						undefined,
						"fresh recovery never refreshes time",
					);
					assert.equal(rows.get("backup_auto_configured"), undefined);
				} finally {
					product.writer.setSnapshotWriterRuntime(null);
					saf.destroy();
					rows.clear();
				}
			});
		}
	}
	for (const prior of [false, true]) {
		test(`R1-B16-B17/repair-then-replace/${prior ? "prior-A" : "first-setup"}`, async () => {
			const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
			let product = loadR1Production(saf);
			const rows = new Map<string, string>();
			const ports = () => ({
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
			});
			try {
				saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
				saf.onWriteFailure(() => saf.setUnavailable(true));
				assert.equal(
					(await product.atomicity.runSnapshotWrite(ports(), { folderReference: R1_REFERENCE }))
						.status,
					"failed",
				);
				assert.ok(saf.snapshot().some((doc) => doc.name === R1_T && doc.bytes === r1Bytes("B")));
				saf.onWriteFailure(null);
				saf.setUnavailable(false);
				saf.reopen();
				product = loadR1Production(saf);
				const result = await product.atomicity.runSnapshotWrite(ports(), {
					folderReference: R1_REFERENCE,
				});
				assert.equal(
					result.status,
					"committed",
					"recovery must reconcile owned T before new prepared handoff",
				);
				assert.ok(saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === r1Bytes("B")));
				assert.ok(
					saf
						.snapshot()
						.some((doc) => doc.name === R1_P && doc.bytes === r1Bytes(prior ? "A" : "B")),
				);
				assert.equal(
					saf.snapshot().some((doc) => doc.name === R1_T),
					false,
				);
				const ledger = [...rows.entries()].find(([key]) =>
					key.startsWith("backup_replacement_journal:"),
				);
				assert.equal(JSON.parse(ledger?.[1] ?? "{}").phase, "completed");
			} finally {
				saf.onWriteFailure(null);
				saf.setUnavailable(false);
				saf.reopen();
				product.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
				rows.clear();
			}
		});
	}
});
