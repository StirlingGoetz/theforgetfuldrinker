// Passive provenance for the independently accepted original31 amendments.
// These records never replace the original fault hooks or checkpoint collector.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect } from "@jest/globals";
import type { MetaBookkeepingPort } from "./ports.ts";
import type { R1Document, R1NativeEvent } from "./r1-saf-native.test-helper.ts";
import type { ReplacementAuthority, ReplacementJournal } from "./replacement-types.ts";

type State = { documents: R1Document[]; metadata: [string, string][] };
export type AcceptedEvent = State & {
	ordinal: number;
	channel: "meta" | "provider";
	op: string;
	stage: string;
	callId?: number;
	key?: string;
	value?: string | null;
	error?: string;
	uri?: string;
	name?: string;
};

export function saveAcceptedEvidence(label: string, data: unknown) {
	const directory = process.env.R1_RUN12_EVIDENCE_DIR;
	if (!directory) return;
	const fullName = expect.getState().currentTestName;
	const identity = createHash("sha256").update(`${fullName}:${label}`).digest("hex").slice(0, 20);
	writeFileSync(
		resolve(directory, `accepted-${identity}.json`),
		JSON.stringify({ fullName, label, data }, null, 2),
	);
}

export function acceptedObservation(state: () => State) {
	const events: AcceptedEvent[] = [];
	let callId = 0;
	const record = (fields: Omit<AcceptedEvent, keyof State | "ordinal">) => {
		events.push(structuredClone({ ordinal: events.length, ...state(), ...fields }));
	};
	return {
		events,
		provider(event: R1NativeEvent) {
			record({ channel: "provider", ...event });
		},
		wrap(meta: MetaBookkeepingPort): MetaBookkeepingPort {
			return {
				async get(key) {
					const id = ++callId;
					record({ channel: "meta", op: "get", stage: "enter", key, callId: id });
					try {
						const value = await meta.get(key);
						record({ channel: "meta", op: "get", stage: "return", key, callId: id, value });
						return value;
					} catch (error) {
						record({
							channel: "meta",
							op: "get",
							stage: "throw",
							key,
							callId: id,
							error: String(error),
						});
						throw error;
					}
				},
				async set(key, value) {
					const id = ++callId;
					record({ channel: "meta", op: "set", stage: "enter", key, callId: id, value });
					try {
						await meta.set(key, value);
						record({ channel: "meta", op: "set", stage: "return", key, callId: id });
					} catch (error) {
						record({
							channel: "meta",
							op: "set",
							stage: "throw",
							key,
							callId: id,
							error: String(error),
						});
						throw error;
					}
				},
			};
		},
	};
}

export function actualAck(events: AcceptedEvent[], key: string, raw: string, before = Infinity) {
	const returned = events
		.slice()
		.reverse()
		.find(
			(e) =>
				e.ordinal < before &&
				e.channel === "meta" &&
				e.op === "get" &&
				e.stage === "return" &&
				e.key === key &&
				e.value === raw,
		);
	assert.ok(returned, `actual matching GET RETURN required: ${key}`);
	const entered = events.find(
		(e) =>
			e.callId === returned.callId && e.channel === "meta" && e.op === "get" && e.stage === "enter",
	);
	assert.ok(entered && entered.key === key && entered.ordinal < returned.ordinal);
	const put = events
		.slice()
		.reverse()
		.find(
			(e) =>
				e.ordinal < entered.ordinal &&
				e.channel === "meta" &&
				e.op === "set" &&
				e.stage === "enter" &&
				e.key === key &&
				e.value === raw,
		);
	assert.ok(put, "ACK must follow an actual same-key exact-raw put attempt");
	const putEnd = events.find(
		(e) =>
			e.channel === "meta" &&
			e.callId === put.callId &&
			e.op === "set" &&
			["return", "throw"].includes(e.stage),
	);
	assert.ok(
		putEnd && putEnd.ordinal < entered.ordinal,
		"actual put settles before its ACK attempt",
	);
	return { put, putEnd, entered, returned };
}

