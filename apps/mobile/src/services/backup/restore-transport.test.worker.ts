// One plain Node process per measured case; no Jest environment or worker IPC shim.
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { TextDecoder as ExpoTextDecoder } from "expo/src/winter/TextDecoder.ts";
import { createRestoreFlow } from "./restore-flow.ts";
import {
	BYTE_LIMIT,
	CHUNK_LIMIT,
	compatibilityRows,
	deepText,
	exactProducerByteArray,
	fixtureActivity,
	producerText,
	securityRow,
} from "./restore-security.test.helpers.ts";
import type { ResourceResult } from "./restore-security-resource.test.helpers.ts";
import {
	BoundaryFile,
	defaultTransportOptions,
	observeAccumulation,
	transport,
} from "./restore-transport.test.helpers.ts";
import { initializeFileDouble } from "./restore-transport.test.loader.mjs";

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

async function measure(): Promise<void> {
	preload.beforeBaseline =
		fixtureActivity.calls === 0 &&
		fixtureActivity.bytes === 0 &&
		transport.bytes.byteLength === 0 &&
		transport.constructs === 0 &&
		transport.opens === 0 &&
		transport.reads === 0 &&
		transport.decoderCalls === 0 &&
		transport.validateCalls === 0;
	const R0 = process.memoryUsage.rss();
	const H0 = process.resourceUsage().maxRSS * 1024;
	const start = performance.now();
	process.send?.({ type: "r2-start", R0 });
	const caseId = process.env.R2_RESOURCE_CASE as string;
	let text = producerText();
	let exactSize: number | undefined;
	let parts = [CHUNK_LIMIT];
	if (/small$/.test(caseId)) exactSize = 4096;
	if (/medium$/.test(caseId)) exactSize = 1048576;
	if (/Cminus1$/.test(caseId)) exactSize = CHUNK_LIMIT - 1;
	if (/-C$/.test(caseId)) exactSize = CHUNK_LIMIT;
	if (/Cplus1$/.test(caseId)) exactSize = CHUNK_LIMIT + 1;
	if (/Bminus1$/.test(caseId)) exactSize = BYTE_LIMIT - 1;
	if (/-B$/.test(caseId)) exactSize = BYTE_LIMIT;
	if (/Bplus1$/.test(caseId)) exactSize = BYTE_LIMIT + 1;
	if (/onebyte/.test(caseId)) parts = [1];
	if (/irregular/.test(caseId)) parts = [1, 7, 4096, 31];
	if (caseId === "native-depth5") text = deepText(5);
	if (caseId === "native-depth9") text = deepText(9);
	if (caseId === "native-wide")
		text = `{"version":1,${Array.from({ length: 4096 }, (_, n) => `"x${n}":0`).join(",")}}`;
	if (/unicode-rollover$/.test(caseId)) {
		const empty = producerText([securityRow({ notes: "" })]);
		const noteStart = empty.indexOf('"notes":""') + '"notes":"'.length;
		const prefixBytes = Buffer.byteLength(empty.slice(0, noteStart), "utf8");
		text = producerText([
			securityRow({
				notes:
					"x".repeat(CHUNK_LIMIT - 2 - prefixBytes) +
					"😀" +
					"x".repeat(CHUNK_LIMIT - 3) +
					'\uFEFF [ { \\\\ " } ]',
			}),
		]);
		if (!/irregular/.test(caseId)) parts = [1];
	}
	if (/higherror/.test(caseId)) {
		const fault = /early/.test(caseId) ? 0 : /middle/.test(caseId) ? 64 : 127;
		const tags = Array.from({ length: 128 }, (_, n) => (n >= fault ? 17 : "synthetic"));
		text = producerText([securityRow({ flavor_tags: tags as string[] })]);
	}
	if (/malformed-eof/.test(caseId)) exactSize = BYTE_LIMIT;
	if (/bom-/.test(caseId)) {
		text = `\uFEFF${text}`;
		parts = /111/.test(caseId) ? [1] : /12/.test(caseId) ? [1, 2] : [2, 1];
	}
	if (caseId === "native-empty") text = producerText([]);
	if (caseId === "native-512") text = producerText(compatibilityRows());
	let bytes =
		exactSize === undefined ? Buffer.from(text, "utf8") : exactProducerByteArray(exactSize);
	if (/malformed-eof/.test(caseId)) bytes = bytes.subarray(0, -1);
	if (/utf8-/.test(caseId))
		bytes[
			/early/.test(caseId)
				? 0
				: /middle/.test(caseId)
					? Math.floor(bytes.length / 2)
					: bytes.length - 1
		] = 0x80;
	fixtureActivity.bytes += bytes.byteLength;
	const fixtureSha256 = createHash("sha256").update(bytes).digest("hex");
	const fixtureBytes = bytes.byteLength;
	let unicodeSplits: number[] | undefined;
	if (/unicode-rollover$/.test(caseId)) {
		const fixtureView = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		unicodeSplits = [fixtureView.indexOf("😀"), fixtureView.indexOf("\uFEFF")];
	}
	transport.reset({ bytes, parts, releaseBytesOnClose: true });
	text = "";
	// Transfer the sole fixture owner to the File double before reading. Close
	// releases it after the last accumulator identity check, before decode/parse.
	bytes = new Uint8Array();
	let parseCalls = 0;
	let facts = false;
	let parsed: { entries?: unknown; exportedAt?: unknown; entryCount?: unknown } | undefined;
	const parse = JSON.parse;
	JSON.parse = (value: string) => {
		parseCalls += 1;
		parsed = parse(value);
		return parsed;
	};
	const options = defaultTransportOptions();
	const validate = options.validate;
	options.validate = (value) => {
		const result = validate(value);
		// Exact source bytes through transport/decode, then every producer fact through validation.
		const decodedHash = createHash("sha256");
		// Bound the observer's UTF8 scratch; never split an astral pair across hash updates.
		for (let cursor = 0; cursor < value.length; ) {
			let end = Math.min(cursor + CHUNK_LIMIT, value.length);
			const last = value.charCodeAt(end - 1);
			const next = value.charCodeAt(end);
			if (
				end < value.length &&
				last >= 0xd800 &&
				last <= 0xdbff &&
				next >= 0xdc00 &&
				next <= 0xdfff
			)
				end -= 1;
			decodedHash.update(value.slice(cursor, end), "utf8");
			cursor = end;
		}
		const identical = decodedHash.digest("hex") === fixtureSha256;
		facts =
			identical &&
			result.ok &&
			result.snapshot.entries === parsed?.entries &&
			result.snapshot.exportedAt === parsed?.exportedAt &&
			result.snapshot.entryCount === parsed?.entryCount &&
			JSON.stringify(result.snapshot.recordMeta) ===
				JSON.stringify({ milestone_backup_suggestion_dismissed: "1" }) &&
			result.snapshot.entryCount ===
				(caseId === "native-empty" ? 0 : caseId === "native-512" ? 512 : 1);
		parsed = undefined;
		return result;
	};
	let ok = false;
	const stopObserving = observeAccumulation();
	let accumulation: ReturnType<typeof stopObserving>;
	try {
		ok = (await createRestoreFlow(options).pickAndValidate()).outcome === "gate";
	} finally {
		JSON.parse = parse;
		accumulation = stopObserving();
	}
	const partial = {
		prohibited: transport.prohibited,
		closes: transport.closes,
		returned: transport.returned,
		badRequests: transport.badRequests,
		decoderInput: transport.decoderInput,
		decoderOutput: transport.decoderOutput,
		flushes: transport.flushes,
		reads: transport.reads,
		maxRequest: transport.maxRequest,
		eof: transport.eof,
		finalRequest: transport.finalRequest,
		countReads: transport.countReads,
		validateCalls: transport.validateCalls,
		effects: transport.effects,
	};
	const cleanup = transport.live === 0;
	transport.destroy();
	bytes = new Uint8Array();
	const H1 = process.resourceUsage().maxRSS * 1024;
	const result: ResourceResult = {
		caseId,
		R0,
		H0,
		H1,
		deltaPeakRSS: Math.max(0, H1 - R0),
		elapsed: performance.now() - start,
		ok,
		facts,
		parseCalls,
		cleanup,
		internalSchedule: null,
		fixtureSha256,
		fixtureBytes,
		unicodeSplits,
		preload,
		accumulation,
		...partial,
	};
	await new Promise<void>((sent, reject) => {
		if (!process.send) return reject(new Error("R2-RESOURCE-IPC-UNAVAILABLE"));
		process.send({ type: "r2-result", result }, (error) => (error ? reject(error) : sent()));
	});
	process.disconnect();
}

