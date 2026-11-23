import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jest } from "@jest/globals";
import { R1_REFERENCE } from "./r1-atdd-fixtures.ts";
import { makeR1MatrixSaf } from "./r1-matrix-native.test-helper.ts";
import {
	createObservationCapture,
	extrasInitial,
	hash,
} from "./r1-run11-observation.test-helper.ts";
import { loadR1Production } from "./r1-saf-native.test-helper.ts";

/** HOST finite-provider transport only. This mock emits no native cursor or close receipt. */
export function enumerationFixture() {
	const saf = makeR1MatrixSaf([]);
	const list = saf.NativeDirectory.prototype.list;
	const nativeCalls: string[] = [];
	let insideTransport = false;
	let failure: Error | null = null;
	let substitute: unknown;
	saf.NativeDirectory.prototype.list = function () {
		assert.equal(insideTransport, true, "EG: production used lossy Directory.list fallback");
		return list.call(this);
	};
	const native = jest.fn(async (grant: string) => {
		nativeCalls.push(grant);
		if (failure) throw failure;
		if (substitute !== undefined) return structuredClone(substitute);
		insideTransport = true;
		try {
			const handles = new saf.NativeDirectory(grant).list();
			return {
				grant,
				children: handles.map((handle) => ({
					documentId: decodeURIComponent(handle.uri.split("/document/")[1]!),
					name: saf.documents.get(handle.uri)!.name,
					mimeType: saf.documents.get(handle.uri)!.mime,
					kind: handle instanceof saf.NativeDirectory ? "directory" : "file",
					uri: handle.uri,
				})),
			};
		} finally {
			insideTransport = false;
		}
	});
	const strictTransportFactory = () => ({
		requireNativeModule: (name: string) => {
			assert.equal(name, "Project015BackupTree");
			return { listChildrenStrict: native };
		},
	});
	const production = loadR1Production(saf, strictTransportFactory);
	const bridge =
		require("../../../modules/project015-backup-tree/index.ts") as typeof import("../../../modules/project015-backup-tree/index.ts");
	const port = production.platform.createFolderFilePort(R1_REFERENCE);
	return {
		saf,
		production,
		port,
		nativeCalls,
		native,
		bridge,
		fail(error: Error) {
			failure = error;
		},
		result(value: unknown) {
			substitute = value;
		},
		destroy() {
			insideTransport = false;
			failure = null;
			substitute = undefined;
			saf.destroy();
			native.mockClear();
			nativeCalls.length = 0;
			jest.dontMock("expo");
			jest.dontMock("expo-file-system");
			jest.dontMock("expo-file-system/legacy");
			jest.dontMock("react-native");
			jest.resetModules();
			jest.restoreAllMocks();
			assert.equal(saf.snapshot().length, 0, "CLEANUP: finite provider not destroyed");
		},
	};
}

/** Audit-only extras producer: executes real fake Bundle methods; never enumerates or returns inventory. */
export function extrasObservationFixture(
	point: "before" | "after",
	faultKey: string,
	method: "containsKey" | "get",
	retrieval?: "throw" | "null",
) {
	const path = "apps/mobile/src/services/backup/r1-run11-enumeration.test-helper.ts";
	const capture = createObservationCapture(
		{
			path,
			sourceSha256: hash(readFileSync(resolve(__dirname, "r1-run11-enumeration.test-helper.ts"))),
			site: "audit-only-fake-Bundle",
		},
		() => ({ rows: [], inventory: [], basis: "independent-fixture-backing-state" }),
	);
	const data = extrasInitial(point) as Record<string, any>;
	const aggregateId = `extras-${point}`;
	const error = new Error(`actual-${method}-${faultKey}`);
	let calls = 0;
	const bundle = {
		containsKey(key: string) {
			calls++;
			if (key === faultKey && method === "containsKey") throw error;
			return key === "loading" || key === faultKey;
		},
		get(key: string) {
			calls++;
			if (key === faultKey && method === "get") throw error;
			return key === "loading" ? false : "actual-error";
		},
	};
	const event = (
		op: string,
		phase: string,
		datum: Record<string, any>,
		callId: string,
		parentCallId: string,
		thrown?: Error,
	) =>
		capture.emit({
			op,
			phase,
			callId,
			nativeEnumeration: { parentCallId, cursorId: "fake-cursor-1", rowIndex: null, datum },
			output: phase === "return" ? { kind: "void" } : null,
			error: thrown ? { name: thrown.name, message: thrown.message } : null,
		});
	event("cursor-extras", "enter", structuredClone(data), aggregateId, "strict-list-1");
	try {
		const getExtras = () => {
			calls++;
			if (retrieval === "throw") throw error;
			return retrieval === "null" ? null : bundle;
		};
		const actualBundle = getExtras();
		data.bundleAvailable = actualBundle !== null;
		if (actualBundle === null) throw new Error("actual-null-Bundle");
		for (const key of ["loading", "error", "info"]) {
			const containsId = `contains-${point}-${key}`;
			const primitive = {
				kind: "cursor-extra-field",
				key,
				method: "containsKey",
				present: null as boolean | null,
				rawType: "unavailable",
				value: null as unknown,
			};
			event("cursor-extra-field", "enter", { ...primitive }, containsId, aggregateId);
			let present: boolean;
			try {
				present = actualBundle.containsKey(key);
			} catch (failure) {
				event(
					"cursor-extra-field",
					"throw",
					{ ...primitive },
					containsId,
					aggregateId,
					failure as Error,
				);
				throw failure;
			}
			data[key] = present
				? { present: true, rawType: "unavailable", value: null }
				: { present: false, rawType: "absent", value: null };
			event(
				"cursor-extra-field",
				"return",
				{ ...primitive, ...data[key] },
				containsId,
				aggregateId,
			);
			if (!present) continue;
			const getId = `get-${point}-${key}`;
			const getDatum = { ...primitive, method: "get", present: true };
			event("cursor-extra-field", "enter", { ...getDatum }, getId, aggregateId);
			let actual: unknown;
			try {
				actual = actualBundle.get(key);
			} catch (failure) {
				event("cursor-extra-field", "throw", { ...getDatum }, getId, aggregateId, failure as Error);
				throw failure;
			}
			data[key] = { present: true, rawType: typeof actual, value: actual };
			event("cursor-extra-field", "return", { ...getDatum, ...data[key] }, getId, aggregateId);
		}
		event("cursor-extras", "return", structuredClone(data), aggregateId, "strict-list-1");
	} catch (failure) {
		event(
			"cursor-extras",
			"throw",
			structuredClone(data),
			aggregateId,
			"strict-list-1",
			failure as Error,
		);
	}
	return { capture, calls, error, actualPartial: structuredClone(data) };
}
