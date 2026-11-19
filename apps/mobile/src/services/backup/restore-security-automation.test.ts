// Additive R2 automation; frozen focused suites remain byte-identical.
import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import { RESTORE_GENERIC_REASON_KEY, validateSnapshotFile } from "./restore-decisions.ts";
import { compatibilityRows, producerText } from "./restore-security.test.helpers.ts";

await describe("R2 additive pure admission automation", { concurrency: false }, () => {
	test("R2-AUTO-T20 P0 over-count stops before every offered row", (t) => {
		const root = JSON.parse(producerText([]));
		root.entryCount = 100_001;
		root.entries = Array(100_001).fill(null);
		const text = JSON.stringify(root);
		const original = JSON.parse;
		let visits = 0;
		const parse = mock.method(JSON, "parse", (value: string) => {
			const parsed = original(value);
			parsed.entries = new Proxy(parsed.entries, {
				get(target, key, receiver) {
					if (typeof key === "string" && /^\d+$/.test(key)) visits += 1;
					return Reflect.get(target, key, receiver);
				},
			});
			return parsed;
		});
		t.after(() => parse.mock.restore());
		const result = validateSnapshotFile(text);
		assert.equal(visits, 0, "R2-AUTO-T20-OVERCOUNT-NO-ROW-READS");
		assert.equal(!result.ok && result.reasonKey, RESTORE_GENERIC_REASON_KEY, "R2-AUTO-T20-REFUSAL");
	});

	for (const fault of [0, 3, 7]) {
		test(`R2-AUTO-T21 P0 first invalid row stops traversal row=${fault}`, (t) => {
			const root = JSON.parse(producerText(compatibilityRows(8)));
			root.entries[fault].verdict = "invalid";
			const text = JSON.stringify(root);
			const original = JSON.parse;
			const visits: number[] = [];
			const parse = mock.method(JSON, "parse", (value: string) => {
				const parsed = original(value);
				parsed.entries = new Proxy(parsed.entries, {
					get(target, key, receiver) {
						if (typeof key === "string" && /^\d+$/.test(key)) visits.push(Number(key));
						return Reflect.get(target, key, receiver);
					},
				});
				return parsed;
			});
			t.after(() => parse.mock.restore());
			const result = validateSnapshotFile(text);
			assert.deepEqual(
				visits,
				Array.from({ length: fault + 1 }, (_, index) => index),
				"R2-AUTO-T21-ROW-PREFIX: read each row once and stop at the first invalid row",
			);
			assert.equal(
				!result.ok && result.reasonKey,
				RESTORE_GENERIC_REASON_KEY,
				"R2-AUTO-T21-REFUSAL",
			);
		});
	}

	test("R2-AUTO-T21 P0 valid rows exercise indexed census control", (t) => {
		const rows = compatibilityRows(8);
		const original = JSON.parse;
		const visits: number[] = [];
		const parse = mock.method(JSON, "parse", (value: string) => {
			const parsed = original(value);
			parsed.entries = new Proxy(parsed.entries, {
				get(target, key, receiver) {
					if (typeof key === "string" && /^\d+$/.test(key)) visits.push(Number(key));
					return Reflect.get(target, key, receiver);
				},
			});
			return parsed;
		});
		t.after(() => parse.mock.restore());
		const result = validateSnapshotFile(producerText(rows));
		assert.equal(result.ok, true, "R2-AUTO-T21-VALID-ADMITTED");
		assert.deepEqual(
			visits,
			Array.from({ length: 8 }, (_, index) => index),
			"R2-AUTO-T21-POSITIVE-ROW-CENSUS",
		);
		assert.equal(
			result.ok && JSON.stringify(result.snapshot.entries) === JSON.stringify(rows),
			true,
			"R2-AUTO-T21-VALID-EXACT-FACTS",
		);
	});
});
