import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { R1_F, R1_P, R1_REFERENCE } from "./r1-atdd-fixtures.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";
import { parseReplacementJournal } from "./replacement-journal.ts";
import type { ReplacementJournal, ReplacementReceipt } from "./replacement-types.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";

const identity = (bytes: string) => ({
	byteLength: Buffer.byteLength(bytes, "utf8"),
	sha256: createHash("sha256").update(bytes).digest("hex"),
});

/** AD-R1-TIME-2: process death has no observable call result. Inspect durable authority. */
export function assertR1CutTimestamp(state: {
	timestamp: string | undefined;
	priorTimestamp: string | undefined;
	operationTimestamp: string;
	expectedNew: string;
	expectedPrior: string | null;
	documents: R1Document[];
	journal: Array<[string, string]>;
}) {
	if (state.timestamp === state.priorTimestamp) return;
	const message =
		"advanced cut timestamp requires exact established replacement and retained ledger";
	assert.equal(state.timestamp, state.operationTimestamp, message);
	const fingerprint = createHash("sha256").update(R1_REFERENCE.uri).digest("hex");
	const key = `backup_replacement_journal:${fingerprint}`;
	assert.equal(state.journal.length, 1, message);
	assert.equal(state.journal[0]?.[0], key, message);
	let journal: ReplacementJournal;
	try {
		journal = parseReplacementJournal(state.journal[0]![1], fingerprint, R1_REFERENCE);
	} catch {
		assert.fail(message);
	}
	assert.ok(["established", "completed"].includes(journal.phase), message);
	assert.deepEqual(journal.candidate, identity(state.expectedNew), message);
	const exact = (receipt: ReplacementReceipt | null, name: string, bytes: string) => {
		assert.ok(receipt, message);
		assert.equal(receipt.name, name, message);
		assert.equal(receipt.creatorOperationId, journal.operationId, message);
		assert.equal(receipt.byteLength, identity(bytes).byteLength, message);
		assert.equal(receipt.sha256, identity(bytes).sha256, message);
		const matches = state.documents.filter((doc) => doc.name === name);
		assert.equal(matches.length, 1, message);
		const doc = matches[0]!;
		assert.equal(doc.uri, receipt.uri, message);
		assert.equal(doc.kind, "file", message);
		assert.equal(doc.bytes, bytes, message);
		assert.equal(validateSnapshotFile(doc.bytes).ok, true, message);
		if (doc.rawBytes) assert.deepEqual(doc.rawBytes, [...Buffer.from(bytes, "utf8")], message);
	};
	exact(journal.roles.F, R1_F, state.expectedNew);
	if (state.expectedPrior !== null) {
		assert.ok(journal.source, message);
		assert.equal(journal.source.byteLength, identity(state.expectedPrior).byteLength, message);
		assert.equal(journal.source.sha256, identity(state.expectedPrior).sha256, message);
		exact(journal.roles.P, R1_P, state.expectedPrior);
	} else {
		assert.equal(journal.source, null, message);
		assert.equal(journal.roles.P, null, message);
	}
}
