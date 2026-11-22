import assert from "node:assert/strict";
import { describe, test } from "@jest/globals";
import { listAndroidChildrenStrict } from "./android-strict-tree.ts";
import { R1_F, R1_REFERENCE, r1Bytes } from "./r1-atdd-fixtures.ts";
import {
	enumerationFixture,
	extrasObservationFixture,
} from "./r1-run11-enumeration.test-helper.ts";
import {
	auditExtras,
	matchesSchema,
	observationSchema,
} from "./r1-run11-observation.test-helper.ts";

describe("R1 run11 strict native bridge and actual platform port", () => {
	test("EG-TS01 bridge forwards the exact original grant to the one registered native module", async () => {
		const f = enumerationFixture();
		try {
			assert.deepEqual(await f.bridge.listChildrenStrict(R1_REFERENCE.uri), {
				grant: R1_REFERENCE.uri,
				children: [],
			});
			assert.deepEqual(f.nativeCalls, [R1_REFERENCE.uri]);
		} finally {
			f.destroy();
		}
	});
	test("EG-TS02 Android adapter obtains and validates a fresh real native result", async () => {
		const f = enumerationFixture();
		try {
			assert.deepEqual(await listAndroidChildrenStrict(R1_REFERENCE.uri), {
				grant: R1_REFERENCE.uri,
				children: [],
			});
			assert.deepEqual(f.nativeCalls, [R1_REFERENCE.uri]);
		} finally {
			f.destroy();
		}
	});
	test("EG-TS03 production list uses strict module, with zero SDK fallback", async () => {
		const f = enumerationFixture();
		try {
			assert.deepEqual(await f.port.snapshotDocuments!.list(), []);
			assert.deepEqual(f.nativeCalls, [R1_REFERENCE.uri]);
		} finally {
			f.destroy();
		}
	});
	test("EG-TS04 exact native handle and independent text/raw bytes survive secondary reproof", async () => {
		const f = enumerationFixture();
		try {
			const doc = f.saf.seed({
				name: R1_F,
				bytes: r1Bytes("A"),
				uri: `${R1_REFERENCE.uri}/document/OPAQUE%2Fid`,
			});
			const inventory = await f.port.snapshotDocuments!.list();
			assert.equal(inventory[0]!.uri, doc.uri);
			assert.equal(await f.port.read(R1_F), r1Bytes("A"));
			assert.ok(f.nativeCalls.length >= 3, "text and bytes each require fresh strict lookup");
			assert.ok(f.nativeCalls.every((grant) => grant === R1_REFERENCE.uri));
		} finally {
			f.destroy();
		}
	});
	for (const bad of [
		null,
		{},
		{ grant: "other", children: [] },
		{ grant: R1_REFERENCE.uri, children: null },
		{ grant: R1_REFERENCE.uri, children: [{ name: R1_F }] },
	]) {
		test(`EG-TS05 malformed result refuses, no empty default: ${JSON.stringify(bad)}`, async () => {
			const f = enumerationFixture();
			try {
				f.result(bad);
				await assert.rejects(listAndroidChildrenStrict(R1_REFERENCE.uri));
				assert.equal(
					f.nativeCalls.length,
					1,
					"rejection must follow actual native result validation",
				);
				assert.equal(
					f.saf.events.filter((e) => ["create", "write", "delete"].includes(e.op)).length,
					0,
				);
			} finally {
				f.destroy();
			}
		});
	}
	test("EG-TS06 second native failure cannot reuse an earlier successful empty result", async () => {
		const f = enumerationFixture();
		try {
			assert.deepEqual(await f.port.snapshotDocuments!.list(), []);
			f.fail(new Error("actual-strict-query-uncertain"));
			await assert.rejects(f.port.snapshotDocuments!.list(), /actual-strict-query-uncertain/);
			assert.equal(f.nativeCalls.length, 2);
		} finally {
			f.destroy();
		}
	});
});

