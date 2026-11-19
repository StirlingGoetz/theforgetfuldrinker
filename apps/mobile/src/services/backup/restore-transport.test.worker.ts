// One plain Node process per measured case; no Jest environment or worker IPC shim.
import { performance } from "node:perf_hooks";
import { TextDecoder as ExpoTextDecoder } from "expo/src/winter/TextDecoder.ts";
import { createRestoreFlow } from "./restore-flow.ts";
import {
	BYTE_LIMIT,
	CHUNK_LIMIT,
	compatibilityRows,
	deepText,
	exactProducerBytes,
	producerText,
	securityRow,
} from "./restore-security.test.helpers.ts";
import type { ResourceResult } from "./restore-security-resource.test.helpers.ts";
import { defaultTransportOptions, transport } from "./restore-transport.test.helpers.ts";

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
	const R0 = process.memoryUsage.rss();
	const H0 = process.resourceUsage().maxRSS * 1024;
	const start = performance.now();
	process.send?.({ type: "r2-start", R0 });
	const caseId = process.env.R2_RESOURCE_CASE as string;
	let text = producerText();
	let parts = [CHUNK_LIMIT];
	if (/Bminus1$/.test(caseId)) text = exactProducerBytes(BYTE_LIMIT - 1);
	if (/-B$/.test(caseId)) text = exactProducerBytes(BYTE_LIMIT);
	if (/Bplus1$/.test(caseId)) text = exactProducerBytes(BYTE_LIMIT + 1);
	if (/onebyte/.test(caseId)) parts = [1];
	if (/irregular/.test(caseId)) parts = [1, 7, 4096, 31];
	if (caseId === "native-depth5") text = deepText(5);
	if (caseId === "native-depth9") text = deepText(9);
	if (caseId === "native-wide")
		text = `{"version":1,${Array.from({ length: 4096 }, (_, n) => `"x${n}":0`).join(",")}}`;
	if (/higherror/.test(caseId)) {
		const fault = /early/.test(caseId) ? 0 : /middle/.test(caseId) ? 64 : 127;
		const tags = Array.from({ length: 128 }, (_, n) => (n >= fault ? 17 : "synthetic"));
		text = producerText([securityRow({ flavor_tags: tags as string[] })]);
	}
	if (/malformed-eof/.test(caseId)) text = exactProducerBytes(BYTE_LIMIT).slice(0, -1);
	if (/bom-/.test(caseId)) {
		text = `\uFEFF${text}`;
		parts = /111/.test(caseId) ? [1] : /12/.test(caseId) ? [1, 2] : [2, 1];
	}
	if (caseId === "native-empty") text = producerText([]);
	if (caseId === "native-512") text = producerText(compatibilityRows());
	let bytes = new Uint8Array(Buffer.from(text, "utf8"));
	if (/utf8-/.test(caseId))
		bytes[
			/early/.test(caseId)
				? 0
				: /middle/.test(caseId)
					? Math.floor(bytes.length / 2)
					: bytes.length - 1
		] = 0x80;
	transport.reset({ bytes, parts });
	text = "";
	let parseCalls = 0;
	let facts = false;
	const parse = JSON.parse;
	JSON.parse = (value: string) => {
		parseCalls += 1;
		return parse(value);
	};
	const options = defaultTransportOptions();
	const validate = options.validate;
	options.validate = (value) => {
		const result = validate(value);
		facts =
			result.ok &&
			result.snapshot.entryCount ===
				(caseId === "native-empty" ? 0 : caseId === "native-512" ? 512 : 1);
		return result;
	};
	let ok = false;
	try {
		ok = (await createRestoreFlow(options).pickAndValidate()).outcome === "gate";
	} finally {
		JSON.parse = parse;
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
process.once("message", (message: { type?: string }) => {
	if (message.type !== "r2-begin") throw new Error("R2-RESOURCE-PROTOCOL");
	void measure().catch(() => {
		transport.destroy();
		console.error("R2-RESOURCE-MEASUREMENT-FAILED");
		process.exitCode = 1;
		process.disconnect();
	});
});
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
