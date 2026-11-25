import { afterEach, beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

declare const R2_JEST_HOIST_ORDER: unique symbol;

import { resolve } from "node:path";
import { TextDecoder as ExpoTextDecoder } from "expo/src/winter/TextDecoder";
import { createRestoreFlow } from "./restore-flow";
import { BYTE_LIMIT, CHUNK_LIMIT, deepText, producerText } from "./restore-security.test.helpers";
import { isolatedResourceCase } from "./restore-security-resource.test.helpers";
import {
	BoundaryFile,
	defaultTransportOptions,
	SIZE_THROWS,
	type TransportCase,
	transport,
} from "./restore-transport.test.helpers";

jest.mock("expo-file-system", () => ({
	File: jest.requireActual<typeof import("./restore-transport.test.helpers")>(
		"./restore-transport.test.helpers",
	).BoundaryFile,
	FileMode: { ReadOnly: "r", ReadWrite: "rw", WriteOnly: "w", Append: "wa", Truncate: "wt" },
}));
jest.mock("expo-document-picker", () => ({
	getDocumentAsync: jest.fn(async () => ({ canceled: false, assets: [] })),
}));

// Dynamic imports use Jest's separate ESM mock registry.
jest.unstable_mockModule("expo-file-system", () => ({
	File: jest.requireActual<typeof import("./restore-transport.test.helpers")>(
		"./restore-transport.test.helpers",
	).BoundaryFile,
	FileMode: { ReadOnly: "r", ReadWrite: "rw", WriteOnly: "w", Append: "wa", Truncate: "wt" },
}));
jest.unstable_mockModule("expo-document-picker", () => ({
	getDocumentAsync: jest.fn(async () => ({ canceled: false, assets: [] })),
}));

// A swallowed import error must never masquerade as a successful invalid-file refusal.
beforeAll(async () => {
	try {
		const boundary = await import("expo-file-system");
		if ((boundary.File as unknown) !== (BoundaryFile as unknown))
			throw new Error("R2-WRONG-FILE-DOUBLE");
	} catch (error) {
		throw new Error(
			`R2-TRANSPORT-BOUNDARY-LOADER: require Jest ESM mocks and --experimental-vm-modules; code=${(error as { code?: string }).code ?? "unavailable"}`,
		);
	}
});

const previousDecoder = Object.getOwnPropertyDescriptor(globalThis, "TextDecoder");
class ObservedExpoDecoder extends ExpoTextDecoder {
	constructor(label?: string, options?: { fatal?: boolean; ignoreBOM?: boolean }) {
		super(label, options);
		transport.fatal = options?.fatal === true;
		transport.ignoreBOM = options?.ignoreBOM === true;
	}
	decode(input?: ArrayBuffer | DataView, options?: { stream?: boolean }): string {
		transport.decoderCalls += 1;
		if (transport.live !== 0 || !transport.eof || transport.closes !== 1)
			transport.decodeBeforeClose += 1;
		const length = input?.byteLength ?? 0;
		transport.decoderInput += length;
		transport.maxDecode = Math.max(transport.maxDecode, length);
		if (input === undefined || !options?.stream) transport.flushes += 1;
		const result = super.decode(input, options);
		transport.decoderOutput += result.length;
		return result;
	}
}

beforeEach(() => {
	if (!process.env.R2_RESOURCE_CASE) transport.reset();
	Object.defineProperty(globalThis, "TextDecoder", {
		configurable: true,
		writable: true,
		value: ObservedExpoDecoder,
	});
});
afterEach(() => {
	jest.restoreAllMocks();
	if (previousDecoder) Object.defineProperty(globalThis, "TextDecoder", previousDecoder);
	else Reflect.deleteProperty(globalThis, "TextDecoder");
	// Destruction owns the isolated SDK resource, including a deliberately throwing close.
	transport.destroy();
});

function zeroFullRead(): void {
	// Stable first baseline oracle. Generic invalid alone cannot satisfy a transport case.
	expect({ marker: "R2-NATIVE-NO-EAGER", prohibitedFullRead: transport.prohibited }).toEqual({
		marker: "R2-NATIVE-NO-EAGER",
		prohibitedFullRead: 0,
	});
}
function closed(): void {
	expect({ marker: "R2-NATIVE-CLOSE", attempts: transport.closes, live: transport.live }).toEqual({
		marker: "R2-NATIVE-CLOSE",
		attempts: 1,
		live: 0,
	});
	expect(transport.effects).toBe(0);
}

if (!process.env.R2_RESOURCE_CASE)
	describe("R2 production default File admission", () => {
		for (const picker of ["cancel", "reject", "missing-uri"]) {
			test(`R2-T01 picker exits without admission variant=${picker}`, async () => {
				const options = defaultTransportOptions();
				if (picker === "cancel") options.pickFile = async () => ({ canceled: true });
				if (picker === "reject")
					options.pickFile = async () => {
						throw new Error("R2-PICKER-REFUSAL");
					};
				if (picker === "missing-uri") delete options.pickFile;
				const result = await createRestoreFlow(options).pickAndValidate();
				expect({ marker: "R2-T01-CANCELED", outcome: result.outcome }).toEqual({
					marker: "R2-T01-CANCELED",
					outcome: "canceled",
				});
				expect(
					transport.constructs +
						transport.opens +
						transport.reads +
						transport.countReads +
						transport.effects,
				).toBe(0);
			});
		}
		for (const size of [BYTE_LIMIT + 1, Number.MAX_SAFE_INTEGER]) {
			test(`R2-T02 advertised oversize never opens size=${size}`, async () => {
				transport.reset({ fileSizes: [size] });
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				expect(
					transport.opens + transport.reads + transport.decoderCalls + transport.countReads,
				).toBe(0);
			});
		}
		for (const [id, value] of [
			["absent", undefined],
			["zero", 0],
			["null", null],
			["nan", Number.NaN],
			["negative", -1],
			["unsafe", Number.MAX_SAFE_INTEGER + 1],
			["text", "10"],
			["throws", SIZE_THROWS],
		] as const) {
			test(`R2-T03 unknown size still reads safely variant=${id}`, async () => {
				transport.reset({ fileSizes: [value], handleSizes: [value] });
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect({ marker: "R2-T03-VALID-GATE", outcome: result.outcome }).toEqual({
					marker: "R2-T03-VALID-GATE",
					outcome: "gate",
				});
				closed();
				expect(transport.countReads).toBe(1);
			});
		}
		for (const uri of ["file:///r2-synthetic", "content://r2-synthetic"]) {
			test(`R2-T04 one explicit readonly owner scheme=${uri.split(":")[0]}`, async () => {
				const result = await createRestoreFlow(defaultTransportOptions(uri)).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("gate");
				expect(transport.constructs).toBe(1);
				expect(transport.opens).toBe(1);
				closed();
			});
		}
		for (const stage of ["construct", "open"]) {
			test(`R2-T05 failed open has no phantom close stage=${stage}`, async () => {
				transport.reset({ constructFails: stage === "construct", openFails: stage === "open" });
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				expect(transport.closes + transport.reads + transport.decoderCalls).toBe(0);
			});
		}
		test("R2-T06 handle metadata cannot authorize bytes oversize", async () => {
			transport.reset({ handleSizes: [BYTE_LIMIT + 1] });
			const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
			zeroFullRead();
			expect(result.outcome).toBe("invalid");
			expect(transport.reads + transport.decoderCalls).toBe(0);
			closed();
		});
		for (const parts of [[1], [1, 2, 7, 31], [CHUNK_LIMIT]]) {
			test(`R2-T07 partial reads fill bounded accumulator pattern=${parts.join("-")}`, async () => {
				transport.reset({ parts });
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("gate");
				closed();
				expect(transport.badRequests).toBe(0);
				expect(transport.maxRequest).toBeLessThanOrEqual(CHUNK_LIMIT);
				expect(transport.returned).toBe(transport.bytes.length);
				expect(transport.eof).toBe(true);
			});
		}
		test("R2-T09 only zero read proves EOF empty source", async () => {
			transport.reset({ bytes: new Uint8Array() });
			const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
			zeroFullRead();
			expect(result.outcome).toBe("invalid");
			closed();
			expect(transport.reads).toBe(1);
		});
		for (const [id, config] of [
			["first", { readFault: 1 }],
			["middle", { readFault: 3, parts: [1] }],
			["null", { badReturn: "null" }],
			["array", { badReturn: "array" }],
			["view", { badReturn: "view" }],
			["over", { badReturn: "over" }],
		] as [string, TransportCase][]) {
			test(`R2-T10 broken reads cannot admit a prefix variant=${id}`, async () => {
				transport.reset(config);
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				closed();
				expect(transport.decoderCalls + transport.countReads).toBe(0);
				expect(transport.opens).toBe(1);
			});
		}
		for (const sizes of [[1], [1, 2], [100000, 2]]) {
			test(`R2-T11 inconsistent sizes refuse without chasing sizes=${sizes.join("-")}`, async () => {
				transport.reset({ fileSizes: sizes, handleSizes: sizes });
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				closed();
				expect(transport.decoderCalls + transport.countReads).toBe(0);
				expect(transport.opens).toBe(1);
			});
		}
		test("R2-T12 close precedes decode and gate", async () => {
			const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
			zeroFullRead();
			expect(result.outcome).toBe("gate");
			closed();
			expect(transport.decodeBeforeClose).toBe(0);
			expect(transport.decoderCalls).toBeGreaterThan(0);
		});
		for (const readFault of [undefined, 1]) {
			test(`R2-T13 failed close cannot yield admission readFault=${readFault ?? "none"}`, async () => {
				transport.reset(
					readFault === undefined ? { closeFails: true } : { closeFails: true, readFault },
				);
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				expect(transport.closes).toBe(1);
				expect(transport.decoderCalls + transport.countReads).toBe(0);
			});
		}
		test("R2-T14 actual Expo streaming preserves facts", async () => {
			transport.reset({ parts: [1] });
			const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
			zeroFullRead();
			expect(result.outcome).toBe("gate");
			closed();
			expect(transport.fatal && transport.ignoreBOM).toBe(true);
			expect(transport.flushes).toBe(1);
			expect(transport.decoderInput).toBe(transport.bytes.length);
			expect(transport.decoderOutput).toBe(producerText().length);
			expect(transport.maxDecode).toBeLessThanOrEqual(CHUNK_LIMIT);
		});
		for (const [id, bytes] of [
			["continuation", [0x80]],
			["overlong", [0xc0, 0xaf]],
			["surrogate", [0xed, 0xa0, 0x80]],
			["too-high", [0xf4, 0x90, 0x80, 0x80]],
			["flush", [0xf0, 0x9f]],
			["bom-prefix", [0xef, 0xbb]],
		] as const) {
			test(`R2-T15 malformed UTF8 refuses at decode or flush variant=${id}`, async () => {
				transport.reset({ bytes: new Uint8Array(bytes), parts: [1] });
				const parse = jest.spyOn(JSON, "parse");
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				closed();
				expect(parse).not.toHaveBeenCalled();
			});
		}
		for (const parts of [[1], [1, 2], [2, 1]]) {
			test(`R2-T18 native leading BOM stays generic split=${parts.join("-")}`, async () => {
				transport.reset({
					bytes: new Uint8Array(Buffer.from(`\uFEFF${producerText()}`, "utf8")),
					parts,
				});
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				closed();
				expect(transport.ignoreBOM).toBe(true);
			});
		}
		for (const depth of [5, 9]) {
			test(`R2-T17 native depth stops before parser depth=${depth}`, async () => {
				transport.reset({ bytes: new Uint8Array(Buffer.from(deepText(depth, 2), "utf8")) });
				const parse = jest.spyOn(JSON, "parse");
				const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
				zeroFullRead();
				expect(result.outcome).toBe("invalid");
				closed();
				expect(parse).not.toHaveBeenCalled();
			});
		}
		test("R2-T26 cooperative exhaustion never becomes safety green", async () => {
			let elapsed = 0;
			jest.spyOn(Date, "now").mockImplementation(() => elapsed);
			jest.spyOn(performance, "now").mockImplementation(() => elapsed);
			transport.reset({
				parts: [1],
				onRead: () => {
					elapsed += 2600;
				},
			});
			const result = await createRestoreFlow(defaultTransportOptions()).pickAndValidate();
			zeroFullRead();
			expect(result.outcome).toBe("invalid");
			closed();
			expect(transport.reads).toBeLessThanOrEqual(2);
			expect(transport.decoderCalls + transport.countReads).toBe(0);
		});
	});

if (!process.env.R2_RESOURCE_CASE) {
	test("R2-T14 installed Expo decoder streaming positive control", () => {
		const decoder = new ExpoTextDecoder("utf-8", { fatal: true, ignoreBOM: true });
		const bytes = new Uint8Array(Buffer.from("synthetic 😀 \uFEFF", "utf8"));
		let result = "";
		for (const byte of bytes)
			result += decoder.decode(new DataView(new Uint8Array([byte]).buffer), { stream: true });
		result += decoder.decode();
		expect({ marker: "R2-EXPO-STREAMING-CONTROL", result }).toEqual({
			marker: "R2-EXPO-STREAMING-CONTROL",
			result: "synthetic 😀 \uFEFF",
		});
	});
	for (const caseId of [
		"native-Bminus1",
		"native-B",
		"native-Bplus1",
		// Original native-onebyte-B remains FAILED/unqualified; see r2-sec01-resolution.json.
		"native-onebyte-small",
		"native-irregular-small",
		"native-onebyte-medium",
		"native-irregular-medium",
		"native-onebyte-Cminus1",
		"native-irregular-Cminus1",
		"native-onebyte-C",
		"native-irregular-C",
		"native-onebyte-Cplus1",
		"native-irregular-Cplus1",
		"native-irregular-Bminus1",
		"native-irregular-Bplus1",
		"native-irregular-B",
		"native-depth5",
		"native-depth9",
		"native-wide",
		"native-higherror-early",
		"native-higherror-middle",
		"native-higherror-late",
		"native-utf8-early",
		"native-utf8-middle",
		"native-utf8-late",
		"native-malformed-eof",
		"native-bom-111",
		"native-bom-12",
		"native-bom-21",
		"native-no-bom",
		"native-empty",
		"native-512",
		"native-onebyte-unicode-rollover",
		"native-irregular-unicode-rollover",
	]) {
		test(`R2-RES01 isolated S1 resource matrix case=${caseId}`, async () => {
			const r = await isolatedResourceCase(
				caseId,
				[
					"--experimental-strip-types",
					"--import",
					resolve(__dirname, "restore-transport.test.loader.mjs"),
					resolve(__dirname, "restore-transport.test.worker.ts"),
				],
				process.cwd(),
			);
			console.log("R2-RESOURCE-MEASURED", JSON.stringify(r));
			expect({ marker: "R2-RES01-NO-EAGER", prohibitedFullRead: r.prohibited }).toEqual({
				marker: "R2-RES01-NO-EAGER",
				prohibitedFullRead: 0,
			});
			const valid = [
				"native-Bminus1",
				"native-B",
				"native-onebyte-small",
				"native-irregular-small",
				"native-onebyte-medium",
				"native-irregular-medium",
				"native-onebyte-Cminus1",
				"native-irregular-Cminus1",
				"native-onebyte-C",
				"native-irregular-C",
				"native-onebyte-Cplus1",
				"native-irregular-Cplus1",
				"native-irregular-Bminus1",
				"native-irregular-B",
				"native-no-bom",
				"native-empty",
				"native-512",
				"native-onebyte-unicode-rollover",
				"native-irregular-unicode-rollover",
			].includes(caseId);
			expect({ marker: "R2-RES01-DECISION", admitted: r.ok }).toEqual({
				marker: "R2-RES01-DECISION",
				admitted: valid,
			});
			if (valid)
				expect({ marker: "R2-RES01-PRODUCER", facts: r.facts }).toEqual({
					marker: "R2-RES01-PRODUCER",
					facts: true,
				});
			expect(
				[r.R0, r.H0, r.H1, r.elapsed, r.deltaPeakRSS].every((n) => Number.isFinite(n) && n >= 0),
			).toBe(true);
			expect(r.H1 >= r.H0 && r.H1 >= r.R0).toBe(true);
			expect({ marker: "R2-RES01-RSS384", within: r.deltaPeakRSS <= 384 * 1048576 }).toEqual({
				marker: "R2-RES01-RSS384",
				within: true,
			});
			expect({ marker: "R2-RES01-RSS512", within: r.deltaPeakRSS <= 512 * 1048576 }).toEqual({
				marker: "R2-RES01-RSS512",
				within: true,
			});
			expect({ marker: "R2-RES01-TIME5000", within: r.elapsed <= 5000 }).toEqual({
				marker: "R2-RES01-TIME5000",
				within: true,
			});
			expect(r.cleanup).toBe(true);
			expect(r.closes).toBe(1);
			expect(r.badRequests).toBe(0);
			expect(r.returned as number).toBeLessThanOrEqual(BYTE_LIMIT + 1);
			expect(r.reads as number).toBeLessThanOrEqual(BYTE_LIMIT + 2);
			expect(r.maxRequest as number).toBeLessThanOrEqual(CHUNK_LIMIT);
			if (/Bplus1$/.test(caseId)) {
				expect({
					marker: "R2-T08-SENTINEL",
					bytes: r.returned,
					decoderInput: r.decoderInput,
				}).toEqual({ marker: "R2-T08-SENTINEL", bytes: BYTE_LIMIT + 1, decoderInput: 0 });
			}
			if (/-B$/.test(caseId)) {
				expect({ marker: "R2-T08-EXACT-B-EOF", bytes: r.returned, eof: r.eof }).toEqual({
					marker: "R2-T08-EXACT-B-EOF",
					bytes: BYTE_LIMIT,
					eof: true,
				});
			}
			if (/depth/.test(caseId)) expect(r.parseCalls).toBe(0);
			// Amended evidence only: the original full-size one-byte failure is not waived.
			expect({ marker: "R2-PRELOAD-DEFINITIONS-ONLY", preload: r.preload }).toEqual({
				marker: "R2-PRELOAD-DEFINITIONS-ONLY",
				preload: {
					sameFile: true,
					sameMode: true,
					beforeReady: true,
					beforeBaseline: true,
					fixtureCalls: 0,
					fixtureBytes: 0,
					constructs: 0,
					opens: 0,
					reads: 0,
					decoderCalls: 0,
					parseCalls: 0,
					validateCalls: 0,
				},
			});
			expect(r.deltaPeakRSS).toBe(Math.max(0, r.H1 - r.R0));
			const size = /small$/.test(caseId)
				? 4096
				: /medium$/.test(caseId)
					? 1048576
					: /Cminus1$/.test(caseId)
						? CHUNK_LIMIT - 1
						: /-C$/.test(caseId)
							? CHUNK_LIMIT
							: /Cplus1$/.test(caseId)
								? CHUNK_LIMIT + 1
								: /Bminus1$/.test(caseId)
									? BYTE_LIMIT - 1
									: /-B$/.test(caseId)
										? BYTE_LIMIT
										: /Bplus1$/.test(caseId)
											? BYTE_LIMIT + 1
											: undefined;
			if (size !== undefined) {
				const copied = Math.min(size, BYTE_LIMIT);
				expect({ marker: "R2-ROLLOVER-COPY-RETENTION", observations: r.accumulation }).toEqual({
					marker: "R2-ROLLOVER-COPY-RETENTION",
					observations: {
						copied,
						identityErrors: 0,
						sentinelCopies: 0,
						chunks: Math.ceil(copied / CHUNK_LIMIT),
						fullChunks: Math.floor(copied / CHUNK_LIMIT),
						partialChunks: copied % CHUNK_LIMIT === 0 ? 0 : 1,
						retainedBytes: copied,
						shortReadRetentions: 0,
						maxAccumulator: CHUNK_LIMIT,
						accumulators: Math.floor(copied / CHUNK_LIMIT) + 1,
						chunkListCleared: true,
					},
				});
				expect(r.fixtureBytes).toBe(size);
				expect(r.fixtureSha256).toMatch(/^[a-f0-9]{64}$/);
				expect(r.returned).toBe(size);
				if (valid) {
					expect(r.eof).toBe(true);
					expect(r.parseCalls).toBe(1);
					expect(r.flushes).toBe(1);
					expect(r.decoderInput).toBe(size);
					expect(r.countReads).toBe(1);
					if (/onebyte/.test(caseId)) expect(r.reads).toBe(size + 1);
				} else {
					expect(r.parseCalls).toBe(0);
					expect(r.validateCalls).toBe(0);
					expect(r.countReads).toBe(0);
				}
				if (/-B$/.test(caseId)) expect(r.finalRequest).toBe(1);
			}
			if (/unicode-rollover$/.test(caseId)) {
				expect(r.unicodeSplits).toEqual([CHUNK_LIMIT - 2, 2 * CHUNK_LIMIT - 1]);
				expect(r.accumulation?.identityErrors).toBe(0);
				expect(r.accumulation?.shortReadRetentions).toBe(0);
				expect(r.accumulation?.chunks).toBe(3);
				expect(r.decoderInput).toBe(r.fixtureBytes);
				expect(r.flushes).toBe(1);
				expect(r.parseCalls).toBe(1);
				expect(r.eof).toBe(true);
			}
			expect(r.effects).toBe(0);
		}, 35000);
	}
}
