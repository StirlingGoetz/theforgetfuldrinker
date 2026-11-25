// Acceptance observation only: production owns every create, journal, recovery and write.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jest, expect as jestExpect } from "@jest/globals";
import { createWriteQueue } from "../../data/writer.ts";
import type { SnapshotWriteFaults } from "./atomicity.ts";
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
import {
	loadR1Production,
	type R1NativeEvent,
	type R1StrictTransportFactory,
} from "./r1-saf-native.test-helper.ts";
import type { ReplacementJournal } from "./replacement-types.ts";
import { validateSnapshotFile } from "./restore-decisions.ts";

export const RUN9_ROOT = resolve(__dirname, "../../../../..");
export const RUN9_MAP_PATH = resolve(
	RUN9_ROOT,
	"_bmad-output/test-artifacts/r1-atdd-app-security-remediation-20261119/run9-authority-test-map.json",
);
export const RUN9_HASH = (text: string) => createHash("sha256").update(text).digest("hex");
export const RUN9_J = `backup_replacement_journal:${RUN9_HASH(R1_REFERENCE.uri)}`;
export const RUN9_K = `backup_replacement_authority:${RUN9_HASH(R1_REFERENCE.uri)}`;
export const RUN9_C = "backup_last_confirmed";
export const RUN9_RAW = [
	"backup_folder_reference",
	"backup_auto_configured",
	"backup_last_timestamp",
];
export const RUN9_OTHER = "ffffffff-ffff-4fff-8fff-ffffffffffff";
export const RUN9_EXPECTED = Object.freeze({ G0: r1Bytes("A"), N: r1Bytes("B"), Q: r1Bytes("C") });
type Generation = keyof typeof R1_TIMES;
export type Run9Event = {
	channel: "meta" | "provider";
	op: "get" | "set" | R1NativeEvent["op"];
	stage: "before" | "after";
	key?: string;
	value?: string | null;
	name?: string;
	uri?: string;
	journal: string | null;
	authority: string | null;
	confirmed: string | null;
};
export type Run9Case = {
	id: string;
	site: string;
	fault: string;
	family?: string;
	transition?: string;
	rows?: string[];
	[key: string]: unknown;
};
export function run9Map() {
	const raw = readFileSync(RUN9_MAP_PATH, "utf8");
	assert.equal(RUN9_HASH(raw), "26d324fc4f9ac22b9e07b1adce773b1c3e5114db280dac6f1f5e3c9554d88efd");
	return JSON.parse(raw);
}
export const RUN9_DELETION_ID_SHA256 =
	"aa2c1530d01341d5de28cc5e7e767cfbbe0844180478e61ec2002a71000a7319";
const deletionSites = {
	"intent-K-put": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
	],
	"intent-K-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	"Jretain-put": ["reject-before-effect", "effect-then-throw", "cut-before", "cut-after", "normal"],
	"Jretain-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	"Karmed-put": ["reject-before-effect", "effect-then-throw", "cut-before", "cut-after", "normal"],
	"Karmed-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	"Kclear-put": ["reject-before-effect", "effect-then-throw", "cut-before", "cut-after", "normal"],
	"Kclear-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	"Jclear-put": ["reject-before-effect", "effect-then-throw", "cut-before", "cut-after", "normal"],
	"Jclear-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	"Kcheckpoint-put": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
	],
	"Kcheckpoint-read": [
		"reject-before-effect",
		"effect-then-throw",
		"cut-before",
		"cut-after",
		"normal",
		"readback-mismatch",
		"readback-unavailable",
	],
	delete: ["reject-before-effect", "effect-then-throw", "cut-before", "cut-after", "normal"],
	"absence-read": ["reject-before-effect", "cut-before", "cut-after", "normal"],
};
const deletionFamilies = [
	{ id: "F-promotion", rows: ["A09", "N07"] },
	{ id: "F-repair-prior", rows: ["A04", "A12", "N07"] },
	{ id: "F-repair-first", rows: ["A04", "A12", "N07"] },
	{ id: "P-obsolete", rows: ["A05", "N06", "N07", "N12"] },
	{ id: "P-partial", rows: ["A12", "N07"] },
	{ id: "T-partial", rows: ["A12", "N07"] },
	{ id: "T-complete", rows: ["C04", "N07", "N12"] },
];
export function run9DeletionCases(): Run9Case[] {
	return deletionFamilies.flatMap((family) =>
		Object.entries(deletionSites).flatMap(([site, faults]) =>
			faults.map((fault) => ({
				id: `R1-R9-B01/${family.id}/${site}/${fault}`,
				family: family.id,
				site,
				fault,
				rows: family.rows,
			})),
		),
	);
}
export function run9Record(record: Record<string, unknown>) {
	const directory = process.env.R1_RUN9_EVIDENCE_DIR;
	if (directory)
		appendFileSync(
			resolve(directory, "case-reach.jsonl"),
			`${JSON.stringify({ test: jestExpect.getState().currentTestName, ...record })}\n`,
		);
}

export function createRun9Fixture(
	prior = false,
	strictTransportFactory?: R1StrictTransportFactory,
) {
	const saf = makeR1MatrixSaf(prior ? [{ name: R1_F, bytes: RUN9_EXPECTED.G0 }] : []);
	const values = new Map<string, string>();
	const events: Run9Event[] = [];
	const queue = createWriteQueue();
	const ids = Object.freeze(
		Array.from(
			{ length: 128 },
			(_, n) => `00000000-0000-4000-8000-${String(n + 1).padStart(12, "0")}`,
		),
	);
	let idIndex = 0;
	let production = loadR1Production(saf, strictTransportFactory);
	let observe: ((event: Run9Event) => string | null | undefined) | null = null;
	let offline = false;
	const emit = (event: Omit<Run9Event, "journal" | "authority" | "confirmed">) => {
		if (offline) throw new Error("run9 discarded continuation");
		const complete = {
			...event,
			journal: values.get(RUN9_J) ?? null,
			authority: values.get(RUN9_K) ?? null,
			confirmed: values.get(RUN9_C) ?? null,
		};
		events.push(complete);
		return observe?.(complete);
	};
	const meta = {
		async get(key: string) {
			const before = emit({ channel: "meta", op: "get", key, stage: "before" });
			const value = values.get(key) ?? null;
			const after = emit({ channel: "meta", op: "get", key, value, stage: "after" });
			return after !== undefined ? after : before !== undefined ? before : value;
		},
		async set(key: string, value: string) {
			emit({ channel: "meta", op: "set", key, value, stage: "before" });
			values.set(key, value);
			emit({ channel: "meta", op: "set", key, value, stage: "after" });
		},
	};
	const attach = () =>
		saf.observe((event) => {
			emit({ channel: "provider", ...event });
		});
	attach();
	const ports = (generation: Generation = "B") => ({
		filePort: production.platform.createFolderFilePort(R1_REFERENCE),
		meta,
		writeQueue: queue,
		replacementCrypto: {
			sha256: async (text: string) => RUN9_HASH(text),
			uuid: async () => {
				const id = ids[idIndex++];
				assert.ok(id, "bounded fixed operation IDs exhausted");
				return id;
			},
		},
		readEntries: async () => r1Entries(generation),
		readRecordMeta: async () => ({ milestone_backup_suggestion_dismissed: "1" }),
		serialize: production.serializer.serializeSnapshot,
		clock: () => R1_TIMES[generation],
	});
	return {
		saf,
		values,
		events,
		meta,
		ids,
		ports,
		get production() {
			return production;
		},
		observe(next: typeof observe) {
			observe = next;
		},
		cut() {
			offline = true;
			saf.setUnavailable(true);
		},
		async write(generation: Generation = "B", faults?: SnapshotWriteFaults) {
			return await production.atomicity.runSnapshotWrite(
				ports(generation),
				{ folderReference: R1_REFERENCE },
				faults,
			);
		},
		async established(generation: Generation = "B") {
			await assert.rejects(
				this.write(generation, { at: "after-rename", fatal: true }),
				/injected fault/,
			);
			assert.equal(this.journal().phase, "established");
			assert.equal(this.journal().bookkeeping, false);
			assert.equal(saf.snapshot().find((d) => d.name === R1_F)?.bytes, r1Bytes(generation));
			assert.equal(saf.snapshot().find((d) => d.name === R1_T)?.bytes, r1Bytes(generation));
		},
		async controller() {
			return new production.replacement.SnapshotReplacement(
				ports().filePort.snapshotDocuments!,
				await production.context.resolveReplacementContext(ports()),
			);
		},
		journal() {
			return JSON.parse(values.get(RUN9_J)!) as ReplacementJournal;
		},
		freeze() {
			return structuredClone({ documents: saf.snapshot(), metadata: [...values] });
		},
		reopen() {
			observe = null;
			offline = false;
			saf.setUnavailable(false);
			saf.reopen();
			saf.onWriteFailure(null);
			saf.onPrimitiveFailure(null);
			production.writer.setSnapshotWriterRuntime(null);
			production = loadR1Production(saf, strictTransportFactory);
			attach();
		},
		async destroy() {
			observe = null;
			offline = false;
			saf.setUnavailable(false);
			saf.reopen();
			await queue.enqueue(async () => undefined);
			production.writer.setSnapshotWriterRuntime(null);
			saf.destroy();
			values.clear();
			events.length = 0;
			const cleaned = saf.snapshot().length === 0 && values.size === 0 && events.length === 0;
			run9Record({ cleanup: cleaned, resource: "destroyed-provider-and-private-store" });
			assert.equal(cleaned, true, "run9 fixture cleanup failed");
		},
	};
}
export type Run9Fixture = ReturnType<typeof createRun9Fixture>;
export function assertRun9Survivor(f: Run9Fixture, bytes: string, label: string) {
	assert.ok(
		f.saf
			.snapshot()
			.some(
				(d) =>
					d.kind === "file" &&
					d.bytes === bytes &&
					validateSnapshotFile(d.bytes).ok &&
					(!d.rawBytes || Buffer.from(d.rawBytes).equals(Buffer.from(bytes))),
			),
		`${label}: independent exact generation must survive`,
	);
}
const RUN9_RETAINED_ARCHIVE = /^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/;
/**
 * Retained archives are authorized by the acknowledged private handoff ledger,
 * not by a creation role. Require the exact current-operation archive name/URI.
 */
function assertRun9RetainedAuthority(
	privateRows: ReadonlyMap<string, string> | undefined,
	operationId: string,
	name: string,
	uri: string,
) {
	assert.ok(privateRows, "retained copy requires its private handoff ledger");
	const found: JsonObject[] = [];
	for (const [key, raw] of privateRows) {
		if (!key.startsWith("backup_retention_handoff:")) continue;
		const ledger = JSON.parse(raw) as JsonObject;
		if ((ledger.pair?.operationId as string | undefined) !== operationId) continue;
		for (const member of (ledger.pair?.members ?? []) as JsonObject[]) {
			const archive = member.archive as JsonObject | null;
			if (archive?.document?.name === name && archive?.document?.uri === uri) found.push(archive);
		}
	}
	if (found.length !== 1) {
		const rows = [...privateRows.entries()]
			.filter(([key]) => key.startsWith("backup_retention_handoff:"))
			.map(([key, raw]) => {
				const ledger = JSON.parse(raw) as JsonObject;
				return {
					key,
					operationId: ledger.operationId,
					archives: ((ledger.pair?.members ?? []) as JsonObject[]).map(
						(member) => (member.archive as JsonObject | null)?.document ?? null,
					),
				};
			});
		assert.fail(
			`retained copy is the exact acknowledged archive name/URI (op=${operationId} name=${name} uri=${uri} rows=${JSON.stringify(rows)})`,
		);
	}
	return found[0]!;
}
export function assertRun9MutationAuthority(
	events: Run9Event[],
	privateRows?: ReadonlyMap<string, string>,
) {
	for (const event of events.filter(
		(e) =>
			e.channel === "provider" &&
			e.stage === "before" &&
			["write", "delete"].includes(e.op) &&
			e.name !== "forgetfuldrinker-backup-proof.txt",
	)) {
		assert.ok(
			event.authority,
			"each actual provider write/delete requires independently persisted K",
		);
		const k = JSON.parse(event.authority!);
		assert.equal(k.version, 1);
		const j = object(event.journal)!;
		assert.ok(j, "provider mutation requires an acknowledged closed J");
		assert.equal(k.operation.id, j.operationId);
		assert.deepEqual(k.operation.candidate, j.candidate);
		const live = Object.entries(j.roles).filter(([, receipt]) => receipt !== null) as Array<
			[string, JsonObject]
		>;
		assert.equal(
			new Set(live.map(([, r]) => r.uri)).size,
			live.length,
			"live roles may not alias a URI",
		);
		for (const [role, receipt] of live) {
			const matches = records(k).filter(
				(r: JsonObject) =>
					r.document.name === receipt.name &&
					r.document.uri === receipt.uri &&
					r.content.byteLength === receipt.byteLength &&
					r.content.sha256 === receipt.sha256 &&
					(r.origin.kind === "created"
						? r.origin.creatorOperationId === receipt.creatorOperationId
						: r.origin.kind === "v1-current"
							? r.origin.operationId === receipt.creatorOperationId
							: receipt.creatorOperationId === null),
			);
			assert.equal(
				matches.length,
				1,
				`every live ${role} must have exact independent receipt/content authority`,
			);
			const origin = matches[0].origin;
			assert.ok(
				["created", "v1-current", "legacy-final", "read-only-orphan"].includes(origin.kind),
			);
			if (origin.kind === "created")
				assert.equal(origin.creatorOperationId, receipt.creatorOperationId);
			if (origin.kind === "v1-current") {
				assert.equal(origin.operationId, receipt.creatorOperationId);
				assert.equal(origin.role, role);
			}
		}
		if (event.op === "delete") {
			assert.equal(
				k.transition.kind,
				"remove",
				"a deletion requires retained armed removal intent",
			);
			assert.ok(k.transition.targetReceiptId);
			assert.ok(k.transition.survivorReceiptId);
			assert.notEqual(k.transition.targetReceiptId, k.transition.survivorReceiptId);
			const target = records(k).find((r: JsonObject) => r.id === k.transition.targetReceiptId);
			const survivor = records(k).find((r: JsonObject) => r.id === k.transition.survivorReceiptId);
			assert.equal(target?.document.uri, event.uri);
			assert.equal(target?.document.name, event.name);
			assert.ok(
				live.some(([, receipt]) => receipt.uri === event.uri && receipt.name === event.name),
				"armed intent retains the target in J until exact absence is acknowledged",
			);
			assert.ok(survivor);
			assert.notEqual(target.document.uri, survivor.document.uri);
		} else {
			const phases: Record<string, string[]> = {
				[R1_F]: ["promoting", "repairing"],
				[R1_P]: ["protecting"],
				[R1_T]: ["staging"],
			};
			// Retained archives (`kept.<n>.json`) are copied only while the new final
			// is promoted, and only under the exact acknowledged handoff archive.
			if (RUN9_RETAINED_ARCHIVE.test(event.name ?? "")) {
				assert.equal(
					j.phase,
					"promoting",
					"retained copy is written only while promoting the new final",
				);
				assertRun9RetainedAuthority(privateRows, j.operationId, event.name!, event.uri!);
			} else
				assert.ok(
					phases[event.name!]?.includes(j.phase),
					`write requires its original creation/repair phase (name=${event.name} phase=${j.phase})`,
				);
		}
		assert.ok(
			[k.transition.acceptedJ, k.transition.nextJ].includes(event.journal),
			"provider mutation cannot use a third J projection",
		);
		// A retained copy is authorized by its acknowledged handoff ledger rather
		// than by the pending promoting checkpoint, so the role-only pending-K fence
		// does not apply to it. Every role mutation still requires a settled K.
		if (!RUN9_RETAINED_ARCHIVE.test(event.name ?? ""))
			assert.equal(
				k.transition.fromRevision,
				k.revision,
				"pending K cannot authorize dependent provider mutation",
			);
	}
}
// Freeze from the acknowledged, independently known generation identities;
// never pick an expectation from whichever provider bytes happen to survive.
export function freezeRun9NextSource(f: Run9Fixture) {
	const j = f.journal();
	assert.ok(
		["established", "completed"].includes(j.phase),
		"new write needs acknowledged established predecessor",
	);
	const receipt = j.roles.F;
	assert.ok(receipt, "a missing receipt cannot empty the survivor oracle");
	const expected = Object.values(RUN9_EXPECTED).find(
		(bytes) =>
			RUN9_HASH(bytes) === receipt.sha256 && Buffer.byteLength(bytes) === receipt.byteLength,
	);
	assert.ok(expected, "unrecognized predecessor cannot weaken expected generations");
	const final = f.saf.snapshot().filter((d) => d.name === R1_F);
	assert.equal(final.length, 1);
	assert.equal(final[0]!.uri, receipt.uri);
	assert.equal(final[0]!.bytes, expected, "acknowledged predecessor must equal independent bytes");
	return Object.freeze({
		bytes: expected,
		receipt: structuredClone(receipt),
		operationId: j.operationId,
	});
}
export function assertRun9NoMutations(
	f: Run9Fixture,
	before: ReturnType<Run9Fixture["freeze"]>,
	eventStart: number,
) {
	assert.deepEqual(f.freeze(), before, "refusal retains exact provider/J/K/C/raw bytes");
	assert.deepEqual(
		f.events
			.slice(eventStart)
			.filter(
				(e) =>
					e.stage === "before" && (e.op === "set" || ["create", "write", "delete"].includes(e.op)),
			),
		[],
		"authority refusal must do ZERO mutations including failure handling",
	);
	run9Record({
		scope: "exact-no-mutation-proof",
		before,
		after: f.freeze(),
		eventStart,
		mutationCount: 0,
	});
}
export async function run9Refusal(f: Run9Fixture) {
	const before = f.freeze();
	const start = f.events.length;
	const controller = await f.controller();
	const refused = await controller.recover().then(
		() => false,
		() => true,
	);
	const afterRecover = f.freeze();
	await controller.recoverFailure();
	const afterFailure = f.freeze();
	const retry = await f.write("C");
	const afterRetry = f.freeze();
	run9Record({
		scope: "invalid-authority",
		refused,
		retry: retry.status,
		before,
		afterRecover,
		afterFailure,
		afterRetry,
		mutations: f.events
			.slice(start)
			.filter(
				(e) =>
					e.stage === "before" && (e.op === "set" || ["create", "write", "delete"].includes(e.op)),
			),
		exactAfterRecover: JSON.stringify(afterRecover) === JSON.stringify(before),
		exactAfterFailure: JSON.stringify(afterFailure) === JSON.stringify(before),
		exactAfterRetry: JSON.stringify(afterRetry) === JSON.stringify(before),
	});
	assert.deepEqual(
		afterRecover,
		before,
		"invalid authority recovery must retain exact provider/J/K/C/raw bytes",
	);
	assert.deepEqual(afterFailure, before, "recoverFailure must retain refusal with zero mutations");
	assert.deepEqual(afterRetry, before, "the next actual write must retain refused authority");
	assert.equal(refused, true, "invalid authority cannot be reported recovered");
	assert.equal(retry.status, "failed", "next real write must refuse");
	assertRun9NoMutations(f, before, start);
}
export function run9ResetMocks() {
	jest.restoreAllMocks();
	jest.resetModules();
	for (const name of ["expo-file-system", "expo-file-system/legacy", "react-native"])
		jest.dontMock(name);
}

