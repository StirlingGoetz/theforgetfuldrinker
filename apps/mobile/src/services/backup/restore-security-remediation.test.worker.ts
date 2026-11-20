import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { TextDecoder } from "expo/src/winter/TextDecoder.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { createRestoreFlow } from "./restore-flow.ts";
import { graphFixture } from "./restore-security-remediation.test.helpers.ts";
import { defaultTransportOptions, transport } from "./restore-transport.test.helpers.ts";
import { initializeFileDouble } from "./restore-transport.test.loader.mjs";

Object.defineProperty(globalThis, "TextDecoder", {
	value: TextDecoder,
	configurable: true,
	writable: true,
});
await initializeFileDouble();
if (!process.send) throw new Error("R2-RESOURCE-IPC-UNAVAILABLE");
process.once("message", async ({ type }: { type?: string }) => {
	if (type !== "r2-begin") throw new Error("R2-RESOURCE-PROTOCOL");
	const R0 = process.memoryUsage.rss(),
		H0 = process.resourceUsage().maxRSS * 1024,
		start = performance.now();
	process.send?.({ type: "r2-start", R0 });
	const caseId = process.env.R2_RESOURCE_CASE ?? "";
	const native = caseId.startsWith("graph-native-");
	const id = caseId.replace(/^graph-(native|direct)-/, "");
	let bytes = graphFixture(id),
		text = "";
	const fixtureBytes = bytes.byteLength,
		fixtureSha256 = createHash("sha256").update(bytes).digest("hex");
	const parse = JSON.parse;
	let parseCalls = 0,
		ok = false,
		facts = false;
	JSON.parse = (value: string) => {
		parseCalls += 1;
		return parse(value);
	};
	try {
		if (native) {
			transport.reset({ bytes, parts: [65_536], releaseBytesOnClose: true });
			bytes = new Uint8Array();
			const options = defaultTransportOptions(),
				validate = options.validate;
			options.validate = (input) => {
				const result = validate(input);
				facts =
					result.ok &&
					result.snapshot.entryCount === 1 &&
					result.snapshot.entries[0]?.flavor_tags.length === 400_000;
				return result;
			};
			ok = (await createRestoreFlow(options).pickAndValidate()).outcome === "gate";
		} else {
			text = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("utf8");
			bytes = new Uint8Array();
			const result = validateSnapshotFile(text);
			ok = result.ok;
			facts =
				result.ok &&
				result.snapshot.entryCount === 1 &&
				result.snapshot.entries[0]?.flavor_tags.length === 400_000;
		}
	} finally {
		JSON.parse = parse;
		bytes = new Uint8Array();
		text = "";
	}
	const cleanup = transport.live === 0;
	const effects = transport.effects,
		countReads = transport.countReads,
		closes = transport.closes;
	transport.destroy();
	const H1 = process.resourceUsage().maxRSS * 1024;
	const result = {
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
		fixtureBytes,
		fixtureSha256,
		effects,
		countReads,
		closes,
		internalSchedule: null,
	};
	process.send?.({ type: "r2-result", result }, () => process.disconnect());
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
