// Focused scaffold proofs only. The frozen protocol matrix remains separately gated.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { actualAck } from "./r1-accepted-amendment.test-helper.ts";
import { R1_F, R1_P, R1_T, r1Bytes } from "./r1-atdd-fixtures.ts";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

function frozen(bi: string, site: string | undefined, variant: string, fixture: string) {
	const path = join(
		process.cwd(),
		"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
		`${bi}.jsonl`,
	);
	const rows = readFileSync(path, "utf8")
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line) as R1MatrixCase);
	const row = rows.find(
		(row) =>
			row.site === site &&
			row.variant === variant &&
			row.fixture === fixture &&
			(row.recovery === "ordinary" || !row.recovery),
	);
	assert.ok(row, `frozen row exists: ${bi}/${site}/${variant}/${fixture}`);
	return row;
}

const probes: Array<[string, string, string]> = [
	["BI-B04", "P-receipt-readback", "applicable-fixture"],
	["BI-B07", "T-receipt-upsert", "applicable-fixture"],
	["BI-B10", "F-receipt-readback", "prior-A"],
	["BI-B09", "promoting-readback", "applicable-fixture"],
	["BI-B12", "established-upsert", "applicable-fixture"],
	["BI-B17", "repair-receipt-readback", "first-setup"],
	["BI-B17", "repair-receipt-readback", "prior-A"],
	["BI-B17", "repair-checkpoint", "prior-A"],
	["BI-B05", "protected-readback", "applicable-fixture"],
	["BI-B05", "readback-P", "applicable-fixture"],
	["BI-B17", "repair-source-read", "prior-A"],
	["BI-B17", "repair-source-read", "first-setup"],
	["BI-B17", "repair-create-F", "prior-A"],
	["BI-B17", "repair-write-F", "first-setup"],
	["BI-B17", "repair-readback", "prior-A"],
	["BI-B17", "repair-cleanup", "first-setup"],
	["BI-B17", "repair-cleanup", "prior-A"],
	["BI-B16", "reconcile-T", "applicable-fixture"],
	["BI-B15", "create-P", "first-setup"],
	["BI-B15", "write-P", "first-setup"],
];