// Exact fault sites are observed on real ports; these helpers never advance K/J.
type JsonObject = Record<string, any>;
const object = (raw: string | null | undefined): JsonObject | null =>
	raw ? JSON.parse(raw) : null;
const records = (k: JsonObject) =>
	Array.isArray(k.receipts) ? k.receipts : Object.values(k.receipts);
function eventRole(k: JsonObject, receiptId: string | null) {
	return records(k).find((r: JsonObject) => r.id === receiptId)?.document?.name;
}
export function armRun9Fault(f: Run9Fixture, c: Run9Case, targetName: string) {
	let reached = 0;
	let fired = 0;
	let deleted = false;
	let active: JsonObject | null = null;
	let atFault: ReturnType<Run9Fixture["freeze"]> | null = null;
	let witness: Run9Event | null = null;
	const trace: string[] = [];
	const error = () => new Error(`run9 fault ${c.id}`);
	const match = (e: Run9Event): boolean => {
		if (e.channel === "provider") {
			if (e.op === "delete" && e.name === targetName) return c.site === "delete";
			return c.site === "absence-read" && deleted && e.op === "list";
		}
		const value = object(e.key === RUN9_K && e.op === "set" ? e.value : e.authority);
		if (
			value?.transition?.kind === "remove" &&
			eventRole(value, value.transition.targetReceiptId) === targetName
		)
			active = value;
		if (!active) return false;
		const t = value?.transition;
		const pending = t && t.fromRevision === value.revision - 1;
		const io = e.op === "set" ? "put" : "read";
		if (e.key === RUN9_K) {
			if (t?.kind === "remove" && pending) return c.site === `intent-K-${io}`;
			if (t?.kind === "remove" && !pending) return c.site === `Karmed-${io}`;
			if (t?.kind === "remove-clear" && pending) return c.site === `Kclear-${io}`;
			if (t?.kind === "checkpoint" && deleted) return c.site === `Kcheckpoint-${io}`;
		}
		if (e.key === RUN9_J) {
			if (t?.kind === "remove") return c.site === `Jretain-${io}`;
			if (t?.kind === "remove-clear") return c.site === `Jclear-${io}`;
		}
		return false;
	};
	f.observe((e) => {
		if (
			e.channel === "provider" &&
			e.op === "delete" &&
			e.name === targetName &&
			e.stage === "after"
		)
			deleted = true;
		if (!match(e) || fired) return;
		if (e.stage === "before") {
			reached++;
			trace.push(`${e.channel}:${e.op}:${e.name ?? e.key}`);
		}
		const after = /after|effect|readback/.test(c.fault) && !/before-effect/.test(c.fault);
		if (e.stage !== (after ? "after" : "before")) return;
		if (/mismatch/.test(c.fault) && e.stage !== "after") return;
		fired++;
		atFault = f.freeze();
		witness = { ...e };
		if (c.fault === "normal") return;
		if (/cut/.test(c.fault)) f.cut();
		if (/mismatch/.test(c.fault)) return "run9 mismatched same-key readback";
		throw error();
	});
	return {
		get reached() {
			return reached;
		},
		get fired() {
			return fired;
		},
		get atFault() {
			return atFault;
		},
		trace,
		record(extra: Record<string, unknown> = {}) {
			run9Record({
				id: c.id,
				site: c.site,
				fault: c.fault,
				reached,
				fired,
				injected: c.fault === "normal" ? 0 : fired,
				entered: true,
				witness,
				atFault,
				trace,
				...extra,
			});
		},
	};
}

async function interruptedFragment(f: Run9Fixture, name: string) {
	f.saf.arm({ op: "write", name, variant: "partial-then-throw" });
	f.saf.onWriteFailure(() => f.cut());
	const result = await f.write("B");
	assert.equal(result.status, "failed");
	assert.equal(f.saf.faultHits(), 1, "the prerequisite real partial-write fault must fire");
	f.reopen();
	f.saf.onWriteFailure(null);
	assert.ok(
		f.saf.snapshot().some((d) => d.name === name && !validateSnapshotFile(d.bytes).ok),
		"actual acknowledged fragment must exist",
	);
}
export async function run9DeletionCase(c: Run9Case) {
	const family = c.family!;
	const f = createRun9Fixture(
		["F-promotion", "F-repair-prior", "P-partial", "T-partial"].includes(family),
	);
	let probe: ReturnType<typeof armRun9Fault> | null = null;
	let recoveryOnly = false;
	let survivor = RUN9_EXPECTED.N;
	let primary: unknown;
	let outcome: Awaited<ReturnType<Run9Fixture["write"]>> | null = null;
	try {
		const target = family.startsWith("F-") ? R1_F : family.startsWith("P-") ? R1_P : R1_T;
		if (family === "P-obsolete") {
			assert.equal((await f.write("A")).status, "committed");
			assert.equal((await f.write("B")).status, "committed");
		}
		if (["F-repair-first", "F-repair-prior", "P-partial", "T-partial"].includes(family)) {
			await interruptedFragment(f, target);
			recoveryOnly = true;
		}
		if (["F-promotion", "F-repair-prior", "P-partial", "T-partial"].includes(family))
			survivor = RUN9_EXPECTED.G0;
		const beforeSuccess = RUN9_RAW.map((k) => f.values.get(k));
		probe = armRun9Fault(f, c, target);
		const start = f.events.length;
		if (recoveryOnly) {
			const controller = await f.controller();
			await controller.recover().catch((error) => {
				primary = error;
			});
		} else
			outcome = await f.write(family === "P-obsolete" ? "C" : "B").catch((error) => {
				primary = error;
				return null;
			});
		assert.equal(
			probe.reached,
			1,
			`${c.id}: exact approved fault site must execute once; registration/count is not reachability`,
		);
		assert.equal(probe.fired, 1, `${c.id}: the named before/after-effect injection must fire`);
		if (c.fault === "normal") {
			if (recoveryOnly)
				assert.equal(primary, undefined, "normal recovery control must actually recover");
			else
				assert.equal(
					outcome?.status,
					"committed",
					"normal deletion control must complete the initial write",
				);
		}
		assertRun9Survivor(f, survivor, `${c.id}/after-failure`);
		const deletions = f.events
			.slice(start)
			.filter(
				(e) =>
					e.channel === "provider" &&
					e.op === "delete" &&
					e.name === target &&
					e.stage === "before",
			);
		for (const deletion of deletions) {
			const k = object(deletion.authority)!;
			assert.equal(
				k?.transition.kind,
				"remove",
				"provider effect requires real settled armed K, not a cleared receipt",
			);
			assert.equal(k.transition.fromRevision, k.revision);
			assert.ok(
				object(deletion.journal)?.roles[target === R1_F ? "F" : target === R1_P ? "P" : "T"],
				"delete intent retains target receipt",
			);
			assert.notEqual(k.transition.targetReceiptId, k.transition.survivorReceiptId);
		}
		assert.deepEqual(
			recoveryOnly ? RUN9_RAW.map((k) => f.values.get(k)) : beforeSuccess,
			beforeSuccess,
			"recovery never replays raw success",
		);
		f.reopen();
		const reopened = await f.controller();
		await reopened.recover().catch((error) => {
			primary = error;
		});
		assertRun9Survivor(f, survivor, `${c.id}/after-cold-recovery`);
		const nextSource = freezeRun9NextSource(f);
		const nextStart = f.events.length;
		const result = await f.write("C");
		assert.equal(
			result.status,
			"committed",
			"distinct real Q must progress after admitted reconciliation",
		);
		assert.equal(f.saf.snapshot().find((d) => d.name === R1_F)?.bytes, RUN9_EXPECTED.Q);
		assertRun9Survivor(f, nextSource.bytes, `${c.id}/after-real-Q`);
		assert.equal(
			f.journal().source?.uri,
			nextSource.receipt.uri,
			"real Q handoff retains exact independently verified source",
		);
		assertRun9MutationAuthority(f.events.slice(nextStart), f.values);
		assert.ok(f.values.get(RUN9_K));
		assert.ok(f.values.get(RUN9_C));
	} finally {
		probe?.record({
			primary: primary instanceof Error ? primary.message : null,
			initialOutcome: outcome?.status ?? null,
		});
		await f.destroy();
	}
}

export function run9LegacyConfirmed() {
	return JSON.stringify({
		version: 1,
		origin: "legacy-compatible",
		folder: R1_REFERENCE,
		fingerprint: RUN9_HASH(R1_REFERENCE.uri),
		operationId: null,
		timestamp: R1_TIMES.A,
		candidate: null,
		final: null,
	});
}
export async function run9RecoveryCleanupCase(c: Run9Case) {
	const f = createRun9Fixture();
	let probe: ReturnType<typeof armRun9Fault> | null = null;
	try {
		await f.established();
		if (c.id.includes("/v1-current/")) f.values.delete(RUN9_K);
		if (c.id.includes("/valid-different-operation/")) f.values.set(RUN9_C, run9LegacyConfirmed());
		f.reopen();
		const frozen = f.freeze();
		const raw = RUN9_RAW.map((k) => f.values.get(k));
		const confirmed = f.values.get(RUN9_C);
		const oldOperation = f.journal().operationId;
		assertRun9Survivor(f, RUN9_EXPECTED.N, "independently fixed N before fault");
		assert.notEqual(f.journal().roles.F?.uri, f.journal().roles.T?.uri);
		probe = armRun9Fault(f, c, R1_T);
		const recoveryStart = f.events.length;
		await (await f.controller()).recover().catch(() => undefined);
		assert.equal(probe.reached, 1, `${c.id}: exact admitted recovery cleanup site must execute`);
		assert.equal(probe.fired, 1, `${c.id}: actual primitive injection must fire`);
		assertRun9Survivor(f, RUN9_EXPECTED.N, "after recovery fault");
		assertRun9MutationAuthority(f.events.slice(recoveryStart), f.values);
		assert.deepEqual(
			RUN9_RAW.map((k) => f.values.get(k)),
			raw,
		);
		assert.equal(f.values.get(RUN9_C), confirmed);
		f.reopen();
		await (await f.controller()).recover();
		assertRun9Survivor(f, RUN9_EXPECTED.N, "after successful fresh recovery");
		assert.equal(f.journal().operationId, oldOperation);
		assert.equal(f.journal().bookkeeping, false);
		assert.equal(
			f.saf.snapshot().some((d) => d.name === R1_T),
			false,
			"R07 must actually be reached, not indefinite T retention",
		);
		assert.deepEqual(
			RUN9_RAW.map((k) => f.values.get(k)),
			raw,
		);
		assert.equal(f.values.get(RUN9_C), confirmed);
		const at = f.events.length;
		assert.equal((await f.write("C")).status, "committed");
		assert.notEqual(f.journal().operationId, oldOperation);
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "real fresh Q");
		assertRun9Survivor(f, RUN9_EXPECTED.N, "N protected through real Q");
		assert.ok(
			f.events
				.slice(at)
				.some((e) => e.channel === "provider" && e.op === "write" && e.name === R1_F),
		);
		assert.ok(f.values.get(RUN9_C), "actual Q requires its durable confirmation");
		assert.equal(JSON.parse(f.values.get(RUN9_C)!).timestamp, R1_TIMES.C);
		assert.ok(frozen.documents.some((d) => d.name === R1_T && d.bytes === RUN9_EXPECTED.N));
	} finally {
		probe?.record();
		await f.destroy();
	}
}

