import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jest, expect as jestExpect } from "@jest/globals";
import {
	R1_F,
	R1_P,
	R1_REFERENCE,
	R1_T,
	R1_TIMES,
	r1Bytes,
	r1Entries,
} from "./r1-atdd-fixtures.ts";
import {
	assertRun9MutationAuthority,
	createRun9Fixture,
	RUN9_C,
	type Run9Event,
	run9ResetMocks,
} from "./r1-run9.test-helper.ts";
import {
	auditObservation,
	byteReceipt,
	createObservationCapture,
	freeze,
	hash,
	parseUnambiguousJSON,
	persistObservation,
} from "./r1-run11-observation.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { serializeSnapshot } from "./serializer.ts";

export const R11_TIME_R = "2026-11-19T04:00:00.000Z";
export const r11EntriesR = () =>
	r1Entries("C").map((entry) => ({
		...entry,
		id: "synthetic-r1-D",
		expression: "Fixture D",
		notes: `D${entry.notes.slice(1)}`,
		logged_at: R11_TIME_R,
		activity_at: R11_TIME_R,
	}));
export const R11_EXPECTED = freeze({
	A: r1Bytes("A"),
	B: r1Bytes("B"),
	Q: r1Bytes("C"),
	R: serializeSnapshot(r11EntriesR(), R11_TIME_R, { milestone_backup_suggestion_dismissed: "1" }),
});
const canonicalKept = /^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/;
const space =
	/^forgetfuldrinker-backup\.space\.[1-9][0-9]*\.(?:json|previous\.json|tmp\.json|proof\.txt)$/;
const prefix = hash(R1_REFERENCE.uri);
export const R11_L = `backup_retention_handoff:${prefix}`;
export const R11_S = `backup_replacement_space:${prefix}`;

