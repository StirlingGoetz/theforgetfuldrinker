import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fileURLToPath, URL } from "node:url";
import { BYTE_LIMIT, compatibilityRows, producerText } from "./restore-security.test.helpers.ts";
import {
	isolatedResourceCase,
	type ResourceResult,
	requireCompleteCensus,
	S1_W_TERMS,
} from "./restore-security-resource.test.helpers.ts";

await describe("R2 isolated direct byte admission", { concurrency: false }, () => {
	for (const caseId of [
		"direct-Bminus1",
		"direct-B",
		"direct-Bplus1",
		"direct-multibyte-B",
		"direct-multibyte-Bplus1",
		"direct-empty",
		"direct-512",
	]) {
		test(`R2-T16 direct text counts UTF8 before parse case=${caseId}`, async () => {
			const r = await isolatedResourceCase(
				caseId,
				[
					"--experimental-strip-types",
					fileURLToPath(new URL("./restore-security.test.worker.ts", import.meta.url)),
				],
				process.cwd(),
			);
			const expectedBytes =
				caseId === "direct-empty"
					? Buffer.byteLength(producerText([]), "utf8")
					: caseId === "direct-512"
						? Buffer.byteLength(producerText(compatibilityRows()), "utf8")
						: caseId.endsWith("Bminus1")
							? BYTE_LIMIT - 1
							: caseId.endsWith("Bplus1")
								? BYTE_LIMIT + 1
								: BYTE_LIMIT;
			assert.equal(r.fixtureBytes, expectedBytes, "R2-DIRECT-ACTUAL-UTF8-BINDING");
			assert.match(r.fixtureSha256 ?? "", /^[a-f0-9]{64}$/, "R2-DIRECT-ACTUAL-SHA256-BINDING");
			// Scalar-only receipt; no text, URI, provider message or issue tree.
			console.log("R2-RESOURCE-MEASURED", JSON.stringify(r));
			const valid = !caseId.endsWith("Bplus1");
			assert.equal(
				r.ok,
				valid,
				"R2-T16-BYTE-DECISION: multibyte Bplus1 must refuse despite fewer JS units",
			);
			assert.equal(
				r.parseCalls,
				valid ? 1 : 0,
				"R2-T16-PREPARSE: byte refusal must precede JSON.parse",
			);
			assert.equal(valid ? r.facts : true, true, "R2-T16-VALID-PRODUCER");
			assert.equal(
				[r.R0, r.H0, r.H1, r.deltaPeakRSS, r.elapsed].every((n) => Number.isFinite(n) && n >= 0),
				true,
				"R2-RES01-FINITE-METRICS",
			);
			assert.equal(r.H1 >= r.H0 && r.H1 >= r.R0, true, "R2-RES01-CONSISTENT-HIGHWATER");
			assert.equal(r.deltaPeakRSS <= 384 * 1048576, true, "R2-RES01-INCREMENTAL-TOTAL-RSS-384MIB");
			assert.equal(r.deltaPeakRSS <= 512 * 1048576, true, "R2-RES01-OUTER-RSS-512MIB");
			assert.equal(r.elapsed <= 5000, true, "R2-RES01-ELAPSED-5000MS");
			assert.equal(r.cleanup, true, "R2-RES01-CLEANUP");
			// Missing product instrumentation is an observation blocker, never a measured safety failure.
			// Full S1 V/W/scalar-issue observations remain pending; see checklist.
		});
	}
});

// Committed negative controls for the complete-census gate: every fail-closed leg
// below is planted and proven non-vacuous. These are pure synthetic results; no
// child process, measurement, or observer is involved.
type CensusSchedule = NonNullable<ResourceResult["internalSchedule"]>;

function censusCounts(mutate?: (counts: Record<string, number>) => void): Record<string, number> {
	const counts: Record<string, number> = { rowAdmission: 0 };
	for (const term of S1_W_TERMS) counts[term] = 1;
	mutate?.(counts);
	return counts;
}

function censusBaseline(
	scheduleOverrides: Partial<CensusSchedule> = {},
	resultOverrides: Partial<ResourceResult> = {},
): ResourceResult {
	return {
		caseId: "census-negative-control",
		R0: 1,
		H0: 1,
		H1: 1,
		deltaPeakRSS: 0,
		elapsed: 0,
		ok: true,
		facts: true,
		parseCalls: 1,
		cleanup: true,
		fixtureBytes: 16,
		validateCalls: 1,
		internalSchedule: {
			coverage: "synthetic",
			complete: true,
			counts: censusCounts(),
			V: 1,
			W: 14,
			totalV: 1,
			totalW: 14,
			stages: { "admission:utf8": 1, "admission:depth": 1, "decisions:parse": 1 },
			failureCounts: {},
			firstFailure: null,
			prefixes: { rows: [], tags: [] },
			exposedDirectPredicateSchemaIssues: { zodAggregateCalls: 0, created: 0, retained: 0 },
			residual: [],
			...scheduleOverrides,
		},
		...resultOverrides,
	};
}

await describe("R2 census gate negative controls", () => {
	test("baseline synthetic census passes every gate leg", () => {
		assert.doesNotThrow(() => requireCompleteCensus(censusBaseline(), "census-negative-control"));
	});

	test("incomplete census is refused", () => {
		assert.throws(
			() => requireCompleteCensus(censusBaseline({ complete: false }), "complete-false"),
			/R2-S1-CENSUS-INCOMPLETE/u,
		);
	});

	test("V total mismatch is refused", () => {
		assert.throws(
			() => requireCompleteCensus(censusBaseline({ totalV: 2 }), "total-v-mismatch"),
			/R2-S1-CENSUS-TOTAL-MISMATCH/u,
		);
	});

	test("uncensored residual class is refused", () => {
		assert.throws(
			() =>
				requireCompleteCensus(
					censusBaseline({ residual: ["preparse tail"] }),
					"uncensored-residual",
				),
			/R2-S1-CENSUS-UNCENSORED-RESIDUAL/u,
		);
	});

	test("a dropped W term breaks the independent W-term sum", () => {
		const counts = censusCounts();
		delete counts[S1_W_TERMS[0]];
		assert.throws(
			() => requireCompleteCensus(censusBaseline({ counts }), "w-term-subset"),
			/R2-S1-CENSUS-W-TERM-SUM/u,
		);
	});

	test("a refusal without a first prefix is refused", () => {
		assert.throws(
			() =>
				requireCompleteCensus(
					censusBaseline(
						{
							firstFailure: null,
							exposedDirectPredicateSchemaIssues: {
								zodAggregateCalls: 0,
								created: 0,
								retained: 1,
							},
						},
						{ ok: false },
					),
					"refusal-without-prefix",
				),
			/R2-S1-CENSUS-REFUSAL-WITHOUT-PREFIX/u,
		);
	});
});