export async function run9PrimitiveCase(c: Run9Case) {
	const f = createRun9Fixture();
	let reached = 0;
	let fired = 0;
	let created = false;
	let writing = false;
	let atFault: ReturnType<Run9Fixture["freeze"]> | null = null;
	let oldOperation = "";
	let witness: Run9Event | null = null;
	let pendingReadbackKey: string | null = null;
	let nativeMismatch: "read" | "bytes" | "list" | null = null;
	let projectedReturns = 0;
	try {
		if (c.site.startsWith("repair/")) await interruptedFragment(f, R1_F);
		else await f.established();
		if (c.site.startsWith("old-current/")) f.values.delete(RUN9_K);
		f.reopen();
		oldOperation = f.journal().operationId;
		const raw = RUN9_RAW.map((k) => f.values.get(k));
		const confirmed = f.values.get(RUN9_C);
		const initialK = object(f.values.get(RUN9_K));
		const initialReceiptIds = new Set(
			initialK ? records(initialK).map((r: JsonObject) => r.id) : [],
		);
		if (c.site.startsWith("actual-Q/") || c.site.startsWith("quiescent/")) {
			await (await f.controller()).recover();
			assert.equal(
				f.journal().roles.T,
				null,
				"quiescent primitive requires actual prior R07 cleanup",
			);
			assert.equal(f.journal().bookkeeping, false);
		}
		let matchedTransfer: { eventId: string; revision: number } | null = null;
		const metadataMatch = (e: Run9Event) => {
			const io = e.op === "set" ? "put" : "read";
			const k = object(e.key === RUN9_K && e.op === "set" ? e.value : e.authority);
			const t = k?.transition;
			if (c.site === "entry/C-read") return e.key === RUN9_C && e.op === "get";
			if (c.site === "entry/K-J-read") return e.key === RUN9_K && e.op === "get";
			const [group, detail, step] = c.site.split("/");
			const kinds: Record<string, string> = {
				phase: "repair",
				"F-create-registration": "create",
				established: "checkpoint",
				"compatibility-admission": "compatibility-admission",
				handoff: "handoff",
			};
			if (t?.kind === kinds[detail ?? ""] && k)
				matchedTransfer = { eventId: t.eventId, revision: k.revision };
			if (
				!t ||
				!k ||
				!matchedTransfer ||
				t.eventId !== matchedTransfer.eventId ||
				k.revision !== matchedTransfer.revision
			)
				return false;
			if (group === "actual-Q" && t.toOperationId === oldOperation) return false;
			if (detail === "established" && object(t.nextJ)?.phase !== "established") return false;
			if (step === `Jnext-${io}`) return e.key === RUN9_J;
			if (e.key !== RUN9_K) return false;
			const pending = t.fromRevision === k!.revision - 1;
			return step === `K${pending ? "pending" : "settled"}-${io}`;
		};
		const providerMatch = (e: Run9Event) => {
			if (e.op === "create" && e.name === R1_F && e.stage === "after") created = true;
			if (e.op === "write" && e.name === R1_F && e.stage === "before") writing = true;
			const rules: Record<string, boolean> = {
				"repair/create-F": e.op === "create" && e.name === R1_F,
				"repair/F-returned-handle-list": created && !writing && e.op === "list",
				"repair/F-write": e.op === "write" && e.name === R1_F,
				"repair/F-readback": writing && ["read", "bytes"].includes(e.op) && e.name === R1_F,
				"U/full-list": e.op === "list",
				"U/F-complete-read": ["read", "bytes"].includes(e.op) && e.name === R1_F,
				"U/T-complete-read": ["read", "bytes"].includes(e.op) && e.name === R1_T,
				"actual-Q/pre-handoff-full-list-reproof": e.op === "list",
				"quiescent/full-list-F-read": e.op === "list",
			};
			return rules[c.site] ?? false;
		};
		const primitiveStart = f.events.length;
		// Provider observers do not control return values. Delegate each real
		// primitive, then corrupt its returned projection at the named AFTER cut.
		const nativeText = f.saf.NativeFile.prototype.text;
		f.saf.NativeFile.prototype.text = async function () {
			const result = await nativeText.call(this);
			if (nativeMismatch !== "read") return result;
			nativeMismatch = null;
			projectedReturns++;
			return `${result}!run9-corrupt-readback`;
		};
		const nativeBytes = f.saf.NativeFile.prototype.bytes;
		f.saf.NativeFile.prototype.bytes = async function () {
			const result = await nativeBytes.call(this);
			if (nativeMismatch !== "bytes") return result;
			nativeMismatch = null;
			projectedReturns++;
			const corrupt = result.length ? result.slice() : new Uint8Array(1);
			corrupt[0] = (corrupt[0] ?? 0) ^ 255;
			return corrupt;
		};
		const nativeList = f.saf.NativeDirectory.prototype.list;
		f.saf.NativeDirectory.prototype.list = function () {
			const result = nativeList.call(this);
			if (nativeMismatch !== "list") return result;
			nativeMismatch = null;
			projectedReturns++;
			assert.ok(result.length > 0, "named list cut must have real F/T inventory");
			return [...result, result[0]!];
		};
		if (c.fault === "partial-then-throw") {
			f.saf.arm({ op: "write", name: R1_F, variant: "partial-then-throw" });
			f.saf.onWriteFailure(() => {
				fired++;
				atFault = f.freeze();
			});
		}
		f.observe((e) => {
			if (pendingReadbackKey === e.key && e.op === "get" && e.stage === "after") {
				pendingReadbackKey = null;
				if (/mismatched/.test(c.fault)) return "run9 effect-throw readback mismatch";
				if (/unavailable/.test(c.fault)) throw new Error("run9 effect-throw readback unavailable");
			}
			if (fired || !(e.channel === "meta" ? metadataMatch(e) : providerMatch(e))) return;
			if (e.stage === "before") reached++;
			if (c.fault === "partial-then-throw") return;
			const after = /after|effect|readback/.test(c.fault) && !/before-effect/.test(c.fault);
			if (e.stage !== (after ? "after" : "before")) return;
			fired++;
			witness = { ...e };
			atFault = f.freeze();
			if (/effect-throw/.test(c.fault) && e.op === "set") {
				pendingReadbackKey = e.key!;
				throw new Error(`run9 primitive primary effect-throw ${c.id}`);
			}
			if (c.fault === "normal") return;
			if (/cut/.test(c.fault)) f.cut();
			if (/mismatch/.test(c.fault)) {
				if (e.channel === "provider") {
					assert.ok(["read", "bytes", "list"].includes(e.op));
					nativeMismatch = e.op as "read" | "bytes" | "list";
					return;
				}
				return "run9 deliberate readback mismatch";
			}
			throw new Error(`run9 primitive ${c.id}`);
		});
		if (c.site.startsWith("actual-Q/")) await f.write("C").catch(() => undefined);
		else await (await f.controller()).recover().catch(() => undefined);
		assert.equal(reached, 1, `${c.id}: exact primitive reached once`);
		assert.equal(fired, 1, `${c.id}: fault injected once`);
		if ((witness as Run9Event | null)?.channel === "provider" && /mismatch/.test(c.fault)) {
			assert.equal(
				projectedReturns,
				1,
				"actual corrupted provider result must reach production, not be discarded by a void observer",
			);
			assert.deepEqual(
				f.freeze(),
				atFault,
				"explicit returned identity/content mismatch latches zero dependent mutations in this entry",
			);
		}
		assertRun9Survivor(f, RUN9_EXPECTED.N, "after primitive recovery failure");
		assertRun9MutationAuthority(f.events.slice(primitiveStart), f.values);
		// Revision4 corrections: pre-effect create-F is absent, has no returned receipt/origin/handle.
		if (c.site === "repair/create-F" && ["reject-before-effect", "cut-before"].includes(c.fault)) {
			assert.equal(
				atFault!.documents.some((d) => d.name === R1_F),
				false,
				"pre-effect create leaves F ABSENT",
			);
			assert.equal(object(atFault!.metadata.find(([key]) => key === RUN9_J)?.[1])?.roles.F, null);
			const k = object(atFault!.metadata.find(([key]) => key === RUN9_K)?.[1]);
			assert.equal(
				k
					? records(k).some(
							(r: JsonObject) =>
								r.document.name === R1_F &&
								r.origin.creatorOperationId === oldOperation &&
								!initialReceiptIds.has(r.id),
						)
					: false,
				false,
				"no create origin can exist before actual create effect",
			);
		}
		const unreturnedCreate =
			c.site === "repair/create-F" &&
			["cut-after-before-K", "effect-then-throw-before-return"].includes(c.fault);
		const returnedBeforeOrigin =
			(c.site === "repair/F-returned-handle-list" &&
				[
					"reject-before-effect",
					"mismatched-readback",
					"unavailable-readback",
					"cut-before",
					"cut-after",
				].includes(c.fault)) ||
			(c.site === "repair/F-create-registration/Kpending-put" &&
				["reject-before-effect", "cut-before"].includes(c.fault));
		if (returnedBeforeOrigin) {
			const frozen = f.freeze();
			const final = frozen.documents.filter((d) => d.name === R1_F);
			assert.equal(final.length, 1, "pre-K returned F has exactly one empty identity");
			assert.equal(final[0]!.bytes, "", "pre-K returned F is not a verified generation");
			assert.equal(object(f.values.get(RUN9_J))?.roles.F, null);
			assert.equal(f.values.get(RUN9_K), atFault!.metadata.find(([k]) => k === RUN9_K)?.[1]);
			assert.equal(
				records(object(f.values.get(RUN9_K))!).some(
					(r: JsonObject) => r.document.uri === final[0]!.uri || r.document.name === R1_F,
				),
				false,
				"no durable origin authorizes this returned F",
			);
			assert.ok(frozen.documents.some((d) => d.name === R1_T && d.bytes === RUN9_EXPECTED.N));
		}
		if (unreturnedCreate || returnedBeforeOrigin) {
			const expected = f.freeze();
			f.reopen();
			const start = f.events.length;
			await run9Refusal(f);
			assertRun9NoMutations(f, expected, start);
			assertRun9Survivor(f, RUN9_EXPECTED.N, "preserving refusal after reopen");
		} else {
			const expectedC = c.site.startsWith("actual-Q/") ? f.values.get(RUN9_C) : confirmed;
			const expectedRaw = c.site.startsWith("actual-Q/")
				? RUN9_RAW.map((k) => f.values.get(k))
				: raw;
			f.reopen();
			const reentryStart = f.events.length;
			await (await f.controller()).recover();
			assertRun9Survivor(f, RUN9_EXPECTED.N, "after next distinct recovery entry");
			assertRun9MutationAuthority(f.events.slice(reentryStart), f.values);
			assert.equal(f.values.get(RUN9_C), expectedC);
			assert.deepEqual(
				RUN9_RAW.map((k) => f.values.get(k)),
				expectedRaw,
			);
			assert.equal((await f.write("C")).status, "committed");
			assertRun9Survivor(f, RUN9_EXPECTED.Q, "after genuine Q");
		}
	} finally {
		run9Record({
			id: c.id,
			entered: true,
			site: c.site,
			fault: c.fault,
			reached,
			fired,
			witness,
			projectedReturns,
			atFault,
			oldOperation,
		});
		await f.destroy();
	}
}

export async function run9PositiveControl(c: {
	id: string;
	faultSite: string;
	CAtRecovery: string;
}) {
	const f = createRun9Fixture();
	let hits = 0;
	let atFault: ReturnType<Run9Fixture["freeze"]> | null = null;
	let repairWitness: Record<string, unknown> | null = null;
	let repairCutWitness: { event: R1NativeEvent | undefined; phase: string } | null = null;
	try {
		if (c.id.includes("historical-C")) f.values.set(RUN9_C, run9LegacyConfirmed());
		if (
			c.faultSite === "cut-after-establishment-before-ref" ||
			c.faultSite === "old-established-current-receipts"
		) {
			await f.established();
			hits = 1;
			atFault = f.freeze();
		} else if (c.id.includes("repair-first-cut-after")) {
			// B17 has TWO distinct writes: fail the normal promotion, then cut
			// AFTER the actual repair write. Phase + exact acknowledged receipt,
			// rather than a generic nth F write, identify the approved site.
			const before = f.freeze();
			let initialFailure = false;
			let normalWrite = false;
			f.saf.onWriteFailure(() => {
				const journal = f.journal();
				if (journal.phase === "promoting" && normalWrite && !initialFailure) {
					initialFailure = true;
					return;
				}
				if (journal.phase === "repairing" && repairWitness !== null) {
					hits = f.saf.faultHits();
					repairCutWitness = { event: f.saf.events.at(-1), phase: journal.phase };
					atFault = f.freeze();
					f.cut(); // Permanently discard this cut continuation's ports.
				}
			});
			f.observe((event) => {
				if (
					event.channel !== "provider" ||
					event.op !== "write" ||
					event.name !== R1_F ||
					event.stage !== "before"
				)
					return;
				const journal = f.journal();
				const receipt = journal.roles.F;
				if (journal.phase === "promoting" && !normalWrite) {
					assert.ok(event.uri);
					assert.equal(receipt?.uri, event.uri);
					normalWrite = true;
					f.saf.arm({ op: "write", name: R1_F, uri: event.uri, variant: "partial-then-throw" });
				} else if (journal.phase === "repairing" && initialFailure && repairWitness === null) {
					assert.ok(event.uri);
					assert.equal(receipt?.uri, event.uri);
					assert.equal(receipt?.creatorOperationId, journal.operationId);
					assertRun9Survivor(f, RUN9_EXPECTED.N, "complete first T before distinct repair write");
					repairWitness = {
						event: { ...event },
						phase: journal.phase,
						operationId: journal.operationId,
						receipt: structuredClone(receipt),
						initialFailure,
						expected: { G0: RUN9_EXPECTED.G0, N: RUN9_EXPECTED.N, Q: RUN9_EXPECTED.Q },
					};
					f.saf.arm({ op: "write", name: R1_F, uri: event.uri, variant: "cut-after" });
				}
			});
			assert.equal((await f.write()).status, "failed", "cut operation cannot return committed");
			assert.equal(initialFailure, true, "normal promotion must fail BEFORE repair");
			assert.ok(repairWitness, "DISTINCT actual repairing/write-F must be reached");
			assert.ok(atFault, "cut-after must capture the actual post-effect repair state");
			// The underlying native double records its AFTER event before cutting;
			// the outer wrapper cannot report a returned write after process death.
			assert.deepEqual(repairCutWitness, {
				event: { op: "write", name: R1_F, uri: f.journal().roles.F?.uri, stage: "after" },
				phase: "repairing",
			});
			assert.equal(f.journal().phase, "repairing");
			assert.equal(f.journal().bookkeeping, false);
			assert.equal(
				f.saf.snapshot().find((d) => d.uri === f.journal().roles.F?.uri)?.bytes,
				RUN9_EXPECTED.N,
			);
			assertRun9Survivor(f, RUN9_EXPECTED.N, "N survives actual repair cut");
			assert.deepEqual(
				RUN9_RAW.map((k) => f.values.get(k)),
				RUN9_RAW.map((k) => new Map(before.metadata).get(k)),
			);
			assert.equal(f.values.get(RUN9_C), new Map(before.metadata).get(RUN9_C));
		} else if (c.id.includes("first-T-F-repair")) {
			f.saf.arm({
				op: "write",
				name: R1_F,
				variant: "effect-then-throw",
			});
			f.saf.onWriteFailure(() => f.cut());
			await f.write();
			hits = f.saf.faultHits();
			atFault = f.freeze();
		} else {
			const key = /configured-flag|historical-C-other/.test(c.id)
				? RUN9_RAW[1]!
				: /raw-time/.test(c.id)
					? RUN9_RAW[2]!
					: RUN9_C;
			let afterPut = false;
			f.observe((e) => {
				if (e.key !== key) return;
				if (e.op === "set" && e.stage === "before" && !c.id.includes("effect-unavailable")) {
					hits++;
					atFault = f.freeze();
					if (key === RUN9_C && c.id.includes("no-effect-unavailable")) afterPut = true;
					throw new Error("run9 positive primary put rejected");
				}
				if (e.op === "set" && e.stage === "after" && c.id.includes("effect-unavailable")) {
					hits++;
					afterPut = true;
					atFault = f.freeze();
					throw new Error("run9 positive effect then throw");
				}
				if (afterPut && e.op === "get") throw new Error("run9 positive unavailable readback");
			});
			assert.equal((await f.write()).status, "failed", "old caller remains failed/unconfirmed");
		}
		assert.equal(hits, 1, "the approved original fault/control boundary must execute");
		if (c.faultSite === "old-established-current-receipts") f.values.delete(RUN9_K);
		const raw = RUN9_RAW.map((k) => f.values.get(k));
		const confirmed = f.values.get(RUN9_C);
		const operation = f.journal().operationId;
		f.reopen();
		const start = f.events.length;
		await (await f.controller()).recover();
		assertRun9Survivor(f, RUN9_EXPECTED.N, "after distinct recovery");
		assertRun9MutationAuthority(f.events.slice(start), f.values);
		assert.equal(f.journal().bookkeeping, false);
		assert.equal(f.journal().operationId, operation);
		assert.equal(
			f.saf.snapshot().some((d) => d.name === R1_T),
			false,
			"positive recovery must reach actual quiescent R07",
		);
		assert.deepEqual(
			RUN9_RAW.map((k) => f.values.get(k)),
			raw,
		);
		assert.equal(f.values.get(RUN9_C), confirmed);
		const qStart = f.events.length;
		assert.equal((await f.write("C")).status, "committed");
		assert.notEqual(f.journal().operationId, operation);
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "actual distinct Q");
		assertRun9Survivor(f, RUN9_EXPECTED.N, "N retained after Q");
		assertRun9MutationAuthority(f.events.slice(qStart), f.values);
		assert.ok(f.values.get(RUN9_C), "actual Q requires its durable confirmation");
		assert.equal(JSON.parse(f.values.get(RUN9_C)!).timestamp, R1_TIMES.C);
	} finally {
		run9Record({
			id: c.id,
			reached: hits,
			faultSite: c.faultSite,
			atFault,
			repairWitness,
			repairCutWitness,
			unreachedReason:
				c.id.includes("repair-first-cut-after") && repairWitness === null
					? "actual repairing/write-F after initial normal-write failure was not reached"
					: null,
		});
		await f.destroy();
	}
}

export async function run9BranchControl(c: { id: string; expected: string }) {
	const name = c.id.split("/").at(-1)!;
	const f = createRun9Fixture(name === "F-restored-G0-not-N");
	try {
		await f.established();
		const original = f.journal();
		const nativeC = () =>
			JSON.stringify({
				version: 1,
				origin: "native",
				folder: R1_REFERENCE,
				fingerprint: RUN9_HASH(R1_REFERENCE.uri),
				operationId: original.operationId,
				timestamp: R1_TIMES.B,
				candidate: original.candidate,
				final: original.roles.F,
			});
		if (name === "sole-complete-T") {
			f.saf.documents.delete(original.roles.F!.uri);
			const controller = await f.controller();
			controller.journal = original;
			const before = f.freeze();
			const start = f.events.length;
			await assert.rejects(
				controller.remove("T", original.roles.F!, "established"),
				/ambiguous|ownership|authority/,
			);
			assertRun9NoMutations(f, before, start);
			assertRun9Survivor(f, RUN9_EXPECTED.N, "sole T cannot be cleanup target");
			return;
		}
		if (name === "R07-no-new-request" || name === "C-other-folder-historical") {
			if (name === "C-other-folder-historical") {
				const historical = JSON.parse(run9LegacyConfirmed());
				historical.folder = {
					...R1_REFERENCE,
					uri: "content://r1.synthetic.documents/tree/Run9Historical",
				};
				historical.fingerprint = RUN9_HASH(historical.folder.uri);
				f.values.set(RUN9_C, JSON.stringify(historical));
			}
			const raw = RUN9_RAW.map((k) => f.values.get(k));
			const confirmed = f.values.get(RUN9_C);
			f.reopen();
			const start = f.events.length;
			await (await f.controller()).recover();
			assertRun9Survivor(f, RUN9_EXPECTED.N, "unconfirmed recovery");
			assertRun9MutationAuthority(f.events.slice(start), f.values);
			assert.equal(f.journal().operationId, original.operationId);
			assert.equal(f.journal().bookkeeping, false);
			assert.equal(f.values.get(RUN9_C), confirmed);
			assert.deepEqual(
				RUN9_RAW.map((k) => f.values.get(k)),
				raw,
			);
			assert.equal(
				f.production.writer.getSnapshotWriterRuntime().enqueueCount(),
				0,
				"recovery never invents a Q request",
			);
			return;
		}
		if (name === "durable-matching-C0-after-lost-readack") {
			let hits = 0;
			let matching: string | null = null;
			f.observe((e) => {
				if (e.key === RUN9_C && e.op === "set" && e.stage === "after") {
					hits++;
					matching = e.value!;
					f.cut();
					throw new Error("run9 lost actual C readack");
				}
			});
			await f.write("B").catch(() => undefined);
			assert.equal(
				hits,
				1,
				"matching C0 must come from the actual writer, never a fabricated receipt",
			);
			const before = RUN9_RAW.map((k) => f.values.get(k));
			f.reopen();
			const start = f.events.length;
			await (await f.controller()).recover();
			assertRun9MutationAuthority(f.events.slice(start), f.values);
			assert.equal(f.values.get(RUN9_C), matching);
			assert.deepEqual(
				RUN9_RAW.map((k) => f.values.get(k)),
				before,
			);
			assert.equal(f.journal().bookkeeping, false);
			return;
		}
		if (name === "normal-live-pre-C-cleanup-plant") {
			await f.destroy();
			const live = createRun9Fixture();
			let early = 0;
			try {
				live.observe((e) => {
					if (
						e.channel === "provider" &&
						e.op === "delete" &&
						e.name === R1_T &&
						e.stage === "before" &&
						!e.confirmed
					)
						early++;
				});
				await live.write();
				assert.equal(early, 0, "normal live cleanup cannot use recovery-only pre-C edge");
			} finally {
				await live.destroy();
			}
			return;
		}
		const j = f.journal();
		switch (name) {
			case "foreign-complete-T":
				f.saf.documents.get(j.roles.T!.uri)!.uri += "-foreign";
				break;
			case "F-or-T-wrong-creator":
				j.roles.F!.creatorOperationId = RUN9_OTHER;
				break;
			case "wrong-phase":
				j.phase = "prepared";
				break;
			case "old-ambiguous-paired-history":
				f.values.delete(RUN9_K);
				j.roles.F!.creatorOperationId = RUN9_OTHER;
				j.source = { ...j.roles.F! };
				break;
			case "same-O-contradictory-C": {
				const c0 = JSON.parse(nativeC());
				c0.candidate.sha256 = RUN9_HASH(RUN9_EXPECTED.G0);
				f.values.set(RUN9_C, JSON.stringify(c0));
				break;
			}
			case "malformed-unreadable-C":
				f.values.set(RUN9_C, "{malformed");
				break;
			case "T-absent-without-legal-retirement":
				f.saf.documents.delete(j.roles.T!.uri);
				break;
			case "F-restored-G0-not-N":
				f.saf.documents.get(j.roles.F!.uri)!.bytes = RUN9_EXPECTED.G0;
				break;
			case "foreign-reappearance-after-arm": {
				const t = f.saf.documents.get(j.roles.T!.uri)!;
				f.saf.documents.delete(t.uri);
				f.saf.seed({ ...t, uri: `${t.uri}-reappeared` });
				break;
			}
			case "equal-byte-origin-laundering":
				j.roles.T!.creatorOperationId = RUN9_OTHER;
				break;
			default:
				assert.fail(`unmapped branch ${name}`);
		}
		f.values.set(RUN9_J, JSON.stringify(j));
		run9Record({ id: c.id, reached: 1, control: name, frozen: f.freeze() });
		await run9Refusal(f);
	} finally {
		await f.destroy();
	}
}

