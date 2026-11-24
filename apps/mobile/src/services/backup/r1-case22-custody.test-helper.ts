// Host-only actor, never passed to production. No Android move claim.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
	type AcceptedEvent,
	actualAck,
	assertArmedRemoval,
} from "./r1-accepted-amendment.test-helper.ts";
import { R1_F, R1_P, R1_REFERENCE, R1_T, R1_TIMES, r1Bytes } from "./r1-atdd-fixtures.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";
import type { ReplacementAuthority, ReplacementJournal } from "./replacement-types.ts";

export const CASE22_ID =
	"R1-B04/create-P/wrong-suffix/applicable-fixture/recovery-fails-then-next-event";
export const CASE22_ACCEPTANCE = Object.freeze({
	bundleSha256: "093ace7d72f0e93a2e2f271a3fc1d24b84e9ddc07c2a591b983ddea553456e46",
	decisionScopeBindingSha256: "bb42b49de8b6f972d33f5b1643c97915f004585982e1771cb4e143d6dac8e546",
	oldTextSha256: "71085ad6be7dffb85b3df3ad47e6baea0dfc76e6f01607d7d21a4f18108e69ce",
	newTextSha256: "63a01a8ff9f45b3cccbf0b85061c8525278a5dc33759c2ecc826f30384365dc4",
});

export function takeCase22Custody(
	selected: Map<string, R1Document>,
	metadata: Map<string, string>,
	exactUri: string,
) {
	const object = selected.get(exactUri);
	assert.ok(object, "ACTOR_EXACT_OBJECT_REQUIRED");
	assert.equal(object.uri, exactUri);
	assert.equal(object.name, "forgetfuldrinker-backup.previous.json.json");
	assert.equal(object.mime, "application/json");
	assert.equal(object.kind, "file");
	assert.equal(object.bytes, "");
	assert.equal(object.rawBytes?.length ?? 0, 0);
	const original = structuredClone(object);
	const rows = [...metadata];
	const others = [...selected].filter(([uri]) => uri !== exactUri);
	const copies = structuredClone(others);
	// Lexical custody is unreachable by File(uri), Directory.list or product ports.
	const custody = new Map([[exactUri, object]]);
	assert.equal(selected.delete(exactUri), true);
	const prove = () => {
		assert.equal(selected.has(exactUri), false);
		assert.equal(custody.get(exactUri), object);
		assert.deepEqual(object, original, "ACTOR_CUSTODY_BYTES_CHANGED");
	};
	try {
		prove();
		assert.deepEqual([...selected], copies, "ACTOR_CHANGED_KNOWN_COPIES");
		for (const [uri, copy] of others) assert.equal(selected.get(uri), copy);
		assert.deepEqual([...metadata], rows, "ACTOR_CHANGED_RAW_AUTHORITY");
	} catch (error) {
		selected.set(exactUri, object);
		custody.clear();
		throw error;
	}
	return {
		original,
		knownCopies: copies.map(([, doc]) => doc),
		prove,
		restore() {
			prove();
			selected.set(exactUri, object);
			custody.clear();
			assert.equal(selected.get(exactUri), object, "CLEANUP_ACTOR_RESTORE_FAILED");
			assert.deepEqual(object, original);
			assert.equal(custody.size, 0);
		},
		destroyAfterFixture() {
			assert.equal(selected.size, 0, "CLEANUP_SELECTED_FIXTURE_MUST_BE_DESTROYED");
			custody.clear();
			assert.equal(custody.size, 0, "CLEANUP_CUSTODY_DESTRUCTION_FAILED");
		},
	};
}