export function assertArmedRemoval(events: AcceptedEvent[], removal: AcceptedEvent) {
	assert.equal(removal.channel, "provider");
	assert.equal(removal.op, "delete");
	assert.equal(removal.stage, "before");
	const rows = new Map(removal.metadata);
	const kKey = [...rows.keys()].find((key) => key.startsWith("backup_replacement_authority:"))!;
	const jKey = kKey.replace("authority:", "journal:");
	const kRaw = rows.get(kKey)!;
	const k = JSON.parse(kRaw) as ReplacementAuthority;
	const jRaw = rows.get(jKey)!;
	const j = JSON.parse(jRaw) as ReplacementJournal;
	assert.equal(k.transition.kind, "remove");
	assert.equal(k.transition.fromRevision, k.revision);
	assert.equal(k.transition.acceptedJ, jRaw);
	assert.equal(k.transition.nextJ, jRaw);
	actualAck(events, kKey, kRaw, removal.ordinal);
	actualAck(events, jKey, jRaw, removal.ordinal);
	const target = k.receipts.find((r: { id: string }) => r.id === k.transition.targetReceiptId);
	const survivor = k.receipts.find((r: { id: string }) => r.id === k.transition.survivorReceiptId);
	assert.ok(target && survivor);
	assert.equal(target.document.uri, removal.uri);
	assert.notEqual(survivor.document.uri, removal.uri);
	for (const receipt of [target, survivor]) {
		const role = Object.values(j.roles).find((r) => r?.uri === receipt.document.uri);
		assert.ok(role);
		assert.deepEqual({ name: role.name, uri: role.uri, kind: role.kind }, receipt.document);
		assert.deepEqual({ byteLength: role.byteLength, sha256: role.sha256 }, receipt.content);
		const creator =
			receipt.origin.kind === "created"
				? receipt.origin.creatorOperationId
				: receipt.origin.kind === "v1-current"
					? receipt.origin.operationId
					: null;
		assert.equal(role.creatorOperationId, creator);
	}
	const listed = events
		.slice()
		.reverse()
		.find(
			(e) =>
				e.ordinal < removal.ordinal &&
				e.channel === "provider" &&
				e.op === "list" &&
				e.stage === "after",
		);
	assert.ok(listed, "fresh complete successful inventory precedes deletion");
	assert.deepEqual(
		listed.documents,
		removal.documents,
		"fresh complete inventory still matches the exact deletion state",
	);
	const exactTarget = listed.documents.filter((d) => d.name === target.document.name);
	assert.equal(exactTarget.length, 1);
	assert.equal(exactTarget[0]!.uri, target.document.uri);
	const document = removal.documents.find((d) => d.uri === survivor.document.uri)!;
	assert.ok(document && document.kind === "file" && document.name === survivor.document.name);
	assert.equal(Buffer.byteLength(document.bytes), survivor.content.byteLength);
	assert.equal(createHash("sha256").update(document.bytes).digest("hex"), survivor.content.sha256);
	if (document.rawBytes) assert.deepEqual(document.rawBytes, [...Buffer.from(document.bytes)]);
	const lastMutation = events
		.slice()
		.reverse()
		.find(
			(e) =>
				e.ordinal < removal.ordinal &&
				e.channel === "provider" &&
				["create", "write", "delete"].includes(e.op),
		);
	for (const op of ["read", "bytes"])
		assert.ok(
			events.some(
				(e) =>
					e.ordinal > (lastMutation?.ordinal ?? -1) &&
					e.ordinal < removal.ordinal &&
					e.channel === "provider" &&
					e.op === op &&
					e.stage === "after" &&
					e.uri === document.uri,
			),
			"fresh independent survivor text and bytes returned before deletion",
		);
	return { k, j, target, survivor, document };
}