// Real fixture mutations prove that the independent oracles reject the named
// defects. No candidate implementation is installed into the doubles.
// One complete positive certificate, shared by healthy Q and the real
// suppressed-final-write plant. The completed requirement is local to this
// no-cleanup-fault fixture; legitimate cleanupPending commits use other oracles.
function run9FinalQState(f: Run9Fixture, result: Awaited<ReturnType<Run9Fixture["write"]>>) {
	return {
		documents: f.saf.snapshot(),
		j: f.journal(),
		k: object(f.values.get(RUN9_K)),
		c: object(f.values.get(RUN9_C)),
		raw: RUN9_RAW.map((key) => f.values.get(key)),
		result,
	};
}
function run9FinalQChecks(expected: JsonObject) {
	const content = {
		byteLength: Buffer.byteLength(RUN9_EXPECTED.Q),
		sha256: RUN9_HASH(RUN9_EXPECTED.Q),
	};
	const receipt = {
		name: R1_F,
		uri: expected.uri,
		kind: "file",
		...content,
		creatorOperationId: expected.operationId,
	};
	// Each field has its own label and a single isolated corruption. In every
	// sensitivity trial all earlier conjuncts must pass before this one fails.
	type Trial = {
		name: string;
		read: (p: JsonObject) => unknown;
		value: unknown;
		corrupt: (p: JsonObject) => void;
	};
	const trials: Trial[] = [
		{
			name: "F-bytes",
			read: (p) => p.documents.find((d: JsonObject) => d.name === R1_F)?.bytes,
			value: RUN9_EXPECTED.Q,
			corrupt: (p) => {
				p.documents.find((d: JsonObject) => d.name === R1_F).bytes = RUN9_EXPECTED.N;
			},
		},
		{
			name: "F-raw-UTF8",
			read: (p) => {
				const d = p.documents.find((d: JsonObject) => d.name === R1_F);
				return Array.from(d?.rawBytes ?? Buffer.from(d?.bytes ?? ""));
			},
			value: Array.from(Buffer.from(RUN9_EXPECTED.Q)),
			corrupt: (p) => {
				p.documents.find((d: JsonObject) => d.name === R1_F).rawBytes = [0];
			},
		},
		{
			name: "F-unique-identity",
			read: (p) => p.documents.filter((d: JsonObject) => d.name === R1_F).length,
			value: 1,
			corrupt: (p) => {
				p.documents.push(structuredClone(p.documents.find((d: JsonObject) => d.name === R1_F)));
			},
		},
		{
			name: "F-returned-URI",
			read: (p) => p.documents.find((d: JsonObject) => d.name === R1_F)?.uri,
			value: expected.uri,
			corrupt: (p) => {
				p.documents.find((d: JsonObject) => d.name === R1_F).uri = "content://wrong-final";
			},
		},
		{
			name: "F-file-kind",
			read: (p) => p.documents.find((d: JsonObject) => d.name === R1_F)?.kind,
			value: "file",
			corrupt: (p) => {
				p.documents.find((d: JsonObject) => d.name === R1_F).kind = "directory";
			},
		},
		{
			name: "J-final-URI",
			read: (p) => p.j.roles.F?.uri,
			value: receipt.uri,
			corrupt: (p) => {
				p.j.roles.F.uri = "content://wrong-receipt";
			},
		},
		{
			name: "J-final-name",
			read: (p) => p.j.roles.F?.name,
			value: R1_F,
			corrupt: (p) => {
				p.j.roles.F.name = R1_T;
			},
		},
		{
			name: "J-final-kind",
			read: (p) => p.j.roles.F?.kind,
			value: "file",
			corrupt: (p) => {
				p.j.roles.F.kind = "directory";
			},
		},
		{
			name: "J-final-length",
			read: (p) => p.j.roles.F?.byteLength,
			value: content.byteLength,
			corrupt: (p) => {
				p.j.roles.F.byteLength--;
			},
		},
		{
			name: "J-final-digest",
			read: (p) => p.j.roles.F?.sha256,
			value: content.sha256,
			corrupt: (p) => {
				p.j.roles.F.sha256 = RUN9_HASH(RUN9_EXPECTED.N);
			},
		},
		{
			name: "J-final-current-creator",
			read: (p) => p.j.roles.F?.creatorOperationId,
			value: expected.operationId,
			corrupt: (p) => {
				p.j.roles.F.creatorOperationId = RUN9_OTHER;
			},
		},
		{
			name: "J-real-Q-operation",
			read: (p) => p.j.operationId,
			value: expected.operationId,
			corrupt: (p) => {
				p.j.operationId = RUN9_OTHER;
			},
		},
		{
			name: "J-candidate-Q",
			read: (p) => p.j.candidate,
			value: content,
			corrupt: (p) => {
				p.j.candidate.sha256 = RUN9_HASH(RUN9_EXPECTED.N);
			},
		},
		{
			name: "J-bound-folder",
			read: (p) => p.j.folder,
			value: R1_REFERENCE,
			corrupt: (p) => {
				p.j.folder.uri = "content://wrong-folder";
			},
		},
		{
			name: "J-fingerprint",
			read: (p) => p.j.fingerprint,
			value: RUN9_HASH(R1_REFERENCE.uri),
			corrupt: (p) => {
				p.j.fingerprint = RUN9_HASH("wrong");
			},
		},
		{
			name: "J-source-independent-N",
			read: (p) => p.j.source,
			value: expected.source,
			corrupt: (p) => {
				p.j.source = null;
			},
		},
		{
			name: "J-completed-no-cleanup-fault",
			read: (p) => p.j.phase,
			value: "completed",
			corrupt: (p) => {
				p.j.phase = "established";
			},
		},
		{
			name: "J-bookkeeping-no-cleanup-fault",
			read: (p) => p.j.bookkeeping,
			value: true,
			corrupt: (p) => {
				p.j.bookkeeping = false;
			},
		},
		{
			name: "J-T-retired",
			read: (p) => p.j.roles.T,
			value: null,
			corrupt: (p) => {
				p.j.roles.T = receipt;
			},
		},
		{
			name: "K-settled-revision",
			read: (p) => p.k?.transition.fromRevision,
			value: expected.revision,
			corrupt: (p) => {
				p.k.transition.fromRevision--;
			},
		},
		{
			name: "K-current-revision",
			read: (p) => p.k?.revision,
			value: expected.revision,
			corrupt: (p) => {
				p.k.revision++;
			},
		},
		{
			name: "K-exact-accepted-J",
			read: (p) => p.k?.transition.acceptedJ,
			value: expected.jRaw,
			corrupt: (p) => {
				p.k.transition.acceptedJ = "{}";
			},
		},
		{
			name: "K-exact-next-J",
			read: (p) => p.k?.transition.nextJ,
			value: expected.jRaw,
			corrupt: (p) => {
				p.k.transition.nextJ = "{}";
			},
		},
		{
			name: "K-operation-Q",
			read: (p) => p.k?.operation.id,
			value: expected.operationId,
			corrupt: (p) => {
				p.k.operation.id = RUN9_OTHER;
			},
		},
		{
			name: "K-real-final-origin",
			read: (p) => p.k?.receipts.find((r: JsonObject) => r.document.uri === expected.uri),
			value: expected.origin,
			corrupt: (p) => {
				p.k.receipts.find(
					(r: JsonObject) => r.document.uri === expected.uri,
				).origin.creatorOperationId = RUN9_OTHER;
			},
		},
		{
			name: "result-committed",
			read: (p) => p.result.status,
			value: "committed",
			corrupt: (p) => {
				p.result.status = "failed";
			},
		},
		{
			name: "result-real-Q-time",
			read: (p) => p.result.timestamp,
			value: R1_TIMES.C,
			corrupt: (p) => {
				p.result.timestamp = R1_TIMES.B;
			},
		},
		{
			name: "result-no-cleanup-fault",
			read: (p) => p.result.cleanupPending,
			value: undefined,
			corrupt: (p) => {
				p.result.cleanupPending = true;
			},
		},
		{
			name: "C-native-origin",
			read: (p) => p.c?.origin,
			value: "native",
			corrupt: (p) => {
				p.c.origin = "legacy-compatible";
			},
		},
		{
			name: "C-real-Q-operation",
			read: (p) => p.c?.operationId,
			value: expected.operationId,
			corrupt: (p) => {
				p.c.operationId = RUN9_OTHER;
			},
		},
		{
			name: "C-real-Q-time",
			read: (p) => p.c?.timestamp,
			value: R1_TIMES.C,
			corrupt: (p) => {
				p.c.timestamp = R1_TIMES.B;
			},
		},
		{
			name: "C-exact-final",
			read: (p) => p.c?.final,
			value: receipt,
			corrupt: (p) => {
				p.c.final.uri = "content://wrong-confirmed";
			},
		},
		{
			name: "C-exact-candidate",
			read: (p) => p.c?.candidate,
			value: content,
			corrupt: (p) => {
				p.c.candidate.sha256 = RUN9_HASH(RUN9_EXPECTED.N);
			},
		},
		{
			name: "C-bound-folder",
			read: (p) => p.c?.folder,
			value: R1_REFERENCE,
			corrupt: (p) => {
				p.c.folder.uri = "content://wrong-confirmed-folder";
			},
		},
		{
			name: "C-bound-fingerprint",
			read: (p) => p.c?.fingerprint,
			value: RUN9_HASH(R1_REFERENCE.uri),
			corrupt: (p) => {
				p.c.fingerprint = RUN9_HASH("wrong");
			},
		},
		{
			name: "raw-reference",
			read: (p) => p.raw[0],
			value: JSON.stringify(R1_REFERENCE),
			corrupt: (p) => {
				p.raw[0] = null;
			},
		},
		{
			name: "raw-configured",
			read: (p) => p.raw[1],
			value: "1",
			corrupt: (p) => {
				p.raw[1] = "0";
			},
		},
		{
			name: "raw-real-Q-time",
			read: (p) => p.raw[2],
			value: R1_TIMES.C,
			corrupt: (p) => {
				p.raw[2] = R1_TIMES.B;
			},
		},
	];
	return trials;
}
function assertRun9FinalQCertificate(
	proof: JsonObject,
	trials: ReturnType<typeof run9FinalQChecks>,
	reached: string[] = [],
) {
	for (const trial of trials) {
		reached.push(trial.name);
		assert.deepEqual(trial.read(proof), trial.value, `final-Q certificate: ${trial.name}`);
	}
}
async function run9HealthyQCertificate() {
	const healthy = createRun9Fixture();
	try {
		await healthy.established();
		healthy.reopen();
		await (await healthy.controller()).recover();
		const source = freezeRun9NextSource(healthy);
		assert.equal(source.bytes, RUN9_EXPECTED.N);
		const start = healthy.events.length;
		const result = await healthy.write("C");
		const events = healthy.events.slice(start);
		const handoff = events.find(
			(e) =>
				e.key === RUN9_K &&
				e.op === "set" &&
				e.stage === "after" &&
				object(e.value)?.transition.kind === "handoff",
		);
		assert.ok(handoff, "healthy Q must be a real independently recorded new handoff");
		const q = object(handoff.value)!;
		assert.notEqual(q.operation.id, source.operationId);
		assert.deepEqual(q.operation.candidate, {
			byteLength: Buffer.byteLength(RUN9_EXPECTED.Q),
			sha256: RUN9_HASH(RUN9_EXPECTED.Q),
		});
		const create = events.filter(
			(e) => e.op === "create" && e.name === R1_F && e.stage === "after",
		);
		assert.equal(create.length, 1);
		const anchor = events.find(
			(e) =>
				e.key === RUN9_K &&
				e.op === "set" &&
				e.stage === "after" &&
				object(e.value)?.transition.kind === "create" &&
				records(object(e.value)!).some((r: JsonObject) => r.document.uri === create[0]!.uri),
		);
		assert.ok(anchor, "real Q F create must be independently anchored");
		const ak = object(anchor.value)!;
		const origin = records(ak).find((r: JsonObject) => r.document.uri === create[0]!.uri)!;
		assert.deepEqual(origin.origin, {
			kind: "created",
			eventId: ak.transition.eventId,
			creatorOperationId: q.operation.id,
			role: "F",
		});
		// Independently enumerate this no-obsolete-P/no-cleanup-fault path:
		// handoff, protect/create-P, stage/create-T, promote/remove-F/create-F,
		// establish, remove duplicate T, complete (N06/N07/T00-T04/R09).
		const transferKinds = [
			"handoff",
			"checkpoint",
			"create",
			"checkpoint",
			"checkpoint",
			"create",
			"checkpoint",
			"checkpoint",
			"remove",
			"remove-clear",
			"create",
			"checkpoint",
			"remove",
			"remove-clear",
			"complete",
		];
		assert.deepEqual(
			events
				.filter((e) => e.key === RUN9_K && e.op === "set" && e.stage === "before")
				.map((e) => object(e.value)!)
				.filter((k) => k.transition.fromRevision === k.revision - 1)
				.map((k) => k.transition.kind),
			transferKinds,
			"healthy Q follows the independently enumerated complete transition path",
		);
		const expected = {
			operationId: q.operation.id,
			uri: create[0]!.uri,
			source: source.receipt,
			revision: q.revision + transferKinds.length - 1,
			origin: {
				id: origin.id,
				document: { name: R1_F, uri: create[0]!.uri, kind: "file" },
				content: {
					byteLength: Buffer.byteLength(RUN9_EXPECTED.Q),
					sha256: RUN9_HASH(RUN9_EXPECTED.Q),
				},
				origin: {
					kind: "created",
					eventId: ak.transition.eventId,
					creatorOperationId: q.operation.id,
					role: "F",
				},
			},
			jRaw: "",
		};
		const receipt = {
			name: R1_F,
			uri: expected.uri,
			kind: "file",
			byteLength: Buffer.byteLength(RUN9_EXPECTED.Q),
			sha256: RUN9_HASH(RUN9_EXPECTED.Q),
			creatorOperationId: expected.operationId,
		};
		const pCreate = events.find(
			(e) => e.op === "create" && e.name === R1_P && e.stage === "after",
		)!;
		expected.jRaw = JSON.stringify({
			version: 1,
			operationId: expected.operationId,
			folder: R1_REFERENCE,
			fingerprint: RUN9_HASH(R1_REFERENCE.uri),
			phase: "completed",
			candidate: { byteLength: receipt.byteLength, sha256: receipt.sha256 },
			source: source.receipt,
			roles: {
				F: receipt,
				P: {
					name: R1_P,
					uri: pCreate.uri,
					kind: "file",
					byteLength: Buffer.byteLength(RUN9_EXPECTED.N),
					sha256: RUN9_HASH(RUN9_EXPECTED.N),
					creatorOperationId: expected.operationId,
				},
				T: null,
			},
			bookkeeping: true,
		});
		const proof = run9FinalQState(healthy, result);
		const trials = run9FinalQChecks(expected);
		assertRun9FinalQCertificate(proof, trials);
		assertRun9Survivor(healthy, RUN9_EXPECTED.N, "healthy certificate retains N");
		assertRun9MutationAuthority(events, healthy.values);
		const sensitivity = [];
		for (const [index, trial] of trials.entries()) {
			const corrupt = structuredClone(proof);
			trial.corrupt(corrupt);
			const reached: string[] = [];
			assert.throws(
				() => assertRun9FinalQCertificate(corrupt, trials, reached),
				new RegExp(`final-Q certificate: ${trial.name}`),
			);
			assert.deepEqual(
				reached,
				trials.slice(0, index + 1).map((t) => t.name),
				"every earlier conjunct passes before isolated named failure",
			);
			sensitivity.push({ conjunct: trial.name, earlierPassing: index, namedFailure: true });
		}
		run9Record({ scope: "healthy-final-Q-certificate", proof, expected, sensitivity, events });
		return trials;
	} finally {
		await healthy.destroy();
	}
}

