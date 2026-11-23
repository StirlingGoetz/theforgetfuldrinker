import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { R1_F, R1_P, r1Bytes } from "./r1-atdd-fixtures.ts";
import { CASE22_ID } from "./r1-case22-custody.test-helper.ts";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";

const row = readFileSync(
	join(
		process.cwd(),
		"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory/BI-B04.jsonl",
	),
	"utf8",
)
	.trim()
	.split("\n")
	.map((line) => JSON.parse(line) as R1MatrixCase)
	.find((row) => row.id === CASE22_ID)!;
assert.ok(row, "exact frozen case22 row exists");

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	for (const name of ["expo", "expo-file-system", "expo-file-system/legacy", "react-native"])
		jest.dontMock(name);
});

async function cut() {
	const scenario = createR1MatrixScenario(row);
	try {
		await scenario.arrange();
		const result = await scenario.exercise();
		await scenario.assertOutcome(result, undefined);
		const before = scenario.inspect();
		assert.equal(before.injectionCount, 1);
		assert.equal(before.effectiveFixture, "applicable-fixture");
		assert.equal(before.documents.length, 2);
		assert.equal(before.documents.find((d) => d.name === R1_F)?.bytes, r1Bytes("A"));
		assert.equal(before.documents.find((d) => d.name === `${R1_P}.json`)?.bytes, "");
		return { scenario, before, eventCount: before.acceptedEvents.length };
	} catch (error) {
		scenario.destroy();
		throw error;
	}
}

describe("R1 independently accepted case22 reconciliation (host only; no other16 credit)", () => {
	for (const name of ["no-action", "observe-only retained occupant"]) {
		test(`${name} preserves original no-mutation refusal`, async () => {
			const { scenario, before, eventCount } = await cut();
			try {
				await scenario.reopenAndRetry();
				const after = scenario.inspect();
				assert.deepEqual(after.documents, before.documents);
				assert.deepEqual(after.metadata, before.metadata);
				assert.equal(after.boundaries.find((b) => b.boundary === "retry")?.outcome, "failed");
				assert.equal(
					after.acceptedEvents
						.slice(eventCount)
						.some((e) => e.op === "set" || ["create", "write", "delete"].includes(e.op)),
					false,
				);
			} finally {
				scenario.destroy();
			}
		});
	}

	test("exact same-object custody permits real recovery then distinct B write", async () => {
		const { scenario } = await cut();
		try {
			await scenario.reopenAndRetry({ case22Mode: "custody" });
			const proof = scenario.inspect();
			assert.equal(proof.boundaries.find((b) => b.boundary === "recovery")?.outcome, "recovered");
			assert.equal(proof.boundaries.find((b) => b.boundary === "retry")?.outcome, "committed");
			assert.equal(proof.documents.find((d) => d.name === R1_F)?.bytes, r1Bytes("B"));
			assert.ok(proof.documents.some((d) => d.bytes === r1Bytes("A")));
		} finally {
			scenario.destroy();
		}
	});

	test("unknown actual inventory refuses before dependent mutation", async () => {
		const { scenario, before, eventCount } = await cut();
		try {
			await assert.rejects(
				scenario.reopenAndRetry({ case22Mode: "unknown-inventory" }),
				/permission-unavailable/,
			);
			const after = scenario.inspect();
			assert.deepEqual(after.documents, before.documents);
			assert.deepEqual(after.metadata, before.metadata);
			assert.equal(
				after.acceptedEvents
					.slice(eventCount)
					.some((e) => e.op === "set" || ["create", "write", "delete"].includes(e.op)),
				false,
			);
		} finally {
			scenario.destroy();
		}
	});
});
