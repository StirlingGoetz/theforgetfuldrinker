import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import { R1_F, R1_REFERENCE, R1_TIMES, r1Bytes, r1Entries } from "./r1-atdd-fixtures.ts";
import { loadR1Production, makeR1Saf } from "./r1-saf-native.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

describe("R1 actual SAF byte readback beyond decoded-text equality", () => {
	for (const variant of ["short", "different", "invalid-utf8", "trailing"] as const) {
		test(`R1-B12/raw-byte-${variant}: decoded complete B alone cannot establish success`, async () => {
			const saf = makeR1Saf([{ name: R1_F, bytes: r1Bytes("A") }]);
			const rawRead = saf.NativeFile.prototype.bytes;
			let hits = 0;
			saf.NativeFile.prototype.bytes = async function () {
				const bytes = await rawRead.call(this);
				if (this.name !== R1_F || saf.documents.get(this.uri)?.bytes !== r1Bytes("B") || hits)
					return bytes;
				hits++;
				if (variant === "short") return bytes.slice(0, -1);
				if (variant === "trailing") return new Uint8Array([...bytes, 32]);
				const changed = bytes.slice();
				changed[0] = variant === "invalid-utf8" ? 255 : 33;
				return changed;
			};
			const product = loadR1Production(saf);
			const meta = new Map<string, string>();
			try {
				const result = await product.atomicity.runSnapshotWrite(
					{
						filePort: product.platform.createFolderFilePort(R1_REFERENCE),
						readEntries: async () => r1Entries("B"),
						readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
						serialize: product.serializer.serializeSnapshot,
						clock: () => R1_TIMES.B,
						meta: {
							get: async (key) => meta.get(key) ?? null,
							set: async (key, value) => {
								meta.set(key, value);
							},
						},
					},
					{ folderReference: R1_REFERENCE },
				);
				assert.equal(hits, 1);
				assert.equal(result.status, "failed");
				assert.equal(meta.has("backup_last_timestamp"), false);
				assert.ok(saf.snapshot().some((document) => document.bytes === r1Bytes("A")));
			} finally {
				product.writer.setSnapshotWriterRuntime(null);
				saf.NativeFile.prototype.bytes = rawRead;
				saf.destroy();
				meta.clear();
			}
		});
	}
});