export async function run9MutationPlant(c: { id: string }) {
	const name = c.id.split("/").at(-1)!;
	const fullQTrials = name === "new-Q-without-real-write" ? await run9HealthyQCertificate() : null;
	const f = createRun9Fixture();
	let planted = 0;
	let restoreRuntimePatch: (() => void) | null = null;
	try {
		await f.established();
		f.reopen();
		if (name === "omit-R-duplicate-cleanup") {
			const proto = f.saf.NativeFile.prototype;
			const remove = proto.delete;
			restoreRuntimePatch = () => {
				proto.delete = remove;
			};
			proto.delete = function () {
				if (this.name === R1_T) {
					planted++;
					return;
				}
				return remove.call(this);
			};
			await (await f.controller()).recover().catch(() => undefined);
			assert.ok(planted > 0, "plant must intercept the actual owned-T cleanup");
			assert.throws(
				() =>
					assert.equal(
						f.saf.snapshot().some((d) => d.name === R1_T),
						false,
						"R07 requires T absent",
					),
				/R07 requires T absent/,
			);
		} else if (name === "omit-noC0-handoff") {
			await (await f.controller()).recover();
			const old = f.values.get(RUN9_J)!;
			f.observe((e) => {
				if (
					e.key === RUN9_J &&
					e.op === "set" &&
					e.stage === "after" &&
					object(e.value)?.phase === "prepared"
				) {
					planted++;
					f.values.set(RUN9_J, old);
				}
			});
			const result = await f.write("C");
			assert.equal(planted, 1);
			assert.throws(
				() => assert.equal(result.status, "committed", "actual Q needs acknowledged handoff"),
				/actual Q needs acknowledged handoff/,
			);
		} else if (name === "skip-independent-F-readback") {
			const j = f.journal();
			f.saf.documents.get(j.roles.F!.uri)!.bytes = "partial F";
			planted++;
			f.saf.documents.delete(j.roles.T!.uri);
			planted++;
			assert.throws(
				() => assertRun9Survivor(f, RUN9_EXPECTED.N, "independent F before T deletion"),
				/exact generation must survive/,
			);
		} else if (name === "replay-O-raw-or-C") {
			await (await f.controller()).recover();
			const before = RUN9_RAW.map((k) => f.values.get(k));
			await f.meta.set(RUN9_RAW[2]!, R1_TIMES.B);
			planted++;
			assert.throws(
				() =>
					assert.deepEqual(
						RUN9_RAW.map((k) => f.values.get(k)),
						before,
						"recovery cannot replay O success",
					),
				/recovery cannot replay O success/,
			);
		} else if (name === "T-carry-in-Q") {
			const oldT = f.journal().roles.T!;
			await (await f.controller()).recover();
			const j = f.journal();
			j.roles.T = oldT;
			f.values.set(RUN9_J, JSON.stringify(j));
			planted++;
			assert.throws(
				() => assert.equal(f.journal().roles.T, null, "Q handoff may never carry old T"),
				/Q handoff may never carry old T/,
			);
		} else if (name === "new-Q-without-real-write") {
			await (await f.controller()).recover();
			const expectedQ = RUN9_EXPECTED.Q;
			const beforeC = f.values.get(RUN9_C);
			const beforeRaw = RUN9_RAW.map((key) => f.values.get(key));
			const proto = f.saf.NativeFile.prototype;
			const write = proto.write;
			restoreRuntimePatch = () => {
				proto.write = write;
			};
			proto.write = function (text) {
				if (this.name === R1_F) {
					planted++;
					return;
				}
				return write.call(this, text);
			};
			const result = await f.write("C");
			assert.ok(planted > 0, "plant must suppress an actual Q final write");
			assertRun9Survivor(f, expectedQ, "failed final establishment retains staged Q");
			assertRun9Survivor(f, RUN9_EXPECTED.N, "suppressed Q preserves old N");
			assert.equal(f.values.get(RUN9_C), beforeC);
			assert.deepEqual(
				RUN9_RAW.map((key) => f.values.get(key)),
				beforeRaw,
			);
			assert.equal(
				result.status,
				"failed",
				"suppressed F write leaves actual Q failed outside certificate rejection",
			);
			assert.equal(f.values.get(RUN9_C), beforeC, "failed Q stays independently unconfirmed");
			assert.ok(fullQTrials);
			const reached: string[] = [];
			assert.throws(
				() => assertRun9FinalQCertificate(run9FinalQState(f, result), fullQTrials, reached),
				/final-Q certificate: F-bytes/,
			);
			assert.deepEqual(
				reached,
				["F-bytes"],
				"suppressed write proves only first-conjunct rejection; later sensitivity is separate",
			);
			run9Record({
				scope: "suppressed-F-write",
				result,
				beforeC: beforeC ?? null,
				beforeRaw,
				after: f.freeze(),
				planted,
				reached,
			});
		} else if (name === "pre-C-normal-live-cleanup") {
			const j = f.journal();
			assert.equal(f.values.has(RUN9_C), false);
			f.saf.documents.delete(j.roles.T!.uri);
			planted++;
			assert.throws(
				() =>
					assert.equal(
						f.saf.snapshot().some((d) => d.name === R1_T),
						true,
						"normal pre-C writer must retain complete T",
					),
				/normal pre-C writer must retain complete T/,
			);
		} else if (name === "clear-before-delete-or-null-arm") {
			const original = f.journal();
			const changed = structuredClone(original);
			changed.roles.T = null;
			f.values.set(RUN9_J, JSON.stringify(changed));
			planted++;
			assert.throws(
				() =>
					assert.deepEqual(
						f.journal().roles.T,
						original.roles.T,
						"delete intent must retain exact target receipt",
					),
				/delete intent must retain exact target receipt/,
			);
		} else if (name === "ambiguous-old-to-U") {
			const j = f.journal();
			j.roles.F!.creatorOperationId = RUN9_OTHER;
			f.values.delete(RUN9_K);
			f.values.set(RUN9_J, JSON.stringify(j));
			const before = f.freeze();
			const start = f.events.length;
			f.saf.documents.delete(j.roles.T!.uri);
			planted++;
			assert.throws(() => assertRun9NoMutations(f, before, start), /refusal retains exact/);
		} else assert.fail(`unmapped mutation plant ${name}`);
		assert.ok(
			planted > 0,
			"every named negative control must actually mutate/intercept its fixture",
		);
	} finally {
		run9Record({ id: c.id, planted });
		restoreRuntimePatch?.();
		await f.destroy();
	}
}

