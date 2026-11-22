// Test-only immutable producer/capture/audit machinery. No product ownership decisions.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { R1_REFERENCE } from "./r1-atdd-fixtures.ts";

type Obj = Record<string, any>;
export const hash = (value: string | Uint8Array) =>
	createHash("sha256").update(value).digest("hex");
const root = resolve(__dirname, "../../../../..");
export const observationSchema = JSON.parse(
	readFileSync(
		resolve(
			root,
			"_bmad-output/planning-artifacts/app-security-remediation-20261119/run11-revision01-observation-schema.json",
		),
		"utf8",
	),
);
assert.equal(
	hash(
		readFileSync(
			resolve(
				root,
				"_bmad-output/planning-artifacts/app-security-remediation-20261119/run11-revision01-observation-schema.json",
			),
		),
	),
	"31d1c34d6fe241569ade4aa7ab3253ded677cb117db59c8ade1aba0e412f2268",
);

/** Closed interpreter for exactly the keywords present in the admitted schema. No new dependency. */
export function matchesSchema(s: Obj, value: any): boolean {
	const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
	if ("const" in s && !same(s.const, value)) return false;
	if (s.enum && !s.enum.some((v: unknown) => same(v, value))) return false;
	if (s.type) {
		const types = Array.isArray(s.type) ? s.type : [s.type];
		const type = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
		if (!types.includes(type) && !(types.includes("integer") && Number.isInteger(value)))
			return false;
	}
	if (
		typeof value === "number" &&
		(!Number.isFinite(value) || (s.minimum !== undefined && value < s.minimum))
	)
		return false;
	if (
		typeof value === "string" &&
		((s.minLength !== undefined && [...value].length < s.minLength) ||
			(s.pattern && !new RegExp(s.pattern).test(value)))
	)
		return false;
	if (Array.isArray(value)) {
		if (
			(s.minItems !== undefined && value.length < s.minItems) ||
			(s.maxItems !== undefined && value.length > s.maxItems)
		)
			return false;
		if (s.items && !value.every((v) => matchesSchema(s.items, v))) return false;
	}
	if (value !== null && typeof value === "object" && !Array.isArray(value)) {
		if (s.required?.some((key: string) => !Object.hasOwn(value, key))) return false;
		if (
			s.additionalProperties === false &&
			Object.keys(value).some((key) => !Object.hasOwn(s.properties ?? {}, key))
		)
			return false;
		for (const [key, child] of Object.entries(s.properties ?? {}))
			if (Object.hasOwn(value, key) && !matchesSchema(child as Obj, value[key])) return false;
	}
	if (s.allOf && !s.allOf.every((x: Obj) => matchesSchema(x, value))) return false;
	if (s.anyOf && !s.anyOf.some((x: Obj) => matchesSchema(x, value))) return false;
	if (s.oneOf && s.oneOf.filter((x: Obj) => matchesSchema(x, value)).length !== 1) return false;
	if (s.if && !matchesSchema(matchesSchema(s.if, value) ? (s.then ?? {}) : (s.else ?? {}), value))
		return false;
	return true;
}
export function freeze<T>(value: T): T {
	if (value !== null && typeof value === "object") {
		for (const child of Object.values(value)) freeze(child);
		Object.freeze(value);
	}
	return value;
}
/** Reject duplicate keys while preserving the EXACT original raw record for projection comparisons. */
export function parseUnambiguousJSON(raw: string): Obj {
	const parsed = JSON.parse(raw);
	let index = 0;
	const whitespace = () => {
		while (/\s/.test(raw[index] ?? "") && index < raw.length) index++;
	};
	const string = () => {
		const start = index++;
		while (index < raw.length) {
			const char = raw[index++];
			if (char === "\\") index++;
			else if (char === '"') return JSON.parse(raw.slice(start, index));
		}
		throw new Error("RECORD: unterminated string");
	};
	const value = (): void => {
		whitespace();
		const start = raw[index];
		if (start === '"') {
			string();
			return;
		}
		if (start === "{") {
			index++;
			whitespace();
			const keys = new Set<string>();
			while (raw[index] !== "}") {
				const key = string();
				assert.equal(keys.has(key), false, "RECORD: duplicate JSON key");
				keys.add(key);
				whitespace();
				assert.equal(raw[index++], ":");
				value();
				whitespace();
				if (raw[index] !== ",") break;
				index++;
				whitespace();
			}
			assert.equal(raw[index++], "}");
			return;
		}
		if (start === "[") {
			index++;
			whitespace();
			while (raw[index] !== "]") {
				value();
				whitespace();
				if (raw[index] !== ",") break;
				index++;
			}
			assert.equal(raw[index++], "]");
			return;
		}
		while (index < raw.length && !/[\s,}\]]/.test(raw[index]!)) index++;
	};
	value();
	whitespace();
	assert.equal(index, raw.length);
	return parsed;
}
export function byteReceipt(bytes: Uint8Array, origin: string) {
	return {
		base64: Buffer.from(bytes).toString("base64"),
		byteLength: bytes.byteLength,
		sha256: hash(bytes),
		origin,
	};
}
export function persistObservation(name: string, value: unknown) {
	const directory = process.env.R1_RUN11_EVIDENCE_DIR;
	if (!directory) return;
	const target = resolve(directory);
	assert.ok(
		target.startsWith("/tmp/015-r1-run11-atdd01/") ||
			target.startsWith("/tmp/015-r1-run12-impl03/"),
		"EVIDENCE: output outside assigned private directory",
	);
	mkdirSync(target, { recursive: true });
	writeFileSync(
		resolve(target, `${hash(name)}.json.gz`),
		gzipSync(JSON.stringify({ name, evidence: value })),
	);
}
export const unknownSlot = () => ({ present: null, rawType: "unavailable", value: null });
export const extrasInitial = (point: "before" | "after") => ({
	kind: "cursor-extras",
	point,
	bundleAvailable: null,
	loading: unknownSlot(),
	error: unknownSlot(),
	info: unknownSlot(),
});

type Producer = { ordinal: number; sha256: string; raw: Obj };
/** The producer ledger is private. Callers receive frozen copies; captured records are disjoint. */
export function createObservationCapture(
	origin: { path: string; sourceSha256: string; site: string },
	snapshot: () => Obj,
) {
	const producer: Producer[] = [];
	const capture: Obj[] = [];
	let seq = 0;
	const emit = (fields: Obj) => {
		const event = freeze(
			structuredClone({
				seq: ++seq,
				callId: fields.callId,
				runId: "r1-run11",
				bootId: "boot-1",
				attemptId: "attempt-1",
				ownerId: "fixture-owner",
				origin,
				grant: R1_REFERENCE,
				fingerprint: hash(R1_REFERENCE.uri),
				eventClass: "native-enumeration",
				channel: "native-enumeration",
				op: fields.op,
				phase: fields.phase,
				key: null,
				name: null,
				uri: null,
				spaceId: null,
				member: null,
				input: null,
				output: null,
				error: null,
				snapshot: snapshot(),
				legacy: null,
				previousEventSha256: producer.at(-1)?.sha256 ?? null,
				...fields,
			}),
		);
		assert.ok(matchesSchema(observationSchema, event), `SCHEMA: ${event.op}/${event.phase}`);
		producer.push(freeze({ ordinal: seq, sha256: hash(JSON.stringify(event)), raw: event }));
		capture.push(freeze(structuredClone(event)));
		return event;
	};
	return {
		emit,
		captured: () => freeze(structuredClone(capture)),
		ledger: () => freeze(structuredClone(producer)),
		destroy() {
			producer.length = 0;
			capture.length = 0;
			seq = 0;
		},
	};
}

