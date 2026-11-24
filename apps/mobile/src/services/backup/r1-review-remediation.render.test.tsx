import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, jest, test } from "@jest/globals";
import {
	acceptedObservation,
	actualAck,
	assertArmedRemoval,
	assertEmptySettlement,
	saveAcceptedEvidence,
} from "./r1-accepted-amendment.test-helper.ts";
import {
	R1_F,
	R1_P,
	R1_PROOF,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import { loadR1Production } from "./r1-saf-native.test-helper.ts";
import type { ReplacementJournal } from "./replacement-types.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";

const journalKey = `backup_replacement_journal:${createHash("sha256").update(R1_REFERENCE.uri).digest("hex")}`;
const otherCreator = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const settingsKeys = ["backup_folder_reference", "backup_auto_configured", "backup_last_timestamp"];

afterEach(() => {
	jest.restoreAllMocks();
	jest.resetModules();
	jest.dontMock("expo-file-system");
	jest.dontMock("expo-file-system/legacy");
	jest.dontMock("react-native");
});

function fixture(prior = false, captureAccepted = false) {
	const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
	const metadata = new Map<string, string>();
	const puts: string[] = [];
	const observation = acceptedObservation(() => ({
		documents: saf.snapshot(),
		metadata: [...metadata],
	}));
	if (captureAccepted) saf.observe((event) => observation.provider(event));
	let production = loadR1Production(saf);
	let offline = false;
	let cutAfter: "prepared" | "staging" | null = null;
	const meta = {
		async get(key: string) {
			if (offline) throw new Error("discarded process metadata read");
			const raw = metadata.get(key) ?? null;
			if (key === journalKey && raw && cutAfter === JSON.parse(raw).phase) {
				cutAfter = null;
				offline = true;
				saf.setUnavailable(true);
			}
			return raw;
		},
		async set(key: string, value: string) {
			if (offline) throw new Error("discarded process metadata write");
			puts.push(key);
			metadata.set(key, value);
		},
	};
	const ports = (generation: keyof typeof R1_TIMES = "B") => ({
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		meta: captureAccepted ? observation.wrap(meta) : meta,
		readEntries: async () => r1Entries(generation),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES[generation],
		proveFolder: true,
	});
	const write = (generation: keyof typeof R1_TIMES = "B") =>
		production.atomicity.runSnapshotWrite(ports(generation), { folderReference: R1_REFERENCE });
	const controller = async () =>
		new production.replacement.SnapshotReplacement(
			ports().filePort.snapshotDocuments!,
			await production.context.resolveReplacementContext(ports()),
		);
	const reopen = () => {
		offline = false;
		saf.setUnavailable(false);
		saf.onWriteFailure(null);
		saf.reopen();
		production.writer.setSnapshotWriterRuntime(null);
		production = loadR1Production(saf);
	};
	return {
		saf,
		observation,
		meta,
		metadata,
		puts,
		write,
		change(reference: typeof R1_REFERENCE) {
			return production.change
				.createChangeFolderFlow({
					picker: { pickFolder: async () => ({ granted: true, reference }) },
					buildFilePort: production.platform.createFolderFilePort,
					writer: production.writer.getSnapshotWriterRuntime(),
					meta,
					readEntries: async () => r1Entries("B"),
					readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
					serialize: production.serializer.serializeSnapshot,
					clock: () => R1_TIMES.B,
				})
				.beginChange();
		},
		controller,
		reopen,
		cutAfter(phase: "prepared" | "staging") {
			cutAfter = phase;
		},
		journal: () => JSON.parse(metadata.get(journalKey)!) as ReplacementJournal,
		async stale(partial = false) {
			saf.arm({
				op: "write",
				name: R1_T,
				variant: partial ? "partial-then-throw" : "close-then-throw",
			});
			saf.onWriteFailure(() => saf.setUnavailable(true));
			assert.equal((await write()).status, "failed");
			reopen();
			assert.ok(this.journal().roles.T);
			assert.equal(this.journal().phase, "needs-recovery");
		},
		destroy() {
			try {
				if (captureAccepted)
					saveAcceptedEvidence("review-original", {
						events: observation.events,
						documents: saf.snapshot(),
						metadata: [...metadata],
						puts,
					});
			} finally {
				production.writer.setSnapshotWriterRuntime(null);
				saf.destroy();
				metadata.clear();
				puts.length = 0;
			}
		},
	};
}

type Fixture = ReturnType<typeof fixture>;
const snapshot = (f: Fixture) => ({ documents: f.saf.snapshot(), metadata: [...f.metadata] });
const settings = (f: Fixture) => settingsKeys.map((key) => f.metadata.get(key));

async function unchangedRefusal(f: Fixture) {
	const before = snapshot(f);
	const putCount = f.puts.length;
	const eventCount = f.saf.events.length;
	const replacement = await f.controller();
	await assert.rejects(
		replacement.recover(),
		/journal|ledger|role|lineage|ownership|refus|metadata unavailable/i,
	);
	await replacement.recoverFailure();
	assert.deepEqual(
		snapshot(f),
		before,
		"invalid authority must preserve exact provider and J bytes",
	);
	assert.equal(f.puts.length, putCount, "invalid authority must perform ZERO J/metadata mutations");
	assert.deepEqual(
		f.saf.events
			.slice(eventCount)
			.filter((event) => ["create", "write", "delete"].includes(event.op)),
		[],
		"invalid authority must perform ZERO provider mutations",
	);
	assert.equal((await f.write()).status, "failed");
	assert.deepEqual(
		snapshot(f),
		before,
		"pipeline failure handling must preserve invalid authority",
	);
	assert.equal(f.puts.length, putCount, "pipeline must not normalize refused J");
}

describe("R1 consolidated review / active creator and empty initialization", () => {
	test("R1-AUTH/final-changed-before-handoff: a second successful read cannot replace the recorded receipt", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			const finalUri = f.journal().roles.F!.uri;
			let reads = 0;
			let prior: ReturnType<typeof snapshot> | undefined;
			let putCount = 0;
			f.saf.observe((event) => {
				if (event.op !== "read" || event.stage !== "before" || event.uri !== finalUri) return;
				// Let recovery and the first retained-receipt verification read A.
				if (++reads !== 3) return;
				f.saf.documents.get(finalUri)!.bytes = r1Bytes("C");
				prior = snapshot(f);
				putCount = f.puts.length;
			});
			assert.equal((await f.write("B")).status, "failed");
			assert.ok(prior, "the provider changes the contents before the prepare checkpoint");
			assert.deepEqual(snapshot(f), prior);
			assert.equal(f.puts.length, putCount);
		} finally {
			f.destroy();
		}
	});
	test("R1-AUTH/wrong-name-previous: ambiguous creation leaves the last acknowledged checkpoint", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			f.saf.arm({ op: "create", name: R1_P, variant: "wrong-suffix" });
			assert.equal((await f.write("B")).status, "failed");
			assert.equal(f.saf.faultHits(), 1);
			assert.equal(f.journal().phase, "protecting");
			assert.equal(f.journal().roles.P, null);
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("A"));
			assert.ok(f.saf.snapshot().some((doc) => doc.name === `${R1_P}.json`));
		} finally {
			f.destroy();
		}
	});
	test("R1-AUTH/final-reappears-after-delete: a new identity preserves the promoting checkpoint", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			const final = f.saf.documents.get(f.journal().roles.F!.uri)!;
			const replacement = { ...final, uri: `${final.uri}-new` };
			let prior: ReturnType<typeof snapshot> | undefined;
			let putCount = 0;
			f.saf.observe((event) => {
				if (event.op !== "delete" || event.stage !== "after" || event.uri !== final.uri) return;
				f.saf.documents.set(replacement.uri, replacement);
				prior = snapshot(f);
				putCount = f.puts.length;
			});
			assert.equal((await f.write("B")).status, "failed");
			assert.ok(prior);
			assert.equal(f.journal().phase, "promoting");
			assert.deepEqual(snapshot(f), prior);
			assert.equal(f.puts.length, putCount);
		} finally {
			f.destroy();
		}
	});
	test("R1-AUTH/nonempty-creation: never overwrite contents the operation did not write", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			let putCount: number | undefined;
			f.saf.observe((event) => {
				if (event.name !== R1_P) return;
				if (event.op === "create" && event.stage === "after") {
					f.saf.documents.get(event.uri)!.bytes = r1Bytes("C");
				}
				if (event.op === "read" && event.stage === "before") putCount ??= f.puts.length;
			});
			assert.equal((await f.write("B")).status, "failed");
			assert.ok(putCount !== undefined);
			assert.equal(f.puts.length, putCount);
			assert.equal(f.journal().phase, "protecting");
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("A"));
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_P)?.bytes, r1Bytes("C"));
		} finally {
			f.destroy();
		}
	});
	for (const reappeared of ["same", "different"] as const) {
		test(`R1-AUTH/previous-delete-${reappeared}: recovery requires unchanged identity`, async () => {
			const f = fixture(false, reappeared === "same");
			try {
				assert.equal((await f.write("A")).status, "committed");
				assert.equal((await f.write("B")).status, "committed");
				const historical = snapshot(f);
				const previous = f.saf.documents.get(f.journal().roles.P!.uri)!;
				const occupant =
					reappeared === "same" ? previous : { ...previous, uri: `${previous.uri}-new` };
				let putCount: number | undefined;
				f.saf.observe((event) => {
					if (reappeared === "same") f.observation.provider(event);
					if (event.op === "delete" && event.stage === "after" && event.uri === previous.uri) {
						f.saf.documents.set(occupant.uri, occupant);
						putCount = f.puts.length;
					}
				});
				assert.equal((await f.write("C")).status, "failed");
				assert.ok(putCount !== undefined);
				assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_P)?.uri, occupant.uri);
				assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("B"));
				if (reappeared === "different") {
					assert.equal(f.journal().phase, "protecting");
					assert.equal(f.puts.length, putCount);
				} else {
					assert.equal(f.journal().phase, "protecting");
					assert.deepEqual(f.saf.documents.get(previous.uri), previous);
					const kKey = journalKey.replace("journal:", "authority:");
					const k = JSON.parse(f.metadata.get(kKey)!);
					assert.equal(k.transition.kind, "remove");
					assert.equal(k.transition.fromRevision, k.revision);
					assert.equal(k.transition.acceptedJ, f.metadata.get(journalKey));
					assert.equal(k.transition.nextJ, f.metadata.get(journalKey));
					assert.equal(
						k.receipts.find((r: { id: string }) => r.id === k.transition.targetReceiptId).document
							.uri,
						previous.uri,
					);
					for (const key of [...settingsKeys, "backup_last_confirmed"])
						assert.equal(f.metadata.get(key), new Map(historical.metadata).get(key));
					const healthyStart = f.observation.events.length;
					// Disable only the original reinsertion; preserve all actual observation.
					f.saf.observe((event) => f.observation.provider(event));
					f.reopen();
					await (await f.controller()).recover();
					const healthy = f.observation.events.slice(healthyStart);
					const removal = healthy.find(
						(e) => e.op === "delete" && e.stage === "before" && e.uri === previous.uri,
					)!;
					assert.ok(removal);
					assertArmedRemoval(f.observation.events, removal);
					const removed = healthy.find(
						(e) => e.op === "delete" && e.stage === "after" && e.uri === previous.uri,
					)!;
					assert.ok(removed);
					const absent = healthy.find(
						(e) =>
							e.ordinal > removed.ordinal &&
							e.op === "list" &&
							e.stage === "after" &&
							!e.documents.some((d) => d.uri === previous.uri),
					);
					assert.ok(absent);
					const clear = healthy.find(
						(e) =>
							e.op === "set" &&
							e.stage === "enter" &&
							e.key === kKey &&
							JSON.parse(e.value!).transition.kind === "remove-clear",
					)!;
					assert.ok(clear && absent.ordinal < clear.ordinal);
					actualAck(f.observation.events, kKey, clear.value!);
					assert.equal(f.journal().phase, "established");
					assert.equal((await f.write("C")).status, "committed");
					assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("C"));
				}
			} finally {
				f.destroy();
			}
		});
	}
	for (const name of [R1_P, R1_F]) {
		test(`R1-AUTH/short-owned-write/${name}: repair retains the last complete backup`, async () => {
			const f = fixture();
			try {
				assert.equal((await f.write("A")).status, "committed");
				const previousSettings = settings(f);
				let shortWrites = 0;
				f.saf.observe((event) => {
					if (event.op !== "write" || event.stage !== "after" || event.name !== name || shortWrites)
						return;
					const doc = f.saf.documents.get(event.uri)!;
					doc.bytes = doc.bytes.slice(0, Math.floor(doc.bytes.length / 2));
					shortWrites++;
				});
				assert.equal((await f.write("B")).status, "failed");
				assert.equal(shortWrites, 1);
				assert.equal(f.journal().phase, "established");
				assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("A"));
				assert.equal(
					f.saf.snapshot().find((doc) => doc.name === R1_P)?.bytes,
					name === R1_F ? r1Bytes("A") : undefined,
				);
				assert.equal(
					f.saf.snapshot().some((doc) => doc.name === R1_T),
					false,
				);
				assert.deepEqual(settings(f), previousSettings);
				f.reopen();
				assert.equal((await f.write("B")).status, "committed");
			} finally {
				f.destroy();
			}
		});
	}
	test("R1-AUTH/completed-final-shortened: reconcile leaves the journal and documents unchanged", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			assert.equal((await f.write("B")).status, "committed");
			f.reopen();
			const final = f.saf.documents.get(f.journal().roles.F!.uri)!;
			final.bytes = final.bytes.slice(0, Math.floor(final.bytes.length / 2));
			await unchangedRefusal(f);
		} finally {
			f.destroy();
		}
	});
	test("R1-AUTH/carried-previous-shortened: removal refuses without rewriting the journal", async () => {
		const f = fixture();
		try {
			assert.equal((await f.write("A")).status, "committed");
			assert.equal((await f.write("B")).status, "committed");
			let baseline: ReturnType<typeof snapshot> | undefined;
			let eventStart = 0;
			let putCount = 0;
			f.saf.observe((event) => {
				if (
					baseline ||
					event.op !== "read" ||
					event.stage !== "before" ||
					event.name !== R1_P ||
					f.journal().phase !== "protecting"
				)
					return;
				const previous = f.saf.documents.get(event.uri)!;
				previous.bytes = previous.bytes.slice(0, Math.floor(previous.bytes.length / 2));
				baseline = snapshot(f);
				eventStart = f.saf.events.length;
				putCount = f.puts.length;
			});
			assert.equal((await f.write("C")).status, "failed");
			assert.ok(baseline, "the provider changes P during the authorized removal check");
			assert.deepEqual(snapshot(f), baseline);
			assert.equal(
				f.puts.length,
				putCount,
				"failure handling leaves the protecting checkpoint intact",
			);
			assert.deepEqual(
				f.saf.events
					.slice(eventStart)
					.filter((event) => ["create", "write", "delete"].includes(event.op)),
				[],
			);
		} finally {
			f.destroy();
		}
	});
	for (const partial of [false, true]) {
		test(`R1-AL0${partial ? 2 : 1}-wrong-creator-${partial ? "partial" : "complete"}-T: ZERO document/J mutation`, async () => {
			const f = fixture(true);
			try {
				await f.stale(partial);
				const journal = f.journal();
				assert.notEqual(journal.operationId, otherCreator);
				journal.roles.T!.creatorOperationId = otherCreator;
				f.metadata.set(journalKey, JSON.stringify(journal));
				await unchangedRefusal(f);
			} finally {
				f.destroy();
			}
		});
	}
	for (const phase of ["prepared", "protecting", "protected"] as const) {
		test(`R1-AL03-phase-role-contradictions/${phase}: current creator cannot authorize impossible T`, async () => {
			const f = fixture(true);
			try {
				await f.stale();
				const journal = f.journal();
				journal.phase = phase;
				f.metadata.set(journalKey, JSON.stringify(journal));
				await unchangedRefusal(f);
			} finally {
				f.destroy();
			}
		});
	}
	test("R1-AL04-active-content-binding: contradictory T candidate never mutates J", async () => {
		const f = fixture(true);
		try {
			await f.stale();
			const journal = f.journal();
			journal.roles.T!.sha256 = "0".repeat(64);
			f.metadata.set(journalKey, JSON.stringify(journal));
			await unchangedRefusal(f);
		} finally {
			f.destroy();
		}
	});
	test("R1-AL05-same-operation-cleanup: complete independent A survives valid T cleanup", async () => {
		const f = fixture(true);
		try {
			await f.stale();
			await (await f.controller()).recover();
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("A"));
			assert.equal(
				f.saf.snapshot().some((doc) => doc.name === R1_T),
				false,
			);
			assert.deepEqual(settings(f), [undefined, undefined, undefined]);
		} finally {
			f.destroy();
		}
	});
	test("R1-AL06-carried-P-rollover: A to B to C across fresh adapters retains actual prior authority", async () => {
		const f = fixture();
		try {
			for (const generation of ["A", "B", "C"] as const) {
				assert.equal((await f.write(generation)).status, "committed");
				f.reopen();
			}
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_F)?.bytes, r1Bytes("C"));
			assert.equal(f.saf.snapshot().find((doc) => doc.name === R1_P)?.bytes, r1Bytes("B"));
		} finally {
			f.destroy();
		}
	});
	for (const field of ["F-creator", "P-creator", "bookkeeping", "T"] as const) {
		test(`R1-AL07-completed-validation-preserved/${field}`, async () => {
			const f = fixture();
			try {
				assert.equal((await f.write("A")).status, "committed");
				assert.equal((await f.write("B")).status, "committed");
				f.reopen();
				const journal = f.journal();
				if (field === "F-creator") journal.roles.F!.creatorOperationId = otherCreator;
				if (field === "P-creator") journal.roles.P!.creatorOperationId = otherCreator;
				if (field === "bookkeeping") journal.bookkeeping = false;
				if (field === "T")
					journal.roles.T = {
						...journal.roles.F!,
						name: R1_T,
						uri: `${R1_REFERENCE.uri}/contradiction`,
					};
				f.metadata.set(journalKey, JSON.stringify(journal));
				await unchangedRefusal(f);
			} finally {
				f.destroy();
			}
		});
	}
	for (const failure of ["reject-before", "prepared", "staging"] as const) {
		test(`R1-EL0${failure === "reject-before" ? 1 : failure === "prepared" ? 2 : 3}-${failure}-retry: no metadata/time fabrication, fresh setup commits`, async () => {
			const f = fixture(false, failure !== "reject-before");
			try {
				if (failure === "reject-before") f.saf.arm({ op: "create", name: R1_T, variant: failure });
				else f.cutAfter(failure);
				await f.write(); // A cut has no observable operation result.
				assert.deepEqual(settings(f), [undefined, undefined, undefined]);
				assert.deepEqual(f.saf.snapshot(), []);
				f.reopen();
				const before = snapshot(f);
				const priorOperation = f.journal().operationId;
				const recoveryStart = f.observation.events.length;
				await (await f.controller()).recover();
				if (failure === "reject-before") {
					assert.deepEqual(
						snapshot(f),
						before,
						"empty classification never rewrites J or metadata",
					);
				} else {
					assertEmptySettlement(
						before,
						snapshot(f),
						f.observation.events.slice(recoveryStart),
						journalKey,
					);
				}
				const settled = snapshot(f);
				const settledPuts = f.puts.length;
				await (await f.controller()).recover();
				assert.deepEqual(snapshot(f), failure === "reject-before" ? before : settled);
				assert.equal(f.puts.length, settledPuts);
				assert.equal((await f.write()).status, "committed", "healthy same-folder setup must retry");
				assert.notEqual(f.journal().operationId, priorOperation);
				const final = f.saf.snapshot().find((doc) => doc.name === R1_F);
				assert.equal(final?.bytes, r1Bytes("B"));
				assert.equal(validateSnapshotFile(final!.bytes).ok, true);
				assert.deepEqual(settings(f), [JSON.stringify(R1_REFERENCE), "1", R1_TIMES.B]);
			} finally {
				f.destroy();
			}
		});
	}
	for (const name of [R1_F, R1_P, R1_T, R1_PROOF]) {
		for (const bytes of ["partial synthetic original", r1Bytes("B")]) {
			test(`R1-EL06-unrecorded-occupant-refusal/${name}/${bytes.startsWith("partial") ? "partial" : "complete"}: no metadata/time fabrication`, async () => {
				const f = fixture();
				try {
					f.cutAfter("staging");
					await f.write();
					f.reopen();
					f.saf.seed({ name, bytes });
					await unchangedRefusal(f);
				} finally {
					f.destroy();
				}
			});
		}
	}
	test("R1-EL04-change-empty-target-retry: old generation, ledger and time survive rejected new-folder setup", async () => {
		const f = fixture();
		const target = {
			...R1_REFERENCE,
			uri: "content://r1.synthetic.documents/tree/retry-target",
			displayName: "Retry target",
		};
		try {
			assert.equal((await f.write("A")).status, "committed");
			const original = snapshot(f);
			const priorSettings = settings(f);
			f.saf.arm({ op: "create", name: R1_T, variant: "reject-before" });
			assert.equal((await f.change(target)).arm, "failed-held");
			assert.deepEqual(
				settings(f),
				priorSettings,
				"failed change never fabricates new folder/time",
			);
			assert.deepEqual(f.saf.snapshot(), original.documents);
			assert.equal(
				f.metadata.get(journalKey),
				original.metadata.find(([key]) => key === journalKey)?.[1],
			);
			f.reopen();
			assert.equal((await f.change(target)).arm, "committed");
			for (const doc of original.documents) assert.deepEqual(f.saf.documents.get(doc.uri), doc);
			assert.equal(
				f.metadata.get(journalKey),
				original.metadata.find(([key]) => key === journalKey)?.[1],
			);
			assert.deepEqual(settings(f), [JSON.stringify(target), "1", R1_TIMES.B]);
		} finally {
			f.destroy();
		}
	});
	for (const phase of ["prepared", "staging"] as const) {
		for (const failure of ["put-after", "read-throw", "read-mismatch"] as const) {
			test(`R1-EL05-empty-checkpoint-uncertainty/${phase}/${failure}: current attempt stops; fresh proven empty retry`, async () => {
				const f = fixture(false, true);
				let fired = false;
				try {
					const get = f.meta.get.bind(f.meta);
					const set = f.meta.set.bind(f.meta);
					const matches = (key: string, raw: string | null) =>
						key === journalKey && raw && JSON.parse(raw).phase === phase && !fired;
					if (failure === "put-after")
						jest.spyOn(f.meta, "set").mockImplementation(async (key, raw) => {
							await set(key, raw);
							if (matches(key, raw)) {
								fired = true;
								throw new Error("checkpoint put after effect");
							}
						});
					else
						jest.spyOn(f.meta, "get").mockImplementation(async (key) => {
							const raw = await get(key);
							if (!matches(key, raw)) return raw;
							fired = true;
							if (failure === "read-throw") throw new Error("checkpoint read unavailable");
							return `${raw} `;
						});
					const result = await f.write();
					assert.equal(fired, true);
					const attempt = f.observation.events.find(
						(e) =>
							e.op === "set" &&
							e.stage === "enter" &&
							e.key === journalKey &&
							JSON.parse(e.value!).phase === phase,
					)!;
					assert.ok(attempt);
					if (failure === "put-after") {
						assert.equal(result.status, "committed");
						const thrown = f.observation.events.find(
							(e) => e.callId === attempt.callId && e.stage === "throw",
						)!;
						assert.ok(thrown);
						const ack = actualAck(f.observation.events, journalKey, attempt.value!);
						assert.ok(thrown.ordinal < ack.entered.ordinal);
						const dependent = f.observation.events.find(
							(e) =>
								e.ordinal > thrown.ordinal &&
								((e.channel === "meta" && e.op === "set" && e.stage === "enter") ||
									(e.channel === "provider" &&
										["create", "write", "delete"].includes(e.op) &&
										e.stage === "before")),
						)!;
						assert.ok(dependent && ack.returned.ordinal < dependent.ordinal);
						assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("B"));
						assert.deepEqual(settings(f), [JSON.stringify(R1_REFERENCE), "1", R1_TIMES.B]);
						assert.equal(f.journal().phase, "completed");
						const k = JSON.parse(f.metadata.get(journalKey.replace("journal:", "authority:"))!);
						assert.equal(k.transition.acceptedJ, f.metadata.get(journalKey));
						assert.equal(k.transition.nextJ, f.metadata.get(journalKey));
						assert.equal(k.transition.fromRevision, k.revision);
						assert.ok(f.metadata.get("backup_last_confirmed"));
					} else {
						assert.equal(result.status, "failed");
						const returned = f.observation.events.find(
							(e) =>
								e.op === "get" &&
								e.key === journalKey &&
								e.ordinal > attempt.ordinal &&
								e.stage === (failure === "read-throw" ? "throw" : "return"),
						)!;
						assert.ok(returned);
						if (failure === "read-mismatch") assert.equal(returned.value, `${attempt.value} `);
						else assert.match(returned.error!, /checkpoint read unavailable/);
						assert.deepEqual(f.saf.snapshot(), []);
						assert.deepEqual(settings(f), [undefined, undefined, undefined]);
						f.reopen();
						const before = snapshot(f);
						const recoveryStart = f.observation.events.length;
						await (await f.controller()).recover();
						assertEmptySettlement(
							before,
							snapshot(f),
							f.observation.events.slice(recoveryStart),
							journalKey,
						);
						const settled = snapshot(f),
							puts = f.puts.length;
						await (await f.controller()).recover();
						assert.deepEqual(snapshot(f), settled);
						assert.equal(f.puts.length, puts);
						const operation = f.journal().operationId;
						assert.equal((await f.write()).status, "committed");
						assert.notEqual(f.journal().operationId, operation);
						assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes("B"));
					}
				} finally {
					f.destroy();
				}
			});
		}
	}
	for (const contradiction of [
		"needs-recovery",
		"staged",
		"bookkeeping",
		"source",
		"directory",
		"duplicate",
	] as const) {
		test(`R1-EL07-empty-predicate-boundaries/${contradiction}: refusal retains raw J and metadata/time`, async () => {
			const f = fixture();
			try {
				f.cutAfter("staging");
				await f.write();
				f.reopen();
				const journal = f.journal();
				if (contradiction === "needs-recovery" || contradiction === "staged")
					journal.phase = contradiction;
				if (contradiction === "bookkeeping") journal.bookkeeping = true;
				if (contradiction === "source")
					journal.source = {
						name: R1_F,
						kind: "file",
						uri: `${R1_REFERENCE.uri}/missing-source`,
						creatorOperationId: null,
						byteLength: Buffer.byteLength(r1Bytes("A")),
						sha256: createHash("sha256").update(r1Bytes("A")).digest("hex"),
					};
				if (contradiction === "directory") f.saf.seed({ name: R1_T, bytes: "", kind: "directory" });
				if (contradiction === "duplicate") {
					f.saf.seed({ name: R1_T, bytes: r1Bytes("B") });
					f.saf.seed({ name: R1_T, bytes: r1Bytes("B") });
				}
				f.metadata.set(journalKey, JSON.stringify(journal));
				await unchangedRefusal(f);
			} finally {
				f.destroy();
			}
		});
	}
});