// Future protocol sites are observed, never synthesized. A missing production
// event is an explicit unreached RED; this driver cannot advance a K/J state.
export const RUN9_TRANSFER_STEPS = [
	"Kpending-put",
	"Kpending-read",
	"Jnext-put",
	"Jnext-read",
	"Ksettled-put",
	"Ksettled-read",
] as const;
export function run9TransferFaults(step: string) {
	return step.endsWith("put")
		? [
				"normal",
				"reject-before-effect",
				"effect-throw-exact-readback",
				"effect-throw-mismatched-readback",
				"effect-throw-unavailable-readback",
				"cut-before",
				"cut-after",
			]
		: [
				"normal",
				"reject-before-effect",
				"mismatched-readback",
				"unavailable-readback",
				"cut-before",
				"cut-after",
			];
}
// Observation oracles only. Expected metadata comes from N04/N05, not the
// controller's return value. A sole empty T is admitted but is no survivor.
function isRun9EmptyT(f: Run9Fixture): boolean {
	const state = f.freeze();
	const j = object(f.values.get(RUN9_J));
	const k = object(f.values.get(RUN9_K));
	return (
		!!j &&
		!!k &&
		j.source === null &&
		k.operation.source === null &&
		state.documents.length === 1 &&
		state.documents[0]!.name === R1_T &&
		state.documents[0]!.bytes === "" &&
		records(k).length === 1 &&
		records(k)[0].origin.kind === "created" &&
		records(k)[0].origin.role === "T"
	);
}
function run9SettledCreate(k: JsonObject, nextJ: string): JsonObject {
	return {
		...structuredClone(k),
		transition: {
			...structuredClone(k.transition),
			kind: "checkpoint",
			fromRevision: k.revision,
			fromOperationId: k.operation.id,
			acceptedJ: nextJ,
			nextJ,
			targetReceiptId: null,
			survivorReceiptId: null,
		},
	};
}
function assertRun9EmptyTProjection(proof: JsonObject, expected: JsonObject) {
	assert.deepEqual(
		proof.documents,
		expected.documents,
		"empty-T certificate: exact retained empty T / no fabricated survivor",
	);
	assert.equal(proof.j, expected.j, "empty-T certificate: exact next J acknowledged");
	assert.deepEqual(proof.k, expected.k, "empty-T certificate: exact K settled");
	assert.deepEqual(proof.providerMutations, [], "empty-T certificate: zero create/write/delete");
	assert.deepEqual(proof.raw, expected.raw, "empty-T certificate: no raw replay");
	assert.equal(proof.c, expected.c, "empty-T certificate: no C replay");
	assert.equal(proof.status, "failed", "empty-T certificate: actual Q failed/unconfirmed");
}
async function run9EmptyTSettlement(f: Run9Fixture, id: string) {
	assert.equal(isRun9EmptyT(f), true, "empty-T branch requires actual source-null/single-empty-T");
	const before = f.freeze();
	const empty = before.documents[0]!;
	assert.equal(empty.kind, "file");
	assert.equal(Buffer.from(empty.rawBytes ?? Buffer.from(empty.bytes)).length, 0);
	const k = object(f.values.get(RUN9_K))!;
	const expectedContent = {
		byteLength: Buffer.byteLength(RUN9_EXPECTED.N),
		sha256: RUN9_HASH(RUN9_EXPECTED.N),
	};
	const receipt = {
		name: R1_T,
		uri: empty.uri,
		kind: "file",
		...expectedContent,
		creatorOperationId: f.ids[0],
	};
	const accepted = {
		version: 1,
		operationId: f.ids[0],
		folder: R1_REFERENCE,
		fingerprint: RUN9_HASH(R1_REFERENCE.uri),
		phase: "staging",
		candidate: expectedContent,
		source: null,
		roles: { F: null, P: null, T: null },
		bookkeeping: false,
	};
	const next = { ...accepted, roles: { F: null, P: null, T: receipt } };
	const nextJ = JSON.stringify(next);
	assert.equal(k.revision, 3, "real first T create has its exact revision");
	assert.deepEqual(k.operation, {
		id: f.ids[0],
		candidate: expectedContent,
		source: null,
		carried: { F: null, P: null, T: null },
	});
	assert.deepEqual(k.receipts, [
		{
			id: f.ids[5],
			document: { name: R1_T, uri: empty.uri, kind: "file" },
			content: expectedContent,
			origin: { kind: "created", eventId: f.ids[4], creatorOperationId: f.ids[0], role: "T" },
		},
	]);
	assert.ok(
		f.events.some(
			(e) => e.op === "create" && e.stage === "after" && e.name === R1_T && e.uri === empty.uri,
		),
		"empty T requires actual returned create",
	);
	assert.equal(k.transition.eventId, f.ids[4]);
	assert.equal(k.transition.toOperationId, f.ids[0]);
	assert.equal(k.transition.nextJ, nextJ);
	const pending = k.transition.fromRevision === 2;
	assert.equal(k.transition.fromRevision, pending ? 2 : 3);
	assert.equal(k.transition.kind, pending ? "create" : "checkpoint");
	assert.equal(k.transition.acceptedJ, pending ? JSON.stringify(accepted) : nextJ);
	const rawJ = f.values.get(RUN9_J)!;
	assert.ok([JSON.stringify(accepted), nextJ].includes(rawJ));
	if (!pending) assert.equal(rawJ, nextJ);
	const settled = run9SettledCreate(k, nextJ);
	const raw = RUN9_RAW.map((key) => f.values.get(key));
	const c = f.values.get(RUN9_C);
	f.reopen();
	const start = f.events.length;
	const controller = await f.controller();
	await assert.rejects(
		controller.recover(),
		/ownership|authority|ambiguous/,
		"empty T cannot complete payload recovery",
	);
	const writes = f.events.slice(start).filter((e) => e.stage === "before" && e.op === "set");
	const expectedWrites = pending
		? [
				...(rawJ === nextJ ? [] : [{ key: RUN9_J, value: nextJ }]),
				{ key: RUN9_K, value: JSON.stringify(settled) },
			]
		: [];
	assert.deepEqual(
		writes.map(({ key, value }) => ({ key, value })),
		expectedWrites,
		"N04 next-J ack then K settle / N05 K settle only",
	);
	assert.equal(
		f.values.get(RUN9_J),
		nextJ,
		"genuine metadata settlement precedes incomplete recovery failure",
	);
	assert.deepEqual(
		object(f.values.get(RUN9_K)),
		settled,
		"N04/N05 exact settled create projection",
	);
	for (const { key, value } of expectedWrites)
		assert.ok(
			f.events
				.slice(start)
				.some((e) => e.op === "get" && e.stage === "after" && e.key === key && e.value === value),
			"metadata settlement requires actual exact readback",
		);
	const afterSettlement = f.freeze();
	const settlementProof = {
		documents: f.saf.snapshot(),
		j: f.values.get(RUN9_J),
		k: object(f.values.get(RUN9_K)),
		raw: RUN9_RAW.map((key) => f.values.get(key)),
		c: f.values.get(RUN9_C),
		status: "failed",
		providerMutations: f.events
			.slice(start)
			.filter((e) => e.stage === "before" && ["create", "write", "delete"].includes(e.op)),
	};
	const settlementExpected = { documents: before.documents, j: nextJ, k: settled, raw, c };
	assertRun9EmptyTProjection(settlementProof, settlementExpected);
	let finalJ = nextJ;
	let finalK = settled;
	let qStatus: string | null = null;
	// Only one of the recoverFailure and actual-Q entries may record the single
	// admitted needs-recovery transfer; the other must find the diagnostic
	// already acknowledged and churn no authority. Never claim invalid authority.
	let transfers = 0;
	let transferEntry: "recoverFailure" | "actual-Q" | null = null;
	for (const entry of ["recoverFailure", "actual-Q"] as const) {
		const entryIndex = entry === "recoverFailure" ? 0 : 1;
		const baseJ = object(f.values.get(RUN9_J))!;
		const baseK = object(f.values.get(RUN9_K))!;
		const at = f.events.length;
		if (entry === "recoverFailure") await controller.recoverFailure();
		else {
			qStatus = (await f.write("C")).status;
			assert.equal(qStatus, "failed", "empty T leaves actual Q failed/unconfirmed");
		}
		const events = f.events.slice(at);
		const mutations = events.filter((e) => e.stage === "before" && e.op === "set");
		if (mutations.length === 0) {
			// Either this entry could not start the transfer, or the diagnostic was
			// already acknowledged by the other entry; both must preserve J/K bytes.
			assert.ok(
				transfers === 0 || transfers === 1,
				"an entry may only stay write-free while at most one transfer exists",
			);
			assert.equal(
				f.values.get(RUN9_J),
				JSON.stringify(baseJ),
				`${entry} keeps the exact acknowledged J bytes`,
			);
			assert.deepEqual(
				object(f.values.get(RUN9_K)),
				baseK,
				`${entry} keeps the exact acknowledged K bytes`,
			);
			continue;
		}
		assert.equal(
			mutations.length,
			3,
			"one admitted needs-recovery transfer, no extra metadata writes",
		);
		assert.equal(transfers, 0, "only one entry may record the needs-recovery transfer");
		transfers += 1;
		transferEntry = entry;
		const nr = { ...baseJ, phase: "needs-recovery" };
		const nrJ = JSON.stringify(nr);
		const eventId = f.ids[6 + entryIndex];
		assert.equal(
			object(mutations[0]!.value)?.transition.eventId,
			eventId,
			"next independently fixed metadata event identity",
		);
		assert.notEqual(eventId, baseK.transition.eventId, "needs-recovery is a new actual event");
		const transfer = {
			...baseK,
			revision: baseK.revision + 1,
			transition: {
				eventId,
				kind: "checkpoint",
				fromRevision: baseK.revision,
				fromOperationId: baseJ.operationId,
				toOperationId: baseJ.operationId,
				acceptedJ: JSON.stringify(baseJ),
				nextJ: nrJ,
				targetReceiptId: null,
				survivorReceiptId: null,
			},
		};
		const nrK = run9SettledCreate(transfer, nrJ);
		assert.deepEqual(
			mutations.map(({ key, value }) => ({ key, value })),
			[
				{ key: RUN9_K, value: JSON.stringify(transfer) },
				{ key: RUN9_J, value: nrJ },
				{ key: RUN9_K, value: JSON.stringify(nrK) },
			],
			"only legal settled needs-recovery transfer retains operation/candidate/origins/roles",
		);
		assert.equal(f.values.get(RUN9_J), nrJ);
		assert.deepEqual(object(f.values.get(RUN9_K)), nrK);
		finalJ = nrJ;
		finalK = nrK;
	}
	assert.equal(
		transfers,
		1,
		"exactly one admitted needs-recovery transfer across the recovery and Q entries",
	);
	assert.ok(
		transferEntry === "recoverFailure" || transferEntry === "actual-Q",
		"the single transfer is attributed to its actual entry",
	);
	assert.deepEqual(
		f.saf.snapshot(),
		before.documents,
		"sole empty T retained; no fabricated complete survivor",
	);
	assert.deepEqual(
		f.events
			.slice(start)
			.filter((e) => e.stage === "before" && ["create", "write", "delete"].includes(e.op)),
		[],
		"empty-T recovery and Q do no provider mutation",
	);
	assert.deepEqual(
		RUN9_RAW.map((key) => f.values.get(key)),
		raw,
	);
	assert.equal(f.values.get(RUN9_C), c, "incomplete T never confirms or replays success");
	const proof = {
		...settlementProof,
		documents: f.saf.snapshot(),
		j: f.values.get(RUN9_J),
		k: object(f.values.get(RUN9_K)),
		status: qStatus,
		raw: RUN9_RAW.map((key) => f.values.get(key)),
		c: f.values.get(RUN9_C),
		providerMutations: f.events
			.slice(start)
			.filter((e) => e.stage === "before" && ["create", "write", "delete"].includes(e.op)),
	};
	assertRun9EmptyTProjection(proof, { ...settlementExpected, j: finalJ, k: finalK });
	if (id.endsWith("/acceptedJ") || id.endsWith("/nextJ")) {
		const sensitivity: string[] = [];
		const plant = (name: string, change: (p: JsonObject) => void, assertion: RegExp) => {
			const altered = structuredClone(settlementProof);
			change(altered);
			assert.throws(() => assertRun9EmptyTProjection(altered, settlementExpected), assertion);
			sensitivity.push(name);
		};
		plant(
			"skipped-metadata-settlement",
			(p) => {
				p.k = k;
			},
			/exact K settled/,
		);
		plant(
			"duplicate-create",
			(p) => {
				p.providerMutations = [{ op: "create", name: R1_T }];
			},
			/zero create\/write\/delete/,
		);
		plant(
			"lost-T",
			(p) => {
				p.documents = [];
			},
			/exact retained empty T/,
		);
		plant(
			"fabricated-survivor",
			(p) => {
				p.documents.push({ ...empty, name: R1_F, bytes: RUN9_EXPECTED.N });
			},
			/no fabricated survivor/,
		);
		plant(
			"raw-replay",
			(p) => {
				p.raw[2] = R1_TIMES.C;
			},
			/no raw replay/,
		);
		plant(
			"C-replay",
			(p) => {
				p.c = run9LegacyConfirmed();
			},
			/no C replay/,
		);
		plant(
			"falsely-committed-Q",
			(p) => {
				p.status = "committed";
			},
			/actual Q failed\/unconfirmed/,
		);
		run9Record({
			id,
			scope: "empty-T-oracle-sensitivity",
			sensitivity,
			basis:
				"isolated corruption of actual captured settlement proof; no production mutation claimed",
		});
	}
	run9Record({
		id,
		scope: "empty-T-settlement",
		before,
		afterSettlement,
		afterFailureAndQ: f.freeze(),
		expectedWrites,
		events: f.events.slice(start),
		failedQ: true,
	});
}
function assertRun9A10Projection(proof: JsonObject, expected: JsonObject) {
	assert.deepEqual(
		proof.documents.filter((d: JsonObject) => d.name === R1_P),
		[expected.p],
		"A10 certificate: exact original P retained",
	);
	assert.equal(proof.documents.length, 2, "A10 certificate: original P plus actual F copy");
	assert.deepEqual(
		proof.documents.find((d: JsonObject) => d.name === R1_F),
		expected.f,
		"A10 certificate: actual G0 F copy",
	);
	assert.deepEqual(proof.j, expected.j, "A10 certificate: exact J / no P ownership");
	assert.deepEqual(
		proof.k,
		expected.k,
		"A10 certificate: exact independent K / no fabricated P origin",
	);
	assert.deepEqual(proof.raw, [undefined, undefined, undefined], "A10 certificate: no raw replay");
	assert.equal(proof.c, undefined, "A10 certificate: no C replay");
	assert.equal(proof.status, "failed", "A10 certificate: actual Q preserving failure");
}
async function run9OrphanCopy(
	f: Run9Fixture,
	id: string,
	original: ReturnType<Run9Fixture["freeze"]>["documents"],
) {
	const p = original.find((d) => d.name === R1_P)!;
	assert.ok(p, "A10 requires the original actual P");
	assert.equal(p.bytes, RUN9_EXPECTED.G0);
	const raw = RUN9_RAW.map((key) => f.values.get(key));
	const c = f.values.get(RUN9_C);
	assert.deepEqual(
		raw,
		[undefined, undefined, undefined],
		"initial orphan writer never replays raw success",
	);
	assert.equal(c, undefined, "initial orphan writer never confirms the copied source");
	f.reopen();
	await (await f.controller()).recover();
	const docs = f.saf.snapshot();
	assert.deepEqual(
		docs.filter((d) => d.name === R1_P),
		[p],
		"A10 retains original P identity/full bytes",
	);
	const creates = f.events.filter(
		(e) => e.op === "create" && e.name === R1_F && e.stage === "after",
	);
	assert.equal(creates.length, 1, "A10 performs one actual returned F create");
	const create = creates[0]!;
	const atCreate = object(create.journal)!;
	const content = {
		byteLength: Buffer.byteLength(RUN9_EXPECTED.G0),
		sha256: RUN9_HASH(RUN9_EXPECTED.G0),
	};
	const source = { name: R1_P, uri: p.uri, kind: "file", ...content, creatorOperationId: null };
	// Only pre-effect first-K cuts consume an abandoned initial operation and
	// its source/seed-event/init-event UUIDs. Every other case resumes the recorded operation.
	const offset = /\/Kpending-put\/(reject-before-effect|cut-before)$/.test(id) ? 4 : 0;
	assert.equal(
		atCreate.operationId,
		f.ids[offset],
		"A10 resumes only its actual recorded initialization or the fresh pre-effect retry",
	);
	const final = {
		name: R1_F,
		uri: create.uri,
		kind: "file",
		...content,
		creatorOperationId: atCreate.operationId,
	};
	assert.deepEqual(atCreate.source, source);
	assert.equal(atCreate.phase, "repairing");
	assert.deepEqual(atCreate.candidate, content);
	const expectedJ = {
		version: 1,
		operationId: f.ids[offset],
		folder: R1_REFERENCE,
		fingerprint: RUN9_HASH(R1_REFERENCE.uri),
		phase: "established",
		candidate: content,
		source,
		roles: { F: final, P: null, T: null },
		bookkeeping: false,
	};
	assert.deepEqual(
		f.journal(),
		expectedJ,
		"A10 exact established J with current F and read-only source P",
	);
	assert.equal(docs.length, 2);
	const actualF = docs.find((d) => d.name === R1_F)!;
	assert.equal(actualF.uri, create.uri, "A10 final is the actual returned identity");
	assert.notEqual(actualF.uri, p.uri);
	assert.equal(actualF.bytes, RUN9_EXPECTED.G0, "A10 requires actual complete G0 copy to F");
	assert.ok(validateSnapshotFile(actualF.bytes).ok);
	assert.ok(
		Buffer.from(actualF.rawBytes ?? Buffer.from(actualF.bytes)).equals(
			Buffer.from(RUN9_EXPECTED.G0),
		),
		"A10 full UTF8 readback",
	);
	const k = object(f.values.get(RUN9_K))!;
	const origin = records(k).find((r: JsonObject) => r.document.uri === create.uri)!;
	assert.ok(origin, "A10 actual F has independent created origin");
	assert.deepEqual(origin.document, { name: R1_F, uri: create.uri, kind: "file" });
	assert.deepEqual(origin.content, content);
	assert.equal(origin.origin.kind, "created");
	assert.equal(origin.origin.role, "F");
	assert.equal(origin.origin.creatorOperationId, atCreate.operationId);
	const anchored = f.events.find(
		(e) =>
			e.key === RUN9_K &&
			e.op === "set" &&
			e.stage === "after" &&
			object(e.value)?.transition.kind === "create" &&
			object(e.value)?.transition.eventId === origin.origin.eventId,
	);
	assert.ok(anchored, "F creator comes from its actual acknowledged create event");
	const sourceOrigin = records(k).find((r: JsonObject) => r.document.uri === p.uri)!;
	assert.deepEqual(sourceOrigin, {
		id: k.operation.source.receiptId,
		document: { name: R1_P, uri: p.uri, kind: "file" },
		content,
		origin: { kind: "read-only-orphan" },
	});
	assert.deepEqual(k.operation, {
		id: atCreate.operationId,
		candidate: content,
		source: { receiptId: sourceOrigin.id, access: "read-only-orphan" },
		carried: { F: null, P: null, T: null },
	});
	assert.equal(k.receipts.length, 2, "P is never fabricated as a created role");
	assert.equal(k.transition.kind, "checkpoint");
	assert.equal(k.transition.fromRevision, k.revision);
	assert.equal(k.transition.acceptedJ, JSON.stringify(expectedJ));
	assert.equal(k.transition.nextJ, JSON.stringify(expectedJ));
	assert.equal(k.transition.fromOperationId, atCreate.operationId);
	assert.equal(k.transition.toOperationId, atCreate.operationId);
	assert.equal(k.transition.targetReceiptId, null);
	assert.equal(k.transition.survivorReceiptId, null);
	const expectedK = {
		version: 1,
		folder: R1_REFERENCE,
		fingerprint: RUN9_HASH(R1_REFERENCE.uri),
		revision: 4,
		operation: {
			id: f.ids[offset],
			candidate: content,
			source: { receiptId: f.ids[offset + 1], access: "read-only-orphan" },
			carried: { F: null, P: null, T: null },
		},
		receipts: [
			{
				id: f.ids[offset + 1],
				document: { name: R1_P, uri: p.uri, kind: "file" },
				content,
				origin: { kind: "read-only-orphan" },
			},
			{
				id: f.ids[offset + 6],
				document: { name: R1_F, uri: create.uri, kind: "file" },
				content,
				origin: {
					kind: "created",
					eventId: f.ids[offset + 5],
					creatorOperationId: f.ids[offset],
					role: "F",
				},
			},
		],
		transition: {
			eventId: f.ids[offset + 7],
			kind: "checkpoint",
			fromRevision: 4,
			fromOperationId: f.ids[offset],
			toOperationId: f.ids[offset],
			acceptedJ: JSON.stringify(expectedJ),
			nextJ: JSON.stringify(expectedJ),
			targetReceiptId: null,
			survivorReceiptId: null,
		},
	};
	assert.deepEqual(
		k,
		expectedK,
		"A10 independently enumerated init/repair/create/established K and fixed event/receipt identities",
	);
	assert.ok(
		f.events.some(
			(e) =>
				e.op === "get" &&
				e.stage === "after" &&
				e.key === RUN9_J &&
				e.value === JSON.stringify(expectedJ),
		),
		"A10 final J actually acknowledged",
	);
	assert.ok(
		f.events.some(
			(e) =>
				e.op === "get" &&
				e.stage === "after" &&
				e.key === RUN9_K &&
				e.value === JSON.stringify(expectedK),
		),
		"A10 final K actually acknowledged",
	);
	assert.deepEqual(
		f.events.filter(
			(e) =>
				e.stage === "before" && e.op === "set" && (e.key === RUN9_C || RUN9_RAW.includes(e.key!)),
		),
		[],
		"no raw/C write at any stage of A10",
	);
	assertRun9MutationAuthority(f.events, f.values);
	assert.deepEqual(
		RUN9_RAW.map((key) => f.values.get(key)),
		raw,
	);
	assert.equal(f.values.get(RUN9_C), c);
	const postRecovery = f.freeze();
	const at = f.events.length;
	const q = await f.write("C");
	assert.equal(q.status, "failed", "unowned original P blocks actual Q after successful A10 copy");
	assertRun9NoMutations(f, postRecovery, at);
	const proof = {
		documents: f.saf.snapshot(),
		j: f.journal(),
		k: object(f.values.get(RUN9_K)),
		raw: RUN9_RAW.map((key) => f.values.get(key)),
		c: f.values.get(RUN9_C),
		status: q.status,
	};
	const expected = { p, f: { ...p, name: R1_F, uri: create.uri }, j: expectedJ, k: expectedK };
	assertRun9A10Projection(proof, expected);
	if (id.endsWith("/Kpending-put/normal")) {
		const sensitivity: string[] = [];
		const plant = (name: string, change: (p: JsonObject) => void, assertion: RegExp) => {
			const altered = structuredClone(proof);
			change(altered);
			assert.throws(() => assertRun9A10Projection(altered, expected), assertion);
			sensitivity.push(name);
		};
		plant(
			"omitted-F-copy",
			(p) => {
				p.documents = p.documents.filter((d: JsonObject) => d.name !== R1_F);
			},
			/actual F copy/,
		);
		plant(
			"changed-original-P",
			(p) => {
				p.documents.find((d: JsonObject) => d.name === R1_P).bytes = RUN9_EXPECTED.N;
			},
			/original P retained/,
		);
		plant(
			"fabricated-P-origin",
			(p) => {
				p.k.receipts[0].origin = {
					kind: "created",
					role: "P",
					creatorOperationId: p.j.operationId,
					eventId: RUN9_OTHER,
				};
			},
			/no fabricated P origin/,
		);
		plant(
			"raw-replay",
			(p) => {
				p.raw[2] = R1_TIMES.C;
			},
			/no raw replay/,
		);
		plant(
			"C-replay",
			(p) => {
				p.c = run9LegacyConfirmed();
			},
			/no C replay/,
		);
		plant(
			"false-Q-commit",
			(p) => {
				p.status = "committed";
			},
			/actual Q preserving failure/,
		);
		run9Record({
			id,
			scope: "A10-oracle-sensitivity",
			sensitivity,
			basis:
				"isolated corruption of actual captured post-recovery proof; no production mutation claimed",
		});
	}
	run9Record({
		id,
		scope: "A10-copy-then-preserving-Q-failure",
		postRecovery,
		actualCreate: create,
		origin,
		failedQ: q.status,
		afterQ: f.freeze(),
		qEvents: f.events.slice(at),
	});
}
export async function run9TransferCase(family: string, step: string, fault: string) {
	const row = family.startsWith("initialize") ? "N02" : family === "handoff" ? "N06" : "N03";
	const id = `R1-R9-${row}/${family}/${step}/${fault}`;
	const f = createRun9Fixture(family === "create-P" || family === "initialize-legacy");
	let reached = 0;
	let fired = 0;
	let awaitingRead: string | null = null;
	let active: JsonObject | null = null;
	let witness: Run9Event | null = null;
	let projection: ReturnType<Run9Fixture["freeze"]> | null = null;
	let result: Awaited<ReturnType<Run9Fixture["write"]>> | null = null;
	try {
		if (family === "initialize-orphan") f.saf.seed({ name: R1_P, bytes: RUN9_EXPECTED.G0 });
		if (family === "handoff") {
			assert.equal((await f.write("A")).status, "committed");
			assertRun9Survivor(f, RUN9_EXPECTED.G0, "fixed G0 before handoff fault");
		}
		const start = f.events.length;
		const rawBefore = RUN9_RAW.map((key) => f.values.get(key));
		const cBefore = f.values.get(RUN9_C);
		f.observe((event) => {
			if (awaitingRead === event.key && event.op === "get" && event.stage === "after") {
				awaitingRead = null;
				if (fault.includes("mismatched")) return "run9 transfer mismatched acknowledgement";
				if (fault.includes("unavailable"))
					throw new Error("run9 transfer unavailable acknowledgement");
			}
			if (event.channel !== "meta" || fired) return;
			const k = object(event.key === RUN9_K && event.op === "set" ? event.value : event.authority);
			const t = k?.transition;
			const role = family.startsWith("create-") ? family.split("-")[1] : null;
			const kind = family.startsWith("create-")
				? "create"
				: family.startsWith("initialize")
					? "initialize"
					: family;
			if (
				t?.kind === kind &&
				(!role ||
					records(k!).some(
						(r: JsonObject) =>
							r.origin.kind === "created" &&
							r.origin.eventId === t.eventId &&
							r.origin.role === role,
					))
			)
				active = k;
			if (
				!active ||
				!t ||
				t.eventId !== active.transition.eventId ||
				k!.revision !== active.revision
			)
				return;
			const io = event.op === "set" ? "put" : "read";
			const currentStep =
				event.key === RUN9_J
					? `Jnext-${io}`
					: event.key === RUN9_K
						? `K${t?.fromRevision === k!.revision - 1 ? "pending" : "settled"}-${io}`
						: null;
			if (currentStep !== step) return;
			if (event.stage === "before") reached++;
			const after = /after|effect-throw|readback/.test(fault) && !/before-effect/.test(fault);
			if (event.stage !== (after ? "after" : "before")) return;
			fired++;
			witness = { ...event };
			projection = f.freeze();
			if (fault === "normal") return;
			if (fault.includes("cut")) f.cut();
			if (fault.startsWith("effect-throw")) {
				awaitingRead = event.key!;
				throw new Error(`run9 transfer primary ${id}`);
			}
			if (fault.includes("mismatched")) return "run9 transfer mismatched acknowledgement";
			throw new Error(`run9 transfer ${id}`);
		});
		result = await f.write().catch(() => null);
		assert.equal(reached, 1, `${id}: actual independent ${step} must be reached`);
		assert.equal(fired, 1, `${id}: exact phase/effect projection must execute`);
		const effect = projection as ReturnType<Run9Fixture["freeze"]> | null;
		const observed = witness as Run9Event | null;
		assert.ok(observed);
		assert.ok(effect);
		const durable = new Map(effect.metadata);
		if (observed.op === "set" && observed.stage === "after")
			assert.equal(
				durable.get(observed.key!),
				observed.value,
				"effect-throw/cut retains actual stored value",
			);
		const k = object(
			observed.key === RUN9_K && observed.op === "set" ? observed.value : observed.authority,
		);
		assert.ok(k, "the attempted transfer must be a real production K event, never derived from J");
		if (observed.op === "set" && observed.stage === "before")
			assert.equal(
				durable.get(observed.key!) ?? null,
				observed.key === RUN9_K ? observed.authority : observed.journal,
				"before-effect projection retains exact prior row",
			);
		assert.ok([k.transition.acceptedJ, k.transition.nextJ].includes(durable.get(RUN9_J) ?? null));
		if (step.startsWith("Kpending")) assert.equal(k.transition.fromRevision, k.revision - 1);
		if (family.startsWith("create-")) {
			const role = family.split("-")[1]!;
			const name = { F: R1_F, P: R1_P, T: R1_T }[role]!;
			const origin = records(k).find((r: JsonObject) => r.origin.eventId === k.transition.eventId);
			assert.equal(origin?.origin.kind, "created");
			assert.equal(origin?.origin.role, role);
			assert.ok(
				f.events
					.slice(start)
					.some(
						(e) =>
							e.channel === "provider" &&
							e.op === "create" &&
							e.name === name &&
							e.stage === "after" &&
							e.uri === origin.document.uri,
					),
				"create origin requires the actual returned handle",
			);
		}
		assertRun9MutationAuthority(f.events.slice(start), f.values);
		if (fault === "normal" || fault === "effect-throw-exact-readback")
			assert.equal(
				result?.status,
				family === "initialize-orphan" ? "failed" : "committed",
				"real initial write reflects retained unowned P blocking post-copy replacement",
			);
		if (
			fault.includes("mismatched") ||
			fault.includes("unavailable") ||
			fault === "reject-before-effect"
		) {
			assert.notEqual(result?.status, "committed", "uncertain transfer stops this pass");
			assert.deepEqual(
				RUN9_RAW.map((key) => f.values.get(key)),
				rawBefore,
			);
			assert.equal(f.values.get(RUN9_C), cBefore);
			assert.deepEqual(
				f.freeze(),
				effect,
				"uncertain metadata checkpoint stops dependent effects in this live pass",
			);
		}
		if (family === "initialize-orphan") {
			await run9OrphanCopy(f, id, effect.documents);
			return;
		}
		if (family === "create-T" && isRun9EmptyT(f)) {
			await run9EmptyTSettlement(f, id);
			return;
		}
		const raw = RUN9_RAW.map((key) => f.values.get(key));
		const confirmed = f.values.get(RUN9_C);
		f.reopen();
		const unregisteredCreate =
			family.startsWith("create-") &&
			step === "Kpending-put" &&
			["reject-before-effect", "cut-before"].includes(fault);
		if (unregisteredCreate) {
			const before = f.freeze();
			const at = f.events.length;
			await run9Refusal(f);
			assertRun9NoMutations(f, before, at);
			return;
		}
		await (await f.controller()).recover();
		assert.deepEqual(
			RUN9_RAW.map((key) => f.values.get(key)),
			raw,
		);
		assert.equal(f.values.get(RUN9_C), confirmed, "transfer recovery never replays success");
		assert.equal((await f.write("C")).status, "committed");
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "new Q after real transfer reconciliation");
	} finally {
		run9Record({
			id,
			entered: true,
			reached,
			fired,
			injected: fault === "normal" ? 0 : fired,
			witness,
			projection,
			status: result?.status ?? null,
		});
		await f.destroy();
	}
}

