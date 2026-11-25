import assert from "node:assert/strict";
import {
	type AcceptedEvent,
	actualAck,
	assertArmedRemoval,
	assertRetainedPair,
} from "./r1-accepted-amendment.test-helper.ts";
import { digest16 } from "./r1-accepted16.test-helper.ts";
import { R1_F, R1_P, R1_REFERENCE, R1_T, R1_TIMES, r1Bytes } from "./r1-atdd-fixtures.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";
import type { ReplacementAuthority, ReplacementJournal } from "./replacement-types.ts";
import type { RetentionRecord } from "./retention.ts";

type SdkCall = {
	id: number;
	api: string;
	phase: string;
	ordinal: number;
	args?: unknown[];
	value?: unknown;
};
const identity = (bytes: string) => ({
	byteLength: Buffer.byteLength(bytes),
	sha256: digest16(bytes),
});
const expectedBytes = (sha: string) => {
	const expected = [r1Bytes("A"), r1Bytes("B")].find((bytes) => digest16(bytes) === sha);
	assert.ok(expected, "only independently frozen A/B members may be copied");
	return expected;
};

/** Every successor event is audited, including private archives and actual SDK settlements. */
export function auditBound16(events: AcceptedEvent[], start: number, sdk: SdkCall[]) {
	const pendingMeta = new Map<number, AcceptedEvent>();
	const pendingProvider = new Map<string, AcceptedEvent>();
	const kept = new Map<string, R1Document>();
	let audited = 0;
	for (const e of events.slice(start)) {
		if (e.channel === "meta") {
			assert.ok(e.callId !== undefined);
			if (e.stage === "enter") {
				assert.equal(pendingMeta.has(e.callId), false);
				pendingMeta.set(e.callId, e);
			} else {
				assert.ok(["return", "throw"].includes(e.stage));
				const call = pendingMeta.get(e.callId);
				assert.ok(call);
				assert.equal(call.op, e.op);
				assert.equal(call.key, e.key);
				pendingMeta.delete(e.callId);
			}
			if (e.op === "set")
				assert.ok(
					e.key?.startsWith("backup_replacement_journal:") ||
						e.key?.startsWith("backup_replacement_authority:") ||
						e.key?.startsWith("backup_retention_handoff:") ||
						[
							"backup_folder_reference",
							"backup_auto_configured",
							"backup_last_timestamp",
							"backup_last_confirmed",
						].includes(e.key!),
				);
			continue;
		}
		assert.equal(e.channel, "provider");
		audited++;
		assert.ok(["list", "read", "bytes", "create", "write", "delete"].includes(e.op));
		assert.ok(["before", "after"].includes(e.stage));
		const pairKey = `${e.op}:${e.name}`;
		if (e.stage === "before") {
			assert.equal(pendingProvider.has(pairKey), false);
			pendingProvider.set(pairKey, e);
		} else {
			const call = pendingProvider.get(pairKey);
			assert.ok(call);
			if (e.op !== "create") assert.equal(call.uri, e.uri);
			pendingProvider.delete(pairKey);
		}
		for (const [uri, doc] of kept)
			assert.deepEqual(
				e.documents.find((d) => d.uri === uri),
				doc,
				"kept archives are permanently read-only",
			);
		const rows = new Map(e.metadata);
		const lEntry = [...rows].find(([key]) => key.startsWith("backup_retention_handoff:"));
		const l: RetentionRecord | null = lEntry ? JSON.parse(lEntry[1]) : null;
		for (const member of l?.pair?.members ?? [])
			if (member.archive) {
				const d = e.documents.find((d) => d.uri === member.archive!.document.uri);
				assert.ok(d);
				assert.equal(d.bytes, expectedBytes(member.content.sha256));
				assert.deepEqual(identity(d.bytes), member.content);
				kept.set(d.uri, structuredClone(d));
			}
		if (e.op === "list") {
			assert.equal(e.uri, R1_REFERENCE.uri);
			assert.equal(e.name, "*");
		} else
			assert.ok(
				[R1_F, R1_P, R1_T].includes(e.name!) ||
					[...kept.values()].some((d) => d.name === e.name) ||
					l?.copy?.requestedName === e.name,
				"no unexplained successor event",
			);
		if (e.stage !== "before" || !["create", "write", "delete"].includes(e.op)) continue;
		const jKey = [...rows.keys()].find((key) => key.startsWith("backup_replacement_journal:"))!;
		const kKey = jKey.replace("journal:", "authority:");
		const jRaw = rows.get(jKey)!,
			kRaw = rows.get(kKey)!;
		const j = JSON.parse(jRaw) as ReplacementJournal,
			k = JSON.parse(kRaw) as ReplacementAuthority;
		actualAck(events, jKey, jRaw, e.ordinal);
		actualAck(events, kKey, kRaw, e.ordinal);
		assert.equal(k.transition.acceptedJ, jRaw);
		assert.equal(k.transition.nextJ, jRaw);
		const lastList = events
			.slice(0, e.ordinal)
			.reverse()
			.find((v) => v.channel === "provider" && v.op === "list" && v.stage === "after");
		assert.ok(lastList);
		assert.deepEqual(lastList.documents, e.documents);
		const api = e.op === "create" ? `createFile:${R1_REFERENCE.uri}` : `${e.op}:${e.uri}`;
		const call = sdk
			.filter((c) => c.api === api && c.phase === "CALL" && c.ordinal <= e.ordinal)
			.at(-1);
		assert.ok(call);
		const returned = sdk.find((c) => c.id === call.id && c.phase === "RETURN");
		assert.ok(
			returned && returned.ordinal > e.ordinal,
			"actual SDK RETURN required; event AFTER alone never suffices",
		);
		if (e.op === "delete") {
			assertArmedRemoval(events, e);
			if (l?.pair?.phase === "retained")
				assertRetainedPair(events, e, [r1Bytes("A"), r1Bytes("B")]);
			continue;
		}
		let expected: string | null = null;
		if (l?.copy?.requestedName === e.name) {
			assert.ok(l?.copy && l.pair);
			assert.ok(lEntry);
			actualAck(events, lEntry[0], lEntry[1], e.ordinal);
			const member = l.pair!.members[l.copy.member === "A" ? 0 : 1];
			expected = expectedBytes(member.content.sha256);
			assert.equal(l.pair!.baseJ, jRaw);
			assert.equal(l.pair!.baseK, kRaw);
			const lastMutation = events
				.slice(0, e.ordinal)
				.reverse()
				.find((v) => v.channel === "provider" && ["create", "write", "delete"].includes(v.op));
			for (const source of l.pair!.members) {
				const d = e.documents.find((d) => d.uri === source.receipt.document.uri);
				assert.ok(d);
				assert.equal(d.bytes, expectedBytes(source.content.sha256));
				assert.deepEqual(identity(d.bytes), source.content);
				for (const [eventOp, apiOp, value] of [
					["read", "text", d.bytes],
					["bytes", "bytes", [...Buffer.from(d.bytes)]],
				] as const) {
					assert.ok(
						events.some(
							(v) =>
								v.ordinal > (lastMutation?.ordinal ?? start - 1) &&
								v.ordinal < e.ordinal &&
								v.channel === "provider" &&
								v.op === eventOp &&
								v.stage === "after" &&
								v.uri === d.uri,
						),
					);
					assert.ok(
						sdk.some(
							(c) =>
								c.phase === "RETURN" &&
								c.api === `${apiOp}:${d.uri}` &&
								c.ordinal > (lastMutation?.ordinal ?? start - 1) &&
								c.ordinal <= e.ordinal &&
								JSON.stringify(c.value) === JSON.stringify(value),
						),
						"both sources require fresh exact SDK text/raw RETURNs",
					);
				}
			}
			assert.equal(l.copy.phase, e.op === "create" ? "intent" : "created");
			if (e.op === "write") assert.equal(l.copy.archive?.document.uri, e.uri);
		} else {
			const role = e.name === R1_F ? "F" : e.name === R1_P ? "P" : "T";
			assert.ok(
				(role === "F"
					? ["promoting", "repairing"]
					: role === "P"
						? ["protecting"]
						: ["staging"]
				).includes(j.phase),
			);
			if (e.op === "write") {
				const receipt = j.roles[role];
				assert.ok(receipt);
				assert.equal(receipt.uri, e.uri);
				assert.equal(receipt.creatorOperationId, j.operationId);
				const authority = k.receipts.find((r) => r.document.uri === e.uri);
				assert.ok(authority && authority.origin.kind === "created");
				assert.equal(authority.origin.creatorOperationId, j.operationId);
				assert.equal(authority.origin.role, role);
				expected = expectedBytes(receipt.sha256);
			} else assert.equal(j.roles[role], null);
		}
		if (e.op === "create") {
			assert.equal(
				e.documents.some((d) => d.name === e.name),
				false,
			);
			const d = returned.value as { uri: string; name: string };
			assert.equal(d.name, e.name);
			assert.equal(
				e.documents.some((v) => v.uri === d.uri),
				false,
			);
		} else {
			assert.equal(call.args?.[0], expected);
			const created = sdk.find(
				(c) =>
					c.phase === "RETURN" &&
					c.api.startsWith("createFile:") &&
					(c.value as { uri?: string })?.uri === e.uri,
			);
			assert.ok(
				created && created.ordinal < e.ordinal,
				"write needs the exact actual returned create",
			);
		}
	}
	assert.ok(audited > 0);
	assert.equal(pendingMeta.size, 0);
	assert.equal(pendingProvider.size, 0);
	return { auditedProviderEvents: audited, keptUris: [...kept.keys()] };
}