/** Verifies truth against independent primitive ledger, then complete closed dispatch. */
export function auditObservation(
	producer: readonly Producer[],
	captured: readonly Obj[],
	auditors: Record<string, (event: Obj) => void>,
) {
	assert.ok(producer.length > 0, "BIJECTION: zero producer records");
	assert.equal(captured.length, producer.length, "BIJECTION: omitted or duplicated event");
	const open = new Map<string, Obj>();
	const done = new Set<string>();
	let previous: string | null = null;
	let terminal = false;
	for (const [index, event] of captured.entries()) {
		assert.equal(terminal, false, "CUT: disposed continuation fabricated an event");
		assert.equal(event.seq, index + 1, "ORDER: noncontiguous sequence");
		assert.equal(event.previousEventSha256, previous, "ORDER: hash chain");
		assert.deepEqual(
			event,
			producer[index]!.raw,
			"TRUTH: source substitution or forged observation",
		);
		assert.equal(hash(JSON.stringify(event)), producer[index]!.sha256, "TRUTH: producer hash");
		assert.equal(producer[index]!.ordinal, index + 1, "BIJECTION: producer ordinal");
		assert.ok(matchesSchema(observationSchema, event), "SCHEMA: closed event rejected");
		const auditor = auditors[`${event.eventClass}/${event.op}`];
		assert.ok(auditor, `DISPATCH: unknown or unaudited ${event.eventClass}/${event.op}`);
		if (event.phase === "enter") {
			assert.equal(open.has(event.callId) || done.has(event.callId), false, "PAIR: reused callId");
			open.set(event.callId, event);
		} else {
			const enter = open.get(event.callId);
			assert.ok(enter, "PAIR: outcome without actual ENTER");
			assert.equal(event.op, enter.op);
			assert.equal(event.bootId, enter.bootId);
			if (event.phase !== "effect") {
				open.delete(event.callId);
				done.add(event.callId);
			}
		}
		auditor(event);
		terminal = event.phase === "cut";
		previous = hash(JSON.stringify(event));
	}
	assert.ok(terminal || open.size === 0, "PAIR: omitted RETURN/THROW/CUT");
	return { producer: producer.length, captured: captured.length, audited: captured.length };
}

/** Native extras audit consumes aggregate and primitive observations, never fills in unobserved reads. */
export function auditExtras(producer: readonly Producer[], captured: readonly Obj[]) {
	const states = new Map<string, Obj>();
	let aggregateCount = 0;
	let primitiveCount = 0;
	const aggregate = (e: Obj) => {
		const d = e.nativeEnumeration.datum;
		if (e.phase === "enter") {
			aggregateCount++;
			states.set(e.callId, extrasInitial(d.point));
		} else {
			const expected = states.get(e.callId)!;
			// Bundle availability comes from the real aggregate producer; key knowledge comes from primitives.
			if (expected.bundleAvailable === true)
				assert.equal(d.bundleAvailable, true, "EXTRAS: actual Bundle return erased");
			expected.bundleAvailable = d.bundleAvailable;
			assert.deepEqual(d, expected, "EXTRAS: erased or invented partial knowledge");
		}
	};
	const primitive = (e: Obj) => {
		primitiveCount++;
		const n = e.nativeEnumeration;
		const d = n.datum;
		const state = states.get(n.parentCallId);
		assert.ok(state, "EXTRAS: primitive omitted aggregate/parent");
		state.bundleAvailable = true;
		if (e.phase !== "return") return;
		assert.ok(["loading", "error", "info"].includes(d.key), "EXTRAS: unknown key");
		if (d.method === "containsKey")
			state[d.key] = d.present
				? { present: true, rawType: "unavailable", value: null }
				: { present: false, rawType: "absent", value: null };
		else {
			assert.equal(d.method, "get");
			assert.equal(state[d.key].present, true);
			state[d.key] = { present: true, rawType: d.rawType, value: d.value };
		}
	};
	const result = auditObservation(producer, captured, {
		"native-enumeration/cursor-extras": aggregate,
		"native-enumeration/cursor-extra-field": primitive,
	});
	assert.ok(aggregateCount > 0, "EXTRAS: aggregate required");
	assert.equal(
		primitiveCount,
		producer.filter((p) => p.raw.op === "cursor-extra-field").length,
		"EXTRAS: every actual primitive required",
	);
	return result;
}