// Separate run10 controls; the original Node interruption oracle stays byte-unchanged.
async function run10CompletedLineage(f: Run9Fixture) {
	assert.equal((await f.write("A")).status, "committed");
	assert.equal((await f.write("B")).status, "committed");
	const before = f.freeze();
	assert.equal(before.documents.find((d) => d.name === R1_F)?.bytes, RUN9_EXPECTED.N);
	assert.equal(before.documents.find((d) => d.name === R1_P)?.bytes, RUN9_EXPECTED.G0);
	assert.equal(f.journal().phase, "completed");
	return before;
}

function run10MarkerProjection(f: Run9Fixture, before: ReturnType<Run9Fixture["freeze"]>) {
	const meta = new Map(before.metadata);
	const oldJ = meta.get(RUN9_J)!;
	const j = JSON.parse(oldJ);
	const k = JSON.parse(meta.get(RUN9_K)!);
	assert.equal(k.transition.kind, "checkpoint");
	assert.equal(k.transition.fromRevision, k.revision);
	assert.equal(k.transition.acceptedJ, oldJ);
	assert.equal(k.transition.nextJ, oldJ);
	const nextJ = JSON.stringify({ ...j, phase: "needs-recovery" });
	// The fixed producer's last completed event consumed the preceding UUID.
	const eventId = f.ids[f.ids.indexOf(k.transition.eventId) + 1];
	assert.ok(eventId);
	const pending = {
		...k,
		revision: k.revision + 1,
		transition: {
			eventId,
			kind: "checkpoint",
			fromRevision: k.revision,
			fromOperationId: j.operationId,
			toOperationId: j.operationId,
			acceptedJ: oldJ,
			nextJ,
			targetReceiptId: null,
			survivorReceiptId: null,
		},
	};
	const settled = {
		...pending,
		transition: { ...pending.transition, fromRevision: pending.revision, acceptedJ: nextJ },
	};
	return { nextJ, pending, settled };
}

export async function run10OrdinaryReadMarker(failureRole = "both") {
	const f = createRun9Fixture();
	const prototype = f.saf.NativeFile.prototype;
	const read = prototype.text;
	const reached: Array<{ name: string; uri: string; error: string }> = [];
	try {
		const before = await run10CompletedLineage(f);
		const expected = run10MarkerProjection(f, before);
		const start = f.events.length;
		prototype.text = async function () {
			if (failureRole !== "both" && failureRole !== this.name) return await read.call(this);
			const error = "run10 persistent ordinary provider read failure";
			reached.push({ name: this.name, uri: this.uri, error });
			throw new Error(error);
		};
		assert.equal((await f.write("C")).status, "failed");
		const after = f.freeze();
		const metadata = new Map(before.metadata);
		metadata.set(RUN9_J, expected.nextJ);
		metadata.set(RUN9_K, JSON.stringify(expected.settled));
		assert.deepEqual(after, { ...before, metadata: [...metadata] });
		assert.deepEqual(
			reached.map((r) => r.name),
			failureRole === "both" ? [R1_F, R1_P, R1_F, R1_P] : [failureRole, failureRole],
		);
		assert.deepEqual(
			f.events
				.slice(start)
				.filter((e) => e.stage === "before" && e.op === "set")
				.map((e) => ({ key: e.key, value: e.value })),
			[
				{ key: RUN9_K, value: JSON.stringify(expected.pending) },
				{ key: RUN9_J, value: expected.nextJ },
				{ key: RUN9_K, value: JSON.stringify(expected.settled) },
			],
		);
		assert.deepEqual(
			f.events.slice(start).filter((e) => ["create", "write", "delete"].includes(e.op)),
			[],
		);
		run9Record({ scope: "run10-ordinary-read-marker", before, after, reached, expected });
		prototype.text = read;
		const retryStart = f.events.length;
		const retry = await f.write("C");
		assert.equal(retry.status, "committed");
		assert.equal(f.journal().phase, "completed");
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "actual healthy retry establishes complete Q");
		assert.equal(f.values.get("backup_last_timestamp"), R1_TIMES.C);
		assert.equal(JSON.parse(f.values.get(RUN9_C)!).operationId, f.journal().operationId);
		assert.ok(f.events.slice(retryStart).some((e) => e.op === "read"));
		run9Record({ scope: "run10-ordinary-healthy-retry", retry, after: f.freeze() });
	} finally {
		prototype.text = read;
		await f.destroy();
	}
}

export async function run10OrdinaryReadBoundary(name: string) {
	const f = createRun9Fixture();
	const prototype = f.saf.NativeFile.prototype;
	const read = prototype.text;
	const get = f.meta.get;
	let reached = 0;
	try {
		await run10CompletedLineage(f);
		const j = f.journal();
		const final = f.saf.documents.get(j.roles.F!.uri)!;
		const previous = f.saf.documents.get(j.roles.P!.uri)!;
		let failRole = "both";
		if (name === "F-error-wrong-P" || name === "F-error-short-P") {
			previous.bytes = name.endsWith("short-P") ? "" : RUN9_EXPECTED.Q;
			failRole = R1_F;
		} else if (name === "P-error-wrong-F" || name === "P-error-short-F") {
			final.bytes = name.endsWith("short-F") ? "" : RUN9_EXPECTED.Q;
			failRole = R1_P;
		} else if (name === "changed-P-uri") {
			f.saf.documents.delete(previous.uri);
			previous.uri += "-changed";
			f.saf.documents.set(previous.uri, previous);
		} else if (name === "foreign-complete-T" || name === "wrong-suffix") {
			const uri = `${R1_REFERENCE.uri}/document/run10-foreign`;
			f.saf.documents.set(uri, {
				uri,
				name: name === "wrong-suffix" ? `${R1_T}.json` : R1_T,
				bytes: RUN9_EXPECTED.Q,
				mime: "application/json",
				kind: "file",
			});
		} else if (name === "wrong-F-creator" || name === "wrong-P-creator") {
			j.roles[name === "wrong-F-creator" ? "F" : "P"]!.creatorOperationId = RUN9_OTHER;
			f.values.set(RUN9_J, JSON.stringify(j));
		} else if (name === "wrong-phase" || name === "third-J") {
			j.phase = name === "wrong-phase" ? "prepared" : "needs-recovery";
			f.values.set(RUN9_J, JSON.stringify(j));
		} else if (name === "lost-K") f.values.delete(RUN9_K);
		else if (name === "listing-unavailable") f.saf.setUnavailable(true);
		else if (name === "malformed-C") f.values.set(RUN9_C, "{");
		else if (name === "absent-C") f.values.delete(RUN9_C);
		else if (name === "contradictory-C" || name === "historical-C") {
			const c = JSON.parse(f.values.get(RUN9_C)!);
			if (name === "contradictory-C") c.final.uri += "-changed";
			else {
				c.operationId = RUN9_OTHER;
				c.final.creatorOperationId = RUN9_OTHER;
			}
			f.values.set(RUN9_C, JSON.stringify(c));
		} else if (name === "unreadable-C") {
			f.meta.get = async (key) => {
				if (key === RUN9_C) throw new Error("run10 unreadable C");
				return await get(key);
			};
		} else if (name === "native-UTF8-contradiction") {
			final.rawBytes = [0];
			failRole = "none";
		} else if (name !== "explicit-identity-contradiction") {
			assert.fail(`unknown run10 boundary ${name}`);
		}
		prototype.text = async function () {
			if (name === "explicit-identity-contradiction") {
				reached++;
				throw new Error("backup document identity changed");
			}
			if (failRole === "both" || failRole === this.name) {
				reached++;
				throw new Error("run10 ordinary read beside independent contradiction");
			}
			return await read.call(this);
		};
		await run9Refusal(f);
		if (name.startsWith("P-error-")) {
			assert.equal(
				reached,
				0,
				"the earlier readable F contradiction refuses before the armed P error",
			);
		} else if (/error-(wrong|short)|C$|identity-contradiction/.test(name)) assert.ok(reached > 0);
		run9Record({ scope: "run10-read-boundary", name, reached, readErrorReached: reached > 0 });
	} finally {
		prototype.text = read;
		f.meta.get = get;
		await f.destroy();
	}
}

export async function run10MarkerUncertainty(mode: string) {
	const f = createRun9Fixture();
	const prototype = f.saf.NativeFile.prototype;
	const read = prototype.text;
	try {
		const before = await run10CompletedLineage(f);
		const expected = run10MarkerProjection(f, before);
		const writes = [
			{ key: RUN9_K, value: JSON.stringify(expected.pending) },
			{ key: RUN9_J, value: expected.nextJ },
			{ key: RUN9_K, value: JSON.stringify(expected.settled) },
		];
		const exactAfterThrow = mode === "effect-throw-exact";
		const step = exactAfterThrow ? 3 : Number(mode.at(-1));
		let attempts = 0;
		let fired = 0;
		let unavailable: string | null = null;
		prototype.text = async () => {
			throw new Error("run10 ordinary read before marker uncertainty");
		};
		f.observe((event) => {
			if (event.channel !== "meta") return;
			if (event.op === "set" && event.stage === "before") {
				assert.deepEqual({ key: event.key, value: event.value }, writes[attempts]);
				attempts++;
				if (attempts === step && mode.startsWith("before-")) {
					fired++;
					throw new Error("run10 marker rejected before effect");
				}
			}
			if (event.op === "set" && event.stage === "after") {
				if (exactAfterThrow) {
					fired++;
					throw new Error("run10 marker effect then throw, exact durable readback");
				}
				if (attempts === step && mode.startsWith("readback-")) unavailable = event.key!;
			}
			if (event.op === "get" && event.stage === "before" && event.key === unavailable) {
				unavailable = null;
				fired++;
				throw new Error("run10 marker readback unavailable");
			}
		});
		const controller = await f.controller();
		await assert.rejects(controller.recover(), /run10 ordinary read/);
		await controller.recoverFailure();
		assert.equal(attempts, step);
		assert.equal(fired, exactAfterThrow ? 3 : 1);
		const applied = mode.startsWith("before-") ? step - 1 : step;
		const metadata = new Map(before.metadata);
		for (const effect of writes.slice(0, applied)) metadata.set(effect.key, effect.value);
		const after = f.freeze();
		assert.deepEqual(after, { ...before, metadata: [...metadata] });
		if (!exactAfterThrow) {
			const stopped = f.events.length;
			await controller.recoverFailure();
			assert.equal(
				f.events.length,
				stopped,
				"uncertain live checkpoint stops even another failure entry",
			);
		}
		run9Record({
			scope: "run10-marker-uncertainty",
			mode,
			before,
			after,
			expected,
			attempts,
			fired,
		});
		prototype.text = read;
		f.observe(null);
		assert.equal((await f.write("C")).status, "committed");
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "fresh healthy entry reconciles exact durable state");
	} finally {
		prototype.text = read;
		f.observe(null);
		await f.destroy();
	}
}

export function run9NativeConfirmed(j: ReplacementJournal, timestamp = R1_TIMES.B) {
	return {
		version: 1,
		origin: "native",
		folder: structuredClone(j.folder),
		fingerprint: j.fingerprint,
		operationId: j.operationId,
		timestamp,
		candidate: structuredClone(j.candidate),
		final: structuredClone(j.roles.F),
	};
}

// Serialization fixture ONLY for closed-record negative controls. It describes
// an admitted v1-current baseline, never a claimed native create or handoff.
export function run9CurrentAuthorityFixture(j: ReplacementJournal) {
	const receipts = Object.entries(j.roles)
		.filter(([, r]) => r !== null)
		.map(([role, r], index) => ({
			id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
			document: { name: r!.name, uri: r!.uri, kind: "file" },
			content: { byteLength: r!.byteLength, sha256: r!.sha256 },
			origin: { kind: "v1-current", operationId: j.operationId, role },
		}));
	return {
		version: 1,
		folder: structuredClone(j.folder),
		fingerprint: j.fingerprint,
		revision: 1,
		operation: {
			id: j.operationId,
			candidate: structuredClone(j.candidate),
			source: null,
			carried: { F: null, P: null, T: null },
		},
		receipts,
		transition: {
			eventId: "20000000-0000-4000-8000-000000000001",
			kind: "checkpoint",
			fromRevision: 1,
			fromOperationId: j.operationId,
			toOperationId: j.operationId,
			acceptedJ: JSON.stringify(j),
			nextJ: JSON.stringify(j),
			targetReceiptId: null,
			survivorReceiptId: null,
		},
	};
}