describe("R1 run11 A01 audit controls (host audit evidence only)", () => {
	for (const point of ["before", "after"] as const)
		for (const retrieval of ["throw", "null"] as const) {
			test(`A01-P01/P02 ${point}/getExtras-${retrieval}: no fabricated absence`, () => {
				const f = extrasObservationFixture(point, "loading", "containsKey", retrieval);
				try {
					assert.equal(f.calls, 1);
					const result = auditExtras(f.capture.ledger(), f.capture.captured());
					assert.equal(result.audited, 2);
					assert.equal(f.actualPartial.bundleAvailable, retrieval === "throw" ? null : false);
					for (const key of ["loading", "error", "info"])
						assert.deepEqual(f.actualPartial[key], {
							present: null,
							rawType: "unavailable",
							value: null,
						});
				} finally {
					f.capture.destroy();
				}
			});
		}
	for (const point of ["before", "after"] as const)
		for (const key of ["loading", "error", "info"] as const)
			for (const method of ["containsKey", "get"] as const) {
				test(`A01-P03/P04 ${point}/${key}/${method}: truthful partial aggregate and primitive bijection`, () => {
					const f = extrasObservationFixture(point, key, method);
					try {
						assert.ok(f.calls > 0);
						const result = auditExtras(f.capture.ledger(), f.capture.captured());
						assert.ok(result.producer > 0);
						assert.equal(result.producer, result.audited);
						const partial = f.capture.captured().at(-1)!.nativeEnumeration.datum;
						assert.deepEqual(partial, f.actualPartial);
						assert.equal(partial[key].present, method === "get" ? true : null);
						assert.equal(partial[key].rawType, "unavailable");
						if (key !== "info") assert.equal(partial.info.present, null);
					} finally {
						f.capture.destroy();
					}
				});
			}
	for (const plant of [
		"drop",
		"duplicate",
		"reorder",
		"source",
		"unknown",
		"false-absence",
		"false-null",
		"false-other",
		"erase-earlier",
		"bundle-false",
		"omit-aggregate",
		"omit-primitives",
		"forged-close",
	]) {
		test(`A01/allEvent ${plant} fails the named strict audit against immutable producer`, () => {
			const f = extrasObservationFixture("before", "error", "get");
			try {
				const captured = structuredClone(f.capture.captured()) as Array<Record<string, any>>;
				const last = captured.at(-1)!;
				const mutations: Record<string, () => void> = {
					drop: () => {
						captured.splice(2, 1);
					},
					duplicate: () => {
						captured.push(structuredClone(last));
					},
					reorder: () => {
						[captured[1], captured[2]] = [captured[2]!, captured[1]!];
					},
					source: () => {
						last.origin.sourceSha256 = "0".repeat(64);
					},
					unknown: () => {
						last.op = "invented-event";
					},
					"false-absence": () => {
						last.nativeEnumeration.datum.info = { present: false, rawType: "absent", value: null };
					},
					"false-null": () => {
						last.nativeEnumeration.datum.info = { present: true, rawType: "null", value: null };
					},
					"false-other": () => {
						last.nativeEnumeration.datum.info = { present: true, rawType: "other", value: null };
					},
					"erase-earlier": () => {
						last.nativeEnumeration.datum.loading = {
							present: null,
							rawType: "unavailable",
							value: null,
						};
					},
					"bundle-false": () => {
						last.nativeEnumeration.datum.bundleAvailable = false;
					},
					"omit-aggregate": () => {
						captured.splice(captured.length - 1, 1);
						captured.splice(0, 1);
					},
					"omit-primitives": () => {
						captured.splice(1, captured.length - 2);
					},
					"forged-close": () => {
						captured.push({ ...structuredClone(last), op: "cursor-close", phase: "return" });
					},
				};
				mutations[plant]!();
				assert.throws(
					() => auditExtras(f.capture.ledger(), captured),
					/BIJECTION|ORDER|TRUTH|SCHEMA|PAIR|DISPATCH|EXTRAS/,
				);
				assert.ok(f.capture.ledger().length > 0);
			} finally {
				f.capture.destroy();
			}
		});
	}
	test("A01 all THREE admitted aggregate constraints preserve partial actual knowledge", () => {
		const f = extrasObservationFixture("before", "error", "containsKey");
		try {
			const partial = f.actualPartial;
			const constraints = [
				observationSchema.properties.nativeEnumeration.anyOf[0].properties.datum.oneOf[4],
				observationSchema.allOf[3].then.properties.nativeEnumeration.properties.datum.oneOf[4],
				observationSchema.allOf[8].then.properties.nativeEnumeration.properties.datum,
			];
			for (const constraint of constraints) {
				assert.equal(matchesSchema(constraint, partial), true);
				assert.equal(
					matchesSchema(constraint, {
						...partial,
						info: { present: false, rawType: "unavailable", value: null },
					}),
					false,
				);
			}
		} finally {
			f.capture.destroy();
		}
	});
});