describe("R1 host-required wrong-suffix and complete-list absence proof", () => {
	test("R1-WS01/exact R1-B15/create-T/wrong-suffix/first-setup/recovery-fails-then-next-event: ZERO mutation refusal", async () => {
		const f = fixture();
		try {
			f.saf.arm({ op: "create", name: R1_T, variant: "wrong-suffix" });
			assert.equal((await f.write()).status, "failed");
			assert.equal(f.saf.faultHits(), 1);
			assert.deepEqual(
				f.saf.snapshot().map((doc) => doc.name),
				[`${R1_T}.json`],
			);
			assert.equal(f.journal().phase, "staging");
			assert.equal(f.journal().source, null);
			assert.deepEqual(f.journal().roles, { F: null, P: null, T: null });
			assert.deepEqual(settings(f), [undefined, undefined, undefined]);
			f.reopen();
			await unchangedRefusal(f);
		} finally {
			f.destroy();
		}
	});
	for (const name of [
		`${R1_T}.json`,
		`${R1_F}.json`,
		`${R1_P}.unknown`,
		"synthetic-unrecognized.json",
		"notes.txt",
		"no-extension",
	]) {
		for (const complete of [false, true]) {
			test(`R1-WS02-any-occupant-blocks-empty/${name}/${complete ? "complete" : "partial"}: ZERO document/J mutation`, async () => {
				const f = fixture();
				try {
					f.cutAfter("staging");
					await f.write();
					f.reopen();
					assert.equal(f.journal().source, null);
					assert.deepEqual(f.journal().roles, { F: null, P: null, T: null });
					f.saf.seed({ name, bytes: complete ? r1Bytes("A") : "synthetic unowned partial" });
					await unchangedRefusal(f);
				} finally {
					f.destroy();
				}
			});
		}
	}
	for (const kind of ["directory", "duplicate"] as const) {
		test(`R1-WS03-any-${kind}-blocks-empty: no naming or contents authority`, async () => {
			const f = fixture();
			try {
				f.cutAfter("prepared");
				await f.write();
				f.reopen();
				f.saf.seed({
					name: "synthetic-unrecorded",
					bytes: "",
					kind: kind === "directory" ? "directory" : "file",
				});
				if (kind === "duplicate") f.saf.seed({ name: "synthetic-unrecorded", bytes: "" });
				await unchangedRefusal(f);
			} finally {
				f.destroy();
			}
		});
	}
});

