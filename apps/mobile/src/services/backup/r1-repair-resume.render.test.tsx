import assert from "node:assert/strict";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	acceptedObservation,
	actualAck,
	assertArmedRemoval,
	saveAcceptedEvidence,
} from "./r1-accepted-amendment.test-helper.ts";
import { captureBound16Sdk } from "./r1-accepted16.test-helper.ts";
import {
	R1_F,
	R1_P,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import { provePriorARetention } from "./r1-prior-a-retention.test-helper.ts";
import { loadR1Production } from "./r1-saf-native.test-helper.ts";

afterEach(() => {
	jest.resetModules();
	jest.restoreAllMocks();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});
describe("R1 repair retains cleanup authority before the next handoff", () => {
	for (const prior of [false, true]) {
		for (const fault of [
			"reject-before",
			"effect-then-throw",
			"readback-reject",
			"readback-mismatch",
		]) {
			test(`R1-TIME/repair-promoting/${prior ? "prior-A" : "first-setup"}/${fault}: no delete without acknowledgement`, async () => {
				const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
				let product = loadR1Production(saf);
				const rows = new Map<string, string>();
				const accepted = fault === "effect-then-throw";
				const reconciled = prior && fault === "reject-before";
				const instrumented = accepted || reconciled;
				const observation = acceptedObservation(() => ({
					documents: saf.snapshot(),
					metadata: [...rows],
				}));
				const sdk = reconciled ? captureBound16Sdk(saf, () => observation.events.length) : null;
				if (instrumented) saf.observe((event) => observation.provider(event));
				let armed = false;
				let hit = 0;
				let rejection = -1;
				const meta = {
					get: async (key: string) => {
						const value = rows.get(key) ?? null;
						if (
							armed &&
							value &&
							key.startsWith("backup_replacement_journal:") &&
							JSON.parse(value).phase === "promoting" &&
							fault.startsWith("readback")
						) {
							hit++;
							if (fault === "readback-reject") throw new Error("R1 repair promoting read rejected");
							return null;
						}
						return value;
					},
					set: async (key: string, value: string) => {
						const target =
							armed &&
							key.startsWith("backup_replacement_journal:") &&
							JSON.parse(value).phase === "promoting";
						if (target && fault === "reject-before") {
							hit++;
							if (reconciled && rejection === -1) rejection = observation.events.length;
							throw new Error("R1 repair promoting put rejected");
						}
						rows.set(key, value);
						if (target && fault === "effect-then-throw") {
							hit++;
							throw new Error("R1 repair promoting put rejected after effect");
						}
					},
				};
				const ports = () => ({
					filePort: product.platform.createFolderFilePort(R1_REFERENCE),
					readEntries: async () => r1Entries("B"),
					readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
					serialize: product.serializer.serializeSnapshot,
					clock: () => R1_TIMES.B,
					meta: instrumented ? observation.wrap(meta) : meta,
				});
				try {
					saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
					saf.onWriteFailure(() => saf.setUnavailable(true));
					assert.equal(
						(await product.atomicity.runSnapshotWrite(ports(), { folderReference: R1_REFERENCE }))
							.status,
						"failed",
					);
					saf.onWriteFailure(null);
					saf.setUnavailable(false);
					saf.reopen();
					product = loadR1Production(saf);
					const before = saf.snapshot();
					const beforeRows = new Map(rows);
					const mutations: string[] = [];
					saf.observe((event) => {
						if (instrumented) observation.provider(event);
						if (["delete", "create", "write"].includes(event.op)) mutations.push(event.op);
					});
					const recoveryStart = observation.events.length;
					armed = true;
					const replacement = new product.replacement.SnapshotReplacement(
						ports().filePort.snapshotDocuments!,
						await product.context.resolveReplacementContext(ports()),
					);
					if (accepted) {
						await replacement.recover();
						const recovery = observation.events.slice(recoveryStart);
						const throws = recovery.filter(
							(e) =>
								e.channel === "meta" &&
								e.op === "set" &&
								e.stage === "throw" &&
								e.key?.startsWith("backup_replacement_journal:"),
						);
						assert.equal(hit, 3, "each original every-promoting fault still fires");
						assert.equal(throws.length, 3);
						const kinds = [];
						for (const thrown of throws) {
							const attempt = recovery.find(
								(e) => e.callId === thrown.callId && e.stage === "enter",
							)!;
							const nextAttempt = recovery.find(
								(e) =>
									e.ordinal > attempt.ordinal &&
									e.channel === "meta" &&
									e.op === "set" &&
									e.stage === "enter" &&
									e.key === thrown.key,
							);
							const ack = actualAck(
								observation.events,
								thrown.key!,
								attempt.value!,
								nextAttempt?.ordinal,
							);
							assert.equal(ack.put.callId, attempt.callId);
							assert.ok(thrown.ordinal < ack.entered.ordinal);
							const kRaw = thrown.metadata.find(([key]) =>
								key.startsWith("backup_replacement_authority:"),
							)![1];
							kinds.push(JSON.parse(kRaw).transition.kind);
						}
						assert.deepEqual(kinds, ["checkpoint", "remove", "remove-clear"]);
						for (const event of recovery) {
							for (const bytes of prior ? [r1Bytes("A"), r1Bytes("B")] : [r1Bytes("B")])
								assert.ok(
									event.documents.some(
										(d) =>
											d.bytes === bytes &&
											(!d.rawBytes || Buffer.from(d.rawBytes).equals(Buffer.from(bytes))),
									),
									"each prefix retains the original complete generation(s)",
								);
							if (event.channel === "provider" && event.op === "delete" && event.stage === "before")
								assertArmedRemoval(observation.events, event);
						}
						for (const key of [
							"backup_last_confirmed",
							"backup_folder_reference",
							"backup_auto_configured",
							"backup_last_timestamp",
						])
							assert.equal(rows.has(key), false);
					} else {
						await assert.rejects(replacement.recover());
						assert.equal(hit, 1, "exact repair checkpoint/readback boundary reached once");
						if (reconciled) {
							provePriorARetention({
								events: observation.events,
								start: recoveryStart,
								rejection,
								sdk: sdk!.calls,
								before,
								beforeRows,
								after: saf.snapshot(),
								rows,
								mutations,
							});
						} else {
							assert.deepEqual(
								mutations,
								[],
								"uncertain promoting checkpoint prevents final delete and subsequent mutation",
							);
							assert.deepEqual(saf.snapshot(), before);
						}
					}
					armed = false;
					saf.reopen();
					product = loadR1Production(saf);
					const fresh = new product.replacement.SnapshotReplacement(
						ports().filePort.snapshotDocuments!,
						await product.context.resolveReplacementContext(ports()),
					);
					await fresh.recover();
					assert.ok(
						saf
							.snapshot()
							.some((doc) => doc.name === R1_F && doc.bytes === r1Bytes(prior ? "A" : "B")),
					);
					assert.equal(
						rows.get("backup_last_timestamp"),
						undefined,
						"fresh recovery never refreshes time",
					);
					assert.equal(rows.get("backup_auto_configured"), undefined);
				} finally {
					try {
						if (instrumented)
							saveAcceptedEvidence("repair-promoting-original", {
								sdk: sdk?.calls,
								rejection,
								events: observation.events,
								hit,
								documents: saf.snapshot(),
								metadata: [...rows],
							});
					} finally {
						sdk?.restore();
						product.writer.setSnapshotWriterRuntime(null);
						saf.destroy();
						rows.clear();
						if (reconciled)
							saveAcceptedEvidence("repair-promoting-original/cleanup", {
								pendingSdkCalls: sdk?.pending(),
								remainingDocuments: saf.documents.size,
								remainingMetadata: rows.size,
							});
					}
				}
			});
		}
	}
	for (const prior of [false, true]) {
		test(`R1-B16-B17/repair-then-replace/${prior ? "prior-A" : "first-setup"}`, async () => {
			const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
			let product = loadR1Production(saf);
			const rows = new Map<string, string>();
			const ports = () => ({
				filePort: product.platform.createFolderFilePort(R1_REFERENCE),
				readEntries: async () => r1Entries("B"),
				readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
				serialize: product.serializer.serializeSnapshot,
				clock: () => R1_TIMES.B,
				meta: {
					get: async (key: string) => rows.get(key) ?? null,
					set: async (key: string, value: string) => {
						rows.set(key, value);
					},
				},
			});
			try {
				saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
				saf.onWriteFailure(() => saf.setUnavailable(true));
				assert.equal(
					(await product.atomicity.runSnapshotWrite(ports(), { folderReference: R1_REFERENCE }))
						.status,
					"failed",
				);
				assert.ok(saf.snapshot().some((doc) => doc.name === R1_T && doc.bytes === r1Bytes("B")));
				saf.onWriteFailure(null);
				saf.setUnavailable(false);
				saf.reopen();
				product = loadR1Production(saf);
				const result = await product.atomicity.runSnapshotWrite(ports(), {
					folderReference: R1_REFERENCE,
				});
				assert.equal(
					result.status,
					"committed",
					"recovery must reconcile owned T before new prepared handoff",
				);
				assert.ok(saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === r1Bytes("B")));
				assert.ok(
					saf
						.snapshot()
						.some((doc) => doc.name === R1_P && doc.bytes === r1Bytes(prior ? "A" : "B")),
				);
				assert.equal(
					saf.snapshot().some((doc) => doc.name === R1_T),
					false,
				);
				const ledger = [...rows.entries()].find(([key]) =>
					key.startsWith("backup_replacement_journal:"),
				);
				assert.equal(JSON.parse(ledger?.[1] ?? "{}").phase, "completed");
			} finally {
				saf.onWriteFailure(null);
				saf.setUnavailable(false);
				saf.reopen();
				product.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
				rows.clear();
			}
		});
	}
});