describe("R1 bounded scaffold mapping proofs (no full-matrix claim)", () => {
	for (const [bi, site, fixture] of probes) {
		for (const variant of site === "reconcile-T"
			? ["normal", "reject-before", "effect-then-throw", "cut-before", "cut-after"]
			: ["normal", "reject-before"]) {
			test(`mapping/${bi}/${site}/${variant}/${fixture}`, async () => {
				const row = frozen(bi, site, variant, fixture);
				const scenario = createR1MatrixScenario(row);
				try {
					await scenario.arrange();
					const result = await scenario.exercise();
					await scenario.assertOutcome(result, undefined);
					const proof = scenario.inspect();
					assert.ok(proof.witnesses.some((w) => w.stage === "before"));
					assert.equal(new Set(proof.witnesses.map((w) => w.kind)).size, 1, "exclusive dispatcher");
					const metadata = /receipt|checkpoint|^(protected|promoting|established)-/.test(site);
					assert.equal(proof.witnesses[0]?.kind, metadata ? "metadata" : "native");
					if (metadata)
						assert.equal(proof.witnesses[0]?.operation, /readback/.test(site) ? "get" : "set");
					if (site === "repair-readback") {
						const witness = proof.witnesses[0]!;
						assert.equal(witness.phase, "repairing");
						const read = witness.traceIndex;
						assert.ok(
							proof.trace
								.slice(0, read)
								.some(
									(p) =>
										p.event.op === "write" &&
										p.event.uri === witness.uri &&
										p.event.stage === "after",
								),
							"repair readback follows returned write/close on exact URI",
						);
					}
					if (site === "repair-source-read") {
						const uri = proof.witnesses[0]?.uri;
						const source = proof.trace
							.find((p) => p.event.uri === uri)
							?.documents.find((doc) => doc.uri === uri);
						assert.equal(source?.name, fixture === "first-setup" ? R1_T : R1_P);
						assert.equal(source?.bytes, r1Bytes(fixture === "first-setup" ? "B" : "A"));
					}
					if (site === "reconcile-T" || site === "repair-cleanup") {
						const witness = proof.witnesses[0]!;
						const point = proof.trace[witness.traceIndex]!;
						const journal = JSON.parse(point.journal[0]!);
						assert.equal(
							journal.roles.T.uri,
							witness.uri,
							"cleanup targets exact retained T receipt",
						);
						assert.notEqual(journal.roles.F.uri, witness.uri);
						assert.equal(
							point.documents.find((doc) => doc.uri === journal.roles.F.uri)?.bytes,
							r1Bytes(site === "repair-cleanup" && fixture === "prior-A" ? "A" : "B"),
						);
						assert.ok(
							proof.trace
								.slice(0, witness.traceIndex)
								.some(
									(p) =>
										p.event.op === "bytes" &&
										p.event.stage === "after" &&
										p.event.uri === journal.roles.F.uri,
								),
							"fresh independent final readback precedes T cleanup",
						);
					}
					if (bi === "BI-B15") assert.match(proof.effectiveFixture, /^prior-A/);
					await scenario.reopenAndRetry();
				} finally {
					scenario.destroy();
				}
			});
		}
	}
	for (const fixture of ["prior-A", "first-setup"]) {
		for (const variant of [
			"normal",
			"reject-before",
			"effect-then-throw",
			"cut-before",
			"cut-after",
		]) {
			test(`mapping/BI-B10/create-to-receipt-cut/${variant}/${fixture}`, async () => {
				const row = frozen("BI-B10", "create-to-receipt-cut", variant, fixture);
				const scenario = createR1MatrixScenario(row);
				try {
					await scenario.arrange();
					const result = await scenario.exercise();
					await scenario.assertOutcome(result, undefined);
					const proof = scenario.inspect();
					assert.equal(proof.witnesses[0]?.operation, "set");
					assert.equal(proof.witnesses[0]?.phase, "promoting");
					const uri = proof.witnesses[0]?.uri;
					assert.ok(uri, "returned F identity exists at exact receipt barrier");
					if (variant !== "normal") {
						const state = proof.faultState!;
						assert.equal(state.documents.find((doc) => doc.uri === uri)?.bytes, "");
						assert.ok(
							state.documents.some(
								(doc) =>
									doc.name === (fixture === "prior-A" ? R1_P : R1_T) &&
									doc.bytes === r1Bytes(fixture === "prior-A" ? "A" : "B"),
							),
						);
						const journal = JSON.parse(state.journal[0]!);
						const persisted = variant === "effect-then-throw" || variant === "cut-after";
						assert.equal(
							journal.roles.F?.uri === uri,
							persisted,
							"actual row separates unrecorded from persisted/unacknowledged receipt",
						);
						if (variant === "effect-then-throw") {
							assert.equal(proof.injectionCount, 1);
							const attempted = proof.acceptedEvents.find(
								(e) =>
									e.op === "set" &&
									e.stage === "enter" &&
									e.key?.startsWith("backup_replacement_journal:") &&
									JSON.parse(e.value!).roles.F?.uri === uri,
							)!;
							assert.ok(attempted);
							const thrown = proof.acceptedEvents.find(
								(e) => e.callId === attempted.callId && e.stage === "throw",
							)!;
							assert.ok(thrown);
							const write = proof.acceptedEvents.find(
								(e) => e.op === "write" && e.stage === "before" && e.uri === uri,
							)!;
							assert.ok(write);
							const ack = actualAck(
								proof.acceptedEvents,
								attempted.key!,
								attempted.value!,
								write.ordinal,
							);
							assert.ok(thrown.ordinal < ack.entered.ordinal);
							assert.equal(
								proof.checkpoints.some((point) => point.raw === attempted.value),
								false,
								"original collector still misses this after-throw ACK",
							);
							assert.equal(proof.documents.find((doc) => doc.uri === uri)?.bytes, r1Bytes("B"));
						} else {
							assert.equal(
								proof.documents.find((doc) => doc.uri === uri)?.bytes,
								"",
								"uncertain checkpoint does not write F",
							);
						}
					}
					await scenario.reopenAndRetry();
				} finally {
					scenario.destroy();
				}
			});
		}
	}
	for (const [bi, fixture] of [
		["BI-B01", "foreign-F"],
		["BI-B09", "substitute-foreign-F"],
		["BI-B17", "foreign-F"],
		["BI-B17", "unknown-F"],
	]) {
		test(`mapping/${bi}/${fixture}/exact-takeover-boundary`, async () => {
			// Fixture-only rows retain their frozen classification variant.
			const path = join(
				process.cwd(),
				"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
				`${bi}.jsonl`,
			);
			const row = readFileSync(path, "utf8")
				.trim()
				.split("\n")
				.map((line) => JSON.parse(line) as R1MatrixCase)
				.find((row) => !row.site && row.fixture === fixture)!;
			assert.ok(row);
			const scenario = createR1MatrixScenario(row);
			try {
				await scenario.arrange();
				const result = await scenario.exercise();
				await scenario.assertOutcome(result, undefined);
				const proof = scenario.inspect();
				assert.equal(proof.expectedPrior, bi === "BI-B01" ? null : r1Bytes("A"));
				assert.ok(
					proof.documents.some(
						(doc) => doc.name === R1_F && doc.bytes.includes("synthetic foreign original"),
					),
				);
				if (bi !== "BI-B01")
					assert.ok(proof.documents.some((doc) => doc.name === R1_P && doc.bytes === r1Bytes("A")));
				await scenario.reopenAndRetry();
			} finally {
				scenario.destroy();
			}
		});
	}
});
