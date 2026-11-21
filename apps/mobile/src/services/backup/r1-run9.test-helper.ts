// Acceptance observation only: production owns every create, journal, recovery and write.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jest } from "@jest/globals";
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
		appendFileSync(resolve(directory, "case-reach.jsonl"), `${JSON.stringify(record)}\n`);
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
	try {
		const target = family.startsWith("F-") ? R1_F : family.startsWith("P-") ? R1_P : R1_T;
		if (family === "P-obsolete") {
			await f.write("A");
			await f.write("B");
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
			await f.write(family === "P-obsolete" ? "C" : "B").catch((error) => {
				primary = error;
			});
		assert.equal(
			probe.reached,
			1,
			`${c.id}: exact approved fault site must execute once; registration/count is not reachability`,
		);
		assert.equal(probe.fired, 1, `${c.id}: the named before/after-effect injection must fire`);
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
		probe?.record({ primary: primary instanceof Error ? primary.message : null });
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
	let pendingReadbackKey: string | null = null;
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
		if (c.site.startsWith("actual-Q/")) await (await f.controller()).recover();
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
			if (t?.kind !== kinds[detail ?? ""]) return false;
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
			atFault = f.freeze();
			if (/effect-throw/.test(c.fault) && e.op === "set") pendingReadbackKey = e.key!;
			if (c.fault === "normal") return;
			if (/cut/.test(c.fault)) f.cut();
			if (/mismatch/.test(c.fault)) return "run9 deliberate readback mismatch";
			throw new Error(`run9 primitive ${c.id}`);
		});
		if (c.site.startsWith("actual-Q/")) await f.write("C").catch(() => undefined);
		else await (await f.controller()).recover().catch(() => undefined);
		assert.equal(reached, 1, `${c.id}: exact primitive reached once`);
		assert.equal(fired, 1, `${c.id}: fault injected once`);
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
		if (unreturnedCreate) {
			const expected = f.freeze();
			f.reopen();
			const start = f.events.length;
			await assert.rejects(
				(await f.controller()).recover(),
				/ambiguous|ownership|authority|journal/,
			);
			assertRun9NoMutations(f, expected, start);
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
		run9Record({ id: c.id, site: c.site, fault: c.fault, reached, fired, oldOperation });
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
			const proto = f.saf.NativeFile.prototype;
			const write = proto.write;
			proto.write = function (text) {
				if (this.name === R1_F) {
					planted++;
					return;
				}
				return write.call(this, text);
			};
			await f.write("C");
			assert.ok(planted > 0, "plant must suppress an actual Q final write");
			assert.throws(
				() => assertRun9Survivor(f, RUN9_EXPECTED.Q, "Q requires actual new bytes"),
				/exact generation must survive/,
			);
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
