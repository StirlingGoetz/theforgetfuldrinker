import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	RESTORE_GENERIC_REASON_KEY,
	RESTORE_VERSION_REASON_KEY,
	validateSnapshotFile,
} from "./restore-decisions.ts";
import { producerText, securityRow } from "./restore-security.test.helpers.ts";
import { GRAPH_CASES } from "./restore-security-remediation.test.helpers.ts";
import { isolatedResourceCase } from "./restore-security-resource.test.helpers.ts";

await describe("R2 dense graph regression", { concurrency: false }, () => {
	for (const path of ["direct", "native"])
		for (const id of GRAPH_CASES) {
			test(`R2-DENSE bounded graph path=${path} case=${id}`, async () => {
				const caseId = `graph-${path}-${id}`;
				const r = await isolatedResourceCase(
					caseId,
					[
						"--experimental-strip-types",
						"--import",
						fileURLToPath(new URL("./restore-transport.test.loader.mjs", import.meta.url).href),
						fileURLToPath(
							new URL("./restore-security-remediation.test.worker.ts", import.meta.url).href,
						),
					],
					process.cwd(),
				);
				console.log("R2-RESOURCE-MEASURED", JSON.stringify(r));
				const valid = id === "valid-tags";
				assert.equal(r.ok, valid, "R2-DENSE-DECISION");
				if (valid) assert.equal(r.facts, true, "R2-DENSE-UNCAPPED-TAGS");
				assert.equal(r.cleanup, true, "R2-DENSE-CLEANUP");
				assert.equal(r.effects, 0, "R2-DENSE-ZERO-EFFECTS");
				assert.equal(r.countReads, path === "native" && valid ? 1 : 0, "R2-DENSE-COUNT-GATE");
				assert.equal(r.closes, path === "native" ? 1 : 0, "R2-DENSE-ONE-CLOSE");
				assert.equal(r.parseCalls, valid ? 1 : 0, "R2-DENSE-PREPARSE");
				assert.ok(
					[r.R0, r.H0, r.H1, r.deltaPeakRSS, r.elapsed].every((n) => Number.isFinite(n) && n >= 0),
					"R2-DENSE-FINITE",
				);
				assert.ok(r.H1 >= r.H0 && r.H1 >= r.R0, "R2-DENSE-HIGHWATER");
				assert.equal(r.deltaPeakRSS, Math.max(0, r.H1 - r.R0), "R2-DENSE-DELTA");
				assert.ok(r.deltaPeakRSS <= 384 * 1048576, "R2-DENSE-RSS384");
				assert.ok(r.deltaPeakRSS <= 512 * 1048576, "R2-DENSE-RSS512");
				assert.ok(r.elapsed <= 5000, "R2-DENSE-TIME5000");
				assert.match(r.fixtureSha256 ?? "", /^[a-f0-9]{64}$/, "R2-DENSE-FIXTURE-HASH");
				if (!id.startsWith("tags-") && !valid)
					assert.equal(r.fixtureBytes, 33554432, "R2-DENSE-EXACT-B");
			});
		}
});
await describe("R2 large syntax and precedence compatibility", () => {
	const padding = " ".repeat(1_048_576);
	const base = producerText([securityRow({ notes: 'é😀\uFEFF [\\"]' })]);
	const cases: Array<[string, string, "valid" | "generic" | "version"]> = [
		["producer", base + padding, "valid"],
		["escaped-key", base.replace('"version":1', '"vers\\u0069on":1') + padding, "valid"],
		["numeric-one", base.replace('"version":1', '"version":1.0e0') + padding, "valid"],
		[
			"duplicate-version-last-one",
			base.replace('"version":1', '"version":2,"version":1') + padding,
			"valid",
		],
		[
			"duplicate-version-last-two",
			base.replace('"version":1', '"version":1,"version":2') + padding,
			"version",
		],
		["unsupported-bad-keys", `{"bad":[],"version":2}${padding}`, "version"],
		["missing-version", `{"entries":[]}${padding}`, "generic"],
		["malformed-unsupported", `{"version":2,}${padding}`, "generic"],
		[
			"wrong-order",
			base.replace(
				'"format":"forgetfuldrinker-backup","version":1',
				'"version":1,"format":"forgetfuldrinker-backup"',
			) + padding,
			"generic",
		],
		[
			"duplicate-discarded-dense",
			base.replace('"entries":[', `"entries":[${"{},".repeat(100_001)}{}],"entries":[`) + padding,
			"valid",
		],
		[
			"duplicate-row-field",
			base.replace('"notes":', `"notes":{${'"x":0,'.repeat(100_001)}"end":0},"notes":`) + padding,
			"valid",
		],
		["invalid-number", base.replace('"version":1', '"version":01') + padding, "generic"],
	];
	for (const [id, text, expected] of cases)
		test(`R2-SHAPE compatibility ${id}`, () => {
			const r = validateSnapshotFile(text);
			if (expected === "valid") {
				assert.equal(r.ok, true);
				if (r.ok) assert.equal(r.snapshot.entries[0]?.notes, 'é😀\uFEFF [\\"]');
			} else
				assert.deepEqual(r, {
					ok: false,
					reasonKey:
						expected === "version" ? RESTORE_VERSION_REASON_KEY : RESTORE_GENERIC_REASON_KEY,
				});
		});
});
