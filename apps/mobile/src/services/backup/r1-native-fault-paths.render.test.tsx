import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import { R1_F, R1_REFERENCE, r1Bytes, r1Deferred } from "./r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import { loadR1Production, type R1FaultVariant } from "./r1-saf-native.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

describe("R1 bounded native byte-path harness proofs", () => {
	for (const variant of [
		"reject-before",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"short",
		"same-length-wrong-bytes",
		"invalid-envelope",
		"invalid-utf8",
		"trailing-garbage",
	] satisfies R1FaultVariant[]) {
		test(`byte-path/${variant}: exact bytes operation follows successful text read`, async () => {
			const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
			const product = loadR1Production(saf);
			const doc = saf.snapshot()[0]!;
			const observed: string[] = [];
			saf.observe((event) => observed.push(`${event.op}/${event.stage}/${event.uri}`));
			saf.arm({ op: "bytes", name: R1_F, uri: doc.uri, variant });
			try {
				const port = product.platform.createFolderFilePort(R1_REFERENCE).snapshotDocuments!;
				await assert.rejects(port.read(doc), /R1-native|UTF-8 readback differs/);
				assert.equal(saf.faultHits(), 1);
				assert.ok(
					observed.indexOf(`read/after/${doc.uri}`) < observed.indexOf(`bytes/before/${doc.uri}`),
				);
				assert.deepEqual(saf.snapshot(), [doc], "read fault preserves exact provider state");
				if (variant.startsWith("cut-")) {
					await assert.rejects(new saf.NativeFile(doc.uri).bytes(), /discarded continuation/);
					saf.reopen();
				}
				assert.equal(
					await port.read(doc),
					r1Bytes("A"),
					"fresh read after one-shot fault succeeds",
				);
			} finally {
				product.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
			}
		});
	}
	test("byte-path/raw-invalid-UTF8: persistent bytes retain invalid sequence rather than a replacement-string fake", async () => {
		const saf = makeR1MatrixSaf([
			{ name: R1_F, bytes: "ignored decoded shadow", rawBytes: [0xc3, 0x28] },
		]);
		const product = loadR1Production(saf);
		const doc = saf.snapshot()[0]!;
		try {
			const file = new saf.NativeFile(doc.uri);
			assert.equal(file.size, 2);
			assert.equal(await file.text(), "\ufffd(");
			assert.deepEqual(await file.bytes(), new Uint8Array([0xc3, 0x28]));
			await assert.rejects(
				product.platform.createFolderFilePort(R1_REFERENCE).snapshotDocuments!.read(doc),
				/UTF-8 readback differs/,
			);
			assert.deepEqual(saf.snapshot(), [doc]);
		} finally {
			product.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
		}
	});
	test("byte-path/between-read-race: actual provider changes after text and before raw bytes", async () => {
		const saf = makeR1MatrixSaf([{ name: R1_F, bytes: r1Bytes("A") }]);
		const product = loadR1Production(saf);
		const doc = saf.snapshot()[0]!;
		const entered = r1Deferred<void>();
		const released = r1Deferred<void>();
		let pending: Promise<string> | undefined;
		saf.setReadGate({ name: R1_F, op: "bytes", entered, released });
		try {
			pending = product.platform.createFolderFilePort(R1_REFERENCE).snapshotDocuments!.read(doc);
			// Attach a rejection observer before resolving the held call.
			const rejection = assert.rejects(pending, /UTF-8 readback differs/);
			await entered.promise;
			saf.documents.get(doc.uri)!.bytes = r1Bytes("B");
			released.resolve();
			await rejection;
			assert.ok(saf.events.some((event) => event.op === "read" && event.stage === "after"));
			assert.ok(saf.events.some((event) => event.op === "bytes" && event.stage === "after"));
		} finally {
			released.resolve();
			await Promise.allSettled(pending ? [pending] : []);
			product.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
		}
	});
});
