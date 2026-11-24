import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type { Accepted16Binding } from "./r1-accepted16-bindings.test-helper.ts";
import type { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import type { R1Document } from "./r1-saf-native.test-helper.ts";

export const digest16 = (text: string) => createHash("sha256").update(text).digest("hex");
export function assertBound16Cut(
	binding: Accepted16Binding,
	documents: R1Document[],
	metadata: Map<string, string>,
) {
	assert.deepEqual(
		documents.map((d) => ({
			uri: d.uri,
			name: d.name,
			kind: d.kind,
			byteLength: Buffer.byteLength(d.bytes),
			sha256: digest16(d.bytes),
		})),
		binding.documents.map(({ uri, name, kind, byteLength, sha256 }) => ({
			uri,
			name,
			kind,
			byteLength,
			sha256,
		})),
	);
	const identifiers = new Map<string, number>();
	const rows = JSON.stringify(
		[...metadata].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
	).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (value) => {
		if (!identifiers.has(value)) identifiers.set(value, identifiers.size);
		return `<fresh-uuid:${identifiers.get(value)}>`;
	});
	assert.equal(
		digest16(rows),
		binding.rawMetadataNormalizedSha256,
		"complete original raw rows differ only in freshly executed UUIDs",
	);
}

export function takeBound16Custody(
	binding: Accepted16Binding,
	selected: Map<string, R1Document>,
	metadata: Map<string, string>,
) {
	const exactUri = binding.unknown.uri;
	const object = selected.get(exactUri);
	assert.ok(object, "ACTOR_BOUND_OBJECT_REQUIRED");
	assert.equal(object.uri, exactUri);
	assert.equal(object.name, binding.unknown.name);
	assert.equal(object.mime, binding.unknown.mime);
	assert.equal(object.kind, binding.unknown.kind);
	assert.equal(digest16(object.bytes), binding.unknown.sha256);
	assert.equal(Buffer.byteLength(object.bytes), binding.unknown.byteLength);
	assert.equal(object.rawBytes?.length ?? 0, binding.unknown.byteLength);
	const original = structuredClone(object);
	const others = [...selected].filter(([uri]) => uri !== exactUri);
	const copies = structuredClone(others);
	const rows = [...metadata];
	const custody = new Map([[exactUri, object]]);
	assert.equal(selected.delete(exactUri), true);
	const prove = () => {
		assert.equal(selected.has(exactUri), false);
		assert.equal(custody.get(exactUri), object);
		assert.deepEqual(object, original, "ACTOR_BOUND_CUSTODY_CHANGED");
	};
	try {
		prove();
		assert.deepEqual([...selected], copies);
		for (const [uri, copy] of others) assert.equal(selected.get(uri), copy);
		assert.deepEqual([...metadata], rows);
	} catch (error) {
		selected.set(exactUri, object);
		custody.clear();
		throw error;
	}
	return {
		original,
		knownCopies: copies.map(([, d]) => d),
		prove,
		restore() {
			prove();
			selected.set(exactUri, object);
			custody.clear();
			assert.equal(selected.get(exactUri), object, "CLEANUP_BOUND_CUSTODY_RESTORE_FAILED");
			assert.deepEqual(object, original);
		},
		destroyAfterFixture() {
			assert.equal(selected.size, 0, "CLEANUP_BOUND_FIXTURE_NOT_DESTROYED");
			custody.clear();
			assert.equal(custody.size, 0, "CLEANUP_BOUND_CUSTODY_NOT_DESTROYED");
		},
	};
}

export function captureBound16Sdk(saf: ReturnType<typeof makeR1MatrixSaf>, ordinal: () => number) {
	const calls: Array<{
		id: number;
		api: string;
		phase: string;
		ordinal: number;
		args?: unknown[];
		value?: unknown;
		error?: string;
	}> = [];
	let sequence = 0,
		pending = 0;
	const restores: Array<() => void> = [];
	for (const [prototype, methods] of [
		[saf.NativeDirectory.prototype, ["list", "createFile"]],
		[saf.NativeFile.prototype, ["text", "bytes", "write", "delete"]],
	] as const) {
		for (const name of methods) {
			const descriptor = Object.getOwnPropertyDescriptor(prototype, name)!;
			const original = descriptor.value;
			Object.defineProperty(prototype, name, {
				...descriptor,
				value: function (this: { uri: string }, ...args: unknown[]) {
					const id = ++sequence;
					pending++;
					const api = `${name}:${this.uri}`;
					calls.push({ id, api, phase: "CALL", ordinal: ordinal(), args: structuredClone(args) });
					const returned = (value: unknown) => {
						const safe =
							value instanceof Uint8Array
								? [...value]
								: value && typeof value === "object"
									? Array.isArray(value)
										? value.map((v) => ({ uri: v.uri, name: v.name }))
										: { uri: Reflect.get(value, "uri"), name: Reflect.get(value, "name") }
									: value;
						calls.push({ id, api, phase: "RETURN", ordinal: ordinal(), value: safe });
						pending--;
						return value;
					};
					const thrown = (error: unknown): never => {
						calls.push({ id, api, phase: "THROW", ordinal: ordinal(), error: String(error) });
						pending--;
						throw error;
					};
					try {
						const value = Reflect.apply(original, this, args);
						return value instanceof Promise ? value.then(returned, thrown) : returned(value);
					} catch (error) {
						return thrown(error);
					}
				},
			});
			restores.push(() => Object.defineProperty(prototype, name, descriptor));
		}
	}
	return {
		calls,
		pending: () => pending,
		restore() {
			assert.equal(pending, 0, "CLEANUP_BOUND_SDK_CALL_PENDING");
			for (const restore of restores) restore();
		},
	};
}