const frozenRows = (bi: string): R1MatrixCase[] =>
	readFileSync(
		join(
			process.cwd(),
			"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
			`${bi}.jsonl`,
		),
		"utf8",
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line) as R1MatrixCase);
const recoveryRow = frozenRows("BI-B17").find(
	(row) => row.variant === "normal" && row.fixture === "prior-A",
)!;
const retryRow = frozenRows("BI-B15").find(
	(row) =>
		row.site === "create-T" &&
		row.variant === "reject-before" &&
		row.fixture === "first-setup" &&
		row.recovery === "recovery-fails-then-next-event",
)!;
const suffixRetryRow = frozenRows("BI-B15").find(
	(row) =>
		row.site === "create-T" &&
		row.variant === "wrong-suffix" &&
		row.fixture === "first-setup" &&
		row.recovery === "recovery-fails-then-next-event",
)!;
const nativeCutRetryRow = frozenRows("BI-B15").find(
	(row) =>
		row.site === "create-T" &&
		row.variant === "cut-before" &&
		row.fixture === "first-setup" &&
		row.recovery === "recovery-fails-then-next-event",
)!;
for (const [name, row] of [
	["R1-SO01-post-recovery-survival", recoveryRow],
	["R1-SO02-failed-recovery-next-event", retryRow],
	["R1-EL06-exact-frozen-wrong-suffix-first-setup-refusal", suffixRetryRow],
	["R1-EL03-native-create-T-cut-before-retry", nativeCutRetryRow],
] as const) {
	test(`${name}: exact independent generation/selection oracle`, async () => {
		const scenario = createR1MatrixScenario(row);
		try {
			await scenario.arrange();
			const result = await scenario.exercise();
			await scenario.assertOutcome(result, undefined);
			await scenario.reopenAndRetry();
		} finally {
			scenario.destroy();
		}
	});
}
for (const [name, variant] of [
	["R1-SO03-deletion-plant", "delete"],
	["R1-SO04-corruption-plant", "corrupt"],
] as const) {
	test(`${name}: post-reopen oracle rejects loss and restores exact bytes`, async () => {
		const scenario = createR1MatrixScenario(recoveryRow);
		try {
			await scenario.arrange();
			await scenario.exercise();
			await scenario.reopenAndRetry();
			scenario.proveRecoveryOraclePlant(variant);
		} finally {
			scenario.destroy();
		}
	});
}
