import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { ACCEPTED16 } from "./r1-accepted16-bindings.test-helper.ts";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	for (const name of ["expo", "expo-file-system", "expo-file-system/legacy", "react-native"])
		jest.dontMock(name);
});

describe("R1 exact accepted16 custody reconciliation (host only)", () => {
	for (const binding of ACCEPTED16) {
		const bi = binding.id.split("/")[0]!.replace("R1-", "BI-");
		const rows = readFileSync(
			join(
				process.cwd(),
				"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
				`${bi}.jsonl`,
			),
			"utf8",
		)
			.trim()
			.split("\n")
			.map((line) => JSON.parse(line) as R1MatrixCase);
		const row = rows.find((r) => r.id === binding.id);
		assert.ok(row);
		for (const mode of [
			"retained-occupant",
			"unknown-inventory",
			"custody-unknown-inventory",
			"alias",
			"duplicate",
			"wrong-identity",
			"partial-list",
			"changed-known-copy",
			"custody",
		] as const)
			test(`${binding.index} ${binding.id} / ${mode}`, async () => {
				const scenario = createR1MatrixScenario(row);
				try {
					await scenario.arrange();
					let result: unknown, thrown: unknown;
					try {
						result = await scenario.exercise();
					} catch (error) {
						thrown = error;
					}
					await scenario.assertOutcome(result, thrown);
					await scenario.reconcileAccepted16(mode);
				} finally {
					scenario.destroy();
				}
			});
	}
});