// Independent protocol oracle. Deliberately imports no product J/K/L/S parser or validator.
function sem(condition: unknown, reason: string): asserts condition {
	assert.ok(condition, `SEMANTIC: ${reason}`);
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const uuid = (v: unknown) =>
	typeof v === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const decimal = (v: unknown) => typeof v === "string" && /^[1-9][0-9]*$/.test(v);
const nonblank = (v: unknown) => typeof v === "string" && v.trim().length > 0;
const roleNames = (s: string | null): Record<string, string> =>
	s === null
		? {
				F: "forgetfuldrinker-backup.json",
				P: "forgetfuldrinker-backup.previous.json",
				T: "forgetfuldrinker-backup.tmp.json",
			}
		: {
				F: `forgetfuldrinker-backup.space.${s}.json`,
				P: `forgetfuldrinker-backup.space.${s}.previous.json`,
				T: `forgetfuldrinker-backup.space.${s}.tmp.json`,
			};
const roles = ["F", "P", "T"];
const phases = [
	"prepared",
	"protecting",
	"protected",
	"staging",
	"staged",
	"promoting",
	"repairing",
	"established",
	"needs-recovery",
	"completed",
];
function closedSem(v: any, keys: string[]) {
	sem(v !== null && typeof v === "object" && !Array.isArray(v), "closed record object");
	sem(eq(Object.keys(v).sort(), [...keys].sort()), "closed record fields");
}
function contentSem(v: Obj) {
	closedSem(v, ["byteLength", "sha256"]);
	sem(
		Number.isSafeInteger(v.byteLength) &&
			v.byteLength >= 0 &&
			typeof v.sha256 === "string" &&
			/^[a-f0-9]{64}$/.test(v.sha256),
		"content identity",
	);
}
const sameSem = (a: Obj, b: Obj) => a.byteLength === b.byteLength && a.sha256 === b.sha256;
function documentSem(v: Obj) {
	closedSem(v, ["name", "uri", "kind"]);
	sem(nonblank(v.name) && nonblank(v.uri) && v.kind === "file", "document identity");
}
function envelopeSem(v: Obj, s: string | null) {
	sem(v.version === (s === null ? 1 : 2), "record version");
	if (s !== null) sem(decimal(s) && v.spaceId === s, "record space");
	sem(
		eq(v.folder, R1_REFERENCE) && v.fingerprint === hash(R1_REFERENCE.uri),
		"exact folder/fingerprint",
	);
}
export function independentJournal(raw: string, s: string | null): Obj {
	const j = parseUnambiguousJSON(raw);
	closedSem(j, [
		...(s === null ? [] : ["spaceId"]),
		"version",
		"operationId",
		"folder",
		"fingerprint",
		"phase",
		"candidate",
		"source",
		"roles",
		"bookkeeping",
	]);
	envelopeSem(j, s);
	sem(
		uuid(j.operationId) && phases.includes(j.phase) && typeof j.bookkeeping === "boolean",
		"J operation/phase",
	);
	contentSem(j.candidate);
	closedSem(j.roles, roles);
	const names = roleNames(s);
	const receipt = (r: Obj, role?: string) => {
		closedSem(r, ["name", "uri", "kind", "byteLength", "sha256", "creatorOperationId"]);
		sem(
			(role ? r.name === names[role] : Object.values(names).includes(r.name)) &&
				nonblank(r.uri) &&
				r.kind === "file",
			"J receipt target",
		);
		contentSem({ byteLength: r.byteLength, sha256: r.sha256 });
		sem(r.creatorOperationId === null || uuid(r.creatorOperationId), "J creator");
	};
	if (j.source !== null) receipt(j.source);
	const uris = new Set();
	for (const role of roles)
		if (j.roles[role] !== null) {
			const r = j.roles[role];
			receipt(r, role);
			sem(
				!uris.has(r.uri) && (role === "F" || r.creatorOperationId !== null),
				"live role alias/creator",
			);
			uris.add(r.uri);
		}
	if (j.phase === "established") sem(j.roles.F !== null, "established F");
	if (j.phase === "completed" || j.bookkeeping) {
		sem(j.roles.F !== null && j.roles.T === null, "completed live roles");
		sem(
			j.roles.F.creatorOperationId === j.operationId && sameSem(j.roles.F, j.candidate),
			"completed F lineage",
		);
		sem(
			j.source === null
				? j.roles.P === null
				: j.roles.P !== null &&
						j.roles.P.creatorOperationId === j.operationId &&
						sameSem(j.roles.P, j.source),
			"completed P lineage",
		);
	}
	if (j.phase === "completed") sem(j.bookkeeping, "completed bookkeeping");
	return j;
}
function authorityReceiptSem(r: Obj, s: string | null) {
	closedSem(r, ["id", "document", "content", "origin"]);
	sem(uuid(r.id), "K receipt id");
	documentSem(r.document);
	contentSem(r.content);
	const names = roleNames(s);
	sem(Object.values(names).includes(r.document.name), "K receipt space target");
	const o = r.origin;
	if (o?.kind === "created") {
		closedSem(o, ["kind", "eventId", "creatorOperationId", "role"]);
		sem(
			uuid(o.eventId) &&
				uuid(o.creatorOperationId) &&
				roles.includes(o.role) &&
				r.document.name === names[o.role],
			"created receipt origin",
		);
	} else if (o?.kind === "v1-current") {
		closedSem(o, ["kind", "operationId", "role"]);
		sem(
			uuid(o.operationId) && roles.includes(o.role) && r.document.name === names[o.role],
			"compatibility receipt origin",
		);
	} else {
		closedSem(o, ["kind"]);
		sem(
			o.kind === "legacy-final"
				? r.document.name === names.F
				: o.kind === "read-only-orphan" && r.document.name !== names.F,
			"legacy/orphan origin",
		);
	}
}
const originCreatorSem = (r: Obj) =>
	r.origin.kind === "created"
		? r.origin.creatorOperationId
		: r.origin.kind === "v1-current"
			? r.origin.operationId
			: null;
function matchSem(k: Obj, r: Obj): Obj {
	const found = k.receipts.filter(
		(a: Obj) =>
			a.document.name === r.name &&
			a.document.uri === r.uri &&
			sameSem(a.content, r) &&
			originCreatorSem(a) === r.creatorOperationId,
	);
	sem(found.length === 1, "exact unique J/K receipt, content and creator");
	return found[0];
}
function projectionSem(k: Obj, raw: string, s: string | null): Obj {
	const j = independentJournal(raw, s),
		current = j.operationId === k.operation.id;
	if (current) sem(sameSem(j.candidate, k.operation.candidate), "projection candidate");
	const source = j.source === null ? null : matchSem(k, j.source);
	if (current) {
		sem(
			(source?.id ?? null) === (k.operation.source?.receiptId ?? null),
			"projection source receipt",
		);
		if (source)
			sem(
				k.operation.source.access ===
					(["legacy-final", "read-only-orphan"].includes(source.origin.kind)
						? source.origin.kind
						: "owned"),
				"source access",
			);
	}
	for (const role of roles) {
		const r = j.roles[role];
		if (r === null) continue;
		const a = matchSem(k, r);
		if (["created", "v1-current"].includes(a.origin.kind))
			sem(a.origin.role === role, "projection origin role");
		if (r.creatorOperationId === j.operationId)
			sem(
				role === "F"
					? ["promoting", "repairing", "established", "needs-recovery", "completed"].includes(
							j.phase,
						)
					: role !== "P" || j.phase !== "prepared",
				"active creation phase",
			);
		if (role === "T")
			sem(
				r.creatorOperationId === j.operationId &&
					sameSem(r, j.candidate) &&
					!["prepared", "protecting", "protected", "completed"].includes(j.phase),
				"active T lineage",
			);
		if (role === "P") {
			sem(j.source !== null, "P source");
			sem(
				r.creatorOperationId === j.operationId
					? sameSem(r, j.source)
					: !current || k.operation.carried.P === a.id,
				"P carry lineage",
			);
		}
		if (role === "F") {
			if (r.creatorOperationId === j.operationId)
				sem(
					sameSem(r, j.candidate) || (j.source !== null && sameSem(r, j.source)),
					"active F content",
				);
			else
				sem(
					j.source !== null &&
						eq(r, j.source) &&
						(!current || k.operation.carried.F === a.id) &&
						j.phase !== "completed",
					"F carry lineage",
				);
		}
	}
	return j;
}
export function independentAuthority(raw: string, s: string | null): Obj {
	const k = parseUnambiguousJSON(raw);
	closedSem(k, [
		...(s === null ? [] : ["spaceId"]),
		"version",
		"folder",
		"fingerprint",
		"revision",
		"operation",
		"receipts",
		"transition",
	]);
	envelopeSem(k, s);
	sem(Number.isSafeInteger(k.revision) && k.revision > 0, "K revision");
	closedSem(k.operation, ["id", "candidate", "source", "carried"]);
	sem(uuid(k.operation.id), "K operation");
	contentSem(k.operation.candidate);
	closedSem(k.operation.carried, roles);
	sem(k.operation.carried.T === null, "no carried T");
	sem(Array.isArray(k.receipts) && k.receipts.length <= 6, "bounded K receipts");
	const ids = new Set();
	for (const r of k.receipts) {
		authorityReceiptSem(r, s);
		sem(!ids.has(r.id), "duplicate K receipt");
		ids.add(r.id);
	}
	for (const role of roles)
		sem(
			k.operation.carried[role] === null || ids.has(k.operation.carried[role]),
			"carry receipt exists",
		);
	if (k.operation.source !== null) {
		closedSem(k.operation.source, ["receiptId", "access"]);
		sem(
			ids.has(k.operation.source.receiptId) &&
				["owned", "legacy-final", "read-only-orphan"].includes(k.operation.source.access),
			"K source",
		);
	}
	const t = k.transition;
	closedSem(t, [
		"eventId",
		"kind",
		"fromRevision",
		"fromOperationId",
		"toOperationId",
		"acceptedJ",
		"nextJ",
		"targetReceiptId",
		"survivorReceiptId",
	]);
	sem(
		uuid(t.eventId) &&
			[
				"initialize",
				"compatibility-admission",
				"handoff",
				"create",
				"checkpoint",
				"remove",
				"remove-clear",
				"repair",
				"complete",
			].includes(t.kind),
		"transition event/kind",
	);
	sem(
		Number.isSafeInteger(t.fromRevision) &&
			[k.revision, k.revision - 1].includes(t.fromRevision) &&
			t.toOperationId === k.operation.id &&
			(t.fromOperationId === null || uuid(t.fromOperationId)),
		"transition revision/operation",
	);
	sem(
		typeof t.nextJ === "string" && (t.acceptedJ === null || typeof t.acceptedJ === "string"),
		"raw projections",
	);
	const next = projectionSem(k, t.nextJ, s),
		accepted = t.acceptedJ === null ? null : projectionSem(k, t.acceptedJ, s),
		settled = t.fromRevision === k.revision;
	sem(next.operationId === k.operation.id, "next operation");
	if (settled)
		sem(
			["checkpoint", "remove"].includes(t.kind) &&
				t.acceptedJ === t.nextJ &&
				t.fromOperationId === k.operation.id,
			"settled transition",
		);
	else {
		if (k.revision === 1)
			sem(["initialize", "compatibility-admission"].includes(t.kind), "initial transition");
		if (t.kind === "handoff")
			sem(
				accepted !== null &&
					accepted.operationId === t.fromOperationId &&
					accepted.operationId !== next.operationId &&
					next.phase === "prepared" &&
					!next.bookkeeping &&
					next.roles.T === null &&
					eq(accepted.roles.F, next.source) &&
					eq(next.roles.F, next.source) &&
					eq(accepted.roles.P, next.roles.P),
				"handoff projections",
			);
		else
			sem(
				accepted === null
					? t.fromOperationId === null && ["initialize", "compatibility-admission"].includes(t.kind)
					: accepted.operationId === next.operationId && t.fromOperationId === next.operationId,
				"same operation projections",
			);
	}
	if (["remove", "remove-clear"].includes(t.kind)) {
		const target = k.receipts.find((r: Obj) => r.id === t.targetReceiptId),
			survivor = k.receipts.find((r: Obj) => r.id === t.survivorReceiptId);
		sem(
			target &&
				survivor &&
				target.id !== survivor.id &&
				target.document.uri !== survivor.document.uri &&
				accepted !== null,
			"independent removal receipts",
		);
		const targetRole = roles.find(
			(role) => accepted.roles[role] !== null && matchSem(k, accepted.roles[role]).id === target.id,
		);
		sem(
			targetRole &&
				Object.values(accepted.roles).some(
					(r: any) => r !== null && matchSem(k, r).id === survivor.id,
				),
			"removal target/survivor live projection",
		);
		const allowed: Record<string, string[]> = {
			F: ["promoting"],
			P: ["protecting", "prepared", "needs-recovery", "established"],
			T: ["staging", "staged", "established", "repairing", "needs-recovery"],
		};
		sem(allowed[targetRole!]?.includes(accepted.phase), "removal phase");
		sem(
			next.phase === accepted.phase &&
				eq(next.source, accepted.source) &&
				sameSem(next.candidate, accepted.candidate) &&
				next.bookkeeping === accepted.bookkeeping,
			"removal projection invariants",
		);
		sem(
			t.kind === "remove"
				? eq(next.roles, accepted.roles)
				: next.roles[targetRole!] === null &&
						roles.every(
							(role) => role === targetRole || eq(next.roles[role], accepted.roles[role]),
						),
			"remove/clear roles",
		);
	} else
		sem(t.targetReceiptId === null && t.survivorReceiptId === null, "non-removal receipt fields");
	if (!settled && accepted !== null && t.kind !== "handoff") {
		sem(
			eq(next.source, accepted.source) && sameSem(next.candidate, accepted.candidate),
			"transition source/candidate",
		);
		if (t.kind !== "complete")
			sem(next.bookkeeping === accepted.bookkeeping, "transition bookkeeping");
	}
	if (!settled && ["checkpoint", "repair", "complete"].includes(t.kind)) {
		sem(accepted !== null && eq(accepted.roles, next.roles), "checkpoint roles");
		if (t.kind === "complete")
			sem(
				accepted.phase === "established" && next.phase === "completed" && next.bookkeeping,
				"completion edge",
			);
		else {
			const edges: Record<string, string[]> = {
				prepared: [
					"prepared",
					"protecting",
					"staging",
					"established",
					"repairing",
					"needs-recovery",
				],
				protecting: ["protecting", "protected", "established", "repairing", "needs-recovery"],
				protected: ["protected", "staging", "established", "repairing", "needs-recovery"],
				staging: ["staging", "staged", "established", "repairing", "needs-recovery"],
				staged: ["staged", "promoting", "established", "repairing", "needs-recovery"],
				promoting: ["promoting", "established", "repairing", "needs-recovery"],
				repairing: ["repairing", "promoting", "established", "needs-recovery"],
				established: ["established", "needs-recovery"],
				completed: ["completed", "needs-recovery"],
				"needs-recovery": ["needs-recovery", "repairing", "established"],
			};
			sem(
				edges[accepted.phase]?.includes(next.phase) &&
					(t.kind === "repair" ? next.phase === "repairing" : next.phase !== "repairing") &&
					(next.phase !== "completed" || accepted.phase === "completed"),
				"checkpoint/repair edge",
			);
		}
	}
	if (!settled && t.kind === "initialize")
		sem(
			accepted === null &&
				next.phase === "prepared" &&
				!next.bookkeeping &&
				next.roles.P === null &&
				next.roles.T === null &&
				k.receipts.every((r: Obj) => ["legacy-final", "read-only-orphan"].includes(r.origin.kind)),
			"initial empty authority",
		);
	if (!settled && t.kind === "compatibility-admission")
		sem(
			t.acceptedJ === t.nextJ && k.receipts.every((r: Obj) => r.origin.kind !== "created"),
			"compatibility authority",
		);
	if (!settled && t.kind === "create") {
		sem(accepted !== null, "create accepted projection");
		const added = roles.filter((role) => !eq(accepted.roles[role], next.roles[role]));
		sem(added.length === 1, "one created role");
		const role = added[0]!,
			r = next.roles[role];
		sem(
			accepted.roles[role] === null && r !== null && next.phase === accepted.phase,
			"created role projection",
		);
		const a = matchSem(k, r);
		sem(
			a.origin.kind === "created" &&
				a.origin.eventId === t.eventId &&
				a.origin.creatorOperationId === next.operationId &&
				a.origin.role === role,
			"created event/creator",
		);
		sem(
			(role === "F"
				? ["promoting", "repairing"]
				: role === "P"
					? ["protecting"]
					: ["staging"]
			).includes(next.phase),
			"create phase",
		);
		sem(
			sameSem(
				r,
				role === "P"
					? next.source
					: role === "F" && next.phase === "repairing"
						? (next.source ?? next.candidate)
						: next.candidate,
			),
			"create content",
		);
	}

	if (
		!settled &&
		t.kind === "compatibility-admission" &&
		next.phase !== "completed" &&
		!next.bookkeeping
	) {
		const { F, P, T } = next.roles;
		if (P !== null)
			sem(
				next.phase !== "prepared" &&
					P.creatorOperationId === next.operationId &&
					next.source !== null &&
					sameSem(P, next.source),
				"old-current P provenance",
			);
		if (T !== null)
			sem(
				T.creatorOperationId === next.operationId &&
					sameSem(T, next.candidate) &&
					!["prepared", "protecting", "protected"].includes(next.phase),
				"old-current T provenance",
			);
		if (F !== null && F.creatorOperationId !== next.operationId)
			sem(
				next.source !== null &&
					eq(F, next.source) &&
					["prepared", "protecting", "protected", "staging", "staged"].includes(next.phase),
				"old-current carried F provenance",
			);
		if (
			next.source !== null &&
			next.source.name !== roleNames(s).F &&
			next.source.creatorOperationId !== null
		)
			sem(
				Object.values(next.roles).some((r) => eq(r, next.source)),
				"old-current source is live",
			);
	}
	return k;
}

function privateEnvelopeSem(v: Obj) {
	sem(
		v.version === 2 &&
			eq(v.folder, R1_REFERENCE) &&
			v.fingerprint === hash(R1_REFERENCE.uri) &&
			Number.isSafeInteger(v.revision) &&
			v.revision > 0,
		"private envelope",
	);
}
export function independentRetention(raw: string): Obj {
	const l = parseUnambiguousJSON(raw);
	closedSem(l, ["version", "folder", "fingerprint", "revision", "pair", "copy", "release"]);
	privateEnvelopeSem(l);
	if (l.pair === null) {
		sem(l.copy === null && l.release === null, "idle L exact null sentinels");
		return l;
	}
	const p = l.pair;
	closedSem(p, ["id", "operationId", "spaceId", "baseJ", "baseK", "members", "phase"]);
	sem(
		uuid(p.id) &&
			uuid(p.operationId) &&
			(p.spaceId === null || decimal(p.spaceId)) &&
			["collecting", "retained", "retired"].includes(p.phase),
		"pair identity/phase",
	);
	const k = independentAuthority(p.baseK, p.spaceId),
		j = projectionSem(k, p.baseJ, p.spaceId);
	sem(
		[k.transition.acceptedJ, k.transition.nextJ].includes(p.baseJ) &&
			j.operationId === p.operationId &&
			k.operation.id === p.operationId &&
			!j.bookkeeping,
		"pair base authority",
	);
	sem(Array.isArray(p.members) && p.members.length === 2, "pair exact members");
	const ids = new Set(k.receipts.map((r: Obj) => r.id)),
		uris = new Set(k.receipts.map((r: Obj) => r.document.uri));
	const archive = (a: Obj, m: Obj, c?: Obj) => {
		closedSem(a, ["id", "eventId", "creatorOperationId", "document", "content"]);
		documentSem(a.document);
		contentSem(a.content);
		sem(
			uuid(a.id) &&
				uuid(a.eventId) &&
				uuid(a.creatorOperationId) &&
				!ids.has(a.id) &&
				!uris.has(a.document.uri) &&
				/^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/.test(a.document.name) &&
				sameSem(a.content, m.content),
			"archive identity/content",
		);
		if (c)
			sem(
				a.creatorOperationId === c.id && a.document.name === c.requestedName,
				"copy creator/event target",
			);
		ids.add(a.id);
		uris.add(a.document.uri);
	};
	for (const m of p.members) {
		closedSem(m, ["receipt", "content", "archive"]);
		contentSem(m.content);
		sem(
			k.receipts.some((r: Obj) => eq(r, m.receipt)) && sameSem(m.content, m.receipt.content),
			"pair provenance",
		);
		if (m.archive !== null) archive(m.archive, m);
	}
	const [a, b] = p.members;
	sem(
		!sameSem(a.content, b.content) && a.receipt.document.uri !== b.receipt.document.uri,
		"distinct A/B",
	);
	sem(
		j.source !== null &&
			sameSem(a.content, j.source) &&
			[j.source, j.roles.F, j.roles.P].some(
				(r) => r !== null && matchSem(k, r).id === a.receipt.id,
			) &&
			a.receipt.origin.kind !== "read-only-orphan",
		"prior A provenance",
	);
	sem(
		[j.roles.F, j.roles.T].some(
			(r) =>
				r !== null &&
				r.creatorOperationId === j.operationId &&
				sameSem(r, j.candidate) &&
				matchSem(k, r).id === b.receipt.id,
		),
		"candidate B provenance",
	);
	if (l.copy !== null) {
		const c = l.copy;
		closedSem(c, ["id", "member", "requestedName", "phase", "archive"]);
		sem(
			p.phase === "collecting" &&
				uuid(c.id) &&
				["A", "B"].includes(c.member) &&
				/^forgetfuldrinker-backup\.kept\.[1-9][0-9]*\.json$/.test(c.requestedName) &&
				["intent", "created", "copied"].includes(c.phase),
			"copy plan",
		);
		const m = p.members[c.member === "A" ? 0 : 1];
		sem(m.archive === null && (c.member === "A" || a.archive !== null), "copy order");
		if (c.phase === "intent") sem(c.archive === null, "copy intent no receipt");
		else archive(c.archive, m, c);
	}
	if (p.phase !== "collecting")
		sem(
			p.members.every((m: Obj) => m.archive !== null) && l.copy === null,
			"retained pair complete",
		);
	if (l.release !== null) {
		const r = l.release;
		closedSem(r, [
			"eventId",
			"operationId",
			"targetReceiptId",
			"survivorReceiptId",
			"acceptedJ",
			"retainedJ",
			"pendingK",
			"armedK",
			"phase",
		]);
		sem(
			p.phase === "retained" &&
				r.phase === "releasing" &&
				[r.eventId, r.operationId, r.targetReceiptId, r.survivorReceiptId].every(uuid),
			"release identity/phase",
		);
		const space = parseUnambiguousJSON(r.pendingK).spaceId ?? null,
			pending = independentAuthority(r.pendingK, space),
			armed = independentAuthority(r.armedK, space),
			t = pending.transition;
		sem(
			t.kind === "remove" &&
				t.eventId === r.eventId &&
				pending.operation.id === r.operationId &&
				t.targetReceiptId === r.targetReceiptId &&
				t.survivorReceiptId === r.survivorReceiptId &&
				t.acceptedJ === r.acceptedJ &&
				t.nextJ === r.retainedJ &&
				t.fromRevision === pending.revision - 1,
			"release exact projections",
		);
		sem(
			eq(armed, {
				...pending,
				transition: {
					...t,
					kind: "remove",
					fromRevision: pending.revision,
					fromOperationId: pending.operation.id,
					acceptedJ: t.nextJ,
				},
			}),
			"release armed projection",
		);
	}
	return l;
}
function probeSem(p: Obj, s: string) {
	closedSem(p, [
		"id",
		"operationId",
		"spaceId",
		"baseJ",
		"baseK",
		"requestedName",
		"phase",
		"receipt",
	]);
	sem(
		uuid(p.id) &&
			uuid(p.operationId) &&
			p.spaceId === s &&
			p.requestedName === `forgetfuldrinker-backup.space.${s}.proof.txt` &&
			["intent", "created", "verified", "removing", "removed"].includes(p.phase),
		"probe identity/phase",
	);
	const k = independentAuthority(p.baseK, s),
		j = projectionSem(k, p.baseJ, s);
	sem(
		j.operationId === p.operationId &&
			j.phase === "prepared" &&
			j.source === null &&
			roles.every((r) => j.roles[r] === null) &&
			!j.bookkeeping &&
			k.transition.fromRevision === k.revision &&
			k.transition.nextJ === p.baseJ &&
			k.transition.acceptedJ === p.baseJ,
		"probe base projections",
	);
	if (p.phase === "intent") sem(p.receipt === null, "probe intent exact null");
	else {
		documentSem(p.receipt);
		sem(p.receipt.name === p.requestedName, "probe receipt name");
	}
}
export function independentSpace(raw: string): Obj {
	const s = parseUnambiguousJSON(raw);
	closedSem(s, ["version", "folder", "fingerprint", "revision", "active", "pending", "probe"]);
	privateEnvelopeSem(s);
	sem(s.active === null || decimal(s.active), "active space sentinel");
	if (s.pending === null) {
		sem(s.active !== null, "active space required");
		if (s.probe !== null) probeSem(s.probe, s.active);
		return s;
	}
	sem(s.probe === null, "pending excludes probe");
	const p = s.pending;
	closedSem(p, ["id", "reason", "selection", "old", "next", "baseline", "oldProbe"]);
	sem(
		uuid(p.id) &&
			["older-compatible-ambiguity", "valid-lost-create", "valid-interrupted-probe"].includes(
				p.reason,
			),
		"pending reason/id",
	);
	closedSem(p.selection, ["kind", "reference"]);
	sem(
		p.selection.kind === "selected-folder" && eq(p.selection.reference, R1_REFERENCE),
		"pending exact selected grant",
	);
	closedSem(p.old, ["spaceId", "j", "k"]);
	closedSem(p.next, ["spaceId", "j", "pendingK", "settledK"]);
	sem(
		p.old.spaceId === s.active && decimal(p.next.spaceId) && p.next.spaceId !== s.active,
		"pending namespace separation",
	);
	if (s.active === null) {
		sem(
			p.reason === "older-compatible-ambiguity" &&
				p.old.j === null &&
				p.old.k === null &&
				p.oldProbe === null,
			"baseline pending sentinels",
		);
		closedSem(p.baseline, ["j", "k"]);
		sem(p.baseline.k === null, "baseline K absent");
		independentJournal(p.baseline.j, null);
	} else {
		sem(
			p.baseline === null && p.reason !== "older-compatible-ambiguity",
			"active migration baseline",
		);
		const k = independentAuthority(p.old.k, s.active);
		sem([k.transition.acceptedJ, k.transition.nextJ].includes(p.old.j), "old active projection");
		if (p.oldProbe !== null) {
			probeSem(p.oldProbe, s.active);
			sem(p.oldProbe.baseJ === p.old.j && p.oldProbe.baseK === p.old.k, "old probe exact base");
		}
		if (p.reason === "valid-interrupted-probe")
			sem(
				p.oldProbe !== null && ["created", "verified"].includes(p.oldProbe.phase),
				"interrupted probe phase",
			);
		if (p.reason === "valid-lost-create") {
			if (p.oldProbe !== null) sem(p.oldProbe.phase === "intent", "lost probe intent");
			else {
				const j = projectionSem(k, p.old.j, s.active),
					role = ({ protecting: "P", staging: "T", promoting: "F", repairing: "F" } as Obj)[
						j.phase
					];
				sem(
					role &&
						!j.bookkeeping &&
						j.roles[role] === null &&
						k.transition.kind === "checkpoint" &&
						k.transition.fromRevision === k.revision,
					"lost create null-only probe predicate",
				);
			}
		}
	}
	const n = p.next,
		k = independentAuthority(n.pendingK, n.spaceId),
		settled = independentAuthority(n.settledK, n.spaceId),
		j = independentJournal(n.j, n.spaceId);
	sem(
		k.revision === 1 &&
			k.transition.kind === "initialize" &&
			k.transition.fromRevision === 0 &&
			k.transition.acceptedJ === null &&
			k.transition.nextJ === n.j &&
			j.phase === "prepared" &&
			j.source === null &&
			roles.every((r) => j.roles[r] === null) &&
			!j.bookkeeping,
		"new namespace initial projections",
	);
	sem(
		eq(settled, {
			...k,
			transition: {
				...k.transition,
				kind: "checkpoint",
				fromRevision: 1,
				fromOperationId: j.operationId,
				acceptedJ: n.j,
			},
		}),
		"new settled projection",
	);
	return s;
}

/** Event permission proof, separate from schema/capture truth. It audits the original raw v2 records. */
function snapshotSem(text: string) {
	const v = JSON.parse(text);
	closedSem(v, ["format", "version", "exportedAt", "entryCount", "entries", "meta"]);
	sem(
		Object.keys(v).join(",") === "format,version,exportedAt,entryCount,entries,meta",
		"original snapshot envelope order",
	);
	sem(
		v.format === "forgetfuldrinker-backup" &&
			v.version === 1 &&
			typeof v.exportedAt === "string" &&
			Number.isFinite(Date.parse(v.exportedAt)) &&
			Array.isArray(v.entries) &&
			v.entryCount === v.entries.length,
		"complete supported snapshot envelope",
	);
	sem(
		v.meta !== null &&
			typeof v.meta === "object" &&
			!Array.isArray(v.meta) &&
			Object.entries(v.meta).every(
				([key, value]) =>
					key === "milestone_backup_suggestion_dismissed" && typeof value === "string",
			),
		"snapshot record metadata",
	);
	const ids = new Set();
	for (const e of v.entries) {
		const nullable = ["distillery", "expression", "name_override", "origin", "notes", "price_paid"],
			sliders = ["slider_sweet_dry", "slider_light_full", "slider_smooth_punchy"];
		closedSem(e, [
			"id",
			"type",
			...nullable,
			"flavor_tags",
			...sliders,
			"verdict",
			"logged_at",
			"activity_at",
		]);
		sem(
			typeof e.id === "string" &&
				e.id.length > 0 &&
				!ids.has(e.id) &&
				nonblank(e.type) &&
				nullable.every((k) => e[k] === null || typeof e[k] === "string") &&
				Array.isArray(e.flavor_tags) &&
				e.flavor_tags.every((tag: unknown) => typeof tag === "string") &&
				sliders.every(
					(k) =>
						e[k] === null ||
						(typeof e[k] === "number" && Number.isFinite(e[k]) && e[k] >= 0 && e[k] <= 1),
				) &&
				["Disliked", "Fine", "Liked", "Loved"].includes(e.verdict) &&
				[e.logged_at, e.activity_at].every(
					(d) => typeof d === "string" && Number.isFinite(Date.parse(d)),
				),
			"complete snapshot entry",
		);
		ids.add(e.id);
	}
}

export function createIndependentSpaceAudit() {
	const acknowledgments = new Map<string, string>();
	const creations = new Map<string, Obj>();
	const createdReceipts = new Map<string, Obj>();
	const writes = new Map<string, Obj>();
	const removals = new Map<string, Obj>();
	const probeRemovals = new Map<string, Obj>();
	const inventories = new Map<string, Obj>();
	const reads = new Map<string, { text?: string; bytes?: Obj }>();
	const scope = (e: Obj, key: string) => `${e.bootId}/${key}`;
	const inventory = (e: Obj, d: Obj, complete?: Obj) => {
		const matches = e.snapshot.inventory.filter(
			(i: Obj) => i.document.uri === d.uri || i.document.name === d.name,
		);
		sem(
			matches.length === 1 && eq(matches[0].document, { name: d.name, uri: d.uri, kind: "file" }),
			"fresh exact target/survivor inventory",
		);
		const bytes = matches[0].bytes,
			actual = Buffer.from(bytes.base64, "base64");
		sem(
			actual.length === bytes.byteLength && hash(actual) === bytes.sha256,
			"independent inventory bytes",
		);
		if (complete)
			sem(
				sameSem(bytes, complete) && Buffer.from(actual.toString("utf8"), "utf8").equals(actual),
				"survivor complete raw UTF8/content",
			);
		return bytes;
	};
	const acknowledged = (e: Obj, key: string, raw: string) =>
		sem(acknowledgments.get(scope(e, key)) === raw, `missing actual exact ACK history for ${key}`);
	const readProof = (e: Obj, d: Obj, content: Obj) => {
		inventory(e, d, content);
		const r = reads.get(scope(e, d.uri));
		sem(
			r &&
				typeof r.text === "string" &&
				r.bytes &&
				hash(r.text) === content.sha256 &&
				Buffer.byteLength(r.text, "utf8") === content.byteLength &&
				Buffer.from(r.bytes.base64, "base64").equals(Buffer.from(r.text, "utf8")),
			"survivor independent text/raw read history",
		);
		if (!d.name.endsWith("proof.txt")) snapshotSem(r!.text!);
	};
	return (e: Obj) => {
		const mutates = ["createFile", "write", "delete"].includes(e.op);
		const rows = new Map<string, string>(e.snapshot.rows.map((r: Obj) => [r.key, r.raw]));
		const fingerprint = hash(R1_REFERENCE.uri),
			sk = `backup_replacement_space:${fingerprint}`;

		if (e.eventClass === "retention") {
			const lk = `backup_retention_handoff:${fingerprint}`;
			const raw =
				e.channel === "meta" ? (e.op === "set" ? e.input?.value : e.output?.value) : rows.get(lk);
			if (typeof raw === "string") {
				const l = independentRetention(raw);
				if (e.channel !== "meta" && mutates && e.phase === "enter") {
					sem(e.op !== "delete", "immutable archive deletion");
					acknowledged(e, lk, raw);
					sem(
						l.pair !== null &&
							l.pair.phase === "collecting" &&
							l.copy !== null &&
							l.copy.requestedName === e.name &&
							l.copy.phase === (e.op === "createFile" ? "intent" : "created"),
						"immutable archive/actual copy phase",
					);
					const m = l.pair.members[l.copy.member === "A" ? 0 : 1];
					for (const member of l.pair.members)
						readProof(e, member.receipt.document, member.content);
					if (e.op === "write") {
						sem(
							l.copy.archive.document.uri === e.uri &&
								hash(e.input.value) === m.content.sha256 &&
								Buffer.byteLength(e.input.value) === m.content.byteLength,
							"archive exact target/input",
						);
						sem(
							creations.has(e.uri) && !writes.has(e.uri),
							"archive create/fulfilled write history",
						);
					}
				}
				if (
					e.channel === "meta" &&
					l.pair !== null &&
					((e.op === "set" && e.phase === "enter") || (e.op === "get" && e.phase === "return"))
				) {
					const archives = l.pair.members
						.filter((m: Obj) => m.archive !== null)
						.map((m: Obj) => ({ archive: m.archive, content: m.content }));
					if (l.copy !== null && l.copy.phase === "copied")
						archives.push({
							archive: l.copy.archive,
							content: l.pair.members[l.copy.member === "A" ? 0 : 1].content,
						});
					for (const m of archives) {
						sem(
							creations.has(m.archive.document.uri) && writes.has(m.archive.document.uri),
							"copied/folded/retained requires actual fulfilled create/write history",
						);
						if (e.op === "set") readProof(e, m.archive.document, m.content);
						else inventory(e, m.archive.document, m.content); // Cold load precedes fresh SDK reproof.
					}
				}
			}
		}

		if (e.eventClass === "dispatch-meta" && e.channel === "meta") {
			const raw = e.op === "set" ? e.input?.value : e.output?.value;
			if (
				typeof raw === "string" &&
				((e.op === "set" && e.phase === "enter") || (e.op === "get" && e.phase === "return"))
			) {
				const s = independentSpace(raw),
					p = s.probe;
				if (p !== null && p.phase !== "intent") {
					const created = creations.get(p.receipt.uri);
					sem(
						created && created.name === p.requestedName && created.operationId === p.operationId,
						"probe checkpoint actual creator history",
					);
					if (["verified", "removing", "removed"].includes(p.phase)) {
						const write = writes.get(p.receipt.uri);
						sem(
							write && write.text === "forgetfuldrinker-backup round-trip proof probe",
							"probe checkpoint fulfilled-write history",
						);
						const absent = !e.snapshot.inventory.some(
							(i: Obj) => i.document.uri === p.receipt.uri || i.document.name === p.requestedName,
						);
						const removal = removals.get(p.receipt.uri),
							listing = inventories.get(e.bootId);
						const actualRemoved =
							removal &&
							removal.probeId === p.id &&
							eq({ ...removal.probe, phase: p.phase }, p) &&
							eq(removal.receipt, p.receipt) &&
							removal.ackRawS &&
							removal.effectSeq !== null &&
							listing &&
							listing.seq > removal.returnSeq &&
							!listing.documents.some(
								(d: Obj) => d.uri === p.receipt.uri || d.name === p.requestedName,
							) &&
							absent;
						if (p.phase === "removed")
							sem(
								actualRemoved,
								"probe removed checkpoint exact acknowledged remove event and fresh absence",
							);
						else if (p.phase === "removing" && absent)
							sem(
								actualRemoved && removal.ackRawS === raw,
								"probe removing post-delete projection requires SAME receipt/remove/ACK and fresh inventory",
							);
						else {
							const content = {
								byteLength: Buffer.byteLength(write.text),
								sha256: hash(write.text),
							};
							if (e.op === "set") readProof(e, p.receipt, content);
							else inventory(e, p.receipt, content);
						}
					}
				}
			}
		}
		if (["space-replacement", "space-proof"].includes(e.eventClass) && e.channel !== "meta") {
			const rawS = rows.get(sk);
			sem(typeof rawS === "string", "space provider event lacks S");
			const s = independentSpace(rawS);
			sem(
				s.pending === null &&
					s.active !== null &&
					e.name.startsWith(`forgetfuldrinker-backup.space.${s.active}.`),
				"retired/other namespace provider access",
			);
			const jk = `backup_replacement_space_journal:${fingerprint}`,
				kk = `backup_replacement_space_authority:${fingerprint}`;
			const rawJ = rows.get(jk),
				rawK = rows.get(kk);
			sem(typeof rawJ === "string" && typeof rawK === "string", "space raw J/K required");
			const k = independentAuthority(rawK, s.active),
				j = projectionSem(k, rawJ, s.active);
			sem(
				j.operationId === k.operation.id &&
					[k.transition.acceptedJ, k.transition.nextJ].includes(rawJ),
				"current exact J projection",
			);
			if (mutates && e.phase === "enter") {
				acknowledged(e, jk, rawJ);
				acknowledged(e, kk, rawK);
				sem(k.transition.fromRevision === k.revision, "pending authority cannot mutate");
				if (e.eventClass === "space-proof") {
					acknowledged(e, sk, rawS);
					const p = s.probe;
					sem(p !== null, "probe mutation plan");
					sem(
						p.baseJ === rawJ && p.baseK === rawK && p.requestedName === e.name,
						"probe exact baseline",
					);
					sem(
						p.phase ===
							({ createFile: "intent", write: "created", delete: "removing" } as Obj)[e.op],
						"probe mutation phase",
					);
					if (e.op === "createFile")
						sem(
							!e.snapshot.inventory.some((i: Obj) => i.document.name === e.name),
							"probe create target occupied",
						);
					else {
						sem(p.receipt.uri === e.uri && p.receipt.name === e.name, "probe actual target");
						inventory(e, p.receipt);
						const created = creations.get(e.uri);
						sem(created && created.name === e.name, "probe actual creation history");
						if (e.op === "write")
							sem(
								e.input.value === "forgetfuldrinker-backup round-trip proof probe",
								"probe write payload",
							);
						else {
							const w = writes.get(e.uri);
							sem(
								w && w.text === "forgetfuldrinker-backup round-trip proof probe",
								"probe fulfilled write history",
							);
							readProof(e, p.receipt, {
								sha256: hash(w.text),
								byteLength: Buffer.byteLength(w.text),
							});
							probeRemovals.set(e.callId, {
								probeId: p.id,
								probe: structuredClone(p),
								receipt: { ...p.receipt },
								ackRawS: rawS,
								callId: e.callId,
								bootId: e.bootId,
								enterSeq: e.seq,
								effectSeq: null,
							});
						}
					}
				} else {
					const names = roleNames(s.active),
						role = roles.find((r) => names[r] === e.name);
					sem(role, "working mutation physical role");
					const allowed: Record<string, string[]> = {
						F: ["promoting", "repairing"],
						P: ["protecting"],
						T: ["staging"],
					};
					if (e.op === "createFile") {
						sem(
							allowed[role!]?.includes(j.phase) && j.roles[role!] === null && !j.bookkeeping,
							"create original role/phase",
						);
						sem(
							!e.snapshot.inventory.some((i: Obj) => i.document.name === e.name),
							"create target already occupied",
						);
					} else {
						const receipt = j.roles[role!];
						sem(
							receipt !== null && receipt.uri === e.uri && receipt.name === e.name,
							"actual write/remove target equals live receipt",
						);
						const a = matchSem(k, receipt);
						if (a.origin.kind === "created")
							sem(eq(createdReceipts.get(a.id), a), "actual creation event/receipt origin history");
						inventory(e, a.document);
						if (e.op === "write") {
							sem(allowed[role!]?.includes(j.phase) && !j.bookkeeping, "write original phase");
							sem(
								a.origin.kind === "created" &&
									a.origin.role === role &&
									a.origin.creatorOperationId === j.operationId &&
									receipt.creatorOperationId === j.operationId,
								"write origin/creator permission",
							);
							const created = creations.get(e.uri);
							sem(
								created && created.name === e.name && created.operationId === j.operationId,
								"write actual create receipt history",
							);
							sem(
								hash(e.input.value) === receipt.sha256 &&
									Buffer.byteLength(e.input.value, "utf8") === receipt.byteLength,
								"write exact intended content",
							);
							snapshotSem(e.input.value);
							sem(!writes.has(e.uri), "working receipt cannot be rewritten after fulfilled write");
						} else {
							const rawTarget = inventory(e, a.document),
								observed = reads.get(scope(e, a.document.uri));
							sem(
								observed &&
									typeof observed.text === "string" &&
									observed.bytes &&
									hash(observed.text) === rawTarget.sha256 &&
									Buffer.byteLength(observed.text, "utf8") === rawTarget.byteLength &&
									Buffer.from(observed.bytes.base64, "base64").equals(
										Buffer.from(observed.text, "utf8"),
									),
								"delete target fresh independent text/raw UTF8 proof",
							);
							if (sameSem(rawTarget, a.content)) snapshotSem(observed.text);
							else {
								let complete = true;
								try {
									snapshotSem(observed.text);
								} catch {
									complete = false;
								}
								const fragmentPhases: Record<string, string[]> = {
									F: ["promoting", "repairing", "needs-recovery"],
									P: ["protecting", "needs-recovery"],
									T: ["staging", "needs-recovery"],
								};
								sem(
									!complete &&
										a.origin.kind === "created" &&
										a.origin.creatorOperationId === j.operationId &&
										fragmentPhases[role!]?.includes(j.phase),
									"delete target content must match receipt or exact current-operation fragment class",
								);
							}
							const t = k.transition;
							sem(t.kind === "remove" && t.targetReceiptId === a.id, "delete armed actual target");
							const survivor = k.receipts.find((r: Obj) => r.id === t.survivorReceiptId);
							sem(
								survivor && survivor.id !== a.id && survivor.document.uri !== e.uri,
								"delete independent survivor receipt",
							);
							sem(
								Object.values(j.roles).some(
									(r: any) => r !== null && matchSem(k, r).id === survivor.id,
								),
								"delete survivor in live projection",
							);
							sem(a.origin.kind !== "read-only-orphan", "read-only orphan has no remove authority");
							readProof(e, survivor.document, survivor.content);
							const rawL = rows.get(`backup_retention_handoff:${fingerprint}`);
							if (rawL) {
								const l = independentRetention(rawL);
								if (
									l.pair !== null &&
									l.pair.phase !== "retired" &&
									l.pair.members.some((m: Obj) => sameSem(m.content, a.content)) &&
									!sameSem(a.content, survivor.content)
								) {
									sem(
										l.pair.phase === "retained" &&
											l.release !== null &&
											l.release.eventId === t.eventId &&
											l.release.targetReceiptId === a.id &&
											l.release.survivorReceiptId === survivor.id,
										"retained pair exact release permission",
									);
									acknowledged(e, `backup_retention_handoff:${fingerprint}`, rawL);
									for (const m of l.pair.members) readProof(e, m.archive.document, m.content);
								}
							}
						}
					}
				}
			}
		}

		if (
			e.phase === "return" &&
			e.channel === "meta" &&
			e.op === "get" &&
			e.key === `backup_replacement_space_authority:${fingerprint}` &&
			typeof e.output?.value === "string"
		) {
			const raw = e.output.value,
				value = parseUnambiguousJSON(raw);
			const k = independentAuthority(raw, value.spaceId),
				t = k.transition;
			if (t.kind === "create" && t.fromRevision === k.revision - 1) {
				const receipts = k.receipts.filter(
					(r: Obj) => r.origin.kind === "created" && r.origin.eventId === t.eventId,
				);
				sem(receipts.length === 1, "one acknowledged actual creator receipt");
				const receipt = receipts[0],
					actual = creations.get(receipt.document.uri);
				sem(
					actual &&
						actual.name === receipt.document.name &&
						actual.operationId === receipt.origin.creatorOperationId,
					"create event precedes exact receipt ACK",
				);
				if (createdReceipts.has(receipt.id))
					sem(eq(createdReceipts.get(receipt.id), receipt), "immutable creator receipt history");
				createdReceipts.set(receipt.id, receipt);
			}
		}
		if (
			e.phase === "return" &&
			e.channel === "sdk" &&
			e.op === "list" &&
			e.output?.kind === "inventory" &&
			eq(
				e.output.value,
				e.snapshot.inventory.map((i: Obj) => i.document),
			)
		)
			inventories.set(e.bootId, { documents: e.output.value, seq: e.seq });
		if (
			e.channel === "sdk" &&
			e.op === "delete" &&
			e.phase === "effect" &&
			probeRemovals.has(e.callId)
		) {
			const removal = probeRemovals.get(e.callId)!;
			sem(
				removal.receipt.uri === e.uri && removal.receipt.name === e.name,
				"probe remove effect actual call receipt",
			);
			removal.effectSeq = e.seq;
		}
		if (e.phase === "return") {
			if (e.channel === "meta" && e.op === "get" && typeof e.output?.value === "string")
				acknowledgments.set(scope(e, e.key), e.output.value);
			if (e.channel === "sdk" && ["text", "bytes"].includes(e.op)) {
				const prior = reads.get(scope(e, e.uri)) ?? {};
				reads.set(scope(e, e.uri), {
					...prior,
					[e.op === "text" ? "text" : "bytes"]: e.output.value,
				});
			}
			if (e.op === "createFile" && e.output?.value?.uri) {
				const d = e.output.value;
				sem(
					d.name === e.name && d.kind === "file" && !creations.has(d.uri),
					"actual new returned create identity",
				);
				const rawJ = rows.get(`backup_replacement_space_journal:${fingerprint}`);
				creations.set(d.uri, {
					...d,
					operationId: rawJ ? parseUnambiguousJSON(rawJ).operationId : null,
				});
			}
			if (e.op === "write") writes.set(e.uri, { text: e.input.value, boot: e.bootId, seq: e.seq });
			if (e.channel === "sdk" && e.op === "delete" && probeRemovals.has(e.callId)) {
				const removal = probeRemovals.get(e.callId)!;
				sem(
					removal.receipt.uri === e.uri &&
						removal.receipt.name === e.name &&
						removal.effectSeq !== null,
					"probe remove RETURN binds actual effect and receipt",
				);
				removals.set(e.uri, { ...removal, returnSeq: e.seq });
			}
		}
	};
}
