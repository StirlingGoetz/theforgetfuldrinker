import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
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
import { createR1MatrixScenario, type R1MatrixCase } from "./r1-matrix.test-helper.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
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
	createIndependentSpaceAudit,
	createObservationCapture,
	freeze,
	hash,
	independentAuthority,
	independentJournal,
	independentRetention,
	independentSpace,
	parseUnambiguousJSON,
	persistObservation,
} from "./r1-run11-observation.test-helper.ts";
import { loadR1Production, type R1NativeEvent } from "./r1-saf-native.test-helper.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";
import { serializeSnapshot } from "./serializer.ts";

// Exact retirement set (2026-11-24 user decision A: keep the safer preservation
// behaviour and retire only the outdated expectations). Each id is a case whose
// original failure was independently re-executed and no longer reproduces, while
// its own hardened observations below still run. A case outside this set must
// still exhibit its original RED failure; a set member must not.
const RESOLVED_ORIGINAL_ORACLE = new Set([
	"R1-B04/create-P/wrong-suffix/applicable-fixture/recovery-fails-then-next-event",
	"R1-B07/create-T/wrong-suffix/applicable-fixture/recovery-fails-then-next-event",
	"R1-B08/write-T/cut-before/first-setup/recovery-fails-then-next-event",
	"R1-B08/write-T/partial-then-throw/first-setup/recovery-fails-then-next-event",
	"R1-B08/write-T/reject-before/first-setup/recovery-fails-then-next-event",
	"R1-B10/create-F/wrong-suffix/prior-A/ordinary",
	"R1-B10/create-F/wrong-suffix/prior-A/recovery-fails-then-next-event",
	"R1-B10/create-F/wrong-suffix/first-setup/ordinary",
	"R1-B10/create-F/wrong-suffix/first-setup/recovery-fails-then-next-event",
	"R1-B10/create-to-receipt-cut/cut-before/prior-A/ordinary",
	"R1-B10/create-to-receipt-cut/cut-before/prior-A/recovery-fails-then-next-event",
	"R1-B10/create-to-receipt-cut/cut-before/first-setup/ordinary",
	"R1-B10/create-to-receipt-cut/cut-before/first-setup/recovery-fails-then-next-event",
	"R1-B10/create-to-receipt-cut/reject-before/prior-A/ordinary",
	"R1-B10/create-to-receipt-cut/reject-before/prior-A/recovery-fails-then-next-event",
	"R1-B10/create-to-receipt-cut/reject-before/first-setup/ordinary",
	"R1-B10/create-to-receipt-cut/reject-before/first-setup/recovery-fails-then-next-event",
	"R1-B15/create-F/wrong-suffix/prior-A/ordinary",
	"R1-B15/create-F/wrong-suffix/prior-A/recovery-fails-then-next-event",
	"R1-B15/create-F/wrong-suffix/first-setup/ordinary",
	"R1-B15/create-F/wrong-suffix/first-setup/recovery-fails-then-next-event",
	"R1-B15/create-P/wrong-suffix/prior-A/recovery-fails-then-next-event",
	"R1-B15/create-P/wrong-suffix/first-setup/recovery-fails-then-next-event",
	"R1-B15/create-T/wrong-suffix/prior-A/recovery-fails-then-next-event",
	"R1-B15/write-T/cut-before/first-setup/recovery-fails-then-next-event",
	"R1-B15/write-T/partial-then-throw/first-setup/recovery-fails-then-next-event",
	"R1-B15/write-T/reject-before/first-setup/recovery-fails-then-next-event",
	"R1-B17/repair-create-F/wrong-suffix/prior-A/ordinary",
	"R1-B17/repair-create-F/wrong-suffix/prior-A/recovery-fails-then-next-event",
	"R1-B17/repair-create-F/wrong-suffix/first-setup/ordinary",
	"R1-B17/repair-create-F/wrong-suffix/first-setup/recovery-fails-then-next-event",
]);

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
	let strictFault: { select: () => boolean; hits: number; error: Error; after: unknown } | null =
		null;
	const f: ReturnType<typeof createRun9Fixture> = createRun9Fixture(false, (saf) => ({
		requireNativeModule: (name: string) => {
			assert.equal(name, "Project015BackupTree");
			return {
				listChildrenStrict: async (grant: string) => {
					if (strictFault && strictFault.hits === 0 && strictFault.select()) {
						strictFault.hits++;
						strictFault.after = structuredClone({
							documents: saf.snapshot(),
							metadata: [...f.values],
						});
						throw strictFault.error;
					}
					return {
						grant,
						children: new saf.NativeDirectory(grant).list().map((h) => {
							const raw = saf.documents.get(h.uri)!;
							return {
								documentId: decodeURIComponent(h.uri.split("/document/")[1]!),
								name: raw.name,
								uri: h.uri,
								mimeType: raw.mime,
								kind: raw.kind,
							};
						}),
					};
				},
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
		plantPrivate(key: string, raw: string) {
			// Explicit fixture input plant, never a claimed product effect.
			metaSet(key, raw);
		},
		armStrictFault(select: () => boolean, error = new Error("one-shot-strict-query-uncertain")) {
			strictFault = { select, error, hits: 0, after: null };
		},
		strictFault() {
			return strictFault;
		},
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
			const activeSpace = f.values.has(R11_S) ? JSON.parse(f.values.get(R11_S)!).active : null;
			const finalName =
				activeSpace === null ? R1_F : `forgetfuldrinker-backup.space.${activeSpace}.json`;
			const tempName =
				activeSpace === null ? R1_T : `forgetfuldrinker-backup.space.${activeSpace}.tmp.json`;
			const a = f.saf.snapshot().find((d) => d.name === finalName)!;
			assert.equal(a.bytes, R11_EXPECTED.A);
			const expected = freeze({ A: R11_EXPECTED.A, B: R11_EXPECTED.B, aUri: a.uri });
			f.saf.arm({ op: "write", name: tempName, variant: "close-then-throw" });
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
			const validateL = independentRetention;
			const validateS = (raw: string, event: Record<string, any>) => {
				const s = independentSpace(raw);
				if (s.pending !== null) {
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
						"SEMANTIC: third or reversed migration prefix",
					);
				}
				return s;
			};
			const semantic = createIndependentSpaceAudit();
			const common = (event: Record<string, any>) => {
				semantic(event);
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
								const record = event.key.startsWith("backup_replacement_space_journal:")
									? independentJournal(value, s.pending?.next.spaceId ?? s.active)
									: independentAuthority(value, s.pending?.next.spaceId ?? s.active);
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

/** Exact original producers, faults and controls; diagnostic witnesses never amend original outcomes. */
export async function run12MatrixCausalWitness(index: number, rowId: string, mechanism: string) {
	const bi = `BI-${rowId.split("/")[0]!.slice(3)}`;
	const rows = readFileSync(
		resolve(
			process.cwd(),
			"../../_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/inventory",
			`${bi}.jsonl`,
		),
		"utf8",
	)
		.trim()
		.split("\n")
		.map((raw) => JSON.parse(raw) as R1MatrixCase);
	const row = rows.find((candidate) => candidate.id === rowId);
	assert.ok(row, `exact frozen original producer: ${rowId}`);
	let scenario!: ReturnType<typeof createR1MatrixScenario>;
	const metaCalls: Array<Record<string, any>> = [];
	let metaCall = 0;
	// Forward the real context and FIFO port exactly once. Only observations are
	// added; actual same-key returns/throws and raw backing state are retained.
	jest.doMock("./replacement-context.ts", () => {
		const actual = jest.requireActual<typeof import("./replacement-context.ts")>(
			"./replacement-context.ts",
		);
		return {
			...actual,
			resolveReplacementContext: async (
				...args: Parameters<typeof actual.resolveReplacementContext>
			) => {
				const context = await actual.resolveReplacementContext(...args);
				const record = (fields: Record<string, unknown>) => {
					const state = scenario.inspect();
					metaCalls.push(
						structuredClone({
							ordinal: metaCalls.length,
							traceIndex: state.trace.length,
							...fields,
							rows: [...state.metadata],
							documents: state.documents,
						}),
					);
				};
				return {
					...context,
					meta: {
						get: async (key: string) => {
							const callId = ++metaCall;
							record({ callId, op: "get", stage: "enter", key });
							try {
								const value = await context.meta.get(key);
								record({ callId, op: "get", stage: "return", key, value });
								return value;
							} catch (error) {
								record({ callId, op: "get", stage: "throw", key, error: String(error) });
								throw error;
							}
						},
						set: async (key: string, value: string) => {
							const callId = ++metaCall;
							record({ callId, op: "set", stage: "enter", key, value });
							try {
								await context.meta.set(key, value);
								record({ callId, op: "set", stage: "return", key });
							} catch (error) {
								record({ callId, op: "set", stage: "throw", key, error: String(error) });
								throw error;
							}
						},
					},
				};
			},
		};
	});
	try {
		scenario = createR1MatrixScenario(row);
	} catch (error) {
		jest.dontMock("./replacement-context.ts");
		throw error;
	}
	const capture = () => {
		const current = scenario.inspect();
		return structuredClone({ ...current, metadata: [...current.metadata] });
	};
	const snapshots: Array<{ stage: string; state: ReturnType<typeof capture> }> = [];
	let originalFailure: string | null = null;
	try {
		await scenario.arrange();
		let result: unknown, thrown: unknown;
		try {
			result = await scenario.exercise();
		} catch (error) {
			thrown = error;
		}
		await scenario.assertOutcome(result, thrown);
		const atCut = capture();
		snapshots.push({
			stage: "original-live-operation-terminal-before-fresh-recovery",
			state: atCut,
		});
		assert.equal(atCut.injectionCount, 1, "one original fault, unmodified counter");
		const currentK = atCut.metadata.find(([key]) =>
			key.startsWith("backup_replacement_authority:"),
		)?.[1];
		assert.ok(currentK, "current exact K evidence is mandatory");
		const k = independentAuthority(currentK, null);
		if (mechanism === "ack-after-throw") {
			const uri = atCut.witnesses[0]!.uri!;
			const fault = atCut.faultState!;
			assert.equal(fault.documents.find((doc) => doc.uri === uri)?.bytes, "");
			assert.equal(JSON.parse(fault.journal[0]!).roles.F.uri, uri);
			assert.equal(atCut.documents.find((doc) => doc.uri === uri)?.bytes, R11_EXPECTED.B);
			const attempted = metaCalls.find(
				(event) =>
					event.op === "set" &&
					event.stage === "enter" &&
					event.key.startsWith("backup_replacement_journal:") &&
					JSON.parse(event.value).roles.F?.uri === uri,
			);
			assert.ok(attempted, "actual J receipt write attempted at the original fault");
			const failed = metaCalls.find(
				(event) =>
					event.ordinal > attempted.ordinal &&
					event.key === attempted.key &&
					event.op === "set" &&
					event.stage === "throw",
			);
			assert.ok(failed, "original after-effect throw is preserved");
			const ack = metaCalls.find(
				(event) =>
					event.ordinal > failed.ordinal &&
					event.key === attempted.key &&
					event.op === "get" &&
					event.stage === "return",
			);
			assert.ok(ack);
			const ackEnter = metaCalls.find(
				(event) => event.callId === ack.callId && event.stage === "enter",
			);
			assert.ok(
				ackEnter &&
					ackEnter.op === "get" &&
					ackEnter.key === attempted.key &&
					ackEnter.ordinal > failed.ordinal,
				"actual same call pairs GET attempt with its matching RETURN",
			);
			assert.equal(
				ack.value,
				attempted.value,
				"actual exact same-key return acknowledges the throwing write",
			);
			const writeIndex = atCut.trace.findIndex(
				(point) =>
					point.event.op === "write" && point.event.stage === "before" && point.event.uri === uri,
			);
			assert.ok(ack.traceIndex <= writeIndex, "real readback precedes the dependent write");
			originalFailure =
				"mapping original uncertain checkpoint does not write F: empty expectation differs from actual acknowledged F=B";
		} else {
			try {
				await scenario.reopenAndRetry();
			} catch (error) {
				assert.ok(
					error instanceof assert.AssertionError,
					"diagnosis must expose an original assertion, not transport/runtime failure",
				);
				originalFailure = error.message;
			}
			if (mechanism === "diagnostic-K-J" && row.variant !== "cut-before")
				assert.equal(
					originalFailure,
					null,
					"real redundant-write repair passes the original oracle",
				);
			// Exact retirement accounting: a resolved arm is only legal for an
			// explicitly retired case, and a retired case may not still be RED.
			if (originalFailure === null)
				assert.ok(
					RESOLVED_ORIGINAL_ORACLE.has(row.id),
					`${row.id}: a resolved original oracle requires an exact retired disposition`,
				);
			else
				assert.ok(
					!RESOLVED_ORIGINAL_ORACLE.has(row.id),
					`${row.id}: an explicitly retired case must no longer reproduce its original failure`,
				);
		}
		const after = capture();
		snapshots.push({ stage: "after-exact-original-recovery-and-retry-prefix", state: after });
		if (mechanism === "create-record-before-J") {
			const uriAtCut = atCut.witnesses[0]!.uri!;
			const attemptedReceipt = metaCalls.find(
				(event) =>
					event.op === "set" &&
					event.stage === "enter" &&
					event.key.startsWith("backup_replacement_journal:") &&
					JSON.parse(event.value).roles.F?.uri === uriAtCut,
			);
			assert.ok(attemptedReceipt, "capture the actual original J receipt-set entry");
			assert.equal(
				new Map<string, string>(attemptedReceipt.rows).get(
					`backup_replacement_authority:${prefix}`,
				),
				currentK,
				"K at the exact ORIGINAL cut equals the pending authority actually inspected before recovery",
			);
			assert.equal(k.transition.kind, "create");
			assert.ok(
				k.transition.fromRevision < k.revision,
				"K create event is pending at the actual original cut",
			);
			const uri = atCut.witnesses[0]!.uri!;
			const next = independentJournal(k.transition.nextJ, null);
			const prior = independentJournal(k.transition.acceptedJ, null);
			assert.equal(prior.roles.F, null);
			assert.equal(next.roles.F.uri, uri);
			const record = k.receipts.find((receipt: any) => receipt.document.uri === uri);
			assert.ok(record);
			assert.equal(record.origin.kind, "created");
			assert.equal(record.origin.role, "F");
			assert.equal(record.origin.creatorOperationId, next.operationId);
			assert.equal(record.origin.eventId, k.transition.eventId);
			assert.ok(
				atCut.trace.some(
					(point) =>
						point.event.op === "create" && point.event.stage === "after" && point.event.uri === uri,
				),
				"exact original returned create exists, not content-derived ownership",
			);
			const release = after.trace.find(
				(point, ordinal) =>
					ordinal >= atCut.trace.length &&
					point.event.op === "delete" &&
					point.event.stage === "before" &&
					point.event.uri === uri,
			);
			assert.ok(release, "fresh recovery actually releases the K-recorded fragment");
			assert.ok(
				release.journal.some((raw) => JSON.parse(raw).roles.F?.uri === uri),
				"J receipt is acknowledged before actual release",
			);
			const survivor = row.fixture === "prior-A" ? R11_EXPECTED.A : R11_EXPECTED.B;
			assert.ok(
				release.documents.some(
					(doc) =>
						doc.uri !== uri &&
						doc.bytes === survivor &&
						(!doc.rawBytes || Buffer.from(doc.rawBytes).equals(Buffer.from(survivor))),
				),
				"independently fixed exact survivor exists at the actual delete cut",
			);
			assert.ok(
				!after.documents.some((doc) => doc.uri === uri),
				"released target was the independently owned fragment",
			);
		} else if (mechanism === "wrong-suffix") {
			const unknown = atCut.documents.filter((doc) =>
				[R1_F, R1_P, R1_T].some((name) => doc.name.startsWith(name) && doc.name !== name),
			);
			assert.equal(unknown.length, 1, "original wrong-suffix plant is present");
			for (const doc of unknown) {
				assert.deepEqual(
					after.documents.find((entry) => entry.uri === doc.uri),
					doc,
					"unowned returned-wrong-name occupant is never changed",
				);
				assert.ok(
					!after.trace
						.slice(atCut.trace.length)
						.some((point) => ["write", "delete", "create"].includes(point.event.op)),
					"fresh refused entry has zero provider effects",
				);
			}
			assert.deepEqual(after.documents, atCut.documents);
			assert.deepEqual(
				after.metadata,
				atCut.metadata,
				"wrong-suffix refusal preserves every private/raw row",
			);
			if (originalFailure !== null)
				assert.match(originalFailure, /fresh recovery must select|explicit later retry result/);
		} else if (mechanism === "diagnostic-K-J") {
			assert.deepEqual(
				after.documents,
				atCut.documents,
				"failed sole-T recovery cannot mutate provider state",
			);
			const rows = new Map(after.metadata),
				before = new Map(atCut.metadata);
			for (const key of [
				"backup_last_timestamp",
				"backup_auto_configured",
				"backup_folder_reference",
				RUN9_C,
			])
				assert.equal(rows.get(key), before.get(key));
			const nextJ = independentJournal(rows.get(`backup_replacement_journal:${prefix}`)!, null);
			const nextK = independentAuthority(rows.get(`backup_replacement_authority:${prefix}`)!, null);
			assert.equal(nextJ.phase, "needs-recovery");
			assert.equal(nextK.transition.nextJ, rows.get(`backup_replacement_journal:${prefix}`));
			assert.equal(nextK.transition.acceptedJ, nextK.transition.nextJ);
			assert.equal(nextK.transition.fromRevision, nextK.revision);
			assert.equal(nextJ.operationId, k.operation.id);
			assert.deepEqual(nextJ.roles, independentJournal(k.transition.nextJ, null).roles);
			if (row.variant === "cut-before" && originalFailure !== null)
				assert.match(originalFailure, /refusal preserves exact state/);
			else {
				assert.equal(originalFailure, null, "the owned diagnostic is acknowledged, not re-failed");
				if (row.variant === "cut-before") {
					// Resolved arm: the fresh retry records exactly one needs-recovery
					// checkpoint for the owned empty T and changes no other metadata row.
					const jKey = `backup_replacement_journal:${prefix}`;
					const kKey = `backup_replacement_authority:${prefix}`;
					for (const [key, value] of before)
						if (key !== jKey && key !== kKey)
							assert.equal(rows.get(key), value, "only the owned diagnostic rows change");
					assert.equal(
						independentJournal(before.get(jKey)!, null).phase,
						"staging",
						"the cut left the owned T in staging",
					);
					const priorK = independentAuthority(before.get(kKey)!, null);
					assert.equal(nextK.revision, priorK.revision + 1, "exactly one checkpoint revision");
					assert.equal(nextK.transition.kind, "checkpoint");
					assert.equal(nextK.transition.fromRevision, nextK.revision);
					assert.deepEqual(nextK.receipts, priorK.receipts, "T receipt identity is retained");
					assert.deepEqual(nextK.operation, priorK.operation);
				} else
					assert.deepEqual(
						after.metadata,
						atCut.metadata,
						"already acknowledged diagnostic never churns K/J",
					);
			}
		}
		return { index, rowId, mechanism, originalFailure, evidence: snapshots };
	} finally {
		try {
			const directory = process.env.R1_RUN12_EVIDENCE_DIR;
			if (directory)
				writeFileSync(
					resolve(directory, `matrix-cause-${index}.json`),
					JSON.stringify(
						{ index, rowId, mechanism, originalFailure, snapshots, metaCalls },
						null,
						2,
					),
				);
		} finally {
			try {
				scenario.destroy();
			} finally {
				jest.dontMock("./replacement-context.ts");
			}
		}
	}
}

// Mirrors the original review fixture's ports, cut timing and backing state.
// Extra records are passive observations at the existing meta/SDK seam.
function createRun12OriginalFixture(prior = false, proveFolder = true) {
	const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: r1Bytes("A") }] : []);
	const metadata = new Map<string, string>();
	let production = loadR1Production(saf);
	let offline = false;
	let cutAfter: "prepared" | "staging" | null = null;
	const trace: Array<Record<string, any>> = [];
	let onNative: ((event: R1NativeEvent) => void) | null = null;
	const snapshot = () => structuredClone({ documents: saf.snapshot(), metadata: [...metadata] });
	const record = (fields: Record<string, unknown>) =>
		trace.push({ ordinal: trace.length, ...fields, state: snapshot() });
	saf.observe((event) => {
		record({ channel: "provider", ...event });
		try {
			onNative?.(event);
		} finally {
			if (onNative) record({ channel: "host-observer-exit", ...event });
		}
	});
	const meta = {
		async get(key: string) {
			record({ channel: "meta", op: "get", stage: "enter", key });
			try {
				if (offline) throw new Error("discarded process metadata read");
				const raw = metadata.get(key) ?? null;
				if (
					key === `backup_replacement_journal:${prefix}` &&
					raw &&
					cutAfter === JSON.parse(raw).phase
				) {
					cutAfter = null;
					offline = true;
					saf.setUnavailable(true);
				}
				record({ channel: "meta", op: "get", stage: "return", key, value: raw });
				return raw;
			} catch (error) {
				record({ channel: "meta", op: "get", stage: "throw", key, error: String(error) });
				throw error;
			}
		},
		async set(key: string, value: string) {
			record({ channel: "meta", op: "set", stage: "enter", key, value });
			try {
				if (offline) throw new Error("discarded process metadata write");
				metadata.set(key, value);
				record({ channel: "meta", op: "set", stage: "effect", key, value });
				record({ channel: "meta", op: "set", stage: "return", key });
			} catch (error) {
				record({ channel: "meta", op: "set", stage: "throw", key, error: String(error) });
				throw error;
			}
		},
	};
	const ports = (generation: keyof typeof R1_TIMES = "B") => ({
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		meta,
		readEntries: async () => r1Entries(generation),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES[generation],
		proveFolder,
	});
	return {
		saf,
		metadata,
		meta,
		trace,
		record,
		snapshot,
		write: (generation: keyof typeof R1_TIMES = "B") =>
			production.atomicity.runSnapshotWrite(ports(generation), { folderReference: R1_REFERENCE }),
		controller: async () =>
			new production.replacement.SnapshotReplacement(
				ports().filePort.snapshotDocuments!,
				await production.context.resolveReplacementContext(ports()),
			),
		cutAfter: (phase: "prepared" | "staging") => {
			cutAfter = phase;
		},
		onNative: (next: typeof onNative) => {
			onNative = next;
		},
		reopen: () => {
			offline = false;
			saf.setUnavailable(false);
			saf.onWriteFailure(null);
			saf.reopen();
			production.writer.setSnapshotWriterRuntime(null);
			production = loadR1Production(saf);
		},
		destroy: () => {
			onNative = null;
			production.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			metadata.clear();
			trace.length = 0;
			jest.restoreAllMocks();
			run9ResetMocks();
			assert.equal(saf.snapshot().length, 0, "CLEANUP: original diagnostic provider destroyed");
		},
	};
}

export async function run12LegacyCausalWitness(
	index: number,
	mechanism: string,
	phase: string,
	fault: string,
) {
	const prior = phase === "prior-A";
	const f = createRun12OriginalFixture(prior, mechanism !== "repair-promoting");
	const jKey = `backup_replacement_journal:${prefix}`,
		kKey = `backup_replacement_authority:${prefix}`;
	const checkpoints: Array<{ stage: string; state: ReturnType<typeof f.snapshot> }> = [];
	let hits = 0;
	try {
		if (mechanism === "repair-promoting") {
			f.saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
			f.saf.onWriteFailure(() => f.saf.setUnavailable(true));
			assert.equal((await f.write()).status, "failed");
			f.reopen();
			checkpoints.push({
				stage: "original-F-partial-failure-before-cold-repair",
				state: f.snapshot(),
			});
			const recoveryStart = f.trace.length;
			const set = f.meta.set.bind(f.meta);
			jest.spyOn(f.meta, "set").mockImplementation(async (key, value) => {
				await set(key, value);
				if (key === jKey && JSON.parse(value).phase === "promoting") {
					hits++;
					f.record({
						channel: "original-injected-fault",
						op: "set",
						stage: "throw",
						key,
						value,
						error: "R1 repair promoting put rejected after effect",
					});
					throw new Error("R1 repair promoting put rejected after effect");
				}
			});
			await (await f.controller()).recover();
			for (const event of f.trace.slice(recoveryStart))
				for (const bytes of prior ? [R11_EXPECTED.A, R11_EXPECTED.B] : [R11_EXPECTED.B])
					assert.ok(
						event.state.documents.some(
							(doc: { bytes: string; rawBytes?: number[] }) =>
								doc.bytes === bytes &&
								(!doc.rawBytes || Buffer.from(doc.rawBytes).equals(Buffer.from(bytes))),
						),
						"every actual repair prefix preserves independently fixed complete generation(s)",
					);
			assert.equal(
				hits,
				3,
				"exact original every-promoting fault fires separately at checkpoint/remove/remove-clear",
			);
			const throws = f.trace.filter((event) => event.channel === "original-injected-fault");
			for (const event of throws) {
				const ack = f.trace.find(
					(next) =>
						next.ordinal > event.ordinal &&
						next.channel === "meta" &&
						next.op === "get" &&
						next.stage === "return" &&
						next.key === jKey,
				);
				assert.ok(ack, "actual same-key GET returned after this particular original throw");
				assert.equal(ack.value, event.value);
				const k = independentAuthority(
					new Map<string, string>(event.state.metadata).get(kKey)!,
					null,
				);
				assert.ok(["checkpoint", "remove", "remove-clear"].includes(k.transition.kind));
			}
			assert.deepEqual(
				throws.map(
					(event) =>
						independentAuthority(new Map<string, string>(event.state.metadata).get(kKey)!, null)
							.transition.kind,
				),
				["checkpoint", "remove", "remove-clear"],
			);
			assert.ok(
				f.saf
					.snapshot()
					.some(
						(doc) => doc.name === R1_F && doc.bytes === (prior ? R11_EXPECTED.A : R11_EXPECTED.B),
					),
			);
			for (const key of [
				RUN9_C,
				"backup_last_timestamp",
				"backup_folder_reference",
				"backup_auto_configured",
			])
				assert.equal(f.metadata.has(key), false, "repair never fabricates success bookkeeping");
		} else if (mechanism === "empty-pending") {
			if (fault === "cut") f.cutAfter(phase as "prepared" | "staging");
			else {
				const get = f.meta.get.bind(f.meta),
					set = f.meta.set.bind(f.meta);
				const matches = (key: string, raw: string | null) =>
					key === jKey && raw && JSON.parse(raw).phase === phase && hits === 0;
				if (fault === "put-after")
					jest.spyOn(f.meta, "set").mockImplementation(async (key, raw) => {
						await set(key, raw);
						if (matches(key, raw)) {
							hits++;
							f.record({
								channel: "original-injected-fault",
								op: "set",
								stage: "throw",
								key,
								value: raw,
								error: "checkpoint put after effect",
							});
							throw new Error("checkpoint put after effect");
						}
					});
				else
					jest.spyOn(f.meta, "get").mockImplementation(async (key) => {
						const raw = await get(key);
						if (!matches(key, raw)) return raw;
						hits++;
						f.record({
							channel: "original-injected-fault",
							op: "get",
							stage: fault === "read-throw" ? "throw" : "return-mismatch",
							key,
							value: fault === "read-throw" ? null : `${raw} `,
						});
						if (fault === "read-throw") throw new Error("checkpoint read unavailable");
						return `${raw} `;
					});
			}
			const result = await f.write();
			if (fault !== "cut") assert.equal(hits, 1, "original fault remains exactly once");
			const original = f.snapshot();
			checkpoints.push({ stage: "original-live-terminal", state: original });
			if (fault === "put-after") {
				assert.equal(
					result.status,
					"committed",
					"exact actual readback permits the original throwing put",
				);
				const thrown = f.trace.find((event) => event.channel === "original-injected-fault")!;
				const ack = f.trace.find(
					(event) =>
						event.ordinal > thrown.ordinal &&
						event.channel === "meta" &&
						event.op === "get" &&
						event.stage === "return" &&
						event.key === jKey,
				);
				assert.ok(ack);
				assert.equal(ack.value, thrown.value);
				assert.ok(
					f.saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === R11_EXPECTED.B),
				);
			} else {
				assert.equal(original.documents.length, 0);
				for (const key of [
					RUN9_C,
					"backup_last_timestamp",
					"backup_folder_reference",
					"backup_auto_configured",
				])
					assert.equal(f.metadata.has(key), false);
				const oldJ = f.metadata.get(jKey)!,
					oldK = f.metadata.get(kKey)!;
				const k = independentAuthority(oldK, null),
					j = independentJournal(oldJ, null);
				assert.equal(j.phase, phase);
				assert.equal(j.source, null);
				assert.deepEqual(j.roles, { F: null, P: null, T: null });
				assert.ok(
					k.transition.fromRevision < k.revision,
					"actual pending event, not group/fingerprint inference",
				);
				assert.equal(k.transition.nextJ, oldJ);
				f.reopen();
				const recoveryStart = f.trace.length;
				await (await f.controller()).recover();
				const recoveryTrace = f.trace.slice(recoveryStart);
				assert.deepEqual(
					recoveryTrace.filter(
						(event) =>
							event.channel === "provider" && ["create", "write", "delete"].includes(event.op),
					),
					[],
					"empty classification settles metadata without any provider mutation",
				);
				assert.deepEqual(
					recoveryTrace
						.filter(
							(event) => event.channel === "meta" && event.op === "set" && event.stage === "effect",
						)
						.map((event) => event.key),
					[kKey],
					"exactly one actual K settlement, no replayed J or other row",
				);
				const settled = f.snapshot();
				checkpoints.push({
					stage: "fresh-recovery-settles-one-real-pending-event",
					state: settled,
				});
				assert.deepEqual(settled.documents, original.documents);
				assert.equal(f.metadata.get(jKey), oldJ);
				const next = independentAuthority(f.metadata.get(kKey)!, null);
				assert.equal(next.revision, k.revision);
				assert.equal(next.transition.fromRevision, next.revision);
				assert.equal(next.transition.kind, "checkpoint");
				assert.equal(next.transition.acceptedJ, oldJ);
				assert.equal(next.transition.nextJ, oldJ);
				assert.deepEqual(
					[...f.metadata].filter(([key]) => key !== kKey),
					original.metadata.filter(([key]) => key !== kKey),
					"ONLY actual K settlement changes",
				);
				await (await f.controller()).recover();
				assert.deepEqual(f.snapshot(), settled, "second empty classification has no writes");
				assert.equal((await f.write()).status, "committed");
				const fresh = independentJournal(f.metadata.get(jKey)!, null);
				assert.notEqual(fresh.operationId, j.operationId);
				assert.ok(
					f.saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === R11_EXPECTED.B),
				);
			}
		} else if (mechanism === "same-delete") {
			assert.equal((await f.write("A")).status, "committed");
			assert.equal((await f.write("B")).status, "committed");
			const before = f.snapshot(),
				j = independentJournal(f.metadata.get(jKey)!, null);
			const previous = f.saf.documents.get(j.roles.P.uri)!;
			f.onNative((event) => {
				if (event.op === "delete" && event.stage === "after" && event.uri === previous.uri) {
					hits++;
					f.saf.documents.set(previous.uri, previous);
				}
			});
			assert.equal((await f.write("C")).status, "failed");
			const stopped = f.snapshot();
			checkpoints.push({
				stage: "original-same-identity-no-op-stops-at-armed-remove",
				state: stopped,
			});
			const k = independentAuthority(f.metadata.get(kKey)!, null),
				currentJ = independentJournal(f.metadata.get(jKey)!, null);
			assert.equal(currentJ.phase, "protecting");
			assert.equal(k.transition.kind, "remove");
			assert.equal(k.transition.fromRevision, k.revision);
			const target = k.receipts.find((receipt: any) => receipt.id === k.transition.targetReceiptId);
			assert.equal(target.document.uri, previous.uri);
			assert.equal(target.document.name, R1_P);
			assert.deepEqual(f.saf.documents.get(previous.uri), previous);
			assert.ok(f.saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === R11_EXPECTED.B));
			for (const key of [
				RUN9_C,
				"backup_last_timestamp",
				"backup_folder_reference",
				"backup_auto_configured",
			])
				assert.equal(f.metadata.get(key), new Map(before.metadata).get(key));
			assert.ok(hits > 0);
			f.onNative(null);
			f.reopen();
			await (await f.controller()).recover();
			assert.equal(independentJournal(f.metadata.get(jKey)!, null).phase, "established");
			assert.equal(
				(await f.write("C")).status,
				"committed",
				"fresh healthy provider completes the actual retained intent then real new request",
			);
			assert.ok(f.saf.snapshot().some((doc) => doc.name === R1_F && doc.bytes === R11_EXPECTED.Q));
		} else assert.fail(`unknown precise causal mechanism ${mechanism}`);
		checkpoints.push({ stage: "strict-positive-successor-terminal", state: f.snapshot() });
	} finally {
		try {
			const directory = process.env.R1_RUN12_EVIDENCE_DIR;
			if (directory)
				writeFileSync(
					resolve(directory, `legacy-cause-${index}.json`),
					JSON.stringify(
						{ index, mechanism, phase, fault, hits, checkpoints, trace: f.trace },
						null,
						2,
					),
				);
		} finally {
			f.destroy();
		}
	}
}