/** Adds actual-call observation without changing any original test source, callback or fault counter. */
export function createRun11Fixture() {
	const f = createRun9Fixture(false);
	jest.doMock("expo", () => ({
		requireNativeModule: (name: string) => {
			assert.equal(name, "Project015BackupTree");
			return {
				listChildrenStrict: async (grant: string) => ({
					grant,
					children: new f.saf.NativeDirectory(grant).list().map((h) => {
						const raw = f.saf.documents.get(h.uri)!;
						return {
							documentId: decodeURIComponent(h.uri.split("/document/")[1]!),
							name: raw.name,
							uri: h.uri,
							mimeType: raw.mime,
							kind: raw.kind,
						};
					}),
				}),
			};
		},
	}));
	const sourcePath = "apps/mobile/src/services/backup/r1-run11-fixtures.test-helper.ts";
	const sourceSha256 = hash(readFileSync(resolve(__dirname, "r1-run11-fixtures.test-helper.ts")));
	let boot = 1;
	let call = 0;
	let attempt = 0;
	const originalWrite = f.write.bind(f);
	f.write = async (...args: Parameters<typeof originalWrite>) => {
		attempt++;
		return originalWrite(...args);
	};
	let promisedPair: { A: string; B: string } | null = null;
	const pairLosses: string[] = [];
	let metaFault: {
		select: (key: string, value: string | null, op: string) => boolean;
		phase: "before" | "after";
		hits: number;
	} | null = null;
	const active: Array<Record<string, any>> = [];
	const links: Array<{ ordinal: number; sha256: string; rawJson: string; seq: number }> = [];
	const state = () => ({
		rows: [...f.values].map(([key, raw]) => ({ key, raw })),
		inventory: f.saf.snapshot().map((doc) => ({
			document: { name: doc.name, uri: doc.uri, kind: doc.kind },
			bytes: byteReceipt(
				new Uint8Array(doc.rawBytes ?? Buffer.from(doc.bytes, "utf8")),
				"independent-fixture-backing-store",
			),
		})),
		basis: "independent-fixture-backing-state",
	});
	const capture = createObservationCapture(
		{ path: sourcePath, sourceSha256, site: "actual-host-SDK-and-raw-meta" },
		state,
	);
	const eventClass = (name: string | null, key: string | null) => {
		if (name && canonicalKept.test(name)) return "retention";
		if (name && space.test(name))
			return name.endsWith("proof.txt") ? "space-proof" : "space-replacement";
		if (key === R11_L) return "retention";
		if (key === R11_S) return "dispatch-meta";
		if (
			key?.startsWith(`backup_replacement_space_journal:${prefix}`) ||
			key?.startsWith(`backup_replacement_space_authority:${prefix}`)
		)
			return "space-replacement";
		return "original-baseline";
	};
	const emit = (
		fields: Record<string, any>,
		phase: string,
		output: unknown = null,
		error?: unknown,
	) =>
		capture.emit({
			...fields,
			phase,
			output,
			bootId: `boot-${boot}`,
			attemptId: `boot-${boot}/attempt-${attempt}`,
			error: error
				? {
						name: error instanceof Error ? error.name : "Error",
						message: error instanceof Error ? error.message : String(error),
					}
				: null,
		});
	const begin = (
		op: string,
		channel: string,
		name: string | null,
		uri: string | null,
		key: string | null = null,
		input: unknown = { kind: "void" },
	) => {
		const fields = {
			callId: `boot-${boot}/call-${++call}`,
			op,
			channel,
			eventClass: eventClass(name, key),
			name,
			uri,
			key,
			input,
		};
		const entered = emit(fields, "enter");
		active.push({ fields, seq: entered.seq });
		return fields;
	};
	const end = () => {
		assert.ok(active.pop(), "CAPTURE: missing active producer call");
	};
	const effect = () => {
		const current = active.at(-1);
		assert.ok(current, "CAPTURE: unbound actual backend mutation");
		emit(current.fields, "effect");
	};
	// Observe backend effects AT their actual mutation, including effect-then-throw, not by diff inference.
	const watchDocument = (doc: { bytes: string }) => {
		let bytes = doc.bytes;
		Object.defineProperty(doc, "bytes", {
			enumerable: true,
			configurable: true,
			get: () => bytes,
			set: (next: string) => {
				bytes = next;
				effect();
			},
		});
	};
	const documentSet = f.saf.documents.set.bind(f.saf.documents);
	f.saf.documents.set = (key, value) => {
		documentSet(key, value);
		watchDocument(value);
		effect();
		return f.saf.documents;
	};
	const documentDelete = f.saf.documents.delete.bind(f.saf.documents);
	f.saf.documents.delete = (key) => {
		const result = documentDelete(key);
		if (result) effect();
		return result;
	};
	const metaSet = f.values.set.bind(f.values);
	f.values.set = (key, value) => {
		metaSet(key, value);
		effect();
		return f.values;
	};
	const observe = f.observe.bind(f);
	const installLegacyLinks = () =>
		observe((event) => {
			const rawJson = JSON.stringify(event);
			const current = active.at(-1);
			assert.ok(current, "LEGACY: original event omitted from actual-call capture");
			links.push(
				freeze({ ordinal: f.events.length, sha256: hash(rawJson), rawJson, seq: current.seq }),
			);
			// Observation never throws a semantic assertion into the product or changes original fault order.
			if (promisedPair)
				for (const member of ["A", "B"] as const) {
					if (!f.saf.snapshot().some((doc) => doc.bytes === promisedPair![member]))
						pairLosses.push(`${links.length}/${event.op}/${event.stage}: original ${member} lost`);
				}
		});
	const wrapSync = (target: Record<string, any>, method: string, op: string) => {
		const original = target[method];
		target[method] = function (this: { uri: string; name: string }, ...args: any[]) {
			const name = op === "list" ? "*" : op === "createFile" ? args[0] : this.name;
			const fields = begin(
				op,
				"sdk",
				name,
				this.uri,
				null,
				op === "write" ? { kind: "text", value: args[0] } : { kind: "void" },
			);
			try {
				const returned = original.apply(this, args);
				let output: unknown = { kind: "void" };
				if (op === "list")
					output = returned.every((h: { name?: string }) => typeof h.name === "string")
						? {
								kind: "inventory",
								value: returned.map((h: { name: string; uri: string }) => ({
									name: h.name,
									uri: h.uri,
									kind: h instanceof f.saf.NativeDirectory ? "directory" : "file",
								})),
							}
						: {
								kind: "raw",
								value: JSON.stringify(returned.map((h: { uri: string }) => ({ uri: h.uri }))),
							};
				if (op === "createFile") {
					const actual = f.saf.documents.get(returned.uri);
					output = actual
						? {
								kind: "identity",
								value: { name: actual.name, uri: returned.uri, kind: actual.kind },
							}
						: { kind: "raw", value: returned.uri };
				}
				emit(fields, "return", output);
				return returned;
			} catch (error) {
				emit(fields, "throw", null, error);
				throw error;
			} finally {
				end();
			}
		};
	};
	for (const [method, op] of [
		["list", "list"],
		["createFile", "createFile"],
	])
		wrapSync(f.saf.NativeDirectory.prototype, method!, op!);
	for (const method of ["write", "delete"]) wrapSync(f.saf.NativeFile.prototype, method, method);
	for (const [method, op] of [
		["text", "text"],
		["bytes", "bytes"],
	]) {
		const target = f.saf.NativeFile.prototype as unknown as Record<string, any>;
		const original = target[method!];
		target[method!] = async function (this: { uri: string; name: string }) {
			const fields = begin(op!, "sdk", this.name, this.uri);
			try {
				const returned = await original.call(this);
				emit(fields, "return", {
					kind: op === "text" ? "text" : "bytes",
					value:
						op === "text"
							? returned
							: byteReceipt(Uint8Array.from(returned), "actual-File.bytes-return"),
				});
				return returned;
			} catch (error) {
				emit(fields, "throw", null, error);
				throw error;
			} finally {
				end();
			}
		};
	}
	for (const method of ["get", "set"] as const) {
		const original = f.meta[method].bind(f.meta) as (...args: any[]) => Promise<unknown>;
		(f.meta as unknown as Record<string, any>)[method] = async (key: string, value?: string) => {
			const fields = begin(
				method,
				"meta",
				null,
				null,
				key,
				method === "set" ? { kind: "raw", value } : { kind: "void" },
			);
			try {
				const selected =
					metaFault &&
					metaFault.hits === 0 &&
					metaFault.select(key, method === "set" ? value! : (f.values.get(key) ?? null), method);
				if (selected && metaFault!.phase === "before") {
					metaFault!.hits++;
					throw new Error("actual-run11-meta-reject-before");
				}
				const returned = await original(key, value);
				if (selected && metaFault!.phase === "after") {
					metaFault!.hits++;
					throw new Error("actual-run11-meta-effect-then-throw");
				}
				emit(
					fields,
					"return",
					method === "get" ? { kind: "raw", value: returned } : { kind: "void" },
				);
				return returned;
			} catch (error) {
				emit(fields, "throw", null, error);
				throw error;
			} finally {
				end();
			}
		};
	}
	installLegacyLinks();
	return {
		f,
		capture,
		links,
		armMetaFault(
			select: (key: string, value: string | null, op: string) => boolean,
			phase: "before" | "after",
		) {
			metaFault = { select, phase, hits: 0 };
		},
		metaFaultHits() {
			return metaFault?.hits ?? 0;
		},
		protectPair(expected: { A: string; B: string }) {
			promisedPair = freeze(structuredClone(expected));
		},
		assertEveryPrefix() {
			assert.deepEqual(
				pairLosses,
				[],
				"RETENTION: both original generations must survive EVERY release/handoff prefix",
			);
		},
		nextAttempt() {
			attempt++;
		},
		async interruptB() {
			assert.equal((await f.write("A")).status, "committed", "real A must commit before B fault");
			const a = f.saf.snapshot().find((d) => d.name === R1_F)!;
			assert.equal(a.bytes, R11_EXPECTED.A);
			const expected = freeze({ A: R11_EXPECTED.A, B: R11_EXPECTED.B, aUri: a.uri });
			f.saf.arm({ op: "write", name: R1_T, variant: "close-then-throw" });
			f.saf.onWriteFailure(() => f.saf.setUnavailable(true));
			attempt++;
			const result = await f.production.writer
				.getSnapshotWriterRuntime()
				.enqueue(f.ports("B"), { folderReference: null });
			assert.equal(result.status, "failed");
			assert.equal(f.saf.faultHits(), 1);
			assert.ok(
				f.saf.snapshot().some((d) => d.bytes === expected.B),
				"actual full B effect required",
			);
			assert.ok(
				f.saf.snapshot().some((d) => d.bytes === expected.A),
				"independent original A required",
			);
			return expected;
		},
		reopen() {
			assert.equal(active.length, 0, "REOPEN: live call cannot be abandoned as settled");
			f.cut();
			f.reopen();
			boot++;
			attempt++;
			installLegacyLinks();
		},
		assertBoth(expected: { A: string; B: string }, label: string) {
			for (const member of ["A", "B"] as const)
				assert.ok(
					f.saf
						.snapshot()
						.some((d) => d.bytes === expected[member] && validateSnapshotFile(d.bytes).ok),
					`${label}: original ${member} lost`,
				);
		},
		audit(replacement?: readonly Record<string, any>[]) {
			assert.equal(
				links.length,
				f.events.length,
				"LEGACY: every original event must have a capture link",
			);
			for (const [index, link] of links.entries()) {
				assert.equal(link.ordinal, index + 1);
				assert.equal(link.rawJson, JSON.stringify(f.events[index]));
				assert.equal(link.sha256, hash(link.rawJson));
				const original = JSON.parse(link.rawJson) as Run9Event;
				if (eventClass(original.name ?? null, original.key ?? null) === "original-baseline")
					assertRun9MutationAuthority([original]);
			}
			const auditors: Record<string, (e: Record<string, any>) => void> = {};
			const actualReads = new Map<string, string>();
			const closed = (record: Record<string, any>, keys: string[]) =>
				assert.deepEqual(
					Object.keys(record).sort(),
					[...keys].sort(),
					"RECORD: unknown/missing fields",
				);
			const envelope = (record: Record<string, any>) => {
				assert.equal(record.version, 2);
				assert.deepEqual(record.folder, R1_REFERENCE);
				assert.equal(record.fingerprint, prefix);
				assert.ok(Number.isSafeInteger(record.revision) && record.revision > 0);
			};
			const validateL = (raw: string) => {
				const l = parseUnambiguousJSON(raw);
				closed(l, ["version", "folder", "fingerprint", "revision", "pair", "copy", "release"]);
				envelope(l);
				if (l.pair) {
					closed(l.pair, ["id", "operationId", "spaceId", "baseJ", "baseK", "members", "phase"]);
					assert.ok(["collecting", "retained", "retired"].includes(l.pair.phase));
					assert.equal(l.pair.members.length, 2);
					assert.notEqual(l.pair.members[0].content.sha256, l.pair.members[1].content.sha256);
					for (const m of l.pair.members) {
						closed(m, ["receipt", "content", "archive"]);
						assert.deepEqual(m.content, m.receipt.content);
					}
					if (l.pair.phase !== "collecting") {
						assert.ok(l.pair.members.every((m: any) => m.archive));
						assert.equal(l.copy, null);
					}
				}
				if (l.copy) {
					closed(l.copy, ["id", "member", "requestedName", "phase", "archive"]);
					assert.equal(l.pair.phase, "collecting");
					assert.ok(["A", "B"].includes(l.copy.member));
					assert.ok(canonicalKept.test(l.copy.requestedName));
					assert.ok(["intent", "created", "copied"].includes(l.copy.phase));
					assert.equal(l.copy.archive === null, l.copy.phase === "intent");
				}
				return l;
			};
			const validateS = (raw: string, event: Record<string, any>) => {
				const s = parseUnambiguousJSON(raw);
				closed(s, ["version", "folder", "fingerprint", "revision", "active", "pending", "probe"]);
				envelope(s);
				assert.ok(s.active === null || /^[1-9][0-9]*$/.test(s.active));
				if (s.pending) {
					assert.equal(s.probe, null);
					assert.equal(s.pending.old.spaceId, s.active);
					const rows = new Map(event.snapshot.rows.map((r: any) => [r.key, r.raw]));
					const j = rows.get(`backup_replacement_space_journal:${prefix}`) ?? null;
					const k = rows.get(`backup_replacement_space_authority:${prefix}`) ?? null;
					assert.ok(
						[
							[s.pending.old.j, s.pending.old.k],
							[s.pending.old.j, s.pending.next.pendingK],
							[s.pending.next.j, s.pending.next.pendingK],
							[s.pending.next.j, s.pending.next.settledK],
						].some(([a, b]) => j === a && k === b),
						"SPACE: third or reversed migration prefix",
					);
				}
				return s;
			};
			const common = (event: Record<string, any>) => {
				assert.equal(
					event.eventClass,
					eventClass(event.name, event.key),
					"DISPATCH: class/source mismatch",
				);
				if (event.output?.kind === "bytes") {
					const b = event.output.value;
					const actual = Buffer.from(b.base64, "base64");
					assert.equal(hash(actual), b.sha256);
					assert.equal(actual.length, b.byteLength);
				}
				if (
					event.channel === "meta" &&
					event.op === "get" &&
					event.phase === "return" &&
					event.output?.value !== null
				)
					actualReads.set(event.key, event.output.value);
			};
			for (const op of ["list", "createFile", "text", "bytes", "write", "delete", "get", "set"])
				auditors[`original-baseline/${op}`] = common;
			for (const op of ["createFile", "text", "bytes", "write", "delete", "get", "set"])
				auditors[`retention/${op}`] = (event) => {
					common(event);
					if (event.channel === "meta") {
						assert.equal(event.key, R11_L);
						const raw = op === "set" ? event.input.value : event.output?.value;
						if (typeof raw === "string") validateL(raw);
					} else {
						assert.ok(canonicalKept.test(event.name));
						assert.notEqual(op, "delete", "RETENTION: immutable archive delete");
						const raw = event.snapshot.rows.find((r: any) => r.key === R11_L)?.raw;
						assert.ok(raw, "RETENTION: missing L");
						const l = validateL(raw);
						if (op === "createFile" || op === "write") {
							assert.equal(
								actualReads.get(R11_L),
								raw,
								"RETENTION: no actual exact L acknowledgement",
							);
							assert.equal(l.pair.phase, "collecting");
							assert.equal(l.copy.phase, op === "createFile" ? "intent" : "created");
							assert.equal(l.copy.requestedName, event.name);
							if (op === "write") {
								assert.equal(l.copy.archive.document.uri, event.uri);
								assert.equal(hash(event.input.value), l.copy.archive.content.sha256);
							}
						}
					}
				};
			for (const op of ["get", "set"])
				auditors[`dispatch-meta/${op}`] = (event) => {
					common(event);
					assert.equal(event.channel, "meta");
					assert.equal(event.key, R11_S);
					const raw = op === "set" ? event.input.value : event.output?.value;
					// Proposed set is checked against its prior actual projection; actual returned prefixes below.
					if (typeof raw === "string" && !(op === "set" && event.phase === "enter"))
						validateS(raw, event);
				};
			for (const c of ["space-replacement", "space-proof"])
				for (const op of ["createFile", "text", "bytes", "write", "delete", "get", "set"])
					auditors[`${c}/${op}`] = (event) => {
						common(event);
						const rows = new Map(event.snapshot.rows.map((r: any) => [r.key, r.raw]));
						const raw = rows.get(R11_S);
						if (raw === undefined || raw === null) {
							// VD00 must inspect BOTH extension rows before baseline dispatch.
							// Audit this exact read-only absence class; it grants no space authority.
							assert.equal(c, "space-replacement");
							assert.equal(event.channel, "meta");
							assert.equal(op, "get");
							assert.ok(["enter", "return", "throw"].includes(event.phase));
							const keys = [
								`backup_replacement_space_journal:${prefix}`,
								`backup_replacement_space_authority:${prefix}`,
							];
							assert.ok(keys.includes(event.key));
							assert.ok(keys.every((key) => !rows.has(key) || rows.get(key) === null));
							if (event.phase === "return")
								assert.deepEqual(event.output, { kind: "raw", value: null });
							return;
						}
						assert.ok(typeof raw === "string", "SPACE: no S authority");
						const s = validateS(raw, event);
						if (event.channel === "meta") {
							assert.ok(
								[
									`backup_replacement_space_journal:${prefix}`,
									`backup_replacement_space_authority:${prefix}`,
								].includes(event.key),
							);
							const value = op === "set" ? event.input.value : event.output?.value;
							if (typeof value === "string") {
								const record = parseUnambiguousJSON(value);
								assert.equal(record.version, 2);
								assert.equal(record.spaceId, s.pending?.next.spaceId ?? s.active);
							}
						} else {
							assert.equal(s.pending, null, "SPACE: provider effect during migration");
							assert.ok(s.active);
							assert.ok(
								event.name.startsWith(`forgetfuldrinker-backup.space.${s.active}.`),
								"SPACE: retired/other namespace access",
							);
							if (c === "space-proof") {
								assert.ok(s.probe);
								assert.equal(s.probe.spaceId, s.active);
								assert.equal(s.probe.requestedName, event.name);
								if (op === "createFile" || op === "write" || op === "delete") {
									assert.equal(
										actualReads.get(R11_S),
										raw,
										"PROBE: missing exact S acknowledgement",
									);
									assert.equal(
										s.probe.phase,
										(
											{ createFile: "intent", write: "created", delete: "removing" } as Record<
												string,
												string
											>
										)[op],
									);
								}
								if (op !== "createFile") assert.equal(s.probe.receipt.uri, event.uri);
							} else {
								const jRaw = rows.get(`backup_replacement_space_journal:${prefix}`) as string;
								const kRaw = rows.get(`backup_replacement_space_authority:${prefix}`) as string;
								const j = parseUnambiguousJSON(jRaw);
								const k = parseUnambiguousJSON(kRaw);
								assert.equal(j.version, 2);
								assert.equal(k.version, 2);
								assert.equal(j.spaceId, s.active);
								assert.equal(k.spaceId, s.active);
								assert.equal(j.operationId, k.operation.id);
								assert.deepEqual(j.candidate, k.operation.candidate);
								if (op === "write" || op === "delete") {
									assert.equal(k.transition.fromRevision, k.revision);
									assert.ok([k.transition.acceptedJ, k.transition.nextJ].includes(jRaw));
								}
								if (op === "delete") {
									assert.equal(k.transition.kind, "remove");
									assert.notEqual(k.transition.targetReceiptId, k.transition.survivorReceiptId);
								}
							}
						}
					};
			return auditObservation(capture.ledger(), replacement ?? capture.captured(), auditors);
		},
		async destroy() {
			// Destruction is owned test teardown, not a claimed product cleanup of preserved copies.
			try {
				persistObservation(jestExpect.getState().currentTestName ?? "unnamed-run11-trial", {
					producer: capture.ledger(),
					captured: capture.captured(),
					legacyLinks: links,
					actualLegacyEvents: f.events,
					pairLosses,
					metaFaultHits: metaFault?.hits ?? 0,
					scope: "host fixture + actual production writer; no Android/provider conformance credit",
				});
			} finally {
				observe(null);
				f.values.set = metaSet;
				f.saf.documents.set = documentSet;
				f.saf.documents.delete = documentDelete;
				try {
					await f.destroy();
				} finally {
					f.saf.destroy();
					f.values.clear();
					capture.destroy();
					links.length = 0;
					active.length = 0;
					jest.dontMock("expo");
					run9ResetMocks();
				}
				assert.equal(f.saf.snapshot().length, 0, "CLEANUP: owned provider survived teardown");
			}
		},
	};
}