export function proveBound16Commit(
	events: AcceptedEvent[],
	metadata: Map<string, string>,
	documents: R1Document[],
	prior: "A" | "B",
) {
	const jKey = [...metadata.keys()].find((key) => key.startsWith("backup_replacement_journal:"))!;
	const j = JSON.parse(metadata.get(jKey)!) as ReplacementJournal;
	assert.equal(j.phase, "completed");
	assert.equal(j.bookkeeping, true);
	assert.deepEqual(j.candidate, identity(r1Bytes("B")));
	for (const [role, generation] of [
		["F", "B"],
		["P", prior],
	] as const) {
		const receipt = j.roles[role];
		assert.ok(receipt);
		assert.equal(receipt.creatorOperationId, j.operationId);
		assert.deepEqual(
			{ byteLength: receipt.byteLength, sha256: receipt.sha256 },
			identity(r1Bytes(generation)),
		);
		assert.equal(documents.find((d) => d.uri === receipt.uri)?.bytes, r1Bytes(generation));
	}
	assert.equal(j.roles.T, null);
	assert.deepEqual(JSON.parse(metadata.get("backup_last_confirmed")!), {
		version: 1,
		origin: "native",
		folder: R1_REFERENCE,
		fingerprint: j.fingerprint,
		operationId: j.operationId,
		timestamp: R1_TIMES.B,
		candidate: identity(r1Bytes("B")),
		final: j.roles.F,
	});
	assert.equal(metadata.get("backup_folder_reference"), JSON.stringify(R1_REFERENCE));
	assert.equal(metadata.get("backup_auto_configured"), "1");
	assert.equal(metadata.get("backup_last_timestamp"), R1_TIMES.B);
	const acks = [
		"backup_folder_reference",
		"backup_auto_configured",
		"backup_last_timestamp",
		"backup_last_confirmed",
		jKey,
	].map((key) => actualAck(events, key, metadata.get(key)!));
	for (let i = 1; i < acks.length; i++)
		assert.ok(acks[i - 1]!.returned.ordinal < acks[i]!.put.ordinal);
	actualAck(
		events,
		jKey.replace("journal:", "authority:"),
		metadata.get(jKey.replace("journal:", "authority:"))!,
	);
}
