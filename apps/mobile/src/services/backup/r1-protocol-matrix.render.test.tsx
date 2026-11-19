import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";

const inventory = join(
	process.cwd(),
	"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
);
const rows = readdirSync(inventory)
	.sort()
	.flatMap((name) =>
		readFileSync(join(inventory, name), "utf8")
			.trim()
			.split("\n")
			.map((line) => JSON.parse(line) as R1MatrixCase),
	);
afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

describe("R1 frozen concrete protocol obligations / original production execution", () => {
	for (const row of rows) {
		test(`${row.id} / ${row.bi} / ${row.ac.join(",")}`, async () => {
			const scenario = createR1MatrixScenario(row);
			try {
				await scenario.arrange();
				let result: unknown;
				let thrown: unknown;
				try {
					result = await scenario.exercise();
				} catch (error) {
					thrown = error;
				}
				await scenario.assertOutcome(result, thrown);
				await scenario.reopenAndRetry();
			} finally {
				scenario.destroy();
			}
		});
	}
});
