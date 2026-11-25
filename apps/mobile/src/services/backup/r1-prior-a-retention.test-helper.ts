import assert from "node:assert/strict";
import { type AcceptedEvent, actualAck } from "./r1-accepted-amendment.test-helper.ts";
import type { captureBound16Sdk } from "./r1-accepted16.test-helper.ts";
import { auditBound16 } from "./r1-accepted16-audit.test-helper.ts";
import { R1_F, R1_P, R1_REFERENCE, R1_T, r1Bytes } from "./r1-atdd-fixtures.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";
import type { RetentionRecord } from "./retention.ts";

/** Exact accepted proposal f08de448; no sibling or fault-policy dispatch. */
export function provePriorARetention(input: {
	events: AcceptedEvent[];
	start: number;
	rejection: number;
	sdk: ReturnType<typeof captureBound16Sdk>["calls"];
	before: R1Document[];
	beforeRows: Map<string, string>;
	after: R1Document[];
	rows: Map<string, string>;
	mutations: string[];
}) {
	const { events, start, rejection, sdk, before, beforeRows, after, rows, mutations } = input;
	assert.ok(rejection > start);
	const jKey = [...beforeRows.keys()].find((k) => k.startsWith("backup_replacement_journal:"))!;
	const kKey = jKey.replace("journal:", "authority:");
	const jRaw = beforeRows.get(jKey)!;
	const j = JSON.parse(jRaw);
	assert.equal(j.phase, "promoting");
	for (const [role, name, generation] of [
		["P", R1_P, "A"],
		["T", R1_T, "B"],
	] as const) {
		const d = before.find((d) => d.uri === j.roles[role].uri);
		assert.ok(d);
		assert.equal(d.name, name);
		assert.equal(d.bytes, r1Bytes(generation));
	}
	assert.equal(before.filter((d) => d.name === R1_F).length, 1);
	actualAck(events, jKey, jRaw, start);
	actualAck(events, kKey, beforeRows.get(kKey)!, start);
	assert.deepEqual(mutations, [
		"create",
		"create",
		"write",
		"write",
		"create",
		"create",
		"write",
		"write",
	]);
	const calls = sdk.filter(
		(c) => c.phase === "CALL" && c.ordinal >= start && /^(createFile|write|delete):/.test(c.api),
	);
	assert.deepEqual(
		calls.map((c) => c.api.split(":")[0]),
		["createFile", "write", "createFile", "write"],
	);
	const archives: R1Document[] = [];
	const lKey = [...rows.keys()].find((k) => k.startsWith("backup_retention_handoff:"))!;
	for (const [index, generation] of ["A", "B"].entries()) {
		const create = calls[index * 2]!,
			write = calls[index * 2 + 1]!;
		const created = sdk.find((c) => c.id === create.id && c.phase === "RETURN");
		const written = sdk.find((c) => c.id === write.id && c.phase === "RETURN");
		assert.ok(created && written && written.ordinal < rejection);
		assert.equal(create.api, `createFile:${R1_REFERENCE.uri}`);
		const identity = created.value as { uri: string; name: string };
		assert.equal(
			before.some((d) => d.uri === identity.uri),
			false,
		);
		assert.equal(
			archives.some((d) => d.uri === identity.uri),
			false,
		);
		assert.equal(write.api, `write:${identity.uri}`);
		assert.equal(write.args?.[0], r1Bytes(generation as "A" | "B"));
		const archive = after.find((d) => d.uri === identity.uri);
		assert.ok(archive);
		assert.equal(archive.name, identity.name);
		assert.equal(archive.bytes, r1Bytes(generation as "A" | "B"));
		for (const [op, value] of [
			["text", archive.bytes],
			["bytes", [...Buffer.from(archive.bytes)]],
		] as const)
			assert.ok(
				sdk.some(
					(c) =>
						c.api === `${op}:${identity.uri}` &&
						c.phase === "RETURN" &&
						c.ordinal >= written.ordinal &&
						c.ordinal < rejection &&
						JSON.stringify(c.value) === JSON.stringify(value),
				),
			);
		for (const phase of ["copied", "folded"] as const) {
			const entry = events.find((e) => {
				if (
					!(
						e.ordinal >= written.ordinal &&
						e.ordinal < rejection &&
						e.channel === "meta" &&
						e.op === "set" &&
						e.stage === "enter" &&
						e.key === lKey
					)
				)
					return false;
				const l = JSON.parse(e.value!) as RetentionRecord;
				return phase === "copied"
					? l.copy?.phase === "copied" && l.copy.archive?.document.uri === identity.uri
					: l.copy === null &&
							l.pair?.members[index as 0 | 1]?.archive?.document.uri === identity.uri;
			});
			assert.ok(entry);
			actualAck(events, lKey, entry.value!, rejection);
		}
		archives.push(archive);
	}
	assert.deepEqual(
		after,
		[...before, ...archives],
		"exact original provider state plus only TWO audited copies",
	);
	const repairingRaw = JSON.stringify({ ...j, phase: "repairing" });
	assert.equal(rows.get(jKey), repairingRaw);
	const pending = JSON.parse(rows.get(kKey)!);
	assert.equal(pending.transition.kind, "checkpoint");
	assert.equal(pending.transition.acceptedJ, repairingRaw);
	assert.equal(JSON.parse(pending.transition.nextJ).phase, "promoting");
	const l = JSON.parse(rows.get(lKey)!) as RetentionRecord;
	assert.equal(l.pair?.phase, "retained");
	assert.equal(l.release, null);
	actualAck(events, lKey, rows.get(lKey)!, rejection);
	for (const key of [
		"backup_last_confirmed",
		"backup_folder_reference",
		"backup_auto_configured",
		"backup_last_timestamp",
	])
		assert.equal(rows.has(key), false);
	assert.equal(
		events
			.slice(rejection)
			.some(
				(e) =>
					(e.op === "set" && e.stage === "enter") ||
					(e.channel === "provider" && ["create", "write", "delete"].includes(e.op)),
			),
		false,
		"FIRST rejecting promoting ACK blocks ALL subsequent mutating attempts",
	);
	assert.equal(
		sdk.some(
			(c) =>
				c.ordinal >= rejection && c.phase === "CALL" && /^(createFile|write|delete):/.test(c.api),
		),
		false,
	);
	const rejected = events.find(
		(e) =>
			e.channel === "meta" &&
			e.op === "set" &&
			e.stage === "throw" &&
			e.key === jKey &&
			e.ordinal >= rejection,
	);
	assert.ok(rejected);
	assert.ok(
		events.some(
			(e) =>
				e.ordinal > rejected.ordinal &&
				e.channel === "meta" &&
				e.op === "get" &&
				e.stage === "return" &&
				e.key === jKey &&
				e.value === repairingRaw,
		),
	);
	return auditBound16(events, start, sdk);
}
