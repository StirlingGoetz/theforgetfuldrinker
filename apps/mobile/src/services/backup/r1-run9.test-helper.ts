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
import { loadR1Production, type R1NativeEvent } from "./r1-saf-native.test-helper.ts";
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

export function createRun9Fixture(prior = false) {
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
	let production = loadR1Production(saf);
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
			production = loadR1Production(saf);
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
export function assertRun9MutationAuthority(events: Run9Event[]) {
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
			assert.ok(
				phases[event.name!]?.includes(j.phase),
				"write requires its original creation/repair phase",
			);
		}
		assert.ok(
			[k.transition.acceptedJ, k.transition.nextJ].includes(event.journal),
			"provider mutation cannot use a third J projection",
		);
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
		assertRun9MutationAuthority(f.events.slice(nextStart));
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
		assertRun9MutationAuthority(f.events.slice(recoveryStart));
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
		assertRun9MutationAuthority(f.events.slice(primitiveStart));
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
			await assert.rejects(
				(await f.controller()).recover(),
				/ambiguous|ownership|authority|journal/,
			);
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
			assertRun9MutationAuthority(f.events.slice(reentryStart));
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
		assertRun9MutationAuthority(f.events.slice(start));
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
		assertRun9MutationAuthority(f.events.slice(qStart));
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
			assertRun9MutationAuthority(f.events.slice(start));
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
			assertRun9MutationAuthority(f.events.slice(start));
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
export async function run9MutationPlant(c: { id: string }) {
	const name = c.id.split("/").at(-1)!;
	const f = createRun9Fixture();
	let planted = 0;
	try {
		await f.established();
		f.reopen();
		if (name === "omit-R-duplicate-cleanup") {
			const proto = f.saf.NativeFile.prototype;
			const remove = proto.delete;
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
			assert.throws(() => {
				const j = f.journal();
				const final = f.saf.snapshot().find((d) => d.name === R1_F);
				assert.equal(final?.bytes, expectedQ, "Q requires actual final establishment");
				assert.ok(!final.rawBytes || Buffer.from(final.rawBytes).equals(Buffer.from(expectedQ)));
				assert.equal(j.roles.F?.uri, final.uri);
				assert.equal(j.roles.F?.sha256, RUN9_HASH(expectedQ));
				assert.equal(j.roles.F?.creatorOperationId, j.operationId);
				assert.equal(j.phase, "completed");
				assert.equal(j.bookkeeping, true);
				assert.equal(result.status, "committed");
				const k = object(f.values.get(RUN9_K))!;
				assert.equal(k.transition.fromRevision, k.revision);
				assert.equal(k.transition.acceptedJ, f.values.get(RUN9_J));
				const confirmed = object(f.values.get(RUN9_C))!;
				assert.equal(confirmed.operationId, j.operationId);
				assert.equal(confirmed.timestamp, R1_TIMES.C);
				assert.deepEqual(confirmed.final, j.roles.F);
			}, /Q requires actual final establishment/);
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
		assertRun9MutationAuthority(f.events.slice(start));
		if (fault === "normal" || fault === "effect-throw-exact-readback")
			assert.equal(
				result?.status,
				"committed",
				"normal/exact-acknowledged transfer must complete the real initial write",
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
			await assert.rejects((await f.controller()).recover());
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
	const f = createRun9Fixture(kind === "create-P" || kind === "remove");
	let reached = 0;
	let witness: Run9Event | null = null;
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
				const role = Object.values(j.roles).find((r) => r !== null)!;
				role.creatorOperationId = RUN9_OTHER;
			}
			f.values.set(RUN9_J, JSON.stringify(j));
			f.reopen();
			await run9Refusal(f);
		} else {
			const raw = RUN9_RAW.map((key) => f.values.get(key));
			const confirmed = f.values.get(RUN9_C);
			f.reopen();
			const start = f.events.length;
			await (await f.controller()).recover();
			assertRun9MutationAuthority(f.events.slice(start));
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
		run9Record({ id, entered: true, reached, fired: reached, witness });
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
