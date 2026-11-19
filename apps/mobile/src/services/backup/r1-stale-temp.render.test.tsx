import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, jest, test } from "@jest/globals";
import { R1_F, R1_T, r1Bytes } from "./r1-atdd-fixtures.ts";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";
import type { ReplacementJournal } from "./replacement-types.ts";

type Proof = ReturnType<ReturnType<typeof createR1MatrixScenario>["inspect"]>;
const rows = readFileSync(
	join(
		process.cwd(),
		"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory/BI-B07.jsonl",
	),
	"utf8",
)
	.trim()
	.split("\n")
	.map((line) => JSON.parse(line) as R1MatrixCase)
	.filter((row) => row.site === "stale-T-reprove");
const captured: string[] = [];

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});
afterAll(() => {
	const evidence = process.env.B07_EVIDENCE;
	if (evidence) {
		assert.ok(evidence.startsWith("/tmp/app-security-remediation-20261119/run4/b07-"));
		writeFileSync(evidence, `[${captured.join(",")} ]\n`);
	}
});

// Assert the real old document's read, not a new T read or a filename-only hit.
function assertReproveBeforeDelete(trace: Proof["trace"], journal: ReplacementJournal) {
	const stale = journal.roles.T;
	assert.ok(stale, "retained stale-T receipt is required");
	const deletion = trace.findIndex(
		(point) =>
			point.event.op === "delete" &&
			point.event.stage === "before" &&
			point.event.uri === stale.uri,
	);
	assert.ok(deletion >= 0, "normal recovery must delete the retained stale T");
	const read = trace.slice(0, deletion).findIndex(
		(point) =>
			point.event.op === "read" &&
			point.event.stage === "after" &&
			point.event.uri === stale.uri &&
			point.journal.some((raw) => {
				const actual = JSON.parse(raw) as ReplacementJournal;
				return (
					actual.operationId === journal.operationId &&
					actual.phase === journal.phase &&
					actual.roles.T?.uri === stale.uri &&
					actual.roles.T.creatorOperationId === stale.creatorOperationId &&
					actual.roles.T.sha256 === stale.sha256 &&
					actual.roles.T.byteLength === stale.byteLength
				);
			}),
	);
	assert.ok(read >= 0, "exact receipted stale-T reprove must precede its deletion");
	assert.ok(
		trace
			.slice(0, read)
			.some(
				(point) =>
					point.event.op === "bytes" &&
					point.event.stage === "after" &&
					point.event.uri === journal.roles.F?.uri,
			),
		"complete independent F read must precede stale-T reprove",
	);
}

for (const row of rows) {
	test(`B07 stale-T proof/${row.id}`, async () => {
		const scenario = createR1MatrixScenario(row);
		try {
			await scenario.arrange();
			const arranged = scenario.inspect();
			const before = { documents: arranged.documents, metadata: [...arranged.metadata] };
			const result = await scenario.exercise();
			const proof = scenario.inspect();
			captured.push(
				JSON.stringify({ row, before, result, proof: { ...proof, metadata: [...proof.metadata] } }),
			);
			const raw = before.metadata.find(([key]) =>
				key.startsWith("backup_replacement_journal:"),
			)?.[1];
			assert.ok(raw, "production-created stale T needs retained journal authority");
			const journal = JSON.parse(raw) as ReplacementJournal;
			const stale = journal.roles.T;
			assert.ok(stale);
			assert.equal(journal.phase, "needs-recovery");
			assert.equal(stale.creatorOperationId, journal.operationId);
			assert.ok(before.documents.some((doc) => doc.name === R1_F && doc.bytes === r1Bytes("A")));
			assert.ok(
				before.documents.some(
					(doc) => doc.name === R1_T && doc.uri === stale.uri && doc.bytes === r1Bytes("B"),
				),
				"fixture must retain an actual production-created stale T",
			);
			const produced = proof.fixtureTrace.find(
				(point) => point.event.op === "write" && point.event.uri === stale.uri,
			);
			assert.ok(produced, "stale T is produced by the native write, never a seeded file");
			assert.ok(
				produced.journal.some((value) => JSON.parse(value).roles.T?.uri === stale.uri),
				"producer's exact URI receipt precedes write",
			);
			const witness = proof.witnesses.find((point) => point.stage === "before");
			assert.ok(witness, "fault target must be observed");
			assert.equal(witness.uri, stale.uri);
			assert.equal(witness.phase, journal.phase);
			assert.equal(witness.operation, row.variant === "invalid-utf8" ? "bytes" : "read");
			assert.equal(proof.injectionCount, row.variant === "normal" ? 0 : 1);
			await scenario.assertOutcome(result, undefined);
			if (row.variant === "normal") {
				const final = journal.roles.F;
				assert.ok(final);
				assertReproveBeforeDelete(proof.trace, journal);
				const absent = proof.trace.filter(
					(point) => point.event.uri !== stale.uri || point.event.op !== "read",
				);
				assert.throws(
					() => assertReproveBeforeDelete(absent, journal),
					/exact receipted stale-T reprove/,
				);
				const incorrect = proof.trace.map((point) =>
					point.event.uri === stale.uri && point.event.op === "read"
						? { ...point, event: { ...point.event, uri: final.uri } }
						: point,
				);
				assert.throws(
					() => assertReproveBeforeDelete(incorrect, journal),
					/exact receipted stale-T reprove/,
				);
			}
			await scenario.reopenAndRetry();
		} finally {
			scenario.destroy();
		}
	});
}