/** Audit EVERY successor provider event; no unknown-event filter or durable-as-ACK shortcut. */
export function proveCase22Successor(
	events: AcceptedEvent[],
	start: number,
	metadata: Map<string, string>,
	documents: R1Document[],
) {
	const journalKey = [...metadata.keys()].find((key) =>
		key.startsWith("backup_replacement_journal:"),
	);
	assert.ok(journalKey);
	const authorityKey = journalKey.replace("journal:", "authority:");
	assert.ok(metadata.has(authorityKey), "strict successor requires independent K");
	const j = JSON.parse(metadata.get(journalKey)!) as ReplacementJournal;
	assert.equal(j.phase, "completed");
	assert.equal(j.bookkeeping, true);
	const identity = (text: string) => ({
		byteLength: Buffer.byteLength(text),
		sha256: createHash("sha256").update(text).digest("hex"),
	});
	assert.deepEqual(j.candidate, identity(r1Bytes("B")));
	for (const [role, bytes] of [
		["F", r1Bytes("B")],
		["P", r1Bytes("A")],
	] as const) {
		const receipt = j.roles[role];
		assert.ok(receipt);
		assert.equal(receipt.creatorOperationId, j.operationId);
		assert.deepEqual({ byteLength: receipt.byteLength, sha256: receipt.sha256 }, identity(bytes));
		assert.equal(documents.find((d) => d.uri === receipt.uri)?.bytes, bytes);
	}
	assert.equal(j.roles.T, null);
	const confirmed = JSON.parse(metadata.get("backup_last_confirmed")!);
	assert.deepEqual(confirmed, {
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
		journalKey,
	].map((key) => actualAck(events, key, metadata.get(key)!));
	for (let i = 1; i < acks.length; i++)
		assert.ok(
			acks[i - 1]!.returned.ordinal < acks[i]!.put.ordinal,
			"ordered actual success/confirmation/completion acknowledgements",
		);
	actualAck(events, authorityKey, metadata.get(authorityKey)!);
	let audited = 0;
	const pendingProvider = new Map<string, AcceptedEvent>();
	const pendingMeta = new Map<number, AcceptedEvent>();
	for (const event of events.slice(start)) {
		if (event.channel === "meta") {
			assert.ok(event.callId !== undefined);
			if (event.stage === "enter") {
				assert.equal(pendingMeta.has(event.callId), false);
				pendingMeta.set(event.callId, event);
			} else {
				assert.ok(["return", "throw"].includes(event.stage));
				const call = pendingMeta.get(event.callId);
				assert.ok(call, "actual metadata settlement requires its caller phase");
				assert.equal(call.key, event.key);
				assert.equal(call.op, event.op);
				pendingMeta.delete(event.callId);
			}
			if (event.op === "set")
				assert.ok(
					[
						journalKey,
						authorityKey,
						"backup_folder_reference",
						"backup_auto_configured",
						"backup_last_timestamp",
						"backup_last_confirmed",
					].includes(event.key!),
					"no unrelated successor metadata mutation",
				);
			continue;
		}
		assert.equal(event.channel, "provider");
		audited++;
		assert.ok(["list", "read", "bytes", "create", "write", "delete"].includes(event.op));
		assert.ok(["before", "after"].includes(event.stage));
		const key = `${event.op}:${event.name}`;
		if (event.stage === "before") {
			assert.equal(pendingProvider.has(key), false, "provider caller phase cannot overlap itself");
			pendingProvider.set(key, event);
		} else {
			const call = pendingProvider.get(key);
			assert.ok(call, "provider return requires its actual caller phase");
			if (event.op !== "create") assert.equal(call.uri, event.uri);
			pendingProvider.delete(key);
		}
		if (event.op === "list") {
			assert.equal(event.name, "*");
			assert.equal(event.uri, R1_REFERENCE.uri);
		} else
			assert.ok(
				[R1_F, R1_P, R1_T].includes(event.name!),
				"every successor event has an exact original role",
			);
		if (event.stage !== "before" || !["create", "write", "delete"].includes(event.op)) continue;
		const rows = new Map(event.metadata);
		const rawJ: string = rows.get(journalKey)!;
		const rawK: string = rows.get(authorityKey)!;
		const currentJ = JSON.parse(rawJ) as ReplacementJournal;
		const currentK = JSON.parse(rawK) as ReplacementAuthority;
		actualAck(events, journalKey, rawJ, event.ordinal);
		actualAck(events, authorityKey, rawK, event.ordinal);
		assert.equal(currentK.transition.acceptedJ, rawJ);
		assert.equal(currentK.transition.nextJ, rawJ);
		const role = event.name === R1_F ? "F" : event.name === R1_P ? "P" : "T";
		if (event.op === "delete") {
			const proof = assertArmedRemoval(events, event);
			assert.ok([r1Bytes("A"), r1Bytes("B")].includes(proof.document.bytes));
			continue;
		}
		assert.equal(
			currentJ.phase,
			role === "P" ? "protecting" : role === "T" ? "staging" : "promoting",
		);
		const listed = events
			.slice(start, event.ordinal)
			.reverse()
			.find((e) => e.channel === "provider" && e.op === "list" && e.stage === "after");
		assert.ok(listed, "fresh actual complete inventory before every create/write");
		assert.deepEqual(listed.documents, event.documents);
		if (event.op === "create") {
			assert.equal(currentJ.roles[role], null);
			assert.equal(
				event.documents.some((d) => d.name === event.name),
				false,
			);
		} else {
			const receipt = currentJ.roles[role];
			assert.ok(receipt);
			assert.equal(receipt.uri, event.uri);
			assert.equal(receipt.creatorOperationId, currentJ.operationId);
			const owned = currentK.receipts.find((r) => r.document.uri === event.uri);
			assert.ok(owned && owned.origin.kind === "created");
			assert.equal(owned.origin.creatorOperationId, currentJ.operationId);
			assert.equal(owned.origin.role, role);
			const returnedCreate = events
				.slice(start, event.ordinal)
				.find(
					(e) =>
						e.channel === "provider" &&
						e.op === "create" &&
						e.stage === "after" &&
						e.uri === event.uri &&
						e.name === event.name,
				);
			assert.ok(returnedCreate, "write permission derives from actual returned create identity");
			const returnedWrite = events
				.slice(event.ordinal + 1)
				.find(
					(e) =>
						e.channel === "provider" &&
						e.op === "write" &&
						e.stage === "after" &&
						e.uri === event.uri,
				);
			assert.ok(returnedWrite, "actual write return required");
			assert.equal(
				returnedWrite.documents.find((d) => d.uri === event.uri)?.bytes,
				r1Bytes(role === "P" ? "A" : "B"),
			);
		}
	}
	assert.ok(audited > 0);
	assert.equal(pendingMeta.size, 0, "no missing actual metadata RETURN/THROW");
	assert.equal(pendingProvider.size, 0, "no missing actual provider return");
	return {
		start,
		auditedProviderEvents: audited,
		acknowledgements: acks.map((a) => ({
			key: a.put.key,
			put: a.put.ordinal,
			putSettled: a.putEnd.ordinal,
			get: a.entered.ordinal,
			matchingReturn: a.returned.ordinal,
		})),
	};
}
