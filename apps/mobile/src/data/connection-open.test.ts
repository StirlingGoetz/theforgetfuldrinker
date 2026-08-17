import assert from "node:assert/strict";
import { test } from "node:test";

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

import { createConnectionStore } from "./connection.ts";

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
	assert.equal(pragmaSites, 1, `PRAGMA key emitted exactly once per open (sites: ${pragmaSites})`);
	console.log(`[A2-connection] statements captured: ${log.length}`);
});
