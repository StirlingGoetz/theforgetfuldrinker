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
		target.startsWith("/tmp/015-r1-run11-atdd01/"),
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