export function assertRetainedPair(
	events: AcceptedEvent[],
	removal: AcceptedEvent,
	expected: string[],
) {
	const [key, raw] = removal.metadata.find(([key]) => key.startsWith("backup_retention_handoff:"))!;
	assert.ok(raw, "actual retained ledger exists before fragment removal");
	const ledger = JSON.parse(raw);
	assert.equal(ledger.pair.phase, "retained");
	assert.equal(ledger.pair.members.length, 2);
	actualAck(events, key, raw, removal.ordinal);
	const lastMutation = events
		.slice()
		.reverse()
		.find(
			(e) =>
				e.ordinal < removal.ordinal &&
				e.channel === "provider" &&
				["create", "write", "delete"].includes(e.op),
		);
	for (const [index, member] of ledger.pair.members.entries()) {
		const archive = member.archive;
		assert.ok(archive);
		assert.notEqual(archive.document.uri, removal.uri);
		const document = removal.documents.find((d) => d.uri === archive.document.uri)!;
		assert.ok(document && document.kind === "file" && document.name === archive.document.name);
		assert.equal(document.bytes, expected[index]);
		assert.equal(Buffer.byteLength(document.bytes), archive.content.byteLength);
		assert.equal(createHash("sha256").update(document.bytes).digest("hex"), archive.content.sha256);
		assert.deepEqual(archive.content, member.content);
		if (document.rawBytes) assert.deepEqual(document.rawBytes, [...Buffer.from(expected[index]!)]);
		for (const op of ["read", "bytes"])
			assert.ok(
				events.some(
					(e) =>
						e.ordinal > (lastMutation?.ordinal ?? -1) &&
						e.ordinal < removal.ordinal &&
						e.channel === "provider" &&
						e.op === op &&
						e.stage === "after" &&
						e.uri === document.uri,
				),
				"both retained archives were independently reread before release",
			);
	}
}

export function assertEmptySettlement(
	before: State,
	after: State,
	events: AcceptedEvent[],
	jKey: string,
) {
	const kKey = jKey.replace("journal:", "authority:");
	const prior = new Map(before.metadata),
		next = new Map(after.metadata);
	const jRaw = prior.get(jKey)!;
	const j = JSON.parse(jRaw);
	const oldK = JSON.parse(prior.get(kKey)!);
	const newK = JSON.parse(next.get(kKey)!);
	assert.deepEqual(before.documents, []);
	assert.deepEqual(after.documents, before.documents);
	assert.equal(j.source, null);
	assert.deepEqual(j.roles, { F: null, P: null, T: null });
	assert.equal(oldK.transition.nextJ, jRaw);
	assert.ok(oldK.transition.fromRevision < oldK.revision);
	assert.equal(newK.revision, oldK.revision);
	assert.deepEqual(newK, {
		...oldK,
		transition: {
			...oldK.transition,
			kind: "checkpoint",
			fromOperationId: oldK.operation.id,
			fromRevision: oldK.revision,
			acceptedJ: jRaw,
			nextJ: jRaw,
		},
	});
	assert.deepEqual(
		after.metadata.filter(([key]) => key !== kKey),
		before.metadata.filter(([key]) => key !== kKey),
	);
	const puts = events.filter((e) => e.channel === "meta" && e.op === "set" && e.stage === "enter");
	assert.deepEqual(
		puts.map((e) => e.key),
		[kKey],
	);
	const ack = actualAck(events, kKey, next.get(kKey)!);
	const inventory = events.find(
		(e) => e.channel === "provider" && e.op === "list" && e.stage === "after",
	);
	assert.ok(inventory && inventory.ordinal < puts[0]!.ordinal);
	assert.deepEqual(inventory.documents, []);
	assert.ok(ack.returned.ordinal > puts[0]!.ordinal);
	assert.deepEqual(
		events.filter((e) => e.channel === "provider" && ["create", "write", "delete"].includes(e.op)),
		[],
	);
}
