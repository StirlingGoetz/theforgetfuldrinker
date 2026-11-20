// Fresh Node process: modules load before readiness; input is allocated after START.
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { validateSnapshotFile } from "./restore-decisions.ts";
import {
	BYTE_LIMIT,
	compatibilityRows,
	exactProducerBytes,
	producerText,
} from "./restore-security.test.helpers.ts";
import type { ResourceResult } from "./restore-security-resource.test.helpers.ts";

if (!process.send) throw new Error("R2-RESOURCE-IPC-UNAVAILABLE");
process.once("message", (message) => {
	if ((message as { type?: string }).type !== "r2-begin") throw new Error("R2-RESOURCE-PROTOCOL");
	const R0 = process.memoryUsage.rss();
	const H0 = process.resourceUsage().maxRSS * 1024;
	const start = performance.now();
	process.send?.({ type: "r2-start", R0 });
	const caseId = process.env.R2_RESOURCE_CASE ?? "";
	let text = "";
	if (caseId === "direct-Bminus1") text = exactProducerBytes(BYTE_LIMIT - 1);
	if (caseId === "direct-B") text = exactProducerBytes(BYTE_LIMIT);
	if (caseId === "direct-Bplus1") text = exactProducerBytes(BYTE_LIMIT + 1);
	if (caseId === "direct-multibyte-B") text = exactProducerBytes(BYTE_LIMIT, true);
	if (caseId === "direct-multibyte-Bplus1") text = exactProducerBytes(BYTE_LIMIT + 1, true);
	if (caseId === "direct-empty") text = producerText([]);
	if (caseId === "direct-512") text = producerText(compatibilityRows());
	if (!text) throw new Error("R2-RESOURCE-UNKNOWN-CASE");
	const hash = createHash("sha256");
	let fixtureBytes = 0;
	for (let cursor = 0; cursor < text.length; ) {
		let end = Math.min(cursor + 65_536, text.length);
		const last = text.charCodeAt(end - 1),
			next = text.charCodeAt(end);
		if (end < text.length && last >= 0xd800 && last <= 0xdbff && next >= 0xdc00 && next <= 0xdfff)
			end -= 1;
		const chunk = text.slice(cursor, end);
		fixtureBytes += Buffer.byteLength(chunk, "utf8");
		hash.update(chunk, "utf8");
		cursor = end;
	}
	const fixtureSha256 = hash.digest("hex");
	const parse = JSON.parse;
	let parseCalls = 0;
	JSON.parse = (value: string) => {
		parseCalls += 1;
		return parse(value);
	};
	let decision: ReturnType<typeof validateSnapshotFile> | undefined;
	let facts = false;
	try {
		decision = validateSnapshotFile(text);
		// Scalar checks do not clone/serialize a second whole graph for diagnostics.
		facts =
			decision.ok &&
			decision.snapshot.entryCount ===
				(caseId === "direct-empty" ? 0 : caseId === "direct-512" ? 512 : 1);
	} finally {
		JSON.parse = parse;
		text = "";
	}
	const ok = decision?.ok === true;
	decision = undefined;
	const H1 = process.resourceUsage().maxRSS * 1024;
	const result: ResourceResult = {
		caseId,
		fixtureBytes,
		fixtureSha256,
		R0,
		H0,
		H1,
		deltaPeakRSS: Math.max(0, H1 - R0),
		elapsed: performance.now() - start,
		ok,
		facts,
		parseCalls,
		cleanup: true,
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
