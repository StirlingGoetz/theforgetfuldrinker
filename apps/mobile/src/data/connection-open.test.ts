import assert from "node:assert/strict";
import { describe, test } from "node:test";

// ATDD Story 2.3 — AC2 A2-connection arm (test-design-story-2-3.md Coverage Plan +
// R-006: one long-lived connection — memoized open (two open() => one underlying
// open); statement-order capture asserts PRAGMA key FIRST; query helpers never call
// open directly — structural half lives in static-corpus.test.ts §A arm).
// L1 recording-double suite: zero external imports; RED at baseline ae77ae4 —
// ./connection.ts absent.
//
// Pinned contract point (composition root, the file permitted to touch
// expo-sqlite/expo-secure-store/expo-crypto per §A):
//   - createConnectionStore({ open, keyHex }) where open() returns a driver
//     exposing execAsync(sql) => Promise<void>; returns an object with
//     connection() => Promise<driver> memoized for app lifetime.
//     PRAGMA key executes through execAsync IMMEDIATELY after open, before any
//     other statement (story §Store design contract).

// ── Story 2.6 (S family — design §F + D-26-5 consuming host). S1 TYPE-LEVEL WITNESS first: the
// harness recording doubles must satisfy 2.3's EXACT seam surface or compilation breaks LOUDLY in
// THIS consuming suite (design concern #3 inversion: test-utils cannot import mobile — down-only
// arrows — so the CONSUMING SUITE is the compatibility witness; a shape divergence = NAMED compile
// red, never a silent double). Baseline: @forgetfuldrinker/test-utils undeclared in mobile ⇒ tsc
// names TS2307 here (the NAMED interleave red); post-step-5 the conditional-type witnesses go live.
// RE-ANCHOR POINT: 'StoreRecordingDoubles' is the PINNED PROPOSED export name (DEV-final; a rename
// = same-pass re-anchor of this line + recorded deviation). The three const assignments below are
// the witnesses — a divergence fails typecheck at the exact line. Type imports placed ABOVE the
// value import per Biome organizeImports ordering (packages before relatives); pre-existing lines
// otherwise byte-identical.
import type { StoreRecordingDoubles } from "@forgetfuldrinker/test-utils"; // erased at runtime (node lane unaffected); tsc resolves it
import type { KeyedDriver, StoreRuntime } from "./connection.ts";

import { createConnectionStore } from "./connection.ts";

type S1_KeyedWitness = StoreRecordingDoubles["keyedDriver"] extends KeyedDriver ? true : never;
const S1_KEYED_DRIVER: S1_KeyedWitness = true; // divergence ⇒ NAMED compile red at this line
type S1_MetaWitness = StoreRecordingDoubles["metaStore"] extends StoreRuntime["meta"]
	? true
	: never;
const S1_META_STORE: S1_MetaWitness = true; // divergence ⇒ NAMED compile red at this line
type S1_WriteQueueWitness = StoreRecordingDoubles["writeQueue"] extends StoreRuntime["writeQueue"]
	? true
	: never;
const S1_WRITE_QUEUE: S1_WriteQueueWitness = true; // divergence ⇒ NAMED compile red at this line

void S1_KEYED_DRIVER;
void S1_META_STORE;
void S1_WRITE_QUEUE;

function seedHex(startByte: number) {
	return Buffer.from(Array.from({ length: 32 }, (_, i) => (startByte + i) % 256)).toString("hex");
}

function recordingDriver(log: string[]) {
	return {
		execAsync: async (sql: string) => {
			log.push(sql);
		},
		runAsync: async (sql: string) => {
			log.push(sql);
			return undefined;
		},
	};
}

