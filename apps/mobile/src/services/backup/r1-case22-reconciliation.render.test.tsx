import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import { actualAck } from "./r1-accepted-amendment.test-helper.ts";
import { R1_F, R1_P, R1_REFERENCE, r1Bytes } from "./r1-atdd-fixtures.ts";
import { CASE22_ID, proveCase22Successor } from "./r1-case22-custody.test-helper.ts";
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
		const fingerprint = createHash("sha256").update(R1_REFERENCE.uri).digest("hex");
		const jKey = `backup_replacement_journal:${fingerprint}`;
		const kKey = jKey.replace("journal:", "authority:");
		assert.deepEqual(
			[...before.metadata.keys()].sort(),
			[jKey, kKey].sort(),
			"exact original absent raw/C/L/S/success rows stay absent",
		);
		const rawJ = before.metadata.get(jKey)!;
		const rawK = before.metadata.get(kKey)!;
		const j = JSON.parse(rawJ);
		const k = JSON.parse(rawK);
		const a = {
			byteLength: 2115,
			sha256: "eb7470e7a5db3652f888489716fc3f23fdee2c0f6ec4abac341f8fb17e0e5757",
		};
		const b = {
			byteLength: 2115,
			sha256: "73c190f113c20324287b566d5fb1246351b684ba8a6fa9e8bc7a3920add0f76f",
		};
		const source = {
			name: R1_F,
			uri: `${R1_REFERENCE.uri}/document/fixture-1`,
			kind: "file",
			...a,
			creatorOperationId: null,
		};
		assert.match(j.operationId, /^[0-9a-f-]{36}$/);
		assert.deepEqual(j, {
			version: 1,
			operationId: j.operationId,
			folder: R1_REFERENCE,
			fingerprint,
			phase: "protecting",
			candidate: b,
			source,
			roles: { F: source, P: null, T: null },
			bookkeeping: false,
		});
		assert.equal(k.receipts.length, 1);
		const receiptId = k.receipts[0].id;
		assert.deepEqual(k, {
			version: 1,
			folder: R1_REFERENCE,
			fingerprint,
			revision: 2,
			operation: {
				id: j.operationId,
				candidate: b,
				source: { receiptId, access: "legacy-final" },
				carried: { F: receiptId, P: null, T: null },
			},
			receipts: [
				{
					id: receiptId,
					document: { name: R1_F, uri: source.uri, kind: "file" },
					content: a,
					origin: { kind: "legacy-final" },
				},
			],
			transition: {
				eventId: k.transition.eventId,
				kind: "checkpoint",
				fromRevision: 2,
				fromOperationId: j.operationId,
				toOperationId: j.operationId,
				acceptedJ: rawJ,
				nextJ: rawJ,
				targetReceiptId: null,
				survivorReceiptId: null,
			},
		});
		actualAck(before.acceptedEvents, jKey, rawJ);
		actualAck(before.acceptedEvents, kKey, rawK);
		assert.deepEqual(
			before.documents.find((d) => d.name === `${R1_P}.json`),
			{
				uri: `${R1_REFERENCE.uri}/document/fixture-2`,
				name: `${R1_P}.json`,
				mime: "application/json",
				kind: "file",
				bytes: "",
			},
		);
		return { scenario, before, eventCount: before.acceptedEvents.length };
	} catch (error) {
		scenario.destroy();
		throw error;
	}
}

describe("R1 independently accepted case22 reconciliation (host only; no other16 credit)", () => {
	for (const permutation of [
		"alias",
		"duplicate",
		"wrong-identity",
		"partial-list",
		"changed-known-copy",
	] as const)
		for (const withCustody of [false, true])
			test(`22-N03 ${permutation} ${withCustody ? "after same-object custody" : "retained occupant"} refuses without mutation`, async () => {
				const { scenario } = await cut();
				try {
					await scenario.probeCase22Observation(permutation, withCustody);
				} finally {
					scenario.destroy();
				}
			});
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
			const calls = proof.case22Proof as Array<{
				api?: string;
				phase?: string;
				ordinal?: number;
				boundary?: string;
				audit?: { start: number };
			}>;
			assert.equal(calls.filter((c) => c.api === "writer.enqueue" && c.phase === "CALL").length, 2);
			assert.equal(
				calls.filter((c) => c.api === "writer.enqueue" && c.phase === "RETURN").length,
				2,
			);
			assert.equal(
				calls.filter((c) => c.api === "replacement.recover" && c.phase === "RETURN").length,
				1,
			);
			assert.ok(calls.some((c) => c.boundary === "fresh-reopen-and-all-event-audit"));
		} finally {
			scenario.destroy();
		}
	});

	for (const mode of ["unknown-inventory", "custody-unknown-inventory"] as const)
		test(`${mode} actual query refuses before dependent mutation`, async () => {
			const { scenario, before, eventCount } = await cut();
			try {
				await assert.rejects(
					scenario.reopenAndRetry({ case22Mode: mode }),
					/permission-unavailable/,
				);
				const after = scenario.inspect();
				assert.deepEqual(
					after.documents,
					mode === "custody-unknown-inventory"
						? before.documents.filter((d) => d.name !== `${R1_P}.json`)
						: before.documents,
				);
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

	for (const plant of [
		"matching-return-missing",
		"independent-K-missing",
		"created-return-missing",
		"creator-lineage-changed",
	] as const) {
		test(`strict successor oracle rejects ${plant} without equating durable bytes to ACK`, async () => {
			const { scenario } = await cut();
			try {
				await scenario.reopenAndRetry({ case22Mode: "custody" });
				const proof = scenario.inspect();
				const binding = (
					proof.case22Proof as Array<{ boundary?: string; audit?: { start: number } }>
				).find((p) => p.boundary === "fresh-reopen-and-all-event-audit")?.audit;
				assert.ok(binding);
				let events = structuredClone(proof.acceptedEvents);
				const metadata = new Map(proof.metadata);
				if (plant === "matching-return-missing")
					events = events.filter(
						(e) =>
							!(
								e.channel === "meta" &&
								e.op === "get" &&
								e.stage === "return" &&
								e.key === "backup_last_confirmed"
							),
					);
				if (plant === "independent-K-missing")
					for (const key of metadata.keys())
						if (key.startsWith("backup_replacement_authority:")) metadata.delete(key);
				if (plant === "created-return-missing")
					events = events.filter(
						(e) => !(e.channel === "provider" && e.op === "create" && e.stage === "after"),
					);
				if (plant === "creator-lineage-changed") {
					const key = [...metadata.keys()].find((k) =>
						k.startsWith("backup_replacement_journal:"),
					)!;
					const journal = JSON.parse(metadata.get(key)!);
					journal.roles.F.creatorOperationId = "not-the-actual-creator";
					metadata.set(key, JSON.stringify(journal));
				}
				assert.throws(
					() => proveCase22Successor(events, binding.start, metadata, proof.documents),
					assert.AssertionError,
				);
				// These are evidence-only plants: the actual fixture/ports/raw authority remain untouched.
				assert.deepEqual(scenario.inspect().metadata, proof.metadata);
				assert.deepEqual(scenario.inspect().documents, proof.documents);
			} finally {
				scenario.destroy();
			}
		});
	}
});
