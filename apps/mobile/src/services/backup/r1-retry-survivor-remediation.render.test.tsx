import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { R1_F, R1_P, R1_TIMES, r1Bytes } from "./r1-atdd-fixtures.ts";
import {
	assertRecoveryGeneration,
	createR1MatrixScenario,
	type R1GenerationExpectation,
	type R1MatrixCase,
} from "./r1-matrix.test-helper.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";

const rows = (bi: string): R1MatrixCase[] =>
	readFileSync(
		join(
			process.cwd(),
			"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
			`${bi}.jsonl`,
		),
		"utf8",
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
const prior = (site: string, variant: string) => {
	const row = rows("BI-B15").find(
		(r) =>
			r.site === site &&
			r.variant === variant &&
			r.fixture === "prior-A" &&
			r.recovery === "recovery-fails-then-next-event",
	);
	assert.ok(row, "genuine frozen prior-A row must exist");
	return row;
};
const failedRow = prior("write-F", "partial-then-throw");
const refusedRow = prior("create-F", "effect-then-throw");
afterEach(() => {
	jest.restoreAllMocks();
	jest.resetModules();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

async function run(
	row: R1MatrixCase,
	options: Parameters<ReturnType<typeof createR1MatrixScenario>["reopenAndRetry"]>[0] = {},
) {
	const scenario = createR1MatrixScenario(row);
	try {
		await scenario.arrange();
		const result = await scenario.exercise();
		await scenario.assertOutcome(result, undefined);
		await scenario.reopenAndRetry(options);
		return scenario.inspect();
	} finally {
		scenario.destroy();
	}
}

describe("R1 run6 immutable recovery and retry survivor proofs", () => {
	for (const kind of ["PF", "PR"] as const) {
		for (const boundary of ["recovery", "retry"] as const) {
			for (const variant of ["delete", "corrupt"] as const) {
				test(`R1-R6-${kind}-${boundary}-${variant}: genuine prior-A failed/refused boundary rejects exact generation loss and restores all bytes`, async () => {
					const checks: string[] = [];
					const inspected = await run(kind === "PF" ? failedRow : refusedRow, {
						failRecovery: kind === "PF",
						onBoundary(at, oracle) {
							assert.ok(Object.isFrozen(oracle.expectation));
							assert.ok(Object.isFrozen(oracle.expectation.retained));
							assert.ok(
								oracle.expectation.retained.includes(r1Bytes("A")),
								"A cannot disappear from failed/refused expectation",
							);
							if (at !== boundary) return;
							const diagnostic = oracle.provePlant(variant, r1Bytes("A"));
							checks.push(diagnostic);
							console.info(
								"R1-R6-PLANT",
								JSON.stringify({
									fixture: (kind === "PF" ? failedRow : refusedRow).id,
									boundary,
									variant,
									diagnostic,
									exactRestorationVerified: true,
								}),
							);
						},
					});
					assert.equal(checks.length, 1);
					assert.match(
						checks[0]!,
						/post-reopen exact complete recoverable generation must survive/,
					);
					assert.equal(inspected.boundaries[0]!.outcome, "failed/refused");
					assert.equal(inspected.boundaries[1]!.outcome, kind === "PF" ? "committed" : "failed");
					assert.ok(inspected.documents.some((d) => d.bytes === r1Bytes("A")));
					if (kind === "PR")
						assert.equal(inspected.metadata.get("backup_last_timestamp"), undefined);
				});
			}
		}
	}
	for (const [name, row, failRecovery] of [
		["SO01-prior-A-failed-recovery", failedRow, true],
		["SO02-prior-A-refused-recovery", refusedRow, false],
		["SO05-prior-A-failed-recovery-retry", failedRow, true],
		["SO06-prior-A-refused-recovery-retry", refusedRow, false],
	] as const) {
		test(`R1-R6-${name}: fixed prior identity survives both boundaries`, async () => {
			const result = await run(row, { failRecovery });
			assert.equal(result.boundaries.length, 2);
			for (const point of result.boundaries)
				assert.ok(point.expectation.retained.includes(r1Bytes("A")));
		});
	}
	test("R1-R6-SO03-successful-recovery-selects-prior: fresh adapter selects exact A", async () => {
		const row = rows("BI-B17").find((r) => r.variant === "normal" && r.fixture === "prior-A")!;
		const scenario = createR1MatrixScenario(row);
		try {
			await scenario.arrange();
			await scenario.reopenAndRetry();
			const result = scenario.inspect();
			assert.equal(result.boundaries[0]!.outcome, "recovered");
			assert.equal(result.boundaries[0]!.expectation.selected, r1Bytes("A"));
		} finally {
			scenario.destroy();
		}
	});
	test("R1-R6-SO04-established-candidate-precedence: witnessed B advances retry source without requiring A forever", async () => {
		const result = await run(prior("write-F", "effect-then-throw"));
		assert.equal(result.boundaries[0]!.expectation.selected, r1Bytes("B"));
		assert.ok(result.boundaries[1]!.expectation.retained.includes(r1Bytes("B")));
		assert.equal(result.boundaries[1]!.expectation.retained.includes(r1Bytes("A")), false);
		assert.equal(result.handoffProofs.length, 1);
		assert.equal(result.handoffProofs[0]!.retiredPrior, true);
		assert.ok(result.documents.some((d) => d.name === R1_P && d.bytes === r1Bytes("B")));
	});
	test("R1-R6-SO07-legitimate-generation-supersession: original B21 handoff permits retirement of obsolete A", async () => {
		const row = rows("BI-B21").find((r) => r.variant === "normal")!;
		assert.ok(row);
		const result = await run(row);
		assert.ok(result.documents.some((d) => d.name === R1_F && d.bytes === r1Bytes("C")));
		assert.ok(result.documents.some((d) => d.name === R1_P && d.bytes === r1Bytes("B")));
		assert.equal(
			result.documents.some((d) => d.bytes === r1Bytes("A")),
			false,
		);
		assert.ok(result.boundaries[0]!.expectation.retained.includes(r1Bytes("B")));
	});
	test("R1-R6-SO08-first-setup-no-invented-prior: no A obligation in true zero-occupant initialization", async () => {
		const row = rows("BI-B15").find(
			(r) =>
				r.site === "create-T" &&
				r.variant === "cut-before" &&
				r.fixture === "first-setup" &&
				r.recovery === "recovery-fails-then-next-event",
		)!;
		const result = await run(row);
		assert.equal(
			result.boundaries[1]!.outcome,
			"committed",
			JSON.stringify({
				boundaries: result.boundaries.map((b) => ({ boundary: b.boundary, outcome: b.outcome })),
				documents: result.documents.map((d) => ({ name: d.name, bytes: d.bytes.slice(0, 80) })),
				metadata: [...result.metadata],
			}),
		);
		assert.deepEqual(result.boundaries[0]!.expectation.retained, []);
		assert.equal(result.boundaries[1]!.expectation.retained.includes(r1Bytes("A")), false);
		assert.ok(result.documents.some((d) => d.name === R1_F && d.bytes === r1Bytes("B")));
		assert.equal(result.metadata.get("backup_last_timestamp"), R1_TIMES.B);
	});
	const fixed = (): R1GenerationExpectation =>
		Object.freeze({ retained: Object.freeze([r1Bytes("A")]), selected: null });
	const doc = (name: string, bytes: string): R1Document => ({
		uri: `content://r1.synthetic.documents/tree/backup-fixture/document/${name}`,
		name,
		bytes,
		mime: "application/json",
		kind: "file",
	});
	test("R1-R6-SO09-missing-or-unrecognized-survivor-cannot-empty-expectation: same oracle keeps A at unexpected placement", async () => {
		await assert.rejects(
			run(refusedRow, { displaceBeforeRetry: "missing" }),
			/post-reopen exact complete recoverable generation must survive/,
		);
		let unexpectedPlants = 0;
		const inspected = await run(refusedRow, {
			displaceBeforeRetry: "unrecognized",
			onBoundary(boundary, oracle) {
				if (boundary !== "retry") return;
				assert.deepEqual(oracle.expectation.retained, [r1Bytes("A")]);
				for (const variant of ["delete", "corrupt"] as const) {
					assert.match(
						oracle.provePlant(variant, r1Bytes("A")),
						/post-reopen exact complete recoverable generation must survive/,
					);
					unexpectedPlants++;
				}
			},
		});
		assert.equal(unexpectedPlants, 2);
		assert.deepEqual(inspected.boundaries[1]!.expectation.retained, [r1Bytes("A")]);
		const expected = fixed();
		assert.throws(
			() => assertRecoveryGeneration("SO09 missing", [], expected),
			/post-reopen exact complete recoverable generation must survive/,
		);
		const unexpected = doc("unexpected-preserved-copy.bin", r1Bytes("A"));
		assertRecoveryGeneration("SO09 unexpected", [unexpected], expected);
		for (const variant of ["delete", "corrupt"] as const) {
			const documents = [structuredClone(unexpected)];
			const before = structuredClone(documents);
			try {
				if (variant === "delete") documents.length = 0;
				else documents[0]!.bytes = "{corrupt";
				assert.throws(
					() => assertRecoveryGeneration(`SO09 ${variant}`, documents, expected),
					/post-reopen exact complete recoverable generation must survive/,
				);
			} finally {
				documents.splice(0, documents.length, ...before);
				assert.deepEqual(documents, before);
			}
		}
		assert.deepEqual(expected.retained, [r1Bytes("A")]);
	});
	test("R1-R6-SO10-unrelated-valid-final-cannot-rebind-expectation: arbitrary C cannot replace expected A or selected B", async () => {
		let unrelatedPlant = 0;
		const inspected = await run(refusedRow, {
			displaceBeforeRetry: "unrelated-final",
			onBoundary(boundary, oracle) {
				if (boundary !== "retry") return;
				assert.deepEqual(oracle.expectation.retained, [r1Bytes("A")]);
				assert.equal(oracle.expectation.selected, null);
				assert.match(
					oracle.provePlant("delete", r1Bytes("A")),
					/post-reopen exact complete recoverable generation must survive/,
				);
				unrelatedPlant++;
			},
		});
		assert.equal(unrelatedPlant, 1);
		assert.deepEqual(inspected.boundaries[1]!.expectation.retained, [r1Bytes("A")]);
		const expected = fixed();
		const arbitrary = doc(R1_F, r1Bytes("C"));
		assert.throws(
			() => assertRecoveryGeneration("SO10 missing A", [arbitrary], expected),
			/post-reopen exact complete recoverable generation must survive/,
		);
		const selected = Object.freeze({ ...expected, selected: r1Bytes("B") });
		assert.throws(
			() =>
				assertRecoveryGeneration(
					"SO10 wrong selected",
					[doc(R1_P, r1Bytes("A")), arbitrary],
					selected,
				),
			/fresh recovery must select the expected exact complete final generation/,
		);
		assert.equal(expected.retained[0], r1Bytes("A"));
	});
});
