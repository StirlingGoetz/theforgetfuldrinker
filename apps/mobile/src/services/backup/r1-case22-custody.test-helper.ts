// Host-only actor, never passed to production. No Android move claim.
import assert from "node:assert/strict";
import type { R1Document } from "./r1-saf-native.test-helper.ts";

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
	prove();
	assert.deepEqual([...selected], copies, "ACTOR_CHANGED_KNOWN_COPIES");
	for (const [uri, copy] of others) assert.equal(selected.get(uri), copy);
	assert.deepEqual([...metadata], rows, "ACTOR_CHANGED_RAW_AUTHORITY");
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
	};
}