if (!process.send) throw new Error("R2-RESOURCE-IPC-UNAVAILABLE");
Object.defineProperty(globalThis, "TextDecoder", {
	configurable: true,
	writable: true,
	value: ObservedExpoDecoder,
});
// No producer, File, decoder, parser or validator call is permitted during module preload.
let readySent = false;
const originalParse = JSON.parse;
let preloadParses = 0;
JSON.parse = (...args: Parameters<typeof JSON.parse>) => {
	preloadParses += 1;
	return originalParse(...args);
};
const sdk = await initializeFileDouble();
const cachedSDK = await initializeFileDouble();
JSON.parse = originalParse;
const preload = {
	sameFile: sdk.File === BoundaryFile && sdk.File === cachedSDK.File,
	sameMode: sdk.FileMode === cachedSDK.FileMode && sdk.FileMode.ReadOnly === "r",
	beforeReady: !readySent,
	beforeBaseline: false,
	fixtureCalls: fixtureActivity.calls,
	fixtureBytes: fixtureActivity.bytes + transport.bytes.byteLength,
	constructs: transport.constructs,
	opens: transport.opens,
	reads: transport.reads,
	decoderCalls: transport.decoderCalls,
	parseCalls: preloadParses,
	validateCalls: transport.validateCalls,
};
process.once("message", (message: { type?: string }) => {
	if (message.type !== "r2-begin") throw new Error("R2-RESOURCE-PROTOCOL");
	void measure().catch(() => {
		transport.destroy();
		console.error("R2-RESOURCE-MEASUREMENT-FAILED");
		process.exitCode = 1;
		process.disconnect();
	});
});
readySent = true;
process.send({
	type: "r2-ready",
	runtime: {
		execPath: process.execPath,
		version: process.version,
		v8: process.versions.v8,
		execArgv: process.execArgv,
		typescript: process.features.typescript,
		nodeTestContext: process.env.NODE_TEST_CONTEXT ?? null,
		nodeOptions: process.env.NODE_OPTIONS ?? null,
	},
});