// F050 (M4): the file's arms grouped under one module subject
// (suite-level failure label; interleaved harness defs ride inside the
// describe scope; assertions byte-preserved, nothing moved).
describe("connection: memoized open + statement-order recording double (A2/S2/S3)", () => {
	test("A2-connection: the open seam is memoized — two connection() calls open the driver exactly once", async () => {
		const log: string[] = [];
		let opens = 0;
		const driver = recordingDriver(log);
		const store = createConnectionStore({
			keyHex: seedHex(0),
			open: async () => {
				opens += 1;
				return driver;
			},
		});
		const first = await store.connection();
		const second = await store.connection();
		assert.equal(opens, 1, "one long-lived connection: underlying open runs exactly once (AD-14)");
		assert.equal(
			first,
			second,
			"both callers receive the SAME long-lived handle (no per-query open/close)",
		);
		console.log(`[A2-connection] underlying opens: ${opens}`);
	});

	test("A2-connection: PRAGMA key is the first statement executed after open (position 0)", async () => {
		const log: string[] = [];
		const driver = recordingDriver(log);
		const store = createConnectionStore({ keyHex: seedHex(0), open: async () => driver });
		await store.connection();
		assert.ok(log.length > 0, "statement log non-empty (open ran)");
		assert.match(
			log[0] as string,
			/^PRAGMA\s+key\b/i,
			`statement-order capture: PRAGMA key must be FIRST, got log[0]=${JSON.stringify(log[0])} (story §Store design contract: 'PRAGMA key executes immediately after open, before any other statement')`,
		);
		const pragmaSites = log.filter((sql) => /PRAGMA\s+key/i.test(sql)).length;
		assert.equal(
			pragmaSites,
			1,
			`PRAGMA key emitted exactly once per open (sites: ${pragmaSites})`,
		);
		console.log(`[A2-connection] statements captured: ${log.length}`);
	});

	// ────────────────────────────────────────────────────────────────────────────────────────────────
	// Story 2.6 S-family RUNTIME arms (design §F; D-26-5 consuming host — this named baseline suite is
	// the witness). The two A2 tests above stay byte-identical and still green = extension-not-replacement.
	// RED at baseline (NAMED): @forgetfuldrinker/test-utils undeclared in mobile (D-26-4 promotion lands
	// step 5) — each arm fails loudly naming the stage; never a vacuous skip.
	// RE-ANCHOR POINTS: the proposed double accessor shapes below (log / calls / enqueued) are pinned
	// proposals for the harness's recording surface — one place per seam, re-anchor + record if DEV-final differs.

	const TEST_UTILS_SPEC: string = "@forgetfuldrinker/test-utils"; // non-literal specifier (tsc stays clean; runtime names the red)

	/** Pinned proposed recording-surface shapes of the three seam doubles (§F "per-seam counters"). */
	interface HarnessKeyedDriver {
		execAsync(sql: string): Promise<unknown>;
		log: string[]; // recorded SQL statements, in order (house recording-double pattern)
	}
	interface HarnessMetaStore {
		get(key: string): Promise<string | null>;
		set(key: string, value: string): Promise<void>;
		calls: Array<{ method: "get" | "set"; key: string }>; // recorded per-seam calls, in order
	}
	interface HarnessWriteQueue {
		enqueue<T>(job: () => Promise<T>): Promise<T>;
		enqueued: number; // per-seam counter (monotonic)
	}

	async function loadTestUtils(arm: string): Promise<Record<string, unknown>> {
		try {
			return (await import(TEST_UTILS_SPEC)) as Record<string, unknown>;
		} catch (e) {
			const err = e as NodeJS.ErrnoException;
			assert.fail(
				`${arm} NAMED RED: @forgetfuldrinker/test-utils undeclared in apps/mobile — ${err.code ?? ""} ${String(err.message).slice(0, 140)} (the workspace dep promotion lands step 5 with D-26-4)`,
			);
			throw err; // unreachable: assert.fail throws AssertionError
		}
	}

	function makeHarness(
		mod: Record<string, unknown>,
		arm: string,
	): {
		keyedDriver: HarnessKeyedDriver;
		metaStore: HarnessMetaStore;
		writeQueue: HarnessWriteQueue;
	} {
		const factory = mod.createRecordingStoreHarness;
		assert.equal(
			typeof factory,
			"function",
			`${arm} NAMED RED: export 'createRecordingStoreHarness' absent from the public entry — the store-test-harness family lands step 5 (design §F)`,
		);
		const h = (
			factory as () => {
				keyedDriver?: HarnessKeyedDriver;
				metaStore?: HarnessMetaStore;
				writeQueue?: HarnessWriteQueue;
			}
		)();
		assert.ok(
			h.keyedDriver && h.metaStore && h.writeQueue,
			`${arm} NAMED RED: the harness did not return all three seam doubles (keyedDriver/metaStore/writeQueue) — the recording surface is incomplete`,
		);
		return h as {
			keyedDriver: HarnessKeyedDriver;
			metaStore: HarnessMetaStore;
			writeQueue: HarnessWriteQueue;
		};
	}

	test("S2-store-harness-recording-fidelity: known call sequence recorded EXACTLY with per-seam counters (open → key statement FIRST through the REAL composition root over the harness double → meta read → write enqueue/serialize FIFO)", async () => {
		const mod = await loadTestUtils("S2");
		const h = makeHarness(mod, "S2");
		// (1) open → PRAGMA key FIRST — the real createConnectionStore drives the harness double:
		const store = createConnectionStore({ keyHex: seedHex(7), open: async () => h.keyedDriver });
		await store.connection();
		assert.ok(
			h.keyedDriver.log.length > 0,
			"S2 (keyed seam): statement log EMPTY — the open never recorded (vacuous)",
		);
		const firstStmt = h.keyedDriver.log[0];
		assert.match(
			firstStmt ?? "",
			/^PRAGMA\s+key\b/i,
			`S2 NAMED RED: PRAGMA key not FIRST on the recording double (log[0]=${JSON.stringify(firstStmt)}) — ordering contract broken`,
		);
		// (2) meta read recorded exactly, in order:
		await h.metaStore.get("taxonomy_versions");
		assert.deepEqual(
			h.metaStore.calls,
			[{ method: "get", key: "taxonomy_versions" }],
			`S2 NAMED RED: meta-seam recording diverges from the known sequence — calls=${JSON.stringify(h.metaStore.calls)}`,
		);
		// (3) write enqueue/serialize FIFO with per-seam counter:
		const r1 = await h.writeQueue.enqueue(async () => "a");
		const r2 = await h.writeQueue.enqueue(async () => "b");
		assert.equal(
			r1,
			"a",
			"S2 NAMED RED: first enqueued job did not resolve to its own result (serialization broken)",
		);
		assert.equal(r2, "b", "S2 NAMED RED: second enqueued job out of FIFO order");
		assert.equal(
			h.writeQueue.enqueued,
			2,
			`S2 NAMED RED: write-queue counter ${h.writeQueue.enqueued} ≠ 2 enqueues (per-seam counter drift)`,
		);
		console.log(
			`[S2] keyed statements = ${h.keyedDriver.log.length} · meta calls = ${h.metaStore.calls.length} · writes enqueued = ${h.writeQueue.enqueued}`,
		);
	});

	test("S3-store-harness-consumption-proof: the open seam's EXACT behavior holds when its double is SOURCED FROM THE HARNESS via public entry — memoized connection + PRAGMA key first (mirrors the pre-existing A2 assertions, which stay byte-identical above)", async () => {
		const mod = await loadTestUtils("S3");
		const h = makeHarness(mod, "S3");
		let opens = 0;
		const store = createConnectionStore({
			keyHex: seedHex(9),
			open: async () => {
				opens += 1;
				return h.keyedDriver;
			},
		});
		const first = await store.connection();
		const second = await store.connection();
		assert.equal(
			opens,
			1,
			`S3 NAMED RED: the harness-sourced double broke memoization — underlying open ran ${opens}× (AD-14: one long-lived connection)`,
		);
		assert.equal(
			first,
			second,
			"S3 NAMED RED: callers did not receive the SAME long-lived handle through the harness double",
		);
		const firstStmt = h.keyedDriver.log[0];
		assert.match(
			firstStmt ?? "",
			/^PRAGMA\s+key\b/i,
			`S3 NAMED RED: PRAGMA key not FIRST on the harness-sourced double (log[0]=${JSON.stringify(firstStmt)})`,
		);
		const pragmaSites = h.keyedDriver.log.filter((sql) => /PRAGMA\s+key/i.test(sql)).length;
		assert.equal(
			pragmaSites,
			1,
			`S3 NAMED RED: PRAGMA key sites ${pragmaSites} ≠ exactly one per open on the harness double`,
		);
		console.log(
			`[S3] underlying opens = ${opens} · keyed statements captured = ${h.keyedDriver.log.length}`,
		);
	});
});