export async function run9PendingCase(
	kind: string,
	projection: "acceptedJ" | "nextJ" | "thirdJ" | "tampered-origin",
) {
	const id = `R1-R9-${projection === "acceptedJ" ? "N04" : "N05"}/${kind}/${projection}`;
	const f = createRun9Fixture(
		kind === "create-P" ||
			kind === "remove" ||
			(kind === "initialize" && projection === "tampered-origin"),
	);
	let reached = 0;
	let witness: Run9Event | null = null;
	let projectionAtCut: ReturnType<Run9Fixture["freeze"]> | null = null;
	try {
		if (kind === "handoff") assert.equal((await f.write("A")).status, "committed");
		if (kind === "repair") await interruptedFragment(f, R1_F);
		f.observe((event) => {
			if (reached || event.key !== RUN9_J || event.op !== "set") return;
			const k = object(event.authority);
			const expectedKind = kind.startsWith("create-") ? "create" : kind;
			if (k?.transition.kind !== expectedKind || k.transition.fromRevision !== k.revision - 1)
				return;
			if (
				kind.startsWith("create-") &&
				!records(k).some(
					(r: JsonObject) =>
						r.origin.role === kind.at(-1) && r.origin.eventId === k.transition.eventId,
				)
			)
				return;
			if (event.stage !== (projection === "acceptedJ" ? "before" : "after")) return;
			reached++;
			witness = { ...event };
			projectionAtCut = f.freeze();
			f.cut();
			throw new Error("run9 pending exact J boundary");
		});
		if (kind === "repair") await (await f.controller()).recover().catch(() => undefined);
		else await f.write().catch(() => undefined);
		assert.equal(reached, 1, `${id}: actual pending event must be reached; no synthetic K`);
		const k = object(f.values.get(RUN9_K))!;
		assert.equal(k.transition.fromRevision, k.revision - 1);
		assert.equal(
			f.values.get(RUN9_J) ?? null,
			k.transition[projection === "acceptedJ" ? "acceptedJ" : "nextJ"],
		);
		if (projection === "thirdJ" || projection === "tampered-origin") {
			const j = f.journal();
			if (projection === "thirdJ") j.bookkeeping = !j.bookkeeping;
			else {
				if (kind === "initialize") {
					const legacy = f.saf.snapshot();
					assert.equal(legacy.length, 1, "creator tamper has exactly the admitted legacy F");
					assert.equal(legacy[0]!.name, R1_F);
					assert.equal(legacy[0]!.bytes, RUN9_EXPECTED.G0);
					const receipt = {
						name: R1_F,
						uri: legacy[0]!.uri,
						kind: "file",
						byteLength: Buffer.byteLength(RUN9_EXPECTED.G0),
						sha256: RUN9_HASH(RUN9_EXPECTED.G0),
						creatorOperationId: null,
					};
					assert.deepEqual(j.roles, { F: receipt, P: null, T: null });
					assert.deepEqual(j.source, receipt);
					assert.equal(k.transition.kind, "initialize");
					assert.equal(k.transition.acceptedJ, null);
					assert.equal(k.transition.nextJ, JSON.stringify(j));
					assert.equal(records(k).length, 1);
					assert.deepEqual(records(k)[0], {
						id: k.operation.source.receiptId,
						document: { name: R1_F, uri: receipt.uri, kind: "file" },
						content: { byteLength: receipt.byteLength, sha256: receipt.sha256 },
						origin: { kind: "legacy-final" },
					});
				}
				const role = Object.values(j.roles).find((r) => r !== null);
				assert.ok(role, "actual creator field must exist before the single-field tamper");
				role.creatorOperationId = RUN9_OTHER;
			}
			f.values.set(RUN9_J, JSON.stringify(j));
			f.reopen();
			await run9Refusal(f);
		} else {
			if (kind === "create-T" && isRun9EmptyT(f)) {
				await run9EmptyTSettlement(f, id);
				return;
			}
			const raw = RUN9_RAW.map((key) => f.values.get(key));
			const confirmed = f.values.get(RUN9_C);
			f.reopen();
			const start = f.events.length;
			await (await f.controller()).recover();
			assertRun9MutationAuthority(f.events.slice(start), f.values);
			assert.deepEqual(
				RUN9_RAW.map((key) => f.values.get(key)),
				raw,
			);
			assert.equal(f.values.get(RUN9_C), confirmed);
			const returnedUri = kind.startsWith("create-")
				? records(k).find((r: JsonObject) => r.origin.eventId === k.transition.eventId)?.document
						.uri
				: null;
			if (returnedUri)
				assert.equal(
					f.events.slice(start).some((e) => e.op === "create" && e.uri === returnedUri),
					false,
					"metadata reconciliation never re-executes returned create",
				);
			assert.equal((await f.write("C")).status, "committed");
			assertRun9Survivor(f, RUN9_EXPECTED.Q, "fresh Q following real pending event");
		}
	} finally {
		run9Record({
			id,
			entered: true,
			reached,
			fired: reached,
			witness,
			projection: projectionAtCut,
		});
		await f.destroy();
	}
}

export async function run9CompletionCase(step: string, fault: string) {
	const id = `R1-R9-C04/complete/${step}/${fault}`;
	const f = createRun9Fixture();
	let reached = 0;
	let fired = 0;
	let active: JsonObject | null = null;
	let witness: Run9Event | null = null;
	let projection: ReturnType<Run9Fixture["freeze"]> | null = null;
	let awaitingRead: string | null = null;
	try {
		f.observe((e) => {
			if (awaitingRead === e.key && e.op === "get" && e.stage === "after") {
				awaitingRead = null;
				if (fault.includes("mismatched")) return "completion mismatched acknowledgement";
				if (fault.includes("unavailable"))
					throw new Error("completion unavailable acknowledgement");
			}
			if (fired || e.channel !== "meta") return;
			const k = object(e.key === RUN9_K && e.op === "set" ? e.value : e.authority);
			const t = k?.transition;
			if (t?.kind === "complete") active = k;
			if (
				!active ||
				!t ||
				t.eventId !== active.transition.eventId ||
				k!.revision !== active.revision
			)
				return;
			const io = e.op === "set" ? "put" : "read";
			const current =
				e.key === RUN9_J
					? `Jnext-${io}`
					: e.key === RUN9_K
						? `K${t.fromRevision === k!.revision - 1 ? "pending" : "settled"}-${io}`
						: null;
			if (current !== step) return;
			if (e.stage === "before") reached++;
			const after = /after|effect-throw|readback/.test(fault) && !/before-effect/.test(fault);
			if (e.stage !== (after ? "after" : "before")) return;
			fired++;
			witness = { ...e };
			projection = f.freeze();
			assert.ok(e.confirmed, "normal completion starts only after durable C");
			assert.equal(JSON.parse(e.confirmed!).timestamp, R1_TIMES.B);
			if (fault === "normal") return;
			if (fault.includes("cut")) f.cut();
			if (fault.startsWith("effect-throw")) {
				awaitingRead = e.key!;
				throw new Error("completion primary after-effect failure");
			}
			if (fault.includes("mismatched")) return "completion mismatched acknowledgement";
			throw new Error("completion injected failure");
		});
		const result = await f.write().catch(() => null);
		assert.equal(reached, 1, `${id}: actual post-C complete event must execute`);
		assert.equal(fired, 1, `${id}: exact completion primitive must fire`);
		assert.ok(f.values.get(RUN9_C));
		assertRun9Survivor(f, RUN9_EXPECTED.N, "post-C metadata failure retains exact N");
		if (!fault.startsWith("cut")) {
			assert.ok(
				result?.status === "committed",
				"post-C completion uncertainty is committed with pending cleanup",
			);
			if (!["normal", "effect-throw-exact-readback"].includes(fault))
				assert.equal(
					result.cleanupPending,
					true,
					"uncertain post-C completion explicitly retains pending cleanup",
				);
		}
		const confirmed = f.values.get(RUN9_C);
		const raw = RUN9_RAW.map((key) => f.values.get(key));
		f.reopen();
		await (await f.controller()).recover();
		assert.equal(f.values.get(RUN9_C), confirmed);
		assert.deepEqual(
			RUN9_RAW.map((key) => f.values.get(key)),
			raw,
		);
		assert.equal((await f.write("C")).status, "committed");
		assertRun9Survivor(f, RUN9_EXPECTED.Q, "new Q after completion metadata interruption");
	} finally {
		run9Record({
			id,
			entered: true,
			reached,
			fired,
			witness,
			projection,
			injected: fault === "normal" ? 0 : fired,
		});
		await f.destroy();
	}
}

// G01 observations are additive to the complete 800 helper, including its R10 block.
function run10TempMarkerProjection(f: Run9Fixture, before: ReturnType<Run9Fixture["freeze"]>) {
	const meta = new Map(before.metadata);
	const j = JSON.parse(meta.get(RUN9_J)!);
	const k = JSON.parse(meta.get(RUN9_K)!);
	const created = k.receipts.find((r: JsonObject) => r.document.uri === j.roles.T.uri);
	assert.equal(j.phase, "staging");
	assert.equal(j.bookkeeping, false);
	assert.equal(k.transition.kind, "checkpoint");
	assert.equal(k.transition.fromRevision, k.revision);
	assert.equal(k.transition.acceptedJ, meta.get(RUN9_J));
	assert.equal(k.transition.nextJ, meta.get(RUN9_J));
	assert.deepEqual(created.origin, {
		kind: "created",
		eventId: k.transition.eventId,
		creatorOperationId: j.operationId,
		role: "T",
	});
	// Actual T creation consumes eventId then receiptId; the next UUID is fixed
	// independently from those recorded producer inputs, before failure recovery.
	const eventId = f.ids[f.ids.indexOf(created.id) + 1];
	assert.ok(eventId);
	const nextJ = JSON.stringify({ ...j, phase: "needs-recovery" });
	const pending = {
		...k,
		revision: k.revision + 1,
		transition: {
			eventId,
			kind: "checkpoint",
			fromRevision: k.revision,
			fromOperationId: j.operationId,
			toOperationId: j.operationId,
			acceptedJ: meta.get(RUN9_J),
			nextJ,
			targetReceiptId: null,
			survivorReceiptId: null,
		},
	};
	const settled = {
		...pending,
		transition: { ...pending.transition, fromRevision: pending.revision, acceptedJ: nextJ },
	};
	return [
		{ key: RUN9_K, value: JSON.stringify(pending) },
		{ key: RUN9_J, value: nextJ },
		{ key: RUN9_K, value: JSON.stringify(settled) },
	];
}

export async function run10TempWriteMarker(mode: string) {
	const f = createRun9Fixture(mode.startsWith("legacy-"));
	const get = f.meta.get;
	const directory = f.saf.NativeDirectory.prototype;
	const list = directory.list;
	let before: ReturnType<Run9Fixture["freeze"]> | null = null;
	let producer: ReturnType<Run9Fixture["freeze"]> | null = null;
	let expected: Array<{ key: string; value: string }> = [];
	let start = 0;
	let reached = 0;
	let listingFailures = 0;
	let attempts = 0;
	let uncertain = 0;
	let unavailableKey: string | null = null;
	const uncertainty = /^(before|readback)-[123]$|^effect-throw-exact$/.test(mode);
	const positive = /^(legacy|native|first)-(complete|partial)$/.test(mode);
	const step = mode === "effect-throw-exact" ? 3 : Number(mode.at(-1));
	try {
		if (!mode.startsWith("legacy-") && !mode.startsWith("first-"))
			assert.equal((await f.write("A")).status, "committed");
		f.saf.arm({
			op: "write",
			name: R1_T,
			variant: mode.endsWith("partial") ? "partial-then-throw" : "close-then-throw",
		});
		f.saf.onWriteFailure(() => {
			reached++;
			producer = f.freeze();
			expected = run10TempMarkerProjection(f, producer);
			const j = f.journal();
			const k = JSON.parse(f.values.get(RUN9_K)!);
			if (mode === "wrong-creator") j.roles.T!.creatorOperationId = RUN9_OTHER;
			else if (mode === "foreign-uri") j.roles.T!.uri += "-foreign";
			else if (mode === "wrong-phase") j.phase = "prepared";
			else if (mode === "wrong-content") j.roles.T!.sha256 = "0".repeat(64);
			else if (mode === "wrong-source") j.source!.sha256 = "0".repeat(64);
			else if (mode === "third-J") j.phase = "needs-recovery";
			if (/^(wrong-|foreign-uri|third-J)/.test(mode)) f.values.set(RUN9_J, JSON.stringify(j));
			if (mode === "changed-origin") {
				k.receipts.find((r: JsonObject) => r.document.uri === j.roles.T!.uri).origin.eventId =
					RUN9_OTHER;
				f.values.set(RUN9_K, JSON.stringify(k));
			} else if (mode === "pending-K") {
				const pending = [...f.events]
					.reverse()
					.find(
						(e) =>
							e.op === "set" &&
							e.key === RUN9_K &&
							JSON.parse(e.value!).transition.kind === "create",
					);
				assert.ok(pending?.value);
				f.values.set(RUN9_K, pending.value);
			} else if (mode === "lost-K") f.values.delete(RUN9_K);
			else if (mode === "malformed-K") f.values.set(RUN9_K, "{");
			else if (mode === "malformed-C") f.values.set(RUN9_C, "{");
			else if (mode === "contradictory-C") {
				const c = JSON.parse(f.values.get(RUN9_C)!);
				c.operationId = j.operationId;
				c.final.creatorOperationId = j.operationId;
				f.values.set(RUN9_C, JSON.stringify(c));
			} else if (mode === "unreadable-C") {
				f.meta.get = async (key) => {
					if (key === RUN9_C) throw new Error("G01 C unavailable beside LIST failure");
					return await get(key);
				};
			}
			before = f.freeze();
			start = f.events.length;
			directory.list = function () {
				listingFailures++;
				if (mode === "invalid-list") return [{ name: null, uri: "invalid-metadata" }] as never;
				throw new Error("G01 ordinary provider LIST unavailable after acknowledged T WRITE");
			};
			if (mode === "explicit-write-identity") throw new Error("backup document identity changed");
			if (mode === "explicit-write-UTF8") throw new Error("backup document UTF-8 readback differs");
		});
		f.observe((e) => {
			if (!before || e.channel !== "meta") return;
			if (e.op === "set" && e.stage === "before") {
				assert.deepEqual({ key: e.key, value: e.value }, expected[attempts]);
				attempts++;
				if (uncertainty && attempts === step && mode.startsWith("before-")) {
					uncertain++;
					throw new Error("G01 marker rejected before effect");
				}
			}
			if (e.op === "set" && e.stage === "after") {
				if (mode === "effect-throw-exact") {
					uncertain++;
					throw new Error("G01 marker effect acknowledged by exact readback");
				}
				if (uncertainty && attempts === step && mode.startsWith("readback-"))
					unavailableKey = e.key!;
			}
			if (e.op === "get" && e.stage === "before" && e.key === unavailableKey) {
				unavailableKey = null;
				uncertain++;
				throw new Error("G01 marker readback unavailable");
			}
		});
		const result = await f.write("B");
		assert.equal(result.status, "failed");
		assert.equal(reached, 1, "the actual native T WRITE exception must fire exactly once");
		assert.ok(before && producer);
		const saved = before as ReturnType<Run9Fixture["freeze"]> | null;
		assert.ok(saved);
		const after = f.freeze();
		const applied =
			positive || mode === "effect-throw-exact"
				? 3
				: uncertainty
					? step - Number(mode.startsWith("before-"))
					: 0;
		const metadata = new Map(saved.metadata);
		for (const effect of expected.slice(0, applied)) metadata.set(effect.key, effect.value);
		assert.deepEqual(after, { ...saved, metadata: [...metadata] });
		assert.equal(attempts, positive ? 3 : uncertainty ? step : 0);
		assert.equal(uncertain, uncertainty ? (mode === "effect-throw-exact" ? 3 : 1) : 0);
		const providerMutations = f.events
			.slice(start)
			.filter((e) => ["create", "write", "delete"].includes(e.op));
		assert.deepEqual(
			providerMutations,
			[],
			"diagnostic transfer never retries or mutates provider files",
		);
		run9Record({
			scope: "G01-causal-state-proof",
			mode,
			producer,
			before,
			after,
			result,
			reached,
			listingFailures,
			markerAttempts: attempts,
			expected,
			uncertain,
			providerMutations,
			trace: f.events.slice(start),
			whyRefused: positive ? null : mode,
		});
		const refusesBeforeList =
			mode.startsWith("explicit-write-") ||
			[
				"wrong-creator",
				"foreign-uri",
				"wrong-phase",
				"wrong-content",
				"wrong-source",
				"third-J",
				"malformed-K",
			].includes(mode);
		assert.equal(
			listingFailures,
			refusesBeforeList ? 0 : 1,
			"closed private contradictions refuse before LIST; admitted metadata reaches the unavailable LIST once",
		);
		directory.list = list;
		f.meta.get = get;
		f.saf.onWriteFailure(null);
		f.observe(null);
		if (positive || uncertainty) {
			f.reopen();
			const retry = await f.write("C");
			if (mode === "first-partial") {
				assert.equal(
					retry.status,
					"failed",
					"sole incomplete T supplies no payload or safe survivor",
				);
				assert.deepEqual(f.freeze().documents, after.documents);
				assert.equal(f.values.get(RUN9_C), new Map(after.metadata).get(RUN9_C));
			} else {
				assert.equal(retry.status, "committed");
				assertRun9Survivor(f, RUN9_EXPECTED.Q, "restored provider permits a real fresh Q writer");
				assert.equal(f.journal().phase, "completed");
				assert.equal(f.values.get("backup_last_timestamp"), R1_TIMES.C);
				assert.equal(JSON.parse(f.values.get(RUN9_C)!).operationId, f.journal().operationId);
			}
			run9Record({ scope: "G01-real-healthy-retry", mode, retry, after: f.freeze() });
		}
	} finally {
		directory.list = list;
		f.meta.get = get;
		f.saf.onWriteFailure(null);
		f.observe(null);
		await f.destroy();
	}
}
